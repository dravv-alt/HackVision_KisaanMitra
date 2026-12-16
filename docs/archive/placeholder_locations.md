# 📋 PLACEHOLDER/MOCK DATA LOCATIONS - Complete Analysis

**Generated:** January 23, 2026  
**Database Schema Reference:** [Backend/database/Mongo_documentation/readme.md](Backend/database/Mongo_documentation/readme.md)

---

## 📊 Executive Summary

This document catalogs **ALL** locations where mock/placeholder data is used instead of MongoDB database integration across the KisanMitra codebase. The system uses a **Repository Pattern** with extensive mock data fallbacks to ensure demo stability.

### Statistics

- **Total Files with Mock Data:** 50+ files
- **Backend Repository Files:** ~30 files (100% using in-memory storage)
- **Frontend Components with Hardcoded Data:** 10+ components
- **Mock Farmer IDs Used:** "FARMER001", "FARMER002", "F001", "F002", "F003"
- **Total Mock Inventory Items:** 6 types
- **Total Mock Financial Transactions:** 26 transactions
- **Total Mock Government Schemes:** 10 schemes
- **Total Mock Crops in Encyclopedia:** 10+ crops with full metadata

---

## 🗂️ MongoDB Schema Overview

Based on [Backend/database/Mongo_documentation/readme.md](Backend/database/Mongo_documentation/readme.md), the system defines **25 MongoDB collections**:

### Standard Collections (11):

1. **users** - Authentication
2. **farmers** - Master profile with nested location object
3. **crops_master** - Crop encyclopedia
4. **schemes_master** - Government schemes
5. **disease_master** - Disease reference
6. **mandi_masters** - Market locations
7. **farmer_crops** - Active crops
8. **inventory_items** - Current stock
9. **equipment_listings** - Equipment marketplace
10. **land_pool_requests** - Collaborative farming
11. **buyer_listings** - Direct buyer connect

### Time-Series Collections (14):

12. **sessions** - AI chat history (timeField: sessionStartTime, granularity: minutes)
13. **cards** - AI-generated cards (timeField: createdAt, granularity: minutes)
14. **crop_stage_logs** - Farming events (timeField: performedAt, granularity: hours)
15. **tasks_calendar** - Scheduled tasks (timeField: dueAt, granularity: hours)
16. **inventory_logs** - Stock movement (timeField: ts, granularity: hours)
17. **finance_transactions** - Money ledger (timeField: ts, granularity: hours)
18. **finance_summary** - Dashboard metrics (STANDARD, not time-series)
19. **mandi_prices_cache** - Market prices (timeField: date, granularity: hours)
20. **weather_data** - Weather tracking (timeField: ts, granularity: hours)
21. **alerts_notifications** - Push notifications (timeField: sentAt, granularity: minutes)
22. **crop_doctor_reports** - Disease scans (timeField: createdAt, granularity: hours)
23. **equipment_rentals** - Rental transactions (timeField: startDate, granularity: hours)
24. **scheme_applications** - Scheme status (timeField: applicationDate, granularity: hours)
25. **audit_logs** - System activity (timeField: ts, granularity: seconds)

---

## 🔍 BACKEND MOCK DATA LOCATIONS

### 1. Inventory System (Backend/Inventory/)

#### Backend/Inventory/repositories/inventory_repo.py

- **Lines:** 24, 31-36, 42, 47, 50, 58-155
- **Mock Storage Variable:** `_mock_inventory_store: Dict[str, InventoryItem]`
- **Mock Function:** `_get_or_create_mock_data()` (Line 58)
- **Mock Data Structure:** Creates 6 sample inventory items:
  - Tomato (50kg, Good quality, Cold Storage)
  - Onion (100kg, Excellent, Dry Warehouse)
  - Potato (200kg, Good, Cold Storage)
  - Wheat (500kg, Premium, Dry Warehouse)
  - Mustard Seeds (75kg, Good, Dry Warehouse)
  - DAP Fertilizer (300kg, Standard, Dry Warehouse)
- **Fields:** itemId, farmerId, cropKey, cropName, quantityKg, qualityGrade, storageType, healthStatus, shelfLifeDays, spoilageRisk
- **MongoDB Collection:** `inventory_items`
- **Integration Notes:** Need to map flat fields to nested location structure

#### Backend/Inventory/repositories/inventory_log_repo.py

- **Lines:** 18, 22, 30-38, 44-96
- **Mock Storage Variable:** `_mock_log_store: List[InventoryLogEntry]`
- **Mock Function:** `_get_or_create_mock_logs()` (Line 44)
- **Mock Data:** 4 sample log entries:
  - Harvest (Onion, +100kg)
  - Sale (Onion, -50kg)
  - Purchase (DAP Fertilizer, +50kg)
  - Usage (DAP Fertilizer, -10kg)
- **MongoDB Collection:** `inventory_logs` (TIME-SERIES)
- **Integration Notes:** Append-only time-series, timeField: ts, metaField: inventoryMeta

#### Backend/Inventory/repositories/market_repo.py

- **Lines:** 15-17, 26-27, 38-87
- **Mock Storage Variable:** `_mock_market_cache: Dict[str, MarketPriceContext]`
- **Mock Function:** `_get_or_create_mock_market_data()` (Line 38)
- **Mock Data:** 9 crops with market prices:
  - Wheat: ₹2,250/quintal
  - Rice: ₹3,100/quintal
  - Onion: ₹1,850/quintal
  - Tomato: ₹2,400/quintal
  - Potato: ₹1,600/quintal
  - Cotton: ₹6,200/quintal
  - Mustard: ₹5,500/quintal
  - Chickpea: ₹5,800/quintal
  - Soybean: ₹4,300/quintal
- **MongoDB Collection:** `mandi_prices_cache` (TIME-SERIES)
- **Integration Notes:** timeField: date, metaField: marketMeta (includes cropKey, mandiId, district, state)

#### Backend/Inventory/repositories/farmer_repo.py

- **Lines:** 14-16, 23-35, 37-57
- **Mock Storage Variable:** `_mock_farmers_cache: Dict[str, Any]`
- **Mock Function:** `_get_or_create_mock_farmers()` (Line 37)
- **Mock Farmer IDs:** "FARMER001" (Line 39), "FARMER002" (Line 48)
- **Mock Data Structure:** farmerId, name, phone, location (state, district, village, pincode, lat, lon)
- **MongoDB Collection:** `farmers`
- **Integration Notes:** MongoDB uses nested location object, need mapping function

#### Backend/Inventory/repositories/alert_repo.py

- **Lines:** 13-14, 24, 32
- **Mock Storage Variable:** `_mock_alerts: List[Dict]`
- **MongoDB Collection:** `alerts_notifications` (TIME-SERIES)
- **Integration Notes:** timeField: sentAt, metaField: alertMeta. **CRITICAL:** Time-series collections are append-only; READ/UNREAD status updates may require dual-storage pattern

---

### 2. Financial Tracking (Backend/Financial_tracking/)

#### Backend/Financial_tracking/repositories/transaction_repo.py

- **Lines:** 28, 72-264
- **Mock Storage Variable:** `_mock_transactions: List[FinanceTransaction]`
- **Mock Seeding Tracker:** `_mock_initialized: bool = False` (prevents duplicate seeding)
- **Mock Function:** `_initialize_mock_data()` (Line 72)
- **Mock Data:** **26 realistic transactions** spanning Rabi 2024 season:

  **Pre-Seeding Expenses:**
  - Wheat Seeds Purchase: -₹12,000
  - Mustard Seeds Purchase: -₹4,500
  - Chickpea Seeds Purchase: -₹8,000

  **During Farming Expenses:**
  - Urea Fertilizer: -₹8,500
  - DAP Fertilizer: -₹6,200
  - Potash Fertilizer: -₹3,800
  - Labor (Sowing Wheat): -₹5,000
  - Labor (Sowing Mustard): -₹2,000
  - Tractor Rental (Ploughing): -₹4,500
  - Irrigation Diesel: -₹3,200
  - Pesticide Spray: -₹2,800
  - Labor (Weeding): -₹3,500
  - Electricity (Tubewell): -₹2,100

  **Post-Harvest Income:**
  - Wheat Harvest Sale: +₹95,000
  - Mustard Harvest Sale: +₹42,000
  - Chickpea Harvest Sale: +₹58,000

  **Additional Expenses:**
  - Transport to Mandi: -₹4,200
  - Packaging Material: -₹1,800
  - Mandi Commission: -₹2,900

  **Income:**
  - PM-KISAN Subsidy: +₹6,000
  - Crop Insurance Claim: +₹8,500

  **Equipment:**
  - Sprayer Rental: -₹1,500
  - Harvester Rental: -₹12,000
  - Storage Rent: -₹3,000
  - Loan Interest: -₹4,500
  - Misc Expenses: -₹2,300

- **MongoDB Collection:** `finance_transactions` (TIME-SERIES)
- **Integration Notes:** timeField: ts, metaField: transactionMeta (includes farmerId, farmerCropId, season, type, category)

#### Backend/Financial_tracking/repositories/crop_repo.py

- **Lines:** 16-65
- **Mock Storage Variable:** `_mock_farmer_crops: Dict[str, List[Dict]]`
- **Mock Function:** `_get_or_create_mock_crops()` (Line 43)
- **Mock Data:** 2 sample crops:
  - Wheat: 15 acres, Rabi 2024, During Farming stage
  - Mustard: 5 acres, Rabi 2024, Post Harvest stage
- **MongoDB Collection:** `farmer_crops`
- **Integration Notes:** Standard collection with status/stage tracking

---

### 3. Government Schemes (Backend/Gov_Schemes/)

#### Backend/Gov_Schemes/repositories/scheme_repo.py

- **Lines:** 20-21, 26, 30, 49, 87, 104, 114
- **Mock Storage Variable:** `_scheme_cache: Dict[str, SchemeRecord]`
- **Purpose:** Used as cache layer, populated by API client
- **MongoDB Collection:** `schemes_master`
- **Integration Notes:** Static reference data, can be pre-seeded

#### Backend/Gov_Schemes/repositories/scheme_api_client.py

- **Lines:** 37-39, 46, 50, 110-310
- **Mock Mode Detection:** Checks `SCHEMES_API_MODE` env variable
- **Mock Function:** `_generate_mock_scheme_data()` (Line 110)
- **Mock Data:** **10 comprehensive government schemes:**
  1. **PM-KISAN Samman Nidhi**
     - Category: Subsidy
     - Benefits: ₹6,000/year in 3 installments
     - Eligibility: All landholding farmers
     - Documents: Aadhar, Land Records
  2. **Soil Health Card Scheme**
     - Category: Soil Testing
     - Benefits: Free soil testing, personalized recommendations
     - Eligibility: All farmers
     - Documents: Land ownership proof
  3. **Pradhan Mantri Fasal Bima Yojana (PMFBY)**
     - Category: Insurance
     - Benefits: Crop insurance at 2% premium (Kharif)
     - Eligibility: All farmers (landowners + tenants)
     - Documents: Land records, crop details, bank account
  4. **National Mission on Edible Oils - Oil Palm**
     - Category: Crop-Specific
     - Benefits: ₹29,000/hectare for oil palm cultivation
     - Eligibility: Farmers in suitable agro-climatic zones
     - Crops: Oil Palm
  5. **Rashtriya Krishi Vikas Yojana (RKVY)**
     - Category: Infrastructure
     - Benefits: State grants for agricultural infrastructure
     - Eligibility: Varies by state project
  6. **Kisan Credit Card (KCC)**
     - Category: Loan
     - Benefits: Short-term credit at 4% interest
     - Eligibility: All farmers
     - Documents: Land records, Aadhar, bank account
  7. **Sub-Mission on Agricultural Mechanization**
     - Category: Mechanization
     - Benefits: 40-50% subsidy on farm equipment
     - Eligibility: Small/marginal farmers, SC/ST
     - Documents: Category certificate, bank account
  8. **Paramparagat Krishi Vikas Yojana (Organic Farming)**
     - Category: Organic
     - Benefits: ₹50,000/hectare over 3 years
     - Eligibility: Farmers adopting organic farming
  9. **Mission for Integrated Development of Horticulture**
     - Category: Horticulture
     - Benefits: Subsidies for horticultural development
     - Eligibility: Horticulture farmers
     - Crops: Fruits, vegetables, flowers
  10. **National Bamboo Mission**
      - Category: Crop-Specific
      - Benefits: Support for bamboo cultivation
      - Eligibility: Farmers in bamboo-suitable regions
      - Crops: Bamboo

- **Fields:** schemeId, schemeName, localizedNames (hi/mr/en), description, benefits, eligibilityRules, requiredDocuments, deadline, applicationUrl, category
- **MongoDB Collection:** `schemes_master`
- **Integration Notes:** Can be seeded once and treated as reference data

#### Backend/Gov_Schemes/repositories/farmer_repo.py

- **Lines:** 15-16, 23-24, 34, 37-64
- **Mock Storage Variable:** `_mock_farmer_cache: Dict[str, Any]`
- **Mock Function:** `_get_or_create_mock_farmers()` (Line 37)
- **Mock Data:** 3 sample farmers with different profiles
- **MongoDB Collection:** `farmers`

#### Backend/Gov_Schemes/repositories/alert_repo.py

- **Lines:** 18, 30, 65, 85, 95
- **Mock Storage Variable:** `_mock_alerts: List[AlertRecord]`
- **MongoDB Collection:** `alerts_notifications` (TIME-SERIES)

---

### 4. Farm Management - Planning Stage (Backend/Farm_management/Planning_stage/)

#### Backend/Farm_management/Planning_stage/repositories/crop_repo.py

- **Lines:** 19-20, 38-341
- **Mock Storage Variable:** `_mock_crops: List[CropRecord]`
- **Mock Function:** `_initialize_mock_crops()` (Line 38)
- **Mock Data:** **Extensive crop encyclopedia with 10+ crops:**

  **Rabi Crops:**
  - **Wheat:** Black/Alluvial soil, 120-150 days, High profit, High market demand
  - **Chickpea (Chana):** Black/Red soil, 100-120 days, Medium profit
  - **Mustard:** Alluvial/Black soil, 90-110 days, Medium profit

  **Kharif Crops:**
  - **Rice:** Alluvial/Clay soil, 120-150 days, High profit, High demand
  - **Cotton:** Black soil, 180-210 days, Very High profit, High demand
  - **Sugarcane:** Alluvial/Clay soil, 300-365 days, Very High profit

  **Zaid Crops:**
  - **Onion:** Black/Alluvial soil, 90-120 days, High profit, Very High demand
  - **Tomato:** Alluvial/Sandy soil, 60-80 days, Medium profit
  - **Potato:** Alluvial/Sandy soil, 90-120 days, Medium profit

  **Detailed Metadata Includes:**
  - Climate requirements (temp ranges, rainfall)
  - Soil types
  - Irrigation needs
  - Maturity days
  - Profit levels
  - Market demand
  - Risks (pest, disease, weather)
  - Requirements (seeds, fertilizer, labor)
  - Procurement sources

- **MongoDB Collection:** `crops_master`
- **Integration Notes:** Static reference data, can be pre-seeded with localizedNames

#### Backend/Farm_management/Planning_stage/repositories/scheme_repo.py

- **Lines:** 15-16, 34
- **Mock Storage Variable:** `_mock_schemes_cache: List[SchemeRecord]`
- **Mock Function:** `_get_or_create_mock_schemes()` (Line 34)
- **MongoDB Collection:** `schemes_master`

#### Backend/Farm_management/Planning_stage/repositories/farmer_repo.py

- **Lines:** 16-18, 42-43, 83
- **Mock Storage Variable:** `_mock_farmer_cache: Dict[str, Any]`
- **Mock Function:** `_get_or_create_mock_farmer()` (Line 83)
- **MongoDB Collection:** `farmers`

#### Backend/Farm_management/Planning_stage/repositories/reminder_repo.py

- **Line 28:** Mock save operation (prints instead of DB insert)
- **Function:** `save_reminder()` - Currently just logs to console
- **MongoDB Collection:** `tasks_calendar` (TIME-SERIES)
- **Integration Notes:** timeField: dueAt, metaField: taskMeta

---

### 5. Farm Management - Post Harvest Stage (Backend/Farm_management/Post_Harvest_stage/data_access/)

#### Backend/Farm_management/Post_Harvest_stage/data_access/crop_metadata.py

- **Line 29+:** Mock crop database
- **Comment:** "Mock database for hackathon demo"
- **Mock Data:** Shelf life and handling requirements for crops
- **MongoDB Collection:** `crops_master` (extend schema with postHarvestData field)

#### Backend/Farm_management/Post_Harvest_stage/data_access/storage_data.py

- **Line 32+:** Mock storage facilities
- **Comment:** "Mock database for demonstration"
- **Mock Data:** Storage facilities in Maharashtra (Cold Storage, Warehouses)
- **MongoDB Collection:** Could be external reference data or new collection `storage_facilities`

#### Backend/Farm_management/Post_Harvest_stage/data_access/mandi_data.py

- **Lines 42-69:** Mock database `MOCK_MANDIS`
- **Mock Data:** 5 Maharashtra mandis:
  - Pune APMC (18.5204, 73.8567)
  - Mumbai Vashi APMC (19.0760, 72.8777)
  - Nashik APMC (19.9975, 73.7898)
  - Aurangabad APMC (19.8762, 75.3433)
  - Kolhapur APMC (16.7050, 74.2433)
- **Lines 76-83:** Base prices dictionary `BASE_PRICES`
- **Mock Data:** 8 crops (onion, potato, tomato, wheat, rice, cotton, cabbage, carrot)
- **Function:** `generate_price_history()` (Line 88)
- **Mock Logic:** Creates 14-day price trends with realistic variations
- **Comment:** "Mock database with realistic price variations"
- **MongoDB Collections:**
  - `mandi_masters` (static mandi data)
  - `mandi_prices_cache` (TIME-SERIES for price history)

---

### 6. Collaborative Farming (Backend/Collaborative_Farming/repositories/)

#### Backend/Collaborative_Farming/repositories/farmer_repo.py

- **Lines:** 14-15, 32-33, 36, 61-75
- **Mock Storage Variable:** `_mock_farmers: Dict[str, Any]`
- **Mock Function:** `_get_or_create_mock_farmers()` (Line 61)
- **Mock IDs:** "FARMER001", "FARMER002"
- **MongoDB Collection:** `farmers`

#### Backend/Collaborative_Farming/repositories/equipment_repo.py

- **Lines:** 18, 116
- **Mock Storage Variable:** `_mock_equipment_listings: Dict[str, EquipmentListing]`
- **Mock Function:** `_initialize_mock_equipment()` (Line 116)
- **MongoDB Collection:** `equipment_listings`
- **Integration Notes:** Schema uses nested location object

#### Backend/Collaborative_Farming/repositories/rental_repo.py

- **Lines:** 16, 39
- **Mock Storage Variable:** `_mock_rentals: Dict[str, RentalRequest]`
- **Mock Function:** `_initialize_mock_rentals()` (Line 39)
- **MongoDB Collection:** `equipment_rentals` (TIME-SERIES)
- **Integration Notes:** timeField: startDate, metaField: rentalMeta. **CRITICAL:** Status updates (PENDING/COMPLETED) may need dual-storage

#### Backend/Collaborative_Farming/repositories/land_pool_repo.py

- **Lines:** 16, 48
- **Mock Storage Variable:** `_mock_land_pools: Dict[str, LandPoolRequest]`
- **Mock Function:** `_initialize_mock_pools()` (Line 48)
- **MongoDB Collection:** `land_pool_requests`
- **Integration Notes:** **SCHEMA MISMATCH** - UI needs currentStage, highestBid, participants[], negotiationHistory[] but schema is too simple

#### Backend/Collaborative_Farming/repositories/residue_repo.py

- **Lines:** 15, 31
- **Mock Storage Variable:** `_mock_residue_data: Dict`
- **Mock Function:** `_initialize_mock_residue()` (Line 31)
- **MongoDB Collection:** Could integrate with `farmer_crops` or create new collection

---

### 7. Alerts System (Backend/Alerts/repositories/)

#### Backend/Alerts/repositories/farmer_repo.py

- **Lines:** 12-13, 17-18, 21, 23-25
- **Mock Storage Variable:** `_mock_farmer: Dict`
- **Mock Function:** `_get_or_create_mock_farmer()` (Line 23)
- **Mock ID:** "FARMER001"
- **MongoDB Collection:** `farmers`

#### Backend/Alerts/repositories/market_repo.py

- **Lines:** 12-13, 18-19
- **Mock Storage Variable:** `_mock_market_data: Dict`
- **Mock Function:** `_get_mock_market_data()` (Line 13)
- **MongoDB Collection:** `mandi_prices_cache` (TIME-SERIES)

---

### 8. Voice Agent (Backend/Voice_agent/ & Backend/updatedvoiceagent/)

#### Backend/Voice_agent/retrieval/weather_service.py

- **Lines:** 77-91
- **Function:** `_get_mock_weather_fallback()`
- **Mock Data:** Static weather (28°C, Clear sky, Good weather advisory)
- **MongoDB Collection:** `weather_data` (TIME-SERIES)
- **Integration Notes:** Could integrate with real weather API (OpenWeatherMap) and cache results

#### Backend/Voice_agent/retrieval/market_service.py

- **Lines:** 96-113
- **Function:** `_get_mock_market_fallback()`
- **Mock Data:** Static market prices (₹2,250/quintal, Local Mandi)
- **MongoDB Collection:** `mandi_prices_cache` (TIME-SERIES)
- **Integration Notes:** Could integrate with real market API (Agmarknet) and cache results

#### Backend/Voice_agent/retrieval/sources.py

- **Line 27:** Comment "Initialize mock knowledge sources"
- **MongoDB Collection:** Knowledge base or vector store integration

#### Backend/Voice_agent/memory/session_memory.py

- **Lines:** 14, 139
- **Current State:** MongoDB-ready but currently in-memory
- **Mock Storage:** Using local dictionary for sessions
- **MongoDB Collection:** `sessions` (TIME-SERIES)
- **Integration Notes:** timeField: sessionStartTime, metaField: conversationMeta

---

### 9. API Routers (Backend/api/routers/)

#### Backend/api/routers/dashboard.py

**Lines 28-38:** Hardcoded stats return when DB is empty

```python
return {
    "active_crops": 3,
    "unread_alerts": 2,
    "weather": {"temp": 32, "condition": "Sunny", "chance_of_rain": 10}
}
```

**MongoDB Collections:** `farmer_crops`, `alerts_notifications`, `weather_data`

**Lines 52-72:** Hardcoded timeline tasks when DB is empty

```python
return [
    {"id": "mock-1", "title": "Wheat Irrigation", "time": "Tomorrow 8 AM", ...},
    {"id": "mock-2", "title": "Visit Mandi", "time": "Friday 10 AM", ...}
]
```

**MongoDB Collection:** `tasks_calendar`

**Lines 86-92:** Hardcoded finance summary

```python
{"total_income": 150000, "total_expense": 85000, "net_profit": 65000}
```

**MongoDB Collection:** `finance_summary`

#### Backend/api/routers/financial.py

**Lines 75-89:** Hardcoded crop performance when transactions are empty

```python
crops_map = {
    "wheat": {"name": "Wheat", "area": "15 Acres", "income": 95000, "expense": 48500, "profit": 46500},
    "mustard": {"name": "Mustard", "area": "5 Acres", "income": 42000, "expense": 18500, "profit": 23500},
    "chana": {"name": "Chickpea (Chana)", "area": "8 Acres", "income": 58000, "expense": 28000, "profit": 30000}
}
```

**Lines 144-148:** Default mock crop data for UI

```python
[
    CropPerformance(id="1", name='Wheat', income=95000, expense=48500, profit=46500),
    CropPerformance(id="2", name='Mustard', income=42000, expense=18500, profit=23500)
]
```

**MongoDB Collections:** `farmer_crops`, `finance_transactions`

---

### 10. Database Utilities (Backend/database/)

#### Backend/database/seed_data.py

- **Lines 21-78:** Seeds 3 farmers (F001, F002, F003)
- **Farmer Data:**
  - F001: Ramesh Kumar, Maharashtra/Pune/Shikrapur
  - F002: Priya Devi, Maharashtra/Nashik/Sinnar
  - F003: Suresh Patil, Maharashtra/Ahmednagar/Rahuri
- **Lines 88+:** Seeds crops_master collection
- **Purpose:** Initial database population script
- **MongoDB Collections:** `farmers`, `crops_master`

#### Backend/database/insert_mock_data.py

- **Purpose:** Additional seeding logic (file exists in workspace)
- **Needs Review:** Should consolidate with seed_data.py

#### Backend/database/generate_mock_data.py

- **Purpose:** Utility for generating test data (file exists in workspace)
- **Needs Review:** May contain additional mock data generators

---

## 🎨 FRONTEND MOCK DATA LOCATIONS

### 1. Inventory Component

#### Frontend/kisanmitra-app/src/pages/Inventory.jsx

- **Line 23:** Hardcoded farmer ID constant
  ```javascript
  const FARMER_ID = "FARMER001"; // Hardcoded for demo
  ```
- **Lines 62-68:** Fallback mock history data when API fails
  ```javascript
  setHistoryData([
      { id: 1, action: "Added", item: "Urea", qty: "50 kg", date: "2024-01-15", ... },
      { id: 2, action: "Used", item: "DAP", qty: "20 kg", date: "2024-01-20", ... }
  ]);
  ```
- **Line 93:** Mock order flow comment
- **Line 101:** Fallback selected item with sample data

**Integration Required:**

- Replace `FARMER_ID` with authentication context (`useAuth()` hook)
- Remove fallback mock data (rely on backend seeding)
- Update error handling to show empty state instead of mock data

---

### 2. Finance Component

#### Frontend/kisanmitra-app/src/pages/Finance.jsx

- **Line 25:** Hardcoded farmer ID constant
  ```javascript
  const FARMER_ID = "FARMER001";
  ```
- **Lines 33-37:** State initialized with empty data structure (relies on backend mock seeding)
- **Line 167:** Comment "Visual Chart Placeholder reused from design"

**Integration Required:**

- Replace `FARMER_ID` with authentication context
- Ensure API endpoints return proper empty states

---

### 3. Planning Stage

#### Frontend/kisanmitra-app/src/pages/PlanningStage.jsx

- **Lines 82-88:** Mock request data structure
  ```javascript
  const [formData, setFormData] = useState({
    area: "",
    unit: "acre",
    soil: "Black Soil",
    season: "Rabi",
  });
  ```

**Integration Required:**

- Pre-fill soil type from farmer profile (MongoDB `farmers.soilType`)
- Fetch default values from user's context

---

### 4. Onboarding Components (Frontend/kisanmitra-app/src/pages/Onboarding/)

#### Login.jsx

- **Line 59:** Mock mode OTP handling
  ```javascript
  // Show OTP in console and alert for development (mock mode)
  ```

**Integration Required:**

- Remove mock OTP alerts in production mode
- Use proper Twilio Verify API (already implemented in backend)

#### LocationSetup.jsx

- **Lines 9-15:** Mock location data
  ```javascript
  const [locationData] = useState({
    // Mock location data - in production this would come from geolocation API
  });
  ```

**Integration Required:**

- Implement real geolocation API integration
- Or use Indian postal code API for village/district lookup

#### CropSelection.jsx

- **Lines 19+:** Hardcoded crop list with 10+ crops
  ```javascript
  const crops = [
    { id: "wheat", name: "Wheat", icon: "🌾" },
    { id: "rice", name: "Rice", icon: "🌾" },
    { id: "cotton", name: "Cotton", icon: "🌱" },
    { id: "sugarcane", name: "Sugarcane", icon: "🎍" },
    { id: "maize", name: "Maize", icon: "🌽" },
    { id: "potato", name: "Potato", icon: "🥔" },
    { id: "onion", name: "Onion", icon: "🧅" },
    { id: "tomato", name: "Tomato", icon: "🍅" },
    { id: "mustard", name: "Mustard", icon: "🌼" },
    { id: "chickpea", name: "Chickpea", icon: "🫘" },
  ];
  ```

**Integration Required:**

- Fetch crops from `crops_master` collection via API
- Use `localNames` field for Hindi/Marathi translations
- Filter by suitable season/soil if needed

---

### 5. Government Schemes

#### Frontend/kisanmitra-app/src/pages/GovernmentSchemes.jsx

- **Lines 22-25:** Filter categories array (static UI categories)
  ```javascript
  const categories = ["All", "Subsidy", "Loan", "Insurance", "Soil Testing"];
  ```
- **Lines 27-29:** State initialized expecting backend data
- **API Call:** Depends on backend mock scheme data from scheme_api_client.py

**Integration Required:**

- Backend already has 10 schemes ready
- Just need to seed `schemes_master` collection
- Frontend can remain unchanged (already uses API)

---

### 6. Farming Stage

#### Frontend/kisanmitra-app/src/pages/FarmingStage.jsx

- **Line 74:** Mock upload comment
  ```javascript
  // Mock upload
  ```

**Integration Required:**

- Implement real image upload for Crop Doctor
- Store in `crop_doctor_reports` collection

---

### 7. Collaborative Farming

#### Frontend/kisanmitra-app/src/pages/CollaborativeFarming.jsx

- **Line 219:** "Map Placeholder" comment
- **Line 235:** "Mock Map Elements" comment

**Integration Required:**

- Implement real map using Google Maps/Leaflet
- Show equipment/land locations from MongoDB using lat/lon

---

### 8. Components

#### Frontend/kisanmitra-app/src/components/EquipmentRentalDetails.jsx

- **Lines 14-15:** Mock date selection state
  ```javascript
  // Mock data/state for selected dates
  ```
- **Line 154:** "Map Placeholder - REPLACED WITH REAL MAP" comment

**Integration Required:**

- Implement real date picker
- Fetch equipment location from MongoDB

#### Frontend/kisanmitra-app/src/components/App.jsx

- **Lines 34-40:** Placeholder component definition for unimplemented routes

**Integration Required:**

- Complete all route implementations

---

## 🔗 DATABASE CONNECTION GAPS

### Files That SHOULD Use MongoDB But Currently Don't:

**All Repository Files:** Every `*_repo.py` file uses in-memory dictionaries/lists instead of MongoDB client

**Service Files:** The service layer calls repositories, which return mock data

**API Routers:** Some routers have hardcoded fallback data when DB queries return empty

---

### Existing Database Integration Pattern:

#### Backend/database/connection.py

- Uses `motor.motor_asyncio.AsyncIOMotorClient`
- Database name: `KisaanMitra`
- Connection string from env: `MONGODB_URI`
- Provides `get_database()` dependency for FastAPI

**Usage Pattern** (Found in some routers):

```python
from Backend.api.dependencies import get_db_client
# or
from Backend.database.connection import get_database

@router.get("/endpoint")
async def handler(db=Depends(get_database)):
    # db is the MongoDB database object
    # db.collection_name.find(...)
```

---

### Collections WITHOUT Any MongoDB Integration:

All repository files are currently pure in-memory mocks. The following modules need full MongoDB integration:

1. ✅ **Inventory Module**: 5 repositories all using `_mock_*` storage
2. ✅ **Financial Tracking**: 2 repositories using in-memory lists
3. ✅ **Government Schemes**: 4 repositories with mock data
4. ✅ **Farm Management (Planning)**: 4 repositories with extensive mock crops/schemes
5. ✅ **Farm Management (Post Harvest)**: 3 data access files with hardcoded mandi/storage data
6. ✅ **Collaborative Farming**: 5 repositories using mock storage
7. ✅ **Alerts**: 2 repositories with mock data
8. ✅ **Voice Agent**: Weather and market services have static fallbacks

---

## 📊 CATALOG OF SPECIFIC MOCK DATA STRUCTURES

### Variable Names Containing Mock Data:

| Variable Name           | File                                | Type                          | Purpose                  | MongoDB Collection     |
| ----------------------- | ----------------------------------- | ----------------------------- | ------------------------ | ---------------------- |
| `_mock_inventory_store` | inventory_repo.py (inventory)       | Dict[str, InventoryItem]      | Inventory items storage  | `inventory_items`      |
| `_mock_log_store`       | inventory_log_repo.py               | List[InventoryLogEntry]       | Inventory action logs    | `inventory_logs`       |
| `_mock_market_cache`    | market_repo.py, alert_repo (market) | Dict[str, MarketPriceContext] | Market price cache       | `mandi_prices_cache`   |
| `_mock_farmers_cache`   | Multiple `farmer_repo.py` files     | Dict                          | Farmer profiles          | `farmers`              |
| `_mock_alerts`          | alert_repo.py (inventory)           | List[Dict]                    | Expiry reminders         | `alerts_notifications` |
| `_mock_alerts`          | alert_repo.py (gov schemes)         | List[AlertRecord]             | Alert notifications      | `alerts_notifications` |
| `_scheme_cache`         | scheme_repo.py                      | Dict[str, SchemeRecord]       | Government schemes cache | `schemes_master`       |
| `_mock_transactions`    | transaction_repo.py                 | List[FinanceTransaction]      | Financial transactions   | `finance_transactions` |
| `_mock_initialized`     | transaction_repo.py                 | Dict[str, bool]               | Seeding tracker          | N/A (internal flag)    |
| `_mock_crops`           | crop_repo.py (planning)             | List[CropRecord]              | Crop encyclopedia        | `crops_master`         |
| `_mock_schemes_cache`   | scheme_repo.py (planning)           | List[SchemeRecord]            | Scheme encyclopedia      | `schemes_master`       |
| `MOCK_MANDIS`           | mandi_data.py                       | Dict[str, MandiInfo]          | Mandi locations          | `mandi_masters`        |
| `BASE_PRICES`           | mandi_data.py                       | Dict[str, float]              | Base crop prices         | `mandi_prices_cache`   |
| `FARMER_ID`             | Frontend components                 | String                        | Hardcoded "FARMER001"    | N/A (use auth context) |

---

## 🎯 MONGODB COLLECTION MAPPING

| Mock Data Source                       | MongoDB Collection     | Collection Type | Integration Notes                                           |
| -------------------------------------- | ---------------------- | --------------- | ----------------------------------------------------------- |
| `_mock_inventory_store`                | `inventory_items`      | Standard        | Needs flat→nested location mapping                          |
| `_mock_log_store`                      | `inventory_logs`       | Time-Series     | timeField: ts, metaField: inventoryMeta                     |
| `_mock_market_cache`                   | `mandi_prices_cache`   | Time-Series     | timeField: date, metaField: marketMeta                      |
| `_mock_farmers_cache`                  | `farmers`              | Standard        | Nested location object (lat/lon)                            |
| `_mock_transactions`                   | `finance_transactions` | Time-Series     | timeField: ts, metaField: transactionMeta                   |
| `_mock_farmer_crops` (financial)       | `farmer_crops`         | Standard        | Active crops per farmer                                     |
| `_mock_crops` (planning)               | `crops_master`         | Standard        | Static reference data                                       |
| `_generate_mock_scheme_data()` schemes | `schemes_master`       | Standard        | 10 predefined schemes                                       |
| `_mock_alerts` (inventory/gov)         | `alerts_notifications` | Time-Series     | **CRITICAL:** Needs alertMeta nesting, status updates issue |
| `_mock_crops` (planning)               | `crops_master`         | Standard        | Static encyclopedia                                         |
| `MOCK_MANDIS`                          | `mandi_masters`        | Standard        | Static market reference                                     |
| `BASE_PRICES` price history            | `mandi_prices_cache`   | Time-Series     | timeField: date, metaField: marketMeta                      |
| `_mock_equipment_listings`             | `equipment_listings`   | Standard        | Current marketplace items                                   |
| `_mock_rentals`                        | `equipment_rentals`    | Time-Series     | **CRITICAL:** Status updates issue                          |
| `_mock_land_pools`                     | `land_pool_requests`   | Standard        | **SCHEMA MISMATCH:** Needs expansion                        |
| `_get_mock_weather_fallback()`         | `weather_data`         | Time-Series     | timeField: ts, metaField: locationMeta                      |
| `session_memory`                       | `sessions`             | Time-Series     | timeField: sessionStartTime, metaField: conversationMeta    |

---

## ⚠️ CRITICAL INTEGRATION ISSUES

### 1. Nested vs. Flat Data Conflict

**Problem:** MongoDB schema uses nested objects (e.g., `location.district`), but Python models expect flat fields (e.g., `district`)

**Example:** Equipment listing has `district` (flat) but MongoDB stores `location.district` (nested)

**Impact:** `KeyError` or `AttributeError` when accessing fields

**Solution Required:** Adapter pattern in repositories to map between formats

**Affected Files:**

- All `farmer_repo.py` files (location nesting)
- `equipment_repo.py` (location nesting)
- Any model with location/address fields

---

### 2. Time-Series Collection Constraints

**Problem:** Time-series collections are append-mostly, not suitable for frequent status updates

**Affected Collections:**

- `alerts_notifications` (READ/UNREAD status)
- `equipment_rentals` (PENDING/COMPLETED status)
- `scheme_applications` (status tracking)

**Example:** Marking alert as READ or rental as COMPLETED requires updates, but time-series are optimized for inserts

**Solution Options:**

- **A) Dual-Storage:** Current state in standard collection, history in time-series
- **B) Migrate to Standard:** Convert to standard collection with timestamps
- **C) Delete+Reinsert:** Use time-series pattern (performance cost)

**Recommendation:** Option A (Dual-Storage) for best of both worlds

---

### 3. ID Type Mismatch

**Problem:** Python code uses `uuid.uuid4()` (strings), MongoDB uses `ObjectId`

**Impact:** Query failures when searching by ID

**Solution Required:** `normalize_id()` conversion in repositories

**Example:**

```python
from bson import ObjectId

def normalize_id(id_val):
    if isinstance(id_val, ObjectId):
        return id_val
    try:
        return ObjectId(id_val)
    except:
        return id_val  # Keep as string if not valid ObjectId
```

---

### 4. Missing Schema Fields

**Problem:** `land_pool_requests` MongoDB schema is too simple for UI features

**Missing Fields:**

- `currentStage` (formation/negotiation/active)
- `highestBid`
- `participants[]`
- `negotiationHistory[]`

**Impact:** Progress bars and negotiation workflows won't function

**Solution Required:** Extend MongoDB schema to match UI requirements

---

## ✅ EXISTING DATABASE INTEGRATION EXAMPLES

Files that DO properly import database utilities:

1. `Backend/api/routers/inventory.py` - Line 12: `from Backend.api.dependencies import get_db_client`
2. `Backend/api/routers/alerts.py` - Line 12: `from Backend.api.dependencies import get_db_client`
3. `Backend/api/routers/calendar.py` - Line 13: `from Backend.api.dependencies import get_db_client`
4. `Backend/api/routers/dashboard.py` - Lines 4-5: Imports database connection and models
5. `Backend/database/seed_data.py` - Line 5: Uses `motor.motor_asyncio.AsyncIOMotorClient` directly

**Pattern for Database Access:**

```python
from Backend.api.dependencies import get_db_client

@router.get("/endpoint")
async def handler(db_client=Depends(get_db_client)):
    db = db_client.get_database()
    collection = db.collection_name
    result = collection.find_one({"_id": ObjectId(id)})
```

---

## 🔧 RECOMMENDED INTEGRATION APPROACH

### Phase 1: Repository Adapter Pattern

1. Keep business logic (services/engines) unchanged
2. Modify only repository `__init__()` to accept `db` parameter
3. Add mapping functions: `_from_mongo_doc()` and `_to_mongo_doc()`
4. Implement dual-storage for time-series (current state + history)

### Phase 2: Schema Alignment

1. Expand `land_pool_requests` schema with missing fields
2. Update time-series collections to support status updates
3. Add compound indexes for common query patterns

### Phase 3: ID Normalization

1. Create utility: `def normalize_id(id_val)` to handle ObjectId conversion
2. Update all repository queries to use normalized IDs

### Phase 4: Frontend Integration

1. Replace hardcoded `FARMER_ID` with auth context
2. Remove mock fallback data (rely on backend seeding)
3. Update API error handling for empty responses

---

## 📈 INTEGRATION STATISTICS

### Backend Mock Data Summary:

- **Total Repository Files:** ~30
- **Files Using `_mock_*` Storage:** 100% of repositories
- **Hardcoded Farmer IDs:** "FARMER001", "FARMER002", "F001", "F002", "F003"
- **Mock Inventory Items:** 6 types
- **Mock Financial Transactions:** 26 transactions
- **Mock Government Schemes:** 10 schemes
- **Mock Crops in Encyclopedia:** 10+ crops with full metadata
- **Mock Mandis:** 5 locations in Maharashtra
- **Mock Crop Base Prices:** 8 crops

### Frontend Mock Data Summary:

- **Hardcoded FARMER_ID:** 2 components (Inventory.jsx, Finance.jsx)
- **Mock API Fallbacks:** 5+ components
- **Placeholder UI Elements:** 10+ components
- **Hardcoded Crop Lists:** 1 component (10+ crops)

---

## 📝 CONCLUSION

**Total Mock Data Locations Identified:** **50+ files** across Backend and Frontend

**Key Findings:**

1. ✅ **Complete Repository Pattern:** All data access is abstracted, making integration straightforward
2. ✅ **Comprehensive Mock Data:** System has realistic demo data for all features
3. ⚠️ **Zero MongoDB Integration:** All repositories are currently in-memory only
4. ⚠️ **Schema Mismatches:** Nested vs. flat data structures will cause runtime errors
5. ⚠️ **Hardcoded Dependencies:** Frontend components use "FARMER001" instead of auth context

**Integration Readiness:** The codebase is **well-architected** for MongoDB integration but requires:

- Repository method rewrites (keep interfaces, change implementations)
- Schema alignment (nest/unnest fields)
- ID conversion utilities
- Time-series collection strategy clarification

**No changes needed to:** Business logic, service layers, or UI components (except removing hardcoded FARMER_ID).

---

**Report Generated:** January 23, 2026  
**Research Scope:** Complete codebase analysis  
**Methodology:** Grep searches, file inspection, schema documentation review
