"""
Land Pooling Repository for Collaborative Farming
MongoDB-integrated with async support and sync legacy wrapper
"""

from typing import List, Dict, Optional, Any
from datetime import datetime
from bson import ObjectId

from ..models import LandPoolRequest
from ..constants import PoolStatus, PoolRequestType, PoolStage

try:
    from Backend.database.utils import normalize_id, clean_mongo_doc
except ImportError:
    from database.utils import normalize_id, clean_mongo_doc


class LandPoolRepo:
    """Async MongoDB Land Pool Repository"""
    
    _db = None
    
    @classmethod
    def set_database(cls, db):
        cls._db = db
    
    @property
    def collection(self):
        if self._db is None:
            raise RuntimeError("Database not set. Call LandPoolRepo.set_database(db) first.")
        return self._db.land_pool_requests
    
    def _map_doc_to_request(self, doc: Dict[str, Any]) -> LandPoolRequest:
        """Map MongoDB document to LandPoolRequest model"""
        if not doc:
            return None
        
        doc = clean_mongo_doc(doc)
        loc = doc.get("location") if isinstance(doc.get("location"), dict) else {}

        raw_type = str(doc.get("requestType", "pool_land")).strip().lower()
        if raw_type in {"seek_land", "seek_partner"}:
            request_type = PoolRequestType.SEEK_PARTNER
        elif raw_type in {"offer_land", "joint_selling", "pool_land"}:
            request_type = PoolRequestType.POOL_LAND
        else:
            try:
                request_type = PoolRequestType(raw_type)
            except ValueError:
                request_type = PoolRequestType.POOL_LAND

        raw_status = str(doc.get("status", "open")).strip().lower()
        try:
            status = PoolStatus(raw_status)
        except ValueError:
            status = PoolStatus.OPEN

        raw_stage = str(doc.get("currentStage", "formation")).strip().lower()
        if raw_stage == "active":
            raw_stage = PoolStage.NEGOTIATION.value
        try:
            stage = PoolStage(raw_stage)
        except ValueError:
            stage = PoolStage.FORMATION

        joined = list(doc.get("joinedFarmers") or [])
        if not joined and isinstance(doc.get("participants"), list):
            joined = [p.get("farmerId") for p in doc["participants"] if isinstance(p, dict) and p.get("farmerId")]

        now = datetime.now()
        return LandPoolRequest(
            requestId=str(doc.get("requestId") or doc.get("id") or doc.get("_id") or ""),
            farmerId=doc.get("farmerId", ""),
            requestType=request_type,
            landSizeAcres=float(doc.get("landSizeAcres", 0) or 0),
            cropPreference=doc.get("cropPreference") or doc.get("cropKey") or "",
            season=doc.get("season", ""),
            expectedMembers=doc.get("expectedMembers"),
            joinedFarmers=joined,
            district=doc.get("district") or loc.get("district") or "",
            pincode=doc.get("pincode") or loc.get("pincode") or "",
            currentStage=stage,
            progressPct=int(doc.get("progressPct") or 0),
            targetPrice=doc.get("targetPrice"),
            highestBid=doc.get("highestBid"),
            sellingWindow=doc.get("sellingWindow"),
            totalQuantity=float(doc.get("totalQuantity") or 0),
            keyBenefit=doc.get("keyBenefit") or doc.get("termsDescription"),
            status=status,
            createdAt=doc.get("createdAt") or now,
            updatedAt=doc.get("updatedAt") or now
        )
    
    async def create_pool_request(self, req: LandPoolRequest) -> LandPoolRequest:
        """Create a new land pooling request"""
        doc = {
            "requestId": req.requestId,
            "farmerId": req.farmerId,
            "requestType": req.requestType.value if hasattr(req.requestType, 'value') else req.requestType,
            "landSizeAcres": req.landSizeAcres,
            "cropPreference": req.cropPreference,
            "season": req.season,
            "expectedMembers": req.expectedMembers,
            "joinedFarmers": req.joinedFarmers or [],
            "district": req.district,
            "pincode": req.pincode,
            "currentStage": req.currentStage.value if hasattr(req.currentStage, 'value') else req.currentStage,
            "progressPct": req.progressPct,
            "targetPrice": req.targetPrice,
            "highestBid": req.highestBid,
            "sellingWindow": req.sellingWindow,
            "totalQuantity": req.totalQuantity,
            "keyBenefit": req.keyBenefit,
            "status": req.status.value if hasattr(req.status, 'value') else req.status,
            "createdAt": datetime.now(),
            "updatedAt": datetime.now()
        }
        await self.collection.insert_one(doc)
        return req
    
    async def get_request(self, request_id: str) -> Optional[LandPoolRequest]:
        """Fetch a specific pool request"""
        clauses = [{"requestId": request_id}]
        if ObjectId.is_valid(request_id):
            clauses.append({"_id": ObjectId(request_id)})
        doc = await self.collection.find_one({"$or": clauses})
        return self._map_doc_to_request(doc) if doc else None
    
    async def list_open_requests(self, filters: Dict) -> List[LandPoolRequest]:
        """List open pooling requests with filters"""
        query: Dict[str, Any] = {"status": {"$in": ["open", "OPEN"]}}
        
        if filters.get("district"):
            d = filters["district"]
            query["$or"] = [{"district": d}, {"location.district": d}]
        if filters.get("cropPreference"):
            query["cropPreference"] = filters["cropPreference"]
        if filters.get("season"):
            query["season"] = filters["season"]
            
        cursor = self.collection.find(query)
        results = []
        async for doc in cursor:
            results.append(self._map_doc_to_request(doc))
        return results
    
    async def join_request(self, request_id: str, farmer_id: str) -> bool:
        """Add a farmer to a pooling request"""
        request = await self.get_request(request_id)
        if not request:
            return False
            
        if farmer_id in request.joinedFarmers:
            return True
            
        new_status = request.status.value if hasattr(request.status, 'value') else str(request.status).lower()
        if request.expectedMembers and len(request.joinedFarmers) + 1 >= request.expectedMembers:
            new_status = PoolStatus.MATCHED.value
        
        clauses = [{"requestId": request_id}]
        if ObjectId.is_valid(request_id):
            clauses.append({"_id": ObjectId(request_id)})
        await self.collection.update_one(
            {"$or": clauses},
            {
                "$push": {"joinedFarmers": farmer_id},
                "$set": {
                    "status": new_status,
                    "updatedAt": datetime.now()
                }
            }
        )
        return True

    async def update_pool_stage(self, request_id: str, stage: PoolStage, progress_pct: int) -> bool:
        """Update pool workflow stage and progress percentage"""
        clauses = [{"requestId": request_id}]
        if ObjectId.is_valid(request_id):
            clauses.append({"_id": ObjectId(request_id)})
        result = await self.collection.update_one(
            {"$or": clauses},
            {"$set": {
                "currentStage": stage.value if hasattr(stage, "value") else stage,
                "progressPct": progress_pct,
                "updatedAt": datetime.now(),
            }},
        )
        return result.modified_count > 0

    async def update_pool_status(self, request_id: str, status: PoolStatus) -> bool:
        """Update pool status"""
        clauses = [{"requestId": request_id}]
        if ObjectId.is_valid(request_id):
            clauses.append({"_id": ObjectId(request_id)})
        result = await self.collection.update_one(
            {"$or": clauses},
            {"$set": {
                "status": status.value if hasattr(status, "value") else status,
                "updatedAt": datetime.now(),
            }},
        )
        return result.modified_count > 0


class LandPoolRepoSync:
    """Sync wrapper for legacy compatibility"""
    
    def __init__(self, db_client=None):
        self.db_client = db_client
        self._fallback: Dict[str, LandPoolRequest] = {}
    
    def _get_collection(self):
        if self.db_client is not None:
            return self.db_client.KisaanMitra.land_pool_requests
        return None
    
    def _map_doc_to_request(self, doc: Dict[str, Any]) -> LandPoolRequest:
        """Map MongoDB document to LandPoolRequest model"""
        if not doc:
            return None
            
        doc = clean_mongo_doc(doc)
        loc = doc.get("location") if isinstance(doc.get("location"), dict) else {}

        raw_type = str(doc.get("requestType", "pool_land")).strip().lower()
        if raw_type in {"seek_land", "seek_partner"}:
            request_type = PoolRequestType.SEEK_PARTNER
        elif raw_type in {"offer_land", "joint_selling", "pool_land"}:
            request_type = PoolRequestType.POOL_LAND
        else:
            try:
                request_type = PoolRequestType(raw_type)
            except ValueError:
                request_type = PoolRequestType.POOL_LAND

        raw_status = str(doc.get("status", "open")).strip().lower()
        try:
            status = PoolStatus(raw_status)
        except ValueError:
            status = PoolStatus.OPEN

        raw_stage = str(doc.get("currentStage", "formation")).strip().lower()
        if raw_stage == "active":
            raw_stage = PoolStage.NEGOTIATION.value
        try:
            stage = PoolStage(raw_stage)
        except ValueError:
            stage = PoolStage.FORMATION

        joined = list(doc.get("joinedFarmers") or [])
        if not joined and isinstance(doc.get("participants"), list):
            joined = [p.get("farmerId") for p in doc["participants"] if isinstance(p, dict) and p.get("farmerId")]

        now = datetime.now()
        return LandPoolRequest(
            requestId=str(doc.get("requestId") or doc.get("id") or doc.get("_id") or ""),
            farmerId=doc.get("farmerId", ""),
            requestType=request_type,
            landSizeAcres=float(doc.get("landSizeAcres", 0) or 0),
            cropPreference=doc.get("cropPreference") or doc.get("cropKey") or "",
            season=doc.get("season", ""),
            expectedMembers=doc.get("expectedMembers"),
            joinedFarmers=joined,
            district=doc.get("district") or loc.get("district") or "",
            pincode=doc.get("pincode") or loc.get("pincode") or "",
            currentStage=stage,
            progressPct=int(doc.get("progressPct") or 0),
            targetPrice=doc.get("targetPrice"),
            highestBid=doc.get("highestBid"),
            sellingWindow=doc.get("sellingWindow"),
            totalQuantity=float(doc.get("totalQuantity") or 0),
            keyBenefit=doc.get("keyBenefit") or doc.get("termsDescription"),
            status=status,
            createdAt=doc.get("createdAt") or now,
            updatedAt=doc.get("updatedAt") or now
        )
    
    def create_pool_request(self, req: LandPoolRequest) -> LandPoolRequest:
        """Create a new land pooling request"""
        col = self._get_collection()
        if col is not None:
            try:
                doc = {
                    "requestId": req.requestId,
                    "farmerId": req.farmerId,
                    "requestType": req.requestType.value if hasattr(req.requestType, 'value') else req.requestType,
                    "landSizeAcres": req.landSizeAcres,
                    "cropPreference": req.cropPreference,
                    "season": req.season,
                    "expectedMembers": req.expectedMembers,
                    "joinedFarmers": req.joinedFarmers or [],
                    "district": req.district,
                    "pincode": req.pincode,
                    "currentStage": req.currentStage.value if hasattr(req.currentStage, 'value') else req.currentStage,
                    "progressPct": req.progressPct,
                    "targetPrice": req.targetPrice,
                    "highestBid": req.highestBid,
                    "sellingWindow": req.sellingWindow,
                    "totalQuantity": req.totalQuantity,
                    "keyBenefit": req.keyBenefit,
                    "status": req.status.value if hasattr(req.status, 'value') else req.status,
                    "createdAt": datetime.now(),
                    "updatedAt": datetime.now()
                }
                col.insert_one(doc)
                return req
            except Exception as e:
                print(f"DB Error create_pool_request: {e}")
        
        self._fallback[req.requestId] = req
        return req
    
    def get_request(self, request_id: str) -> Optional[LandPoolRequest]:
        """Fetch a specific pool request"""
        col = self._get_collection()
        if col is not None:
            try:
                clauses = [{"requestId": request_id}]
                if ObjectId.is_valid(request_id):
                    clauses.append({"_id": ObjectId(request_id)})
                doc = col.find_one({"$or": clauses})
                if doc:
                    return self._map_doc_to_request(doc)
            except Exception as e:
                print(f"DB Error get_request: {e}")
        
        return self._fallback.get(request_id)
    
    def list_open_requests(self, filters: Dict) -> List[LandPoolRequest]:
        """List open pooling requests with filters"""
        col = self._get_collection()
        if col is not None:
            try:
                query: Dict[str, Any] = {"status": {"$in": ["open", "OPEN"]}}
                if filters.get("district"):
                    d = filters["district"]
                    query["$or"] = [{"district": d}, {"location.district": d}]
                
                return [self._map_doc_to_request(doc) for doc in col.find(query)]
            except Exception as e:
                print(f"DB Error list_open_requests: {e}")
        
        results = [r for r in self._fallback.values() 
                   if (r.status == PoolStatus.OPEN or str(r.status.value).lower() == "open")]
        if filters.get("district"):
            results = [r for r in results if r.district == filters["district"]]
        return results
    
    def join_request(self, request_id: str, farmer_id: str) -> bool:
        """Add a farmer to a pooling request"""
        col = self._get_collection()
        if col is not None:
            try:
                clauses = [{"requestId": request_id}]
                if ObjectId.is_valid(request_id):
                    clauses.append({"_id": ObjectId(request_id)})
                doc = col.find_one({"$or": clauses})
                if not doc:
                    return False
                    
                joined = doc.get("joinedFarmers", [])
                if farmer_id in joined:
                    return True
                    
                new_status = str(doc.get("status", "open")).lower()
                expected = doc.get("expectedMembers")
                if expected and len(joined) + 1 >= expected:
                    new_status = PoolStatus.MATCHED.value
                
                col.update_one(
                    {"$or": clauses},
                    {
                        "$push": {"joinedFarmers": farmer_id},
                        "$set": {"status": new_status, "updatedAt": datetime.now()}
                    }
                )
                return True
            except Exception as e:
                print(f"DB Error join_request: {e}")
        
        if request_id in self._fallback:
            req = self._fallback[request_id]
            if farmer_id not in req.joinedFarmers:
                req.joinedFarmers.append(farmer_id)
                req.updatedAt = datetime.now()
                if req.expectedMembers and len(req.joinedFarmers) >= req.expectedMembers:
                    req.status = PoolStatus.MATCHED
            return True
        return False

    def update_pool_stage(self, request_id: str, stage: PoolStage, progress_pct: int) -> bool:
        """Update pool workflow stage and progress percentage"""
        col = self._get_collection()
        if col is not None:
            try:
                clauses = [{"requestId": request_id}]
                if ObjectId.is_valid(request_id):
                    clauses.append({"_id": ObjectId(request_id)})
                result = col.update_one(
                    {"$or": clauses},
                    {"$set": {
                        "currentStage": stage.value if hasattr(stage, "value") else stage,
                        "progressPct": progress_pct,
                        "updatedAt": datetime.now(),
                    }},
                )
                return result.modified_count > 0
            except Exception as e:
                print(f"DB Error update_pool_stage: {e}")

        if request_id in self._fallback:
            self._fallback[request_id].currentStage = stage
            self._fallback[request_id].progressPct = progress_pct
            self._fallback[request_id].updatedAt = datetime.now()
            return True
        return False

    def update_pool_status(self, request_id: str, status: PoolStatus) -> bool:
        """Update pool status"""
        col = self._get_collection()
        if col is not None:
            try:
                clauses = [{"requestId": request_id}]
                if ObjectId.is_valid(request_id):
                    clauses.append({"_id": ObjectId(request_id)})
                result = col.update_one(
                    {"$or": clauses},
                    {"$set": {
                        "status": status.value if hasattr(status, "value") else status,
                        "updatedAt": datetime.now(),
                    }},
                )
                return result.modified_count > 0
            except Exception as e:
                print(f"DB Error update_pool_status: {e}")

        if request_id in self._fallback:
            self._fallback[request_id].status = status
            self._fallback[request_id].updatedAt = datetime.now()
            return True
        return False


def create_land_pool_repo(db=None):
    """Factory function for LandPoolRepo"""
    if db is None:
        return LandPoolRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        LandPoolRepo.set_database(db)
        return LandPoolRepo()
    else:
        return LandPoolRepoSync(db)
