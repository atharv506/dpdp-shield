"""Verhoeff checksum, used as the last digit of every Aadhaar number.

The Verhoeff algorithm catches all single-digit typos and all swaps of two
neighbouring digits, which is why UIDAI uses it. It works with three tables:

- D: multiplication table of the dihedral group D5
- P: permutation table, applied according to each digit's position
- INV: the inverse of each element in D5

A number is valid when running every digit (right to left) through the tables
ends at 0.
"""

from __future__ import annotations

D = (
    (0, 1, 2, 3, 4, 5, 6, 7, 8, 9),
    (1, 2, 3, 4, 0, 6, 7, 8, 9, 5),
    (2, 3, 4, 0, 1, 7, 8, 9, 5, 6),
    (3, 4, 0, 1, 2, 8, 9, 5, 6, 7),
    (4, 0, 1, 2, 3, 9, 5, 6, 7, 8),
    (5, 9, 8, 7, 6, 0, 4, 3, 2, 1),
    (6, 5, 9, 8, 7, 1, 0, 4, 3, 2),
    (7, 6, 5, 9, 8, 2, 1, 0, 4, 3),
    (8, 7, 6, 5, 9, 3, 2, 1, 0, 4),
    (9, 8, 7, 6, 5, 4, 3, 2, 1, 0),
)

P = (
    (0, 1, 2, 3, 4, 5, 6, 7, 8, 9),
    (1, 5, 7, 6, 2, 8, 3, 0, 9, 4),
    (5, 8, 0, 3, 7, 9, 6, 1, 4, 2),
    (8, 9, 1, 6, 0, 4, 3, 5, 2, 7),
    (9, 4, 5, 3, 1, 2, 6, 8, 7, 0),
    (4, 2, 8, 6, 5, 7, 3, 9, 0, 1),
    (2, 7, 9, 3, 8, 0, 6, 4, 1, 5),
    (7, 0, 4, 6, 9, 1, 3, 2, 5, 8),
)

INV = (0, 4, 3, 2, 1, 5, 6, 7, 8, 9)


def _require_digits(number: str) -> None:
    if not number or not number.isascii() or not number.isdigit():
        raise ValueError(f"expected a non-empty string of ASCII digits, got {number!r}")


def verhoeff_ok(number: str) -> bool:
    """Return True if the last digit of ``number`` is a correct Verhoeff check digit."""
    try:
        _require_digits(number)
    except ValueError:
        return False
    c = 0
    for i, ch in enumerate(reversed(number)):
        c = D[c][P[i % 8][int(ch)]]
    return c == 0


def verhoeff_check_digit(number: str) -> str:
    """Return the Verhoeff check digit to append to ``number``.

    Used to build synthetic, checksum-valid test numbers. Never use it on a
    real person's ID.
    """
    _require_digits(number)
    c = 0
    # Positions shift by one because the check digit will sit at position 0.
    for i, ch in enumerate(reversed(number)):
        c = D[c][P[(i + 1) % 8][int(ch)]]
    return str(INV[c])
