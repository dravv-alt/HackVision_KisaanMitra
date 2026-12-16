from fastapi import APIRouter, Depends, HTTPException
from typing import Optional, Dict
from datetime import datetime
from pydantic import BaseModel

from Backend.api.dependencies import get_current_user, get_db_client
from Backend.Collaborative_Farming.service import CollaborativeFarmingService
from Backend.Collaborative_Farming.models import CollaborativeOutput, EquipmentListing, RentalRequest, LandPoolRequest
from Backend.Collaborative_Farming.constants import EquipmentType, PaymentMethod, PoolRequestType, PoolStage
from Backend.state_machine import InvalidTransitionError

router = APIRouter()

# Request Models
class EquipmentCreate(BaseModel):
    equipment_type: EquipmentType
    model_name: str
    price_per_day: float
    available_from: datetime
    available_to: datetime
    condition: str = "Good"
    hp_required: Optional[str] = None

class RentalCreate(BaseModel):
    listing_id: str
    start_date: datetime
    end_date: datetime
    payment_method: PaymentMethod = PaymentMethod.CASH_ON_DELIVERY

class LandPoolCreate(BaseModel):
    req_type: PoolRequestType
    land_size: float
    crop_pref: Optional[str] = None


class PoolStageAdvance(BaseModel):
    next_stage: PoolStage


def _handle_service_error(err: Exception) -> None:
    if isinstance(err, InvalidTransitionError):
        raise HTTPException(status_code=409, detail=str(err))
    if isinstance(err, ValueError):
        msg = str(err)
        code = 404 if "not found" in msg.lower() else 400
        raise HTTPException(status_code=code, detail=msg)
    raise HTTPException(status_code=500, detail=str(err))


@router.get("/collaborative/marketplace", response_model=CollaborativeOutput)
async def get_marketplace(
    district: Optional[str] = None,
    equipment_type: Optional[str] = None,
    db_client = Depends(get_db_client),
    current_user = Depends(get_current_user)
):
    """
    Get marketplace dashboard with rentals, pools, and reminders.
    """
    try:
        service = CollaborativeFarmingService(db_client=db_client)
        filters = {}
        if district: filters["district"] = district
        if equipment_type: filters["equipmentType"] = equipment_type
        
        return service.run_marketplace_view(
            farmer_id=current_user["id"],
            filters=filters
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/collaborative/equipment", response_model=EquipmentListing)
async def list_equipment(
    data: EquipmentCreate,
    db_client = Depends(get_db_client),
    current_user = Depends(get_current_user)
):
    """
    List equipment for rent.
    """
    try:
        service = CollaborativeFarmingService(db_client=db_client)
        return service.create_equipment_listing(
            owner_id=current_user["id"],
            **data.dict()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/collaborative/rental", response_model=RentalRequest)
async def request_rental(
    data: RentalCreate,
    db_client = Depends(get_db_client),
    current_user = Depends(get_current_user)
):
    """
    Request to rent equipment.
    """
    try:
        service = CollaborativeFarmingService(db_client=db_client)
        return service.request_equipment_rental(
            renter_id=current_user["id"],
            listing_id=data.listing_id,
            start_date=data.start_date,
            end_date=data.end_date,
            payment_method=data.payment_method
        )
    except Exception as e:
        _handle_service_error(e)

@router.post("/collaborative/land-pool", response_model=LandPoolRequest)
async def create_land_pool(
    data: LandPoolCreate,
    db_client = Depends(get_db_client),
    current_user = Depends(get_current_user)
):
    """
    Create a land pooling request.
    """
    try:
        service = CollaborativeFarmingService(db_client=db_client)
        return service.create_land_pool_request(
            farmer_id=current_user["id"],
            req_type=data.req_type,
            land_size=data.land_size,
            crop_pref=data.crop_pref
        )
    except Exception as e:
        _handle_service_error(e)


@router.post("/collaborative/rental/{rental_id}/approve", response_model=RentalRequest)
async def approve_rental(
    rental_id: str,
    db_client = Depends(get_db_client),
    current_user = Depends(get_current_user)
):
    """Owner approves a requested equipment rental."""
    try:
        service = CollaborativeFarmingService(db_client=db_client)
        return service.approve_rental(current_user["id"], rental_id)
    except Exception as e:
        _handle_service_error(e)


@router.post("/collaborative/rental/{rental_id}/reject", response_model=RentalRequest)
async def reject_rental(
    rental_id: str,
    db_client = Depends(get_db_client),
    current_user = Depends(get_current_user)
):
    """Owner rejects a requested equipment rental."""
    try:
        service = CollaborativeFarmingService(db_client=db_client)
        return service.reject_rental(current_user["id"], rental_id)
    except Exception as e:
        _handle_service_error(e)


@router.post("/collaborative/rental/{rental_id}/start", response_model=RentalRequest)
async def start_rental(
    rental_id: str,
    db_client = Depends(get_db_client),
    current_user = Depends(get_current_user)
):
    """Mark an approved rental as ongoing."""
    try:
        service = CollaborativeFarmingService(db_client=db_client)
        return service.start_rental(rental_id, actor_id=current_user["id"])
    except Exception as e:
        _handle_service_error(e)


@router.post("/collaborative/rental/{rental_id}/complete", response_model=RentalRequest)
async def complete_rental(
    rental_id: str,
    db_client = Depends(get_db_client),
    current_user = Depends(get_current_user)
):
    """Complete an ongoing rental and release equipment availability."""
    try:
        service = CollaborativeFarmingService(db_client=db_client)
        return service.complete_rental(rental_id, actor_id=current_user["id"])
    except Exception as e:
        _handle_service_error(e)


@router.post("/collaborative/rental/{rental_id}/cancel", response_model=RentalRequest)
async def cancel_rental(
    rental_id: str,
    db_client = Depends(get_db_client),
    current_user = Depends(get_current_user)
):
    """Cancel a requested or approved rental."""
    try:
        service = CollaborativeFarmingService(db_client=db_client)
        return service.cancel_rental(current_user["id"], rental_id)
    except Exception as e:
        _handle_service_error(e)


@router.post("/collaborative/land-pool/{request_id}/join", response_model=LandPoolRequest)
async def join_land_pool(
    request_id: str,
    db_client = Depends(get_db_client),
    current_user = Depends(get_current_user)
):
    """Join an existing open land pool."""
    try:
        service = CollaborativeFarmingService(db_client=db_client)
        return service.join_land_pool(current_user["id"], request_id)
    except Exception as e:
        _handle_service_error(e)


@router.post("/collaborative/land-pool/{request_id}/advance-stage", response_model=LandPoolRequest)
async def advance_land_pool_stage(
    request_id: str,
    data: PoolStageAdvance,
    db_client = Depends(get_db_client),
    current_user = Depends(get_current_user)
):
    """Advance an open or matched land pool to its next stage."""
    try:
        service = CollaborativeFarmingService(db_client=db_client)
        return service.advance_land_pool_stage(request_id, data.next_stage, actor_id=current_user["id"])
    except Exception as e:
        _handle_service_error(e)


@router.post("/collaborative/land-pool/{request_id}/close", response_model=LandPoolRequest)
async def close_land_pool(
    request_id: str,
    db_client = Depends(get_db_client),
    current_user = Depends(get_current_user)
):
    """Close an open or matched land pool."""
    try:
        service = CollaborativeFarmingService(db_client=db_client)
        return service.close_land_pool(request_id, current_user["id"])
    except Exception as e:
        _handle_service_error(e)
