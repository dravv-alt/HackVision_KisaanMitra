"""
Alerts Management API Router
Handles priority alerts and notifications
"""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from bson import ObjectId

from Backend.api.dependencies import get_db_client
from Backend.Alerts.constants import AlertStatus
from Backend.state_machine import TransitionTable, InvalidTransitionError

router = APIRouter(prefix="/alerts", tags=["Alerts"])

ALERT_STATUS_TRANSITIONS = TransitionTable(
    allowed={
        AlertStatus.PENDING: {AlertStatus.SENT, AlertStatus.READ, AlertStatus.CANCELLED},
        AlertStatus.SENT: {AlertStatus.READ, AlertStatus.CANCELLED},
        AlertStatus.READ: {AlertStatus.CANCELLED},
    },
    terminal={AlertStatus.CANCELLED},
)

# Request/Response Models
class CreateAlertRequest(BaseModel):
    farmer_id: str
    type: str  # मौसम चेतावनी, कीट चेतावनी, बीमारी चेतावनी, etc.
    priority: str  # उच्च, मध्यम, निम्न
    title: str
    message: str
    expires_days: Optional[int] = 7

# API Endpoints

def _normalize_alert_status(raw_status: Optional[str], is_read: Optional[bool] = None) -> AlertStatus:
    """Map stored alert status strings (including 'unread') to canonical AlertStatus."""
    key = str(raw_status or "").strip().lower()
    if key == "unread":
        return AlertStatus.SENT
    if key:
        try:
            return AlertStatus(key)
        except ValueError:
            pass
    return AlertStatus.READ if is_read else AlertStatus.SENT


def _normalize_alert_doc(doc: dict) -> dict:
    """Normalize alerts and alerts_current_state document schemas for API callers."""
    oid_str = str(doc["_id"])
    status_enum = _normalize_alert_status(doc.get("status"), doc.get("is_read"))
    is_read = bool(doc.get("is_read")) or status_enum in {AlertStatus.READ, AlertStatus.CANCELLED}
    return {
        "_id": oid_str,
        "alert_id": str(doc.get("alert_id") or oid_str),
        "farmer_id": doc.get("farmer_id") or doc.get("farmerId") or "",
        "type": doc.get("type") or doc.get("alertType") or "general",
        "priority": doc.get("priority") or "medium",
        "title": doc.get("title") or "Farm Alert",
        "message": doc.get("message") or "",
        "status": status_enum.value,
        "is_read": is_read,
        "created_at": doc.get("created_at") or doc.get("createdAt"),
    }


def _find_alert_collection_and_doc(db, alert_id: str):
    """Locate an alert document in either db.alerts or db.alerts_current_state."""
    query = {"_id": ObjectId(alert_id)} if ObjectId.is_valid(alert_id) else {"alert_id": alert_id}
    for col in (db.alerts, db.alerts_current_state):
        existing = col.find_one(query)
        if existing is not None:
            return col, query, existing
    return db.alerts, query, None


@router.get("/{farmer_id}")
async def get_alerts(
    farmer_id: str,
    unread_only: bool = False,
    include_dismissed: bool = False,
    db_client = Depends(get_db_client)
):
    """Get all alerts for a farmer"""
    try:
        db = db_client["KisaanMitra"]

        base_docs = list(db.alerts.find({"farmer_id": farmer_id}).sort("created_at", -1))
        state_docs = list(
            db.alerts_current_state.find({"$or": [{"farmer_id": farmer_id}, {"farmerId": farmer_id}]}).sort("createdAt", -1)
        )

        seen_ids = set()
        alerts = []
        for raw in base_docs + state_docs:
            norm = _normalize_alert_doc(raw)
            if norm["_id"] in seen_ids:
                continue
            seen_ids.add(norm["_id"])
            if not include_dismissed and norm["status"] == AlertStatus.CANCELLED.value:
                continue
            if unread_only and norm["is_read"]:
                continue
            alerts.append(norm)

        return {
            "success": True,
            "alerts": alerts,
            "count": len(alerts)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/mark-read/{alert_id}")
async def mark_alert_read(
    alert_id: str,
    db_client = Depends(get_db_client)
):
    """Mark alert as read"""
    try:
        db = db_client["KisaanMitra"]
        col, query, existing = _find_alert_collection_and_doc(db, alert_id)
        if not existing:
            raise HTTPException(status_code=404, detail="Alert not found")

        current_status = _normalize_alert_status(existing.get("status"), existing.get("is_read"))
        if current_status != AlertStatus.READ:
            ALERT_STATUS_TRANSITIONS.assert_valid(current_status, AlertStatus.READ, "alert")

        col.update_one(
            query,
            {
                "$set": {
                    "is_read": True,
                    "status": AlertStatus.READ.value,
                    "read_at": datetime.utcnow(),
                    "readAt": datetime.utcnow(),
                }
            }
        )
        
        return {
            "success": True,
            "status": AlertStatus.READ.value,
            "message": "Alert marked as read"
        }
    except InvalidTransitionError as e:
        raise HTTPException(status_code=409, detail=str(e))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/mark-all-read/{farmer_id}")
async def mark_all_read(
    farmer_id: str,
    db_client = Depends(get_db_client)
):
    """Mark all alerts as read for a farmer"""
    try:
        db = db_client["KisaanMitra"]

        res1 = db.alerts.update_many(
            {"farmer_id": farmer_id, "is_read": False, "status": {"$ne": AlertStatus.CANCELLED.value}},
            {"$set": {"is_read": True, "status": AlertStatus.READ.value, "read_at": datetime.utcnow()}},
        )
        res2 = db.alerts_current_state.update_many(
            {
                "$or": [{"farmer_id": farmer_id}, {"farmerId": farmer_id}],
                "status": {"$nin": [AlertStatus.READ.value, AlertStatus.CANCELLED.value]},
            },
            {"$set": {"is_read": True, "status": AlertStatus.READ.value, "readAt": datetime.utcnow()}},
        )
        total_mod = res1.modified_count + res2.modified_count
        return {
            "success": True,
            "message": f"Marked {total_mod} alerts as read"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/dismiss/{alert_id}")
async def dismiss_alert(
    alert_id: str,
    db_client = Depends(get_db_client)
):
    """Transition an alert to cancelled/dismissed status."""
    try:
        db = db_client["KisaanMitra"]
        col, query, existing = _find_alert_collection_and_doc(db, alert_id)
        if not existing:
            raise HTTPException(status_code=404, detail="Alert not found")

        current_status = _normalize_alert_status(existing.get("status"), existing.get("is_read"))
        ALERT_STATUS_TRANSITIONS.assert_valid(current_status, AlertStatus.CANCELLED, "alert")

        col.update_one(
            query,
            {
                "$set": {
                    "is_read": True,
                    "status": AlertStatus.CANCELLED.value,
                    "dismissed_at": datetime.utcnow(),
                }
            },
        )
        return {"success": True, "status": AlertStatus.CANCELLED.value, "message": "Alert dismissed"}
    except InvalidTransitionError as e:
        raise HTTPException(status_code=409, detail=str(e))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{alert_id}")
async def delete_alert(
    alert_id: str,
    db_client = Depends(get_db_client)
):
    """Delete/dismiss alert"""
    try:
        db = db_client["KisaanMitra"]
        col, query, existing = _find_alert_collection_and_doc(db, alert_id)
        if not existing:
            raise HTTPException(status_code=404, detail="Alert not found")
        result = col.delete_one(query)
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Alert not found")
        
        return {
            "success": True,
            "message": "Alert deleted successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/create")
async def create_alert(
    request: CreateAlertRequest,
    db_client = Depends(get_db_client)
):
    """Create new alert (for system/admin use)"""
    try:
        db = db_client["KisaanMitra"]
        
        from datetime import timedelta
        import uuid
        
        alert = {
            "alert_id": f"ALT{str(uuid.uuid4())[:8].upper()}",
            "farmer_id": request.farmer_id,
            "type": request.type,
            "priority": request.priority,
            "title": request.title,
            "message": request.message,
            "is_read": False,
            "created_at": datetime.utcnow(),
            "expires_at": datetime.utcnow() + timedelta(days=request.expires_days)
        }
        
        result = db.alerts.insert_one(alert)
        alert["_id"] = str(result.inserted_id)
        
        return {
            "success": True,
            "message": "Alert created successfully",
            "alert": alert
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
