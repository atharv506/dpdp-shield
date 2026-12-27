"""IFSC (bank branch code) detector: 4 letters, a zero, 6 letters or digits.

Without a context word only the all-capitals form is reported.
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

ENTITY_TYPE = "IN_IFSC"
CONTEXT_WORDS = ("ifsc", "ifs code", "bank", "branch", "neft", "rtgs", "imps", "a/c", "account", "khata", "बैंक", "खाता")

_IFSC_RE = re.compile(
    r"(?<![A-Z0-9])[A-Z]{4}0[A-Z0-9]{6}(?![A-Z0-9])", re.IGNORECASE | re.ASCII
)
_CONTEXT_RE = context_regex(CONTEXT_WORDS)


def detect_ifsc(text: str, min_score: float = BASE_SCORE) -> list[Entity]:
    found = []
    for m in _IFSC_RE.finditer(text):
        word = context_word_near(_CONTEXT_RE, text, m.start(), m.end())
        if not word and not m.group(0).isupper():
            continue
        score = CONTEXT_SCORE if word else BASE_SCORE
        if score >= min_score:
            found.append(entity_from_match(ENTITY_TYPE, m, score, ("pattern",), word))
    return found
