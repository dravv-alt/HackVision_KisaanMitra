"""
Comprehensive Database Seeding Script for KisaanMitra
=====================================================
Plan A: Clear existing data + Insert fresh demo data
Populates all 28 collections with realistic demo data.

Usage:
    python seed_all_data.py
    
Collections populated:
- Standard: farmers, crops_master, schemes_master, disease_master, mandi_masters,
            farmer_crops, inventory_items, equipment_listings, land_pool_requests, buyer_listings
- Time-Series: sessions, cards, crop_stage_logs, tasks_calendar, inventory_logs,
               finance_transactions, mandi_prices_cache, weather_data, alerts_notifications,
               crop_doctor_reports, equipment_rentals, scheme_applications, audit_logs
- Aggregated: finance_summary
- State: alerts_current_state, rentals_current_state, applications_current_state
"""

from pymongo import MongoClient
from bson import ObjectId
from datetime import datetime, timedelta
import random
import sys

# ============================================================================
# CONFIGURATION
# ============================================================================
MONGO_URI = "mongodb://localhost:27017"
DB_NAME = "KisaanMitra"

print("=" * 70)
print("🌾 KisaanMitra Database Seeding Script")
print("=" * 70)
print(f"📡 Connecting to: {MONGO_URI}")
print(f"🗄️  Database: {DB_NAME}")
print(f"⚠️  Mode: Plan A (Clear existing + Insert fresh)")
print("=" * 70)

try:
    client = MongoClient(MONGO_URI)
    db = client[DB_NAME]
    # Test connection
    client.admin.command('ping')
    print("✅ Connected to MongoDB successfully!\n")
except Exception as e:
    print(f"❌ Failed to connect to MongoDB: {e}")
    sys.exit(1)

# ============================================================================
# HELPER FUNCTIONS
# ============================================================================
def clear_collection(name: str):
    """Clear a collection (works for both standard and time-series)."""
    try:
        db[name].delete_many({})
        print(f"   🗑️  Cleared {name}")
    except Exception as e:
        print(f"   ⚠️  Could not clear {name}: {e}")

def insert_many_safe(collection_name: str, data: list):
    """Insert documents with error handling."""
    if not data:
        return 0
    try:
        result = db[collection_name].insert_many(data)
        return len(result.inserted_ids)
    except Exception as e:
        print(f"   ⚠️  Error inserting into {collection_name}: {e}")
        return 0

# ============================================================================
# CLEAR ALL COLLECTIONS (Plan A)
# ============================================================================
print("\n📋 Step 1: Clearing existing data...")
collections_to_clear = [
    # Standard collections
    "farmers", "crops_master", "schemes_master", "disease_master", "mandi_masters",
    "farmer_crops", "inventory_items", "equipment_listings", "land_pool_requests", 
    "buyer_listings", "users", "finance_summary",
    # State collections (for dual-storage pattern)
    "alerts_current_state", "rentals_current_state", "applications_current_state",
    # Time-series collections
    "sessions", "cards", "crop_stage_logs", "tasks_calendar", "inventory_logs",
    "finance_transactions", "mandi_prices_cache", "weather_data", "alerts_notifications",
    "crop_doctor_reports", "equipment_rentals", "scheme_applications", "audit_logs",
    # Counter for sequences
    "counters"
]

for coll in collections_to_clear:
    clear_collection(coll)

print("   ✅ All collections cleared!\n")

# ============================================================================
# SEED DATA
# ============================================================================
NOW = datetime.utcnow()
YESTERDAY = NOW - timedelta(days=1)
WEEK_AGO = NOW - timedelta(days=7)
MONTH_AGO = NOW - timedelta(days=30)

# Store ObjectIds for references
FARMER_IDS = {}
CROP_IDS = {}
SCHEME_IDS = {}
MANDI_IDS = {}
INVENTORY_IDS = {}
EQUIPMENT_IDS = {}

# ============================================================================
# 1. SEED USERS
# ============================================================================
print("👤 Seeding Users...")
users_data = [
    {
        "_id": ObjectId(),
        "phone": "+919876543210",
        "passwordHash": "hashed_password_placeholder",
        "role": "farmer",
        "createdAt": MONTH_AGO,
        "lastActive": NOW
    },
    {
        "_id": ObjectId(),
        "phone": "+919876543211",
        "passwordHash": "hashed_password_placeholder",
        "role": "farmer",
        "createdAt": MONTH_AGO,
        "lastActive": YESTERDAY
    },
    {
        "_id": ObjectId(),
        "phone": "+919876543212",
        "passwordHash": "hashed_password_placeholder",
        "role": "farmer",
        "createdAt": WEEK_AGO,
        "lastActive": NOW
    }
]
USER_IDS = {f"U{i+1:03d}": users_data[i]["_id"] for i in range(len(users_data))}
count = insert_many_safe("users", users_data)
print(f"   ✅ Inserted {count} users\n")

# ============================================================================
# 2. SEED FARMERS
# ============================================================================
print("👨‍🌾 Seeding Farmers...")
farmers_data = [
    {
        "_id": "F001",  # Using string ID for easier reference
        "userId": USER_IDS["U001"],
        "name": "Ramesh Kumar",
        "language": "hi",
        "location": {
            "state": "Maharashtra",
            "district": "Pune",
            "village": "Shikrapur",
            "lat": 18.6892,
            "lon": 74.1308
        },
        "soilType": "black",
        "landSizeAcres": 15.0,
        "setupCompleted": True,
        "createdAt": MONTH_AGO,
        "updatedAt": NOW
    },
    {
        "_id": "F002",
        "userId": USER_IDS["U002"],
        "name": "Priya Devi",
        "language": "hi",
        "location": {
            "state": "Maharashtra",
            "district": "Nashik",
            "village": "Sinnar",
            "lat": 19.8489,
            "lon": 73.9967
        },
        "soilType": "alluvial",
        "landSizeAcres": 8.0,
        "setupCompleted": True,
        "createdAt": MONTH_AGO,
        "updatedAt": YESTERDAY
    },
    {
        "_id": "F003",
        "userId": USER_IDS["U003"],
        "name": "Suresh Patil",
        "language": "mr",
        "location": {
            "state": "Maharashtra",
            "district": "Ahmednagar",
            "village": "Rahuri",
            "lat": 19.3900,
            "lon": 74.6500
        },
        "soilType": "red",
        "landSizeAcres": 12.0,
        "setupCompleted": True,
        "createdAt": WEEK_AGO,
        "updatedAt": NOW
    }
]
FARMER_IDS = {f["_id"]: f["_id"] for f in farmers_data}
count = insert_many_safe("farmers", farmers_data)
print(f"   ✅ Inserted {count} farmers\n")

# ============================================================================
# 3. SEED CROPS MASTER
# ============================================================================
print("🌾 Seeding Crops Master (Encyclopedia)...")
crops_master_data = [
    {
        "_id": ObjectId(),
        "cropKey": "wheat",
        "localNames": {"hi": "गेहूं", "mr": "गहू", "en": "Wheat"},
        "suitableSoils": ["black", "alluvial", "loamy"],
        "season": "rabi",
        "maturityDays": 120,
        "waterRequirement": "medium",
        "requirements": {
            "avgRainfallMm": 75,
            "temperatureRange": {"min": 10, "max": 25},
            "fertilizer": "NPK 12:32:16"
        },
        "avgYieldPerAcre": 18,  # quintals
        "marketDemandTrend": "high",
        "commonDiseases": ["yellow_rust", "powdery_mildew", "aphid_attack"]
    },
    {
        "_id": ObjectId(),
        "cropKey": "rice",
        "localNames": {"hi": "चावल", "mr": "तांदूळ", "en": "Rice"},
        "suitableSoils": ["alluvial", "clay", "loamy"],
        "season": "kharif",
        "maturityDays": 130,
        "waterRequirement": "high",
        "requirements": {
            "avgRainfallMm": 150,
            "temperatureRange": {"min": 20, "max": 35},
            "fertilizer": "Urea, DAP"
        },
        "avgYieldPerAcre": 22,
        "marketDemandTrend": "very_high",
        "commonDiseases": ["blast", "brown_spot", "bacterial_leaf_blight"]
    },
    {
        "_id": ObjectId(),
        "cropKey": "cotton",
        "localNames": {"hi": "कपास", "mr": "कापूस", "en": "Cotton"},
        "suitableSoils": ["black", "alluvial"],
        "season": "kharif",
        "maturityDays": 180,
        "waterRequirement": "medium",
        "requirements": {
            "avgRainfallMm": 100,
            "temperatureRange": {"min": 21, "max": 35},
            "fertilizer": "NPK with micronutrients"
        },
        "avgYieldPerAcre": 8,
        "marketDemandTrend": "high",
        "commonDiseases": ["pink_bollworm", "whitefly", "leaf_curl"]
    },
    {
        "_id": ObjectId(),
        "cropKey": "sugarcane",
        "localNames": {"hi": "गन्ना", "mr": "ऊस", "en": "Sugarcane"},
        "suitableSoils": ["alluvial", "loamy", "black"],
        "season": "annual",
        "maturityDays": 365,
        "waterRequirement": "very_high",
        "requirements": {
            "avgRainfallMm": 200,
            "temperatureRange": {"min": 20, "max": 35},
            "fertilizer": "Heavy NPK"
        },
        "avgYieldPerAcre": 350,
        "marketDemandTrend": "high",
        "commonDiseases": ["red_rot", "smut", "grassy_shoot"]
    },
    {
        "_id": ObjectId(),
        "cropKey": "onion",
        "localNames": {"hi": "प्याज", "mr": "कांदा", "en": "Onion"},
        "suitableSoils": ["black", "alluvial", "loamy"],
        "season": "rabi",
        "maturityDays": 120,
        "waterRequirement": "medium",
        "requirements": {
            "avgRainfallMm": 60,
            "temperatureRange": {"min": 15, "max": 30},
            "fertilizer": "Potash, Phosphorus"
        },
        "avgYieldPerAcre": 100,
        "marketDemandTrend": "very_high",
        "commonDiseases": ["purple_blotch", "thrips", "downy_mildew"]
    },
    {
        "_id": ObjectId(),
        "cropKey": "tomato",
        "localNames": {"hi": "टमाटर", "mr": "टोमॅटो", "en": "Tomato"},
        "suitableSoils": ["loamy", "sandy", "alluvial"],
        "season": "rabi",
        "maturityDays": 75,
        "waterRequirement": "medium",
        "requirements": {
            "avgRainfallMm": 50,
            "temperatureRange": {"min": 15, "max": 30},
            "fertilizer": "NPK balanced"
        },
        "avgYieldPerAcre": 150,
        "marketDemandTrend": "high",
        "commonDiseases": ["leaf_curl", "fruit_borer", "early_blight"]
    },
    {
        "_id": ObjectId(),
        "cropKey": "potato",
        "localNames": {"hi": "आलू", "mr": "बटाटा", "en": "Potato"},
        "suitableSoils": ["alluvial", "sandy", "loamy"],
        "season": "rabi",
        "maturityDays": 100,
        "waterRequirement": "medium",
        "requirements": {
            "avgRainfallMm": 80,
            "temperatureRange": {"min": 10, "max": 25},
            "fertilizer": "High Potash"
        },
        "avgYieldPerAcre": 120,
        "marketDemandTrend": "high",
        "commonDiseases": ["late_blight", "early_blight", "black_scurf"]
    },
    {
        "_id": ObjectId(),
        "cropKey": "mustard",
        "localNames": {"hi": "सरसों", "mr": "मोहरी", "en": "Mustard"},
        "suitableSoils": ["alluvial", "loamy", "black"],
        "season": "rabi",
        "maturityDays": 110,
        "waterRequirement": "low",
        "requirements": {
            "avgRainfallMm": 40,
            "temperatureRange": {"min": 10, "max": 25},
            "fertilizer": "Sulphur, NPK"
        },
        "avgYieldPerAcre": 8,
        "marketDemandTrend": "medium",
        "commonDiseases": ["white_rust", "aphids", "alternaria_blight"]
    },
    {
        "_id": ObjectId(),
        "cropKey": "chickpea",
        "localNames": {"hi": "चना", "mr": "हरभरा", "en": "Chickpea"},
        "suitableSoils": ["black", "loamy", "sandy"],
        "season": "rabi",
        "maturityDays": 100,
        "waterRequirement": "low",
        "requirements": {
            "avgRainfallMm": 35,
            "temperatureRange": {"min": 15, "max": 30},
            "fertilizer": "Phosphorus rich"
        },
        "avgYieldPerAcre": 10,
        "marketDemandTrend": "high",
        "commonDiseases": ["wilt", "blight", "pod_borer"]
    },
    {
        "_id": ObjectId(),
        "cropKey": "soybean",
        "localNames": {"hi": "सोयाबीन", "mr": "सोयाबीन", "en": "Soybean"},
        "suitableSoils": ["black", "alluvial", "loamy"],
        "season": "kharif",
        "maturityDays": 100,
        "waterRequirement": "medium",
        "requirements": {
            "avgRainfallMm": 100,
            "temperatureRange": {"min": 20, "max": 35},
            "fertilizer": "Rhizobium culture"
        },
        "avgYieldPerAcre": 12,
        "marketDemandTrend": "high",
        "commonDiseases": ["rust", "pod_blight", "yellow_mosaic"]
    }
]
CROP_IDS = {c["cropKey"]: c["_id"] for c in crops_master_data}
count = insert_many_safe("crops_master", crops_master_data)
print(f"   ✅ Inserted {count} crops\n")

# ============================================================================
# 4. SEED SCHEMES MASTER
# ============================================================================
print("🏛️ Seeding Government Schemes...")
schemes_master_data = [
    {
        "_id": ObjectId(),
        "schemeKey": "pm_kisan",
        "schemeName": "PM-KISAN Samman Nidhi",
        "localizedNames": {
            "hi": "पीएम-किसान सम्मान निधि",
            "mr": "पीएम-किसान सन्मान निधी",
            "en": "PM-KISAN Samman Nidhi"
        },
        "description": "Direct income support of ₹6,000/year to farmer families in 3 equal installments",
        "benefits": "₹6,000 per year (₹2,000 every 4 months)",
        "eligibilityRules": {
            "minLandSizeAcres": 0,
            "maxLandSizeAcres": 1000,
            "soilTypes": [],
            "crops": [],
            "states": []
        },
        "requiredDocuments": ["Aadhar Card", "Land Records", "Bank Account"],
        "deadline": NOW + timedelta(days=90),
        "applicationUrl": "https://pmkisan.gov.in",
        "category": "subsidy",
        "isActive": True
    },
    {
        "_id": ObjectId(),
        "schemeKey": "soil_health_card",
        "schemeName": "Soil Health Card Scheme",
        "localizedNames": {
            "hi": "मृदा स्वास्थ्य कार्ड योजना",
            "mr": "माती आरोग्य कार्ड योजना",
            "en": "Soil Health Card Scheme"
        },
        "description": "Free soil testing and personalized fertilizer recommendations",
        "benefits": "Free soil analysis, custom fertilizer plan, improved yields",
        "eligibilityRules": {
            "minLandSizeAcres": 0,
            "maxLandSizeAcres": 1000,
            "soilTypes": [],
            "crops": [],
            "states": []
        },
        "requiredDocuments": ["Land ownership proof", "Aadhar Card"],
        "deadline": NOW + timedelta(days=180),
        "applicationUrl": "https://soilhealth.dac.gov.in",
        "category": "soil",
        "isActive": True
    },
    {
        "_id": ObjectId(),
        "schemeKey": "pmfby",
        "schemeName": "Pradhan Mantri Fasal Bima Yojana",
        "localizedNames": {
            "hi": "प्रधानमंत्री फसल बीमा योजना",
            "mr": "प्रधानमंत्री पीक विमा योजना",
            "en": "PM Crop Insurance Scheme"
        },
        "description": "Crop insurance at subsidized premiums (2% for Kharif, 1.5% for Rabi)",
        "benefits": "Insurance coverage against crop loss due to natural calamities",
        "eligibilityRules": {
            "minLandSizeAcres": 0,
            "maxLandSizeAcres": 1000,
            "soilTypes": [],
            "crops": [],
            "states": []
        },
        "requiredDocuments": ["Land records", "Crop sowing details", "Bank account", "Aadhar"],
        "deadline": NOW + timedelta(days=60),
        "applicationUrl": "https://pmfby.gov.in",
        "category": "insurance",
        "isActive": True
    },
    {
        "_id": ObjectId(),
        "schemeKey": "kcc",
        "schemeName": "Kisan Credit Card",
        "localizedNames": {
            "hi": "किसान क्रेडिट कार्ड",
            "mr": "किसान क्रेडिट कार्ड",
            "en": "Kisan Credit Card"
        },
        "description": "Short-term credit at 4% interest rate for agricultural needs",
        "benefits": "Credit up to ₹3 lakhs at 4% interest, flexible repayment",
        "eligibilityRules": {
            "minLandSizeAcres": 0,
            "maxLandSizeAcres": 1000,
            "soilTypes": [],
            "crops": [],
            "states": []
        },
        "requiredDocuments": ["Land records", "Aadhar", "Bank account", "Passport photo"],
        "deadline": None,
        "applicationUrl": "https://pmkisan.gov.in/kcc",
        "category": "loan",
        "isActive": True
    },
    {
        "_id": ObjectId(),
        "schemeKey": "rkvy",
        "schemeName": "Rashtriya Krishi Vikas Yojana",
        "localizedNames": {
            "hi": "राष्ट्रीय कृषि विकास योजना",
            "mr": "राष्ट्रीय कृषी विकास योजना",
            "en": "National Agriculture Development Program"
        },
        "description": "State grants for agricultural infrastructure and development",
        "benefits": "Funding for irrigation, storage, mechanization projects",
        "eligibilityRules": {
            "minLandSizeAcres": 0,
            "maxLandSizeAcres": 1000,
            "soilTypes": [],
            "crops": [],
            "states": []
        },
        "requiredDocuments": ["Project proposal", "Land documents", "Bank account"],
        "deadline": NOW + timedelta(days=120),
        "applicationUrl": "https://rkvy.nic.in",
        "category": "infrastructure",
        "isActive": True
    },
    {
        "_id": ObjectId(),
        "schemeKey": "sub_mission_mechanization",
        "schemeName": "Sub-Mission on Agricultural Mechanization",
        "localizedNames": {
            "hi": "कृषि मशीनीकरण उप-मिशन",
            "mr": "कृषी यांत्रिकीकरण उप-मिशन",
            "en": "Agricultural Mechanization Sub-Mission"
        },
        "description": "40-50% subsidy on farm equipment for small/marginal farmers",
        "benefits": "Subsidized tractors, harvesters, sprayers, tillers",
        "eligibilityRules": {
            "minLandSizeAcres": 0,
            "maxLandSizeAcres": 5,
            "soilTypes": [],
            "crops": [],
            "states": []
        },
        "requiredDocuments": ["Caste certificate (if SC/ST)", "Land records", "Bank account"],
        "deadline": NOW + timedelta(days=90),
        "applicationUrl": "https://agrimachinery.nic.in",
        "category": "mechanization",
        "isActive": True
    },
    {
        "_id": ObjectId(),
        "schemeKey": "pkvy",
        "schemeName": "Paramparagat Krishi Vikas Yojana",
        "localizedNames": {
            "hi": "परंपरागत कृषि विकास योजना",
            "mr": "पारंपारिक कृषी विकास योजना",
            "en": "Traditional Farming Development Scheme"
        },
        "description": "₹50,000/hectare over 3 years for organic farming adoption",
        "benefits": "Organic certification support, premium market access",
        "eligibilityRules": {
            "minLandSizeAcres": 1,
            "maxLandSizeAcres": 50,
            "soilTypes": [],
            "crops": [],
            "states": []
        },
        "requiredDocuments": ["Land records", "Organic farming commitment", "Bank account"],
        "deadline": NOW + timedelta(days=150),
        "applicationUrl": "https://pgsindia-ncof.gov.in",
        "category": "organic",
        "isActive": True
    },
    {
        "_id": ObjectId(),
        "schemeKey": "midh",
        "schemeName": "Mission for Integrated Development of Horticulture",
        "localizedNames": {
            "hi": "बागवानी एकीकृत विकास मिशन",
            "mr": "फलोत्पादन एकात्मिक विकास मिशन",
            "en": "Horticulture Development Mission"
        },
        "description": "Subsidies for horticultural crop development",
        "benefits": "Support for fruits, vegetables, flowers, spices cultivation",
        "eligibilityRules": {
            "minLandSizeAcres": 0.5,
            "maxLandSizeAcres": 100,
            "soilTypes": [],
            "crops": ["tomato", "onion", "potato"],
            "states": []
        },
        "requiredDocuments": ["Land records", "Crop plan", "Bank account"],
        "deadline": NOW + timedelta(days=180),
        "applicationUrl": "https://midh.gov.in",
        "category": "horticulture",
        "isActive": True
    },
    {
        "_id": ObjectId(),
        "schemeKey": "nmeo_oil_palm",
        "schemeName": "National Mission on Edible Oils - Oil Palm",
        "localizedNames": {
            "hi": "राष्ट्रीय खाद्य तेल मिशन - पाम तेल",
            "mr": "राष्ट्रीय खाद्यतेल मिशन - पाम तेल",
            "en": "National Edible Oil Mission - Oil Palm"
        },
        "description": "₹29,000/hectare support for oil palm cultivation",
        "benefits": "Planting material, maintenance support, price assurance",
        "eligibilityRules": {
            "minLandSizeAcres": 1,
            "maxLandSizeAcres": 500,
            "soilTypes": ["alluvial", "loamy"],
            "crops": [],
            "states": ["Andhra Pradesh", "Telangana", "Karnataka"]
        },
        "requiredDocuments": ["Land records", "Soil test report", "Bank account"],
        "deadline": NOW + timedelta(days=120),
        "applicationUrl": "https://nmeo-oilpalm.gov.in",
        "category": "crop_specific",
        "isActive": True
    },
    {
        "_id": ObjectId(),
        "schemeKey": "national_bamboo_mission",
        "schemeName": "National Bamboo Mission",
        "localizedNames": {
            "hi": "राष्ट्रीय बांस मिशन",
            "mr": "राष्ट्रीय बांबू मिशन",
            "en": "National Bamboo Mission"
        },
        "description": "Support for bamboo cultivation and processing",
        "benefits": "Planting material subsidy, processing unit support",
        "eligibilityRules": {
            "minLandSizeAcres": 0.5,
            "maxLandSizeAcres": 100,
            "soilTypes": [],
            "crops": [],
            "states": []
        },
        "requiredDocuments": ["Land records", "Project proposal", "Bank account"],
        "deadline": NOW + timedelta(days=200),
        "applicationUrl": "https://nbm.nic.in",
        "category": "crop_specific",
        "isActive": True
    }
]
SCHEME_IDS = {s["schemeKey"]: s["_id"] for s in schemes_master_data}
count = insert_many_safe("schemes_master", schemes_master_data)
print(f"   ✅ Inserted {count} schemes\n")

# ============================================================================
# 5. SEED MANDI MASTERS
# ============================================================================
print("🏪 Seeding Mandi Masters...")
mandi_masters_data = [
    {
        "_id": ObjectId(),
        "mandiName": "Pune APMC",
        "state": "Maharashtra",
        "district": "Pune",
        "location": {"lat": 18.5204, "lon": 73.8567},
        "operatingDays": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        "facilities": ["Cold Storage", "Weighbridge", "Banking", "Parking"],
        "avgTransportCost": 15,  # per km
        "contactInfo": "+91-20-24261234"
    },
    {
        "_id": ObjectId(),
        "mandiName": "Mumbai Vashi APMC",
        "state": "Maharashtra",
        "district": "Mumbai",
        "location": {"lat": 19.0760, "lon": 72.8777},
        "operatingDays": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        "facilities": ["Cold Storage", "Weighbridge", "Banking", "Parking", "Loading Dock"],
        "avgTransportCost": 20,
        "contactInfo": "+91-22-27892345"
    },
    {
        "_id": ObjectId(),
        "mandiName": "Nashik APMC",
        "state": "Maharashtra",
        "district": "Nashik",
        "location": {"lat": 19.9975, "lon": 73.7898},
        "operatingDays": ["Monday", "Wednesday", "Friday", "Saturday"],
        "facilities": ["Weighbridge", "Parking"],
        "avgTransportCost": 12,
        "contactInfo": "+91-253-2573456"
    },
    {
        "_id": ObjectId(),
        "mandiName": "Aurangabad APMC",
        "state": "Maharashtra",
        "district": "Aurangabad",
        "location": {"lat": 19.8762, "lon": 75.3433},
        "operatingDays": ["Tuesday", "Thursday", "Saturday"],
        "facilities": ["Weighbridge", "Banking"],
        "avgTransportCost": 14,
        "contactInfo": "+91-240-2334567"
    },
    {
        "_id": ObjectId(),
        "mandiName": "Kolhapur APMC",
        "state": "Maharashtra",
        "district": "Kolhapur",
        "location": {"lat": 16.7050, "lon": 74.2433},
        "operatingDays": ["Monday", "Wednesday", "Friday"],
        "facilities": ["Cold Storage", "Weighbridge", "Parking"],
        "avgTransportCost": 13,
        "contactInfo": "+91-231-2656789"
    }
]
MANDI_IDS = {m["mandiName"]: m["_id"] for m in mandi_masters_data}
count = insert_many_safe("mandi_masters", mandi_masters_data)
print(f"   ✅ Inserted {count} mandis\n")

# ============================================================================
# 6. SEED FARMER CROPS (Active crops currently growing)
# ============================================================================
print("🌱 Seeding Farmer Crops (Active)...")
farmer_crops_data = [
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "cropKey": "wheat",
        "season": "rabi-2025",
        "stage": "during_farming",
        "sowingDate": NOW - timedelta(days=45),
        "expectedHarvestDate": NOW + timedelta(days=75),
        "areaAllocatedAcres": 10.0,
        "status": "active",
        "createdAt": NOW - timedelta(days=45),
        "updatedAt": NOW
    },
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "cropKey": "mustard",
        "season": "rabi-2025",
        "stage": "during_farming",
        "sowingDate": NOW - timedelta(days=40),
        "expectedHarvestDate": NOW + timedelta(days=70),
        "areaAllocatedAcres": 5.0,
        "status": "active",
        "createdAt": NOW - timedelta(days=40),
        "updatedAt": NOW
    },
    {
        "_id": ObjectId(),
        "farmerId": "F002",
        "cropKey": "onion",
        "season": "rabi-2025",
        "stage": "during_farming",
        "sowingDate": NOW - timedelta(days=60),
        "expectedHarvestDate": NOW + timedelta(days=60),
        "areaAllocatedAcres": 4.0,
        "status": "active",
        "createdAt": NOW - timedelta(days=60),
        "updatedAt": NOW
    },
    {
        "_id": ObjectId(),
        "farmerId": "F003",
        "cropKey": "chickpea",
        "season": "rabi-2025",
        "stage": "during_farming",
        "sowingDate": NOW - timedelta(days=50),
        "expectedHarvestDate": NOW + timedelta(days=50),
        "areaAllocatedAcres": 8.0,
        "status": "active",
        "createdAt": NOW - timedelta(days=50),
        "updatedAt": NOW
    }
]
FARMER_CROP_IDS = {f"{fc['farmerId']}_{fc['cropKey']}": fc["_id"] for fc in farmer_crops_data}
count = insert_many_safe("farmer_crops", farmer_crops_data)
print(f"   ✅ Inserted {count} active farmer crops\n")

# ============================================================================
# 7. SEED INVENTORY ITEMS
# ============================================================================
print("📦 Seeding Inventory Items...")
inventory_items_data = [
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "cropKey": "wheat",
        "quantityKg": 500,
        "unit": "kg",
        "storageDate": NOW - timedelta(days=10),
        "storageLocation": "Dry Warehouse",
        "shelfLifeDays": 180,
        "healthStatus": "good",
        "estimatedValueRs": 12500,
        "lastUpdated": NOW
    },
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "cropKey": "onion",
        "quantityKg": 100,
        "unit": "kg",
        "storageDate": NOW - timedelta(days=5),
        "storageLocation": "Cold Storage",
        "shelfLifeDays": 30,
        "healthStatus": "good",
        "estimatedValueRs": 2500,
        "lastUpdated": NOW
    },
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "cropKey": "tomato",
        "quantityKg": 50,
        "unit": "kg",
        "storageDate": NOW - timedelta(days=3),
        "storageLocation": "Cold Storage",
        "shelfLifeDays": 14,
        "healthStatus": "warning",
        "estimatedValueRs": 1500,
        "lastUpdated": NOW
    },
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "cropKey": "potato",
        "quantityKg": 200,
        "unit": "kg",
        "storageDate": NOW - timedelta(days=15),
        "storageLocation": "Cold Storage",
        "shelfLifeDays": 60,
        "healthStatus": "good",
        "estimatedValueRs": 4000,
        "lastUpdated": NOW
    },
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "itemType": "fertilizer",
        "itemName": "DAP Fertilizer",
        "quantityKg": 300,
        "unit": "kg",
        "storageDate": NOW - timedelta(days=30),
        "storageLocation": "Dry Warehouse",
        "shelfLifeDays": 365,
        "healthStatus": "good",
        "estimatedValueRs": 8400,
        "lastUpdated": NOW
    },
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "cropKey": "mustard",
        "quantityKg": 75,
        "unit": "kg",
        "storageDate": NOW - timedelta(days=7),
        "storageLocation": "Dry Warehouse",
        "shelfLifeDays": 120,
        "healthStatus": "good",
        "estimatedValueRs": 4125,
        "lastUpdated": NOW
    }
]
INVENTORY_IDS = {f"{inv.get('cropKey', inv.get('itemName', 'item'))}_{i}": inv["_id"] 
                  for i, inv in enumerate(inventory_items_data)}
count = insert_many_safe("inventory_items", inventory_items_data)
print(f"   ✅ Inserted {count} inventory items\n")

# ============================================================================
# 8. SEED EQUIPMENT LISTINGS
# ============================================================================
print("🚜 Seeding Equipment Listings...")
equipment_listings_data = [
    {
        "_id": ObjectId(),
        "ownerFarmerId": "F001",
        "equipmentType": "tractor",
        "equipmentName": "Mahindra 575 DI",
        "pricePerDay": 1500,
        "location": {
            "district": "Pune",
            "village": "Shikrapur",
            "lat": 18.6892,
            "lon": 74.1308
        },
        "availability": [
            {"startDate": NOW, "endDate": NOW + timedelta(days=30)}
        ],
        "condition": "excellent",
        "rating": 4.5,
        "status": "available",
        "createdAt": WEEK_AGO
    },
    {
        "_id": ObjectId(),
        "ownerFarmerId": "F002",
        "equipmentType": "harvester",
        "equipmentName": "John Deere Combine",
        "pricePerDay": 5000,
        "location": {
            "district": "Nashik",
            "village": "Sinnar",
            "lat": 19.8489,
            "lon": 73.9967
        },
        "availability": [
            {"startDate": NOW + timedelta(days=15), "endDate": NOW + timedelta(days=60)}
        ],
        "condition": "good",
        "rating": 4.2,
        "status": "available",
        "createdAt": MONTH_AGO
    },
    {
        "_id": ObjectId(),
        "ownerFarmerId": "F003",
        "equipmentType": "sprayer",
        "equipmentName": "Honda Power Sprayer",
        "pricePerDay": 500,
        "location": {
            "district": "Ahmednagar",
            "village": "Rahuri",
            "lat": 19.3900,
            "lon": 74.6500
        },
        "availability": [
            {"startDate": NOW, "endDate": NOW + timedelta(days=90)}
        ],
        "condition": "good",
        "rating": 4.0,
        "status": "available",
        "createdAt": WEEK_AGO
    },
    {
        "_id": ObjectId(),
        "ownerFarmerId": "F001",
        "equipmentType": "rotavator",
        "equipmentName": "Shaktiman Rotavator 5ft",
        "pricePerDay": 800,
        "location": {
            "district": "Pune",
            "village": "Shikrapur",
            "lat": 18.6892,
            "lon": 74.1308
        },
        "availability": [
            {"startDate": NOW, "endDate": NOW + timedelta(days=45)}
        ],
        "condition": "excellent",
        "rating": 4.8,
        "status": "available",
        "createdAt": YESTERDAY
    }
]
EQUIPMENT_IDS = {eq["equipmentName"]: eq["_id"] for eq in equipment_listings_data}
count = insert_many_safe("equipment_listings", equipment_listings_data)
print(f"   ✅ Inserted {count} equipment listings\n")

# ============================================================================
# 9. SEED LAND POOL REQUESTS (with extended schema for UI)
# ============================================================================
print("🤝 Seeding Land Pool Requests...")
land_pool_data = [
    {
        "_id": ObjectId(),
        "farmerId": "F002",
        "requestType": "seek_land",
        "landSizeAcres": 5.0,
        "cropKey": "cotton",
        "termsDescription": "Looking for 5 acres to expand cotton cultivation for this Kharif season",
        "location": {"district": "Nashik", "village": "Sinnar"},
        "currentStage": "formation",
        "highestBid": 0,
        "participants": [],
        "negotiationHistory": [],
        "status": "open",
        "createdAt": WEEK_AGO,
        "expiresAt": NOW + timedelta(days=30)
    },
    {
        "_id": ObjectId(),
        "farmerId": "F003",
        "requestType": "offer_land",
        "landSizeAcres": 3.0,
        "cropKey": "wheat",
        "termsDescription": "Offering 3 acres for joint wheat cultivation, will provide irrigation",
        "location": {"district": "Ahmednagar", "village": "Rahuri"},
        "currentStage": "negotiation",
        "highestBid": 15000,
        "participants": [
            {
                "farmerId": "F001",
                "joinedAt": YESTERDAY,
                "contribution": "labor and seeds",
                "status": "pending"
            }
        ],
        "negotiationHistory": [
            {
                "timestamp": YESTERDAY,
                "farmerId": "F001",
                "action": "bid_placed",
                "details": {"bidAmount": 15000}
            }
        ],
        "status": "open",
        "createdAt": WEEK_AGO,
        "expiresAt": NOW + timedelta(days=45)
    },
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "requestType": "joint_selling",
        "landSizeAcres": 0,
        "cropKey": "onion",
        "termsDescription": "Pooling onion harvest for better mandi rates - minimum 500kg contribution",
        "location": {"district": "Pune", "village": "Shikrapur"},
        "currentStage": "active",
        "highestBid": 0,
        "participants": [
            {
                "farmerId": "F002",
                "joinedAt": WEEK_AGO + timedelta(days=2),
                "contribution": "300 kg onion",
                "status": "confirmed"
            }
        ],
        "negotiationHistory": [
            {
                "timestamp": WEEK_AGO + timedelta(days=2),
                "farmerId": "F002",
                "action": "participant_joined",
                "details": {"quantity": "300kg"}
            },
            {
                "timestamp": WEEK_AGO + timedelta(days=3),
                "farmerId": "F001",
                "action": "stage_changed",
                "details": {"from": "formation", "to": "active"}
            }
        ],
        "status": "open",
        "createdAt": WEEK_AGO,
        "expiresAt": NOW + timedelta(days=14)
    }
]
count = insert_many_safe("land_pool_requests", land_pool_data)
print(f"   ✅ Inserted {count} land pool requests\n")

# ============================================================================
# 10. SEED FINANCE TRANSACTIONS (Time-Series)
# ============================================================================
print("💰 Seeding Finance Transactions...")
finance_transactions_data = []

# Pre-Seeding Expenses (60-45 days ago)
pre_seeding = [
    ("Wheat Seeds Purchase", "expense", "seeds", -12000, 58),
    ("Mustard Seeds Purchase", "expense", "seeds", -4500, 55),
    ("Chickpea Seeds Purchase", "expense", "seeds", -8000, 52),
    ("Land Preparation - Ploughing", "expense", "labor", -5000, 50),
]

# During Farming Expenses (45-10 days ago)
during_farming = [
    ("Urea Fertilizer", "expense", "fertilizer", -8500, 42),
    ("DAP Fertilizer", "expense", "fertilizer", -6200, 40),
    ("Potash Fertilizer", "expense", "fertilizer", -3800, 38),
    ("Labor - Sowing Wheat", "expense", "labor", -5000, 45),
    ("Labor - Sowing Mustard", "expense", "labor", -2000, 42),
    ("Tractor Rental - Ploughing", "expense", "equipment", -4500, 48),
    ("Irrigation Diesel", "expense", "irrigation", -3200, 35),
    ("Pesticide Spray", "expense", "pesticide", -2800, 30),
    ("Labor - Weeding", "expense", "labor", -3500, 25),
    ("Electricity - Tubewell", "expense", "utilities", -2100, 20),
    ("Micronutrient Spray", "expense", "fertilizer", -1500, 18),
    ("Second Irrigation", "expense", "irrigation", -2800, 15),
]

# Post-Harvest Income (Recent - simulated for previous crop cycle)
post_harvest = [
    ("Wheat Harvest Sale (Previous)", "income", "crop_sale", 95000, 90),
    ("Mustard Sale (Previous)", "income", "crop_sale", 42000, 85),
    ("Chickpea Sale (Previous)", "income", "crop_sale", 58000, 80),
]

# Additional transactions
additional = [
    ("Transport to Mandi", "expense", "transport", -4200, 88),
    ("Packaging Material", "expense", "packaging", -1800, 87),
    ("Mandi Commission", "expense", "commission", -2900, 86),
    ("PM-KISAN Subsidy", "income", "subsidy", 6000, 70),
    ("Crop Insurance Claim", "income", "insurance", 8500, 65),
    ("Sprayer Rental", "expense", "equipment", -1500, 28),
    ("Harvester Rental (Booking)", "expense", "equipment", -12000, 5),
    ("Storage Rent", "expense", "storage", -3000, 8),
    ("Loan Interest Payment", "expense", "loan", -4500, 3),
    ("Miscellaneous Expenses", "expense", "misc", -2300, 12),
]

all_transactions = pre_seeding + during_farming + post_harvest + additional

for desc, tx_type, category, amount, days_ago in all_transactions:
    tx_date = NOW - timedelta(days=days_ago)
    finance_transactions_data.append({
        "ts": tx_date,
        "transactionMeta": {
            "farmerId": "F001",
            "farmerCropId": None,
            "season": "KHARIF",
            "type": tx_type,
            "category": category
        },
        "description": desc,
        "amount": amount,
        "balanceAfter": None,  # Would be calculated
        "receiptUrl": None
    })

count = insert_many_safe("finance_transactions", finance_transactions_data)
print(f"   ✅ Inserted {count} finance transactions\n")

# ============================================================================
# 11. SEED FINANCE SUMMARY (Aggregated)
# ============================================================================
print("📊 Seeding Finance Summary...")
finance_summary_data = [
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "season": "KHARIF",
        "totalIncome": 209500,
        "totalExpense": 80300,
        "netProfit": 129200,
        "cropBreakdown": {
            "wheat": {"income": 95000, "expense": 35000, "profit": 60000},
            "mustard": {"income": 42000, "expense": 18000, "profit": 24000},
            "chickpea": {"income": 58000, "expense": 22000, "profit": 36000}
        },
        "lastUpdated": NOW
    }
]
count = insert_many_safe("finance_summary", finance_summary_data)
print(f"   ✅ Inserted {count} finance summaries\n")

# ============================================================================
# 12. SEED MANDI PRICES CACHE (Time-Series)
# ============================================================================
print("📈 Seeding Mandi Prices Cache...")
mandi_prices_data = []
crops_for_prices = ["wheat", "rice", "onion", "tomato", "potato", "cotton", "mustard", "chickpea"]
base_prices = {
    "wheat": 2250, "rice": 3100, "onion": 2500, "tomato": 2800,
    "potato": 1600, "cotton": 6200, "mustard": 5500, "chickpea": 5800
}

# Generate 14 days of price history for each crop at each mandi
for mandi_name, mandi_id in MANDI_IDS.items():
    for crop in crops_for_prices:
        for days_ago in range(14):
            price_date = NOW - timedelta(days=days_ago)
            # Add some realistic variation
            variation = random.uniform(-0.08, 0.08)  # ±8%
            price = int(base_prices[crop] * (1 + variation))
            
            mandi_prices_data.append({
                "date": price_date,
                "marketMeta": {
                    "cropKey": crop,
                    "mandiId": mandi_id,
                    "mandi": mandi_name,
                    "district": mandi_name.split()[0],
                    "state": "Maharashtra"
                },
                "pricePerQuintal": price,
                "arrivalQuantity": random.randint(100, 1000),
                "source": "mock_seed"
            })

count = insert_many_safe("mandi_prices_cache", mandi_prices_data)
print(f"   ✅ Inserted {count} mandi price records\n")

# ============================================================================
# 13. SEED WEATHER DATA (Time-Series)
# ============================================================================
print("🌤️ Seeding Weather Data...")
weather_data = []

# Weather for each farmer's location for past 7 days
farmer_locations = [
    ("F001", "Pune", "Shikrapur", 18.6892, 74.1308),
    ("F002", "Nashik", "Sinnar", 19.8489, 73.9967),
    ("F003", "Ahmednagar", "Rahuri", 19.3900, 74.6500),
]

conditions = ["Clear", "Partly Cloudy", "Cloudy", "Light Rain", "Sunny"]

for farmer_id, district, village, lat, lon in farmer_locations:
    for days_ago in range(7):
        weather_date = NOW - timedelta(days=days_ago)
        weather_data.append({
            "ts": weather_date,
            "locationMeta": {
                "district": district,
                "village": village,
                "location": {"lat": lat, "lon": lon}
            },
            "temperature": random.randint(18, 32),
            "humidity": random.randint(40, 80),
            "condition": random.choice(conditions),
            "windSpeed": random.randint(5, 20),
            "chanceOfRain": random.randint(0, 40),
            "source": "mock_seed"
        })

count = insert_many_safe("weather_data", weather_data)
print(f"   ✅ Inserted {count} weather records\n")

# ============================================================================
# 14. SEED ALERTS (Current State + Time-Series History)
# ============================================================================
print("🔔 Seeding Alerts...")

alerts_current_state_data = [
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "alertType": "weather",
        "title": "Light Rain Expected",
        "message": "Light rain expected in next 24 hours. Consider postponing fertilizer application.",
        "priority": "medium",
        "status": "unread",
        "createdAt": NOW - timedelta(hours=6),
        "readAt": None,
        "actionUrl": "/weather"
    },
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "alertType": "market",
        "title": "Onion Prices Rising",
        "message": "Onion prices have increased 12% at Pune APMC. Good time to sell.",
        "priority": "high",
        "status": "unread",
        "createdAt": NOW - timedelta(hours=2),
        "readAt": None,
        "actionUrl": "/market"
    },
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "alertType": "inventory",
        "title": "Tomato Storage Warning",
        "message": "Tomato stock has 11 days remaining shelf life. Consider selling soon.",
        "priority": "high",
        "status": "read",
        "createdAt": YESTERDAY,
        "readAt": NOW - timedelta(hours=12),
        "actionUrl": "/inventory"
    },
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "alertType": "scheme",
        "title": "PMFBY Deadline Approaching",
        "message": "Crop insurance enrollment deadline in 15 days. Apply now.",
        "priority": "medium",
        "status": "unread",
        "createdAt": WEEK_AGO,
        "readAt": None,
        "actionUrl": "/schemes"
    }
]

# Also insert into time-series for history
alerts_history_data = []
for alert in alerts_current_state_data:
    alerts_history_data.append({
        "sentAt": alert["createdAt"],
        "alertMeta": {
            "farmerId": alert["farmerId"],
            "alertType": alert["alertType"],
            "priority": alert["priority"]
        },
        "title": alert["title"],
        "message": alert["message"],
        "status": alert["status"]
    })

count1 = insert_many_safe("alerts_current_state", alerts_current_state_data)
count2 = insert_many_safe("alerts_notifications", alerts_history_data)
print(f"   ✅ Inserted {count1} current alerts + {count2} alert history records\n")

# ============================================================================
# 15. SEED TASKS CALENDAR (Time-Series)
# ============================================================================
print("📅 Seeding Tasks Calendar...")
tasks_calendar_data = [
    {
        "dueAt": NOW + timedelta(days=1, hours=8),
        "taskMeta": {
            "farmerId": "F001",
            "farmerCropId": None,
            "taskType": "irrigation",
            "isSystemGenerated": True
        },
        "title": "Wheat Irrigation",
        "description": "Second irrigation cycle for wheat crop",
        "status": "pending",
        "createdAt": NOW
    },
    {
        "dueAt": NOW + timedelta(days=3, hours=10),
        "taskMeta": {
            "farmerId": "F001",
            "farmerCropId": None,
            "taskType": "market_visit",
            "isSystemGenerated": False
        },
        "title": "Visit Pune APMC",
        "description": "Check onion prices and potential buyers",
        "status": "pending",
        "createdAt": YESTERDAY
    },
    {
        "dueAt": NOW + timedelta(days=7),
        "taskMeta": {
            "farmerId": "F001",
            "farmerCropId": None,
            "taskType": "fertilizer",
            "isSystemGenerated": True
        },
        "title": "Apply Top Dressing",
        "description": "Apply urea top dressing to wheat crop",
        "status": "pending",
        "createdAt": NOW
    },
    {
        "dueAt": NOW + timedelta(days=14),
        "taskMeta": {
            "farmerId": "F001",
            "farmerCropId": None,
            "taskType": "pesticide",
            "isSystemGenerated": True
        },
        "title": "Pest Monitoring",
        "description": "Check for aphid infestation in mustard",
        "status": "pending",
        "createdAt": NOW
    }
]
count = insert_many_safe("tasks_calendar", tasks_calendar_data)
print(f"   ✅ Inserted {count} calendar tasks\n")

# ============================================================================
# 16. SEED INVENTORY LOGS (Time-Series)
# ============================================================================
print("📝 Seeding Inventory Logs...")
inventory_logs_data = [
    {
        "ts": NOW - timedelta(days=10),
        "inventoryMeta": {
            "farmerId": "F001",
            "inventoryItemId": list(INVENTORY_IDS.values())[0],
            "action": "harvest"
        },
        "description": "Harvested wheat from Field A",
        "quantityChange": 500,
        "unit": "kg"
    },
    {
        "ts": NOW - timedelta(days=5),
        "inventoryMeta": {
            "farmerId": "F001",
            "inventoryItemId": list(INVENTORY_IDS.values())[1],
            "action": "purchase"
        },
        "description": "Purchased onion from local market for storage",
        "quantityChange": 100,
        "unit": "kg"
    },
    {
        "ts": NOW - timedelta(days=3),
        "inventoryMeta": {
            "farmerId": "F001",
            "inventoryItemId": list(INVENTORY_IDS.values())[2],
            "action": "harvest"
        },
        "description": "Harvested tomatoes from kitchen garden",
        "quantityChange": 50,
        "unit": "kg"
    },
    {
        "ts": NOW - timedelta(days=1),
        "inventoryMeta": {
            "farmerId": "F001",
            "inventoryItemId": list(INVENTORY_IDS.values())[4],
            "action": "usage"
        },
        "description": "Applied DAP fertilizer to wheat field",
        "quantityChange": -25,
        "unit": "kg"
    }
]
count = insert_many_safe("inventory_logs", inventory_logs_data)
print(f"   ✅ Inserted {count} inventory log entries\n")

# ============================================================================
# 17. SEED EQUIPMENT RENTALS (Time-Series + Current State)
# ============================================================================
print("🔧 Seeding Equipment Rentals...")
rentals_current_state_data = [
    {
        "_id": ObjectId(),
        "renterFarmerId": "F002",
        "ownerFarmerId": "F001",
        "listingId": list(EQUIPMENT_IDS.values())[0],
        "equipmentName": "Mahindra 575 DI",
        "startDate": NOW + timedelta(days=5),
        "endDate": NOW + timedelta(days=7),
        "totalDays": 2,
        "totalAmount": 3000,
        "status": "confirmed",
        "createdAt": YESTERDAY
    }
]

rentals_history_data = [
    {
        "startDate": NOW + timedelta(days=5),
        "rentalMeta": {
            "renterFarmerId": "F002",
            "ownerFarmerId": "F001",
            "listingId": list(EQUIPMENT_IDS.values())[0],
            "equipmentType": "tractor"
        },
        "endDate": NOW + timedelta(days=7),
        "totalAmount": 3000,
        "status": "confirmed",
        "action": "booking_created"
    }
]

count1 = insert_many_safe("rentals_current_state", rentals_current_state_data)
count2 = insert_many_safe("equipment_rentals", rentals_history_data)
print(f"   ✅ Inserted {count1} current rentals + {count2} rental history records\n")

# ============================================================================
# 18. SEED SCHEME APPLICATIONS (Time-Series + Current State)
# ============================================================================
print("📋 Seeding Scheme Applications...")
applications_current_state_data = [
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "schemeKey": "pm_kisan",
        "schemeName": "PM-KISAN Samman Nidhi",
        "status": "approved",
        "applicationDate": MONTH_AGO,
        "approvalDate": WEEK_AGO,
        "benefitReceived": 2000,
        "nextInstallmentDate": NOW + timedelta(days=60)
    },
    {
        "_id": ObjectId(),
        "farmerId": "F001",
        "schemeKey": "pmfby",
        "schemeName": "PM Crop Insurance Scheme",
        "status": "pending",
        "applicationDate": WEEK_AGO,
        "approvalDate": None,
        "benefitReceived": 0,
        "nextInstallmentDate": None
    }
]

applications_history_data = []
for app in applications_current_state_data:
    applications_history_data.append({
        "applicationDate": app["applicationDate"],
        "schemeMeta": {
            "farmerId": app["farmerId"],
            "schemeKey": app["schemeKey"],
            "status": app["status"]
        },
        "action": "application_submitted",
        "details": {"schemeName": app["schemeName"]}
    })

count1 = insert_many_safe("applications_current_state", applications_current_state_data)
count2 = insert_many_safe("scheme_applications", applications_history_data)
print(f"   ✅ Inserted {count1} current applications + {count2} application history records\n")

# ============================================================================
# 19. SEED DISEASE MASTER
# ============================================================================
print("🦠 Seeding Disease Master...")
disease_master_data = [
    {
        "_id": ObjectId(),
        "diseaseKey": "yellow_rust",
        "diseaseName": "Yellow Rust",
        "localizedNames": {"hi": "पीला रतुआ", "mr": "पिवळा गंज", "en": "Yellow Rust"},
        "affectedCrops": ["wheat"],
        "symptoms": ["Yellow pustules on leaves", "Stunted growth", "Reduced grain filling"],
        "severity": "high",
        "remedy": {
            "treatment": "Propiconazole 25% EC",
            "dosage": "0.1% spray",
            "applicationMethod": "Foliar spray at first symptom",
            "preventionTips": ["Use resistant varieties", "Timely sowing", "Balanced fertilization"]
        },
        "spreadRisk": "high",
        "imageUrls": []
    },
    {
        "_id": ObjectId(),
        "diseaseKey": "leaf_curl",
        "diseaseName": "Leaf Curl Virus",
        "localizedNames": {"hi": "पत्ती मोड़ रोग", "mr": "पान कर्ल", "en": "Leaf Curl Virus"},
        "affectedCrops": ["tomato", "cotton"],
        "symptoms": ["Upward curling of leaves", "Yellowing", "Stunted plant growth"],
        "severity": "high",
        "remedy": {
            "treatment": "Remove infected plants, control whitefly vector",
            "dosage": "Imidacloprid 17.8% SL @ 0.3ml/L",
            "applicationMethod": "Spray on undersurface of leaves",
            "preventionTips": ["Use virus-free seedlings", "Yellow sticky traps", "Neem oil spray"]
        },
        "spreadRisk": "high",
        "imageUrls": []
    },
    {
        "_id": ObjectId(),
        "diseaseKey": "purple_blotch",
        "diseaseName": "Purple Blotch",
        "localizedNames": {"hi": "बैंगनी धब्बा", "mr": "जांभळा डाग", "en": "Purple Blotch"},
        "affectedCrops": ["onion"],
        "symptoms": ["Purple lesions on leaves", "Concentric rings", "Leaf tip dieback"],
        "severity": "medium",
        "remedy": {
            "treatment": "Mancozeb 75% WP",
            "dosage": "2.5g per liter water",
            "applicationMethod": "Spray at 10-day intervals",
            "preventionTips": ["Crop rotation", "Proper spacing", "Avoid overhead irrigation"]
        },
        "spreadRisk": "medium",
        "imageUrls": []
    }
]
count = insert_many_safe("disease_master", disease_master_data)
print(f"   ✅ Inserted {count} disease records\n")

# ============================================================================
# 20. SEED COUNTERS (for ID generation)
# ============================================================================
print("🔢 Seeding Counters...")
counters_data = [
    {"_id": "farmers", "seq": 3},
    {"_id": "users", "seq": 3},
]
count = insert_many_safe("counters", counters_data)
print(f"   ✅ Inserted {count} counter records\n")

# ============================================================================
# SUMMARY
# ============================================================================
print("=" * 70)
print("✅ DATABASE SEEDING COMPLETED SUCCESSFULLY!")
print("=" * 70)
print("\n📊 Summary:")
print(f"   • Users: 3")
print(f"   • Farmers: 3 (F001, F002, F003)")
print(f"   • Crops Master: 10 crops with Hindi/Marathi names")
print(f"   • Schemes Master: 10 government schemes")
print(f"   • Mandi Masters: 5 Maharashtra mandis")
print(f"   • Farmer Crops: 4 active crops")
print(f"   • Inventory Items: 6 items for F001")
print(f"   • Equipment Listings: 4 available equipments")
print(f"   • Land Pool Requests: 3 (with extended schema)")
print(f"   • Finance Transactions: 26 transactions")
print(f"   • Finance Summary: 1 (for F001)")
print(f"   • Mandi Prices: {len(mandi_prices_data)} price records (14 days × 8 crops × 5 mandis)")
print(f"   • Weather Data: {len(weather_data)} records (7 days × 3 locations)")
print(f"   • Alerts: 4 (current state + history)")
print(f"   • Tasks Calendar: 4 upcoming tasks")
print(f"   • Inventory Logs: 4 entries")
print(f"   • Equipment Rentals: 1 confirmed booking")
print(f"   • Scheme Applications: 2 applications")
print(f"   • Disease Master: 3 disease records")
print("\n🚀 Ready for MongoDB integration testing!")
print("=" * 70)

client.close()
