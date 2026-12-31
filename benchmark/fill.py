"""Turn a template into a message, remembering where each fake value went."""

from __future__ import annotations

import random
import re
from tempfile import template

from dpdp_shield import synthetic


def _digits(rng: random.Random, n: int) -> str:
    return str(rng.randint(1, 9)) + "".join(rng.choices("0123456789", k=n - 1))


def _order(rng: random.Random) -> str:
    """10 or 12 digits. Some look exactly like a phone number, as real order IDs do."""
    return rng.choice((_digits(rng, 10), synthetic.broken_aadhaar(rng, sep="")))


def _amount(rng: random.Random) -> str:
    return rng.choice(("₹", "Rs ", "Rs. ")) + f"{rng.randint(100, 9_999_999):,}"


def _date(rng: random.Random) -> str:
    return f"{rng.randint(1, 28):02d}/{rng.randint(1, 12):02d}/{rng.randint(2020, 2027)}"


def _email(rng: random.Random) -> str:
    return f"{rng.choice(('rahul', 'priya', 'support'))}{rng.randint(1, 999)}@example.com"


# slot name -> (entity type, function that makes a fake value)
SLOTS = {
    "AADHAAR": ("IN_AADHAAR", synthetic.fake_aadhaar),
    "PAN": ("IN_PAN", synthetic.fake_pan),
    "PHONE": ("IN_PHONE", synthetic.fake_phone),
    "UPI": ("IN_UPI", synthetic.fake_upi),
    "GSTIN": ("IN_GSTIN", synthetic.fake_gstin),
    "IFSC": ("IN_IFSC", synthetic.fake_ifsc),
    "VOTER": ("IN_VOTER", synthetic.fake_voter),
    "ACCOUNT": ("IN_BANK_ACCOUNT", synthetic.fake_bank_account),
    "CARD": ("IN_CARD", synthetic.fake_card),
    # Look-alikes: type None means "not personal ID data we detect", so finding one is a false alarm.
    "ORDER": (None, _order),
    "LONGCODE": (None, lambda rng: _digits(rng, 16)),  # 1 in 10 passes a card's check digit by luck
    "OTP": (None, lambda rng: _digits(rng, 6)),
    "AMOUNT": (None, _amount),
    "DATE": (None, _date),
    "PINCODE": (None, lambda rng: _digits(rng, 6)),
    "EMAIL": (None, _email),
}

_SLOT_RE = re.compile(r"\{([A-Z]+)\}")


def fill(template: str, rng: random.Random) -> tuple[str, list[tuple[str, int, int]]]:
    """Replace every slot with a fake value.

    Returns (text, spans), where each span is (type, start, end) in the NEW text.

    Example: "pan {PAN} hai" -> ("pan ABCPE1234F hai", [("IN_PAN", 4, 14)])
    """
    pieces = []      # parts of the new message
    spans = []       # (type, start, end) for each fake value
    copied = 0       # how far into the template you have copied
    length = 0       # how long the new message is so far

    for m in _SLOT_RE.finditer(template):
        entity_type, make = SLOTS[m.group(1)]

        before = template[copied:m.start()]     # text between the last slot and this one
        value = make(rng)                 # a fake value

        start = length + len(before)  # where this slot starts in the new message
        end = start + len(value)      # where this slot ends in the new message

        pieces.append(before)
        pieces.append(value)
        if entity_type:  # a look-alike does not go in the answer key
            spans.append((entity_type, start, end))

        length = end                      # where the new message now ends
        copied = m.end()                  # where this slot ends in the template

    pieces.append(template[ copied: ])         # whatever is left after the last slot
    return "".join(pieces), spans
