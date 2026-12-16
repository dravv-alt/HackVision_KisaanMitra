"""
Voice Agent - LangGraph implementation
Orchestrates the voice agent workflow using a state machine.
"""

from typing import Dict, List, Any, TypedDict, Annotated, Union, Optional
from datetime import datetime
import operator

from langgraph.graph import StateGraph, END

from Backend.Voice_agent.core.intent import Intent, IntentResult
from Backend.Voice_agent.core.context import ConversationContext
from Backend.Voice_agent.cards import BaseCard
from Backend.Voice_agent.input_processing import get_translator
from Backend.Voice_agent.core.llama_classifier import get_llama2_classifier
from Backend.Voice_agent.retrieval import get_retriever
from Backend.Voice_agent.reasoning import get_reasoning_planner, get_synthesizer
from Backend.Voice_agent.explain import get_explanation_builder
from Backend.Voice_agent.memory import get_session_memory


class AgentState(TypedDict):
    """Workflow state for the Voice Agent"""
    farmer_id: str
    session_id: str
    hindi_input: str
    english_input: Annotated[str, "The translated input"]
    intent_result: Optional[IntentResult]
    context: Dict[str, Any]
    retrieved_docs: List[Dict[str, Any]]
    action_results: Dict[str, Any]
    cards: List[BaseCard]
    reasoning: str
    explanation_english: str
    explanation_hindi: str
    status: str
    timestamp: datetime


def translate_input_node(state: AgentState) -> Dict[str, Any]:
    """Node: Translate Hindi input to English"""
    translator = get_translator()
    english_text = translator.hindi_to_english(state["hindi_input"])
    return {"english_input": english_text, "status": "translated"}


def classify_intent_node(state: AgentState) -> Dict[str, Any]:
    """Node: Detect intent and extract entities"""
    classifier = get_llama2_classifier()
    intent_result = classifier.classify(state["english_input"])
    
    # Update context with extracted entities
    new_context = state["context"].copy()
    if intent_result.entities:
        new_context.update(intent_result.entities)
        
    return {
        "intent_result": intent_result, 
        "context": new_context,
        "status": "classified"
    }


def retrieval_node(state: AgentState) -> Dict[str, Any]:
    """Node: Retrieve relevant documents/data based on intent"""
    intent = state["intent_result"].intent
    retriever = get_retriever()
    
    docs = retriever.retrieve(
        intent=intent,
        query_text=state["english_input"],
        context=state["context"]
    )
    
    return {"retrieved_docs": docs, "status": "retrieved"}


def synthesize_node(state: AgentState) -> Dict[str, Any]:
    """Node: Synthesize information and create cards"""
    synthesizer = get_synthesizer()
    intent = state["intent_result"].intent
    
    # Synthesizer context includes global context + variables
    synth_context = state["context"].copy()
    
    synthesis_result = synthesizer.synthesize(
        intent=intent,
        retrieved_docs=state["retrieved_docs"],
        context=synth_context
    )
    
    action_results = dict(synthesis_result.get("metadata") or {})
    if synthesis_result.get("pending_action"):
        action_results["pending_action"] = synthesis_result["pending_action"]
        action_results["awaiting_confirmation"] = True

    return {
        "cards": synthesis_result["cards"],
        "reasoning": synthesis_result["reasoning"],
        "action_results": action_results,
        "status": "synthesized"
    }


def explain_node(state: AgentState) -> Dict[str, Any]:
    """Node: Generate bilingual explanations"""
    builder = get_explanation_builder()
    intent = state["intent_result"].intent
    
    explanation_en = builder.build_explanation(
        intent=intent,
        cards=state["cards"],
        reasoning=state["reasoning"],
        language="english"
    )
    
    explanation_hi = builder.build_explanation(
        intent=intent,
        cards=state["cards"],
        reasoning=state["reasoning"],
        language="hindi"
    )
    
    return {
        "explanation_english": explanation_en,
        "explanation_hindi": explanation_hi,
        "status": "explained"
    }


def memory_sync_node(state: AgentState) -> Dict[str, Any]:
    """Node: Sync results with conversation memory and vector store"""
    session_memory = get_session_memory()
    
    # Load or create context object to update
    context_obj = session_memory.load_context(state["session_id"])
    if not context_obj:
        context_obj = ConversationContext(
            farmer_id=state["farmer_id"], 
            session_id=state["session_id"]
        )
    
    # Add the current turn
    context_obj.add_turn(
        user_input_hindi=state["hindi_input"],
        user_input_english=state["english_input"],
        detected_intent=state["intent_result"].intent,
        agent_response_english=state["explanation_english"],
        agent_response_hindi=state["explanation_hindi"],
        cards=[card.to_dict() for card in state["cards"]],
        metadata={
            "intent_confidence": state["intent_result"].confidence,
            "retrieved_sources": len(state["retrieved_docs"]),
            "reasoning": state["reasoning"]
        }
    )
    
    # Persist pending confirmation if synthesize requested confirmation
    pending_action = (state.get("action_results") or {}).get("pending_action")
    if pending_action:
        context_obj.set_pending_confirmation(pending_action["intent"], pending_action)
    else:
        context_obj.clear_pending_confirmation()

    # Save back to MongoDB / memory store
    session_memory.save_context(context_obj)
    
    # Ingest into Vector DB for long-term memory
    try:
        from Backend.Voice_agent.retrieval.vector_store import get_vector_store
        vector_store = get_vector_store()
        latest_turn = context_obj.conversation_history[-1]
        
        turn_data = {
            "turn_id": latest_turn.turn_id,
            "timestamp": latest_turn.timestamp.isoformat(),
            "user_input_english": latest_turn.user_input_english,
            "agent_response_english": latest_turn.agent_response_english,
            "intent": latest_turn.detected_intent.value
        }
        vector_store.ingest_conversation_turn(turn_data)
    except Exception as e:
        print(f"⚠️  Graph Memory Sync Error: {e}")
        
    return {"status": "completed"}


def create_voice_agent_graph():
    """Build the LangGraph workflow"""
    workflow = StateGraph(AgentState)
    
    # Add Nodes
    workflow.add_node("translate_input", translate_input_node)
    workflow.add_node("classify_intent", classify_intent_node)
    workflow.add_node("retrieve_info", retrieval_node)
    workflow.add_node("synthesize", synthesize_node)
    workflow.add_node("explain", explain_node)
    workflow.add_node("memory_sync", memory_sync_node)
    
    # Define Edges
    workflow.set_entry_point("translate_input")
    workflow.add_edge("translate_input", "classify_intent")
    workflow.add_edge("classify_intent", "retrieve_info")
    workflow.add_edge("retrieve_info", "synthesize")
    workflow.add_edge("synthesize", "explain")
    workflow.add_edge("explain", "memory_sync")
    workflow.add_edge("memory_sync", END)
    
    return workflow.compile()


# Helper to run the graph
def run_voice_agent(
    hindi_text: str, 
    farmer_id: str = "F001", 
    session_id: Optional[str] = None,
    context_vars: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Execute the voice agent graph"""
    graph = create_voice_agent_graph()
    
    # Initial state
    ctx = {"farmer_id": farmer_id}
    if context_vars:
        ctx.update(context_vars)
    initial_state = {
        "farmer_id": farmer_id,
        "session_id": session_id or f"SESS_{datetime.now().strftime('%Y%m%d%H%M%S')}",
        "hindi_input": hindi_text,
        "english_input": "",
        "intent_result": None,
        "context": ctx,
        "retrieved_docs": [],
        "action_results": {},
        "cards": [],
        "reasoning": "",
        "explanation_english": "",
        "explanation_hindi": "",
        "status": "starting",
        "timestamp": datetime.now()
    }
    
    # Run the graph
    final_state = graph.invoke(initial_state)
    return final_state
