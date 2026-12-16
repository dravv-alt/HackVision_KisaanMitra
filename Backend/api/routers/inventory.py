"""
Inventory Management API Router
Handles inventory items (seeds, fertilizers, tools, equipment)
"""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from bson import ObjectId

from Backend.api.dependencies import get_db_client

router = APIRouter(prefix="/inventory", tags=["Inventory"])

# Request/Response Models
class InventoryItem(BaseModel):
    item_id: Optional[str] = None
    farmer_id: str
    category: str  # seeds, fertilizers, pesticides, tools, equipment
    name: str
    quantity: float
    unit: str  # kg, liters, pieces, etc.
    cost_per_unit: float
    total_cost: float
    purchase_date: Optional[datetime] = None
    expiry_date: Optional[datetime] = None
    supplier: Optional[str] = None
    notes: Optional[str] = None
    status: str = "in_stock"  # in_stock, low_stock, out_of_stock
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

def _compute_stock_status(quantity: float) -> str:
    """Derive canonical inventory status from remaining quantity."""
    if quantity <= 0:
        return "out_of_stock"
    if quantity < 10:
        return "low_stock"
    return "in_stock"


def _record_inventory_log(db, farmer_id: str, item_id: str, action: str, item_name: str, quantity: float, unit: str):
    """Write an inventory history record for UI and event-sourcing parity."""
    db.inventory_logs.insert_one({
        "ts": datetime.utcnow(),
        "farmerId": farmer_id,
        "itemId": item_id,
        "itemName": item_name,
        "action": action,
        "quantityChange": quantity,
        "unit": unit,
        "inventoryMeta": {
            "farmerId": farmer_id,
            "inventoryItemId": item_id,
            "action": action,
        },
        "description": f"{action.title()} {quantity} {unit} of {item_name}",
    })


class AddItemRequest(BaseModel):
    farmer_id: Optional[str] = None
    category: str
    name: str
    quantity: float
    unit: str = "kg"
    cost_per_unit: float = 0.0
    purchase_date: Optional[str] = None
    expiry_date: Optional[str] = None
    supplier: Optional[str] = None
    notes: Optional[str] = None

class UseItemRequest(BaseModel):
    quantity: float

class RestockItemRequest(BaseModel):
    quantity: float
    cost_per_unit: Optional[float] = None

# API Endpoints

@router.get("/items/{farmer_id}")
async def get_inventory_items(
    farmer_id: str,
    category: Optional[str] = None,
    db_client = Depends(get_db_client)
):
    """
    Get all inventory items for a farmer
    
    - **farmer_id**: Farmer ID
    - **category**: Optional filter by category
    """
    try:
        db = db_client["KisaanMitra"]
        
        # Build query
        query = {"farmer_id": farmer_id}
        if category:
            query["category"] = category
        
        # Fetch items
        items = list(db.inventory.find(query))
        
        # Convert ObjectId to string
        for item in items:
            item["_id"] = str(item["_id"])
            if "item_id" not in item:
                item["item_id"] = item["_id"]
        
        return {
            "success": True,
            "items": items,
            "count": len(items)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/add")
async def add_inventory_item(
    request: AddItemRequest,
    db_client = Depends(get_db_client)
):
    """
    Add new inventory item
    
    - **farmer_id**: Farmer ID
    - **category**: Item category (seeds, fertilizers, etc.)
    - **name**: Item name
    - **quantity**: Quantity
    - **unit**: Unit of measurement
    - **cost_per_unit**: Cost per unit
    """
    try:
        db = db_client["KisaanMitra"]
        
        # Calculate total cost and status
        total_cost = request.quantity * request.cost_per_unit
        status = _compute_stock_status(request.quantity)
        farmer_id = request.farmer_id or "F001"
        
        # Create item
        item = {
            "farmer_id": farmer_id,
            "category": request.category,
            "name": request.name,
            "quantity": request.quantity,
            "unit": request.unit,
            "cost_per_unit": request.cost_per_unit,
            "total_cost": total_cost,
            "purchase_date": request.purchase_date or datetime.utcnow().isoformat(),
            "expiry_date": request.expiry_date,
            "supplier": request.supplier,
            "notes": request.notes,
            "status": status,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        # Insert into database
        result = db.inventory.insert_one(item)
        item["item_id"] = str(result.inserted_id)
        item["_id"] = str(result.inserted_id)
        _record_inventory_log(db, farmer_id, item["item_id"], "add", request.name, request.quantity, request.unit)
        
        return {
            "success": True,
            "message": "Item added successfully",
            "item": item
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def _inventory_item_query(item_id: str) -> dict:
    """Resolve an inventory item by ObjectId or string identifier."""
    if ObjectId.is_valid(item_id):
        return {"$or": [{"_id": ObjectId(item_id)}, {"item_id": item_id}]}
    return {"$or": [{"item_id": item_id}, {"itemId": item_id}, {"_id": item_id}]}


@router.put("/use/{item_id}")
async def use_inventory_item(
    item_id: str,
    request: UseItemRequest,
    db_client = Depends(get_db_client)
):
    """
    Use/consume inventory item (reduces quantity)
    
    - **item_id**: Item ID
    - **quantity**: Quantity to use
    """
    try:
        if request.quantity <= 0:
            raise HTTPException(status_code=400, detail="Quantity must be positive")
        db = db_client["KisaanMitra"]
        query = _inventory_item_query(item_id)
        
        # Find item
        item = db.inventory.find_one(query)
        if not item:
            raise HTTPException(status_code=404, detail="Item not found")
        
        # Check if enough quantity
        if item["quantity"] < request.quantity:
            raise HTTPException(status_code=400, detail="Insufficient quantity")
        
        # Update quantity and status
        new_quantity = item["quantity"] - request.quantity
        status = _compute_stock_status(new_quantity)
        
        # Update in database
        db.inventory.update_one(
            query,
            {
                "$set": {
                    "quantity": new_quantity,
                    "status": status,
                    "updated_at": datetime.utcnow()
                }
            }
        )
        _record_inventory_log(
            db,
            item.get("farmer_id", "F001"),
            item_id,
            "sell",
            item.get("name", "Item"),
            request.quantity,
            item.get("unit", "kg"),
        )
        
        return {
            "success": True,
            "message": f"Used {request.quantity} {item['unit']}",
            "remaining_quantity": new_quantity,
            "status": status
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/restock/{item_id}")
async def restock_inventory_item(
    item_id: str,
    request: RestockItemRequest,
    db_client = Depends(get_db_client)
):
    """
    Restock inventory item (increases quantity)
    
    - **item_id**: Item ID
    - **quantity**: Quantity to add
    - **cost_per_unit**: Optional new cost per unit
    """
    try:
        if request.quantity <= 0:
            raise HTTPException(status_code=400, detail="Quantity must be positive")
        db = db_client["KisaanMitra"]
        query = _inventory_item_query(item_id)
        
        # Find item
        item = db.inventory.find_one(query)
        if not item:
            raise HTTPException(status_code=404, detail="Item not found")
        
        # Update quantity
        new_quantity = item["quantity"] + request.quantity
        
        # Update cost if provided
        cost_per_unit = request.cost_per_unit if request.cost_per_unit else item["cost_per_unit"]
        total_cost = new_quantity * cost_per_unit
        status = _compute_stock_status(new_quantity)
        
        # Update in database
        update_data = {
            "quantity": new_quantity,
            "cost_per_unit": cost_per_unit,
            "total_cost": total_cost,
            "status": status,
            "updated_at": datetime.utcnow()
        }
        
        db.inventory.update_one(
            query,
            {"$set": update_data}
        )
        _record_inventory_log(
            db,
            item.get("farmer_id", "F001"),
            item_id,
            "add",
            item.get("name", "Item"),
            request.quantity,
            item.get("unit", "kg"),
        )
        
        return {
            "success": True,
            "message": f"Restocked {request.quantity} {item['unit']}",
            "new_quantity": new_quantity,
            "status": status
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/delete/{item_id}")
async def delete_inventory_item(
    item_id: str,
    db_client = Depends(get_db_client)
):
    """
    Delete inventory item
    
    - **item_id**: Item ID
    """
    try:
        db = db_client["KisaanMitra"]
        
        result = db.inventory.delete_one(_inventory_item_query(item_id))
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Item not found")
        
        return {
            "success": True,
            "message": "Item deleted successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/summary/{farmer_id}")
async def get_inventory_summary(
    farmer_id: str,
    db_client = Depends(get_db_client)
):
    """
    Get inventory summary statistics
    
    - **farmer_id**: Farmer ID
    """
    try:
        db = db_client["KisaanMitra"]
        
        # Get all items
        items = list(db.inventory.find({"farmer_id": farmer_id}))
        
        # Calculate statistics
        total_items = len(items)
        total_value = sum(item.get("total_cost", 0) for item in items)
        low_stock_items = len([item for item in items if item.get("status") == "low_stock"])
        out_of_stock_items = len([item for item in items if item.get("status") == "out_of_stock"])
        
        # Category breakdown
        categories = {}
        for item in items:
            category = item.get("category", "other")
            if category not in categories:
                categories[category] = {"count": 0, "value": 0}
            categories[category]["count"] += 1
            categories[category]["value"] += item.get("total_cost", 0)
        
        return {
            "success": True,
            "summary": {
                "total_items": total_items,
                "total_value": total_value,
                "low_stock_items": low_stock_items,
                "out_of_stock_items": out_of_stock_items,
                "categories": categories
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{farmer_id}/history")
async def get_inventory_history(
    farmer_id: str,
    limit: int = 30,
    db_client = Depends(get_db_client)
):
    """Get recent inventory activity logs for a farmer."""
    try:
        db = db_client["KisaanMitra"]
        cursor = db.inventory_logs.find(
            {"$or": [{"farmerId": farmer_id}, {"inventoryMeta.farmerId": farmer_id}]}
        ).sort("ts", -1).limit(limit)

        history = []
        for idx, doc in enumerate(cursor, 1):
            meta = doc.get("inventoryMeta") or {}
            action = str(doc.get("action") or meta.get("action") or "add").lower()
            qty = abs(float(doc.get("quantityChange") or 0))
            unit = doc.get("unit") or "kg"
            ts = doc.get("ts")
            history.append({
                "id": str(doc.get("_id") or idx),
                "action": "Used" if action in {"sell", "spoilage"} else "Added",
                "rawAction": action,
                "item": doc.get("itemName") or doc.get("description") or "Stock Item",
                "qty": f"{qty:g} {unit}",
                "date": ts.strftime("%Y-%m-%d") if hasattr(ts, "strftime") else str(ts or ""),
            })
        return history
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{farmer_id}")
async def get_inventory_dashboard_view(
    farmer_id: str,
    db_client = Depends(get_db_client)
):
    """Unified inventory dashboard payload aligned with Frontend Inventory.jsx."""
    try:
        db = db_client["KisaanMitra"]
        rest_items = list(db.inventory.find({"farmer_id": farmer_id}))
        harvest_items = list(db.inventory_items.find({"farmerId": farmer_id}))

        normalized_items = []
        for doc in rest_items:
            normalized_items.append({
                "_id": str(doc["_id"]),
                "item_id": str(doc.get("item_id") or doc["_id"]),
                "name": doc.get("name", "Item"),
                "category": doc.get("category", "Seeds"),
                "quantity": float(doc.get("quantity") or 0),
                "unit": doc.get("unit", "kg"),
                "status": doc.get("status") or _compute_stock_status(float(doc.get("quantity") or 0)),
                "cost_per_unit": float(doc.get("cost_per_unit") or 0),
                "total_cost": float(doc.get("total_cost") or 0),
                "expiry_date": doc.get("expiry_date"),
                "notes": doc.get("notes") or "",
            })

        stock_cards = []
        for doc in harvest_items:
            stock_cards.append({
                "_id": str(doc["_id"]),
                "itemId": str(doc["_id"]),
                "cropName": doc.get("cropName") or doc.get("itemName") or str(doc.get("cropKey") or "Crop").title(),
                "quantityKg": float(doc.get("quantityKg") or 0),
                "healthStatus": str(doc.get("healthStatus") or "good").lower(),
                "storageLocation": doc.get("storageLocation") or "Home",
                "shelfLifeDays": doc.get("shelfLifeDays") or 30,
                "stage": doc.get("stage") or "stored",
            })

        return {
            "success": True,
            "farmer_id": farmer_id,
            "items": normalized_items,
            "stockCards": stock_cards,
            "low_stock_count": sum(1 for i in normalized_items if i["status"] in {"low_stock", "out_of_stock"}),
            "critical_harvest_count": sum(1 for c in stock_cards if c["healthStatus"] == "critical"),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
