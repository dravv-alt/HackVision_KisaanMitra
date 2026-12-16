"""
MongoDB Database Utilities for KisaanMitra
==========================================
Provides common functions for ID normalization, document cleaning, and data transformation
between MongoDB documents and Pydantic models.
"""

from bson import ObjectId
from typing import Union, Optional, Dict, Any, List
from datetime import datetime
import logging

logger = logging.getLogger(__name__)


def normalize_id(id_val: Union[str, ObjectId, None]) -> Optional[ObjectId]:
    """
    Convert string ID to ObjectId, pass through if already ObjectId.
    Handles both ObjectId strings and custom IDs (like F001, FARMER001).
    
    Args:
        id_val: String ID, ObjectId, or None
        
    Returns:
        ObjectId if valid, None if input is None
        
    Raises:
        ValueError: If ID format is invalid and cannot be converted
    """
    if id_val is None:
        return None
    if isinstance(id_val, ObjectId):
        return id_val
    
    # Try to convert string to ObjectId
    try:
        return ObjectId(id_val)
    except Exception:
        # If it's a custom ID format (F001, FARMER001), return as-is for string matching
        logger.debug(f"ID '{id_val}' is not a valid ObjectId, will use string matching")
        return None


def safe_objectid(id_str: str) -> Optional[ObjectId]:
    """
    Safely convert string to ObjectId with error handling.
    Returns None instead of raising exception if invalid.
    
    Args:
        id_str: String to convert
        
    Returns:
        ObjectId if valid, None otherwise
    """
    try:
        return ObjectId(id_str)
    except Exception:
        return None


def clean_mongo_doc(doc: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Convert MongoDB document for Pydantic model consumption.
    - Converts _id (ObjectId) to id (string)
    - Handles None documents
    
    Args:
        doc: MongoDB document dictionary
        
    Returns:
        Cleaned dictionary with 'id' instead of '_id'
    """
    if not doc:
        return {}
    
    result = dict(doc)
    if "_id" in result:
        result["id"] = str(result.pop("_id"))
    
    return result


def clean_mongo_docs(docs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Clean multiple MongoDB documents for Pydantic model consumption.
    
    Args:
        docs: List of MongoDB documents
        
    Returns:
        List of cleaned dictionaries
    """
    return [clean_mongo_doc(doc) for doc in docs if doc]


def generate_farmer_id(sequence: int) -> str:
    """
    Generate human-readable farmer ID (F001, F002, etc.).
    
    Args:
        sequence: Sequence number for the farmer
        
    Returns:
        Formatted farmer ID string
    """
    return f"F{sequence:03d}"


def flatten_location(doc: Dict[str, Any]) -> Dict[str, Any]:
    """
    Flatten nested location object into top-level fields.
    MongoDB Schema: location: {state, district, village, lat, lon}
    Python Model: state, district, village, lat, lon (flat)
    
    Args:
        doc: MongoDB document with nested location
        
    Returns:
        Document with flattened location fields
    """
    if not doc:
        return {}
    
    result = dict(doc)
    
    if "location" in result and isinstance(result["location"], dict):
        location = result.pop("location")
        result["state"] = location.get("state")
        result["district"] = location.get("district")
        result["village"] = location.get("village")
        result["lat"] = location.get("lat")
        result["lon"] = location.get("lon")
        result["pincode"] = location.get("pincode")
    
    return result


def nest_location(data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Nest flat location fields into location object for MongoDB storage.
    Python Model: state, district, village, lat, lon (flat)
    MongoDB Schema: location: {state, district, village, lat, lon}
    
    Args:
        data: Dictionary with flat location fields
        
    Returns:
        Dictionary with nested location object
    """
    if not data:
        return {}
    
    result = dict(data)
    
    # Extract location fields if they exist at top level
    location_fields = ["state", "district", "village", "lat", "lon", "pincode"]
    location = {}
    
    for field in location_fields:
        if field in result:
            value = result.pop(field)
            if value is not None:
                location[field] = value
    
    if location:
        result["location"] = location
    
    return result


def flatten_alert_meta(doc: Dict[str, Any]) -> Dict[str, Any]:
    """
    Flatten nested alertMeta object into top-level fields.
    MongoDB Schema: alertMeta: {farmerId, alertType, priority}
    Python Model: farmerId, alertType, priority (flat)
    
    Args:
        doc: MongoDB document with nested alertMeta
        
    Returns:
        Document with flattened alert fields
    """
    if not doc:
        return {}
    
    result = dict(doc)
    
    if "alertMeta" in result and isinstance(result["alertMeta"], dict):
        meta = result.pop("alertMeta")
        result["farmerId"] = str(meta.get("farmerId", "")) if meta.get("farmerId") else None
        result["alertType"] = meta.get("alertType")
        result["priority"] = meta.get("priority")
    
    return result


def nest_alert_meta(data: Dict[str, Any], farmer_id: str = None) -> Dict[str, Any]:
    """
    Nest flat alert fields into alertMeta object for MongoDB time-series storage.
    
    Args:
        data: Dictionary with flat alert fields
        farmer_id: Farmer ID to include in meta
        
    Returns:
        Dictionary with nested alertMeta object
    """
    if not data:
        return {}
    
    result = dict(data)
    
    alert_meta = {}
    meta_fields = ["farmerId", "alertType", "priority"]
    
    for field in meta_fields:
        if field in result:
            value = result.pop(field)
            if value is not None:
                # Convert farmerId to ObjectId if possible
                if field == "farmerId":
                    obj_id = safe_objectid(str(value))
                    alert_meta[field] = obj_id if obj_id else value
                else:
                    alert_meta[field] = value
    
    if farmer_id and "farmerId" not in alert_meta:
        obj_id = safe_objectid(farmer_id)
        alert_meta["farmerId"] = obj_id if obj_id else farmer_id
    
    if alert_meta:
        result["alertMeta"] = alert_meta
    
    return result


def flatten_transaction_meta(doc: Dict[str, Any]) -> Dict[str, Any]:
    """
    Flatten nested transactionMeta object for finance_transactions.
    MongoDB Schema: transactionMeta: {farmerId, farmerCropId, season, type, category}
    
    Args:
        doc: MongoDB document with nested transactionMeta
        
    Returns:
        Document with flattened transaction fields
    """
    if not doc:
        return {}
    
    result = dict(doc)
    
    if "transactionMeta" in result and isinstance(result["transactionMeta"], dict):
        meta = result.pop("transactionMeta")
        result["farmerId"] = str(meta.get("farmerId", "")) if meta.get("farmerId") else None
        result["farmerCropId"] = str(meta.get("farmerCropId", "")) if meta.get("farmerCropId") else None
        result["season"] = meta.get("season")
        result["type"] = meta.get("type")
        result["category"] = meta.get("category")
    
    return result


def nest_transaction_meta(data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Nest flat transaction fields into transactionMeta for MongoDB time-series.
    
    Args:
        data: Dictionary with flat transaction fields
        
    Returns:
        Dictionary with nested transactionMeta object
    """
    if not data:
        return {}
    
    result = dict(data)
    
    transaction_meta = {}
    meta_fields = ["farmerId", "farmerCropId", "season", "type", "category"]
    
    for field in meta_fields:
        if field in result:
            value = result.pop(field)
            if value is not None:
                # Convert IDs to ObjectId if possible
                if field in ["farmerId", "farmerCropId"]:
                    obj_id = safe_objectid(str(value))
                    transaction_meta[field] = obj_id if obj_id else value
                else:
                    transaction_meta[field] = value
    
    if transaction_meta:
        result["transactionMeta"] = transaction_meta
    
    return result


def flatten_market_meta(doc: Dict[str, Any]) -> Dict[str, Any]:
    """
    Flatten nested marketMeta object for mandi_prices_cache.
    MongoDB Schema: marketMeta: {cropKey, mandiId, mandi, district, state}
    """
    if not doc:
        return {}
    
    result = dict(doc)
    
    if "marketMeta" in result and isinstance(result["marketMeta"], dict):
        meta = result.pop("marketMeta")
        result["cropKey"] = meta.get("cropKey")
        result["mandiId"] = str(meta.get("mandiId", "")) if meta.get("mandiId") else None
        result["mandi"] = meta.get("mandi")
        result["district"] = meta.get("district")
        result["state"] = meta.get("state")
    
    return result


def nest_market_meta(data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Nest flat market fields into marketMeta for MongoDB time-series.
    """
    if not data:
        return {}
    
    result = dict(data)
    
    market_meta = {}
    meta_fields = ["cropKey", "mandiId", "mandi", "district", "state"]
    
    for field in meta_fields:
        if field in result:
            value = result.pop(field)
            if value is not None:
                if field == "mandiId":
                    obj_id = safe_objectid(str(value))
                    market_meta[field] = obj_id if obj_id else value
                else:
                    market_meta[field] = value
    
    if market_meta:
        result["marketMeta"] = market_meta
    
    return result


def flatten_inventory_meta(doc: Dict[str, Any]) -> Dict[str, Any]:
    """
    Flatten nested inventoryMeta object for inventory_logs.
    MongoDB Schema: inventoryMeta: {farmerId, inventoryItemId, action}
    """
    if not doc:
        return {}
    
    result = dict(doc)
    
    if "inventoryMeta" in result and isinstance(result["inventoryMeta"], dict):
        meta = result.pop("inventoryMeta")
        result["farmerId"] = str(meta.get("farmerId", "")) if meta.get("farmerId") else None
        result["inventoryItemId"] = str(meta.get("inventoryItemId", "")) if meta.get("inventoryItemId") else None
        result["action"] = meta.get("action")
    
    return result


def nest_inventory_meta(data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Nest flat inventory log fields into inventoryMeta for MongoDB time-series.
    """
    if not data:
        return {}
    
    result = dict(data)
    
    inventory_meta = {}
    meta_fields = ["farmerId", "inventoryItemId", "action"]
    
    for field in meta_fields:
        if field in result:
            value = result.pop(field)
            if value is not None:
                if field in ["farmerId", "inventoryItemId"]:
                    obj_id = safe_objectid(str(value))
                    inventory_meta[field] = obj_id if obj_id else value
                else:
                    inventory_meta[field] = value
    
    if inventory_meta:
        result["inventoryMeta"] = inventory_meta
    
    return result


def add_timestamps(data: Dict[str, Any], is_new: bool = True) -> Dict[str, Any]:
    """
    Add createdAt and updatedAt timestamps to a document.
    
    Args:
        data: Document dictionary
        is_new: If True, adds createdAt; always adds updatedAt
        
    Returns:
        Document with timestamps
    """
    result = dict(data)
    now = datetime.utcnow()
    
    if is_new and "createdAt" not in result:
        result["createdAt"] = now
    
    result["updatedAt"] = now
    
    return result


def build_farmer_query(farmer_id: str) -> Dict[str, Any]:
    """
    Build a MongoDB query filter for farmer ID.
    Handles both ObjectId and string farmer IDs (F001 format).
    
    Args:
        farmer_id: Farmer ID string
        
    Returns:
        Query filter dictionary
    """
    obj_id = safe_objectid(farmer_id)
    
    if obj_id:
        # Can be ObjectId - query by _id
        return {"_id": obj_id}
    else:
        # Custom string ID - query by _id as string
        return {"_id": farmer_id}


def get_or_create_sequence(db, sequence_name: str) -> int:
    """
    Get next sequence number for auto-incrementing IDs.
    Uses a 'counters' collection to track sequences.
    
    Args:
        db: MongoDB database instance
        sequence_name: Name of the sequence (e.g., 'farmers')
        
    Returns:
        Next sequence number
    """
    result = db.counters.find_one_and_update(
        {"_id": sequence_name},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=True
    )
    return result.get("seq", 1)
