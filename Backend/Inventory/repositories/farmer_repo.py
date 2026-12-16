"""
Farmer Repository with MongoDB Integration
"""

from typing import Optional, List, Dict, Any
import logging

from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId

from ..models import FarmerProfile
from ..constants import Language

logger = logging.getLogger(__name__)

COLLECTION_NAME = "farmers"


class FarmerRepo:
    """Repository for farmer data with MongoDB backend"""
    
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
    
    async def get_farmer(self, farmer_id: str) -> Optional[FarmerProfile]:
        """
        Get farmer profile by ID from MongoDB
        """
        try:
            # Farmers use string IDs (F001, F002, etc.)
            doc = await self.collection.find_one({"_id": farmer_id})
            
            if not doc:
                logger.warning(f"Farmer {farmer_id} not found")
                return None
            
            return self._doc_to_model(doc)
            
        except Exception as e:
            logger.error(f"Error getting farmer {farmer_id}: {e}")
            return None
    
    async def get_all_farmers(self) -> List[FarmerProfile]:
        """Get all farmers"""
        try:
            farmers = []
            cursor = self.collection.find({})
            async for doc in cursor:
                farmer = self._doc_to_model(doc)
                if farmer:
                    farmers.append(farmer)
            return farmers
        except Exception as e:
            logger.error(f"Error getting all farmers: {e}")
            return []
    
    async def create_farmer(self, farmer: FarmerProfile) -> FarmerProfile:
        """Create a new farmer"""
        try:
            doc = self._model_to_doc(farmer)
            doc["_id"] = farmer.farmerId
            await self.collection.insert_one(doc)
            return farmer
        except Exception as e:
            logger.error(f"Error creating farmer: {e}")
            raise
    
    async def update_farmer(self, farmer_id: str, updates: Dict[str, Any]) -> Optional[FarmerProfile]:
        """Update farmer profile"""
        try:
            result = await self.collection.update_one(
                {"_id": farmer_id},
                {"$set": updates}
            )
            if result.modified_count > 0:
                return await self.get_farmer(farmer_id)
            return None
        except Exception as e:
            logger.error(f"Error updating farmer {farmer_id}: {e}")
            raise
    
    def _doc_to_model(self, doc: Dict[str, Any]) -> Optional[FarmerProfile]:
        """Convert MongoDB document to FarmerProfile"""
        if not doc:
            return None
        
        try:
            # Handle nested location
            location = doc.get("location", {})
            
            # Map language
            lang_str = doc.get("language", "hi")
            try:
                language = Language(lang_str) if lang_str in [l.value for l in Language] else Language.HINDI
            except:
                language = Language.HINDI
            
            return FarmerProfile(
                farmerId=str(doc.get("_id", "")),
                language=language,
                state=location.get("state") or doc.get("state"),
                district=location.get("district") or doc.get("district"),
                pincode=location.get("pincode") or doc.get("pincode")
            )
        except Exception as e:
            logger.error(f"Error converting farmer document: {e}")
            return None
    
    def _model_to_doc(self, farmer: FarmerProfile) -> Dict[str, Any]:
        """Convert FarmerProfile to MongoDB document"""
        return {
            "location": {
                "state": farmer.state,
                "district": farmer.district,
                "pincode": farmer.pincode
            },
            "language": farmer.language.value if hasattr(farmer.language, 'value') else str(farmer.language)
        }


# ============================================================================
# LEGACY SYNC WRAPPER
# ============================================================================
class FarmerRepoSync:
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
        return self.db["farmers"]
    
    def get_farmer(self, farmer_id: str) -> Optional[FarmerProfile]:
        """Get farmer profile from MongoDB"""
        try:
            doc = self.collection.find_one({"farmerId": farmer_id})
            if not doc:
                # Try by _id
                if ObjectId.is_valid(farmer_id):
                    doc = self.collection.find_one({"_id": ObjectId(farmer_id)})
            
            return self._doc_to_model(doc) if doc else None
        except Exception as e:
            logger.error(f"Error getting farmer: {e}")
            return None
    
    def list_farmers(self, district: str = None) -> List[FarmerProfile]:
        """List farmers, optionally filtered by district"""
        try:
            query = {}
            if district:
                query["$or"] = [
                    {"location.district": district},
                    {"district": district}
                ]
            
            farmers = []
            cursor = self.collection.find(query)
            
            for doc in cursor:
                farmer = self._doc_to_model(doc)
                if farmer:
                    farmers.append(farmer)
            
            return farmers
        except Exception as e:
            logger.error(f"Error listing farmers: {e}")
            return []
    
    def _doc_to_model(self, doc: Dict[str, Any]) -> Optional[FarmerProfile]:
        """Convert MongoDB document to FarmerProfile"""
        if not doc:
            return None
        
        try:
            loc = doc.get("location", {})
            return FarmerProfile(
                farmerId=doc.get("farmerId", str(doc.get("_id", ""))),
                name=doc.get("name", doc.get("fullName", "")),
                phone=doc.get("phone", ""),
                district=loc.get("district", doc.get("district", "")),
                state=loc.get("state", doc.get("state", "")),
                pincode=loc.get("pincode", doc.get("pincode", ""))
            )
        except Exception as e:
            logger.error(f"Error converting farmer document: {e}")
            return None


def create_farmer_repo(db=None):
    """Factory function to create farmer repository"""
    if db is None:
        return FarmerRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        return FarmerRepo(db)
    else:
        return FarmerRepoSync(db)
