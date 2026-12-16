"""
Alert Repository for Collaborative Farming Reminders
MongoDB-integrated with async support and sync legacy wrapper
"""

from typing import List, Dict, Any, Optional
from datetime import datetime
from bson import ObjectId

from ..models import ReminderRecord

try:
    from Backend.database.utils import normalize_id, clean_mongo_doc
except ImportError:
    from database.utils import normalize_id, clean_mongo_doc


class AlertRepo:
    """Async MongoDB Alert Repository for Reminders"""
    
    _db = None
    
    @classmethod
    def set_database(cls, db):
        cls._db = db
    
    @property
    def collection(self):
        if self._db is None:
            raise RuntimeError("Database not set. Call AlertRepo.set_database(db) first.")
        return self._db.collab_reminders
    
    def _map_doc_to_reminder(self, doc: Dict[str, Any]) -> ReminderRecord:
        """Map MongoDB document to ReminderRecord model"""
        if not doc:
            return None
        
        doc = clean_mongo_doc(doc)
        
        return ReminderRecord(
            reminderId=doc.get("reminderId", doc.get("id", "")),
            farmerId=doc.get("farmerId", ""),
            reminderType=doc.get("reminderType", ""),
            message=doc.get("message", ""),
            dueDate=doc.get("dueDate"),
            isRead=doc.get("isRead", False),
            createdAt=doc.get("createdAt")
        )
    
    async def save_reminders(self, reminders: List[ReminderRecord]) -> None:
        """Persist generated reminders"""
        if not reminders:
            return
            
        docs = []
        for r in reminders:
            docs.append({
                "reminderId": getattr(r, 'reminderId', str(ObjectId())),
                "farmerId": r.farmerId,
                "reminderType": getattr(r, 'reminderType', 'general'),
                "message": r.message if hasattr(r, 'message') else str(r),
                "dueDate": getattr(r, 'dueDate', None),
                "isRead": False,
                "createdAt": datetime.now()
            })
        
        await self.collection.insert_many(docs)
    
    async def list_reminders(self, farmer_id: str) -> List[ReminderRecord]:
        """List reminders for a farmer"""
        cursor = self.collection.find({"farmerId": farmer_id}).sort("createdAt", -1)
        results = []
        async for doc in cursor:
            results.append(self._map_doc_to_reminder(doc))
        return results
    
    async def mark_as_read(self, reminder_id: str) -> bool:
        """Mark a reminder as read"""
        result = await self.collection.update_one(
            {"reminderId": reminder_id},
            {"$set": {"isRead": True}}
        )
        return result.modified_count > 0


class AlertRepoSync:
    """Sync wrapper for legacy compatibility"""
    
    def __init__(self, db_client=None):
        self.db_client = db_client
        self._fallback: List[ReminderRecord] = []
    
    def _get_collection(self):
        if self.db_client is not None:
            return self.db_client.KisaanMitra.collab_reminders
        return None
    
    def _map_doc_to_reminder(self, doc: Dict[str, Any]) -> ReminderRecord:
        """Map MongoDB document to ReminderRecord model"""
        if not doc:
            return None
            
        doc = clean_mongo_doc(doc)
        
        return ReminderRecord(
            reminderId=doc.get("reminderId", doc.get("id", "")),
            farmerId=doc.get("farmerId", ""),
            reminderType=doc.get("reminderType", ""),
            message=doc.get("message", ""),
            dueDate=doc.get("dueDate"),
            isRead=doc.get("isRead", False),
            createdAt=doc.get("createdAt")
        )

    def save_reminders(self, reminders: List[ReminderRecord]) -> None:
        """Persist generated reminders"""
        if not reminders:
            return
            
        col = self._get_collection()
        if col is not None:
            try:
                docs = []
                for r in reminders:
                    docs.append({
                        "reminderId": getattr(r, 'reminderId', str(ObjectId())),
                        "farmerId": r.farmerId,
                        "reminderType": getattr(r, 'reminderType', 'general'),
                        "message": r.message if hasattr(r, 'message') else str(r),
                        "dueDate": getattr(r, 'dueDate', None),
                        "isRead": False,
                        "createdAt": datetime.now()
                    })
                col.insert_many(docs)
                return
            except Exception as e:
                print(f"DB Error save_reminders: {e}")
        
        self._fallback.extend(reminders)
        
    def list_reminders(self, farmer_id: str) -> List[ReminderRecord]:
        """List reminders for a farmer"""
        col = self._get_collection()
        if col is not None:
            try:
                return [
                    self._map_doc_to_reminder(doc) 
                    for doc in col.find({"farmerId": farmer_id}).sort("createdAt", -1)
                ]
            except Exception as e:
                print(f"DB Error list_reminders: {e}")
        
        return [r for r in self._fallback if r.farmerId == farmer_id]
    
    def mark_as_read(self, reminder_id: str) -> bool:
        """Mark a reminder as read"""
        col = self._get_collection()
        if col is not None:
            try:
                result = col.update_one(
                    {"reminderId": reminder_id},
                    {"$set": {"isRead": True}}
                )
                return result.modified_count > 0
            except Exception as e:
                print(f"DB Error mark_as_read: {e}")
        return False


def create_alert_repo(db=None):
    """Factory function for AlertRepo"""
    if db is None:
        return AlertRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        AlertRepo.set_database(db)
        return AlertRepo()
    else:
        return AlertRepoSync(db)
