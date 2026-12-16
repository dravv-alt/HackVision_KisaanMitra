# Plan: MongoDB Integration - Replace Mock Data with Real Database

This plan will systematically replace all in-memory placeholder data across 50+ files in the Backend and Frontend with MongoDB database integration, ensuring 100% data persistence using the 25-collection schema defined in the MongoDB documentation.

## Data Flow Architecture

**Design Pattern:** External API → MongoDB (Cache/Storage) → Backend → MongoDB (State) → Frontend

This ensures:

- Single source of truth (MongoDB)
- API response caching for performance
- Data persistence across server restarts
- Offline-capable frontend (reads from DB)

## Integration Challenges & Solutions

### 🏛️ Repository Pattern Adapter Layer

Because the system uses the **Repository Pattern**, the Business Logic (Services/Engines) is shielded from database implementation details. However, there are **3 critical structural mismatches** between the current code and MongoDB schema that must be resolved in the Repository layer.

### Challenge 1: Flat vs. Nested Data Conflict

**Problem:** Current Python models are **flat** (e.g., `district`, `state`, `pincode` as top-level fields), but MongoDB schema is **nested** (using `location` object).

**Example:**

- Python Model: `listing.district`
- MongoDB Schema: `listing.location.district`

**Impact:** Without mapping, API responses will have `null` values for location fields, causing `AttributeError` or `KeyError` in Python.

**Solution - Structural Adapter Pattern:**

```python
# Inside Repository fetch method:
def get_farmer(self, farmer_id: str) -> FarmerProfile:
    mongo_doc = db.farmers.find_one({"_id": ObjectId(farmer_id)})

    # Map nested MongoDB fields to flat Pydantic model
    mapped_data = {
        **mongo_doc,
        "district": mongo_doc['location']['district'],
        "state": mongo_doc['location']['state'],
        "lat": mongo_doc['location']['lat'],
        "lon": mongo_doc['location']['lon']
    }
    return FarmerProfile(**mapped_data)
```

**Affected Modules:**

- **Farmer Profile** - Nested `location.lat/lon` → Flat `lat/lon`
- **Equipment Listings** - Nested `location` → Flat fields
- **Alerts** - Nested `alertMeta.priority` → Flat `priority`

**Implementation:** Create `_from_mongo_doc()` and `_to_mongo_doc()` helper methods in each Repository class.

---

### Challenge 2: Time-Series Collection Constraints

**Problem:** MongoDB Time-Series collections are **append-mostly**. While MongoDB 6.0+ allows updates, they're not designed for high-frequency status changes (e.g., marking alert as `READ` or rental as `COMPLETED`).

**Impact:** Workflow management features (Formation → Negotiation stages in Land Pooling) will face `WriteError` when trying to update status frequently.

**Solution - Dual-Storage Pattern:**

**Strategy:** Use two collections for entities that need status updates:

1. **Standard Collection** (e.g., `alerts_current_state`) - Stores latest/active records, allows updates
2. **Time-Series Collection** (e.g., `alerts_notifications`) - Stores immutable history for analytics

**Implementation:**

```python
# When alert status changes:
async def mark_alert_as_read(self, alert_id: str):
    # 1. Update current state (standard collection)
    await db.alerts_current_state.update_one(
        {"_id": ObjectId(alert_id)},
        {"$set": {"status": "READ", "readAt": datetime.now()}}
    )

    # 2. Append to history (time-series collection)
    await db.alerts_notifications.insert_one({
        "sentAt": datetime.now(),
        "alertMeta": {...},
        "action": "READ",
        "status": "READ"
    })
```

**Dual-Storage Collections:**

- `alerts_current_state` + `alerts_notifications` (time-series)
- `rentals_current_state` + `equipment_rentals` (time-series)
- `applications_current_state` + `scheme_applications` (time-series)

**Result:** Active workflow queries use standard collections (fast updates), historical analytics use time-series collections (optimized for time-range queries).

---

### Challenge 3: ID Type Mismatch (UUID vs. ObjectId)

**Problem:** Current code uses `uuid.uuid4()` (strings) for offline demo stability. MongoDB uses `ObjectId`.

**Impact:** When frontend sends a String ID to a Repository expecting `ObjectId`, MongoDB queries return zero results even if record exists. Pydantic will throw `InvalidId` error.

**Solution - ID Normalization Utility:**

**Create `Backend/database/utils.py`:**

```python
from bson import ObjectId
from typing import Union

def normalize_id(id_val: Union[str, ObjectId]) -> ObjectId:
    """Convert string ID to ObjectId, pass through if already ObjectId."""
    if isinstance(id_val, ObjectId):
        return id_val
    try:
        return ObjectId(id_val)
    except Exception:
        raise ValueError(f"Invalid ID format: {id_val}")

def clean_mongo_doc(doc: dict) -> dict:
    """Convert MongoDB _id to string 'id' for Pydantic models."""
    if not doc:
        return doc
    if "_id" in doc:
        doc["id"] = str(doc.pop("_id"))
    return doc

def generate_farmer_id(sequence: int) -> str:
    """Generate human-readable farmer ID (F001, F002, etc.)."""
    return f"F{sequence:03d}"
```

**Usage in Repositories:**

```python
def get_inventory_item(self, item_id: str) -> InventoryItem:
    # Normalize incoming ID
    doc = db.inventory_items.find_one({"_id": normalize_id(item_id)})

    # Clean MongoDB document before passing to Pydantic
    return InventoryItem(**clean_mongo_doc(doc))
```

**Result:** Repository layer handles all ID conversions transparently. Business logic never sees `ObjectId` or `_id`.

---

### Specific Module Mismatches

| Module Component      | Current Backend Model               | MongoDB Schema                                    | Conflict Level | Adapter Strategy               |
| --------------------- | ----------------------------------- | ------------------------------------------------- | -------------- | ------------------------------ |
| **Farmer Profile**    | `farmerId`, `lat`, `lon` (Flat)     | `userId`, `location.lat`, `location.lon` (Nested) | **Medium**     | Flatten on read, nest on write |
| **Equipment Listing** | `modelName`, `pricePerDay`          | `equipmentName`, `pricePerDay`                    | **Low**        | Simple field rename            |
| **Land Pooling**      | Detailed stages (Negotiation, Bids) | Basic status (Open, Matched, Closed)              | **High**       | **Extend MongoDB schema**      |
| **Alerts**            | Flat `urgency`, `timestamp`         | Nested `alertMeta.priority`                       | **Medium**     | Flatten on read                |

---

### Schema Extension Required

**Land Pool Requests Schema Expansion:**

Current MongoDB schema is too simple for UI features. Must add:

```javascript
{
  _id: ObjectId,
  farmerId: ObjectId,
  requestType: String,
  landSizeAcres: Number,
  cropKey: String,

  // NEW FIELDS REQUIRED:
  currentStage: String,  // "formation", "negotiation", "active", "completed"
  highestBid: Number,
  participants: [{
    farmerId: ObjectId,
    joinedAt: Date,
    contribution: String,
    status: String  // "pending", "confirmed", "withdrawn"
  }],
  negotiationHistory: [{
    timestamp: Date,
    farmerId: ObjectId,
    action: String,  // "bid_placed", "stage_changed", "participant_joined"
    details: Object
  }],

  status: String,  // "open", "matched", "closed"
  createdAt: Date,
  expiresAt: Date
}
```

**Impact:** Without these fields, the progress bar and negotiation workflow features won't function.

---

### Implementation Roadmap

**What Changes:**

- ✅ Repository files ONLY (`repositories/*.py`)
- ✅ Add adapter methods: `_from_mongo_doc()`, `_to_mongo_doc()`
- ✅ Inject database dependency: `__init__(self, db: Database)`
- ✅ ID normalization using utility functions

**What Stays Unchanged:**

- ✅ Business Logic (`services/*.py`, `engines/*.py`)
- ✅ API Routes (`api/routers/*.py`)
- ✅ Pydantic Models (`models/*.py`)
- ✅ Frontend Components (except removing hardcoded FARMER_ID)

**Verdict:** By implementing the **Adapter Layer** in Repositories, integration will be 100% stable and error-free without touching core business logic.

## Steps

1. **Integrate External APIs with MongoDB Caching** - Create API integration services for:
   - **Weather API** (OpenWeatherMap using `OPENWEATHER_API_KEY` from .env) → Cache to `weather_data` time-series collection with TTL of 1 hour, fetch fresh data only when cache expires or location changes
   - **Mandi API** (using `MANDI_API_KEY` from .env) → Cache to `mandi_prices_cache` time-series collection with daily updates, store historical price trends for 90 days
   - **Government Schemes API** (using `SCHEMES_API_KEY` and `SCHEMES_RESOURCE_ID` from .env) → Populate `schemes_master` standard collection with periodic refresh (weekly/monthly), maintain localized scheme data
   - Implement smart caching: Check MongoDB first, call external API only on cache miss or expiry, store API responses immediately in MongoDB before returning to caller

2. **Create Repository Adapter Layer** - Modify all 30+ repository files (Inventory, Financial, Government Schemes, Farm Management, Collaborative Farming, Alerts, Voice Agent) to replace in-memory `_mock_*` dictionaries with MongoDB queries while keeping the same method signatures and return types, implementing helper functions `_from_mongo_doc()` and `_to_mongo_doc()` to handle flat-vs-nested field transformations (e.g., `district` → `location.district`); inject database dependency via `__init__(db: Database)` parameter in all repository classes.

3. **Implement Dual-Storage for Time-Series Collections** - For collections like `alerts_notifications`, `equipment_rentals`, and `scheme_applications` that require frequent status updates (READ/UNREAD, COMPLETED, APPROVED), create parallel standard collections (`alerts_current_state`, `rentals_current_state`, `applications_current_state`) to store mutable state while appending immutable history to time-series collections; implement repository methods to write to both collections on state changes (transaction-like pattern).

4. **Replace Frontend Hardcoded Data** - Remove hardcoded `FARMER_ID = "FARMER001"` from Inventory.jsx and Finance.jsx, replace with authentication context `farmerId` from JWT token (stored in localStorage after login); remove mock fallback data blocks in API error handlers; update CropSelection.jsx to fetch crops from `crops_master` collection via `/api/crops/master` endpoint instead of hardcoded array; implement proper empty states when no data exists instead of showing mock data.

5. **Migrate Seed Data to Production Collections** - Create comprehensive database seeding script `Backend/database/seed_all_data.py` that:
   - Populates `farmers` collection with 3 demo farmers (F001: Ramesh Kumar/Pune, F002: Priya Devi/Nashik, F003: Suresh Patil/Ahmednagar)
   - Seeds `crops_master` with 10+ crops (Wheat, Rice, Cotton, Sugarcane, Onion, Tomato, Potato, Mustard, Chickpea, Soybean) including localized names (Hindi/Marathi) and full metadata
   - Populates `schemes_master` with 10 government schemes from scheme_api_client mock data
   - Creates initial `inventory_items` for FARMER001 (6 items: Tomato, Onion, Potato, Wheat, Mustard, DAP)
   - Seeds `finance_transactions` with 26 realistic transactions for demo farmer
   - Populates `mandi_masters` with 5 Maharashtra mandis (Pune, Mumbai, Nashik, Aurangabad, Kolhapur)
   - Run script with idempotency checks (skip if data already exists)

6. **Create ID Normalization Utilities** - Implement `Backend/database/utils.py` with utility functions:
   - `normalize_id(id_val)` to handle conversion between string UUIDs/custom IDs and MongoDB `ObjectId`
   - `generate_farmer_id()` to create human-readable farmer IDs (F001, F002) while using `ObjectId` as primary key
   - `safe_objectid(id_str)` to safely convert strings to ObjectId with error handling
   - Update all repository query methods to use these converters for consistent ID handling

7. **Update Backend Services to Follow Data Flow Pattern** - Modify service layer to:
   - Always read from MongoDB (never from in-memory variables)
   - Write all user actions/outputs to MongoDB before responding to frontend
   - Use repository pattern: Services call Repositories, Repositories call MongoDB
   - Implement caching at repository level (read from cache collection first, fallback to API)
   - Example flow: User action → Service → Repository → MongoDB write → Response to Frontend

8. **Test Database Integration End-to-End** - Verify each module:
   - **Inventory**: Add/remove items, check persistence across server restarts, verify inventory logs time-series
   - **Financial**: Create transactions, verify crop performance calculations from DB data
   - **Weather**: Trigger weather API call, verify caching in `weather_data`, check 1-hour TTL
   - **Mandi Prices**: Fetch prices, verify API caching, check historical trends from time-series
   - **Schemes**: Verify scheme fetching from DB, test filtering by eligibility
   - **Collaborative Farming**: Test equipment listing CRUD, verify rental status dual-storage
   - **Frontend**: Verify all pages load data from APIs (which read from MongoDB), test with empty DB state

## External API Integration Details

### Weather API Integration (OpenWeatherMap)

- **API Key:** `OPENWEATHER_API_KEY` from .env (already configured)
- **Endpoint:** Current Weather API (https://openweathermap.org/current)
- **Caching Strategy:**
  - Store in `weather_data` time-series collection
  - TTL: 1 hour (weather updates hourly)
  - Query pattern: Check DB for records with `ts > (now - 1 hour)` for location
  - Cache miss: Call API → Store in DB → Return data
- **Data Flow:** OpenWeatherMap API → `weather_data` collection → Voice Agent/Farm Management services → Frontend
- **Location Mapping:** Use farmer's `location.lat` and `location.lon` from `farmers` collection

### Mandi API Integration

- **API Key:** `MANDI_API_KEY` from .env (already configured)
- **Resource ID:** `SCHEMES_RESOURCE_ID` from .env
- **Caching Strategy:**
  - Store in `mandi_prices_cache` time-series collection
  - Update: Daily (market prices change daily)
  - Query pattern: Latest price for each crop per mandi per day
  - Historical data: Retain 90 days for trend analysis
- **Data Flow:** Mandi API → `mandi_prices_cache` collection → Market services/Post-Harvest → Frontend
- **Aggregation:** Pre-calculate 7-day and 30-day averages for quick retrieval

### Government Schemes API Integration

- **API Key:** `SCHEMES_API_KEY` from .env (already configured)
- **Refresh Strategy:**
  - Initial population: Fetch all schemes on first run
  - Update: Weekly check for new schemes or updates
  - Store in `schemes_master` standard collection (not time-series)
- **Data Flow:** Schemes API → `schemes_master` collection → Scheme services → Frontend
- **Localization:** Store `localizedNames` (Hindi/Marathi) for each scheme

### Geolocation API Integration

- **API Key:** `GEOAPIFY_API_KEY` from .env (already configured)
- **Usage:** Reverse geocoding for farmer location setup during onboarding
- **Data Flow:** User lat/lon → Geoapify API → Parse district/village → Store in `farmers.location`

## Further Considerations

1. **Schema Expansion Required** - The `land_pool_requests` collection schema is too simple for UI features. Missing fields: `currentStage` (formation/negotiation/active), `highestBid`, `participants[]`, `negotiationHistory[]`. **Decision:** Extend MongoDB schema to include these fields for full feature support.

2. **Time-Series Update Strategy** - For `alerts_notifications` that need READ/UNREAD status, **Decision:** Use dual-storage (Option A) - append-only time-series for history + mutable current_state collection for latest status. This provides best performance and maintains audit trail.

3. **API Fallback Strategy** - When external APIs are unreachable:
   - **Weather:** Return last cached value from DB with staleness indicator
   - **Mandi:** Return last known prices with date disclaimer
   - **Schemes:** Always available from DB (updated weekly, not real-time)
   - Never use hardcoded mock data in production mode

---

**Created:** January 23, 2026  
**Status:** Awaiting user approval before implementation  
**Estimated Scope:** 50+ files, 25 MongoDB collections, ~2000 lines of code changes
