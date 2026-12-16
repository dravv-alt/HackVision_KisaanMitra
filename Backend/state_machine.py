"""Shared declarative finite-state transition validation utilities."""

from enum import Enum
from typing import Dict, Generic, Iterable, Set, TypeVar

S = TypeVar("S", bound=Enum)


class InvalidTransitionError(ValueError):
    """Raised when a workflow entity attempts an illegal state transition."""


class TransitionTable(Generic[S]):
    """Validates state transitions against an explicit adjacency map."""

    def __init__(self, allowed: Dict[S, Set[S]], terminal: Iterable[S] = ()):
        self.allowed = allowed
        self.terminal = set(terminal)

    def can_transition(self, current: S, target: S) -> bool:
        """Return True when transitioning from current to target is permitted."""
        if current in self.terminal:
            return False
        return target in self.allowed.get(current, set())

    def assert_valid(self, current: S, target: S, entity: str = "entity") -> S:
        """Validate transition or raise InvalidTransitionError with context."""
        if current in self.terminal:
            raise InvalidTransitionError(
                f"Cannot transition {entity} from terminal state '{current.value}' to '{target.value}'"
            )
        if target not in self.allowed.get(current, set()):
            raise InvalidTransitionError(
                f"Illegal {entity} transition: '{current.value}' -> '{target.value}'"
            )
        return target
