"""Voter ID (EPIC) detector: 3 letters + 7 digits.

There is no public checksum and order or ticket codes share this shape. Without a
context word, only the all-capitals form is reported, and only when no word nearby
says it is some other kind of code.
"""

from __future__ import annotations

import re

from dpdp_shield.detectors._common import (
    BASE_SCORE,
    STRONG_SCORE,
    context_regex,
    context_word_near,
    entity_from_match,
)
from dpdp_shield.entities import Entity

ENTITY_TYPE = "IN_VOTER"
# "election" and "चुनाव" alone are left out: "election duty bill BIL2045517" is not an ID.
CONTEXT_WORDS = (
    "voter", "votar", "vooter", "voting card", "voting id", "epic", "इपिक",
    "election card", "election id", "election photo", "election wala",
    "elector id", "electoral", "polling", "nvsp",
    "chunav card", "chunaav card", "chunav id", "chunaav id",
    "matdata", "matdaan", "pehchan patra", "pehchaan patra",
    "id proof", "identity proof",
    "वोटर", "मतदाता", "मतदान", "निर्वाचन", "चुनाव कार्ड", "पहचान पत्र",
)  # fmt: skip
# Words that say the code is something else. A context word above beats them.
OTHER_CODE_WORDS = (
    "order", "parcel", "courier", "delivery", "shipment", "awb", "tracking",
    "ticket", "booking", "pnr", "invoice", "bill", "receipt", "code",
    "transaction", "txn", "roll n", "ऑर्डर", "पार्सल", "टिकट", "बुकिंग", "बिल",
)  # fmt: skip

_VOTER_RE = re.compile(r"(?<![A-Z0-9])[A-Z]{3}[ \-]?[0-9]{7}(?![A-Z0-9])", re.IGNORECASE | re.ASCII)
_CONTEXT_RE = context_regex(CONTEXT_WORDS)
_OTHER_CODE_RE = context_regex(OTHER_CODE_WORDS)


def detect_voter(text: str, min_score: float = BASE_SCORE) -> list[Entity]:
    found = []
    for m in _VOTER_RE.finditer(text):
        word = context_word_near(_CONTEXT_RE, text, m.start(), m.end())
        if not word:
            other = context_word_near(_OTHER_CODE_RE, text, m.start(), m.end())
            if other or not m.group(0).isupper():
                continue
        score = STRONG_SCORE if word else BASE_SCORE
        if score >= min_score:
            found.append(entity_from_match(ENTITY_TYPE, m, score, ("pattern",), word))
    return found
