"""
Alert Repository with MongoDB Integration
Uses alerts_current_state for Gov_Schemes notifications.
"""

from typing import List, Dict, Any, Optional
from datetime import datetime
import uuid
import logging

from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId

from ..models import AlertRecord
from ..constants import AlertType, AlertStatus

logger = logging.getLogger(__name__)

CURRENT_STATE_COLLECTION = "alerts_current_state"
NOTIFICATIONS_COLLECTION = "alerts_notifications"


class AlertRepo:
    """Repository for alert notifications with MongoDB backend"""
    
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
    
    async def save_alert(self, alert: AlertRecord) -> AlertRecord:
        """
        Save a single alert to MongoDB
        """
        try:
            now = datetime.utcnow()
            
            # Save to current state
            current_doc = {
                "farmerId": alert.farmerId,
                "alertType": alert.alertType.value if hasattr(alert.alertType, 'value') else str(alert.alertType),
                "title": alert.title,
                "message": alert.message,
                "priority": alert.urgency.value if hasattr(alert.urgency, 'value') else "medium",
                "status": "unread",
                "createdAt": now,
                "readAt": None,
                "relatedId": alert.relatedId,
                "actionUrl": alert.actionUrl
            }
            await self.current_collection.insert_one(current_doc)
            
            # Save to history
            history_doc = {
                "sentAt": now,
                "alertMeta": {
                    "farmerId": alert.farmerId,
                    "alertType": alert.alertType.value if hasattr(alert.alertType, 'value') else str(alert.alertType),
                    "priority": alert.urgency.value if hasattr(alert.urgency, 'value') else "medium"
                },
                "title": alert.title,
                "message": alert.message,
                "status": "unread"
            }
            await self.history_collection.insert_one(history_doc)
            
            logger.info(f"Alert saved: {alert.title} for farmer {alert.farmerId}")
            return alert
            
        except Exception as e:
            logger.error(f"Error saving alert: {e}")
            raise
    
    async def save_alerts(self, alerts: List[AlertRecord]) -> int:
        """Save multiple alerts"""
        count = 0
        for alert in alerts:
            try:
                await self.save_alert(alert)
                count += 1
            except Exception as e:
                logger.error(f"Error saving alert: {e}")
        return count
    
    async def get_alerts_for_farmer(
        self,
        farmer_id: str,
        status: AlertStatus = None,
        alert_type: AlertType = None
    ) -> List[AlertRecord]:
        """
        Get alerts for a specific farmer from MongoDB
        """
        try:
            query = {"farmerId": farmer_id}
            
            if status:
                query["status"] = status.value if hasattr(status, 'value') else str(status)
            
            if alert_type:
                query["alertType"] = alert_type.value if hasattr(alert_type, 'value') else str(alert_type)
            
            alerts = []
            cursor = self.current_collection.find(query).sort("createdAt", -1)
            
            async for doc in cursor:
                alert = self._doc_to_model(doc)
                if alert:
                    alerts.append(alert)
            
            return alerts
            
        except Exception as e:
            logger.error(f"Error getting alerts: {e}")
            return []
    
    async def mark_as_read(self, alert_id: str) -> bool:
        """Mark alert as read"""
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
    
    def _doc_to_model(self, doc: Dict[str, Any]) -> Optional[AlertRecord]:
        """Convert MongoDB document to AlertRecord"""
        if not doc:
            return None
        
        try:
            # Map alert type
            type_str = doc.get("alertType", "scheme")
            try:
                alert_type = AlertType(type_str)
            except ValueError:
                alert_type = AlertType.SCHEME_NEW
            
            # Map status
            status_str = doc.get("status", "unread")
            if status_str == "read":
                status = AlertStatus.READ
            else:
                status = AlertStatus.PENDING
            
            return AlertRecord(
                alertId=str(doc.get("_id", "")),
                farmerId=doc.get("farmerId", ""),
                alertType=alert_type,
                urgency=doc.get("priority", "medium"),
                status=status,
                title=doc.get("title", ""),
                titleHindi=None,
                message=doc.get("message", ""),
                messageHindi=None,
                relatedId=doc.get("relatedId"),
                actionUrl=doc.get("actionUrl"),
                createdAt=doc.get("createdAt", datetime.utcnow()),
                readAt=doc.get("readAt")
            )
        except Exception as e:
            logger.error(f"Error converting alert document: {e}")
            return None


# ============================================================================
# LEGACY SYNC WRAPPER
# ============================================================================
class AlertRepoSync:
    """Synchronous wrapper with mock data for backward compatibility"""
    
    def __init__(self, db=None):
        self.db = db
        self._mock_alerts: List[AlertRecord] = []
    
    def save_alert(self, alert: AlertRecord) -> AlertRecord:
        self._mock_alerts.append(alert)
        print(f"[ALERT] Saved: {alert.title} for farmer {alert.farmerId}")
        return alert
    
    def save_alerts(self, alerts: List[AlertRecord]) -> int:
        for alert in alerts:
            self.save_alert(alert)
        return len(alerts)
    
    def get_alerts_for_farmer(
        self,
        farmer_id: str,
        status: AlertStatus = None,
        alert_type: AlertType = None
    ) -> List[AlertRecord]:
        alerts = [a for a in self._mock_alerts if a.farmerId == farmer_id]
        if status:
            alerts = [a for a in alerts if a.status == status]
        if alert_type:
            alerts = [a for a in alerts if a.alertType == alert_type]
        return sorted(alerts, key=lambda x: x.createdAt, reverse=True)
    
    def mark_as_read(self, alert_id: str) -> bool:
        for alert in self._mock_alerts:
            if alert.alertId == alert_id:
                alert.status = AlertStatus.READ
                alert.readAt = datetime.now()
                return True
        return False
    
    def get_unread_count(self, farmer_id: str) -> int:
        return len([a for a in self._mock_alerts if a.farmerId == farmer_id and a.status != AlertStatus.READ])


def create_alert_repo(db=None):
    """Factory function to create alert repository"""
    if db is None:
        return AlertRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        return AlertRepo(db)
    else:
        return AlertRepoSync(db)
