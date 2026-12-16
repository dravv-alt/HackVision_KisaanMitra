"""
Market Price Repository with MongoDB Integration
Fetches mandi prices from mandi_prices_cache collection.
"""

from datetime import datetime, timedelta
from typing import Optional, Dict, List, Any
import logging

from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId

from ..models import MarketPriceContext

logger = logging.getLogger(__name__)

# Collection names
PRICES_COLLECTION = "mandi_prices_cache"
MANDI_MASTERS_COLLECTION = "mandi_masters"


class MarketRepo:
    """Repository for market price data with MongoDB backend"""
    
    def __init__(self, db: Optional[AsyncIOMotorDatabase] = None):
        self.db = db
    
    def set_database(self, db: AsyncIOMotorDatabase):
        """Set the database connection"""
        self.db = db
    
    @property
    def prices_collection(self):
        if self.db is None:
            raise RuntimeError("Database not initialized")
        return self.db[PRICES_COLLECTION]
    
    @property
    def mandis_collection(self):
        if self.db is None:
            raise RuntimeError("Database not initialized")
        return self.db[MANDI_MASTERS_COLLECTION]
    
    async def get_latest_price(self, crop_key: str, mandi: Optional[str] = None) -> MarketPriceContext:
        """
        Get latest market price for a crop from MongoDB
        """
        try:
            # Build query
            query = {"marketMeta.cropKey": crop_key}
            if mandi:
                query["marketMeta.mandi"] = mandi
            
            # Get most recent price
            cursor = self.prices_collection.find(query).sort("date", -1).limit(2)
            docs = await cursor.to_list(length=2)
            
            if not docs:
                # Return default if no data
                return MarketPriceContext(
                    cropKey=crop_key,
                    mandi=mandi,
                    currentPrice=0.0,
                    trend="unknown",
                    lastUpdatedAt=datetime.utcnow()
                )
            
            latest = docs[0]
            current_price = latest.get("pricePerQuintal", 0)
            
            # Calculate trend if we have historical data
            trend = "stable"
            if len(docs) >= 2:
                previous = docs[1]
                prev_price = previous.get("pricePerQuintal", current_price)
                if current_price > prev_price * 1.02:
                    trend = "rising"
                elif current_price < prev_price * 0.98:
                    trend = "falling"
            
            return MarketPriceContext(
                cropKey=crop_key,
                mandi=latest.get("marketMeta", {}).get("mandi", mandi),
                currentPrice=float(current_price),
                trend=trend,
                lastUpdatedAt=latest.get("date", datetime.utcnow())
            )
            
        except Exception as e:
            logger.error(f"Error getting market price for {crop_key}: {e}")
            return MarketPriceContext(
                cropKey=crop_key,
                mandi=mandi,
                currentPrice=0.0,
                trend="unknown",
                lastUpdatedAt=datetime.utcnow()
            )
    
    async def get_prices_for_crops(self, crop_keys: List[str], mandi: Optional[str] = None) -> Dict[str, MarketPriceContext]:
        """Get latest prices for multiple crops"""
        prices = {}
        for crop in crop_keys:
            prices[crop] = await self.get_latest_price(crop, mandi)
        return prices
    
    async def get_price_history(self, crop_key: str, days: int = 7, mandi: Optional[str] = None) -> List[Dict]:
        """Get price history for a crop"""
        try:
            cutoff = datetime.utcnow() - timedelta(days=days)
            
            query = {
                "marketMeta.cropKey": crop_key,
                "date": {"$gte": cutoff}
            }
            if mandi:
                query["marketMeta.mandi"] = mandi
            
            cursor = self.prices_collection.find(query).sort("date", 1)
            
            history = []
            async for doc in cursor:
                history.append({
                    "date": doc.get("date"),
                    "price": doc.get("pricePerQuintal", 0),
                    "mandi": doc.get("marketMeta", {}).get("mandi", "Unknown"),
                    "arrival": doc.get("arrivalQuantity", 0)
                })
            
            return history
            
        except Exception as e:
            logger.error(f"Error getting price history: {e}")
            return []
    
    async def get_all_mandis(self, state: Optional[str] = None) -> List[Dict]:
        """Get all mandi masters"""
        try:
            query = {}
            if state:
                query["state"] = state
            
            cursor = self.mandis_collection.find(query)
            mandis = []
            async for doc in cursor:
                mandis.append({
                    "id": str(doc.get("_id")),
                    "name": doc.get("mandiName"),
                    "state": doc.get("state"),
                    "district": doc.get("district"),
                    "facilities": doc.get("facilities", []),
                    "operatingDays": doc.get("operatingDays", [])
                })
            return mandis
            
        except Exception as e:
            logger.error(f"Error getting mandis: {e}")
            return []


# ============================================================================
# LEGACY SYNC WRAPPER (for backward compatibility)
# ============================================================================
class MarketRepoSync:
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
        return self.db["mandi_prices_cache"]
    
    @property
    def buyers_collection(self):
        if self.db is None:
            raise RuntimeError("Database not initialized")
        return self.db["buyer_listings"]
    
    def get_mandi_prices(self, crop_name: str, district: str = None) -> List[Dict[str, Any]]:
        """Get mandi prices from MongoDB cache"""
        try:
            query = {"commodity": crop_name}
            if district:
                query["district"] = district
            
            prices = []
            cursor = self.collection.find(query).sort("ts", -1).limit(10)
            
            for doc in cursor:
                price = self._doc_to_mandi_price(doc)
                if price:
                    prices.append(price)
            
            return prices
        except Exception as e:
            logger.error(f"Error getting mandi prices: {e}")
            return []
    
    def get_buyer_listings(self, crop_name: str = None, district: str = None) -> List[Dict[str, Any]]:
        """Get buyer listings from MongoDB"""
        try:
            query = {}
            if crop_name:
                query["cropName"] = crop_name
            if district:
                query["district"] = district
            
            listings = []
            cursor = self.buyers_collection.find(query)
            
            for doc in cursor:
                listing = self._doc_to_buyer_listing(doc)
                if listing:
                    listings.append(listing)
            
            return listings
        except Exception as e:
            logger.error(f"Error getting buyer listings: {e}")
            return []
    
    def get_latest_price(self, crop_key: str, mandi: str = None) -> MarketPriceContext:
        """Get latest market price for a crop"""
        try:
            query = {"marketMeta.cropKey": crop_key}
            if mandi:
                query["marketMeta.mandi"] = mandi
            
            docs = list(self.collection.find(query).sort("date", -1).limit(2))
            
            if not docs:
                return MarketPriceContext(
                    cropKey=crop_key,
                    mandi=mandi,
                    currentPrice=0.0,
                    trend="unknown",
                    lastUpdatedAt=datetime.utcnow()
                )
            
            latest = docs[0]
            current_price = latest.get("pricePerQuintal", 0)
            
            trend = "stable"
            if len(docs) >= 2:
                previous = docs[1]
                prev_price = previous.get("pricePerQuintal", current_price)
                if current_price > prev_price * 1.02:
                    trend = "rising"
                elif current_price < prev_price * 0.98:
                    trend = "falling"
            
            return MarketPriceContext(
                cropKey=crop_key,
                mandi=latest.get("marketMeta", {}).get("mandi", mandi),
                currentPrice=float(current_price),
                trend=trend,
                lastUpdatedAt=latest.get("date", datetime.utcnow())
            )
        except Exception as e:
            logger.error(f"Error getting market price: {e}")
            return MarketPriceContext(
                cropKey=crop_key,
                mandi=mandi,
                currentPrice=0.0,
                trend="unknown",
                lastUpdatedAt=datetime.utcnow()
            )
    
    def _doc_to_mandi_price(self, doc: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Convert MongoDB document to price dict"""
        if not doc:
            return None
        
        try:
            return {
                "commodity": doc.get("commodity", ""),
                "variety": doc.get("variety", ""),
                "market": doc.get("market", ""),
                "district": doc.get("district", ""),
                "state": doc.get("state", ""),
                "minPrice": float(doc.get("minPrice", 0)),
                "maxPrice": float(doc.get("maxPrice", 0)),
                "modalPrice": float(doc.get("modalPrice", 0)),
                "arrivalDate": doc.get("ts", datetime.utcnow())
            }
        except Exception as e:
            logger.error(f"Error converting mandi price document: {e}")
            return None
    
    def _doc_to_buyer_listing(self, doc: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Convert MongoDB document to buyer listing dict"""
        if not doc:
            return None
        
        try:
            return {
                "listingId": str(doc.get("_id", "")),
                "buyerName": doc.get("buyerName", ""),
                "cropName": doc.get("cropName", ""),
                "quantity": float(doc.get("quantity", 0)),
                "pricePerKg": float(doc.get("pricePerKg", 0)),
                "district": doc.get("district", ""),
                "contactInfo": doc.get("contactInfo", ""),
                "validTill": doc.get("validTill", datetime.utcnow())
            }
        except Exception as e:
            logger.error(f"Error converting buyer listing document: {e}")
            return None


def create_market_repo(db=None):
    """Factory function to create market repository"""
    if db is None:
        return MarketRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        return MarketRepo(db)
    else:
        return MarketRepoSync(db)
