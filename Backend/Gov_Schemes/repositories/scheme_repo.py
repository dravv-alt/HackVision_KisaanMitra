"""
Scheme Repository - MongoDB Integration
Provides access to schemes_master collection.
"""

from datetime import datetime
from typing import List, Optional, Dict, Any
import uuid
import logging

from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId

from ..models import SchemeRecord
from ..constants import SchemeCategory

logger = logging.getLogger(__name__)

COLLECTION_NAME = "schemes_master"


class SchemeRepo:
    """
    Repository for scheme data with MongoDB backend
    """
    
    def __init__(self, db: Optional[AsyncIOMotorDatabase] = None):
        self.db = db
        self._last_sync: Optional[datetime] = None
    
    def set_database(self, db: AsyncIOMotorDatabase):
        """Set the database connection"""
        self.db = db
    
    @property
    def collection(self):
        if self.db is None:
            raise RuntimeError("Database not initialized")
        return self.db[COLLECTION_NAME]
    
    async def get_all_schemes(self) -> List[SchemeRecord]:
        """Get all schemes from MongoDB"""
        try:
            schemes = []
            cursor = self.collection.find({"isActive": True})
            
            async for doc in cursor:
                scheme = self._doc_to_model(doc)
                if scheme:
                    schemes.append(scheme)
            
            return schemes
        except Exception as e:
            logger.error(f"Error getting all schemes: {e}")
            return []
    
    async def get_scheme_by_id(self, scheme_id: str) -> Optional[SchemeRecord]:
        """Get specific scheme by ID"""
        try:
            query = {"_id": ObjectId(scheme_id)} if ObjectId.is_valid(scheme_id) else {"schemeKey": scheme_id}
            doc = await self.collection.find_one(query)
            return self._doc_to_model(doc) if doc else None
        except Exception as e:
            logger.error(f"Error getting scheme by id: {e}")
            return None
    
    async def get_scheme_by_key(self, scheme_key: str) -> Optional[SchemeRecord]:
        """Get scheme by schemeKey"""
        try:
            doc = await self.collection.find_one({"schemeKey": scheme_key})
            return self._doc_to_model(doc) if doc else None
        except Exception as e:
            logger.error(f"Error getting scheme by key: {e}")
            return None
    
    async def filter_schemes(
        self,
        state: Optional[str] = None,
        district: Optional[str] = None,
        category: Optional[SchemeCategory] = None
    ) -> List[SchemeRecord]:
        """
        Filter schemes by location and category
        """
        try:
            query = {"isActive": True}
            
            # Filter by state - include all-India schemes (empty states array)
            if state:
                query["$or"] = [
                    {"eligibilityRules.states": {"$size": 0}},
                    {"eligibilityRules.states": state}
                ]
            
            # Filter by category
            if category:
                query["category"] = category.value if hasattr(category, 'value') else str(category)
            
            schemes = []
            cursor = self.collection.find(query)
            
            async for doc in cursor:
                scheme = self._doc_to_model(doc)
                if scheme:
                    schemes.append(scheme)
            
            return schemes
            
        except Exception as e:
            logger.error(f"Error filtering schemes: {e}")
            return []
    
    async def get_schemes_by_crop(self, crop_key: str) -> List[SchemeRecord]:
        """Get schemes applicable for a specific crop"""
        try:
            query = {
                "isActive": True,
                "$or": [
                    {"eligibilityRules.crops": {"$size": 0}},
                    {"eligibilityRules.crops": crop_key}
                ]
            }
            
            schemes = []
            cursor = self.collection.find(query)
            
            async for doc in cursor:
                scheme = self._doc_to_model(doc)
                if scheme:
                    schemes.append(scheme)
            
            return schemes
        except Exception as e:
            logger.error(f"Error getting schemes by crop: {e}")
            return []
    
    async def get_schemes_by_land_size(self, land_size_acres: float) -> List[SchemeRecord]:
        """Get schemes applicable for a given land size"""
        try:
            query = {
                "isActive": True,
                "eligibilityRules.minLandSizeAcres": {"$lte": land_size_acres},
                "eligibilityRules.maxLandSizeAcres": {"$gte": land_size_acres}
            }
            
            schemes = []
            cursor = self.collection.find(query)
            
            async for doc in cursor:
                scheme = self._doc_to_model(doc)
                if scheme:
                    schemes.append(scheme)
            
            return schemes
        except Exception as e:
            logger.error(f"Error getting schemes by land size: {e}")
            return []
    
    async def save_scheme(self, scheme: SchemeRecord) -> bool:
        """Save/update a scheme"""
        try:
            doc = self._model_to_doc(scheme)
            await self.collection.update_one(
                {"schemeKey": scheme.schemeId},
                {"$set": doc},
                upsert=True
            )
            return True
        except Exception as e:
            logger.error(f"Error saving scheme: {e}")
            return False
    
    async def get_new_schemes_since(self, since: datetime) -> List[SchemeRecord]:
        """Get schemes created after a specific datetime"""
        try:
            schemes = []
            cursor = self.collection.find({
                "isActive": True,
                "$or": [
                    {"createdAt": {"$gt": since}},
                    {"updatedAt": {"$gt": since}}
                ]
            })
            
            async for doc in cursor:
                scheme = self._doc_to_model(doc)
                if scheme:
                    schemes.append(scheme)
            
            return schemes
        except Exception as e:
            logger.error(f"Error getting new schemes: {e}")
            return []
    
    def _doc_to_model(self, doc: Dict[str, Any]) -> Optional[SchemeRecord]:
        """Convert MongoDB document to SchemeRecord"""
        if not doc:
            return None
        
        try:
            localized = doc.get("localizedNames", {})
            
            # Map category
            category_str = doc.get("category", "subsidy")
            try:
                category = SchemeCategory(category_str)
            except ValueError:
                category = SchemeCategory.SUBSIDY
            
            # Determine scope
            eligibility = doc.get("eligibilityRules", {})
            states = eligibility.get("states", [])
            
            return SchemeRecord(
                schemeId=doc.get("schemeKey", str(doc.get("_id", ""))),
                schemeName=doc.get("schemeName", ""),
                schemeNameHindi=localized.get("hi", doc.get("schemeName", "")),
                category=category,
                description=doc.get("description", ""),
                descriptionHindi=doc.get("description", ""),  # Can be enhanced with translations
                state=states[0] if len(states) == 1 else None,
                district=None,
                benefits=doc.get("benefits", ""),
                benefitsHindi=doc.get("benefits", ""),
                eligibility=str(doc.get("requiredDocuments", [])),
                eligibilityHindi=None,
                howToApply=f"Apply at: {doc.get('applicationUrl', '')}",
                howToApplyHindi=None,
                officialLink=doc.get("applicationUrl"),
                contactNumber=None,
                startDate=None,
                endDate=doc.get("deadline"),
                isActive=doc.get("isActive", True),
                createdAt=doc.get("createdAt", datetime.utcnow()),
                updatedAt=doc.get("updatedAt", datetime.utcnow())
            )
        except Exception as e:
            logger.error(f"Error converting scheme document: {e}")
            return None
    
    def _model_to_doc(self, scheme: SchemeRecord) -> Dict[str, Any]:
        """Convert SchemeRecord to MongoDB document"""
        return {
            "schemeKey": scheme.schemeId,
            "schemeName": scheme.schemeName,
            "localizedNames": {
                "hi": scheme.schemeNameHindi,
                "en": scheme.schemeName
            },
            "description": scheme.description,
            "benefits": scheme.benefits,
            "category": scheme.category.value if hasattr(scheme.category, 'value') else str(scheme.category),
            "applicationUrl": scheme.officialLink,
            "deadline": scheme.endDate,
            "isActive": scheme.isActive,
            "updatedAt": datetime.utcnow()
        }


# ============================================================================
# LEGACY SYNC WRAPPER
# ============================================================================
class SchemeRepoSync:
    """Synchronous MongoDB wrapper using pymongo"""
    
    def __init__(self, db=None):
        self.db = db
        self._last_sync: Optional[datetime] = datetime.utcnow() if db is not None else None
    
    def set_database(self, db):
        """Set the database connection"""
        self.db = db
    
    @property
    def collection(self):
        if self.db is None:
            raise RuntimeError("Database not initialized")
        return self.db["schemes_master"]
    
    @property
    def applications_collection(self):
        if self.db is None:
            raise RuntimeError("Database not initialized")
        return self.db["applications_current_state"]
    
    def list_schemes(self, state: str = None, category: str = None) -> List[SchemeRecord]:
        """List all schemes from MongoDB"""
        try:
            query = {"isActive": True}
            if state:
                query["$or"] = [
                    {"eligibilityRules.states": {"$exists": False}},
                    {"eligibilityRules.states": {"$size": 0}},
                    {"eligibilityRules.states": state},
                ]
            if category:
                query["category"] = category.value if hasattr(category, "value") else str(category)
            
            schemes = []
            cursor = self.collection.find(query)
            
            for doc in cursor:
                scheme = self._doc_to_scheme(doc)
                if scheme:
                    schemes.append(scheme)
            
            return schemes
        except Exception as e:
            logger.error(f"Error listing schemes: {e}")
            return []

    def get_all_schemes(self) -> List[SchemeRecord]:
        """Sync alias expected by SchemeFetchEngine."""
        return self.list_schemes()

    def filter_schemes(
        self,
        state: Optional[str] = None,
        district: Optional[str] = None,
        category: Optional[SchemeCategory] = None,
    ) -> List[SchemeRecord]:
        """Sync filter helper expected by SchemeFilterEngine."""
        return self.list_schemes(state=state, category=category)

    def get_scheme_by_id(self, scheme_id: str) -> Optional[SchemeRecord]:
        """Sync alias expected by GovSchemesDisplayService."""
        return self.get_scheme(scheme_id)

    def get_last_sync_time(self) -> Optional[datetime]:
        """Return last sync timestamp, preferring existing DB records when present."""
        if self._last_sync is not None:
            return self._last_sync
        if self.db is not None and self.collection.count_documents({}) > 0:
            self._last_sync = datetime.utcnow()
        return self._last_sync

    def save_schemes(self, schemes: List[SchemeRecord]) -> bool:
        """Persist synced schemes to MongoDB schemes_master."""
        if self.db is not None:
            try:
                for scheme in schemes:
                    doc = {
                        "schemeKey": scheme.schemeId,
                        "schemeName": scheme.schemeName,
                        "localizedNames": {"hi": scheme.schemeNameHindi, "en": scheme.schemeName},
                        "description": scheme.description,
                        "benefits": scheme.benefits,
                        "category": scheme.category.value if hasattr(scheme.category, "value") else str(scheme.category),
                        "applicationUrl": scheme.officialLink,
                        "deadline": scheme.endDate,
                        "isActive": scheme.isActive,
                        "updatedAt": datetime.utcnow(),
                    }
                    self.collection.update_one({"schemeKey": scheme.schemeId}, {"$set": doc}, upsert=True)
            except Exception as e:
                logger.error(f"Error saving schemes: {e}")
        self._last_sync = datetime.utcnow()
        return True

    def get_new_schemes_since(self, since: datetime) -> List[SchemeRecord]:
        """Return schemes created or updated after a given cutoff."""
        return [
            s for s in self.get_all_schemes()
            if (getattr(s, "createdAt", None) and s.createdAt > since)
            or (getattr(s, "updatedAt", None) and s.updatedAt > since)
        ]
    
    def get_scheme(self, scheme_id: str) -> Optional[SchemeRecord]:
        """Get scheme by ID"""
        try:
            doc = self.collection.find_one({"schemeId": scheme_id})
            if not doc and ObjectId.is_valid(scheme_id):
                doc = self.collection.find_one({"_id": ObjectId(scheme_id)})
            
            return self._doc_to_scheme(doc) if doc else None
        except Exception as e:
            logger.error(f"Error getting scheme: {e}")
            return None
    
    def get_application(self, app_id: str) -> Optional[Dict[str, Any]]:
        """Get application status"""
        try:
            doc = self.applications_collection.find_one({"applicationId": app_id})
            if not doc and ObjectId.is_valid(app_id):
                doc = self.applications_collection.find_one({"_id": ObjectId(app_id)})
            
            return self._doc_to_application(doc) if doc else None
        except Exception as e:
            logger.error(f"Error getting application: {e}")
            return None
    
    def list_applications_for_farmer(self, farmer_id: str) -> List[Dict[str, Any]]:
        """List all applications for a farmer"""
        try:
            apps = []
            cursor = self.applications_collection.find({"farmerId": farmer_id})
            
            for doc in cursor:
                app = self._doc_to_application(doc)
                if app:
                    apps.append(app)
            
            return apps
        except Exception as e:
            logger.error(f"Error listing applications: {e}")
            return []
    
    def submit_application(self, farmer_id: str, scheme_id: str, data: Dict) -> Dict[str, Any]:
        """Submit a new application"""
        try:
            import uuid
            app_id = str(uuid.uuid4())
            
            doc = {
                "applicationId": app_id,
                "farmerId": farmer_id,
                "schemeId": scheme_id,
                "status": "pending",
                "submittedAt": datetime.utcnow(),
                "data": data
            }
            
            result = self.applications_collection.insert_one(doc)
            logger.info(f"Submitted application {app_id}")
            
            return {
                "applicationId": app_id,
                "schemeId": scheme_id,
                "farmerId": farmer_id,
                "status": "pending",
                "submittedAt": datetime.utcnow()
            }
        except Exception as e:
            logger.error(f"Error submitting application: {e}")
            raise
    
    def _doc_to_scheme(self, doc: Dict[str, Any]) -> Optional[SchemeRecord]:
        """Convert MongoDB document to SchemeRecord"""
        if not doc:
            return None
        
        try:
            localized = doc.get("localizedNames", {})
            
            # Map category
            category_str = doc.get("category", "subsidy")
            try:
                category = SchemeCategory(category_str)
            except ValueError:
                category = SchemeCategory.SUBSIDY
            
            # Determine scope
            eligibility = doc.get("eligibilityRules", {})
            states = eligibility.get("states", [])
            
            return SchemeRecord(
                schemeId=doc.get("schemeKey", str(doc.get("_id", ""))),
                schemeName=doc.get("schemeName", ""),
                schemeNameHindi=localized.get("hi", doc.get("schemeName", "")),
                category=category,
                description=doc.get("description", ""),
                descriptionHindi=doc.get("description", ""),
                state=states[0] if len(states) == 1 else None,
                district=None,
                benefits=doc.get("benefits", ""),
                benefitsHindi=doc.get("benefits", ""),
                eligibility=str(doc.get("requiredDocuments", [])),
                eligibilityHindi=None,
                howToApply=f"Apply at: {doc.get('applicationUrl', '')}",
                howToApplyHindi=None,
                officialLink=doc.get("applicationUrl"),
                contactNumber=None,
                startDate=None,
                endDate=doc.get("deadline"),
                isActive=doc.get("isActive", True),
                createdAt=doc.get("createdAt", datetime.utcnow()),
                updatedAt=doc.get("updatedAt", datetime.utcnow())
            )
        except Exception as e:
            logger.error(f"Error converting scheme document: {e}")
            return None
    
    def _doc_to_application(self, doc: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Convert MongoDB document to application dict"""
        if not doc:
            return None
        
        try:
            return {
                "applicationId": doc.get("applicationId", str(doc.get("_id", ""))),
                "schemeId": doc.get("schemeId", ""),
                "farmerId": doc.get("farmerId", ""),
                "status": doc.get("status", "pending"),
                "submittedAt": doc.get("submittedAt", datetime.utcnow()),
                "remarks": doc.get("remarks", "")
            }
        except Exception as e:
            logger.error(f"Error converting application document: {e}")
            return None


def create_scheme_repo(db=None):
    """Factory function to create scheme repository"""
    if db is None:
        return SchemeRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        return SchemeRepo(db)
    else:
        return SchemeRepoSync(db)
