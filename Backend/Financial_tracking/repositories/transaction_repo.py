"""
Transaction Repository - MongoDB Integration
Provides interface for transaction CRUD operations against finance_transactions collection.
"""

from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import uuid
import logging

from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId

from Backend.Financial_tracking.models import FinanceTransaction
from Backend.Financial_tracking.constants import (
    TransactionType,
    ExpenseCategory,
    IncomeCategory,
    SeasonType,
)

logger = logging.getLogger(__name__)

COLLECTION_NAME = "finance_transactions"


class TransactionRepo:
    """
    Transaction repository with MongoDB backend
    """

    def __init__(self, db: Optional[AsyncIOMotorDatabase] = None):
        """Initialize repository with database connection"""
        self.db = db
    
    def set_database(self, db: AsyncIOMotorDatabase):
        """Set the database connection"""
        self.db = db
    
    @property
    def collection(self):
        if self.db is None:
            raise RuntimeError("Database not initialized")
        return self.db[COLLECTION_NAME]

    async def add_transaction(self, tx: FinanceTransaction) -> FinanceTransaction:
        """
        Add a new transaction to MongoDB
        
        Args:
            tx: Transaction to add
            
        Returns:
            The added transaction
        """
        try:
            doc = {
                "ts": tx.ts or datetime.utcnow(),
                "transactionMeta": {
                    "farmerId": tx.farmerId,
                    "farmerCropId": None,
                    "season": tx.season,
                    "type": tx.type.value if hasattr(tx.type, 'value') else str(tx.type),
                    "category": tx.category
                },
                "description": tx.notes or "",
                "amount": tx.amount if tx.type == TransactionType.INCOME else -abs(tx.amount),
                "balanceAfter": None,
                "receiptUrl": None
            }
            result = await self.collection.insert_one(doc)
            logger.info(f"Transaction added with id {result.inserted_id}")
            return tx
        except Exception as e:
            logger.error(f"Error adding transaction: {e}")
            raise

    async def list_transactions(
        self, 
        farmerId: str, 
        season: Optional[str] = None
    ) -> List[FinanceTransaction]:
        """
        List all transactions for a farmer from MongoDB
        
        Args:
            farmerId: Farmer ID
            season: Optional season filter
            
        Returns:
            List of transactions
        """
        try:
            query = {"transactionMeta.farmerId": farmerId}
            if season:
                query["transactionMeta.season"] = season
            
            transactions = []
            cursor = self.collection.find(query).sort("ts", -1)
            
            async for doc in cursor:
                tx = self._doc_to_model(doc)
                if tx:
                    transactions.append(tx)
            
            logger.info(f"Retrieved {len(transactions)} transactions for farmer {farmerId}")
            return transactions
            
        except Exception as e:
            logger.error(f"Error listing transactions: {e}")
            return []

    async def get_transaction_by_id(self, transaction_id: str) -> Optional[FinanceTransaction]:
        """Get a single transaction by ID"""
        try:
            query = {"_id": ObjectId(transaction_id)} if ObjectId.is_valid(transaction_id) else {"_id": transaction_id}
            doc = await self.collection.find_one(query)
            return self._doc_to_model(doc) if doc else None
        except Exception as e:
            logger.error(f"Error getting transaction: {e}")
            return None

    async def update_transaction(self, transaction_id: str, updates: Dict) -> Optional[FinanceTransaction]:
        """Update a transaction"""
        try:
            query = {"_id": ObjectId(transaction_id)} if ObjectId.is_valid(transaction_id) else {"_id": transaction_id}
            
            # Map updates to document structure
            doc_updates = {}
            if "notes" in updates:
                doc_updates["description"] = updates["notes"]
            if "amount" in updates:
                doc_updates["amount"] = updates["amount"]
            if "category" in updates:
                doc_updates["transactionMeta.category"] = updates["category"]
            
            result = await self.collection.update_one(query, {"$set": doc_updates})
            
            if result.modified_count > 0:
                return await self.get_transaction_by_id(transaction_id)
            return None
        except Exception as e:
            logger.error(f"Error updating transaction: {e}")
            return None

    async def delete_transaction(self, transaction_id: str) -> bool:
        """Delete a transaction"""
        try:
            query = {"_id": ObjectId(transaction_id)} if ObjectId.is_valid(transaction_id) else {"_id": transaction_id}
            result = await self.collection.delete_one(query)
            return result.deleted_count > 0
        except Exception as e:
            logger.error(f"Error deleting transaction: {e}")
            return False
    
    async def get_transactions_by_type(self, farmerId: str, tx_type: str) -> List[FinanceTransaction]:
        """Get transactions by type (income/expense)"""
        try:
            query = {
                "transactionMeta.farmerId": farmerId,
                "transactionMeta.type": tx_type
            }
            
            transactions = []
            cursor = self.collection.find(query).sort("ts", -1)
            
            async for doc in cursor:
                tx = self._doc_to_model(doc)
                if tx:
                    transactions.append(tx)
            
            return transactions
        except Exception as e:
            logger.error(f"Error getting transactions by type: {e}")
            return []
    
    async def get_transactions_by_category(self, farmerId: str, category: str) -> List[FinanceTransaction]:
        """Get transactions by category"""
        try:
            query = {
                "transactionMeta.farmerId": farmerId,
                "transactionMeta.category": category
            }
            
            transactions = []
            cursor = self.collection.find(query).sort("ts", -1)
            
            async for doc in cursor:
                tx = self._doc_to_model(doc)
                if tx:
                    transactions.append(tx)
            
            return transactions
        except Exception as e:
            logger.error(f"Error getting transactions by category: {e}")
            return []
    
    async def get_transactions_in_range(
        self, 
        farmerId: str, 
        start_date: datetime, 
        end_date: datetime
    ) -> List[FinanceTransaction]:
        """Get transactions within a date range"""
        try:
            query = {
                "transactionMeta.farmerId": farmerId,
                "ts": {"$gte": start_date, "$lte": end_date}
            }
            
            transactions = []
            cursor = self.collection.find(query).sort("ts", -1)
            
            async for doc in cursor:
                tx = self._doc_to_model(doc)
                if tx:
                    transactions.append(tx)
            
            return transactions
        except Exception as e:
            logger.error(f"Error getting transactions in range: {e}")
            return []
    
    def _doc_to_model(self, doc: Dict[str, Any]) -> Optional[FinanceTransaction]:
        """Convert MongoDB document to FinanceTransaction model"""
        if not doc:
            return None
        
        try:
            meta = doc.get("transactionMeta", {})
            amount = doc.get("amount", 0)
            
            # Determine type from amount sign or meta
            type_str = meta.get("type", "expense")
            if amount > 0:
                tx_type = TransactionType.INCOME
            else:
                tx_type = TransactionType.EXPENSE
                amount = abs(amount)
            
            return FinanceTransaction(
                transactionId=str(doc.get("_id", "")),
                farmerId=meta.get("farmerId", ""),
                season=meta.get("season", "rabi-2025"),
                type=tx_type,
                category=meta.get("category", "misc"),
                amount=float(amount),
                notes=doc.get("description", ""),
                ts=doc.get("ts", datetime.utcnow()),
            )
        except Exception as e:
            logger.error(f"Error converting transaction document: {e}")
            return None


# ============================================================================
# LEGACY SYNC WRAPPER
# ============================================================================
class TransactionRepoSync:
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

    def add_transaction(self, tx: FinanceTransaction) -> FinanceTransaction:
        """Add a new transaction to MongoDB"""
        try:
            doc = {
                "ts": tx.ts or datetime.utcnow(),
                "transactionMeta": {
                    "farmerId": tx.farmerId,
                    "farmerCropId": None,
                    "season": tx.season,
                    "type": tx.type.value if hasattr(tx.type, 'value') else str(tx.type),
                    "category": tx.category
                },
                "description": tx.notes or "",
                "amount": tx.amount if tx.type == TransactionType.INCOME else -abs(tx.amount),
                "balanceAfter": None,
                "receiptUrl": None
            }
            result = self.collection.insert_one(doc)
            logger.info(f"Transaction added with id {result.inserted_id}")
            return tx
        except Exception as e:
            logger.error(f"Error adding transaction: {e}")
            raise

    def list_transactions(self, farmerId: str, season: Optional[str] = None) -> List[FinanceTransaction]:
        """List all transactions for a farmer from MongoDB"""
        try:
            query = {"transactionMeta.farmerId": farmerId}
            if season:
                query["transactionMeta.season"] = season
            
            transactions = []
            cursor = self.collection.find(query).sort("ts", -1)
            
            for doc in cursor:
                tx = self._doc_to_model(doc)
                if tx:
                    transactions.append(tx)
            
            logger.info(f"Retrieved {len(transactions)} transactions for farmer {farmerId}")
            return transactions
            
        except Exception as e:
            logger.error(f"Error listing transactions: {e}")
            return []

    def get_transaction_by_id(self, transaction_id: str) -> Optional[FinanceTransaction]:
        """Get a single transaction by ID"""
        try:
            query = {"_id": ObjectId(transaction_id)} if ObjectId.is_valid(transaction_id) else {"_id": transaction_id}
            doc = self.collection.find_one(query)
            return self._doc_to_model(doc) if doc else None
        except Exception as e:
            logger.error(f"Error getting transaction: {e}")
            return None

    def update_transaction(self, transaction_id: str, updates: Dict) -> Optional[FinanceTransaction]:
        """Update a transaction"""
        try:
            query = {"_id": ObjectId(transaction_id)} if ObjectId.is_valid(transaction_id) else {"_id": transaction_id}
            
            doc_updates = {}
            if "notes" in updates:
                doc_updates["description"] = updates["notes"]
            if "amount" in updates:
                doc_updates["amount"] = updates["amount"]
            if "category" in updates:
                doc_updates["transactionMeta.category"] = updates["category"]
            
            result = self.collection.update_one(query, {"$set": doc_updates})
            
            if result.modified_count > 0:
                return self.get_transaction_by_id(transaction_id)
            return None
        except Exception as e:
            logger.error(f"Error updating transaction: {e}")
            return None

    def delete_transaction(self, transaction_id: str) -> bool:
        """Delete a transaction"""
        try:
            query = {"_id": ObjectId(transaction_id)} if ObjectId.is_valid(transaction_id) else {"_id": transaction_id}
            result = self.collection.delete_one(query)
            return result.deleted_count > 0
        except Exception as e:
            logger.error(f"Error deleting transaction: {e}")
            return False
    
    def get_transactions_by_type(self, farmerId: str, tx_type: str) -> List[FinanceTransaction]:
        """Get transactions by type"""
        try:
            query = {
                "transactionMeta.farmerId": farmerId,
                "transactionMeta.type": tx_type
            }
            
            transactions = []
            cursor = self.collection.find(query).sort("ts", -1)
            
            for doc in cursor:
                tx = self._doc_to_model(doc)
                if tx:
                    transactions.append(tx)
            
            return transactions
        except Exception as e:
            logger.error(f"Error getting transactions by type: {e}")
            return []
    
    def get_transactions_by_category(self, farmerId: str, category: str) -> List[FinanceTransaction]:
        """Get transactions by category"""
        try:
            query = {
                "transactionMeta.farmerId": farmerId,
                "transactionMeta.category": category
            }
            
            transactions = []
            cursor = self.collection.find(query).sort("ts", -1)
            
            for doc in cursor:
                tx = self._doc_to_model(doc)
                if tx:
                    transactions.append(tx)
            
            return transactions
        except Exception as e:
            logger.error(f"Error getting transactions by category: {e}")
            return []
    
    def get_transactions_in_range(
        self, 
        farmerId: str, 
        start_date: datetime, 
        end_date: datetime
    ) -> List[FinanceTransaction]:
        """Get transactions within a date range"""
        try:
            query = {
                "transactionMeta.farmerId": farmerId,
                "ts": {"$gte": start_date, "$lte": end_date}
            }
            
            transactions = []
            cursor = self.collection.find(query).sort("ts", -1)
            
            for doc in cursor:
                tx = self._doc_to_model(doc)
                if tx:
                    transactions.append(tx)
            
            return transactions
        except Exception as e:
            logger.error(f"Error getting transactions in range: {e}")
            return []
    
    def _doc_to_model(self, doc: Dict[str, Any]) -> Optional[FinanceTransaction]:
        """Convert MongoDB document to FinanceTransaction model"""
        if not doc:
            return None
        
        try:
            meta = doc.get("transactionMeta", {})
            amount = doc.get("amount", 0)
            
            # Determine type from amount sign or meta
            if amount > 0:
                tx_type = TransactionType.INCOME
            else:
                tx_type = TransactionType.EXPENSE
                amount = abs(amount)
            
            return FinanceTransaction(
                transactionId=str(doc.get("_id", "")),
                farmerId=meta.get("farmerId", ""),
                season=meta.get("season", "rabi-2025"),
                type=tx_type,
                category=meta.get("category", "misc"),
                amount=float(amount),
                notes=doc.get("description", ""),
                ts=doc.get("ts", datetime.utcnow()),
            )
        except Exception as e:
            logger.error(f"Error converting transaction document: {e}")
            return None


def create_transaction_repo(db=None):
    """Factory function to create transaction repository"""
    if db is None:
        return TransactionRepoSync(None)
    
    # Check if async db (motor)
    if 'AsyncIOMotor' in str(type(db)):
        return TransactionRepo(db)
    else:
        return TransactionRepoSync(db)
