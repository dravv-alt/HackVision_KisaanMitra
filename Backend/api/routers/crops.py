"""
Active Crops Management API Router
Handles active crop tracking, health monitoring, and updates
"""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timedelta
from bson import ObjectId
import uuid

from Backend.api.dependencies import get_db_client
from Backend.Farm_management.Farming_stage.models import CropStage
from Backend.state_machine import TransitionTable, InvalidTransitionError

router = APIRouter(prefix="/crops", tags=["Active Crops"])

CROP_STAGE_ORDER = [
    CropStage.SOWING,
    CropStage.GERMINATION,
    CropStage.VEGETATIVE,
    CropStage.FLOWERING,
    CropStage.FRUITING,
    CropStage.MATURATION,
    CropStage.HARVEST_READY,
]

CROP_STAGE_TRANSITIONS = TransitionTable(
    allowed={
        CROP_STAGE_ORDER[i]: set(CROP_STAGE_ORDER[i:])
        for i in range(len(CROP_STAGE_ORDER) - 1)
    } | {CropStage.HARVEST_READY: set()},
    terminal={CropStage.HARVEST_READY},
)

CROP_STAGE_ALIASES = {
    "सीडिंग": CropStage.SOWING,
    "seeding": CropStage.SOWING,
    "sowing": CropStage.SOWING,
    "germination": CropStage.GERMINATION,
    "tillering": CropStage.VEGETATIVE,
    "during_farming": CropStage.VEGETATIVE,
    "vegetative": CropStage.VEGETATIVE,
    "vegetative growth": CropStage.VEGETATIVE,
    "flowering": CropStage.FLOWERING,
    "pod formation": CropStage.FRUITING,
    "bulb development": CropStage.MATURATION,
    "fruiting": CropStage.FRUITING,
    "maturation": CropStage.MATURATION,
    "harvest_ready": CropStage.HARVEST_READY,
    "harvest ready": CropStage.HARVEST_READY,
}

HEALTH_STATUS_ALIASES = {
    "स्वस्थ": "healthy",
    "healthy": "healthy",
    "good": "healthy",
    "needs_attention": "needs_attention",
    "needs attention": "needs_attention",
    "thirsty": "needs_attention",
    "warning": "needs_attention",
    "critical": "critical",
}


def normalize_crop_stage(raw_stage: Optional[str]) -> CropStage:
    key = str(raw_stage or "sowing").strip().lower()
    if key in CROP_STAGE_ALIASES:
        return CROP_STAGE_ALIASES[key]
    return CropStage(key)


def normalize_health_status(raw_status: Optional[str]) -> str:
    key = str(raw_status or "healthy").strip().lower()
    if key in HEALTH_STATUS_ALIASES:
        return HEALTH_STATUS_ALIASES[key]
    raise ValueError(f"Invalid health_status '{raw_status}'. Expected healthy, needs_attention, or critical.")

# Request/Response Models
class AddCropRequest(BaseModel):
    farmer_id: str
    crop_name: str
    crop_id: str  # From crops_master
    area_acres: float
    planting_date: str
    expected_harvest_date: str
    notes: Optional[str] = None

class UpdateCropRequest(BaseModel):
    current_stage: Optional[str] = None
    health_status: Optional[str] = None
    health_score: Optional[int] = None
    notes: Optional[str] = None
    force: bool = False

# API Endpoints

def _normalize_seeded_crop(doc: dict) -> dict:
    """Normalize active_crops and seeded farmer_crops schemas for the API."""
    oid_str = str(doc["_id"])
    raw_stage = doc.get("current_stage") or doc.get("stage") or "vegetative"
    try:
        stage_val = normalize_crop_stage(raw_stage).value
    except ValueError:
        stage_val = CropStage.VEGETATIVE.value
    raw_health = doc.get("health_status") or ("healthy" if doc.get("status", "active") == "active" else doc.get("status"))
    try:
        health_val = normalize_health_status(raw_health)
    except ValueError:
        health_val = "healthy"
    return {
        "_id": oid_str,
        "active_crop_id": str(doc.get("active_crop_id") or oid_str),
        "farmer_id": doc.get("farmer_id") or doc.get("farmerId") or "",
        "crop_id": doc.get("crop_id") or doc.get("cropKey") or "",
        "crop_name": doc.get("crop_name") or str(doc.get("cropKey") or "Crop").title(),
        "area_acres": float(doc.get("area_acres") or doc.get("areaAllocatedAcres") or 1.0),
        "planting_date": str(doc.get("planting_date") or doc.get("sowingDate") or ""),
        "expected_harvest_date": str(doc.get("expected_harvest_date") or doc.get("expectedHarvestDate") or ""),
        "current_stage": stage_val,
        "health_status": health_val,
        "health_score": int(doc.get("health_score") if doc.get("health_score") is not None else 85),
        "last_watered": doc.get("last_watered"),
        "last_fertilized": doc.get("last_fertilized"),
        "notes": doc.get("notes") or "",
    }


def _find_crop_collection_and_doc(db, crop_id: str):
    """Find crop document in active_crops or seeded farmer_crops."""
    query = _crop_id_query(crop_id)
    for col in (db.active_crops, db.farmer_crops):
        existing = col.find_one(query)
        if existing is not None:
            return col, query, existing
    return db.active_crops, query, None


@router.get("/active/{farmer_id}")
async def get_active_crops(
    farmer_id: str,
    db_client = Depends(get_db_client)
):
    """Get all active crops for a farmer"""
    try:
        db = db_client["KisaanMitra"]

        active_docs = list(db.active_crops.find({"farmer_id": farmer_id}))
        seeded_docs = list(db.farmer_crops.find({"$or": [{"farmer_id": farmer_id}, {"farmerId": farmer_id}]}))
        seen_ids = set()
        crops = []
        for raw_doc in active_docs + seeded_docs:
            norm = _normalize_seeded_crop(raw_doc)
            if norm["_id"] not in seen_ids:
                seen_ids.add(norm["_id"])
                crops.append(norm)

        return {
            "success": True,
            "crops": crops,
            "count": len(crops)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/add")
async def add_crop(
    request: AddCropRequest,
    db_client = Depends(get_db_client)
):
    """Add new active crop"""
    try:
        db = db_client["KisaanMitra"]
        
        crop = {
            "active_crop_id": f"AC{str(uuid.uuid4())[:8].upper()}",
            "farmer_id": request.farmer_id,
            "crop_id": request.crop_id,
            "crop_name": request.crop_name,
            "area_acres": request.area_acres,
            "planting_date": request.planting_date,
            "expected_harvest_date": request.expected_harvest_date,
            "current_stage": CropStage.SOWING.value,
            "health_status": "healthy",
            "health_score": 100,
            "last_watered": datetime.utcnow(),
            "last_fertilized": None,
            "notes": request.notes or "",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        result = db.active_crops.insert_one(crop)
        crop["_id"] = str(result.inserted_id)
        
        return {
            "success": True,
            "message": "Crop added successfully",
            "crop": crop
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/update/{crop_id}")
async def update_crop(
    crop_id: str,
    request: UpdateCropRequest,
    db_client = Depends(get_db_client)
):
    """Update crop details"""
    try:
        db = db_client["KisaanMitra"]
        col, crop_query, existing = _find_crop_collection_and_doc(db, crop_id)
        if not existing:
            raise HTTPException(status_code=404, detail="Crop not found")

        update_data = {"updated_at": datetime.utcnow()}

        if request.current_stage:
            current_enum = normalize_crop_stage(existing.get("current_stage") or existing.get("stage"))
            try:
                target_enum = normalize_crop_stage(request.current_stage)
            except ValueError:
                raise HTTPException(status_code=400, detail=f"Invalid crop stage '{request.current_stage}'")
            if not request.force:
                CROP_STAGE_TRANSITIONS.assert_valid(current_enum, target_enum, "active_crop")
            update_data["current_stage"] = target_enum.value
            if col is db.farmer_crops:
                update_data["stage"] = target_enum.value
        if request.health_status:
            update_data["health_status"] = normalize_health_status(request.health_status)
        if request.health_score is not None:
            update_data["health_score"] = max(0, min(100, int(request.health_score)))
        if request.notes is not None:
            update_data["notes"] = request.notes

        col.update_one(crop_query, {"$set": update_data})
        
        return {
            "success": True,
            "message": "Crop updated successfully",
            "updated_fields": {k: v for k, v in update_data.items() if k != "updated_at"},
        }
    except InvalidTransitionError as e:
        raise HTTPException(status_code=409, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def _crop_id_query(crop_id: str) -> dict:
    """Resolve active crop by Mongo ObjectId or string active_crop_id."""
    return {"_id": ObjectId(crop_id)} if ObjectId.is_valid(crop_id) else {"active_crop_id": crop_id}


@router.delete("/{crop_id}")
async def delete_crop(
    crop_id: str,
    db_client = Depends(get_db_client)
):
    """Delete/harvest crop"""
    try:
        db = db_client["KisaanMitra"]
        col, crop_query, _ = _find_crop_collection_and_doc(db, crop_id)
        result = col.delete_one(crop_query)
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Crop not found")
        
        return {
            "success": True,
            "message": "Crop removed successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/water/{crop_id}")
async def water_crop(
    crop_id: str,
    db_client = Depends(get_db_client)
):
    """Log watering activity"""
    try:
        db = db_client["KisaanMitra"]
        col, crop_query, _ = _find_crop_collection_and_doc(db, crop_id)
        result = col.update_one(
            crop_query,
            {
                "$set": {
                    "last_watered": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Crop not found")
        
        return {
            "success": True,
            "message": "Watering logged successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/fertilize/{crop_id}")
async def fertilize_crop(
    crop_id: str,
    db_client = Depends(get_db_client)
):
    """Log fertilizing activity"""
    try:
        db = db_client["KisaanMitra"]
        col, crop_query, _ = _find_crop_collection_and_doc(db, crop_id)
        result = col.update_one(
            crop_query,
            {
                "$set": {
                    "last_fertilized": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Crop not found")
        
        return {
            "success": True,
            "message": "Fertilizing logged successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
