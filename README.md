# KisaanMitra

**Voice-first farming companion for Indian farmers** — crop planning, leaf disease diagnosis, weather-aware guidance, APMC mandi comparison, Bahi-Khata cash ledger, inventory tracking, government schemes, and collaborative equipment/land pooling across **English, Hindi, and Marathi**.

---

## Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 7, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, Framer Motion, Recharts, `cmdk`, `sonner`, Leaflet, `react-big-calendar`, `lucide-react` |
| **Backend** | Python 3.12, FastAPI, Uvicorn, Pydantic |
| **Database** | MongoDB (PyMongo sync + Motor async) |
| **Voice & AI** | Groq Llama classifier, Whisper STT, Argos Translate, LangGraph flow, ChromaDB vector store, two-turn confirmation gate before database writes |
| **External APIs** | OpenWeatherMap, Mandi / APMC data, Geoapify, IPInfo, Twilio Verify OTP |

---

## Live Repository Structure

```text
HackVision_KisaanMitra/
├── Backend/
│   ├── api/
│   │   ├── main.py              # FastAPI entry point (/api/v1/*)
│   │   ├── config.py            # Settings & environment loading
│   │   ├── dependencies.py      # Sync MongoDB client & current user dependency
│   │   └── routers/             # 12 route modules:
│   │                            #   alerts, auth, calendar, collaborative, crops,
│   │                            #   dashboard, farm_management, financial,
│   │                            #   gov_schemes, inventory, onboarding, voice_agent
│   ├── Alerts/                  # Alert generation & transition rules
│   ├── auth/                    # Twilio OTP + JWT helpers
│   ├── chroma_db/               # Local ChromaDB SQLite vector storage
│   ├── Collaborative_Farming/   # Equipment rental & land-pool state machines
│   ├── database/                # Connection, models, seeds, utilities
│   ├── Farm_management/         # Planning_stage, Farming_stage, Post_Harvest_stage
│   ├── Financial_tracking/      # Income/expense ledger & summaries
│   ├── Gov_Schemes/             # Central & state scheme matching
│   ├── Inventory/               # Seeds, inputs, stored harvest & shelf life
│   ├── Voice_agent/             # Core voice pipeline (core, input_processing,
│   │                            #   retrieval, reasoning, memory, connectors,
│   │                            #   cards, explain, schemas, actions, output_processing)
│   ├── tests/                   # State machine, router, voice & feature test scripts
│   ├── env_loader.py            # Centralized .env loader
│   ├── state_machine.py         # Shared TransitionTable helper
│   ├── requirements.txt
│   ├── docs/                    # Backend internal docs
│   └── archive/                 # Archived legacy backend modules
├── Frontend/
│   ├── kisanmitra-app/          # Primary Vite + React application
│   │   ├── index.html           # Bricolage Grotesque, Martian Mono & Mukta fonts
│   │   ├── vite.config.js       # React + Tailwind v4 plugin + /api proxy -> :8000
│   │   └── src/
│   │       ├── App.jsx          # Router & global Toaster
│   │       ├── main.jsx         # Entry point importing styles/krishi-os.css
│   │       ├── styles/
│   │       │   ├── krishi-os.css # Sky -> crop surface -> black-loam tokens & layout
│   │       │   └── global.css    # Compatibility stub
│   │       ├── context/         # LanguageContext, OnboardingContext
│   │       ├── utils/           # apiClient.js, cn.js, formatters.js, translations.js (en/hi/mr)
│   │       ├── components/
│   │       │   ├── krishi/      # DockGlyph, BotanicalGlyph, FieldParcelMap, ContourDivider,
│   │       │   │                #   CycleTicks, WeatherHorizon, ConfirmSheet
│   │       │   ├── Calendar/    # FarmingCalendar + harmonized calendar.css
│   │       │   ├── Finance/     # AddTransactionModal
│   │       │   ├── VoiceInterface/ # Voice overlay, idle chips, cards & styles
│   │       │   ├── ui/          # CommandPalette, AnimatedTabs, motion primitives
│   │       │   └── Layout.jsx, Sidebar.jsx, VoiceAgent.jsx, collaborative details
│   │       └── pages/           # Dashboard, FarmManagement, ActiveCrops, PlanningStage,
│   │                            #   FarmingStage, PostHarvestStage, FarmingCalendarPage,
│   │                            #   Finance, Inventory, CollaborativeFarming,
│   │                            #   CollaborativeCreatePool, GovernmentSchemes, PriorityAlerts,
│   │                            #   Onboarding/, DesignPrototype (temporary lab at /prototype)
│   └── archive/                 # Archived Stitch refs & unused screen folders
├── scripts/                     # launch_all.bat, start_backend.bat, stop_all_services.bat, insert_mock_data.bat
├── docs/                        # Archived project documentation
├── archive/                     # Archived root scripts & legacy assets
├── run.bat                      # One-step Windows launcher
└── ui_component_tree.md         # Route & component visual inventory
```

---

## Frontend UI Architecture

- **Desktop (`>= 900px`):** Viewport-fixed floating black-loam sidebar dock (`58px` collapsed → `222px` on hover/focus) with custom single-weight `DockGlyph` icons, gliding `framer-motion` active indicator, and field-brass voice trigger.
- **Mobile (`< 900px`):** Floating bottom voice dock capsule anchored for thumb reach.
- **Visual System:** Weather-reactive daylight sky (`clear`, `monsoon`, `heatwave`) → open standing-crop surface with surveyed polygon `FieldParcelMap`, animated `BotanicalGlyph` silhouettes, and `CycleTicks` → 3-layer topographic ridge → carved black-loam subterranean plate holding the Bahi-Khata cash drum and APMC mandi rates.
- **Typography:** `Bricolage Grotesque` + `Mukta` for readable Latin/Devanagari copy; `Martian Mono` strictly for tabular numbers (`°C`, `₹`, days, percentages).
- **Internationalization:** Complete `en`, `hi`, and `mr` (Marathi) dictionaries in `src/utils/translations.js`, wired via `LanguageContext`.

---

## Running Locally

### Option 1 — Quick Launch (Windows)
```powershell
.\run.bat
```

### Option 2 — Manual Development Servers

**Backend (FastAPI on `:8000`):**
```powershell
python -m uvicorn Backend.api.main:app --host 127.0.0.1 --port 8000
```

**Frontend (Vite on `:5173`, proxies `/api` → `:8000`):**
```powershell
cd Frontend/kisanmitra-app
npm install
npm run dev
```

### Verification Commands
```powershell
# Frontend lint & production build
cd Frontend/kisanmitra-app
npm run lint
npm run build

# Backend state-machine tests
pytest Backend/tests/test_state_machines.py
```

---

## Key Frontend Routes

| Route | Component | Purpose |
|---|---|---|
| `/` | `Onboarding/Landing` | Public entry page |
| `/login` | `Onboarding/Login` | OTP login (auth hardening deferred) |
| `/onboarding/*` | `Onboarding/*` | Language, location, soil, size, crops, summary |
| `/dashboard` | `Dashboard` | Field map, weather horizon, alerts, standing crops, cash drum & mandi rates |
| `/farm-management` | `FarmManagement` | Lifecycle hub (`Planning`, `Farming`, `Post-Harvest`, `Calendar`) |
| `/active-crops` | `ActiveCrops` | Crop care logs & stage advancement with confirmation sheet |
| `/finance` | `Finance` | Bahi-Khata income/expense ledger & Recharts analytics |
| `/inventory` | `Inventory` | Seeds, inputs & stored harvest tracking |
| `/collaborative` | `CollaborativeFarming` | Equipment rentals & village land pools |
| `/schemes` | `GovernmentSchemes` | Central & state subsidy discovery |
| `/alerts` | `PriorityAlerts` | Weather, pest & mandi sonar alerts |

---

## Known Limitations (Tracked)

- **Authentication hardening deferred:** `Backend/api/dependencies.py` currently supplies a demo farmer dependency for local development.
- **VisionEngine fallback:** Local disease detection falls back cleanly when TensorFlow/Keras weights are unavailable.
- **Mandi feed:** When live APMC rows are empty, the dashboard guides users straight to Post-Harvest planning instead of showing fake rates.
