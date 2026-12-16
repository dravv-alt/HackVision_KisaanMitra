"""
inventory Service - Main Orchestration Layer
"""

from datetime import datetime
from typing import Optional

from .models import inventoryModuleOutput
from .repositories import (
    create_farmer_repo,
    create_inventory_repo,
    create_inventory_log_repo,
    create_market_repo,
    create_alert_repo,
    create_audit_repo
)
from .engines import (
    StockEngine,
    ShelfLifeEngine,
    HealthEngine,
    SellPriorityEngine,
    ReminderEngine,
    ResponseBuilder
)


class inventoryService:
    """
    Main service for inventory management
    Orchestrates all engines and repositories
    """
    
    def __init__(self, db_client=None):
        # Initialize repositories (using factory functions for MongoDB integration)
        self.farmer_repo = create_farmer_repo(db_client)
        self.inventory_repo = create_inventory_repo(db_client)
        self.log_repo = create_inventory_log_repo(db_client)
        self.market_repo = create_market_repo(db_client)
        self.alert_repo = create_alert_repo(db_client)
        self.audit_repo = create_audit_repo(db_client)
        
        # Initialize engines
        self.stock_engine = StockEngine()
        self.shelf_life_engine = ShelfLifeEngine()
        self.health_engine = HealthEngine()
        self.sell_priority_engine = SellPriorityEngine()
        self.reminder_engine = ReminderEngine()
        self.response_builder = ResponseBuilder()
    
    def get_inventory_dashboard(
        self,
        farmer_id: str,
        include_reminders: bool = True
    ) -> inventoryModuleOutput:
        """
        Get complete inventory dashboard for a farmer
        
        This is the main entry point that will be called from FastAPI endpoints
        
        Args:
            farmer_id: Farmer ID
            include_reminders: Whether to generate and save expiry reminders
            
        Returns:
            inventoryModuleOutput with complete dashboard data
        """
        try:
            # Audit log
            self.audit_repo.log(farmer_id, "get_inventory_dashboard", {"timestamp": datetime.now()})
            
            # 1. Get farmer profile
            farmer = self.farmer_repo.get_farmer(farmer_id)
            
            # 2. Get inventory items (with mock fallback)
            items = self.inventory_repo.list_items(farmer_id)
            
            # 3. Get inventory logs (with mock fallback)
            logs = self.log_repo.list_logs(farmer_id)
            
            # 4. Build current stock view by applying logs
            current_stock = self.stock_engine.build_current_stock_view(items, logs)
            
            # 5. Compute shelf life for each item
            now = datetime.now()
            shelf_life_info = {}
            for item in current_stock:
                shelf_life_info[item.itemId] = self.shelf_life_engine.compute_shelf_life(item, now)
            
            # 6. Infer health status for each item
            health_info = {}
            for item in current_stock:
                shelf_info = shelf_life_info[item.itemId]
                health_status = self.health_engine.infer_health_status(
                    item,
                    shelf_info["remainingDays"],
                    item.spoilageRisk
                )
                health_info[item.itemId] = health_status
            
            # 7. Get market context (optional)
            market_context = {}
            for item in current_stock:
                try:
                    market_data = self.market_repo.get_latest_price(item.cropKey)
                    market_context[item.cropKey] = market_data
                except Exception:
                    # Graceful fallback if market data unavailable
                    pass
            
            # 8. Rank stock by sell priority
            stock_cards = self.sell_priority_engine.rank_stock(
                current_stock,
                shelf_life_info,
                health_info,
                market_context if market_context else None
            )
            
            # 9. Generate expiry reminders (optional)
            if include_reminders and stock_cards:
                reminders = self.reminder_engine.generate_expiry_reminders(
                    stock_cards,
                    farmer_id,
                    farmer.language.value
                )
                
                # Save reminders
                if reminders:
                    self.alert_repo.save_expiry_reminders(reminders)
            
            # 10. Build final response
            output = self.response_builder.build(
                farmer.language,
                stock_cards,
                farmer_id
            )
            
            # Audit log success
            self.audit_repo.log(
                farmer_id,
                "dashboard_success",
                {
                    "itemCount": len(stock_cards),
                    "criticalCount": output.criticalCount,
                    "warningCount": output.warningCount
                }
            )
            
            return output
            
        except Exception as e:
            # Audit log error
            self.audit_repo.log(
                farmer_id,
                "dashboard_error",
                {"error": str(e)}
            )
            raise
    
    def simulate_sell_action(
        self,
        farmer_id: str,
        item_id: str,
        quantity_kg: float,
        price_per_kg: Optional[float] = None
    ) -> inventoryModuleOutput:
        """
        Simulate a sell action and return updated dashboard
        
        Args:
            farmer_id: Farmer ID
            item_id: Item to sell
            quantity_kg: Quantity to sell
            price_per_kg: Optional price per kg
            
        Returns:
            Updated inventory dashboard
        """
        from .models import inventoryLogEntry
        from .constants import inventoryAction
        import uuid
        
        # Create sell log entry
        log_entry = inventoryLogEntry(
            logId=str(uuid.uuid4()),
            farmerId=farmer_id,
            itemId=item_id,
            action=inventoryAction.SELL,
            quantityKg=quantity_kg,
            pricePerKg=price_per_kg,
            notes="Simulated sell action",
            ts=datetime.now()
        )
        
        # Add log
        self.log_repo.add_log(log_entry)
        
        # Audit log
        self.audit_repo.log(
            farmer_id,
            "simulate_sell",
            {"itemId": item_id, "quantity": quantity_kg}
        )
        
        # Return updated dashboard
        return self.get_inventory_dashboard(farmer_id, include_reminders=False)
    
    def simulate_spoilage_action(
        self,
        farmer_id: str,
        item_id: str,
        quantity_kg: float,
        notes: Optional[str] = None
    ) -> inventoryModuleOutput:
        """
        Simulate a spoilage action and return updated dashboard
        """
        from .models import inventoryLogEntry
        from .constants import inventoryAction
        import uuid
        
        log_entry = inventoryLogEntry(
            logId=str(uuid.uuid4()),
            farmerId=farmer_id,
            itemId=item_id,
            action=inventoryAction.SPOILAGE,
            quantityKg=quantity_kg,
            notes=notes or "Simulated spoilage",
            ts=datetime.now()
        )
        
        self.log_repo.add_log(log_entry)
        self.audit_repo.log(
            farmer_id,
            "simulate_spoilage",
            {"itemId": item_id, "quantity": quantity_kg}
        )
        
        return self.get_inventory_dashboard(farmer_id, include_reminders=False)

    def add_stock(
        self,
        farmer_id: str,
        crop_name: str,
        quantity_kg: float,
        notes: Optional[str] = None,
    ) -> dict:
        """Add stock for a crop (updates matching item or creates a new one)."""
        from datetime import timedelta
        import uuid
        from .models import inventoryItem, inventoryLogEntry
        from .constants import inventoryAction, QualityGrade, StorageType, StockStage, HealthStatus

        if quantity_kg <= 0:
            return {"success": False, "message": "Quantity must be positive"}

        crop_key = crop_name.strip().lower()
        items = self.inventory_repo.list_items(farmer_id) if self.inventory_repo.db is not None else []
        existing = next((i for i in items if i.cropKey == crop_key or i.cropName.lower() == crop_key), None)

        if existing:
            log_entry = inventoryLogEntry(
                logId=str(uuid.uuid4()),
                farmerId=farmer_id,
                itemId=existing.itemId,
                action=inventoryAction.ADD,
                quantityKg=quantity_kg,
                notes=notes or f"Added {quantity_kg}kg via voice/service",
                ts=datetime.now(),
            )
            self.log_repo.add_log(log_entry)
            new_qty = existing.quantityKg + quantity_kg
            if self.inventory_repo.db is not None:
                self.inventory_repo.update_item(existing.itemId, {"quantityKg": new_qty, "stage": StockStage.STORED.value})
            return {"success": True, "item_id": existing.itemId, "new_quantity": new_qty}

        now = datetime.utcnow()
        new_item = inventoryItem(
            itemId=str(uuid.uuid4()),
            farmerId=farmer_id,
            cropKey=crop_key,
            cropName=crop_name.strip().title(),
            quantityKg=quantity_kg,
            qualityGrade=QualityGrade.A,
            storageType=StorageType.HOME,
            storedAt=now,
            shelfLifeDays=30,
            expectedSellBy=now + timedelta(days=30),
            stage=StockStage.STORED,
            healthStatus=HealthStatus.GOOD,
            notes=notes or "Added via voice/service",
        )
        if self.inventory_repo.db is not None:
            self.inventory_repo.add_item(new_item)
        return {"success": True, "item_id": new_item.itemId, "new_quantity": quantity_kg}

    def subtract_stock(
        self,
        farmer_id: str,
        crop_name: str,
        quantity_kg: float,
        notes: Optional[str] = None,
    ) -> dict:
        """Subtract stock for a crop with non-negative and terminal state guards."""
        import uuid
        from .models import inventoryLogEntry
        from .constants import inventoryAction, StockStage

        if quantity_kg <= 0:
            return {"success": False, "message": "Quantity must be positive"}

        crop_key = crop_name.strip().lower()
        items = self.inventory_repo.list_items(farmer_id) if self.inventory_repo.db is not None else []
        existing = next((i for i in items if i.cropKey == crop_key or i.cropName.lower() == crop_key), None)
        if not existing:
            return {"success": False, "message": f"No stock found for {crop_name}"}
        if existing.quantityKg < quantity_kg:
            return {"success": False, "message": f"Insufficient {crop_name} stock ({existing.quantityKg}kg available)"}

        new_qty = existing.quantityKg - quantity_kg
        new_stage = StockStage.SOLD_COMPLETE if new_qty == 0 else StockStage.SOLD_PARTIAL
        log_entry = inventoryLogEntry(
            logId=str(uuid.uuid4()),
            farmerId=farmer_id,
            itemId=existing.itemId,
            action=inventoryAction.SELL,
            quantityKg=quantity_kg,
            notes=notes or f"Sold/used {quantity_kg}kg via voice/service",
            ts=datetime.now(),
        )
        self.log_repo.add_log(log_entry)
        if self.inventory_repo.db is not None:
            self.inventory_repo.update_item(existing.itemId, {"quantityKg": new_qty, "stage": new_stage.value})
        return {"success": True, "item_id": existing.itemId, "new_quantity": new_qty}
