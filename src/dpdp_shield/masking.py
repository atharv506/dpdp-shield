"""Masking (redaction) and restoring.

Three modes, chosen per call:

- ``token``: replace each value with a placeholder like <IN_AADHAAR_1>. Reversible:
  the returned ``mapping`` lets ``restore`` put the real values back into the
  AI model's reply. The mapping must stay in memory only, never in logs.
- ``mask``:  replace every digit/letter with "X", keeping spaces and dashes,
  so the shape of the text is kept. Not reversible.
- ``last4``: like ``mask`` but keep the last 4 digits visible, the way masked
  Aadhaar copies look (XXXX XXXX 1234). A UPI ID keeps only its handle
  (XXXX@ybl), since its last 4 characters could be the whole ID. Not reversible.
"""

from __future__ import annotations

import re
from bisect import bisect_left
from dataclasses import dataclass, field
from typing import Callable, Iterable, Literal

from dpdp_shield.detectors import ALL_DETECTORS
from dpdp_shield.entities import Entity

Mode = Literal["token", "mask", "last4"]
MODES: tuple[str, ...] = ("token", "mask", "last4")

TOKEN = re.compile(r"<IN_[A-Z_]+_[0-9]+>")

Detector = Callable[[str], list[Entity]]


@dataclass
class RedactResult:
    text: str
    entities: list[Entity]
    mapping: dict[str, str] = field(default_factory=dict, repr=False)  # real values: never print


def find_entities(text: str, detectors: Iterable[Detector] = ALL_DETECTORS) -> list[Entity]:
    """Run every detector and drop overlaps, keeping the higher score (then the longer span)."""
    candidates: list[Entity] = []
    for detect in detectors:
        candidates.extend(detect(text))
    candidates.sort(key=lambda e: (-e.score, -(e.end - e.start), e.start))
    # ``kept`` stays sorted and free of overlaps, so only the two neighbours of
    # a new entity can clash with it. Keeps long texts fast.
    kept: list[Entity] = []
    for e in candidates:
        i = bisect_left(kept, e.start, key=lambda k: k.start)
        clear_before = i == 0 or kept[i - 1].end <= e.start
        clear_after = i == len(kept) or e.end <= kept[i].start
        if clear_before and clear_after:
            kept.insert(i, e)
    return kept


def _mask_chars(value: str, keep_last: int = 0) -> str:
    alnum_positions = [i for i, ch in enumerate(value) if ch.isalnum()]
    keep = set(alnum_positions[-keep_last:]) if keep_last else set()
    return "".join(
        ch if (not ch.isalnum() or i in keep) else "X" for i, ch in enumerate(value)
    )


def _identity(e: Entity) -> str:
    """The value with writing differences removed, to spot the same ID written twice."""
    if e.type == "IN_UPI":
        return e.value.lower()  # dots and dashes matter: a.b@ybl is not ab@ybl
    bare = "".join(ch for ch in e.value if ch.isalnum()).upper()
    return bare[-10:] if e.type == "IN_PHONE" else bare  # drop +91 / 0


def _mask_last4(e: Entity) -> str:
    if e.type == "IN_UPI":
        username, _, handle = e.value.rpartition("@")
        return f"{_mask_chars(username)}@{handle}"
    return _mask_chars(e.value, keep_last=4)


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
    # Tokens already written in the message: reusing one would restore a real value in the wrong place.
    taken = set(TOKEN.findall(text))

    pieces: list[str] = []
    cursor = 0
    for e in entities:
        pieces.append(text[cursor : e.start])
        if mode == "token":
            # The same number written twice gets the same token, so the AI
            # model can still tell "both messages mention one person".
            key = (e.type, _identity(e))
            token = seen_values.get(key)
            if token is None:
                while token is None or token in taken:
                    counters[e.type] = counters.get(e.type, 0) + 1
                    token = f"<{e.type}_{counters[e.type]}>"
                seen_values[key] = token
                mapping[token] = e.value
            pieces.append(token)
        elif mode == "mask":
            pieces.append(_mask_chars(e.value))
        else:  # last4
            pieces.append(_mask_last4(e))
        cursor = e.end
    pieces.append(text[cursor:])
    return RedactResult(text="".join(pieces), entities=entities, mapping=mapping)


def restore(text: str, mapping: dict[str, str]) -> str:
    """Put real values back in place of tokens (e.g. in the AI model's reply)."""
    # Longest tokens first so <IN_AADHAAR_10> is not broken by <IN_AADHAAR_1>.
    for token in sorted(mapping, key=len, reverse=True):
        text = text.replace(token, mapping[token])
    return text
