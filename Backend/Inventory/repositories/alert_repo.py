"""
Alert Repository with MongoDB Integration
Uses dual-storage pattern: alerts_current_state (queryable) + alerts_notifications (time-series)
"""

from typing import List, Dict, Any, Optional
from datetime import datetime
import logging

from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId

logger = logging.getLogger(__name__)

# Collection names for dual-storage pattern
CURRENT_STATE_COLLECTION = "alerts_current_state"
NOTIFICATIONS_COLLECTION = "alerts_notifications"


class AlertRepo:
    """Repository for alerts with MongoDB backend"""
    
    def __init__(self, db: Optional[AsyncIOMotorDatabase] = None):
        self.db = db
    
    def set_database(self, db: AsyncIOMotorDatabase):
        """Set the database connection"""
        self.db = db
    
    @property
    def current_collection(self):
        if self.db is None:
            raise RuntimeError("Database not initialized")
        return self.db[CURRENT_STATE_COLLECTION]
    
    @property
    def history_collection(self):
        if self.db is None:
            raise RuntimeError("Database not initialized")
        return self.db[NOTIFICATIONS_COLLECTION]
    
    async def save_expiry_reminders(self, reminders: List[Dict[str, Any]]) -> int:
        """
        Save expiry reminders to MongoDB
        Uses dual-storage: current_state for queries, notifications for history
        """
        try:
            saved_count = 0
            
            for reminder in reminders:
                now = datetime.utcnow()
                
                # Insert into current state (queryable)
                current_doc = {
                    "farmerId": reminder.get("farmerId"),
                    "alertType": reminder.get("alertType", "inventory"),
                    "title": reminder.get("title", "Expiry Reminder"),
                    "message": reminder.get("message", ""),
                    "priority": reminder.get("priority", "medium"),
                    "status": "unread",
                    "createdAt": now,
                    "readAt": None,
                    "itemId": reminder.get("itemId"),
                    "actionUrl": "/inventory"
                }
                await self.current_collection.insert_one(current_doc)
                
                # Insert into time-series history
                history_doc = {
                    "sentAt": now,
                    "alertMeta": {
                        "farmerId": reminder.get("farmerId"),
                        "alertType": reminder.get("alertType", "inventory"),
                        "priority": reminder.get("priority", "medium")
                    },
                    "title": reminder.get("title", "Expiry Reminder"),
                    "message": reminder.get("message", ""),
                    "status": "unread"
                }
                await self.history_collection.insert_one(history_doc)
                
                saved_count += 1
                logger.info(f"Alert saved: {reminder.get('title', 'N/A')}")
            
            return saved_count
            
        except Exception as e:
            logger.error(f"Error saving reminders: {e}")
            return 0
    
    async def get_reminders(self, farmer_id: str, status: Optional[str] = None) -> List[Dict[str, Any]]:
        """Get all reminders for a farmer from current state"""
        try:
            query = {"farmerId": farmer_id}
            if status:
                query["status"] = status
            
            reminders = []
            cursor = self.current_collection.find(query).sort("createdAt", -1)
            
            async for doc in cursor:
                reminders.append({
                    "id": str(doc.get("_id")),
                    "farmerId": doc.get("farmerId"),
                    "alertType": doc.get("alertType"),
                    "title": doc.get("title"),
                    "message": doc.get("message"),
                    "priority": doc.get("priority"),
                    "status": doc.get("status"),
                    "createdAt": doc.get("createdAt"),
                    "itemId": doc.get("itemId"),
                    "actionUrl": doc.get("actionUrl")
                })
            
            return reminders
            
        except Exception as e:
            logger.error(f"Error getting reminders: {e}")
            return []
    
    async def mark_as_read(self, alert_id: str) -> bool:
        """Mark an alert as read"""
        try:
            query = {"_id": ObjectId(alert_id)} if ObjectId.is_valid(alert_id) else {"_id": alert_id}
            result = await self.current_collection.update_one(
                query,
                {"$set": {"status": "read", "readAt": datetime.utcnow()}}
            )
            return result.modified_count > 0
        except Exception as e:
            logger.error(f"Error marking alert as read: {e}")
            return False
    
    async def get_unread_count(self, farmer_id: str) -> int:
        """Get count of unread alerts for a farmer"""
        try:
            return await self.current_collection.count_documents({
                "farmerId": farmer_id,
                "status": "unread"
            })
        except Exception as e:
            logger.error(f"Error getting unread count: {e}")
            return 0


# ============================================================================
# LEGACY SYNC WRAPPER
# ============================================================================
class AlertRepoSync:
    """Synchronous wrapper with mock data for backward compatibility"""
    
    def __init__(self, db=None):
        self.db = db
        self._mock_reminders: List[Dict[str, Any]] = []
    
    def save_expiry_reminders(self, reminders: List[Dict[str, Any]]) -> None:
        """Sync version - stores in memory"""
        for reminder in reminders:
            reminder["savedAt"] = datetime.now()
            self._mock_reminders.append(reminder)
            print(f"[ALERT] Reminder saved: {reminder.get('message', 'N/A')}")
    
    def get_reminders(self, farmer_id: str) -> List[Dict[str, Any]]:
        """Get all reminders for a farmer"""
        return [r for r in self._mock_reminders if r.get("farmerId") == farmer_id]


def create_alert_repo(db=None):
    """Factory function to create alert repository"""
    if db is None:
        return AlertRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        return AlertRepo(db)
    else:
        return AlertRepoSync(db)
