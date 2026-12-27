"""PAN detector: structure + Hinglish/English context words.

Format: 5 letters, 4 digits, 1 letter (ABCPE1234F).
- 4th letter is the holder type (P = person, C = company, ...)
- the digits run from 0001 to 9999
- the formula for the last (check) letter is not public, so it can't be verified
"""

from __future__ import annotations

import re

from dpdp_shield.detectors._common import (
    BASE_SCORE,
    CONTEXT_SCORE,
    context_regex,
    context_word_near,
    entity_from_match,
)
from dpdp_shield.entities import Entity

ENTITY_TYPE = "IN_PAN"
HOLDER_TYPES = "ABCFGHJLPT"
CONTEXT_WORDS = ("pan", "pancard", "pan card", "pan no", "pan number", "permanent account", "income tax", "itr", "tds", "पैन")

_PAN_RE = re.compile(
    r"(?<![A-Z0-9])([A-Z]{5})([ \-]?)([0-9]{4})\2([A-Z])(?![A-Z0-9])", re.IGNORECASE | re.ASCII
)
_CONTEXT_RE = context_regex(CONTEXT_WORDS)


def is_valid_pan(value: str) -> bool:
    """Structure check on a bare 10-character string (any letter case)."""
    value = value.upper()
    return (
        re.fullmatch(rf"[A-Z]{{3}}[{HOLDER_TYPES}][A-Z][0-9]{{4}}[A-Z]", value) is not None
        and value[5:9] != "0000"
    )


def detect_pan(text: str, min_score: float = BASE_SCORE) -> list[Entity]:
    """Find PANs. One written with spaces or dashes is only reported near a context word."""
    found = []
    for m in _PAN_RE.finditer(text):
        if not is_valid_pan(m.group(1) + m.group(3) + m.group(4)):
            continue
        word = context_word_near(_CONTEXT_RE, text, m.start(), m.end())
        if m.group(2) and not word:
            continue
        score = CONTEXT_SCORE if word else BASE_SCORE
        if score >= min_score:
            found.append(entity_from_match(ENTITY_TYPE, m, score, ("pattern", "structure"), word))
    return found
