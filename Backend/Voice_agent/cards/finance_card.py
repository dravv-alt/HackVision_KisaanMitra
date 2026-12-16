"""Finance Card - Visual representation of financial summary."""

from typing import Any, Dict, List
from Backend.Voice_agent.cards.base_card import BaseCard


class FinanceCard(BaseCard):
    """Card for displaying financial summary."""

    def __init__(
        self,
        total_income: float,
        total_expense: float,
        net_profit: float,
        currency: str = "INR",
        top_expenses: List[Dict[str, Any]] = None,
        suggestions: List[Dict[str, Any]] = None,
        source: str = "FinanceConnector",
    ):
        top_expenses = top_expenses or []
        suggestions = suggestions or []

        income_str = f"₹{total_income:,.0f}" if currency == "INR" else f"{total_income}"
        expense_str = f"₹{total_expense:,.0f}" if currency == "INR" else f"{total_expense}"
        profit_str = f"₹{net_profit:,.0f}" if currency == "INR" else f"{net_profit}"

        details = {
            "total_income": total_income,
            "total_expense": total_expense,
            "net_profit": net_profit,
            "currency": currency,
            "top_expenses": top_expenses,
            "suggestions": suggestions,
            "formatted_income": income_str,
            "formatted_expense": expense_str,
            "formatted_profit": profit_str,
        }

        super().__init__(
            card_type="financialInsight",
            title="Financial Overview",
            summary=f"Net Profit: {profit_str}",
            details=details,
            source=source,
        )
