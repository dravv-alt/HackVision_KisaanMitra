"""Automated tests for formalized state machines, lifecycle APIs, and voice confirmation flow."""

from datetime import datetime, timedelta
from enum import Enum
import sys
import types
import uuid

from fastapi import HTTPException
import pytest

from Backend.state_machine import InvalidTransitionError, TransitionTable
from Backend.Collaborative_Farming.constants import (
    EquipmentType,
    ListingStatus,
    PaymentMethod,
    PoolRequestType,
    PoolStage,
    PoolStatus,
    RentalStatus,
)
from Backend.Collaborative_Farming.engines.land_pool_engine import LandPoolEngine
from Backend.Collaborative_Farming.engines.rental_engine import RentalEngine
from Backend.Collaborative_Farming.models import EquipmentListing
from Backend.Collaborative_Farming.repositories import (
    create_equipment_repo,
    create_land_pool_repo,
    create_rental_repo,
)
from Backend.Inventory.constants import QualityGrade, StockStage, StorageType, inventoryAction
from Backend.Inventory.engines.stock_engine import StockEngine
from Backend.Inventory.models import inventoryItem, inventoryLogEntry
from Backend.Inventory.service import inventoryService
from Backend.api.dependencies import get_db_client
from Backend.api.routers import alerts as alerts_router
from Backend.api.routers import crops as crops_router
from Backend.api.routers import inventory as inventory_router
from Backend.api.routers import collaborative as collaborative_router
from Backend.Voice_agent.core.intent import Intent, IntentResult


class DummyState(str, Enum):
    """Minimal enum used to verify TransitionTable behavior."""

    NEW = "new"
    ACTIVE = "active"
    DONE = "done"


def test_transition_table_enforces_valid_and_terminal_rules():
    """TransitionTable permits declared edges and rejects illegal or terminal transitions."""
    table = TransitionTable(
        allowed={
            DummyState.NEW: {DummyState.ACTIVE},
            DummyState.ACTIVE: {DummyState.DONE},
        },
        terminal={DummyState.DONE},
    )

    assert table.can_transition(DummyState.NEW, DummyState.ACTIVE) is True
    assert table.can_transition(DummyState.NEW, DummyState.DONE) is False
    assert table.assert_valid(DummyState.NEW, DummyState.ACTIVE, "dummy") == DummyState.ACTIVE

    with pytest.raises(InvalidTransitionError):
        table.assert_valid(DummyState.NEW, DummyState.DONE, "dummy")

    with pytest.raises(InvalidTransitionError):
        table.assert_valid(DummyState.DONE, DummyState.NEW, "dummy")


def test_rental_engine_lifecycle_and_illegal_transitions():
    """RentalEngine advances REQUESTED -> APPROVED -> ONGOING -> COMPLETED and blocks illegal jumps."""
    equipment_repo = create_equipment_repo(None)
    rental_repo = create_rental_repo(None)
    engine = RentalEngine(rental_repo=rental_repo, equipment_repo=equipment_repo)

    now = datetime.now()
    listing = EquipmentListing(
        listingId="EQ-TEST-1",
        ownerFarmerId="F_OWNER",
        equipmentType=EquipmentType.TRACTOR,
        modelName="Test Tractor",
        pricePerDay=1000.0,
        availableFrom=now - timedelta(days=1),
        availableTo=now + timedelta(days=30),
        status=ListingStatus.AVAILABLE,
        district="Ludhiana",
        pincode="141001",
    )
    equipment_repo.create_listing(listing)

    req = engine.request_booking(
        renter_id="F_RENTER",
        listing_id="EQ-TEST-1",
        start_date=now,
        end_date=now + timedelta(days=2),
        payment_method=PaymentMethod.CASH_ON_DELIVERY,
    )
    assert req.status == RentalStatus.REQUESTED

    with pytest.raises(InvalidTransitionError):
        engine.start_rental(req.rentalId)

    with pytest.raises(InvalidTransitionError):
        engine.complete_rental(req.rentalId)

    approved = engine.approve_request("F_OWNER", req.rentalId)
    assert approved.status == RentalStatus.APPROVED
    assert equipment_repo.get_listing("EQ-TEST-1").status == ListingStatus.BOOKED

    with pytest.raises(InvalidTransitionError):
        engine.reject_request("F_OWNER", req.rentalId)

    ongoing = engine.start_rental(req.rentalId)
    assert ongoing.status == RentalStatus.ONGOING

    completed = engine.complete_rental(req.rentalId)
    assert completed.status == RentalStatus.COMPLETED
    assert equipment_repo.get_listing("EQ-TEST-1").status == ListingStatus.AVAILABLE

    with pytest.raises(InvalidTransitionError):
        engine.cancel_rental("F_OWNER", req.rentalId)


def test_rental_cancel_releases_booked_equipment():
    """Cancelling an APPROVED rental releases the equipment back to AVAILABLE."""
    equipment_repo = create_equipment_repo(None)
    rental_repo = create_rental_repo(None)
    engine = RentalEngine(rental_repo=rental_repo, equipment_repo=equipment_repo)

    now = datetime.now()
    equipment_repo.create_listing(
        EquipmentListing(
            listingId="EQ-TEST-2",
            ownerFarmerId="F_OWNER",
            equipmentType=EquipmentType.SPRAYER,
            modelName="Test Sprayer",
            pricePerDay=500.0,
            availableFrom=now - timedelta(days=1),
            availableTo=now + timedelta(days=10),
            status=ListingStatus.AVAILABLE,
            district="Ludhiana",
            pincode="141001",
        )
    )
    req = engine.request_booking("F_RENTER", "EQ-TEST-2", now, now + timedelta(days=1))
    engine.approve_request("F_OWNER", req.rentalId)
    assert equipment_repo.get_listing("EQ-TEST-2").status == ListingStatus.BOOKED

    cancelled = engine.cancel_rental("F_RENTER", req.rentalId)
    assert cancelled.status == RentalStatus.CANCELLED
    assert equipment_repo.get_listing("EQ-TEST-2").status == ListingStatus.AVAILABLE


def test_land_pool_engine_stage_and_status_transitions():
    """LandPoolEngine enforces ordered stage progression and blocks closed/skip transitions."""
    pool_repo = create_land_pool_repo(None)
    engine = LandPoolEngine(pool_repo=pool_repo)

    req = engine.create_pool_request(
        farmer_id="F001",
        request_type=PoolRequestType.POOL_LAND,
        land_size=10.0,
        district="Ludhiana",
        pincode="141001",
        crop_preference="Wheat",
    )
    assert req.currentStage == PoolStage.FORMATION
    assert req.progressPct == 20
    assert req.status == PoolStatus.OPEN

    with pytest.raises(InvalidTransitionError):
        engine.advance_stage(req.requestId, PoolStage.NEGOTIATION)

    for next_stage, expected_pct in [
        (PoolStage.AGGREGATION, 40),
        (PoolStage.NEGOTIATION, 60),
        (PoolStage.LOGISTICS, 80),
        (PoolStage.PAYMENT, 100),
    ]:
        updated = engine.advance_stage(req.requestId, next_stage)
        assert updated.currentStage == next_stage
        assert updated.progressPct == expected_pct

    closed = engine.close_pool(req.requestId, actor_id="F001")
    assert closed.status == PoolStatus.CLOSED

    with pytest.raises(InvalidTransitionError):
        engine.join_pool(req.requestId, "F002")

    with pytest.raises(InvalidTransitionError):
        engine.advance_stage(req.requestId, PoolStage.FORMATION)


def test_stock_engine_and_inventory_service():
    """StockEngine transitions stages safely and rejects selling from SOLD_COMPLETE."""
    engine = StockEngine()
    now = datetime.utcnow()
    base_item = inventoryItem(
        itemId="INV-1",
        farmerId="F001",
        cropKey="wheat",
        cropName="Wheat",
        quantityKg=100.0,
        qualityGrade=QualityGrade.A,
        storageType=StorageType.HOME,
        storedAt=now,
        shelfLifeDays=30,
        expectedSellBy=now + timedelta(days=30),
        stage=StockStage.STORED,
    )

    partial_sell = inventoryLogEntry(
        logId="L1",
        farmerId="F001",
        itemId="INV-1",
        action=inventoryAction.SELL,
        quantityKg=40.0,
        ts=now + timedelta(seconds=1),
    )
    full_sell = inventoryLogEntry(
        logId="L2",
        farmerId="F001",
        itemId="INV-1",
        action=inventoryAction.SELL,
        quantityKg=60.0,
        ts=now + timedelta(seconds=2),
    )
    active = engine.build_current_stock_view([base_item.model_copy()], [partial_sell, full_sell])
    assert active == []

    illegal_sell_item = base_item.model_copy(update={"stage": StockStage.SOLD_COMPLETE, "quantityKg": 0.0})
    with pytest.raises(InvalidTransitionError):
        engine.build_current_stock_view([illegal_sell_item], [partial_sell])

    assert inventory_router._compute_stock_status(0) == "out_of_stock"
    assert inventory_router._compute_stock_status(5) == "low_stock"
    assert inventory_router._compute_stock_status(12) == "in_stock"

    svc = inventoryService(db_client=None)
    assert svc.add_stock("F001", "Wheat", -5)["success"] is False
    added = svc.add_stock("F001", "Wheat", 25.0)
    assert added["success"] is True
    assert added["new_quantity"] == 25.0


class _FakeResult:
    """Minimal pymongo update/insert result stub."""

    def __init__(self, modified_count: int = 0, deleted_count: int = 0, inserted_id=None, matched_count: int = None):
        self.modified_count = modified_count
        self.matched_count = modified_count if matched_count is None else matched_count
        self.deleted_count = deleted_count
        self.inserted_id = inserted_id


class _FakeCursor:
    """Sortable list-backed cursor stub matching pymongo find().sort()."""

    def __init__(self, docs):
        self._docs = list(docs)

    def sort(self, field, direction=1):
        reverse = direction == -1
        self._docs.sort(key=lambda d: str(d.get(field, "")), reverse=reverse)
        return self

    def __iter__(self):
        return iter(self._docs)


class FakeCollection:
    """In-memory subset of pymongo Collection supporting simple queries and $set/$push."""

    def __init__(self, docs=None):
        self.docs = [dict(d) for d in (docs or [])]

    @staticmethod
    def _matches(doc, query):
        if not query:
            return True
        for key, val in query.items():
            if key == "$or":
                if not any(FakeCollection._matches(doc, sub) for sub in val):
                    return False
                continue
            doc_val = doc.get(key)
            if isinstance(val, dict):
                if "$in" in val and doc_val not in val["$in"]:
                    return False
                if "$ne" in val and doc_val == val["$ne"]:
                    return False
            elif doc_val != val:
                return False
        return True

    def find_one(self, query=None):
        for doc in self.docs:
            if self._matches(doc, query or {}):
                return dict(doc)
        return None

    def find(self, query=None):
        return _FakeCursor([dict(d) for d in self.docs if self._matches(d, query or {})])

    def insert_one(self, doc):
        copy_doc = dict(doc)
        copy_doc.setdefault("_id", str(uuid.uuid4()))
        self.docs.append(copy_doc)
        return _FakeResult(inserted_id=copy_doc["_id"])

    def update_one(self, query, update):
        for doc in self.docs:
            if self._matches(doc, query):
                for k, v in update.get("$set", {}).items():
                    doc[k] = v
                for k, v in update.get("$push", {}).items():
                    doc.setdefault(k, []).append(v)
                return _FakeResult(modified_count=1)
        return _FakeResult(modified_count=0)

    def update_many(self, query, update):
        modified = 0
        for doc in self.docs:
            if self._matches(doc, query):
                for k, v in update.get("$set", {}).items():
                    doc[k] = v
                modified += 1
        return _FakeResult(modified_count=modified)


class FakeDatabase:
    """In-memory pymongo Database stub."""

    def __init__(self):
        self._collections = {
            "active_crops": FakeCollection(),
            "alerts": FakeCollection(),
            "inventory_items": FakeCollection(),
            "inventory_logs": FakeCollection(),
            "equipment_listings": FakeCollection(),
            "rental_requests": FakeCollection(),
            "land_pool_requests": FakeCollection(),
        }

    def __getattr__(self, name):
        if name.startswith("_"):
            raise AttributeError(name)
        return self._collections.setdefault(name, FakeCollection())

    def __getitem__(self, name):
        return self.__getattr__(name)


class FakeMongoClient:
    """In-memory pymongo MongoClient stub returning KisaanMitra FakeDatabase."""

    def __init__(self):
        self.db = FakeDatabase()

    def __getitem__(self, name):
        return self.db

    def __getattr__(self, name):
        return self.db


def _run_coro_sync(coro):
    """Drive an in-process async router coroutine without requiring socket-based event loops."""
    try:
        while True:
            coro.send(None)
    except StopIteration as exc:
        return exc.value


def test_crops_and_alerts_router_state_transitions():
    """FastAPI routers reject illegal crop stage regressions and terminal alert reads with HTTP 409."""
    fake_client = FakeMongoClient()
    fake_client.db.active_crops.insert_one({
        "_id": "crop-oid-1",
        "active_crop_id": "AC-1",
        "farmer_id": "F001",
        "crop_name": "Wheat",
        "current_stage": "flowering",
        "health_status": "healthy",
        "health_score": 85,
    })
    fake_client.db.alerts.insert_one({
        "_id": "alert-oid-1",
        "alert_id": "AL-1",
        "farmer_id": "F001",
        "type": "weather",
        "priority": "high",
        "title": "Rain Alert",
        "message": "Protect stored wheat.",
        "status": "sent",
        "is_read": False,
        "created_at": datetime.utcnow(),
    })

    # Illegal crop regression: flowering -> sowing rejected with 409
    with pytest.raises(HTTPException) as exc_info:
        _run_coro_sync(
            crops_router.update_crop(
                "AC-1",
                crops_router.UpdateCropRequest(current_stage="सीडिंग"),
                db_client=fake_client,
            )
        )
    assert exc_info.value.status_code == 409

    # Forward normalization ("harvest ready" -> harvest_ready) and score clamping succeed
    fwd_crop_resp = _run_coro_sync(
        crops_router.update_crop(
            "AC-1",
            crops_router.UpdateCropRequest(current_stage="harvest ready", health_score=150),
            db_client=fake_client,
        )
    )
    assert fwd_crop_resp["success"] is True
    assert fake_client.db.active_crops.find_one({"active_crop_id": "AC-1"})["health_score"] == 100

    # Forced correction allowed when force=True
    forced_resp = _run_coro_sync(
        crops_router.update_crop(
            "AC-1",
            crops_router.UpdateCropRequest(current_stage="sowing", force=True),
            db_client=fake_client,
        )
    )
    assert forced_resp["success"] is True

    # Activity logging via string active_crop_id works cleanly
    water_resp = _run_coro_sync(crops_router.water_crop("AC-1", db_client=fake_client))
    assert water_resp["success"] is True

    # Alerts: dismiss transitions to cancelled (terminal), hides from default GET, and blocks mark-read (409)
    dismiss_resp = _run_coro_sync(alerts_router.dismiss_alert("AL-1", db_client=fake_client))
    assert dismiss_resp["status"] == "cancelled"

    list_resp = _run_coro_sync(alerts_router.get_alerts("F001", db_client=fake_client))
    assert list_resp["count"] == 0

    with pytest.raises(HTTPException) as alert_exc:
        _run_coro_sync(alerts_router.mark_alert_read("AL-1", db_client=fake_client))
    assert alert_exc.value.status_code == 409


def test_collaborative_and_inventory_routers_http():
    """Verify Collaborative HTTP 409 on invalid stage jump and Inventory add/use status updates."""
    fake_client = FakeMongoClient()
    fake_client.db.land_pool_requests.insert_one({
        "_id": "pool-oid-1",
        "requestId": "LP-1",
        "farmerId": "F001",
        "requestType": "pool_land",
        "landSizeAcres": 12.0,
        "cropPreference": "Wheat",
        "district": "Ludhiana",
        "pincode": "141001",
        "joinedFarmers": ["F001"],
        "currentStage": "formation",
        "status": "open",
        "createdAt": datetime.utcnow(),
        "updatedAt": datetime.utcnow(),
    })

    demo_user = {"id": "F001"}

    # Skipping formation -> negotiation must raise HTTP 409 Conflict
    with pytest.raises(HTTPException) as skip_exc:
        _run_coro_sync(
            collaborative_router.advance_land_pool_stage(
                "LP-1",
                collaborative_router.PoolStageAdvance(next_stage=PoolStage.NEGOTIATION),
                db_client=fake_client,
                current_user=demo_user,
            )
        )
    assert skip_exc.value.status_code == 409

    # Valid formation -> aggregation succeeds with 40% progress
    ok_resp = _run_coro_sync(
        collaborative_router.advance_land_pool_stage(
            "LP-1",
            collaborative_router.PoolStageAdvance(next_stage=PoolStage.AGGREGATION),
            db_client=fake_client,
            current_user=demo_user,
        )
    )
    assert ok_resp.currentStage == PoolStage.AGGREGATION
    assert ok_resp.progressPct == 40

    # Inventory add + partial use + over-use guard
    add_resp = _run_coro_sync(
        inventory_router.add_inventory_item(
            inventory_router.AddItemRequest(
                category="Fertilizers",
                name="Urea",
                quantity=15.0,
                unit="kg",
                cost_per_unit=20.0,
            ),
            db_client=fake_client,
        )
    )
    assert add_resp["success"] is True
    item_id = add_resp["item"]["item_id"]

    use_resp = _run_coro_sync(
        inventory_router.use_inventory_item(
            item_id,
            inventory_router.UseItemRequest(quantity=10.0),
            db_client=fake_client,
        )
    )
    assert use_resp["remaining_quantity"] == 5.0
    assert use_resp["status"] == "low_stock"

    with pytest.raises(HTTPException) as over_exc:
        _run_coro_sync(
            inventory_router.use_inventory_item(
                item_id,
                inventory_router.UseItemRequest(quantity=20.0),
                db_client=fake_client,
            )
        )
    assert over_exc.value.status_code == 400


@pytest.mark.parametrize("use_graph", [False, True])
def test_voice_agent_two_turn_confirmation_gate(monkeypatch, use_graph):
    """VoiceAgent requires explicit confirmation before DB writes and clears state cleanly on cancel/confirm."""
    from Backend.Voice_agent.core import agent as agent_mod
    from Backend.Voice_agent.core import graph as graph_mod
    from Backend.Voice_agent.reasoning import synthesizer as synth_mod

    recorded_expenses = []

    class DummyTranslator:
        def hindi_to_english(self, text):
            return text

        def english_to_hindi(self, text):
            return text

    class DummyClassifier:
        def classify(self, text):
            if "spent" in text.lower() or "expense" in text.lower():
                return IntentResult(
                    intent=Intent.ADD_EXPENSE,
                    confidence=0.95,
                    reasoning="Expense amount extracted",
                    entities={"amount": 500.0, "category": "SEEDS", "notes": "Wheat seeds"},
                )
            return IntentResult(
                intent=Intent.CROP_PLANNING,
                confidence=0.9,
                reasoning="Crop query",
                entities={},
            )

    class DummyFinancialConnector:
        def add_expense(self, farmer_id, category, amount, season="KHARIF", notes=""):
            recorded_expenses.append(
                {"farmer_id": farmer_id, "amount": amount, "category": category, "notes": notes}
            )
            return {"success": True, "expense_id": "EXP-TEST-1", "message": "Saved"}

        def get_finance_report(self, farmer_id, season="KHARIF", language="hi"):
            return {
                "speech_text": "Report",
                "totals": {"totalIncome": 10000, "totalExpense": sum(e["amount"] for e in recorded_expenses), "netProfit": 9500},
                "expense_breakdown": [],
                "suggestions": [],
            }

    class DummyRetriever:
        def retrieve(self, intent, query_text, context):
            return []

    class DummyMemory:
        def __init__(self):
            self.store = {}

        def load_context(self, session_id):
            return self.store.get(session_id)

        def save_context(self, context):
            self.store[context.session_id] = context
            return True

    shared_memory = DummyMemory()
    dummy_translator = DummyTranslator()
    dummy_classifier = DummyClassifier()
    dummy_retriever = DummyRetriever()
    dummy_fin = DummyFinancialConnector()

    from Backend.Voice_agent.explain import explanation_builder as explain_mod
    from Backend.Voice_agent.input_processing import translator as trans_mod
    monkeypatch.setattr(agent_mod, "get_translator", lambda: dummy_translator)
    monkeypatch.setattr(trans_mod, "get_translator", lambda: dummy_translator)
    monkeypatch.setattr(explain_mod, "get_translator", lambda: dummy_translator)
    monkeypatch.setattr(agent_mod, "get_speech_to_text", lambda: types.SimpleNamespace())
    monkeypatch.setattr(agent_mod, "get_intent_classifier", lambda: dummy_classifier)
    monkeypatch.setattr(agent_mod, "get_session_memory", lambda db=None: shared_memory)
    monkeypatch.setattr(agent_mod, "get_retriever", lambda: dummy_retriever)
    monkeypatch.setattr(synth_mod, "get_financial_connector", lambda: dummy_fin)

    # Also redirect Llama classifier factory so VoiceAgent.__init__ doesn't hit Groq API
    from Backend.Voice_agent.core import llama_classifier as llama_mod
    monkeypatch.setattr(llama_mod, "get_llama2_classifier", lambda: dummy_classifier)

    # Ensure LangGraph nodes use the exact same mocks & memory store
    monkeypatch.setattr(graph_mod, "get_translator", lambda: dummy_translator)
    monkeypatch.setattr(graph_mod, "get_llama2_classifier", lambda: dummy_classifier)
    monkeypatch.setattr(graph_mod, "get_retriever", lambda: dummy_retriever)
    monkeypatch.setattr(graph_mod, "get_session_memory", lambda db=None: shared_memory)
    # Stub vector store module to avoid ChromaDB network/model loading
    monkeypatch.setitem(
        sys.modules,
        "Backend.Voice_agent.retrieval.vector_store",
        types.SimpleNamespace(get_vector_store=lambda: types.SimpleNamespace(ingest_conversation_turn=lambda *a, **kw: None)),
    )

    voice_agent = agent_mod.VoiceAgent(db_client=None)

    # Turn 1: Ask to add expense -> must return ConfirmationCard and NOT write to DB yet
    session_id = f"SESS-TEST-{use_graph}"
    res1 = voice_agent.process_input("I spent 500 on seeds", farmer_id="F001", session_id=session_id, use_graph=use_graph)
    assert len(recorded_expenses) == 0
    assert any(c.to_dict().get("card_type") == "confirmation" for c in res1.cards)
    assert shared_memory.load_context(session_id).pending_confirmation is not None

    # Turn 2a: Cancel with "No" -> must clear pending confirmation without DB write
    res_cancel = voice_agent.process_input("No", farmer_id="F001", session_id=session_id, use_graph=use_graph)
    assert len(recorded_expenses) == 0
    assert res_cancel.metadata.get("cancelled") is True
    assert shared_memory.load_context(session_id).pending_confirmation is None

    # Turn 1 again -> confirm on Turn 2b with Hindi "हाँ" -> must write ONCE and emit financialInsight card
    voice_agent.process_input("I spent 500 on seeds", farmer_id="F001", session_id=session_id, use_graph=use_graph)
    assert len(recorded_expenses) == 0

    res_confirm = voice_agent.process_input("हाँ", farmer_id="F001", session_id=session_id, use_graph=use_graph)
    assert len(recorded_expenses) == 1
    assert recorded_expenses[0]["amount"] == 500.0
    assert res_confirm.metadata.get("confirmed") is True
    assert any(c.to_dict().get("card_type") == "financialInsight" for c in res_confirm.cards)
    assert shared_memory.load_context(session_id).pending_confirmation is None
