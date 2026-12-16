"""
Crop Repository - MongoDB Integration
Links financial transactions to specific crops from farmer_crops collection.
"""

from typing import List, Dict, Optional, Any
import logging

from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId

logger = logging.getLogger(__name__)

COLLECTION_NAME = "farmer_crops"


class CropRepo:
    """
    Repository for crop context with MongoDB backend
    """

    def __init__(self, db: Optional[AsyncIOMotorDatabase] = None):
        """Initialize with database connection"""
        self.db = db
    
    def set_database(self, db: AsyncIOMotorDatabase):
        """Set the database connection"""
        self.db = db
    
    @property
    def collection(self):
        if self.db is None:
            raise RuntimeError("Database not initialized")
        return self.db[COLLECTION_NAME]

    async def get_active_crops(self, farmerId: str, season: Optional[str] = None) -> List[Dict]:
        """
        Get active crops for a farmer from MongoDB
        
        Args:
            farmerId: Farmer ID
            season: Optional season filter
            
        Returns:
            List of crop dictionaries
        """
        try:
            query = {"farmerId": farmerId, "status": "active"}
            if season:
                query["season"] = season
            
            crops = []
            cursor = self.collection.find(query)
            
            async for doc in cursor:
                crops.append(self._doc_to_dict(doc))
            
            return crops
            
        except Exception as e:
            logger.error(f"Error getting active crops: {e}")
            return []
    
    async def get_all_farmer_crops(self, farmerId: str) -> List[Dict]:
        """Get all crops for a farmer (any status)"""
        try:
            crops = []
            cursor = self.collection.find({"farmerId": farmerId})
            
            async for doc in cursor:
                crops.append(self._doc_to_dict(doc))
            
            return crops
            
        except Exception as e:
            logger.error(f"Error getting all farmer crops: {e}")
            return []

    async def get_crop_by_id(self, cropId: str) -> Optional[Dict]:
        """Get a specific crop by ID"""
        try:
            query = {"_id": ObjectId(cropId)} if ObjectId.is_valid(cropId) else {"_id": cropId}
            doc = await self.collection.find_one(query)
            return self._doc_to_dict(doc) if doc else None
        except Exception as e:
            logger.error(f"Error getting crop by id: {e}")
            return None
    
    async def get_crop_by_key(self, farmerId: str, cropKey: str, season: Optional[str] = None) -> Optional[Dict]:
        """Get a crop by farmer ID and crop key"""
        try:
            query = {"farmerId": farmerId, "cropKey": cropKey}
            if season:
                query["season"] = season
            
            doc = await self.collection.find_one(query)
            return self._doc_to_dict(doc) if doc else None
        except Exception as e:
            logger.error(f"Error getting crop by key: {e}")
            return None
    
    def _doc_to_dict(self, doc: Dict[str, Any]) -> Dict:
        """Convert MongoDB document to dictionary"""
        if not doc:
            return {}
        
        return {
            "cropId": str(doc.get("_id", "")),
            "farmerId": doc.get("farmerId", ""),
            "cropKey": doc.get("cropKey", ""),
            "cropName": doc.get("cropKey", "").title(),  # Capitalize crop name
            "cropNameHindi": "",  # Can be fetched from crops_master if needed
            "season": doc.get("season", ""),
            "status": doc.get("status", "active"),
            "stage": doc.get("stage", ""),
            "landArea": doc.get("areaAllocatedAcres", 0),
            "sowingDate": doc.get("sowingDate"),
            "expectedHarvestDate": doc.get("expectedHarvestDate"),
        }


# ============================================================================
# LEGACY SYNC WRAPPER
# ============================================================================
class CropRepoSync:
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
        return self.db["farmer_crops"]

    def get_active_crops(self, farmerId: str, season: Optional[str] = None) -> List[Dict]:
        """Get active crops for a farmer from MongoDB"""
        try:
            query = {"farmerId": farmerId, "status": {"$ne": "completed"}}
            if season:
                query["season"] = season
            
            crops = []
            cursor = self.collection.find(query)
            
            for doc in cursor:
                crop = self._doc_to_dict(doc)
                if crop:
                    crops.append(crop)
            
            return crops
            
        except Exception as e:
            logger.error(f"Error getting active crops: {e}")
            return []

    def get_crop_by_id(self, cropId: str) -> Optional[Dict]:
        """Get a specific crop by ID"""
        try:
            # Try by string ID
            doc = self.collection.find_one({"cropId": cropId})
            if doc:
                return self._doc_to_dict(doc)
            
            # Try by ObjectId
            if ObjectId.is_valid(cropId):
                doc = self.collection.find_one({"_id": ObjectId(cropId)})
                if doc:
                    return self._doc_to_dict(doc)
            
            return None
        except Exception as e:
            logger.error(f"Error getting crop: {e}")
            return None

    def list_crops_for_farmer(self, farmerId: str) -> List[Dict]:
        """Get all crops for a farmer"""
        try:
            crops = []
            cursor = self.collection.find({"farmerId": farmerId})
            
            for doc in cursor:
                crop = self._doc_to_dict(doc)
                if crop:
                    crops.append(crop)
            
            return crops
        except Exception as e:
            logger.error(f"Error listing crops: {e}")
            return []

    def _doc_to_dict(self, doc: Dict[str, Any]) -> Optional[Dict]:
        """Convert MongoDB document to dict"""
        if not doc:
            return None
        
        try:
            return {
                "cropId": str(doc.get("_id", doc.get("cropId", ""))),
                "farmerId": doc.get("farmerId", ""),
                "cropName": doc.get("cropName", ""),
                "cropNameHindi": doc.get("cropNameHindi", ""),
                "season": doc.get("season", ""),
                "status": doc.get("status", "active"),
                "landArea": doc.get("landArea", 0),
                "expectedYield": doc.get("expectedYield", 0),
                "actualYield": doc.get("actualYield", 0),
            }
        except Exception as e:
            logger.error(f"Error converting crop document: {e}")
            return None


def create_crop_repo(db=None):
    """Factory function to create crop repository"""
    if db is None:
        return CropRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        return CropRepo(db)
    else:
        return CropRepoSync(db)
