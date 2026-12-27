"""GSTIN detector: state code + embedded PAN + check character.

15 characters: 2-digit state code, 10-character PAN, entity number, usually "Z",
check character. A failed check is never reported.
"""

from __future__ import annotations

import re

from dpdp_shield.detectors._common import (
    BASE_SCORE,
    CONTEXT_SCORE,
    STRONG_SCORE,
    context_regex,
    context_word_near,
    entity_from_match,
)
from dpdp_shield.detectors.pan import is_valid_pan
from dpdp_shield.entities import Entity

ENTITY_TYPE = "IN_GSTIN"
CONTEXT_WORDS = ("gst", "gstin", "gst no", "gst number", "जीएसटी")
STATE_CODES = frozenset(f"{n:02d}" for n in range(1, 39)) | {"97", "99"}

_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
_GSTIN_RE = re.compile(
    r"(?<![A-Z0-9])[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z][A-Z][0-9A-Z](?![A-Z0-9])",
    re.IGNORECASE | re.ASCII,
)
_CONTEXT_RE = context_regex(CONTEXT_WORDS)


def gstin_check_char(first14: str) -> str:
    """Mod-36 check: weights 1,2,1,2,...; add quotient and remainder of each product."""
    total = 0
    for i, ch in enumerate(first14.upper()):
        total += sum(divmod(_ALPHABET.index(ch) * (1 + i % 2), 36))
    return _ALPHABET[-total % 36]


def is_valid_gstin(value: str) -> bool:
    value = value.upper()
    return (
        _GSTIN_RE.fullmatch(value) is not None
        and value[:2] in STATE_CODES
        and is_valid_pan(value[2:12])
        and gstin_check_char(value[:14]) == value[14]
    )


def detect_gstin(text: str, min_score: float = BASE_SCORE) -> list[Entity]:
    found = []
    for m in _GSTIN_RE.finditer(text):
        if not is_valid_gstin(m.group(0)):
            continue
        word = context_word_near(_CONTEXT_RE, text, m.start(), m.end())
        score = CONTEXT_SCORE if word else STRONG_SCORE
        if score >= min_score:
            found.append(entity_from_match(ENTITY_TYPE, m, score, ("pattern", "check_char"), word))
    return found
