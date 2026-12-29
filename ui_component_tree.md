# KisanMitra UI Component & Sub-Component Worktree

> [!NOTE]
> Live screenshot capture via Chrome DevTools paused because Chrome's remote debugging connection timed out (`Allow remote debugging?` approval needed in Chrome). This complete component/sub-component worktree maps every route, sub-view, tab, modal, card, and stylesheet across `Frontend/kisanmitra-app/src/` so you can plan UI polish immediately—and once remote debugging is allowed in Chrome, we can attach live screenshots directly to each screen section below.

---

## 1. Navigation & Screen Flow Overview

```mermaid
flowchart LR
    Root["/ (Landing)"] --> Login["/login (Phone -> OTP)"]
    Login -->|"Verify OTP"| Lang["/onboarding/language"]
    Login -->|"Continue as Guest"| Dash["/dashboard"]
    Lang --> Loc["/onboarding/location"]
    Loc --> Soil["/onboarding/soil"]
    Soil --> Size["/onboarding/size"]
    Size --> Crops["/onboarding/crops"]
    Crops --> Sum["/onboarding/summary"]
    Sum -->|"Confirm & Start"| Dash

    subgraph Shell["App Shell: Layout (Header + Sidebar + VoiceAgent)"]
        Dash --> Active["/active-crops"]
        Dash --> Alerts["/alerts"]
        Dash --> Fin["/finance"]
        Dash --> Cal["/farm-management/calendar"]
        Active -->|"Crop Advisory"| Farm["/farm-management/farming"]
        FM["/farm-management"] --> Cal
        FM --> Plan["/farm-management/planning"]
        FM --> Farm
        FM --> Post["/farm-management/post-harvest"]
        Plan -->|"Select Crop"| Farm
        Collab["/collaborative"] --> CreatePool["/collaborative/create-pool"]
        Collab -->|"Review Logistics"| Post
        Inv["/inventory"] -->|"Open Market Guide"| Post
        Schemes["/schemes"]
    end
```

---

## 2. Styling & Design-System Architecture (Why the UI Feels Inconsistent)

The app currently blends **4 separate styling sources**, which explains visual drift between Onboarding, Dashboard/Shell pages, Finance, and the Voice overlay:

| Layer | Source File | Key Palette / Tokens | Fonts | Used By |
| :--- | :--- | :--- | :--- | :--- |
| **Tailwind CDN Theme** | [index.html](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/index.html) | `primary: #608a5c`, `secondary: #dcb758`, `beige-main: #fcfbf7`, `beige-bg: #F5F2EA` | `Space Grotesk`, `Noto Sans`, `Manrope`, `Work Sans`, `Lexend`, `Plus Jakarta Sans`, `Material Symbols Outlined` | All `Onboarding/*.jsx` pages |
| **Global Shell Tokens** | [global.css](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/styles/global.css) | `--color-primary-green: #4CAF50`, `--color-bg-beige: #F5F5DC`, `--color-card-brown: #FFF8E1`, `--color-accent-ochre: #D9A54C` | `Inter`, system-ui | Dashboard, Farm Management, Collaborative, Inventory, Schemes, Alerts, Active Crops |
| **Layout Shell** | [layout.css](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/styles/layout.css) | Sticky `.main-header` (`60px`), slide-out `.sidebar` (`280px`), `.main-content` (`max-width: 1200px`) | Inherited | `Layout.jsx`, `Sidebar.jsx` |
| **Finance Inline Theme** | [Finance.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/Finance.jsx) | Hardcoded `COLORS`: `primary: #8FA892`, `bgLight: #FDFCF6`, `cardBeige: #F2EFE5` | Inherited | `Finance.jsx`, `AddTransactionModal.jsx` |
| **Voice Overlay Theme** | [voice-interface.css](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/components/VoiceInterface/styles/voice-interface.css) | `--ai-response-bg: #E8F5E9`, `--card-bg: #F0E68C`, `--success-green: #66BB6A`, bottom-sheet mobile / `600px` modal desktop | `Inter`, `Noto Sans Devanagari` | `VoiceInterface.jsx` & all voice cards |
| **Calendar Overrides** | [calendar.css](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/components/Calendar/calendar.css) | `.rbc-calendar`, `.rbc-toolbar`, `.rbc-today (#E8F5E9)`, `.calendar-compact` | `Inter` | `FarmingCalendar.jsx` |

> [!TIP]
> Unused template files [App.css](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/App.css) and [index.css](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/index.css) are left over from Vite scaffolding and not imported by [main.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/main.jsx) or [App.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/App.jsx). Also [src/pages/archive/Login.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/archive/Login.jsx) is archived/unused.

---

## 3. Master UI Worktree (Root -> Shell -> Pages -> Sub-Views -> Sub-Components)

```text
App.jsx (LanguageProvider -> OnboardingProvider -> BrowserRouter)
│
├── PUBLIC & ONBOARDING FLOW (No Layout Shell | Tailwind CDN + Material Symbols)
│   ├── / ............................ Landing.jsx
│   │   ├── Sticky Header ............ BackButton.jsx + nav anchors (#features, #how-it-works, #lifecycle, #about) + "Explore Beta" (/login)
│   │   ├── Hero Section ............. "Live across 5 states" badge + CTA buttons
│   │   ├── Challenges Grid .......... 6 problem cards
│   │   ├── Solution (#features) ..... 4 value-prop cards
│   │   ├── How It Works ............. 3-step cards
│   │   ├── Farm Lifecycle ........... 3 stage cards (Pre-Seeding / While Farming / Post-Harvest)
│   │   ├── Differentiation (#about) . 4 differentiator cards
│   │   └── Bottom CTA ............... "Join Waitlist" (/login) + "View Interactive Demo"
│   │
│   ├── /login ....................... Login.jsx [state: step = 'phone' | 'otp']
│   │   ├── Header & Banners ......... BackButton.jsx + debugInfo / success / error banners
│   │   ├── [step === 'phone'] ....... +91 10-digit input + "Send OTP" + "Continue as Guest" (/dashboard)
│   │   ├── [step === 'otp'] ......... 6-digit OTP input + "Verify & Login" (/onboarding/language) + "Change Number" + "Resend OTP"
│   │   └── Floating Action .......... Bottom-right static mic icon button
│   │
│   └── OnboardingGuard.jsx (redirects /onboarding/* -> /dashboard when localStorage 'kisanmitra_onboarding_completed' === 'true')
│       ├── /onboarding/language ... LanguageSelection.jsx -> BackButton.jsx + 3 language cards ('hi' | 'mr' | 'en') + mic prompt + Continue
│       ├── /onboarding/location ... LocationSetup.jsx -> BackButton.jsx + Detected Location table + Confirm / Change Manually + mic
│       ├── /onboarding/soil ....... SoilTypeSelection.jsx -> BackButton.jsx + "Step 2 of 4" progress + 6 soil cards + sticky Continue + mic
│       ├── /onboarding/size ....... FarmSizeInput.jsx -> BackButton.jsx + inline <style> mobile frame + number input + Bigha/Acre switch + Continue
│       ├── /onboarding/crops ...... CropSelection.jsx -> BackButton.jsx + Season tabs ('Kharif'|'Rabi'|'Zaid') + multi-select crop grid + Skip/Continue
│       └── /onboarding/summary .... OnboardingSummary.jsx -> BackButton.jsx + 5 summary cards + AI greeting bubble + "Confirm & Start"
│
└── PROTECTED APP SHELL (Layout.jsx -> layout.css + global.css)
    ├── Sticky Top Header (.main-header)
    │   ├── BackButton.jsx (navigates -1 or fallback '/dashboard')
    │   ├── Menu Trigger (<Menu />) -> opens Sidebar drawer
    │   └── Page Title (.header-title -> localized via getPageTitle(pathname))
    │
    ├── Sidebar.jsx (Slide-out Drawer | props: isOpen, onClose)
    │   ├── .sidebar-overlay (backdrop)
    │   ├── .sidebar-header (title + <X />)
    │   ├── .sidebar-nav -> 7 NavLinks:
    │   │   ├── /dashboard
    │   │   ├── /farm-management
    │   │   ├── /collaborative
    │   │   ├── /inventory
    │   │   ├── /finance
    │   │   ├── /schemes
    │   │   └── /alerts
    │   └── .sidebar-footer
    │
    ├── <main className="main-content"> -> <Outlet /> (All Authenticated Pages Below)
    │
    └── VoiceAgent.jsx [state: isOpen]
        ├── [!isOpen] FloatingMicButton.jsx (fixed bottom: 32px, right: 32px)
        └── [isOpen]  VoiceInterface.jsx (.voice-interface-overlay modal | voice-interface.css)
            ├── .top-bar (Close <X />, "KisanMitra", <User />)
            ├── [viewState === 'idle'] .......... IdleHome.jsx
            │                                     ├── .mic-btn-large ("Bolo, main sun raha hoon")
            │                                     └── 4x Chip (inline prompt suggestion tiles)
            ├── [viewState === 'listening'] ..... ListeningState.jsx
            │                                     ├── .mic-btn-active + 5 animated audio-wave bars
            │                                     ├── Cancel button
            │                                     └── "Stop Speaking" button (in VoiceInterface)
            └── [viewState === 'conversation'] .. ConversationView.jsx + bottom text/mic form
                ├── ContextIndicator.jsx ........ "Context Used" (<Brain />) + context bullet list
                ├── AudioPlayer.jsx ............. Play/Pause, progress scrubber, WAV/timer playback
                ├── TranscriptBox.jsx ........... Quoted transcript (<MessageCircle />)
                └── Dynamic Response Cards (dispatched by card_type / type):
                    ├── cards/CropCard.jsx .......... .smart-card + StatRow metrics + "View Full Details"
                    ├── cards/MarketPriceCard.jsx ... .voice-card + price/quintal + trend badge
                    ├── cards/SchemeCard.jsx ........ .voice-card + benefit amount + Eligibility/Details CTAs
                    ├── cards/FinanceCard.jsx ....... .voice-card + Income/Net Profit/Spent/Top Categories
                    ├── cards/StockCard.jsx ......... .voice-card + quantity/shelf-life/status/reasons
                    └── cards/ConfirmationCard.jsx .. .voice-card + pending DB write details + Yes/No buttons
```

---

## 4. Detailed Page-by-Page Breakdown & Sub-Page Worktrees

### 4.1 Dashboard (`/dashboard`)
- **File:** [Dashboard.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/Dashboard.jsx)
- **Hierarchy:**
  - Welcome header (`"Namaste, Ramesh"`) + **Weather Widget** (Temp, Condition, Chance of Rain, Location)
  - Responsive 2-column Card Grid:
    - **Active Crops Card** (links to `/active-crops`) -> inline **`CropRow`** list
    - **Mandi Prices Card** -> HTML table of inline **`PriceRow`** rows with trend pills (`up`/`down`/`neutral`)
    - **Financial Overview Card** (links to `/finance`) -> `"This Month"` `<select>` + 2 inline **`FinanceCard`** boxes (`Total Revenue`, `Total Expenses`)
    - **Priority Alerts Card** (links to `/alerts`) -> unread badge + inline **`AlertRow`** list (`critical`/`warning`/info)
  - **Calendar Widget:** `<FarmingCalendar compact={true} />` -> [FarmingCalendar.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/components/Calendar/FarmingCalendar.jsx) (`agenda`/`day` views, `CustomToolbar`, `EventComponent`, `"Open Calendar & Tasks"` button)

### 4.2 Active Crops (`/active-crops`)
- **File:** [ActiveCrops.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/ActiveCrops.jsx)
- **State Toggles:** `showFilters` (collapsible filter strip), `activeFilter` (`All` | `Healthy` | `Needs Attention` | `Thirsty`)
- **Hierarchy:**
  - Page Header -> `"Filter"` toggle button + `"Add New Crop"` button (`/farm-management/planning`)
  - Collapsible Filter Bar (`showFilters`)
  - Grid of inline **`CropCard`** components -> Crop Photo Header + Acreage + Status Pill -> Growth Stage Progress Bar -> Health & Care Box -> Action Row (`Log Water`, `Log Fertilizer`, `Next Stage ->`) -> Footer CTAs (`Details`, `Crop Advisory` -> `/farm-management/farming?crop=...`)

### 4.3 Priority Alerts (`/alerts`)
- **File:** [PriorityAlerts.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/PriorityAlerts.jsx)
- **State Toggles:** `filter` (`all` | `weather` | `pests` | `mandi prices`), `searchText`
- **Hierarchy:**
  - Header -> Search Input + `"Mark All Read"` button
  - Category Filter Pills
  - Grid of inline **`AlertCard`** components -> Left accent border (`critical`/`warning`/`info`) + Icon + Tag Pill + Title/Desc + `"Mark Read"` & Dismiss `<X />` buttons

### 4.4 Farm Management Hub & Lifecycle Stages (`/farm-management/*`)
1. **Hub** (`/farm-management` -> [FarmManagement.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/FarmManagement.jsx)):
   - 4 inline **`StageCard`** tiles linking to Calendar, Pre-Seeding Planning, Farming Stage, Post-Harvest.
2. **Calendar & Tasks** (`/farm-management/calendar` -> [FarmingCalendarPage.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/FarmingCalendarPage.jsx)):
   - Back button + `<FarmingCalendar compact={false} />` (`react-big-calendar` in `month`/`week`/`day`/`agenda` views + `EventComponent` + `CustomToolbar`).
3. **Planning Stage** (`/farm-management/planning` -> [PlanningStage.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/PlanningStage.jsx)) — **2 Sub-Views (`step = 1 | 2`):**
   - `step === 1`: Farm Size / Unit + Soil Type + Season form (`"Find Best Crops"`)
   - `step === 2`: `<MapComponent />` ([MapComponent.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/components/MapComponent.jsx) with `RecenterMap` + Leaflet tile/marker/popup) + Soil/Weather Summary Card + inline **`CropCard`** recommendations (`"Select {crop}"` -> `/farm-management/farming?crop=...`)
4. **Farming Stage** (`/farm-management/farming` -> [FarmingStage.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/FarmingStage.jsx)) — **3 Tabs (`activeTab`):**
   - Top Controls: Crop `<select>` + Growth Stage `<select>` + Tab Pill Bar
   - `activeTab === 'doctor'` -> inline **`CropDoctorSection`** (Upload Dropzone <-> Image Preview + Spinner / Disease Diagnosis Result + `"Analyze Another"`)
   - `activeTab === 'irrigation'` -> inline **`IrrigationSection`** (Watering Advice Card + Current Weather Context 3-row card)
   - `activeTab === 'inputs'` -> inline **`InputOptimizerSection`** + inline **`InputCard`** list (Fertilizer/Chemical + Organic Alternative + `"Add to Stock"`)
5. **Post-Harvest Stage** (`/farm-management/post-harvest` -> [PostHarvestStage.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/PostHarvestStage.jsx)) — **2 Tabs + 2 Form/Result States:**
   - `activeTab === 'market'`:
     - `analysisDone === false`: Crop + Quintals form (`"Analyze Market"`)
     - `analysisDone === true`: Storage Banner + Best Choice Mandi Card + Alternative Mandis List + `"Analyze Another Crop"` reset
   - `activeTab === 'residuals'`: `"Wheat Straw (Bhusa)"` card + Bio-fuel Plant / Mulching option sub-cards

### 4.5 Collaborative Farming (`/collaborative` & `/collaborative/create-pool`)

```text
CollaborativeFarming.jsx [activeTab: 'equipment' | 'land']
│
├── TAB 1: Equipment Rental [bookingStage: 'search' | 'details']
│   ├── [bookingStage === 'search'] -> inline EquipmentRentalSection
│   │   ├── Hero Banner + <MapComponent /> (with "Show Weather Overlay" visual switch)
│   │   ├── "Available Nearby" -> inline EquipmentCard list
│   │   └── "Rental Requests" lifecycle list (Approve / Start Rental / Complete / Cancel)
│   │
│   └── [bookingStage === 'details'] -> EquipmentRentalDetails.jsx
│       ├── Equipment Hero Card + Verified Badge + Specs Grid
│       ├── Proximity Card -> <MapComponent />
│       └── Sticky Booking Form (Start/End date pickers, Payment Method, Cost breakdown, "Confirm Booking", "Request via Voice")
│
├── MODAL OVERLAY [showConfirmation === true]: RentalConfirmation.jsx
│   └── Fixed modal overlay (Equipment summary tiles, duration/total, animated mic visual, Cancel / Confirm)
│
├── TAB 2: Land Pooling [poolingStage: 'overview' | 'list' | 'details' | 'dashboard']
│   ├── ['overview']  -> LandPoolingOverview.jsx (Active Pool CTA, Collective Strength card, 2 benefit cards, Join CTA)
│   ├── ['list']      -> LandPoolingList.jsx (collapsible filters, <MapComponent />, inline PoolCard grid, "Create Group")
│   ├── ['details']   -> LandPoolDetails.jsx (hero banner, 3x inline StatBox, <MapComponent />, sticky Join Panel, inline DocumentItem list)
│   └── ['dashboard'] -> ActivePoolDashboard.jsx (5-step progress stepper, 3 summary tiles, "Advance Stage", collapsible Live Bids card, Recent Activity, Pool Summary)
│
└── ROUTE /collaborative/create-pool -> CollaborativeCreatePool.jsx
    └── Back button + "Create Land Pool" card form (req_type, land_size, crop_pref, Create/Cancel)
```

- Component files: [CollaborativeFarming.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/CollaborativeFarming.jsx), [EquipmentRentalDetails.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/components/EquipmentRentalDetails.jsx), [RentalConfirmation.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/components/RentalConfirmation.jsx), [LandPoolingOverview.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/components/LandPoolingOverview.jsx), [LandPoolingList.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/components/LandPoolingList.jsx), [LandPoolDetails.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/components/LandPoolDetails.jsx), [ActivePoolDashboard.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/components/ActivePoolDashboard.jsx), [CollaborativeCreatePool.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/CollaborativeCreatePool.jsx)

### 4.6 Inventory (`/inventory`)
- **File:** [Inventory.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/Inventory.jsx)
- **4 Sub-Views (`view = 'dashboard' | 'fertilizers' | 'harvest' | 'category'`):**
  - `'dashboard'`: Header (`"View History"`, `"Add Item"`) -> 5 inline **`CategoryCard`** tiles -> Critical Alerts grid (low stock & harvest shelf-life alerts)
  - `'fertilizers'` / `'category'`: Category header + inline **`FertilizerItem`** rows (`"Used"` / `"Add"`)
  - `'harvest'`: Post-Harvest Insight banner (`"Open Market Guide"` -> `/farm-management/post-harvest`) + inline **`HarvestItem`** cards (`"Details"`, `"Sell"`)
- **4 Modal Overlays:**
  1. `showAddModal`: `"Add Inventory Item"` form modal
  2. `adjustModal` (`use` | `restock`): Quantity adjustment modal
  3. `showHistoryModal`: `"Inventory History"` log modal
  4. `showDetailsModal`: Harvest/Item details modal

### 4.7 Finance (`/finance`)
- **Files:** [Finance.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/Finance.jsx), [AddTransactionModal.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/components/Finance/AddTransactionModal.jsx)
- **4 Sub-Views (`view = 'overview' | 'crop-profit' | 'expenses' | 'insights'`):**
  - `'overview'`: Month selector + `"AI Insights"` + `"Add Transaction"` -> 3 inline **`SummaryCard`** cards -> Cash Flow Bar Chart -> 2 inline **`NavBigButton`** cards (`Crop-wise Profit`, `View Expenses`)
  - `'crop-profit'`: `"Export Report"` CSV button + Crop Performance Cards (`"View Expense Details"`)
  - `'expenses'`: Total Expenses card -> inline **`ExpenseCategory`** grid -> inline **`TransactionRow`** list
  - `'insights'`: Data Source indicator -> 2 highlight insight cards -> Smart Recommendations grid of inline **`RecommendationCard`** components
- **Modal Overlay (`isModalOpen`):** `<AddTransactionModal />` (Expense/Income toggle, Title, Amount, Date, Category `<select>`)

### 4.8 Government Schemes (`/schemes`)
- **File:** [GovernmentSchemes.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/GovernmentSchemes.jsx)
- **Hierarchy:**
  - Hero Banner (`"Check Eligibility"` scrolls to `#scheme-list`)
  - Filter Chips Bar (`All Schemes`, `Crop Based`, `Location Based`, `Subsidy`, `Insurance`, `Equipment`)
  - Conditional `"Recommended for You"` Featured Card (only when `activeFilter === "All Schemes"`)
  - `#scheme-list` Grid -> inline **`SchemeCard`** components + inline `<Tractor />` SVG

---

## 5. High-Priority UI/UX Findings to Address When Redesigning

> [!IMPORTANT]
> These items were verified directly in the component source while building the tree:

1. **Runtime Crash Risk in Finance Expenses Sub-View:** [Finance.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/Finance.jsx#L409) calls `resolveCategoryIcon(item.icon)` inside `renderExpenses`, but `resolveCategoryIcon` is not defined or imported in `Finance.jsx`. Opening the **View Expenses** sub-view when `expenseCategoryCards` is non-empty will throw a `ReferenceError`.
2. **Broken `/voice` Navigation & Floating Mic Collision:** [CollaborativeFarming.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/CollaborativeFarming.jsx#L350-L369), `EquipmentRentalDetails.jsx`, `LandPoolDetails.jsx`, and `ActivePoolDashboard.jsx` trigger `navigate('/voice')`, even though [App.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/App.jsx) defines no `/voice` route (`*` redirects back to `/`). In addition, `CollaborativeFarming.jsx`'s fixed `"Voice Assist"` button (`bottom: 30px; right: 30px`) overlaps `Layout.jsx`'s global `<FloatingMicButton />` (`bottom: 32px; right: 32px`).
3. **Fragmented Design Tokens & Inline Styles:** Onboarding pages rely on Tailwind CDN tokens (`#608a5c` / `#F5F2EA` / `Space Grotesk`), Shell pages use `global.css` CSS variables (`#4CAF50` / `#F5F5DC` / `#FFF8E1`) mixed heavily with inline style objects, `Finance.jsx` hardcodes its own `COLORS` map (`#8FA892` / `#FDFCF6`), and `VoiceInterface` uses `voice-interface.css` (`#F0E68C` / `#66BB6A`). Unifying these into shared design tokens/components will immediately tighten the visual feel.
4. **Duplicated Card Component Names:** Separate unrelated `CropCard`, `FinanceCard`, and `SchemeCard` components exist both in `VoiceInterface/cards/` and as page-local inline functions (`ActiveCrops.jsx`, `PlanningStage.jsx`, `Dashboard.jsx`, `GovernmentSchemes.jsx`). Extracting shared primitives with consistent card geometry will eliminate visual mismatch across pages.
5. **Hardcoded Display Identity Strings:** [Dashboard.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/Dashboard.jsx#L71) displays `"Namaste, Ramesh"` statically, and [Finance.jsx](file:///c:/Users/bhavv/OneDrive/Desktop/Dravvya%284th%20Sem%29/Hackathons/RAD/HackVision_KisaanMitra/Frontend/kisanmitra-app/src/pages/Finance.jsx#L26) still uses `const FARMER_ID = "F001"` instead of `getActiveFarmerId()`.
