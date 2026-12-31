"""Debit and credit card number detector: pattern + first digits + Luhn check digit.

16 digits (Visa, Mastercard, RuPay, ...) written together or as 4-4-4-4, or 15
digits (American Express) written together or as 4-6-5, with spaces or dashes.

Scoring:
- a card word nearby, or written in groups    -> CONTEXT_SCORE (0.95)
- digits written together, no card word       -> BASE_SCORE (0.6)
Expiry dates and CVVs are not detected.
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

ENTITY_TYPE = "IN_CARD"
CONTEXT_WORDS = (
    "card", "debit", "credit", "visa", "mastercard", "master card", "rupay", "amex",
    "american express", "cvv", "atm", "expiry", "कार्ड", "डेबिट", "क्रेडिट", "एटीएम",
)  # fmt: skip

_CARD_RE = re.compile(
    r"(?<![0-9+])(?<![0-9]\.)"
    r"(?:(?:[456][0-9]|2[2-7]|35|8[12])[0-9]{2}([ \-]?)[0-9]{4}\1[0-9]{4}\1[0-9]{4}"
    r"|3[47][0-9]{2}([ \-]?)[0-9]{6}\2[0-9]{5})"
    r"(?![0-9]|\.[0-9])"
)
_CONTEXT_RE = context_regex(CONTEXT_WORDS)


def luhn_ok(digits: str) -> bool:
    """Luhn check: from the right, double every second digit; the digit sum must end in 0."""
    total = 0
    for i, ch in enumerate(reversed(digits)):
        n = int(ch) * (1 + i % 2)
        total += n - 9 if n > 9 else n  # 14 counts as 1 + 4, which is 14 - 9
    return total % 10 == 0


def detect_card(text: str, min_score: float = BASE_SCORE) -> list[Entity]:
    found = []
    for m in _CARD_RE.finditer(text):
        if not luhn_ok(re.sub(r"[ \-]", "", m.group(0))):
            continue
        word = context_word_near(_CONTEXT_RE, text, m.start(), m.end())
        glued_to_letter = m.start() > 0 and text[m.start() - 1].isalpha()
        if glued_to_letter and not word:
            continue  # TXN4111111111111111
        # Groups are how cards are printed. The high score also lets the whole card win over
        # its first or last 12 digits, which can look like an Aadhaar.
        grouped = m.group(1) or m.group(2)
        score = CONTEXT_SCORE if word or grouped else BASE_SCORE
        if score >= min_score:
            reasons = ("pattern", "luhn", "grouped") if grouped else ("pattern", "luhn")
            found.append(entity_from_match(ENTITY_TYPE, m, score, reasons, word))
    return found
