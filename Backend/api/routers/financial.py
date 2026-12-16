from fastapi import APIRouter, Depends, HTTPException
from typing import Optional, List, Dict, Any, Tuple
from pydantic import BaseModel
from datetime import datetime, timedelta

# Import dependencies (using optional auth for flexibility in demo)
from Backend.Financial_tracking.service import FinanceTrackingService
from Backend.Financial_tracking.models import FinanceModuleOutput, FinanceTransaction
from Backend.Financial_tracking.constants import SeasonType, TransactionType
from Backend.api.dependencies import get_sync_db

router = APIRouter()

# --- Models ---

class TransactionCreate(BaseModel):
    season: str = SeasonType.KHARIF.value
    category: str
    amount: float
    notes: Optional[str] = None
    relatedCropId: Optional[str] = None
    type: str = "expense" # "expense" or "income"

class CropPerformance(BaseModel):
    id: str
    name: str
    area: str
    income: float
    expense: float
    profit: float
    status: str
    trend: str

class FinanceDashboardResponse(BaseModel):
    totals: Any # FinanceTotals
    crop_performance: List[CropPerformance]
    recent_transactions: List[dict]
    insights: Any # FinanceModuleOutput (or subset)
    analytics: Dict[str, Any]
    selected_month: str
    available_months: List[str]
    data_source: str

# --- Service Helper ---
def get_service(db_client=None):
    return FinanceTrackingService(db_client)


def _month_start_end(month: Optional[str]) -> Tuple[datetime, datetime, str]:
    if month:
        target = datetime.strptime(month, "%Y-%m")
    else:
        now = datetime.utcnow()
        target = datetime(now.year, now.month, 1)

    start = datetime(target.year, target.month, 1)
    if target.month == 12:
        end = datetime(target.year + 1, 1, 1)
    else:
        end = datetime(target.year, target.month + 1, 1)

    return start, end, start.strftime("%Y-%m")


def _month_key(ts: datetime) -> str:
    return ts.strftime("%Y-%m")


def _coerce_transaction_type(type_value: Any, amount_value: float) -> TransactionType:
    normalized = str(type_value or "").strip().upper()
    if normalized in {TransactionType.INCOME.value, "INCOME", "आय", "CREDIT", "CR"}:
        return TransactionType.INCOME
    if normalized in {TransactionType.EXPENSE.value, "EXPENSE", "खर्च", "DEBIT", "DR"}:
        return TransactionType.EXPENSE
    return TransactionType.INCOME if amount_value >= 0 else TransactionType.EXPENSE


def _normalize_seed_tx(doc: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    ts = doc.get("date") or doc.get("ts") or doc.get("created_at")
    if not isinstance(ts, datetime):
        return None

    raw_amount = doc.get("amount", 0)
    try:
        amount = float(raw_amount)
    except (TypeError, ValueError):
        amount = 0.0

    tx_type = _coerce_transaction_type(doc.get("type"), amount)
    normalized_amount = abs(amount)

    return {
        "id": str(doc.get("_id", doc.get("transaction_id", ""))),
        "title": doc.get("description") or doc.get("notes") or doc.get("category") or "Transaction",
        "category": doc.get("category") or "other",
        "type": tx_type,
        "amount": normalized_amount,
        "ts": ts,
    }


def _normalize_repo_tx(tx) -> Dict[str, Any]:
    return {
        "id": str(tx.transactionId),
        "title": tx.notes or tx.category,
        "category": tx.category,
        "type": tx.type,
        "amount": float(tx.amount),
        "ts": tx.ts,
    }


def _build_month_options(base_month: datetime, count: int = 12) -> List[str]:
    items: List[str] = []
    for index in range(count):
        candidate = base_month - timedelta(days=30 * index)
        month_value = datetime(candidate.year, candidate.month, 1).strftime("%Y-%m")
        if month_value not in items:
            items.append(month_value)
    return items


def _label_for_source(source: str) -> str:
    if source == "farmer-month":
        return "farmer-live"
    if source == "farmer-history":
        return "farmer-history-seed"
    if source == "seed-collection":
        return "dataset-seed"
    return "none"


def _format_category_label(value: str) -> str:
    normalized = (value or "").strip()
    if not normalized:
        return "Other"
    return normalized.replace("_", " ").title()


def _icon_key_for_category(value: str) -> str:
    normalized = (value or "").lower()
    if any(token in normalized for token in ["seed", "बीज"]):
        return "leaf"
    if any(token in normalized for token in ["fert", "उर्वर", "pesticide", "कीटन"]):
        return "droplets"
    if any(token in normalized for token in ["labor", "labour", "मजद", "worker"]):
        return "users"
    if any(token in normalized for token in ["machine", "machinery", "tractor", "equip", "उपकरण"]):
        return "tractor"
    if any(token in normalized for token in ["transport", "परिवहन"]):
        return "truck"
    return "receipt"


def _color_key_for_category(value: str) -> str:
    normalized = (value or "").lower()
    if any(token in normalized for token in ["seed", "बीज"]):
        return "green"
    if any(token in normalized for token in ["fert", "उर्वर", "pesticide", "कीटन"]):
        return "blue"
    if any(token in normalized for token in ["labor", "labour", "मजद"]):
        return "orange"
    if any(token in normalized for token in ["machine", "machinery", "tractor", "equip", "उपकरण"]):
        return "red"
    return "blue"

# --- Endpoints ---

@router.get("/finance/{farmer_id}/dashboard", response_model=FinanceDashboardResponse)
async def get_finance_dashboard(
    farmer_id: str,
    season: str = SeasonType.KHARIF.value,
    month: Optional[str] = None,
    language: str = "en",
    db = Depends(get_sync_db)
):
    """
    Get complete financial dashboard data in one go.
    Aggregates report, crop performance, and transactions.
    """
    try:
        service = get_service(db)
        month_start, month_end, selected_month = _month_start_end(month)

        # Query all farmer transactions so the user can browse historical months.
        all_farmer_transactions = service.transaction_repo.list_transactions(farmer_id, None)
        normalized_farmer_transactions = [_normalize_repo_tx(tx) for tx in all_farmer_transactions]

        in_selected_month = [
            tx for tx in normalized_farmer_transactions
            if month_start <= tx["ts"] < month_end
        ]

        source = "farmer-month"
        active_transactions = in_selected_month

        if not active_transactions and normalized_farmer_transactions:
            source = "farmer-history"
            grouped: Dict[str, List[Dict[str, Any]]] = {}
            for tx in normalized_farmer_transactions:
                grouped.setdefault(_month_key(tx["ts"]), []).append(tx)

            if grouped:
                nearest_month = sorted(grouped.keys(), key=lambda key: abs((datetime.strptime(key, "%Y-%m") - month_start).days))[0]
                active_transactions = grouped[nearest_month]

        if not active_transactions and db is not None:
            source = "seed-collection"
            seed_query = {
                "farmer_id": farmer_id,
                "date": {"$gte": month_start, "$lt": month_end},
            }
            seed_docs = list(db["financial_transactions"].find(seed_query).limit(200))
            active_transactions = [tx for tx in (_normalize_seed_tx(doc) for doc in seed_docs) if tx]

            if not active_transactions:
                # Use month-level seeded records from the dataset to avoid blank/zero dashboards.
                benchmark_query = {"date": {"$gte": month_start, "$lt": month_end}}
                benchmark_docs = list(db["financial_transactions"].find(benchmark_query).limit(200))
                active_transactions = [tx for tx in (_normalize_seed_tx(doc) for doc in benchmark_docs) if tx]

        # 1. Get Main Report (Insights text etc.)
        report = service.run_finance_report(
            farmerId=farmer_id,
            season=season,
            language=language,
            force_refresh=True
        )

        # 2. Use month-aware transactions as the data source for totals and rows
        transactions = active_transactions
        
        # 3. Calculate Crop Performance
        # Group transactions by crop (using relatedCropId or inferring from notes/mock)
        # For this Hackathon demo, we might need to map raw transactions to the 'CropData' structure 
        # expected by frontend if relatedCropId is not strictly set.
        
        # Mocking Crop Metadata linkage for demo purposes since Repo might be simple
        crops_map = {
            "wheat": {"name": "Wheat", "area": "15 Acres", "income": 0, "expense": 0},
            "mustard": {"name": "Mustard", "area": "5 Acres", "income": 0, "expense": 0},
            "chana": {"name": "Chickpea (Chana)", "area": "8 Acres", "income": 0, "expense": 0},
            "other": {"name": "General Farm", "area": "-", "income": 0, "expense": 0}
        }

        # Aggregate Real Transaction Data
        recent_txs = []
        total_income = 0.0
        total_expense = 0.0
        expense_by_category: Dict[str, float] = {}

        for tx in transactions:
            tx_type = tx["type"]

            # Add to recent list (formatted)
            recent_txs.append({
                "id": tx["id"],
                "title": tx["title"],
                "date": tx["ts"].strftime("%b %d, %I:%M %p"),
                "amount": f"{'-' if tx_type == TransactionType.EXPENSE else '+'} ₹{tx['amount']:,.0f}",
                "type": "expense" if tx_type == TransactionType.EXPENSE else "income",
                "category": tx["category"],
                "iconColor": _get_category_color(tx["category"]),
                "_sortTs": tx["ts"],
            })

            if tx_type == TransactionType.INCOME:
                total_income += tx["amount"]
            else:
                total_expense += tx["amount"]
                category_key = tx["category"] or "Other"
                expense_by_category[category_key] = expense_by_category.get(category_key, 0.0) + tx["amount"]

            # Crop Aggregation
            # Simple heuristic matching for demo: checks if 'wheat', 'mustard', etc is in notes/category
            cat_lower = (str(tx["category"]) + " " + str(tx["title"])).lower()
            target_crop = "other"
            if "wheat" in cat_lower: target_crop = "wheat"
            elif "mustard" in cat_lower: target_crop = "mustard"
            elif "chana" in cat_lower or "chickpea" in cat_lower: target_crop = "chana"
            
            if tx_type == TransactionType.INCOME:
                crops_map[target_crop]["income"] += tx["amount"]
            else:
                crops_map[target_crop]["expense"] += tx["amount"]

        # Build Crop List
        crop_list = []
        for key, data in crops_map.items():
            if data["income"] == 0 and data["expense"] == 0 and key != "wheat": continue # Skip empty non-defaults
            
            profit = data["income"] - data["expense"]
            status = "Profitable" if profit > 0 else "Loss" if profit < 0 else "Neutral"
            trend = "up" if profit > 10000 else "down"

            crop_list.append(CropPerformance(
                id=key,
                name=data["name"],
                area=data["area"],
                income=data["income"],
                expense=data["expense"],
                profit=profit,
                status=status,
                trend=trend
            ))
            
        # Ensure at least some seeded crop data if still empty
        if not crop_list:
             crop_list = [
                CropPerformance(id="1", name='Wheat', area='15 Acres', income=450000, expense=180000, profit=270000, status='Profitable', trend='up'),
                CropPerformance(id="2", name='Mustard', area='5 Acres', income=120000, expense=95000, profit=25000, status='Low Margin', trend='down')
            ]

        # Override totals with selected-month (or selected fallback-source month) computations.
        report.totals.totalIncome = round(total_income, 2)
        report.totals.totalExpense = round(total_expense, 2)
        report.totals.profitOrLoss = round(total_income - total_expense, 2)
        report.totals.profitMarginPct = round(((total_income - total_expense) / total_income) * 100, 2) if total_income > 0 else 0.0

        available_months = sorted({
            _month_key(tx["ts"]) for tx in normalized_farmer_transactions
        }, reverse=True)

        if not available_months:
            base_month = datetime.utcnow()
            available_months = _build_month_options(base_month, count=12)

        if selected_month not in available_months:
            available_months.insert(0, selected_month)

        sorted_recent = sorted(recent_txs, key=lambda x: x['_sortTs'], reverse=True)[:10]
        for tx in sorted_recent:
            tx.pop('_sortTs', None)

        # Build analytics payload for frontend charts/cards.
        total_flow = total_income + total_expense
        inflow_percent = round((total_income / total_flow) * 100, 2) if total_flow > 0 else 0.0
        outflow_percent = round((total_expense / total_flow) * 100, 2) if total_flow > 0 else 0.0

        ordered_expense_categories = sorted(
            expense_by_category.items(),
            key=lambda item: item[1],
            reverse=True,
        )

        expense_categories = [
            {
                "title": _format_category_label(category),
                "amount": round(amount, 2),
                "color": _color_key_for_category(category),
                "icon": _icon_key_for_category(category),
                "share_pct": round((amount / total_expense) * 100, 2) if total_expense > 0 else 0.0,
            }
            for category, amount in ordered_expense_categories[:6]
        ]

        if not expense_categories and total_expense > 0:
            expense_categories = [
                {
                    "title": "Farm Expenses",
                    "amount": round(total_expense, 2),
                    "color": "blue",
                    "icon": "receipt",
                    "share_pct": 100.0,
                }
            ]

        top_expense = expense_categories[0] if expense_categories else None
        highlights: List[Dict[str, Any]] = [
            {
                "title": "Net Result",
                "value": round(total_income - total_expense, 2),
                "note": f"For {selected_month}",
                "kind": "profit" if (total_income - total_expense) >= 0 else "loss",
            },
            {
                "title": "Top Expense Head",
                "value": top_expense["amount"] if top_expense else 0.0,
                "note": top_expense["title"] if top_expense else "No expense records",
                "kind": "expense",
            },
            {
                "title": "Data Source",
                "value": len(transactions),
                "note": _label_for_source(source),
                "kind": "meta",
            },
        ]

        analytics = {
            "cash_flow": {
                "income": round(total_income, 2),
                "expense": round(total_expense, 2),
                "inflow_pct": inflow_percent,
                "outflow_pct": outflow_percent,
            },
            "expense_categories": expense_categories,
            "highlights": highlights,
        }

        return FinanceDashboardResponse(
            totals=report.totals,
            crop_performance=crop_list,
            recent_transactions=sorted_recent,
            insights=report,
            analytics=analytics,
            selected_month=selected_month,
            available_months=available_months,
            data_source=_label_for_source(source),
        )

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/finance/{farmer_id}/transaction")
async def add_transaction(
    farmer_id: str,
    data: TransactionCreate,
    db = Depends(get_sync_db)
):
    """
    Record a new transaction (expense or income)
    """
    try:
        service = get_service(db)
        if data.type.lower() == "income":
            return service.add_income(
                farmerId=farmer_id,
                season=data.season,
                category=data.category,
                amount=data.amount,
                notes=data.notes,
                relatedCropId=data.relatedCropId
            )
        else:
            return service.add_expense(
                farmerId=farmer_id,
                season=data.season,
                category=data.category,
                amount=data.amount,
                notes=data.notes,
                relatedCropId=data.relatedCropId
            )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def _get_category_color(category: str):
    cat = category.lower()
    if "seeds" in cat: return "green"
    if "labor" in cat: return "orange"
    if "fert" in cat: return "blue"
    if "machin" in cat or "tractor" in cat: return "red"
    return "blue" # default
