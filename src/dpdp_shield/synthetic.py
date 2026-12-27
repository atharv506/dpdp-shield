"""Synthetic (made-up) test values.

Every Aadhaar-shaped number in this project's tests and benchmark is generated
here. Never put a real person's ID in the repo, not even your own.
"""

from __future__ import annotations

import random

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
