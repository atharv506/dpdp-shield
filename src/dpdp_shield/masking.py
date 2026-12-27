"""Masking (redaction) and restoring.

Three modes, chosen per call:

- ``token``: replace each value with a placeholder like <IN_AADHAAR_1>. Reversible:
  the returned ``mapping`` lets ``restore`` put the real values back into the
  AI model's reply. The mapping must stay in memory only, never in logs.
- ``mask``:  replace every digit/letter with "X", keeping spaces and dashes,
  so the shape of the text is kept. Not reversible.
- ``last4``: like ``mask`` but keep the last 4 digits visible, the way masked
  Aadhaar copies look (XXXX XXXX 1234). Not reversible.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Callable, Iterable, Literal

from dpdp_shield.detectors import ALL_DETECTORS
from dpdp_shield.entities import Entity

Mode = Literal["token", "mask", "last4"]
MODES: tuple[str, ...] = ("token", "mask", "last4")

Detector = Callable[[str], list[Entity]]


@dataclass
class RedactResult:
    text: str
    entities: list[Entity]
    mapping: dict[str, str] = field(default_factory=dict)


def find_entities(text: str, detectors: Iterable[Detector] = ALL_DETECTORS) -> list[Entity]:
    """Run every detector and drop overlaps, keeping the higher score (then the longer span)."""
    candidates: list[Entity] = []
    for detect in detectors:
        candidates.extend(detect(text))
    candidates.sort(key=lambda e: (-e.score, -(e.end - e.start), e.start))
    kept: list[Entity] = []
    for e in candidates:
        if all(e.end <= k.start or e.start >= k.end for k in kept):
            kept.append(e)
    kept.sort(key=lambda e: e.start)
    return kept


def _mask_chars(value: str, keep_last: int = 0) -> str:
    alnum_positions = [i for i, ch in enumerate(value) if ch.isalnum()]
    keep = set(alnum_positions[-keep_last:]) if keep_last else set()
    return "".join(
        ch if (not ch.isalnum() or i in keep) else "X" for i, ch in enumerate(value)
    )


def redact(
    text: str,
    mode: Mode = "token",
    detectors: Iterable[Detector] = ALL_DETECTORS,
) -> RedactResult:
    """Find personal data in ``text`` and mask it with ``mode``."""
    if mode not in MODES:
        raise ValueError(f"mode must be one of {MODES}, got {mode!r}")
    entities = find_entities(text, detectors)
    mapping: dict[str, str] = {}
    counters: dict[str, int] = {}
    seen_values: dict[tuple[str, str], str] = {}

    pieces: list[str] = []
    cursor = 0
    for e in entities:
        pieces.append(text[cursor : e.start])
        if mode == "token":
            # The same number written twice gets the same token, so the AI
            # model can still tell "both messages mention one person".
            key = (e.type, "".join(ch for ch in e.value if ch.isalnum()))
            token = seen_values.get(key)
            if token is None:
                counters[e.type] = counters.get(e.type, 0) + 1
                token = f"<{e.type}_{counters[e.type]}>"
                seen_values[key] = token
                mapping[token] = e.value
            pieces.append(token)
        elif mode == "mask":
            pieces.append(_mask_chars(e.value))
        else:  # last4
            pieces.append(_mask_chars(e.value, keep_last=4))
        cursor = e.end
    pieces.append(text[cursor:])
    return RedactResult(text="".join(pieces), entities=entities, mapping=mapping)


def restore(text: str, mapping: dict[str, str]) -> str:
    """Put real values back in place of tokens (e.g. in the AI model's reply)."""
    # Longest tokens first so <IN_AADHAAR_10> is not broken by <IN_AADHAAR_1>.
    for token in sorted(mapping, key=len, reverse=True):
        text = text.replace(token, mapping[token])
    return text
