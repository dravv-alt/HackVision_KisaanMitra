from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends

from Backend.api.dependencies import get_current_user
from Backend.database.connection import get_database

router = APIRouter()


LOCATION_ALIAS_MAP = {
    "nasik": ["नाशिक", "nasik", "nashik"],
    "nashik": ["नाशिक", "nasik", "nashik"],
    "pune": ["पुणे", "pune"],
    "nagpur": ["नागपुर", "nagpur"],
    "aurangabad": ["औरंगाबाद", "aurangabad"],
    "ahmednagar": ["अहमदनगर", "ahmednagar"],
    "solapur": ["सोलापुर", "solapur"],
    "kolhapur": ["कोल्हापुर", "kolhapur"],
    "satara": ["सातारा", "satara"],
    "maharashtra": ["महाराष्ट्र", "maharashtra"],
}


def _get_nested_value(document: Dict[str, Any], path: str, default: Any = None) -> Any:
    current_value: Any = document
    for key in path.split("."):
        if not isinstance(current_value, dict):
            return default
        current_value = current_value.get(key)
        if current_value is None:
            return default
    return current_value


def _as_datetime(value: Any) -> Optional[datetime]:
    if isinstance(value, datetime):
        return value
    return None


def _extract_document_datetime(document: Dict[str, Any], *fields: str) -> Optional[datetime]:
    for field in fields:
        value = _get_nested_value(document, field) if "." in field else document.get(field)
        extracted = _as_datetime(value)
        if extracted is not None:
            return extracted
    return None


def _format_currency(value: float) -> str:
    return f"₹{value:,.0f}"


def _normalize_text(value: Any) -> str:
    return str(value or "").strip().lower()


def _build_location_candidates(value: Any) -> List[str]:
    normalized = _normalize_text(value)
    if not normalized:
        return []

    aliases = LOCATION_ALIAS_MAP.get(normalized)
    if aliases:
        return list(dict.fromkeys(aliases))

    return [str(value)]


def _build_location_match_clauses(district: Any, state: Any) -> List[Dict[str, Any]]:
    district_candidates = _build_location_candidates(district)
    state_candidates = _build_location_candidates(state)

    clauses: List[Dict[str, Any]] = []
    if district_candidates:
        clauses.extend([
            {"district": {"$in": district_candidates}},
            {"location.district": {"$in": district_candidates}},
        ])

    if state_candidates:
        clauses.extend([
            {"state": {"$in": state_candidates}},
            {"location.state": {"$in": state_candidates}},
        ])

    return clauses


def _is_income_type(value: Any) -> bool:
    normalized = _normalize_text(value)
    return normalized in {"income", "आय", "credit", "cr"}


def _is_expense_type(value: Any) -> bool:
    normalized = _normalize_text(value)
    return normalized in {"expense", "खर्च", "debit", "dr"}


def _estimate_rain_chance(document: Dict[str, Any]) -> Optional[int]:
    rainfall = document.get("rainfall")
    humidity = document.get("humidity")

    if isinstance(rainfall, (int, float)):
        if rainfall >= 20:
            return 80
        if rainfall >= 10:
            return 55
        if rainfall > 0:
            return 25

    if isinstance(humidity, (int, float)):
        return max(0, min(95, int(humidity) - 10))

    return None


def _build_weather_payload(document: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    if not document:
        return {
            "temp": None,
            "condition": "No live weather data",
            "chance_of_rain": None,
            "location": None,
        }

    temperature = document.get("temperature")
    if isinstance(temperature, dict):
        current_temp = temperature.get("current") or temperature.get("temp") or temperature.get("value")
    else:
        current_temp = temperature

    return {
        "temp": current_temp,
        "condition": document.get("condition") or "Live weather feed",
        "chance_of_rain": _estimate_rain_chance(document),
        "location": document.get("location"),
        "updated_at": _extract_document_datetime(document, "updated_at", "updatedAt", "created_at", "createdAt"),
    }


def _build_crop_preview(document: Dict[str, Any]) -> Dict[str, Any]:
    crop_name = document.get("crop_name") or document.get("cropName") or document.get("crop_key") or document.get("cropKey") or "Crop"
    health_status = document.get("health_status") or document.get("healthStatus") or document.get("current_stage") or document.get("stage") or "Monitoring"
    planting_date = _extract_document_datetime(document, "planting_date", "plantingDate", "created_at", "createdAt")

    if planting_date:
        age_days = max(0, (datetime.utcnow() - planting_date).days)
        planted_label = f"Planted {age_days} days ago"
    else:
        planted_label = document.get("notes") or "Live crop record"

    lower_name = _normalize_text(crop_name)
    if any(keyword in lower_name for keyword in ["wheat", "गेहूँ", "गेहु"]):
        icon_bg = "#E8F5E9"
        icon_color = "#2E7D32"
    elif any(keyword in lower_name for keyword in ["mustard", "सरसों"]):
        icon_bg = "#FFF8E1"
        icon_color = "#F57F17"
    else:
        icon_bg = "#EFEBE9"
        icon_color = "#5D4037"

    lower_status = _normalize_text(health_status)
    if any(keyword in lower_status for keyword in ["healthy", "स्वस्थ", "good", "सही"]):
        status_color = "green"
    elif any(keyword in lower_status for keyword in ["water", "पानी", "ध्यान", "warning", "needs"]):
        status_color = "yellow"
    else:
        status_color = "gray"

    return {
        "id": str(document.get("_id", document.get("active_crop_id", ""))),
        "name": crop_name,
        "status": health_status,
        "planted": planted_label,
        "statusColor": status_color,
        "iconBg": icon_bg,
        "iconColor": icon_color,
    }


def _build_price_preview(document: Dict[str, Any]) -> Dict[str, Any]:
    crop_name = document.get("crop_name") or document.get("cropName") or document.get("crop") or "Crop"
    price_value = document.get("price_per_quintal") or document.get("price") or document.get("current_price") or 0

    change_percent = document.get("change_percent") or document.get("changePercent")
    trend = document.get("trend") or document.get("price_trend") or document.get("direction")

    lower_trend = _normalize_text(trend)
    if isinstance(change_percent, (int, float)) and change_percent > 0:
        trend_dir = "up"
    elif isinstance(change_percent, (int, float)) and change_percent < 0:
        trend_dir = "down"
    elif any(keyword in lower_trend for keyword in ["up", "rise", "बढ़"]):
        trend_dir = "up"
    elif any(keyword in lower_trend for keyword in ["down", "fall", "घट"]):
        trend_dir = "down"
    else:
        trend_dir = "neutral"

    if isinstance(change_percent, (int, float)):
        change_label = f"{change_percent:+.1f}%"
    elif change_percent is not None:
        change_label = str(change_percent)
    else:
        change_label = trend or "Stable"

    return {
        "id": str(document.get("_id", document.get("price_id", ""))),
        "crop": crop_name,
        "price": _format_currency(float(price_value)),
        "trend": change_label,
        "trendDir": trend_dir,
        "mandi": document.get("mandi_name") or document.get("mandiName"),
        "updatedAt": _extract_document_datetime(document, "updated_at", "updatedAt", "date", "created_at", "createdAt"),
    }


def _build_alert_preview(document: Dict[str, Any]) -> Dict[str, Any]:
    alert_type = document.get("type") or document.get("alert_type") or _get_nested_value(document, "alertMeta.alertType") or "Alert"
    priority = document.get("priority") or _get_nested_value(document, "alertMeta.priority") or "medium"
    title = document.get("title") or "Alert"
    message = document.get("message") or document.get("description") or ""

    lower_type = _normalize_text(alert_type)
    if any(keyword in lower_type for keyword in ["weather", "मौसम"]):
        icon_type = "weather"
        alert_level = "critical"
    elif any(keyword in lower_type for keyword in ["pest", "कीट", "disease", "बीमारी"]):
        icon_type = "bug"
        alert_level = "warning"
    elif any(keyword in lower_type for keyword in ["irrigation", "सिंचाई"]):
        icon_type = "water"
        alert_level = "warning"
    else:
        icon_type = "bell"
        alert_level = "warning" if _normalize_text(priority) == "medium" else "critical"

    return {
        "id": str(document.get("_id", document.get("alert_id", ""))),
        "title": title,
        "desc": message,
        "type": alert_level,
        "priority": priority,
        "iconType": icon_type,
        "createdAt": _extract_document_datetime(document, "created_at", "createdAt", "sentAt"),
    }


def _build_event_preview(document: Dict[str, Any]) -> Dict[str, Any]:
    event_type = document.get("event_type") or document.get("title") or document.get("type") or "Task"
    event_date = _extract_document_datetime(document, "date", "dueAt", "start", "created_at", "createdAt")
    event_time = document.get("time")

    if event_date and isinstance(event_time, str) and ":" in event_time:
        try:
            hours_str, minutes_str = event_time.split(":", 1)
            event_date = event_date.replace(hour=int(hours_str), minute=int(minutes_str), second=0, microsecond=0)
        except Exception:
            pass

    end_date = event_date + timedelta(hours=int(document.get("duration_hours") or 1)) if event_date else None

    lower_type = _normalize_text(event_type)
    if any(keyword in lower_type for keyword in ["market", "बाजार"]):
        event_group = "market"
    elif any(keyword in lower_type for keyword in ["water", "irrig", "सिंचाई"]):
        event_group = "water"
    else:
        event_group = "check"

    return {
        "id": str(document.get("_id", document.get("event_id", ""))),
        "title": document.get("title") or event_type,
        "start": event_date.isoformat() if event_date else None,
        "end": end_date.isoformat() if end_date else None,
        "type": event_group,
    }


async def _fetch_documents(
    db,
    collection_names: List[str],
    query: Optional[Dict[str, Any]] = None,
    fallback_query: Optional[Dict[str, Any]] = None,
    sort_field: Optional[str] = None,
    limit: int = 5,
) -> List[Dict[str, Any]]:
    queries = [query or {}]
    if fallback_query is not None:
        queries.append(fallback_query)

    for current_query in queries:
        for collection_name in collection_names:
            try:
                cursor = db[collection_name].find(current_query)
                if sort_field:
                    cursor = cursor.sort(sort_field, -1)
                if limit:
                    cursor = cursor.limit(limit)

                documents = await cursor.to_list(length=limit if limit else None)
                if documents:
                    return documents
            except Exception:
                continue

    return []


@router.get("/dashboard/stats")
async def get_dashboard_stats(
    db=Depends(get_database),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    """
    Get live dashboard statistics from MongoDB collections.
    """
    farmer_id = current_user.get("id") or current_user.get("farmerId") or "F001"

    farmer_profile_docs = await _fetch_documents(
        db,
        ["farmers"],
        query={
            "$or": [
                {"farmer_id": farmer_id},
                {"user_id": current_user.get("id")},
            ]
        },
        fallback_query={"farmer_id": farmer_id},
        sort_field="updated_at",
        limit=1,
    )
    farmer_profile = farmer_profile_docs[0] if farmer_profile_docs else {}
    profile_location = farmer_profile.get("location", {}) if isinstance(farmer_profile, dict) else {}

    preferred_state = current_user.get("state") or profile_location.get("state")
    preferred_district = current_user.get("district") or profile_location.get("district")
    location_clauses = _build_location_match_clauses(preferred_district, preferred_state)

    active_crops_docs = await _fetch_documents(
        db,
        ["active_crops", "farmer_crops"],
        query={"farmer_id": farmer_id},
        fallback_query={},
        sort_field="updated_at",
        limit=3,
    )

    alert_docs = await _fetch_documents(
        db,
        ["alerts", "alerts_current_state"],
        query={
            "$and": [
                {"$or": [{"is_read": False}, {"status": "unread"}]},
                {
                    "$or": [
                        {"farmer_id": farmer_id},
                        {"farmerId": farmer_id},
                        *location_clauses,
                    ]
                },
            ]
        },
        fallback_query={
            "$or": [
                {"farmer_id": farmer_id},
                {"farmerId": farmer_id},
                *location_clauses,
            ]
        },
        sort_field="created_at",
        limit=10,
    )

    weather_docs = await _fetch_documents(
        db,
        ["weather_data"],
        query={"$or": location_clauses} if location_clauses else {},
        fallback_query={},
        sort_field="updated_at",
        limit=1,
    )

    market_docs = await _fetch_documents(
        db,
        ["market_prices"],
        sort_field="updated_at",
        limit=3,
    )

    active_crop_count = len(
        await _fetch_documents(
            db,
            ["active_crops", "farmer_crops"],
            query={"farmer_id": farmer_id},
            fallback_query={},
            sort_field="updated_at",
            limit=100,
        )
    )

    unread_alert_count = sum(
        1
        for alert in alert_docs
        if str(alert.get("status", "")).lower() not in {"read", "cancelled"}
        and not bool(alert.get("is_read", False))
    )

    return {
        "farmer_id": farmer_id,
        "active_crops": active_crop_count,
        "unread_alerts": unread_alert_count,
        "weather": _build_weather_payload(weather_docs[0] if weather_docs else None),
        "active_crops_preview": [_build_crop_preview(document) for document in active_crops_docs],
        "market_prices": [_build_price_preview(document) for document in market_docs],
        "alerts_preview": [_build_alert_preview(document) for document in alert_docs],
        "updated_at": datetime.utcnow().isoformat(),
    }


@router.get("/dashboard/timeline", response_model=List[Dict[str, Any]])
async def get_dashboard_timeline(
    db=Depends(get_database),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    """
    Get today's tasks for the dashboard timeline/calendar.
    """
    farmer_id = current_user.get("id") or current_user.get("farmerId") or "F001"
    location_clauses = _build_location_match_clauses(current_user.get("district"), current_user.get("state"))

    documents = await _fetch_documents(
        db,
        ["calendar_events", "tasks_calendar"],
        query={
            "$or": [
                {"farmer_id": farmer_id},
                *location_clauses,
            ]
        },
        fallback_query={},
        sort_field="date",
        limit=5,
    )

    return [_build_event_preview(document) for document in documents]


@router.get("/dashboard/finance")
async def get_dashboard_finance(
    db=Depends(get_database),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    """
    Get live financial summary from finance transaction collections.
    """
    farmer_id = current_user.get("id") or current_user.get("farmerId") or "F001"

    transactions = await _fetch_documents(
        db,
        ["finance_transactions", "financial_transactions"],
        query={
            "$or": [
                {"transactionMeta.farmerId": farmer_id},
                {"farmer_id": farmer_id},
                {"farmerId": farmer_id},
            ]
        },
        fallback_query={},
        sort_field="ts",
        limit=100,
    )

    total_income = 0.0
    total_expenses = 0.0
    current_income = 0.0
    current_expenses = 0.0
    previous_income = 0.0
    previous_expenses = 0.0

    now = datetime.utcnow()
    current_window_start = now - timedelta(days=30)
    previous_window_start = now - timedelta(days=60)

    for document in transactions:
        amount_value = document.get("amount")
        if amount_value is None and isinstance(document.get("transactionMeta"), dict):
            amount_value = document.get("transactionMeta", {}).get("amount")

        try:
            amount = abs(float(amount_value or 0))
        except (TypeError, ValueError):
            amount = 0.0

        transaction_type = document.get("type") or _get_nested_value(document, "transactionMeta.type")
        if not _is_income_type(transaction_type) and not _is_expense_type(transaction_type):
            transaction_type = "income" if float(document.get("amount", 0) or 0) > 0 else "expense"

        timestamp = _extract_document_datetime(document, "ts", "date", "created_at", "createdAt")

        if _is_income_type(transaction_type):
            total_income += amount
            if timestamp and timestamp >= current_window_start:
                current_income += amount
            elif timestamp and timestamp >= previous_window_start:
                previous_income += amount
        else:
            total_expenses += amount
            if timestamp and timestamp >= current_window_start:
                current_expenses += amount
            elif timestamp and timestamp >= previous_window_start:
                previous_expenses += amount

    def _trend_text(current_value: float, previous_value: float, label: str) -> str:
        if previous_value > 0:
            change = ((current_value - previous_value) / previous_value) * 100
            return f"{change:+.0f}% vs prev 30d"
        if current_value > 0:
            return f"Live {label} data"
        return f"No live {label} data"

    return {
        "revenue": round(total_income, 2),
        "expenses": round(total_expenses, 2),
        "revenue_change": _trend_text(current_income, previous_income, "income"),
        "expenses_change": _trend_text(current_expenses, previous_expenses, "expense"),
        "transaction_count": len(transactions),
        "recent_transactions": [
            {
                "id": str(document.get("_id", document.get("transactionId", ""))),
                "amount": document.get("amount"),
                "type": document.get("type") or _get_nested_value(document, "transactionMeta.type"),
                "category": document.get("category") or _get_nested_value(document, "transactionMeta.category"),
                "notes": document.get("description") or document.get("notes") or "",
                "ts": (_extract_document_datetime(document, "ts", "date", "created_at", "createdAt") or now).isoformat(),
            }
            for document in transactions[:10]
        ],
    }


@router.get("/alerts")
async def get_alerts(
    db=Depends(get_database),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    """
    Get priority alerts as live JSON records.
    """
    farmer_id = current_user.get("id") or current_user.get("farmerId") or "F001"
    location_clauses = _build_location_match_clauses(current_user.get("district"), current_user.get("state"))

    alerts = await _fetch_documents(
        db,
        ["alerts"],
        query={
            "$or": [
                {"farmer_id": farmer_id},
                *location_clauses,
            ]
        },
        fallback_query={},
        sort_field="created_at",
        limit=10,
    )

    return {
        "count": len(alerts),
        "alerts": [_build_alert_preview(document) for document in alerts],
    }
