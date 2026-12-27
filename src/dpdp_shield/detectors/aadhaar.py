"""Aadhaar detector: pattern + Verhoeff checksum + Hinglish/English context words.

Rules (from UIDAI's public format):
- 12 digits, often written as 4-4-4 with spaces or dashes
- first digit is 2 to 9 (never 0 or 1)
- last digit is a Verhoeff check digit
- not a palindrome (UIDAI does not issue those)

Scoring:
- pattern + checksum            -> BASE_SCORE (0.6)
- plus a context word nearby    -> CONTEXT_SCORE (0.95)
A 12-digit number that fails the checksum is never reported, which removes
about 90% of random order/tracking numbers.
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
from dpdp_shield.verhoeff import verhoeff_ok

ENTITY_TYPE = "IN_AADHAAR"

# English and Hinglish words that make an Aadhaar much more likely.
# Spelling variants matter: people type "adhar", "aadhar", "aadhaar".
CONTEXT_WORDS = (
    "aadhaar",
    "aadhar",
    "adhar",
    "adhaar",
    "aadhaar card",
    "uid",
    "uidai",
    "kyc",
    "e-kyc",
    "ekyc",
    "आधार",
)

# 4-4-4 groups. The separator after the first group must be reused after the
# second (\2), so "2345 6789-0123" mixed styles are not matched, while
# "234567890123", "2345 6789 0123" and "2345-6789-0123" are.
# The lookarounds stop us matching 12 digits inside a longer number, or a phone
# number written +919876543210.
_AADHAAR_RE = re.compile(r"(?<![\d+])([2-9]\d{3})([ \-]?)(\d{4})\2(\d{4})(?!\d)")

_CONTEXT_RE = context_regex(CONTEXT_WORDS)


def is_valid_aadhaar(digits: str) -> bool:
    """Structure + checksum check on a bare 12-digit string."""
    return (
        len(digits) == 12
        and digits.isascii()
        and digits.isdigit()
        and digits[0] in "23456789"
        and digits != digits[::-1]
        and verhoeff_ok(digits)
    )


def detect_aadhaar(text: str, min_score: float = BASE_SCORE) -> list[Entity]:
    """Find Aadhaar numbers in ``text``.

    ``min_score`` lets a caller demand a context word (set it above 0.6) to cut
    false alarms further, e.g. in invoices full of long numbers.
    """
    found: list[Entity] = []
    for m in _AADHAAR_RE.finditer(text):
        digits = m.group(1) + m.group(3) + m.group(4)
        if not is_valid_aadhaar(digits):
            continue
        word = context_word_near(_CONTEXT_RE, text, m.start(), m.end())
        score = CONTEXT_SCORE if word else BASE_SCORE
        if score >= min_score:
            found.append(entity_from_match(ENTITY_TYPE, m, score, ("pattern", "verhoeff"), word))
    return found
