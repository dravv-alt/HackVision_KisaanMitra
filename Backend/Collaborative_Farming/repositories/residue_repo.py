"""
Residue Repository for Collaborative Farming
MongoDB-integrated with async support and sync legacy wrapper
"""

from typing import List, Dict, Optional, Any
from datetime import datetime
from bson import ObjectId

from ..models import ResidueListing

try:
    from Backend.database.utils import normalize_id, clean_mongo_doc
except ImportError:
    from database.utils import normalize_id, clean_mongo_doc


class ResidueRepo:
    """Async MongoDB Residue Repository"""
    
    _db = None
    
    @classmethod
    def set_database(cls, db):
        cls._db = db
    
    @property
    def collection(self):
        if self._db is None:
            raise RuntimeError("Database not set. Call ResidueRepo.set_database(db) first.")
        return self._db.residue_listings
    
    def _map_doc_to_listing(self, doc: Dict[str, Any]) -> ResidueListing:
        """Map MongoDB document to ResidueListing model"""
        if not doc:
            return None
        
        doc = clean_mongo_doc(doc)
        
        return ResidueListing(
            residueId=doc.get("residueId", doc.get("id", "")),
            farmerId=doc.get("farmerId", ""),
            cropType=doc.get("cropType", ""),
            quantityKg=float(doc.get("quantityKg", 0)),
            expectedPricePerKg=float(doc.get("expectedPricePerKg", 0)),
            district=doc.get("district", ""),
            pincode=doc.get("pincode", ""),
            status=doc.get("status", "OPEN"),
            createdAt=doc.get("createdAt"),
            updatedAt=doc.get("updatedAt")
        )
    
    async def create_residue_listing(self, listing: ResidueListing) -> ResidueListing:
        """Create a new residue listing"""
        doc = {
            "residueId": listing.residueId,
            "farmerId": listing.farmerId,
            "cropType": listing.cropType,
            "quantityKg": listing.quantityKg,
            "expectedPricePerKg": listing.expectedPricePerKg,
            "district": listing.district,
            "pincode": listing.pincode,
            "status": listing.status if isinstance(listing.status, str) else "OPEN",
            "createdAt": datetime.now(),
            "updatedAt": datetime.now()
        }
        await self.collection.insert_one(doc)
        return listing
    
    async def list_open_residue(self, filters: Dict) -> List[ResidueListing]:
        """List open residue listings with filters"""
        query = {"status": "OPEN"}
        
        if "district" in filters:
            query["district"] = filters["district"]
        if "cropType" in filters:
            query["cropType"] = filters["cropType"]
            
        cursor = self.collection.find(query)
        results = []
        async for doc in cursor:
            results.append(self._map_doc_to_listing(doc))
        return results
    
    async def get_residue(self, residue_id: str) -> Optional[ResidueListing]:
        """Fetch a specific residue listing"""
        doc = await self.collection.find_one({"residueId": residue_id})
        return self._map_doc_to_listing(doc) if doc else None


class ResidueRepoSync:
    """Sync wrapper for legacy compatibility"""
    
    def __init__(self, db_client=None):
        self.db_client = db_client
        self._fallback: Dict[str, ResidueListing] = {}
    
    def _get_collection(self):
        if self.db_client is not None:
            return self.db_client.KisaanMitra.residue_listings
        return None
    
    def _map_doc_to_listing(self, doc: Dict[str, Any]) -> ResidueListing:
        """Map MongoDB document to ResidueListing model"""
        if not doc:
            return None
            
        doc = clean_mongo_doc(doc)
        
        return ResidueListing(
            residueId=doc.get("residueId", doc.get("id", "")),
            farmerId=doc.get("farmerId", ""),
            cropType=doc.get("cropType", ""),
            quantityKg=float(doc.get("quantityKg", 0)),
            expectedPricePerKg=float(doc.get("expectedPricePerKg", 0)),
            district=doc.get("district", ""),
            pincode=doc.get("pincode", ""),
            status=doc.get("status", "OPEN"),
            createdAt=doc.get("createdAt"),
            updatedAt=doc.get("updatedAt")
        )
    
    def create_residue_listing(self, listing: ResidueListing) -> ResidueListing:
        """Create a new residue listing"""
        col = self._get_collection()
        if col is not None:
            try:
                doc = {
                    "residueId": listing.residueId,
                    "farmerId": listing.farmerId,
                    "cropType": listing.cropType,
                    "quantityKg": listing.quantityKg,
                    "expectedPricePerKg": listing.expectedPricePerKg,
                    "district": listing.district,
                    "pincode": listing.pincode,
                    "status": listing.status if isinstance(listing.status, str) else "OPEN",
                    "createdAt": datetime.now(),
                    "updatedAt": datetime.now()
                }
                col.insert_one(doc)
                return listing
            except Exception as e:
                print(f"DB Error create_residue_listing: {e}")
        
        self._fallback[listing.residueId] = listing
        return listing

    def list_open_residue(self, filters: Dict) -> List[ResidueListing]:
        """List open residue listings with filters"""
        col = self._get_collection()
        if col is not None:
            try:
                query = {"status": "OPEN"}
                if "district" in filters:
                    query["district"] = filters["district"]
                
                return [self._map_doc_to_listing(doc) for doc in col.find(query)]
            except Exception as e:
                print(f"DB Error list_open_residue: {e}")
        
        results = [r for r in self._fallback.values() if r.status == "OPEN"]
        if "district" in filters:
            results = [r for r in results if r.district == filters["district"]]
        return results
    
    def get_residue(self, residue_id: str) -> Optional[ResidueListing]:
        """Fetch a specific residue listing"""
        col = self._get_collection()
        if col is not None:
            try:
                doc = col.find_one({"residueId": residue_id})
                if doc:
                    return self._map_doc_to_listing(doc)
            except Exception as e:
                print(f"DB Error get_residue: {e}")
        
        return self._fallback.get(residue_id)


def create_residue_repo(db=None):
    """Factory function for ResidueRepo"""
    if db is None:
        return ResidueRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        ResidueRepo.set_database(db)
        return ResidueRepo()
    else:
        return ResidueRepoSync(db)
