"""
Farmer Repository for Collaborative Farming
MongoDB-integrated with async support and sync legacy wrapper
"""

from typing import Dict, Optional, Any, List
from datetime import datetime
from bson import ObjectId

from ..models import FarmerProfile
from ..constants import Language

try:
    from Backend.database.utils import normalize_id, clean_mongo_doc, nest_location
except ImportError:
    from database.utils import normalize_id, clean_mongo_doc, nest_location


class FarmerRepo:
    """Async MongoDB Farmer Repository"""
    
    _db = None
    
    @classmethod
    def set_database(cls, db):
        cls._db = db
    
    @property
    def collection(self):
        if self._db is None:
            raise RuntimeError("Database not set. Call FarmerRepo.set_database(db) first.")
        return self._db.farmers
    
    def _map_doc_to_profile(self, doc: Dict[str, Any]) -> FarmerProfile:
        """Map MongoDB document to FarmerProfile model"""
        if not doc:
            return None
        
        doc = clean_mongo_doc(doc)
        loc = doc.get("location", {})
        
        # Parse Language
        lang_str = doc.get("language", "en")
        try:
            if lang_str == "hi":
                language = Language.HINDI
            elif lang_str == "mr":
                language = Language.MARATHI
            else:
                language = Language.ENGLISH
        except:
            language = Language.ENGLISH

        return FarmerProfile(
            farmerId=doc.get("id", ""),
            name=doc.get("name", doc.get("fullName", "Farmer")),
            language=language,
            state=loc.get("state", doc.get("state", "Unknown")),
            district=loc.get("district", doc.get("district", "Unknown")),
            pincode=loc.get("pincode", doc.get("pincode", "000000")),
            lat=loc.get("lat", doc.get("lat", 0.0)),
            lon=loc.get("lon", doc.get("lon", 0.0))
        )
    
    async def get_farmer(self, farmer_id: str) -> Optional[FarmerProfile]:
        """Fetch farmer profile"""
        # Try by normalized ID first
        doc = await self.collection.find_one({"farmerId": farmer_id})
        if doc:
            return self._map_doc_to_profile(doc)
        
        # Try by ObjectId
        if ObjectId.is_valid(farmer_id):
            doc = await self.collection.find_one({"_id": ObjectId(farmer_id)})
            if doc:
                return self._map_doc_to_profile(doc)
        
        return None
    
    async def get_farmers_by_district(self, district: str) -> List[FarmerProfile]:
        """Get all farmers in a district"""
        cursor = self.collection.find({
            "$or": [
                {"location.district": district},
                {"district": district}
            ]
        })
        results = []
        async for doc in cursor:
            results.append(self._map_doc_to_profile(doc))
        return results


class FarmerRepoSync:
    """Sync wrapper for legacy compatibility"""
    
    def __init__(self, db_client=None):
        self.db_client = db_client
        self._fallback: Dict[str, FarmerProfile] = {}
        self._seed_fallback()
    
    def _get_collection(self):
        if self.db_client:
            return self.db_client.KisaanMitra.farmers
        return None
    
    def _seed_fallback(self):
        """Seed fallback data for offline operation"""
        if "FARMER001" not in self._fallback:
            self._fallback["FARMER001"] = FarmerProfile(
                farmerId="FARMER001",
                name="Rajesh Kumar",
                language=Language.HINDI,
                state="Maharashtra",
                district="Nashik",
                pincode="422001",
                lat=20.0,
                lon=73.7
            )
        if "FARMER002" not in self._fallback:
            self._fallback["FARMER002"] = FarmerProfile(
                farmerId="FARMER002",
                name="Amit Singh",
                language=Language.ENGLISH,
                state="Maharashtra",
                district="Nashik",
                pincode="422002",
                lat=20.1,
                lon=73.8
            )
    
    def _map_doc_to_profile(self, doc: Dict[str, Any]) -> FarmerProfile:
        """Map MongoDB document to FarmerProfile model"""
        if not doc:
            return None
        
        doc = clean_mongo_doc(doc)
        loc = doc.get("location", {})
        
        # Parse Language
        lang_str = doc.get("language", "en")
        try:
            if lang_str == "hi":
                language = Language.HINDI
            elif lang_str == "mr":
                language = Language.MARATHI
            else:
                language = Language.ENGLISH
        except:
            language = Language.ENGLISH

        return FarmerProfile(
            farmerId=doc.get("id", doc.get("farmerId", "")),
            name=doc.get("name", doc.get("fullName", "Farmer")),
            language=language,
            state=loc.get("state", doc.get("state", "Unknown")),
            district=loc.get("district", doc.get("district", "Unknown")),
            pincode=loc.get("pincode", doc.get("pincode", "000000")),
            lat=loc.get("lat", doc.get("lat", 0.0)),
            lon=loc.get("lon", doc.get("lon", 0.0))
        )

    def get_farmer(self, farmer_id: str) -> Optional[FarmerProfile]:
        """Fetch farmer profile or return fallback"""
        col = self._get_collection()
        if col:
            try:
                # Try by farmerId
                doc = col.find_one({"farmerId": farmer_id})
                if doc:
                    return self._map_doc_to_profile(doc)
                
                # Try by ObjectId
                if ObjectId.is_valid(farmer_id):
                    doc = col.find_one({"_id": ObjectId(farmer_id)})
                    if doc:
                        return self._map_doc_to_profile(doc)
            except Exception as e:
                print(f"DB Error get_farmer: {e}")

        # Fallback
        if farmer_id in self._fallback:
            return self._fallback[farmer_id]
        
        return self._fallback.get("FARMER001")
    
    def get_farmers_by_district(self, district: str) -> List[FarmerProfile]:
        """Get all farmers in a district"""
        col = self._get_collection()
        if col:
            try:
                query = {
                    "$or": [
                        {"location.district": district},
                        {"district": district}
                    ]
                }
                return [self._map_doc_to_profile(doc) for doc in col.find(query)]
            except Exception as e:
                print(f"DB Error get_farmers_by_district: {e}")
        
        return [f for f in self._fallback.values() if f.district == district]


def create_farmer_repo(db=None):
    """Factory function for FarmerRepo"""
    if db is None:
        return FarmerRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        FarmerRepo.set_database(db)
        return FarmerRepo()
    else:
        return FarmerRepoSync(db)
