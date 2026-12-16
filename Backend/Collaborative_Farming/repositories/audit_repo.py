"""
Audit Repository for Collaborative Farming
MongoDB-integrated with async support and sync legacy wrapper
"""

from typing import Dict, Any, List, Optional
from datetime import datetime
from bson import ObjectId

try:
    from Backend.database.utils import clean_mongo_doc
except ImportError:
    from database.utils import clean_mongo_doc


class AuditRepo:
    """Async MongoDB Audit Repository"""
    
    _db = None
    
    @classmethod
    def set_database(cls, db):
        cls._db = db
    
    @property
    def collection(self):
        if self._db is None:
            raise RuntimeError("Database not set. Call AuditRepo.set_database(db) first.")
        return self._db.audit_logs
    
    async def log(self, farmer_id: str, action: str, meta: Dict[str, Any]) -> None:
        """Log system events for debugging and tracking"""
        doc = {
            "farmerId": farmer_id,
            "action": action,
            "meta": meta,
            "ts": datetime.utcnow(),
            "timestamp": datetime.now()
        }
        await self.collection.insert_one(doc)
    
    async def get_logs(self, farmer_id: str, limit: int = 50) -> List[Dict[str, Any]]:
        """Get audit logs for a farmer"""
        cursor = self.collection.find({"farmerId": farmer_id}).sort("timestamp", -1).limit(limit)
        results = []
        async for doc in cursor:
            doc = clean_mongo_doc(doc)
            results.append(doc)
        return results
    
    async def get_logs_by_action(self, action: str, limit: int = 50) -> List[Dict[str, Any]]:
        """Get audit logs by action type"""
        cursor = self.collection.find({"action": action}).sort("timestamp", -1).limit(limit)
        results = []
        async for doc in cursor:
            doc = clean_mongo_doc(doc)
            results.append(doc)
        return results


class AuditRepoSync:
    """Sync wrapper for legacy compatibility"""
    
    def __init__(self, db_client=None):
        self.db_client = db_client
        self._fallback: List[Dict[str, Any]] = []
    
    def _get_collection(self):
        if self.db_client is not None:
            return self.db_client.KisaanMitra.audit_logs
        return None

    def log(self, farmer_id: str, action: str, meta: Dict[str, Any]) -> None:
        """Log system events for debugging and tracking"""
        col = self._get_collection()
        if col is not None:
            try:
                doc = {
                    "farmerId": farmer_id,
                    "action": action,
                    "meta": meta,
                    "ts": datetime.utcnow(),
                    "timestamp": datetime.now()
                }
                col.insert_one(doc)
                return
            except Exception as e:
                print(f"DB Error audit log: {e}")
        
        # Fallback - store in memory (or print for debugging)
        self._fallback.append({
            "farmerId": farmer_id,
            "action": action,
            "meta": meta,
            "timestamp": datetime.now()
        })
    
    def get_logs(self, farmer_id: str, limit: int = 50) -> List[Dict[str, Any]]:
        """Get audit logs for a farmer"""
        col = self._get_collection()
        if col is not None:
            try:
                return [
                    clean_mongo_doc(doc) 
                    for doc in col.find({"farmerId": farmer_id}).sort("timestamp", -1).limit(limit)
                ]
            except Exception as e:
                print(f"DB Error get_logs: {e}")
        
        return [log for log in self._fallback if log["farmerId"] == farmer_id][-limit:]
    
    def get_logs_by_action(self, action: str, limit: int = 50) -> List[Dict[str, Any]]:
        """Get audit logs by action type"""
        col = self._get_collection()
        if col is not None:
            try:
                return [
                    clean_mongo_doc(doc) 
                    for doc in col.find({"action": action}).sort("timestamp", -1).limit(limit)
                ]
            except Exception as e:
                print(f"DB Error get_logs_by_action: {e}")
        
        return [log for log in self._fallback if log["action"] == action][-limit:]


def create_audit_repo(db=None):
    """Factory function for AuditRepo"""
    if db is None:
        return AuditRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        AuditRepo.set_database(db)
        return AuditRepo()
    else:
        return AuditRepoSync(db)
