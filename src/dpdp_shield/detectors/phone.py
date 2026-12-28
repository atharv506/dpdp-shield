"""Indian mobile number detector.

10 digits starting with 6 to 9, optionally after +91, 0091, 91 or 0, written as
9876543210, 98765 43210, 987 654 3210 or 9876 543 210 (spaces or dashes).
Amounts (₹9876543210) are skipped. Digits glued to letters (TXN9876543210) are
only reported near a context word.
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
    looks_like_amount,
)
from dpdp_shield.entities import Entity

ENTITY_TYPE = "IN_PHONE"
CONTEXT_WORDS = (
    "mobile", "mob", "phone", "ph", "tel", "call", "contact", "whatsapp", "whatsap", "wa",
    "sms", "mera number", "mera no", "helpline", "मोबाइल", "फोन", "फ़ोन", "कॉल", "व्हाट्सएप", "संपर्क", "संपर्क करें", "संपर्क नंबर")

_PHONE_RE = re.compile(
    r"(?<![0-9+])(?<![0-9]\.)"
    r"(\+91[ \-]?|0091[ \-]?|91[ \-]?|0[ \-]?)?"
    r"(?:[6-9][0-9]{9}"
    r"|[6-9][0-9]{4}[ \-][0-9]{5}"
    r"|[6-9][0-9]{2}([ \-])[0-9]{3}\2[0-9]{4}"
    r"|[6-9][0-9]{3}([ \-])[0-9]{3}\3[0-9]{3})"
    r"(?![0-9]|\.[0-9])"
)
_CONTEXT_RE = context_regex(CONTEXT_WORDS)

# Matches when the text just before a number says it is an order ID:
# "order ", "order id ", "order#", "order number is ", "ऑर्डर नंबर "
_ORDER_BEFORE_RE = re.compile(
    r"(?:(?<![a-z])order|ऑर्डर)\s*(?:id|no|number|reference|नंबर)?\.?\s*(?:is)?\s*[:#\-]?\s*$", re.IGNORECASE
)


def detect_phone(text: str, min_score: float = BASE_SCORE) -> list[Entity]:
    found = []
    for m in _PHONE_RE.finditer(text):
        if looks_like_amount(text, m.start(), m.end()):
            continue
        word = context_word_near(_CONTEXT_RE, text, m.start(), m.end())
        country_code = (m.group(1) or "").startswith(("+91", "0091"))
        glued_to_letter = m.start() > 0 and text[m.start() - 1].isalpha()
        if glued_to_letter and not word:
            continue
        before = text[max(0, m.start() - 30) : m.start()]
        if _ORDER_BEFORE_RE.search(before) and not word and not country_code:
            continue
        score = CONTEXT_SCORE if word else STRONG_SCORE if country_code else BASE_SCORE
        if score >= min_score:
            reasons = ("pattern", "country_code") if country_code else ("pattern",)
            found.append(entity_from_match(ENTITY_TYPE, m, score, reasons, word))
    return found
