"""UPI ID detector: username@handle, where the handle is a bank/app code.

An email has a dot in the part after "@" (name@gmail.com); a UPI handle never does.
- known handle (@ybl, @okaxis, ...) -> CONTEXT_SCORE, as almost nothing else looks like this
- unknown handle + context word     -> STRONG_SCORE
- unknown handle, no context word   -> not reported (root@server, git@github:...)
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
from dpdp_shield.entities import Entity

ENTITY_TYPE = "IN_UPI"

# Common handles, not a full list: banks and apps keep adding new ones, which is
# why an unknown handle still counts when a context word is nearby.
KNOWN_HANDLES = frozenset(
    """
    okaxis okhdfcbank okicici oksbi ybl ibl axl paytm ptyes ptaxis pthdfc ptsbi
    upi apl yapl rapl waaxis wahdfcbank waicici wasbi axisbank axisb hdfcbank icici
    sbi kotak pnb cnrb barodampay federal fbl idfcbank indus yesbank rbl aubank 
    airtel postbank freecharge ikwik jupiteraxis naviaxis sliceaxis superyes tapicici fam
    """.split()
)

CONTEXT_WORDS = (
    "upi", "vpa", "gpay", "g pay", "google pay", "googlepay", "phonepe", "phone pe", "paytm",
    "bhim", "paise", "paisa", "payment", "scan karo", "यूपीआई", "पैसे", "भुगतान", "पेमेंट", "फोनपे", "गूगल पे", "गूगलपे", "पेटीएम", "पेमेंट" , "scanner"
)

_UPI_RE = re.compile(
    r"(?<![A-Z0-9._\-])[A-Z0-9][A-Z0-9._\-]{0,254}@([A-Z][A-Z0-9]{1,63})"
    r"(?![A-Z0-9_@\-]|\.[A-Z0-9])",  # a dot then a letter means it's an email domain
    re.IGNORECASE | re.ASCII,
)
_CONTEXT_RE = context_regex(CONTEXT_WORDS)


def detect_upi(text: str, min_score: float = BASE_SCORE) -> list[Entity]:
    found = []
    for m in _UPI_RE.finditer(text):
        word = context_word_near(_CONTEXT_RE, text, m.start(), m.end())
        if m.group(1).lower() in KNOWN_HANDLES:
            score, reasons = CONTEXT_SCORE, ("pattern", "known_handle")
        elif word:
            score, reasons = STRONG_SCORE, ("pattern",)
        else:
            continue
        if score >= min_score:
            found.append(entity_from_match(ENTITY_TYPE, m, score, reasons, word))
    return found
