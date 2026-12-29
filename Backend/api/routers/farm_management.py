from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from typing import Dict, Any, Optional
from datetime import date

from ..dependencies import get_db_client, get_current_user
from Backend.Farm_management.Planning_stage.service import PreSeedingService
from Backend.Farm_management.Planning_stage.models import PlanningRequest, PreSeedingOutput
from Backend.Farm_management.Farming_stage.engines.vision_engine import VisionEngine
from Backend.Farm_management.Farming_stage.engines.market_engine import MarketEngine
from Backend.Farm_management.Farming_stage.engines.knowledge_engine import KnowledgeEngine
from Backend.Farm_management.Farming_stage.engines.weather_engine import WeatherEngine
from Backend.Farm_management.Farming_stage.models import CropContext, CropStage
from Backend.Farm_management.Post_Harvest_stage.core.engine import PostHarvestDecisionEngine, DecisionResult as PostHarvestPlan
from Backend.Farm_management.Post_Harvest_stage.core.context import FarmerContext as HarvestContext

router = APIRouter()

# -----------------------------------------------------------------------------
# PLANNING STAGE
# -----------------------------------------------------------------------------

@router.post("/planning/pre-seeding", response_model=PreSeedingOutput)
async def get_pre_seeding_plan(
    request: PlanningRequest,
    db_client = Depends(get_db_client),
    current_user = Depends(get_current_user)
):
    """
    Get comprehensive crop recommendations and scheme eligibility.
    """
    try:
        # Initialize service with user's DB connection if available
        service = PreSeedingService(db_client=db_client) 
        output = service.run(request)
        return output
    except ValueError as e:
        error_msg = str(e)
        if "Farmer not found" in error_msg:
            # Provide helpful guidance with available test IDs
            raise HTTPException(
                status_code=404, 
                detail={
                    "error": error_msg,
                    "help": "Use one of the test farmer IDs: F001, F002, F003, or F004"
                }
            )
        raise HTTPException(status_code=400, detail=error_msg)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# -----------------------------------------------------------------------------
# FARMING STAGE
# -----------------------------------------------------------------------------

@router.post("/farming/disease-detect")
async def detect_disease(
    file: UploadFile = File(...),
    crop_name: str = "Crop",
    current_user = Depends(get_current_user)
):
    """
    Detect plant disease from uploaded image and return treatment advisory.
    Falls back cleanly when TensorFlow/Keras is unavailable.
    """
    temp_path = None
    try:
        import shutil
        import os

        temp_dir = "temp_uploads"
        os.makedirs(temp_dir, exist_ok=True)
        temp_path = os.path.join(temp_dir, file.filename or "leaf.jpg")

        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        with open(temp_path, "rb") as f:
            image_bytes = f.read()

        info_helper = VisionEngine.__new__(VisionEngine)
        try:
            engine = VisionEngine()
            result = engine.detect_disease(temp_path)
            info = engine.get_disease_info(result.disease_name)
        except (RuntimeError, FileNotFoundError):
            result = info_helper._get_fallback_result(image_bytes)
            info = info_helper.get_disease_info(result.disease_name)

        knowledge = KnowledgeEngine()
        advisory = knowledge.get_treatment_recommendation(
            disease_name=result.disease_name,
            crop_name=crop_name,
        )

        return {
            "disease_name": result.disease_name,
            "confidence": result.confidence,
            "is_mock": result.is_mock,
            "severity": info.get("severity", advisory.urgency.value.title()),
            "cause": info.get("causes", advisory.detailed_reasoning),
            "symptoms": info.get("symptoms", ""),
            "remedy": advisory.spoken_advice,
            "dosage": advisory.chemical_dosage or "Follow label instructions",
            "safety_warning": advisory.safety_warning,
            "organic_alternative": advisory.organic_alternative,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)


@router.get("/farming/advisory")
async def get_farming_advisory(
    crop: str = "Wheat",
    stage: str = "flowering",
    lat: float = 19.9975,
    lon: float = 73.7898,
    current_user = Depends(get_current_user)
):
    """Get weather-aware irrigation and input optimization advisories."""
    try:
        try:
            stage_enum = CropStage(stage.strip().lower())
        except ValueError:
            stage_enum = CropStage.FLOWERING

        weather_engine = WeatherEngine()
        env = weather_engine.get_context(lat, lon)
        crop_ctx = CropContext(name=crop, sowing_date=date.today(), current_stage=stage_enum)

        knowledge = KnowledgeEngine()
        irrigation = knowledge.get_irrigation_advice(crop_ctx, env)
        inputs = knowledge.get_treatment_recommendation(crop_stage=stage_enum, crop_name=crop)

        return {
            "crop": crop,
            "stage": stage_enum.value,
            "weather": env.model_dump() if hasattr(env, "model_dump") else env.dict(),
            "irrigation": irrigation.model_dump() if hasattr(irrigation, "model_dump") else irrigation.dict(),
            "inputs": inputs.model_dump() if hasattr(inputs, "model_dump") else inputs.dict(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/farming/market-price")
async def get_market_prices(
    crop: str,
    state: Optional[str] = None,
    current_user = Depends(get_current_user)
):
    """
    Get real-time market prices.
    """
    try:
        engine = MarketEngine()
        market_data = engine.get_market_data(crop)
        return {
            "crop": crop,
            "state": state or current_user.get("state"),
            "current_price": market_data.current_price,
            "trend": market_data.price_trend.value,
            "demand": market_data.demand_level.value,
            "forecast": engine.get_price_forecast(crop)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# -----------------------------------------------------------------------------
# POST-HARVEST STAGE
# -----------------------------------------------------------------------------

@router.post("/post-harvest/plan", response_model=PostHarvestPlan)
async def get_post_harvest_plan(
    context: HarvestContext,
    current_user = Depends(get_current_user)
):
    """
    Get post-harvest optimization plan (sell vs store, market selection).
    """
    try:
        engine = PostHarvestDecisionEngine()
        return engine.run_decision(context)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
