"""
Farmer Repository with MongoDB Integration
Shared farmer data access for Gov_Schemes module.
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
            doc = await self.collection.find_one({"_id": farmer_id})
            
            if not doc:
                logger.warning(f"Farmer {farmer_id} not found")
                return None
            
            return self._doc_to_model(doc)
            
        except Exception as e:
            logger.error(f"Error getting farmer {farmer_id}: {e}")
            return None
    
    async def get_farmers_by_state(self, state: str) -> List[FarmerProfile]:
        """Get all farmers in a state"""
        try:
            farmers = []
            cursor = self.collection.find({"location.state": state})
            
            async for doc in cursor:
                farmer = self._doc_to_model(doc)
                if farmer:
                    farmers.append(farmer)
            
            return farmers
        except Exception as e:
            logger.error(f"Error getting farmers by state: {e}")
            return []
    
    def _doc_to_model(self, doc: Dict[str, Any]) -> Optional[FarmerProfile]:
        """Convert MongoDB document to FarmerProfile"""
        if not doc:
            return None
        
        try:
            location = doc.get("location", {})
            lang_str = doc.get("language", "hi")
            
            try:
                language = Language(lang_str)
            except ValueError:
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
            clauses = [{"_id": farmer_id}, {"farmerId": farmer_id}]
            if ObjectId.is_valid(farmer_id):
                clauses.append({"_id": ObjectId(farmer_id)})
            doc = self.collection.find_one({"$or": clauses})
            return self._doc_to_model(doc) if doc else None
        except Exception as e:
            logger.error(f"Error getting farmer: {e}")
            return None
    
    def _doc_to_model(self, doc: Dict[str, Any]) -> Optional[FarmerProfile]:
        """Convert MongoDB document to FarmerProfile"""
        if not doc:
            return None
        
        try:
            loc = doc.get("location", {})
            return FarmerProfile(
                farmerId=doc.get("farmerId", str(doc.get("_id", ""))),
                name=doc.get("name", doc.get("fullName", "Farmer")),
                phone=doc.get("phone", ""),
                state=loc.get("state", doc.get("state", "")),
                district=loc.get("district", doc.get("district", "")),
                landArea=float(doc.get("landArea", doc.get("landSizeAcres", doc.get("totalLandAcres", 0))) or 0),
                annualIncome=float(doc.get("annualIncome", 0) or 0)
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
