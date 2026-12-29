"""The shared result type that every detector returns."""

from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(frozen=True)
class Entity:
    """One piece of personal data found in a text.

    ``start`` and ``end`` are character offsets, so ``text[start:end]`` is the
    exact span that was found (including any spaces or dashes inside it).
    ``reasons`` says why it was flagged, e.g. ("pattern", "verhoeff", "context:aadhar"),
    which the web demo will show in its "why" column.
    """

    type: str
    start: int
    end: int
    value: str = field(repr=False)  # the real value: never print
    score: float
    reasons: tuple[str, ...] = field(default_factory=tuple)

    def as_dict(self) -> dict:
        return {
            "type": self.type,
            "start": self.start,
            "end": self.end,
            "score": round(self.score, 2),
            "reasons": list(self.reasons),
        }
