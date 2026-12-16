"""Confirmation Card - Prompts user confirmation before mutating MongoDB."""

from typing import Any, Dict, List
from Backend.Voice_agent.cards.base_card import BaseCard


class ConfirmationCard(BaseCard):
    """Card asking farmer to confirm or cancel a pending DB mutation."""

    def __init__(
        self,
        action: str,
        question: str,
        details_list: List[Dict[str, str]],
        payload: Dict[str, Any] = None,
        source: str = "VoiceAgent",
    ):
        super().__init__(
            card_type="confirmation",
            title="Action Required",
            summary=question,
            details={
                "action": action,
                "question": question,
                "items": details_list,
                "payload": payload or {},
            },
            source=source,
        )
