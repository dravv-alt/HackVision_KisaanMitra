"""
Voice Agent - Main Orchestrator
Coordinates all components for voice-first farming assistant
"""

from dataclasses import dataclass
from typing import List, Dict, Any, Optional
from datetime import datetime

from Backend.Voice_agent.input_processing import get_translator, get_speech_to_text
from Backend.Voice_agent.core.intent import get_intent_classifier, Intent
from Backend.Voice_agent.core.context import ConversationContext
from Backend.Voice_agent.memory import get_session_memory
from Backend.Voice_agent.retrieval import get_retriever
from Backend.Voice_agent.reasoning import get_reasoning_planner, get_synthesizer
from Backend.Voice_agent.explain import get_explanation_builder
from Backend.Voice_agent.cards import BaseCard


@dataclass
class AgentResponse:
    """Voice agent response"""
    session_id: str
    intent: Intent
    intent_confidence: float
    cards: List[BaseCard]
    explanation_hindi: str
    explanation_english: str
    reasoning: str
    retrieved_sources: int
    timestamp: datetime
    metadata: Dict[str, Any]
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            "session_id": self.session_id,
            "intent": self.intent.value,
            "intent_confidence": self.intent_confidence,
            "cards": [card.to_dict() for card in self.cards],
            "explanation_hindi": self.explanation_hindi,
            "explanation_english": self.explanation_english,
            "reasoning": self.reasoning,
            "retrieved_sources": self.retrieved_sources,
            "timestamp": self.timestamp.isoformat(),
            "metadata": self.metadata,
        }


def parse_confirmation_reply(user_text: str) -> Optional[str]:
    """Detect explicit confirm or cancel intent from a short user reply."""
    cleaned = (user_text or "").strip().lower().strip(".,!?।")
    tokens = set(cleaned.split())
    confirm_words = {"yes", "y", "confirm", "confirmed", "ok", "okay", "sure", "haan", "han", "ha", "हाँ", "हां", "हो", "ठीक", "करो"}
    cancel_words = {"no", "n", "cancel", "cancelled", "stop", "nahi", "nahin", "mat", "नहीं", "नाही", "रद्द", "मत"}
    if cleaned in confirm_words or (tokens & confirm_words and not (tokens & cancel_words)):
        return "confirm"
    if cleaned in cancel_words or (tokens & cancel_words and not (tokens & confirm_words)):
        return "cancel"
    return None


class VoiceAgent:
    """
    Main Voice Agent Orchestrator
    Coordinates all components for voice-first interaction
    """
    
    def __init__(self, db_client=None):
        """
        Initialize Voice Agent with Llama 2 Classifier
        
        Args:
            db_client: MongoDB client (optional, auto-configured from .env)
        """
        # Load config
        from Backend.Voice_agent.config import get_config
        config = get_config()
        
        # Initialize components
        self.translator = get_translator()
        self.stt = get_speech_to_text()  # Uses config for Whisper model
        
        # NEW: Use Llama 2 Intent Classifier with Pydantic schemas
        try:
            from Backend.Voice_agent.core.llama_classifier import get_llama2_classifier
            self.intent_classifier = get_llama2_classifier()
            print("✅ Voice Agent using Llama 3.1 8B classifier (lightweight & fast)")
        except Exception as e:
            print(f"⚠️  Llama 2 classifier init failed: {e}")
            print("   Falling back to legacy classifier")
            from Backend.Voice_agent.core.intent import get_intent_classifier
            self.intent_classifier = get_intent_classifier()
        
        # MongoDB - use provided client or try to connect from config
        if db_client is None and config.mongodb_uri:
            try:
                from pymongo import MongoClient
                # Set a short timeout for the initial connection check
                temp_client = MongoClient(config.mongodb_uri, serverSelectionTimeoutMS=2000)
                # Verify connection
                temp_client.admin.command('ping')
                
                db_client = temp_client[config.mongodb_db_name]
                print(f"✅ Connected to MongoDB: {config.mongodb_db_name}")
            except Exception as e:
                print(f"⚠️  MongoDB connection failed (Server unreachable): {e}")
                print("   Using in-memory storage")
                db_client = None
        
        self.session_memory = get_session_memory(db_client)
        self.retriever = get_retriever()
        self.reasoning_planner = get_reasoning_planner()
        self.synthesizer = get_synthesizer()
        self.explanation_builder = get_explanation_builder()
        
        # Active contexts
        self._active_contexts: Dict[str, ConversationContext] = {}
    
    def process_input(
        self,
        hindi_text: str,
        farmer_id: str = "F001",
        session_id: Optional[str] = None,
        use_graph: bool = True
    ) -> AgentResponse:
        """
        Process Hindi voice input (main entry point)
        """
        # 1. Load or create session context and check pending DB-mutation confirmation
        context = self._get_or_create_context(farmer_id, session_id)
        if context.pending_confirmation:
            decision = parse_confirmation_reply(hindi_text)
            if decision == "confirm":
                return self._finalize_confirmed_action(context, hindi_text)
            if decision == "cancel":
                return self._cancel_pending_action(context, hindi_text)
            # User asked something unrelated instead of confirming/cancelling
            context.clear_pending_confirmation()
            self.session_memory.save_context(context)

        if use_graph:
            try:
                from Backend.Voice_agent.core.graph import run_voice_agent
                graph_result = run_voice_agent(
                    hindi_text=hindi_text,
                    farmer_id=farmer_id,
                    session_id=context.session_id,
                    context_vars=context.context_variables.copy(),
                )

                pending_action = (graph_result.get("action_results") or {}).get("pending_action")
                if pending_action:
                    latest_ctx = self._get_or_create_context(farmer_id, graph_result["session_id"])
                    if not latest_ctx.pending_confirmation:
                        latest_ctx.set_pending_confirmation(pending_action["intent"], pending_action)
                        self.session_memory.save_context(latest_ctx)

                return AgentResponse(
                    session_id=graph_result["session_id"],
                    intent=graph_result["intent_result"].intent,
                    intent_confidence=graph_result["intent_result"].confidence,
                    cards=graph_result["cards"],
                    explanation_hindi=graph_result["explanation_hindi"],
                    explanation_english=graph_result["explanation_english"],
                    reasoning=graph_result["reasoning"],
                    retrieved_sources=len(graph_result["retrieved_docs"]),
                    timestamp=graph_result["timestamp"],
                    metadata=graph_result["action_results"],
                )
            except Exception as e:
                print(f"⚠️  LangGraph execution failed: {e}")
                print("   Falling back to linear flow")

        # Linear Flow
        english_text = self.translator.hindi_to_english(hindi_text)
        intent_result = self.intent_classifier.classify(english_text)
        intent = intent_result.intent
        confidence = intent_result.confidence
        if getattr(intent_result, "entities", None):
            context.context_variables.update(intent_result.entities)

        reasoning_plan = self.reasoning_planner.create_plan(intent)
        retrieved_docs = self.retriever.retrieve(
            intent=intent,
            query_text=english_text,
            context=context.to_dict(),
        )

        synth_ctx = {**context.to_dict(), **context.context_variables}
        synthesis_result = self.synthesizer.synthesize(
            intent=intent,
            retrieved_docs=retrieved_docs,
            context=synth_ctx,
        )

        cards = synthesis_result["cards"]
        reasoning = synthesis_result["reasoning"]
        pending_action = synthesis_result.get("pending_action")
        if pending_action:
            context.set_pending_confirmation(pending_action["intent"], pending_action)

        explanation_english = self.explanation_builder.build_explanation(
            intent=intent,
            cards=cards,
            reasoning=reasoning,
            language="english",
        )
        explanation_hindi = self.explanation_builder.build_explanation(
            intent=intent,
            cards=cards,
            reasoning=reasoning,
            language="hindi",
        )

        context.add_turn(
            user_input_hindi=hindi_text,
            user_input_english=english_text,
            detected_intent=intent,
            agent_response_english=explanation_english,
            agent_response_hindi=explanation_hindi,
            cards=[card.to_dict() for card in cards],
            metadata={
                "intent_confidence": confidence,
                "retrieved_sources": len(retrieved_docs),
                "reasoning_plan": reasoning_plan.output_format,
                "awaiting_confirmation": bool(pending_action),
            },
        )
        self.session_memory.save_context(context)

        return AgentResponse(
            session_id=context.session_id,
            intent=intent,
            intent_confidence=confidence,
            cards=cards,
            explanation_hindi=explanation_hindi,
            explanation_english=explanation_english,
            reasoning=reasoning,
            retrieved_sources=len(retrieved_docs),
            timestamp=datetime.now(),
            metadata={
                "reasoning": intent_result.reasoning,
                "factors_considered": reasoning_plan.factors_to_consider,
                "awaiting_confirmation": bool(pending_action),
                "pending_action": pending_action,
            },
        )

    def _finalize_confirmed_action(self, context: ConversationContext, user_reply: str) -> AgentResponse:
        pending = context.pending_confirmation["data"]
        intent_str = pending.get("intent", Intent.FOLLOW_UP.value)
        try:
            intent_enum = Intent(intent_str)
        except ValueError:
            intent_enum = Intent.FOLLOW_UP

        result = self.synthesizer.execute_confirmed_action(pending)
        context.clear_pending_confirmation()

        cards = result.get("cards", [])
        reasoning = result.get("reasoning", "Action completed.")
        explanation_en = self.explanation_builder.build_explanation(intent_enum, cards, reasoning, language="english")
        explanation_hi = self.explanation_builder.build_explanation(intent_enum, cards, reasoning, language="hindi")

        context.add_turn(
            user_input_hindi=user_reply,
            user_input_english="confirm",
            detected_intent=intent_enum,
            agent_response_english=explanation_en,
            agent_response_hindi=explanation_hi,
            cards=[c.to_dict() for c in cards],
            metadata={"confirmed": True},
        )
        self.session_memory.save_context(context)

        return AgentResponse(
            session_id=context.session_id,
            intent=intent_enum,
            intent_confidence=1.0,
            cards=cards,
            explanation_hindi=explanation_hi,
            explanation_english=explanation_en,
            reasoning=reasoning,
            retrieved_sources=0,
            timestamp=datetime.now(),
            metadata={"confirmed": True},
        )

    def _cancel_pending_action(self, context: ConversationContext, user_reply: str) -> AgentResponse:
        pending = context.pending_confirmation["data"]
        intent_str = pending.get("intent", Intent.FOLLOW_UP.value)
        try:
            intent_enum = Intent(intent_str)
        except ValueError:
            intent_enum = Intent.FOLLOW_UP

        context.clear_pending_confirmation()
        msg_en = "Action cancelled. No changes were saved."
        msg_hi = "कार्रवाई रद्द कर दी गई है। कोई बदलाव सहेजा नहीं गया।"

        context.add_turn(
            user_input_hindi=user_reply,
            user_input_english="cancel",
            detected_intent=intent_enum,
            agent_response_english=msg_en,
            agent_response_hindi=msg_hi,
            cards=[],
            metadata={"cancelled": True},
        )
        self.session_memory.save_context(context)

        return AgentResponse(
            session_id=context.session_id,
            intent=intent_enum,
            intent_confidence=1.0,
            cards=[],
            explanation_hindi=msg_hi,
            explanation_english=msg_en,
            reasoning=msg_en,
            retrieved_sources=0,
            timestamp=datetime.now(),
            metadata={"cancelled": True},
        )
    
    def _get_or_create_context(
        self,
        farmer_id: str,
        session_id: Optional[str] = None
    ) -> ConversationContext:
        """Get existing or create new conversation context"""
        
        # Try to load from session ID
        if session_id:
            context = self.session_memory.load_context(session_id)
            if context:
                self._active_contexts[session_id] = context
                return context
        
        # Try to get from active contexts
        if session_id and session_id in self._active_contexts:
            return self._active_contexts[session_id]
        
        # Create new context
        context = ConversationContext(farmer_id=farmer_id, session_id=session_id)
        self._active_contexts[context.session_id] = context
        
        return context
    
    def get_session_history(self, session_id: str) -> Optional[ConversationContext]:
        """Get session history"""
        return self.session_memory.load_context(session_id)
    
    def clear_session(self, session_id: str):
        """Clear a session"""
        self.session_memory.delete_session(session_id)
        self._active_contexts.pop(session_id, None)


# Singleton instance
_agent = None

def get_voice_agent(db_client=None) -> VoiceAgent:
    """Get or create voice agent instance"""
    global _agent
    if _agent is None:
        _agent = VoiceAgent(db_client=db_client)
    return _agent
