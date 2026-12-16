"""
Summary Repository - MongoDB Integration
Stores/retrieves computed financial summaries from finance_summary collection.
"""

from typing import Optional, Dict, List, Any
from datetime import datetime
import logging

from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId

from Backend.Financial_tracking.models import FinanceTotals

logger = logging.getLogger(__name__)

COLLECTION_NAME = "finance_summary"


class SummaryRepo:
    """
    Repository for financial summaries with MongoDB backend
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

    async def save_summary(self, totals: FinanceTotals) -> None:
        """
        Save/update a financial summary in MongoDB
        
        Args:
            totals: Financial totals to cache
        """
        try:
            doc = {
                "farmerId": totals.farmerId,
                "season": totals.season,
                "totalIncome": totals.totalIncome,
                "totalExpense": totals.totalExpense,
                "netProfit": totals.profitOrLoss,
                "categoryBreakdown": totals.categoryBreakdown if hasattr(totals, 'categoryBreakdown') else {},
                "lastUpdated": datetime.utcnow()
            }
            
            # Upsert - update if exists, insert if not
            await self.collection.update_one(
                {"farmerId": totals.farmerId, "season": totals.season},
                {"$set": doc},
                upsert=True
            )
            logger.info(f"Saved summary for farmer {totals.farmerId}, season {totals.season}")
            
        except Exception as e:
            logger.error(f"Error saving summary: {e}")
            raise

    async def get_summary(self, farmerId: str, season: str) -> Optional[FinanceTotals]:
        """
        Retrieve cached summary from MongoDB
        
        Args:
            farmerId: Farmer ID
            season: Season
            
        Returns:
            Cached summary if exists, None otherwise
        """
        try:
            doc = await self.collection.find_one({
                "farmerId": farmerId,
                "season": season
            })
            
            if not doc:
                return None
            
            return self._doc_to_model(doc)
            
        except Exception as e:
            logger.error(f"Error getting summary: {e}")
            return None

    async def delete_summary(self, farmerId: str, season: str) -> bool:
        """Delete a cached summary"""
        try:
            result = await self.collection.delete_one({
                "farmerId": farmerId,
                "season": season
            })
            return result.deleted_count > 0
        except Exception as e:
            logger.error(f"Error deleting summary: {e}")
            return False

    async def list_summaries_for_farmer(self, farmerId: str) -> List[FinanceTotals]:
        """Get all summaries for a farmer across all seasons"""
        try:
            summaries = []
            cursor = self.collection.find({"farmerId": farmerId})
            
            async for doc in cursor:
                summary = self._doc_to_model(doc)
                if summary:
                    summaries.append(summary)
            
            return summaries
            
        except Exception as e:
            logger.error(f"Error listing summaries: {e}")
            return []
    
    def _doc_to_model(self, doc: Dict[str, Any]) -> Optional[FinanceTotals]:
        """Convert MongoDB document to FinanceTotals model"""
        if not doc:
            return None
        
        try:
            return FinanceTotals(
                farmerId=doc.get("farmerId", ""),
                season=doc.get("season", ""),
                totalIncome=float(doc.get("totalIncome", 0)),
                totalExpense=float(doc.get("totalExpense", 0)),
                profitOrLoss=float(doc.get("netProfit", 0)),
            )
        except Exception as e:
            logger.error(f"Error converting summary document: {e}")
            return None


# ============================================================================
# LEGACY SYNC WRAPPER
# ============================================================================
class SummaryRepoSync:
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
        return self.db[COLLECTION_NAME]

    def save_summary(self, totals: FinanceTotals) -> None:
        """Save/update a financial summary in MongoDB"""
        try:
            doc = {
                "farmerId": totals.farmerId,
                "season": totals.season,
                "totalIncome": totals.totalIncome,
                "totalExpense": totals.totalExpense,
                "netProfit": totals.profitOrLoss,
                "categoryBreakdown": totals.categoryBreakdown if hasattr(totals, 'categoryBreakdown') else {},
                "lastUpdated": datetime.utcnow()
            }
            
            self.collection.update_one(
                {"farmerId": totals.farmerId, "season": totals.season},
                {"$set": doc},
                upsert=True
            )
            logger.info(f"Saved summary for farmer {totals.farmerId}, season {totals.season}")
            
        except Exception as e:
            logger.error(f"Error saving summary: {e}")
            raise

    def get_summary(self, farmerId: str, season: str) -> Optional[FinanceTotals]:
        """Retrieve cached summary from MongoDB"""
        try:
            doc = self.collection.find_one({
                "farmerId": farmerId,
                "season": season
            })
            
            if not doc:
                return None
            
            return self._doc_to_model(doc)
            
        except Exception as e:
            logger.error(f"Error getting summary: {e}")
            return None

    def delete_summary(self, farmerId: str, season: str) -> bool:
        """Delete a cached summary"""
        try:
            result = self.collection.delete_one({
                "farmerId": farmerId,
                "season": season
            })
            return result.deleted_count > 0
        except Exception as e:
            logger.error(f"Error deleting summary: {e}")
            return False

    def list_summaries_for_farmer(self, farmerId: str) -> List[FinanceTotals]:
        """Get all summaries for a farmer across all seasons"""
        try:
            summaries = []
            cursor = self.collection.find({"farmerId": farmerId})
            
            for doc in cursor:
                summary = self._doc_to_model(doc)
                if summary:
                    summaries.append(summary)
            
            return summaries
            
        except Exception as e:
            logger.error(f"Error listing summaries: {e}")
            return []
    
    def _doc_to_model(self, doc: Dict[str, Any]) -> Optional[FinanceTotals]:
        """Convert MongoDB document to FinanceTotals model"""
        if not doc:
            return None
        
        try:
            return FinanceTotals(
                farmerId=doc.get("farmerId", ""),
                season=doc.get("season", ""),
                totalIncome=float(doc.get("totalIncome", 0)),
                totalExpense=float(doc.get("totalExpense", 0)),
                profitOrLoss=float(doc.get("netProfit", 0)),
            )
        except Exception as e:
            logger.error(f"Error converting summary document: {e}")
            return None


def create_summary_repo(db=None):
    """Factory function to create summary repository"""
    if db is None:
        return SummaryRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        return SummaryRepo(db)
    else:
        return SummaryRepoSync(db)
