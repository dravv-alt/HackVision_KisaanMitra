"""
Rental Repository for Collaborative Farming
MongoDB-integrated with async support and sync legacy wrapper
"""

from typing import List, Dict, Optional, Any
from datetime import datetime
from bson import ObjectId

from ..models import RentalRequest
from ..constants import RentalStatus, PaymentMethod

try:
    from Backend.database.utils import normalize_id, clean_mongo_doc
except ImportError:
    from database.utils import normalize_id, clean_mongo_doc


class RentalRepo:
    """Async MongoDB Rental Repository"""
    
    _db = None
    
    @classmethod
    def set_database(cls, db):
        cls._db = db
    
    @property
    def collection(self):
        if self._db is None:
            raise RuntimeError("Database not set. Call RentalRepo.set_database(db) first.")
        return self._db.rental_requests
    
    def _map_doc_to_rental(self, doc: Dict[str, Any]) -> RentalRequest:
        """Map MongoDB document to RentalRequest model"""
        if not doc:
            return None
        
        doc = clean_mongo_doc(doc)
        
        # Parse enums safely (case-insensitive)
        raw_status = str(doc.get("status", "requested")).strip().lower()
        try:
            status = RentalStatus(raw_status)
        except ValueError:
            status = RentalStatus.REQUESTED

        raw_payment = str(doc.get("paymentMethod", "pay_on_delivery")).strip().lower()
        if raw_payment == "cash_on_delivery":
            raw_payment = PaymentMethod.CASH_ON_DELIVERY.value
        try:
            payment = PaymentMethod(raw_payment)
        except ValueError:
            payment = PaymentMethod.CASH_ON_DELIVERY

        now = datetime.now()
        return RentalRequest(
            rentalId=str(doc.get("rentalId") or doc.get("id") or doc.get("_id") or ""),
            listingId=str(doc.get("listingId", "")),
            renterFarmerId=doc.get("renterFarmerId", ""),
            ownerFarmerId=doc.get("ownerFarmerId", ""),
            startDate=doc.get("startDate") or now,
            endDate=doc.get("endDate") or now,
            totalAmount=float(doc.get("totalAmount", 0)),
            serviceFee=float(doc.get("serviceFee", 0)),
            paymentMethod=payment,
            status=status,
            createdAt=doc.get("createdAt") or now,
            updatedAt=doc.get("updatedAt") or now
        )
    
    async def create_rental_request(self, request: RentalRequest) -> RentalRequest:
        """Create a new rental request"""
        doc = {
            "rentalId": request.rentalId,
            "listingId": request.listingId,
            "renterFarmerId": request.renterFarmerId,
            "ownerFarmerId": request.ownerFarmerId,
            "startDate": request.startDate,
            "endDate": request.endDate,
            "totalAmount": request.totalAmount,
            "serviceFee": request.serviceFee,
            "paymentMethod": request.paymentMethod.value if hasattr(request.paymentMethod, 'value') else request.paymentMethod,
            "status": request.status.value if hasattr(request.status, 'value') else request.status,
            "createdAt": datetime.now(),
            "updatedAt": datetime.now()
        }
        await self.collection.insert_one(doc)
        return request
    
    async def get_rental(self, rental_id: str) -> Optional[RentalRequest]:
        """Fetch a specific rental request"""
        clauses = [{"rentalId": rental_id}]
        if ObjectId.is_valid(rental_id):
            clauses.append({"_id": ObjectId(rental_id)})
        doc = await self.collection.find_one({"$or": clauses})
        return self._map_doc_to_rental(doc) if doc else None
    
    async def list_rentals_by_farmer(self, farmer_id: str, as_owner: bool = False) -> List[RentalRequest]:
        """List rentals for a farmer (as renter or owner)"""
        field = "ownerFarmerId" if as_owner else "renterFarmerId"
        cursor = self.collection.find({field: farmer_id})
        results = []
        async for doc in cursor:
            results.append(self._map_doc_to_rental(doc))
        return results
    
    async def update_rental_status(self, rental_id: str, status: RentalStatus) -> bool:
        """Update rental status"""
        clauses = [{"rentalId": rental_id}]
        if ObjectId.is_valid(rental_id):
            clauses.append({"_id": ObjectId(rental_id)})
        result = await self.collection.update_one(
            {"$or": clauses},
            {"$set": {
                "status": status.value if hasattr(status, 'value') else status,
                "updatedAt": datetime.now()
            }}
        )
        return result.modified_count > 0


class RentalRepoSync:
    """Sync wrapper for legacy compatibility"""
    
    def __init__(self, db_client=None):
        self.db_client = db_client
        self._fallback: Dict[str, RentalRequest] = {}
    
    def _get_collection(self):
        if self.db_client is not None:
            return self.db_client.KisaanMitra.rental_requests
        return None
    
    def _map_doc_to_rental(self, doc: Dict[str, Any]) -> RentalRequest:
        """Map MongoDB document to RentalRequest model"""
        if not doc:
            return None
            
        doc = clean_mongo_doc(doc)
        
        raw_status = str(doc.get("status", "requested")).strip().lower()
        try:
            status = RentalStatus(raw_status)
        except ValueError:
            status = RentalStatus.REQUESTED

        raw_payment = str(doc.get("paymentMethod", "pay_on_delivery")).strip().lower()
        if raw_payment == "cash_on_delivery":
            raw_payment = PaymentMethod.CASH_ON_DELIVERY.value
        try:
            payment = PaymentMethod(raw_payment)
        except ValueError:
            payment = PaymentMethod.CASH_ON_DELIVERY

        now = datetime.now()
        return RentalRequest(
            rentalId=str(doc.get("rentalId") or doc.get("id") or doc.get("_id") or ""),
            listingId=str(doc.get("listingId", "")),
            renterFarmerId=doc.get("renterFarmerId", ""),
            ownerFarmerId=doc.get("ownerFarmerId", ""),
            startDate=doc.get("startDate") or now,
            endDate=doc.get("endDate") or now,
            totalAmount=float(doc.get("totalAmount", 0)),
            serviceFee=float(doc.get("serviceFee", 0)),
            paymentMethod=payment,
            status=status,
            createdAt=doc.get("createdAt") or now,
            updatedAt=doc.get("updatedAt") or now
        )
    
    def create_rental_request(self, request: RentalRequest) -> RentalRequest:
        """Create a new rental request"""
        col = self._get_collection()
        if col is not None:
            try:
                doc = {
                    "rentalId": request.rentalId,
                    "listingId": request.listingId,
                    "renterFarmerId": request.renterFarmerId,
                    "ownerFarmerId": request.ownerFarmerId,
                    "startDate": request.startDate,
                    "endDate": request.endDate,
                    "totalAmount": request.totalAmount,
                    "serviceFee": request.serviceFee,
                    "paymentMethod": request.paymentMethod.value if hasattr(request.paymentMethod, 'value') else request.paymentMethod,
                    "status": request.status.value if hasattr(request.status, 'value') else request.status,
                    "createdAt": datetime.now(),
                    "updatedAt": datetime.now()
                }
                col.insert_one(doc)
                return request
            except Exception as e:
                print(f"DB Error create_rental_request: {e}")
        
        self._fallback[request.rentalId] = request
        return request

    def get_rental(self, rental_id: str) -> Optional[RentalRequest]:
        """Fetch a specific rental request"""
        col = self._get_collection()
        if col is not None:
            try:
                clauses = [{"rentalId": rental_id}]
                if ObjectId.is_valid(rental_id):
                    clauses.append({"_id": ObjectId(rental_id)})
                doc = col.find_one({"$or": clauses})
                if doc:
                    return self._map_doc_to_rental(doc)
            except Exception as e:
                print(f"DB Error get_rental: {e}")
        
        return self._fallback.get(rental_id)

    def list_rentals_by_farmer(self, farmer_id: str, as_owner: bool = False) -> List[RentalRequest]:
        """List rentals for a farmer (as renter or owner)"""
        col = self._get_collection()
        if col is not None:
            try:
                field = "ownerFarmerId" if as_owner else "renterFarmerId"
                return [self._map_doc_to_rental(doc) for doc in col.find({field: farmer_id})]
            except Exception as e:
                print(f"DB Error list_rentals_by_farmer: {e}")
        
        if as_owner:
            return [r for r in self._fallback.values() if r.ownerFarmerId == farmer_id]
        return [r for r in self._fallback.values() if r.renterFarmerId == farmer_id]

    def update_rental_status(self, rental_id: str, status: RentalStatus) -> bool:
        """Update rental status"""
        col = self._get_collection()
        if col is not None:
            try:
                clauses = [{"rentalId": rental_id}]
                if ObjectId.is_valid(rental_id):
                    clauses.append({"_id": ObjectId(rental_id)})
                result = col.update_one(
                    {"$or": clauses},
                    {"$set": {
                        "status": status.value if hasattr(status, 'value') else status,
                        "updatedAt": datetime.now()
                    }}
                )
                return result.modified_count > 0
            except Exception as e:
                print(f"DB Error update_rental_status: {e}")
        
        if rental_id in self._fallback:
            self._fallback[rental_id].status = status
            self._fallback[rental_id].updatedAt = datetime.now()
            return True
        return False


def create_rental_repo(db=None):
    """Factory function for RentalRepo"""
    if db is None:
        return RentalRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        RentalRepo.set_database(db)
        return RentalRepo()
    else:
        return RentalRepoSync(db)
