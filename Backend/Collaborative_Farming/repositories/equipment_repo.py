"""
Equipment Repository for Collaborative Farming
MongoDB-integrated with async support and sync legacy wrapper
"""

from typing import List, Dict, Optional, Any
from datetime import datetime
from bson import ObjectId

from ..models import EquipmentListing
from ..constants import EquipmentType, ListingStatus

try:
    from Backend.database.utils import normalize_id, clean_mongo_doc
except ImportError:
    from database.utils import normalize_id, clean_mongo_doc


class EquipmentRepo:
    """Async MongoDB Equipment Repository"""
    
    _db = None
    
    @classmethod
    def set_database(cls, db):
        cls._db = db
    
    @property
    def collection(self):
        if self._db is None:
            raise RuntimeError("Database not set. Call EquipmentRepo.set_database(db) first.")
        return self._db.equipment_listings
    
    def _map_doc_to_listing(self, doc: Dict[str, Any]) -> EquipmentListing:
        """Map MongoDB document to EquipmentListing model"""
        if not doc:
            return None
        
        doc = clean_mongo_doc(doc)
        loc = doc.get("location") if isinstance(doc.get("location"), dict) else {}
        avail = doc.get("availability") if isinstance(doc.get("availability"), list) and doc.get("availability") else []
        first_slot = avail[0] if avail and isinstance(avail[0], dict) else {}

        raw_eq = str(doc.get("equipmentType", "tractor")).strip().lower()
        try:
            equipment_type = EquipmentType(raw_eq)
        except ValueError:
            equipment_type = EquipmentType.TRACTOR

        raw_status = str(doc.get("status", "available")).strip().lower()
        try:
            status = ListingStatus(raw_status)
        except ValueError:
            status = ListingStatus.AVAILABLE

        now = datetime.now()
        return EquipmentListing(
            listingId=str(doc.get("listingId") or doc.get("id") or doc.get("_id") or ""),
            ownerFarmerId=doc.get("ownerFarmerId", ""),
            equipmentType=equipment_type,
            modelName=doc.get("modelName") or doc.get("equipmentName") or "Farm Equipment",
            pricePerDay=float(doc.get("pricePerDay", 0)),
            condition=doc.get("condition", "Good"),
            hpRequired=doc.get("hpRequired"),
            isVerified=doc.get("isVerified", True),
            availableFrom=doc.get("availableFrom") or first_slot.get("startDate") or now,
            availableTo=doc.get("availableTo") or first_slot.get("endDate") or now,
            district=doc.get("district") or loc.get("district") or "",
            pincode=doc.get("pincode") or loc.get("pincode") or "",
            status=status,
            createdAt=doc.get("createdAt") or now,
            updatedAt=doc.get("updatedAt") or now
        )
    
    async def create_listing(self, listing: EquipmentListing) -> EquipmentListing:
        """Create a new equipment listing"""
        doc = {
            "listingId": listing.listingId,
            "ownerFarmerId": listing.ownerFarmerId,
            "equipmentType": listing.equipmentType.value if hasattr(listing.equipmentType, 'value') else listing.equipmentType,
            "modelName": listing.modelName,
            "pricePerDay": listing.pricePerDay,
            "condition": listing.condition,
            "hpRequired": listing.hpRequired,
            "isVerified": listing.isVerified,
            "availableFrom": listing.availableFrom,
            "availableTo": listing.availableTo,
            "district": listing.district,
            "pincode": listing.pincode,
            "status": listing.status.value if hasattr(listing.status, 'value') else listing.status,
            "createdAt": datetime.now(),
            "updatedAt": datetime.now()
        }
        await self.collection.insert_one(doc)
        return listing
    
    async def get_listing(self, listing_id: str) -> Optional[EquipmentListing]:
        """Fetch a specific listing"""
        clauses = [{"listingId": listing_id}]
        if ObjectId.is_valid(listing_id):
            clauses.append({"_id": ObjectId(listing_id)})
        doc = await self.collection.find_one({"$or": clauses})
        return self._map_doc_to_listing(doc) if doc else None
    
    async def search_listings(self, filters: Dict) -> List[EquipmentListing]:
        """Search and filter equipment listings"""
        query = {}
        
        if "district" in filters and filters["district"]:
            d = filters["district"]
            query["$or"] = [{"district": d}, {"location.district": d}]
        if "equipmentType" in filters and filters["equipmentType"]:
            eq_type = filters["equipmentType"]
            if hasattr(eq_type, 'value'):
                eq_type = eq_type.value
            query["equipmentType"] = {"$in": [str(eq_type).lower(), str(eq_type).upper()]}
        if "status" in filters and filters["status"]:
            st = filters["status"]
            if hasattr(st, 'value'):
                st = st.value
            query["status"] = {"$in": [str(st).lower(), str(st).upper()]}
            
        cursor = self.collection.find(query)
        results = []
        async for doc in cursor:
            results.append(self._map_doc_to_listing(doc))
        return results
    
    async def update_listing_status(self, listing_id: str, status: ListingStatus) -> bool:
        """Update listing status"""
        clauses = [{"listingId": listing_id}]
        if ObjectId.is_valid(listing_id):
            clauses.append({"_id": ObjectId(listing_id)})
        result = await self.collection.update_one(
            {"$or": clauses},
            {"$set": {
                "status": status.value if hasattr(status, 'value') else status,
                "updatedAt": datetime.now()
            }}
        )
        return result.modified_count > 0


class EquipmentRepoSync:
    """Sync wrapper for legacy compatibility"""
    
    def __init__(self, db_client=None):
        self.db_client = db_client
        self._fallback: Dict[str, EquipmentListing] = {}
    
    def _get_collection(self):
        if self.db_client is not None:
            return self.db_client.KisaanMitra.equipment_listings
        return None
    
    def _map_doc_to_listing(self, doc: Dict[str, Any]) -> EquipmentListing:
        """Map MongoDB document to EquipmentListing model"""
        if not doc:
            return None
            
        doc = clean_mongo_doc(doc)
        loc = doc.get("location") if isinstance(doc.get("location"), dict) else {}
        avail = doc.get("availability") if isinstance(doc.get("availability"), list) and doc.get("availability") else []
        first_slot = avail[0] if avail and isinstance(avail[0], dict) else {}

        raw_eq = str(doc.get("equipmentType", "tractor")).strip().lower()
        try:
            equipment_type = EquipmentType(raw_eq)
        except ValueError:
            equipment_type = EquipmentType.TRACTOR

        raw_status = str(doc.get("status", "available")).strip().lower()
        try:
            status = ListingStatus(raw_status)
        except ValueError:
            status = ListingStatus.AVAILABLE

        now = datetime.now()
        return EquipmentListing(
            listingId=str(doc.get("listingId") or doc.get("id") or doc.get("_id") or ""),
            ownerFarmerId=doc.get("ownerFarmerId", ""),
            equipmentType=equipment_type,
            modelName=doc.get("modelName") or doc.get("equipmentName") or "Farm Equipment",
            pricePerDay=float(doc.get("pricePerDay", 0)),
            condition=doc.get("condition", "Good"),
            hpRequired=doc.get("hpRequired"),
            isVerified=doc.get("isVerified", True),
            availableFrom=doc.get("availableFrom") or first_slot.get("startDate") or now,
            availableTo=doc.get("availableTo") or first_slot.get("endDate") or now,
            district=doc.get("district") or loc.get("district") or "",
            pincode=doc.get("pincode") or loc.get("pincode") or "",
            status=status,
            createdAt=doc.get("createdAt") or now,
            updatedAt=doc.get("updatedAt") or now
        )
    
    def create_listing(self, listing: EquipmentListing) -> EquipmentListing:
        """Create a new equipment listing"""
        col = self._get_collection()
        if col is not None:
            try:
                doc = {
                    "listingId": listing.listingId,
                    "ownerFarmerId": listing.ownerFarmerId,
                    "equipmentType": listing.equipmentType.value if hasattr(listing.equipmentType, 'value') else listing.equipmentType,
                    "modelName": listing.modelName,
                    "pricePerDay": listing.pricePerDay,
                    "condition": listing.condition,
                    "hpRequired": listing.hpRequired,
                    "isVerified": listing.isVerified,
                    "availableFrom": listing.availableFrom,
                    "availableTo": listing.availableTo,
                    "district": listing.district,
                    "pincode": listing.pincode,
                    "status": listing.status.value if hasattr(listing.status, 'value') else listing.status,
                    "createdAt": datetime.now(),
                    "updatedAt": datetime.now()
                }
                col.insert_one(doc)
                return listing
            except Exception as e:
                print(f"DB Error create_listing: {e}")

        self._fallback[listing.listingId] = listing
        return listing

    def get_listing(self, listing_id: str) -> Optional[EquipmentListing]:
        """Fetch a specific listing"""
        col = self._get_collection()
        if col is not None:
            try:
                clauses = [{"listingId": listing_id}]
                if ObjectId.is_valid(listing_id):
                    clauses.append({"_id": ObjectId(listing_id)})
                doc = col.find_one({"$or": clauses})
                if doc:
                    return self._map_doc_to_listing(doc)
            except Exception as e:
                print(f"DB Error get_listing: {e}")
                
        return self._fallback.get(listing_id)

    def search_listings(self, filters: Dict) -> List[EquipmentListing]:
        """Search and filter equipment listings"""
        col = self._get_collection()
        if col is not None:
            try:
                query = {}
                if "district" in filters and filters["district"]:
                    d = filters["district"]
                    query["$or"] = [{"district": d}, {"location.district": d}]
                if "equipmentType" in filters and filters["equipmentType"]:
                    eq_type = filters["equipmentType"]
                    if hasattr(eq_type, 'value'):
                        eq_type = eq_type.value
                    query["equipmentType"] = {"$in": [str(eq_type).lower(), str(eq_type).upper()]}
                if "status" in filters and filters["status"]:
                    st = filters["status"]
                    if hasattr(st, 'value'):
                        st = st.value
                    query["status"] = {"$in": [str(st).lower(), str(st).upper()]}
                
                return [self._map_doc_to_listing(doc) for doc in col.find(query)]
            except Exception as e:
                print(f"DB Error search_listings: {e}")

        results = list(self._fallback.values())
        
        if "district" in filters and filters["district"]:
            results = [r for r in results if r.district == filters["district"]]
        if "equipmentType" in filters and filters["equipmentType"]:
            results = [r for r in results if r.equipmentType == filters["equipmentType"]]
        if "status" in filters and filters["status"]:
            results = [r for r in results if r.status == filters["status"]]
            
        return results

    def update_listing_status(self, listing_id: str, status: ListingStatus) -> bool:
        """Update listing status"""
        col = self._get_collection()
        if col is not None:
            try:
                clauses = [{"listingId": listing_id}]
                if ObjectId.is_valid(listing_id):
                    clauses.append({"_id": ObjectId(listing_id)})
                result = col.update_one(
                    {"$or": clauses},
                    {"$set": {
                        "status": status.value if hasattr(status, 'value') else status,
                        "updatedAt": datetime.now()
                    }}
                )
                return result.modified_count > 0
            except Exception as e:
                print(f"DB Error update_listing_status: {e}")

        if listing_id in self._fallback:
            self._fallback[listing_id].status = status
            self._fallback[listing_id].updatedAt = datetime.now()
            return True
        return False


def create_equipment_repo(db=None):
    """Factory function for EquipmentRepo"""
    if db is None:
        return EquipmentRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        EquipmentRepo.set_database(db)
        return EquipmentRepo()
    else:
        return EquipmentRepoSync(db)