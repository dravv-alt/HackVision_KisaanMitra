"""
Inventory Log Repository with MongoDB Integration
Uses inventory_logs time-series collection.
"""

from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any
import uuid
import logging

from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId

from ..models import inventoryLogEntry
from ..constants import inventoryAction

logger = logging.getLogger(__name__)

COLLECTION_NAME = "inventory_logs"


class inventoryLogRepo:
    """Repository for inventory action logs with MongoDB backend"""
    
    def __init__(self, db: Optional[AsyncIOMotorDatabase] = None):
        self.db = db
    
    def set_database(self, db: AsyncIOMotorDatabase):
        """Set the database connection"""
        self.db = db
    
    @property
    def collection(self):
        if self.db is None:
            raise RuntimeError("Database not initialized")
        return self.db[COLLECTION_NAME]
    
    async def add_log(self, entry: inventoryLogEntry) -> inventoryLogEntry:
        """Add new log entry to MongoDB"""
        try:
            doc = {
                "ts": entry.ts or datetime.utcnow(),
                "inventoryMeta": {
                    "farmerId": entry.farmerId,
                    "inventoryItemId": entry.itemId,
                    "action": entry.action.value if hasattr(entry.action, 'value') else str(entry.action)
                },
                "description": entry.notes or "",
                "quantityChange": entry.quantityKg,
                "unit": "kg",
                "pricePerKg": entry.pricePerKg
            }
            await self.collection.insert_one(doc)
            logger.info(f"Inventory log added for item {entry.itemId}")
            return entry
        except Exception as e:
            logger.error(f"Error adding inventory log: {e}")
            raise
    
    async def list_logs(self, farmer_id: str, item_id: Optional[str] = None) -> List[inventoryLogEntry]:
        """
        List logs for a farmer from MongoDB
        """
        try:
            query = {"inventoryMeta.farmerId": farmer_id}
            if item_id:
                query["inventoryMeta.inventoryItemId"] = item_id
            
            logs = []
            cursor = self.collection.find(query).sort("ts", -1)
            
            async for doc in cursor:
                log = self._doc_to_model(doc)
                if log:
                    logs.append(log)
            
            return logs
            
        except Exception as e:
            logger.error(f"Error listing inventory logs: {e}")
            return []
    
    async def get_logs_by_action(self, farmer_id: str, action: str) -> List[inventoryLogEntry]:
        """Get logs filtered by action type"""
        try:
            query = {
                "inventoryMeta.farmerId": farmer_id,
                "inventoryMeta.action": action
            }
            
            logs = []
            cursor = self.collection.find(query).sort("ts", -1)
            
            async for doc in cursor:
                log = self._doc_to_model(doc)
                if log:
                    logs.append(log)
            
            return logs
            
        except Exception as e:
            logger.error(f"Error getting logs by action: {e}")
            return []
    
    async def get_recent_logs(self, farmer_id: str, days: int = 7) -> List[inventoryLogEntry]:
        """Get recent logs within specified days"""
        try:
            cutoff = datetime.utcnow() - timedelta(days=days)
            query = {
                "inventoryMeta.farmerId": farmer_id,
                "ts": {"$gte": cutoff}
            }
            
            logs = []
            cursor = self.collection.find(query).sort("ts", -1)
            
            async for doc in cursor:
                log = self._doc_to_model(doc)
                if log:
                    logs.append(log)
            
            return logs
            
        except Exception as e:
            logger.error(f"Error getting recent logs: {e}")
            return []
    
    def _doc_to_model(self, doc: Dict[str, Any]) -> Optional[inventoryLogEntry]:
        """Convert MongoDB document to inventoryLogEntry model"""
        if not doc:
            return None
        
        try:
            meta = doc.get("inventoryMeta", {})
            action_str = meta.get("action", "add")
            
            # Map action string to enum
            try:
                action = inventoryAction(action_str)
            except ValueError:
                action = inventoryAction.ADD
            
            return inventoryLogEntry(
                logId=str(doc.get("_id", "")),
                farmerId=meta.get("farmerId", ""),
                itemId=str(meta.get("inventoryItemId", "")),
                action=action,
                quantityKg=abs(float(doc.get("quantityChange", 0))),
                pricePerKg=doc.get("pricePerKg"),
                notes=doc.get("description"),
                ts=doc.get("ts", datetime.utcnow()),
                createdAt=doc.get("ts", datetime.utcnow())
            )
        except Exception as e:
            logger.error(f"Error converting log document: {e}")
            return None


# ============================================================================
# LEGACY SYNC WRAPPER
# ============================================================================
class inventoryLogRepoSync:
    """Synchronous MongoDB wrapper using pymongo"""
    
    def __init__(self, db=None):
        self.db = db
        self._fallback: List[inventoryLogEntry] = []
    
    def set_database(self, db):
        """Set the database connection"""
        self.db = db
    
    @property
    def collection(self):
        if self.db is None:
            return None
        return self.db[COLLECTION_NAME]
    
    def add_log(self, log: inventoryLogEntry) -> None:
        """Add inventory log to MongoDB"""
        col = self.collection
        if col is None:
            self._fallback.append(log)
            return
        try:
            qty = getattr(log, "quantityKg", getattr(log, "quantityChange", 0.0))
            doc = {
                "ts": log.ts or datetime.utcnow(),
                "inventoryMeta": {
                    "farmerId": log.farmerId,
                    "inventoryItemId": log.itemId,
                    "action": log.action.value if hasattr(log.action, 'value') else str(log.action),
                },
                "farmerId": log.farmerId,
                "itemId": log.itemId,
                "action": log.action.value if hasattr(log.action, 'value') else str(log.action),
                "quantityChange": qty,
                "description": log.notes or "",
                "notes": log.notes or "",
                "pricePerKg": getattr(log, "pricePerKg", None),
            }
            result = col.insert_one(doc)
            logger.info(f"Added inventory log with id {result.inserted_id}")
        except Exception as e:
            logger.error(f"Error adding inventory log: {e}")
            self._fallback.append(log)
    
    def list_logs(self, farmer_id: str, item_id: Optional[str] = None) -> List[inventoryLogEntry]:
        """List logs for a farmer (alias compatible with async repo)."""
        return self.get_logs_for_farmer(farmer_id, item_id=item_id)

    def get_logs_for_item(self, item_id: str) -> List[inventoryLogEntry]:
        """Get all logs for an inventory item"""
        col = self.collection
        if col is None:
            return [l for l in self._fallback if l.itemId == item_id]
        try:
            logs = []
            cursor = col.find({"$or": [{"itemId": item_id}, {"inventoryMeta.inventoryItemId": item_id}]}).sort("ts", -1)
            for doc in cursor:
                logs.append(self._doc_to_model(doc))
            return [l for l in logs if l is not None]
        except Exception as e:
            logger.error(f"Error getting logs for item: {e}")
            return []
    
    def get_logs_for_farmer(self, farmer_id: str, limit: int = 50, item_id: Optional[str] = None) -> List[inventoryLogEntry]:
        """Get recent logs for a farmer"""
        col = self.collection
        if col is None:
            res = [l for l in self._fallback if l.farmerId == farmer_id and (not item_id or l.itemId == item_id)]
            return sorted(res, key=lambda x: x.ts, reverse=True)[:limit]
        try:
            query: Dict[str, Any] = {"$or": [{"farmerId": farmer_id}, {"inventoryMeta.farmerId": farmer_id}]}
            if item_id:
                query["$and"] = [{"$or": [{"itemId": item_id}, {"inventoryMeta.inventoryItemId": item_id}]}]
            logs = []
            cursor = col.find(query).sort("ts", -1).limit(limit)
            for doc in cursor:
                logs.append(self._doc_to_model(doc))
            return [l for l in logs if l is not None]
        except Exception as e:
            logger.error(f"Error getting logs for farmer: {e}")
            return []
    
    def _doc_to_model(self, doc: Dict[str, Any]) -> Optional[inventoryLogEntry]:
        """Convert MongoDB document to inventoryLogEntry model"""
        if not doc:
            return None
        try:
            meta = doc.get("inventoryMeta", {})
            action_str = doc.get("action") or meta.get("action", "add")
            try:
                action = inventoryAction(str(action_str).lower())
            except ValueError:
                action = inventoryAction.ADD

            return inventoryLogEntry(
                logId=str(doc.get("_id", "")),
                farmerId=doc.get("farmerId") or meta.get("farmerId", ""),
                itemId=str(doc.get("itemId") or meta.get("inventoryItemId", "")),
                action=action,
                quantityKg=abs(float(doc.get("quantityChange", doc.get("quantityKg", 0)))),
                pricePerKg=doc.get("pricePerKg"),
                notes=doc.get("notes") or doc.get("description") or "",
                ts=doc.get("ts", datetime.utcnow()),
                createdAt=doc.get("ts", datetime.utcnow()),
            )
        except Exception as e:
            logger.error(f"Error converting log document: {e}")
            return None


def create_inventory_log_repo(db=None):
    """Factory function to create inventory log repository"""
    if db is None:
        return inventoryLogRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        return inventoryLogRepo(db)
    else:
        return inventoryLogRepoSync(db)
