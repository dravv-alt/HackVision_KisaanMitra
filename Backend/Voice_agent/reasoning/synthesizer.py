"""
Synthesizer - Combines retrieved information into structured reasoning
"""

from typing import List, Dict, Any, Optional
from Backend.Voice_agent.core.intent import Intent
from Backend.Voice_agent.cards import (
    CropCard, WeatherCard, MarketCard, SchemeCard,
    FinanceCard, StockCard, ConfirmationCard
)
from Backend.Voice_agent.config import get_config

# Import logic from Farm Management
from Backend.Farm_management.Planning_stage.service import PreSeedingService
from Backend.Farm_management.Planning_stage.models import PlanningRequest, PreSeedingOutput
from Backend.Farm_management.Planning_stage.repositories import FarmerRepository, CropRepository, SchemeRepository, ReminderRepository

# Import service connectors
from Backend.Voice_agent.connectors import (
    get_financial_connector,
    get_collaborative_connector,
    get_inventory_connector,
    get_alerts_connector
)


MUTATING_INTENTS = {
    "add_expense",
    "add_income",
    "equipment_rental",
    "land_pooling",
    "add_stock",
    "subtract_stock",
}


class Synthesizer:
    """Synthesizes retrieved information into cards and recommendations using Real Logic"""
    
    def __init__(self):
        self.config = get_config()
        self.weather_api_key = self.config.openweather_api_key
        
        # Initialize Farm Management Service
        # We allow repositories to mock themselves (default behavior)
        self.planning_service = PreSeedingService(
            weather_api_key=self.weather_api_key
        )

    @staticmethod
    def is_mutating_intent(intent: Any) -> bool:
        val = intent.value if hasattr(intent, "value") else str(intent)
        return val in MUTATING_INTENTS

    def build_confirmation_prompt(self, intent: Any, context: Dict[str, Any]) -> Dict[str, Any]:
        """Build a ConfirmationCard payload without mutating MongoDB."""
        intent_val = intent.value if hasattr(intent, "value") else str(intent)
        farmer_id = context.get("farmer_id", "F001")
        params = {
            "farmer_id": farmer_id,
            "language": context.get("language", "hi"),
            "season": context.get("season", "KHARIF"),
            "amount": context.get("amount", 0),
            "category": context.get("category"),
            "notes": context.get("notes", ""),
            "equipment_type": context.get("equipment_type", "TRACTOR"),
            "pool_type": context.get("pool_type", "seek_partner"),
            "land_size": context.get("land_size", 5.0),
            "crop": context.get("crop") or context.get("crop_name") or "Wheat",
            "crop_name": context.get("crop_name") or context.get("crop"),
            "quantity": context.get("quantity") if context.get("quantity") is not None else context.get("amount"),
        }

        if intent_val == "add_expense":
            amount = float(params["amount"] or 0)
            if amount <= 0:
                return {"cards": [], "reasoning": "Please specify the expense amount to record.", "pending_action": None}
            cat = params["category"] or "OTHER"
            question = f"Record expense of ₹{amount:g} under {cat}?"
            details_list = [{"icon": "💸", "text": f"Amount: ₹{amount:g}"}, {"icon": "🏷️", "text": f"Category: {cat}"}]
        elif intent_val == "add_income":
            amount = float(params["amount"] or 0)
            if amount <= 0:
                return {"cards": [], "reasoning": "Please specify the income amount to record.", "pending_action": None}
            cat = params["category"] or "SALE"
            question = f"Record income of ₹{amount:g} under {cat}?"
            details_list = [{"icon": "💰", "text": f"Amount: ₹{amount:g}"}, {"icon": "🏷️", "text": f"Category: {cat}"}]
        elif intent_val == "equipment_rental":
            eq = params["equipment_type"] or "TRACTOR"
            question = f"Submit rental request for {eq}?"
            details_list = [{"icon": "🚜", "text": f"Equipment: {eq}"}, {"icon": "👨‍🌾", "text": f"Farmer: {farmer_id}"}]
        elif intent_val == "land_pooling":
            crop = params["crop"] or "Wheat"
            acres = params["land_size"] or 5.0
            question = f"Create land pool request for {acres} acres ({crop})?"
            details_list = [{"icon": "🤝", "text": f"Crop: {crop}"}, {"icon": "🌾", "text": f"Area: {acres} acres"}]
        elif intent_val == "add_stock":
            crop_name = params["crop_name"]
            qty = params["quantity"]
            if not crop_name or not qty:
                return {"cards": [], "reasoning": "Please specify the crop name and quantity to add.", "pending_action": None}
            question = f"Add {qty} kg of {crop_name} to inventory?"
            details_list = [{"icon": "📦", "text": f"Crop: {crop_name}"}, {"icon": "➕", "text": f"Quantity: +{qty} kg"}]
        elif intent_val == "subtract_stock":
            crop_name = params["crop_name"]
            qty = params["quantity"]
            if not crop_name or not qty:
                return {"cards": [], "reasoning": "Please specify the crop name and quantity to deduct.", "pending_action": None}
            question = f"Remove {qty} kg of {crop_name} from inventory?"
            details_list = [{"icon": "📦", "text": f"Crop: {crop_name}"}, {"icon": "➖", "text": f"Quantity: -{qty} kg"}]
        else:
            return {"cards": [], "reasoning": "Action requires confirmation.", "pending_action": None}

        card = ConfirmationCard(
            action=intent_val,
            question=question,
            details_list=details_list,
            payload=params,
        )
        return {
            "cards": [card],
            "reasoning": f"{question} Please reply Yes to confirm or No to cancel.",
            "pending_action": {"intent": intent_val, "params": params},
        }

    def execute_confirmed_action(self, pending_action: Dict[str, Any]) -> Dict[str, Any]:
        """Execute a previously confirmed mutating voice action against MongoDB."""
        intent_val = pending_action.get("intent") or pending_action.get("action")
        params = dict(pending_action.get("params") or pending_action.get("data") or {})
        params["_confirmed"] = True
        try:
            intent_enum = Intent(intent_val)
        except ValueError:
            return {"cards": [], "reasoning": f"Unknown confirmed action: {intent_val}"}
        return self.synthesize(intent_enum, [], params)
    
    def synthesize(
        self,
        intent: Intent,
        retrieved_docs: List[Dict[str, Any]],
        context: Dict[str, Any] = None
    ) -> Dict[str, Any]:
        """
        Synthesize retrieved information
        """
        context = context or {}
        intent_val = intent.value if hasattr(intent, "value") else str(intent)

        # Require explicit confirmation before writing mutating actions to MongoDB
        if self.is_mutating_intent(intent_val) and not context.get("_confirmed"):
            return self.build_confirmation_prompt(intent_val, context)
        
        # Financial Tracking Intents
        if intent_val == Intent.FINANCE_REPORT.value:
            return self._synthesize_finance_report(context)
        elif intent_val == Intent.ADD_EXPENSE.value:
            return self._synthesize_add_expense(context)
        elif intent_val == Intent.ADD_INCOME.value:
            return self._synthesize_add_income(context)
        elif intent_val == Intent.COST_ANALYSIS.value:
            return self._synthesize_finance_report(context)  # Same as finance report
        elif intent_val == Intent.OPTIMIZATION_ADVICE.value:
            return self._synthesize_optimization_advice(context)
        
        # Collaborative Farming Intents
        elif intent_val == Intent.VIEW_MARKETPLACE.value:
            return self._synthesize_collaborative_marketplace(context)
        elif intent_val == Intent.EQUIPMENT_RENTAL.value:
            return self._synthesize_equipment_rental(context)
        elif intent_val == Intent.LAND_POOLING.value:
            return self._synthesize_land_pooling(context)
        elif intent_val == Intent.RESIDUE_MANAGEMENT.value:
            return self._synthesize_collaborative_marketplace(context)  # Part of marketplace
        
        # Inventory Intents
        elif intent_val == "add_stock":
            return self._synthesize_add_stock(context)
        elif intent_val == "subtract_stock":
            return self._synthesize_subtract_stock(context)
        elif intent_val == Intent.CHECK_STOCK.value:
            return self._synthesize_inventory_check(context)
        elif intent_val == Intent.SELL_RECOMMENDATION.value:
            return self._synthesize_sell_recommendation(context)
        elif intent_val == Intent.SPOILAGE_ALERT.value:
            return self._synthesize_inventory_check(context)  # Part of inventory check
        
        # Alerts Intents
        elif intent_val == Intent.CHECK_ALERTS.value:
            return self._synthesize_alerts_check(context)
        elif intent_val == Intent.REMINDER_CHECK.value:
            return self._synthesize_alerts_check(context)  # Part of alerts
        
        # Existing Intents
        elif intent_val == Intent.CROP_PLANNING.value:
            return self._synthesize_crop_planning(retrieved_docs, context)
        elif intent_val == Intent.GOVERNMENT_SCHEME.value:
            return self._synthesize_schemes(retrieved_docs, context)
        elif intent_val == Intent.WEATHER_QUERY.value:
            return self._synthesize_weather(retrieved_docs)
        elif intent_val == Intent.MARKET_PRICE.value:
            return self._synthesize_market(retrieved_docs)
        else:
            return {"cards": [], "reasoning": "Information retrieved"}
    
    def _synthesize_crop_planning(
        self,
        docs: List[Dict[str, Any]],
        context: Dict[str, Any] = None
    ) -> Dict[str, Any]:
        """Synthesize crop planning using PreSeedingService logic"""
        cards = []
        context = context or {}
        farmer_id = context.get("farmer_id", "F001")
        
        try:
            # 1. Call Logic Layer
            request = PlanningRequest(farmer_id=farmer_id)
            output: PreSeedingOutput = self.planning_service.run(request)
            
            # 2. Map Results to UI Cards
            # Crops
            for rec in output.crop_cards:
                card = CropCard(
                    crop_name=rec.crop_name,
                    crop_name_hindi=rec.crop_name_hi or rec.crop_name,
                    score=rec.score,
                    reasons=rec.reasons,
                    risks=rec.risks,
                    profit_level=rec.profit_level.value,
                    source="FarmLogicEngine"
                )
                cards.append(card)
                
            # Schemes (from planning output)
            for scheme in output.scheme_cards:
                if scheme.eligible:
                    card = SchemeCard(
                        scheme_name=scheme.scheme_name,
                        scheme_name_hindi=scheme.scheme_name_hi or scheme.scheme_name,
                        eligible=scheme.eligible,
                        reasons=scheme.why_eligible,
                        source="FarmLogicEngine"
                    )
                    cards.append(card)
            
            # Weather (from planning output summary)
            # Accessing context from service is hard as it returns output struct
            # We'll trust the summary string or check retrieved_docs fallback
            cards.append(WeatherCard(
                temperature=0.0, # Placeholder, logic engine used it but didn't expose raw values easily in summary
                humidity=0.0,
                rain_forecast=False,
                advisory=output.weather_summary,
                source="FarmLogicEngine"
            ))
            
            reasoning = output.detailed_reasoning or output.speech_text
            return {"cards": cards, "reasoning": reasoning}
            
        except Exception as e:
            print(f"⚠️  Logic Engine Error: {e}. Falling back to RAG synthesis.")
            return self._fallback_crop_synthesis(docs)

    def _fallback_crop_synthesis(self, docs: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Legacy fallback if logic engine fails"""
        cards = []
        for doc in docs:
            if doc.get("type") == "crop_info":
                data = doc["data"]
                # Handle varying data structures from RAG vs Mock
                name = data.get("name") or data.get("crop_name")
                name_hi = data.get("name_hindi") or data.get("crop_name_hi")
                cards.append(CropCard(
                    crop_name=name,
                    crop_name_hindi=name_hi,
                    score=60.0,
                    reasons=["Retrieved from Database"],
                    source="VectorDB"
                ))
        return {"cards": cards, "reasoning": "Retrieved from knowledge base (Logic Engine Unavailable)"}

    def _synthesize_schemes(
        self,
        docs: List[Dict[str, Any]],
        context: Dict[str, Any] = None
    ) -> Dict[str, Any]:
        """Synthesize government scheme information"""
        cards = []
        
        for doc in docs:
            if doc.get("type") == "scheme_info":
                data = doc["data"]
                card = SchemeCard(
                    scheme_name=data.get("name"),
                    scheme_name_hindi=data.get("name_hindi"),
                    eligible=True,  # Default for general queries
                    reasons=[data.get("description", "Relevant scheme")],
                    source="VectorDB"
                )
                cards.append(card)
        
        return {"cards": cards, "reasoning": "Relevant government schemes found."}
    
    def _synthesize_weather(self, docs: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Synthesize weather information"""
        cards = []
        
        for doc in docs:
            if doc.get("type") == "weather_info":
                data = doc["data"]
                cards.append(WeatherCard(
                    temperature=data.get("temperature", 0.0),
                    humidity=data.get("humidity", 0.0),
                    rain_forecast=data.get("rain_forecast", False),
                    advisory=data.get("advisory", ""),
                    source=doc.get("source", "WeatherAPI")
                ))
        
        return {"cards": cards, "reasoning": "Current weather conditions."}
    
    def _synthesize_market(self, docs: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Synthesize market information"""
        cards = []
        
        for doc in docs:
            if doc.get("type") == "market_price":
                data = doc["data"]
                cards.append(MarketCard(
                    crop_name=doc.get("crop") or data.get("crop"),
                    price=data.get("price"),
                    trend=data.get("trend", "Stable"),
                    market_name=data.get("market") or data.get("market_name", "Mandi"),
                    source=doc.get("source", "MarketAPI")
                ))
        
        return {"cards": cards, "reasoning": "Latest market prices."}
    
    # NEW SYNTHESIS METHODS FOR INTEGRATED MODULES
    
    def _synthesize_finance_report(
        self,
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Synthesize financial report"""
        farmer_id = context.get("farmer_id", "F001")
        language = context.get("language", "hi")
        season = context.get("season", "KHARIF")
        
        connector = get_financial_connector()
        result = connector.get_finance_report(farmer_id, season, language)

        totals = result.get("totals", {}) or {}
        finance_card = FinanceCard(
            total_income=float(totals.get("totalIncome", 0)),
            total_expense=float(totals.get("totalExpense", 0)),
            net_profit=float(totals.get("netProfit", 0)),
            top_expenses=result.get("expense_breakdown", []),
            suggestions=result.get("suggestions", []),
            source="FinancialModule",
        )
        
        return {
            "cards": [finance_card],
            "reasoning": result["speech_text"],
            "metadata": {"full_data": result},
        }
    
    def _synthesize_add_expense(
        self,
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Synthesize expense addition"""
        farmer_id = context.get("farmer_id", "F001")
        amount = context.get("amount", 0)
        category = context.get("category", "OTHER")
        notes = context.get("notes", "")
        season = context.get("season", "KHARIF")
        
        connector = get_financial_connector()
        result = connector.add_expense(
            farmer_id, category, amount, season, notes
        )
        
        language = context.get("language", "hi")
        if result["success"]:
            message = f"Expense of ₹{amount} recorded successfully" if language == "en" else f"₹{amount} का खर्च रिकॉर्ड किया गया"
            card = FinanceCard(
                total_income=0.0,
                total_expense=float(amount),
                net_profit=-float(amount),
                top_expenses=[{"category": category, "amount": float(amount)}],
                source="FinancialModule",
            )
            return {"cards": [card], "reasoning": message}
        message = f"Failed to add expense: {result['message']}"
        return {"cards": [], "reasoning": message}
    
    def _synthesize_add_income(
        self,
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Synthesize income addition"""
        farmer_id = context.get("farmer_id", "F001")
        amount = context.get("amount", 0)
        category = context.get("category", "SALE")
        notes = context.get("notes", "")
        season = context.get("season", "KHARIF")
        
        connector = get_financial_connector()
        result = connector.add_income(
            farmer_id, category, amount, season, notes
        )
        
        language = context.get("language", "hi")
        if result["success"]:
            message = f"Income of ₹{amount} recorded successfully" if language == "en" else f"₹{amount} की आय रिकॉर्ड की गई"
            card = FinanceCard(
                total_income=float(amount),
                total_expense=0.0,
                net_profit=float(amount),
                source="FinancialModule",
            )
            return {"cards": [card], "reasoning": message}
        message = f"Failed to add income: {result['message']}"
        return {"cards": [], "reasoning": message}
    
    def _synthesize_optimization_advice(
        self,
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Synthesize optimization advice"""
        farmer_id = context.get("farmer_id", "F001")
        language = context.get("language", "hi")
        season = context.get("season", "KHARIF")
        
        connector = get_financial_connector()
        result = connector.get_finance_report(farmer_id, season, language)
        
        suggestions = result.get("suggestions", [])
        if suggestions:
            top_suggestion = suggestions[0]
            reasoning = f"{top_suggestion.suggestionTitle}: {top_suggestion.whyThisHelps}"
        else:
            reasoning = "No optimization suggestions available at this time"
        
        return {"cards": [], "reasoning": reasoning}
    
    def _synthesize_collaborative_marketplace(
        self,
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Synthesize collaborative farming marketplace"""
        farmer_id = context.get("farmer_id", "F001")
        language = context.get("language", "hi")
        
        connector = get_collaborative_connector()
        result = connector.get_marketplace(farmer_id, language)
        
        return {
            "cards": [],
            "reasoning": result["speech_text"]
        }
    
    def _synthesize_equipment_rental(
        self,
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Synthesize equipment rental request"""
        farmer_id = context.get("farmer_id", "F001")
        equipment_type = context.get("equipment_type", "TRACTOR")
        
        connector = get_collaborative_connector()
        result = connector.request_equipment(farmer_id, equipment_type)
        
        return {"cards": [], "reasoning": result["message"]}
    
    def _synthesize_land_pooling(
        self,
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Synthesize land pooling request"""
        farmer_id = context.get("farmer_id", "F001")
        request_type = context.get("pool_type", "seek_partner")
        land_size = context.get("land_size", 5.0)
        crop = context.get("crop", "Wheat")
        
        connector = get_collaborative_connector()
        result = connector.create_land_pool(farmer_id, request_type, land_size, crop)
        
        return {"cards": [], "reasoning": result["message"]}
    
    def _synthesize_add_stock(self, context: Dict[str, Any]) -> Dict[str, Any]:
        """Add stock after explicit confirmation."""
        farmer_id = context.get("farmer_id", "F001")
        crop_name = context.get("crop_name") or context.get("crop")
        quantity = context.get("quantity")
        language = context.get("language", "hi")

        try:
            qty_val = float(quantity)
        except (ValueError, TypeError):
            return {"cards": [], "reasoning": "Invalid stock quantity provided."}

        connector = get_inventory_connector()
        result = connector.add_stock(farmer_id, str(crop_name), qty_val)
        if not result.get("success"):
            return {"cards": [], "reasoning": f"Failed to add stock: {result.get('message')}"}

        msg = (
            f"Added {qty_val:g}kg of {crop_name} to your stock."
            if language == "en"
            else f"{crop_name} का {qty_val:g} किलो स्टॉक जोड़ा गया।"
        )
        card = StockCard(
            item_id=str(result.get("item_id", "stock")),
            crop_name=str(crop_name),
            quantity=float(result.get("new_quantity", qty_val)),
            health_status="good",
            shelf_life_remaining=30,
        )
        return {"cards": [card], "reasoning": msg}

    def _synthesize_subtract_stock(self, context: Dict[str, Any]) -> Dict[str, Any]:
        """Subtract stock after explicit confirmation."""
        farmer_id = context.get("farmer_id", "F001")
        crop_name = context.get("crop_name") or context.get("crop")
        quantity = context.get("quantity")
        language = context.get("language", "hi")

        try:
            qty_val = float(quantity)
        except (ValueError, TypeError):
            return {"cards": [], "reasoning": "Invalid stock quantity provided."}

        connector = get_inventory_connector()
        result = connector.subtract_stock(farmer_id, str(crop_name), qty_val)
        if not result.get("success"):
            return {"cards": [], "reasoning": f"Failed to update stock: {result.get('message')}"}

        msg = (
            f"Removed {qty_val:g}kg of {crop_name} from your stock."
            if language == "en"
            else f"{crop_name} का {qty_val:g} किलो स्टॉक से हटाया गया।"
        )
        card = StockCard(
            item_id=str(result.get("item_id", "stock")),
            crop_name=str(crop_name),
            quantity=float(result.get("new_quantity", 0)),
            health_status="good",
            shelf_life_remaining=30,
        )
        return {"cards": [card], "reasoning": msg}

    def _synthesize_inventory_check(
        self,
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Synthesize inventory check"""
        farmer_id = context.get("farmer_id", "F001")
        language = context.get("language", "hi")
        
        connector = get_inventory_connector()
        result = connector.get_dashboard(farmer_id, language)

        cards = [
            StockCard(
                item_id=c.itemId,
                crop_name=c.cropName,
                quantity=c.quantityKg,
                health_status=c.healthStatus.value if hasattr(c.healthStatus, "value") else str(c.healthStatus),
                shelf_life_remaining=c.shelfLifeRemainingDays,
                sell_priority=c.sellPriorityRank,
                reasons=c.reasons,
            )
            for c in result.get("stock_cards", [])[:3]
        ]
        
        return {"cards": cards, "reasoning": result.get("speech_text", "Inventory loaded")}
    
    def _synthesize_sell_recommendation(
        self,
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Synthesize sell recommendations"""
        farmer_id = context.get("farmer_id", "F001")
        
        connector = get_inventory_connector()
        to_sell = connector.get_sell_recommendations(farmer_id)
        
        if to_sell:
            items = ", ".join([f"{item['crop']} ({item['quantity']}kg)" for item in to_sell[:3]])
            reasoning = f"Recommended to sell now: {items}"
        else:
            reasoning = "No urgent sell recommendations at this time"
        
        return {"cards": [], "reasoning": reasoning}
    
    def _synthesize_alerts_check(
        self,
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Synthesize alerts check"""
        farmer_id = context.get("farmer_id", "F001")
        language = context.get("language", "hi")
        
        connector = get_alerts_connector()
        result = connector.get_alerts(farmer_id, language=language)
        
        return {"cards": [], "reasoning": result["speech_text"]}



# Singleton instance
_synthesizer = None

def get_synthesizer() -> Synthesizer:
    """Get or create synthesizer"""
    global _synthesizer
    if _synthesizer is None:
        _synthesizer = Synthesizer()
    return _synthesizer
