"""
Stock Engine - Core Stock Tracking Logic
"""

from typing import List, Dict
from datetime import datetime

from ..models import inventoryItem, inventoryLogEntry
from ..constants import inventoryAction, StockStage
from Backend.state_machine import TransitionTable


STOCK_STAGE_TRANSITIONS = TransitionTable(
    allowed={
        StockStage.STORED: {
            StockStage.STORED,
            StockStage.DRYING,
            StockStage.PACKED,
            StockStage.READY_TO_SELL,
            StockStage.SOLD_PARTIAL,
            StockStage.SOLD_COMPLETE,
        },
        StockStage.DRYING: {
            StockStage.DRYING,
            StockStage.STORED,
            StockStage.PACKED,
            StockStage.READY_TO_SELL,
        },
        StockStage.PACKED: {
            StockStage.PACKED,
            StockStage.READY_TO_SELL,
            StockStage.SOLD_PARTIAL,
            StockStage.SOLD_COMPLETE,
        },
        StockStage.READY_TO_SELL: {
            StockStage.READY_TO_SELL,
            StockStage.SOLD_PARTIAL,
            StockStage.SOLD_COMPLETE,
        },
        StockStage.SOLD_PARTIAL: {
            StockStage.SOLD_PARTIAL,
            StockStage.STORED,
            StockStage.PACKED,
            StockStage.READY_TO_SELL,
            StockStage.SOLD_COMPLETE,
        },
        StockStage.SOLD_COMPLETE: {
            StockStage.STORED,
        },
    },
    terminal=(),
)


class StockEngine:
    """Engine for managing stock state and applying inventory actions"""
    
    def build_current_stock_view(
        self, 
        items: List[inventoryItem], 
        logs: List[inventoryLogEntry]
    ) -> List[inventoryItem]:
        """
        Build current stock view by applying logs to items
        
        Args:
            items: Base inventory items
            logs: Action logs to apply
            
        Returns:
            Updated list of inventory items with current state
        """
        # Create a mapping of items by ID for quick lookup
        item_map: Dict[str, inventoryItem] = {item.itemId: item for item in items}
        
        # Sort logs by timestamp (oldest first)
        sorted_logs = sorted(logs, key=lambda x: x.ts)
        
        # Apply each log to update item state
        for log in sorted_logs:
            if log.itemId not in item_map:
                continue
            
            item = item_map[log.itemId]
            
            # Apply quantity changes with stage transition guards
            if log.action == inventoryAction.ADD:
                STOCK_STAGE_TRANSITIONS.assert_valid(item.stage, StockStage.STORED, "stock_item")
                item.quantityKg += log.quantityKg
                item.stage = StockStage.STORED
                
            elif log.action == inventoryAction.SELL:
                new_qty = max(0, item.quantityKg - log.quantityKg)
                target_stage = StockStage.SOLD_COMPLETE if new_qty == 0 else StockStage.SOLD_PARTIAL
                STOCK_STAGE_TRANSITIONS.assert_valid(item.stage, target_stage, "stock_item")
                item.quantityKg = new_qty
                item.stage = target_stage
                    
            elif log.action == inventoryAction.SPOILAGE:
                new_qty = max(0, item.quantityKg - log.quantityKg)
                if new_qty == 0:
                    STOCK_STAGE_TRANSITIONS.assert_valid(item.stage, StockStage.SOLD_COMPLETE, "stock_item")
                    item.stage = StockStage.SOLD_COMPLETE
                item.quantityKg = new_qty
                item.spoilageRisk = "high"
                
            elif log.action == inventoryAction.TRANSFER:
                STOCK_STAGE_TRANSITIONS.assert_valid(item.stage, StockStage.PACKED, "stock_item")
                item.stage = StockStage.PACKED
                
            elif log.action == inventoryAction.UPDATE_GRADE:
                pass
            
            # Update timestamp
            item.updatedAt = log.ts
        
        # Filter out completely sold items (optional - keep for history)
        active_items = [item for item in item_map.values() if item.quantityKg > 0]
        
        return active_items
    
    def calculate_total_value(self, items: List[inventoryItem], prices: Dict[str, float]) -> float:
        """
        Calculate total inventory value
        
        Args:
            items: inventory items
            prices: Price per kg for each crop
            
        Returns:
            Total value in rupees
        """
        total_value = 0.0
        
        for item in items:
            price = prices.get(item.cropKey, 0.0)
            total_value += item.quantityKg * price
        
        return total_value
