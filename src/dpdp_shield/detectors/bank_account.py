"""Bank account number detector: 9 to 18 digits, only near a context word.

Account numbers have no common format or checksum. The score stays below a
phone or Aadhaar that has its own context word, so those win an overlap.
"""

from __future__ import annotations

import re

from dpdp_shield.detectors._common import (
    BASE_SCORE,
    STRONG_SCORE,
    context_regex,
    context_word_near,
    entity_from_match,
    looks_like_amount,
)
from dpdp_shield.detectors.ifsc import _IFSC_RE
from dpdp_shield.entities import Entity

ENTITY_TYPE = "IN_BANK_ACCOUNT"
CONTEXT_WORDS = ("a/c", "acc", "acct", "ac no", "account", "khata", "khaata", "ifsc", "खाता", "खाते", "अकाउंट","खाता नंबर", "खाता संख्या","account number", "account no", "account details", "account information", "bank account", "bank account number", "bank account details", "bank account information","account","account","bank","banking","banking details","banking information","banking account","banking account number","banking account details","banking account information")

_ACCOUNT_RE = re.compile(r"(?<![A-Z0-9+])(?<![0-9]\.)[0-9]{9,18}(?![A-Z0-9@]|\.[0-9])", re.IGNORECASE | re.ASCII)
_CONTEXT_RE = context_regex(CONTEXT_WORDS)


def detect_bank_account(text: str, min_score: float = BASE_SCORE) -> list[Entity]:
    if min_score > STRONG_SCORE:
        return []
    found = []
    for m in _ACCOUNT_RE.finditer(text):
        if looks_like_amount(text, m.start(), m.end()):
            continue
        word = context_word_near(_CONTEXT_RE, text, m.start(), m.end())
        nearby = text[max(0, m.start() - 40) : m.end() + 40]
        if not word and _IFSC_RE.search(nearby):
            word = "ifsc code"
        if word:
            found.append(entity_from_match(ENTITY_TYPE, m, STRONG_SCORE, ("pattern",), word))
    return found
