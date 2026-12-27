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

from dpdp_shield.entities import Entity
from dpdp_shield.verhoeff import verhoeff_ok

ENTITY_TYPE = "IN_AADHAAR"

BASE_SCORE = 0.6
CONTEXT_SCORE = 0.95

# How many characters before or after a match we search for a context word.
CONTEXT_WINDOW = 40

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
# (?<![\d]) and (?![\d]) stop us matching 12 digits inside a longer number.
_AADHAAR_RE = re.compile(r"(?<!\d)([2-9]\d{3})([ \-]?)(\d{4})\2(\d{4})(?!\d)")

# Short words like "uid" or "kyc" need a word boundary on both sides so that
# "fluid" or "uidance" do not count. Longer words may run into the next word
# ("aadharcard"), which people often type.
def _word_pattern(word: str) -> str:
    tail = r"(?![a-z])" if len(word) <= 3 else ""
    return re.escape(word) + tail


_CONTEXT_RE = re.compile(
    r"(?<![a-z])("
    + "|".join(_word_pattern(w) for w in sorted(CONTEXT_WORDS, key=len, reverse=True))
    + r")",
    re.IGNORECASE,
)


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


def _context_word_near(text: str, start: int, end: int) -> str | None:
    window = text[max(0, start - CONTEXT_WINDOW) : end + CONTEXT_WINDOW]
    m = _CONTEXT_RE.search(window)
    return m.group(1).lower() if m else None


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
        reasons = ["pattern", "verhoeff"]
        score = BASE_SCORE
        word = _context_word_near(text, m.start(), m.end())
        if word:
            score = CONTEXT_SCORE
            reasons.append(f"context:{word}")
        if score < min_score:
            continue
        found.append(
            Entity(
                type=ENTITY_TYPE,
                start=m.start(),
                end=m.end(),
                value=m.group(0),
                score=score,
                reasons=tuple(reasons),
            )
        )
    return found
