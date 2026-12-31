"""Synthetic (made-up) test values.

Every ID-shaped value in this project's tests and benchmark is made up, mostly
by the generators here. Never put a real person's ID in the repo, not even your own.
"""

from __future__ import annotations

import random
import string

from dpdp_shield.detectors.card import luhn_ok
from dpdp_shield.detectors.gstin import gstin_check_char
from dpdp_shield.detectors.pan import HOLDER_TYPES
from dpdp_shield.verhoeff import verhoeff_check_digit


def fake_aadhaar(rng: random.Random | None = None, sep: str = " ") -> str:
    """Return a made-up, checksum-valid Aadhaar-shaped number, e.g. '2345 6789 0124'."""
    rng = rng or random.Random()
    while True:
        base = str(rng.randint(2, 9)) + "".join(str(rng.randint(0, 9)) for _ in range(10))
        digits = base + verhoeff_check_digit(base)
        if digits != digits[::-1]:
            break
    return sep.join((digits[0:4], digits[4:8], digits[8:12]))


def broken_aadhaar(rng: random.Random | None = None, sep: str = " ") -> str:
    """Return a 12-digit number shaped like Aadhaar whose checksum is wrong (a hard negative)."""
    rng = rng or random.Random()
    good = fake_aadhaar(rng, sep="")
    last = int(good[-1])
    bad = good[:-1] + str((last + rng.randint(1, 9)) % 10)
    return sep.join((bad[0:4], bad[4:8], bad[8:12]))


def _letters(rng: random.Random, n: int) -> str:
    return "".join(rng.choices(string.ascii_uppercase, k=n))


def _digits(rng: random.Random, n: int) -> str:
    return "".join(rng.choices(string.digits, k=n))


def fake_pan(rng: random.Random | None = None) -> str:
    """Return a made-up PAN with a valid structure, e.g. 'ABCPE1234F'."""
    rng = rng or random.Random()
    number = f"{rng.randint(1, 9999):04d}"
    return _letters(rng, 3) + rng.choice(HOLDER_TYPES) + _letters(rng, 1) + number + _letters(rng, 1)


def broken_pan(rng: random.Random | None = None) -> str:
    """Return a PAN-shaped code whose 4th letter is not a holder type (a hard negative)."""
    rng = rng or random.Random()
    good = fake_pan(rng)
    bad = rng.choice([c for c in string.ascii_uppercase if c not in HOLDER_TYPES])
    return good[:3] + bad + good[4:]


def fake_phone(rng: random.Random | None = None, prefix: str = "") -> str:
    """Return a made-up mobile number, e.g. '9876543210'."""
    rng = rng or random.Random()
    return prefix + rng.choice("6789") + _digits(rng, 9)


def fake_upi(rng: random.Random | None = None, handle: str | None = None) -> str:
    """Return a made-up UPI ID, e.g. 'rahul.482@okaxis'."""
    rng = rng or random.Random()
    handle = handle or rng.choice(("okaxis", "oksbi", "ybl", "paytm", "upi"))
    name = rng.choice(("rahul", "priya", "amit", "neha", "test"))
    return f"{name}{rng.choice(('', '.', '-', '_'))}{_digits(rng, 3)}@{handle}"


def fake_gstin(rng: random.Random | None = None) -> str:
    """Return a made-up GSTIN with a correct check character."""
    rng = rng or random.Random()
    first14 = f"{rng.randint(1, 38):02d}{fake_pan(rng)}{rng.randint(1, 9)}Z"
    return first14 + gstin_check_char(first14)


def broken_gstin(rng: random.Random | None = None) -> str:
    """Return a GSTIN-shaped code whose check character is wrong (a hard negative)."""
    rng = rng or random.Random()
    good = fake_gstin(rng)
    return good[:-1] + rng.choice([c for c in string.digits + string.ascii_uppercase if c != good[-1]])


def fake_ifsc(rng: random.Random | None = None) -> str:
    """Return a made-up IFSC-shaped code."""
    rng = rng or random.Random()
    return _letters(rng, 4) + "0" + _digits(rng, 6)


def fake_voter(rng: random.Random | None = None) -> str:
    """Return a made-up voter ID (EPIC) shaped code."""
    rng = rng or random.Random()
    return _letters(rng, 3) + _digits(rng, 7)


def fake_bank_account(rng: random.Random | None = None, length: int = 14) -> str:
    """Return a made-up bank account number."""
    rng = rng or random.Random()
    return str(rng.randint(1, 9)) + _digits(rng, length - 1)


def fake_card(rng: random.Random | None = None, sep: str | None = None) -> str:
    """Return a made-up card number with a correct check digit, e.g. '4111 1111 1111 1111'."""
    rng = rng or random.Random()
    sep = rng.choice((" ", "-", "")) if sep is None else sep
    # The first digits of well-known test cards, not of a card anyone uses.
    start = rng.choice(("411111", "555555", "222300", "378282"))
    amex = start == "378282"
    body = start + _digits(rng, 8 if amex else 9)
    digits = next(body + d for d in string.digits if luhn_ok(body + d))
    if amex:
        return sep.join((digits[:4], digits[4:10], digits[10:]))
    return sep.join(digits[i : i + 4] for i in range(0, 16, 4))


def broken_card(rng: random.Random | None = None, sep: str | None = None) -> str:
    """Return a card-shaped number whose check digit is wrong (a hard negative)."""
    rng = rng or random.Random()
    good = fake_card(rng, sep)
    return good[:-1] + str((int(good[-1]) + rng.randint(1, 9)) % 10)
