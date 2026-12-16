"""Stock Card - Visual representation of an inventory stock item."""

from typing import List, Optional
from Backend.Voice_agent.cards.base_card import BaseCard


class StockCard(BaseCard):
    """Card representing an inventory stock item."""

    def __init__(
        self,
        item_id: str,
        crop_name: str,
        quantity: float,
        health_status: str,
        shelf_life_remaining: int,
        sell_priority: int = 0,
        reasons: Optional[List[str]] = None,
        source: str = "InventoryConnector",
    ):
        details = {
            "item_id": item_id,
            "crop_name": crop_name,
            "quantity_kg": quantity,
            "health_status": health_status,
            "shelf_life_days": shelf_life_remaining,
            "sell_priority": sell_priority,
            "reasons": reasons or [],
        }
        super().__init__(
            card_type="stockUpdate",
            title=f"Stock Update: {crop_name}",
            summary=f"{quantity:g} kg - {health_status}",
            details=details,
            source=source,
        )
