"""
Inventory Repository with MongoDB Integration
Replaces mock data with real MongoDB queries.
"""

from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
import uuid
import logging

from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId

from ..models import inventoryItem
from ..constants import (
    StorageType,
    StockStage,
    HealthStatus,
    QualityGrade,
    SHELF_LIFE_DAYS
)

logger = logging.getLogger(__name__)

# Collection name in MongoDB
COLLECTION_NAME = "inventory_items"


class inventoryRepo:
    """Repository for inventory items with MongoDB backend"""
    
    def __init__(self, db: Optional[AsyncIOMotorDatabase] = None):
        self.db = db
        self._collection_name = COLLECTION_NAME
    
    def set_database(self, db: AsyncIOMotorDatabase):
        """Set the database connection"""
        self.db = db
    
    @property
    def collection(self):
        """Get the collection"""
        if self.db is None:
            raise RuntimeError("Database not initialized. Call set_database() first.")
        return self.db[self._collection_name]
    
    async def list_items(self, farmer_id: str) -> List[inventoryItem]:
        """
        List all inventory items for a farmer from MongoDB
        """
        try:
            items = []
            cursor = self.collection.find({"farmerId": farmer_id})
            
            async for doc in cursor:
                item = self._doc_to_model(doc)
                if item:
                    items.append(item)
            
            logger.info(f"Retrieved {len(items)} inventory items for farmer {farmer_id}")
            return items
            
        except Exception as e:
            logger.error(f"Error listing inventory items: {e}")
            return []
    
    async def get_item(self, item_id: str) -> Optional[inventoryItem]:
        """Get a single inventory item by ID"""
        try:
            # Try ObjectId first, then string
            query = {"_id": ObjectId(item_id)} if ObjectId.is_valid(item_id) else {"_id": item_id}
            doc = await self.collection.find_one(query)
            return self._doc_to_model(doc) if doc else None
        except Exception as e:
            logger.error(f"Error getting inventory item {item_id}: {e}")
            return None
    
    async def add_item(self, item: inventoryItem) -> inventoryItem:
        """Add new inventory item to MongoDB"""
        try:
            doc = self._model_to_doc(item)
            result = await self.collection.insert_one(doc)
            logger.info(f"Inserted inventory item with id {result.inserted_id}")
            return item
        except Exception as e:
            logger.error(f"Error adding inventory item: {e}")
            raise
    
    async def update_item(self, item_id: str, updates: Dict[str, Any]) -> Optional[inventoryItem]:
        """Update existing inventory item in MongoDB"""
        try:
            updates["updatedAt"] = datetime.utcnow()
            
            # Build query
            query = {"_id": ObjectId(item_id)} if ObjectId.is_valid(item_id) else {"_id": item_id}
            
            result = await self.collection.update_one(query, {"$set": updates})
            
            if result.modified_count > 0:
                return await self.get_item(item_id)
            return None
            
        except Exception as e:
            logger.error(f"Error updating inventory item {item_id}: {e}")
            raise
    
    async def delete_item(self, item_id: str) -> bool:
        """Delete an inventory item"""
        try:
            query = {"_id": ObjectId(item_id)} if ObjectId.is_valid(item_id) else {"_id": item_id}
            result = await self.collection.delete_one(query)
            return result.deleted_count > 0
        except Exception as e:
            logger.error(f"Error deleting inventory item {item_id}: {e}")
            return False
    
    async def get_items_by_health_status(self, farmer_id: str, status: str) -> List[inventoryItem]:
        """Get items filtered by health status (good, warning, critical)"""
        try:
            items = []
            cursor = self.collection.find({
                "farmerId": farmer_id,
                "healthStatus": status
            })
            async for doc in cursor:
                item = self._doc_to_model(doc)
                if item:
                    items.append(item)
            return items
        except Exception as e:
            logger.error(f"Error getting items by health status: {e}")
            return []
    
    async def get_expiring_soon(self, farmer_id: str, days: int = 7) -> List[inventoryItem]:
        """Get items expiring within specified days"""
        try:
            cutoff_date = datetime.utcnow() + timedelta(days=days)
            items = []
            cursor = self.collection.find({
                "farmerId": farmer_id,
                "$or": [
                    {"storageDate": {"$lte": cutoff_date}},
                    {"healthStatus": {"$in": ["warning", "critical"]}}
                ]
            })
            async for doc in cursor:
                item = self._doc_to_model(doc)
                if item:
                    # Calculate remaining shelf life
                    stored_date = doc.get("storageDate") or doc.get("storedAt")
                    shelf_life = doc.get("shelfLifeDays", 30)
                    if stored_date:
                        expiry = stored_date + timedelta(days=shelf_life)
                        if expiry <= cutoff_date:
                            items.append(item)
            return items
        except Exception as e:
            logger.error(f"Error getting expiring items: {e}")
            return []
    
    def _doc_to_model(self, doc: Dict[str, Any]) -> Optional[inventoryItem]:
        """Convert MongoDB document to inventoryItem model"""
        if not doc:
            return None
        
        try:
            # Map MongoDB fields to model fields
            now = datetime.utcnow()
            stored_at = doc.get("storageDate") or doc.get("storedAt") or now
            shelf_life = doc.get("shelfLifeDays", 30)
            
            # Calculate health status and expected sell by
            days_stored = (now - stored_at).days if stored_at else 0
            days_remaining = shelf_life - days_stored
            
            if days_remaining <= 3:
                health_status = HealthStatus.CRITICAL
                spoilage_risk = "high"
            elif days_remaining <= 7:
                health_status = HealthStatus.WARNING
                spoilage_risk = "medium"
            else:
                health_status = HealthStatus.GOOD
                spoilage_risk = "low"
            
            # Override if explicitly set in DB
            if "healthStatus" in doc:
                health_status = HealthStatus(doc["healthStatus"]) if doc["healthStatus"] in HealthStatus.__members__.values() else health_status
            
            return inventoryItem(
                itemId=str(doc.get("_id", "")),
                farmerId=doc.get("farmerId", ""),
                cropKey=doc.get("cropKey", "unknown"),
                cropName=doc.get("cropName") or doc.get("itemName") or doc.get("cropKey", "Unknown").title(),
                quantityKg=float(doc.get("quantityKg", 0)),
                qualityGrade=QualityGrade.A,  # Default, can be enhanced
                storageType=self._map_storage_type(doc.get("storageLocation", "Home")),
                storedAt=stored_at,
                shelfLifeDays=shelf_life,
                expectedSellBy=stored_at + timedelta(days=shelf_life),
                stage=StockStage.STORED,  # Default, can be enhanced
                healthStatus=health_status,
                spoilageRisk=spoilage_risk,
                notes=doc.get("notes"),
                createdAt=doc.get("createdAt", now),
                updatedAt=doc.get("lastUpdated") or doc.get("updatedAt") or now
            )
        except Exception as e:
            logger.error(f"Error converting document to model: {e}")
            return None
    
    def _model_to_doc(self, item: inventoryItem) -> Dict[str, Any]:
        """Convert inventoryItem model to MongoDB document"""
        return {
            "farmerId": item.farmerId,
            "cropKey": item.cropKey,
            "cropName": item.cropName,
            "quantityKg": item.quantityKg,
            "unit": "kg",
            "storageDate": item.storedAt,
            "storageLocation": item.storageType.value if hasattr(item.storageType, 'value') else str(item.storageType),
            "shelfLifeDays": item.shelfLifeDays,
            "healthStatus": item.healthStatus.value if hasattr(item.healthStatus, 'value') else str(item.healthStatus),
            "estimatedValueRs": 0,  # Can be calculated based on market prices
            "notes": item.notes,
            "createdAt": item.createdAt,
            "lastUpdated": datetime.utcnow()
        }
    
    def _map_storage_type(self, location: str) -> StorageType:
        """Map storage location string to StorageType enum"""
        location_lower = location.lower() if location else ""
        if "cold" in location_lower:
            return StorageType.COLD_STORAGE
        elif "warehouse" in location_lower:
            return StorageType.WAREHOUSE
        else:
            return StorageType.HOME


# ============================================================================
# LEGACY SYNC WRAPPER (for backward compatibility during migration)
# ============================================================================
class inventoryRepoSync:
    """Synchronous MongoDB wrapper using pymongo"""
    
    def __init__(self, db=None):
        self.db = db
    
    def set_database(self, db):
        """Set the database connection"""
        self.db = db
    
    @property
    def collection(self):
        if self.db is None:
            raise RuntimeError("Database not initialized")
        return self.db[COLLECTION_NAME]
    
    def list_items(self, farmer_id: str) -> List[inventoryItem]:
        """List all inventory items for a farmer from MongoDB"""
        try:
            items = []
            cursor = self.collection.find({"farmerId": farmer_id})
            
            for doc in cursor:
                item = self._doc_to_model(doc)
                if item:
                    items.append(item)
            
            logger.info(f"Retrieved {len(items)} inventory items for farmer {farmer_id}")
            return items
            
        except Exception as e:
            logger.error(f"Error listing inventory items: {e}")
            return []
    
    def get_item(self, item_id: str) -> Optional[inventoryItem]:
        """Get a single inventory item by ID"""
        try:
            query = {"_id": ObjectId(item_id)} if ObjectId.is_valid(item_id) else {"_id": item_id}
            doc = self.collection.find_one(query)
            return self._doc_to_model(doc) if doc else None
        except Exception as e:
            logger.error(f"Error getting inventory item {item_id}: {e}")
            return None
    
    def add_item(self, item: inventoryItem) -> inventoryItem:
        """Add new inventory item to MongoDB"""
        try:
            doc = self._model_to_doc(item)
            result = self.collection.insert_one(doc)
            logger.info(f"Inserted inventory item with id {result.inserted_id}")
            return item
        except Exception as e:
            logger.error(f"Error adding inventory item: {e}")
            raise
    
    def update_item(self, item_id: str, updates: Dict[str, Any]) -> Optional[inventoryItem]:
        """Update existing inventory item in MongoDB"""
        try:
            updates["updatedAt"] = datetime.utcnow()
            query = {"_id": ObjectId(item_id)} if ObjectId.is_valid(item_id) else {"_id": item_id}
            result = self.collection.update_one(query, {"$set": updates})
            
            if result.modified_count > 0:
                return self.get_item(item_id)
            return None
        except Exception as e:
            logger.error(f"Error updating inventory item: {e}")
            return None
    
    def delete_item(self, item_id: str) -> bool:
        """Delete inventory item"""
        try:
            query = {"_id": ObjectId(item_id)} if ObjectId.is_valid(item_id) else {"_id": item_id}
            result = self.collection.delete_one(query)
            return result.deleted_count > 0
        except Exception as e:
            logger.error(f"Error deleting inventory item: {e}")
            return False
    
    def get_items_by_stage(self, farmer_id: str, stage: StockStage) -> List[inventoryItem]:
        """Get items by stock stage"""
        try:
            items = []
            cursor = self.collection.find({
                "farmerId": farmer_id,
                "stage": stage.value if hasattr(stage, 'value') else str(stage)
            })
            
            for doc in cursor:
                item = self._doc_to_model(doc)
                if item:
                    items.append(item)
            
            return items
        except Exception as e:
            logger.error(f"Error getting items by stage: {e}")
            return []
    
    def _doc_to_model(self, doc: Dict[str, Any]) -> Optional[inventoryItem]:
        """Convert MongoDB document to inventoryItem model"""
        if not doc:
            return None
        
        try:
            # Parse enums safely
            try:
                quality = QualityGrade(doc.get("qualityGrade", "A"))
            except:
                quality = QualityGrade.A
            
            try:
                storage = StorageType(doc.get("storageType", "home"))
            except:
                storage = StorageType.HOME
            
            try:
                stage = StockStage(doc.get("stage", "stored"))
            except:
                stage = StockStage.STORED
            
            try:
                health = HealthStatus(doc.get("healthStatus", "good"))
            except:
                health = HealthStatus.GOOD
            
            return inventoryItem(
                itemId=str(doc.get("_id", "")),
                farmerId=doc.get("farmerId", ""),
                cropKey=doc.get("cropKey", ""),
                cropName=doc.get("cropName") or str(doc.get("cropKey") or "Crop").title(),
                quantityKg=float(doc.get("quantityKg", 0)),
                qualityGrade=quality,
                storageType=storage,
                storedAt=doc.get("storedAt", datetime.utcnow()),
                shelfLifeDays=doc.get("shelfLifeDays", 30),
                expectedSellBy=doc.get("expectedSellBy", datetime.utcnow()),
                stage=stage,
                healthStatus=health,
                spoilageRisk=doc.get("spoilageRisk", "low"),
                notes=doc.get("notes", "")
            )
        except Exception as e:
            logger.error(f"Error converting inventory document: {e}")
            return None
    
    def _model_to_doc(self, item: inventoryItem) -> Dict[str, Any]:
        """Convert inventoryItem model to MongoDB document"""
        return {
            "farmerId": item.farmerId,
            "cropKey": item.cropKey,
            "cropName": item.cropName,
            "quantityKg": item.quantityKg,
            "qualityGrade": item.qualityGrade.value if hasattr(item.qualityGrade, 'value') else str(item.qualityGrade),
            "storageType": item.storageType.value if hasattr(item.storageType, 'value') else str(item.storageType),
            "storedAt": item.storedAt,
            "shelfLifeDays": item.shelfLifeDays,
            "expectedSellBy": item.expectedSellBy,
            "stage": item.stage.value if hasattr(item.stage, 'value') else str(item.stage),
            "healthStatus": item.healthStatus.value if hasattr(item.healthStatus, 'value') else str(item.healthStatus),
            "spoilageRisk": item.spoilageRisk,
            "notes": item.notes,
            "createdAt": datetime.utcnow(),
            "updatedAt": datetime.utcnow()
        }


def create_inventory_repo(db=None):
    """
    Factory function to create the inventory repository.
    Detects whether to use async MongoDB repo or sync repo.
    """
    if db is None:
        return inventoryRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        return inventoryRepo(db)
    else:
        return inventoryRepoSync(db)
