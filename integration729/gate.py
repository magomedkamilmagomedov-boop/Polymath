"""Isolated integration gate; no external calls or production mutation."""
from dataclasses import dataclass
import math

@dataclass(frozen=True)
class Event:
    event_id: str
    source: str
    target: str
    budget: float

class Gate:
    def __init__(self, routes):
        self.routes = frozenset(routes)
        self.seen = set()

    def admit(self, event, authorized=False):
        if not isinstance(event, Event):
            return "invalid"
        if authorized is not True:
            return "denied"
        if not isinstance(event.event_id, str) or not event.event_id.strip():
            return "invalid"
        if (event.source, event.target) not in self.routes:
            return "unknown_route"
        if type(event.budget) not in (int, float) or not math.isfinite(event.budget) or event.budget <= 0:
            return "budget"
        if event.event_id in self.seen:
            return "duplicate"
        self.seen.add(event.event_id)
        return "accepted"

if __name__ == "__main__":
    g = Gate({("a", "b")})
    assert g.admit(Event("1","a","b",1), True) == "accepted"
    assert g.admit(Event("1","a","b",1), True) == "duplicate"
    assert g.admit(Event("2","a","b",1), False) == "denied"
    assert g.admit(Event("3","a","c",1), True) == "unknown_route"
    assert g.admit(Event("4","a","b",float("inf")), True) == "budget"
    assert g.admit(Event("","a","b",1), True) == "invalid"
    print("6 smoke tests passed")
