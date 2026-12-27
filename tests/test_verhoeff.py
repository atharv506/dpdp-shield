import random

import pytest

from dpdp_shield.verhoeff import verhoeff_check_digit, verhoeff_ok


def test_textbook_example_passes():
    # Standard worked example of the Verhoeff algorithm: 236 -> check digit 3.
    assert verhoeff_check_digit("236") == "3"
    assert verhoeff_ok("2363")


@pytest.mark.parametrize("number", ["2364", "2336", "2633"])
def test_textbook_typos_fail(number):
    assert not verhoeff_ok(number)


@pytest.mark.parametrize("bad", ["", "12a4", "12 34", "١٢٣"])
def test_non_digits_are_rejected(bad):
    assert not verhoeff_ok(bad)
    if bad:
        with pytest.raises(ValueError):
            verhoeff_check_digit(bad)


def test_every_single_digit_typo_is_caught():
    rng = random.Random(7)
    for _ in range(200):
        base = "".join(str(rng.randint(0, 9)) for _ in range(11))
        good = base + verhoeff_check_digit(base)
        assert verhoeff_ok(good)
        pos = rng.randrange(12)
        wrong = str((int(good[pos]) + rng.randint(1, 9)) % 10)
        typo = good[:pos] + wrong + good[pos + 1 :]
        assert not verhoeff_ok(typo)


def test_every_neighbour_swap_is_caught():
    rng = random.Random(11)
    for _ in range(200):
        base = "".join(str(rng.randint(0, 9)) for _ in range(11))
        good = base + verhoeff_check_digit(base)
        pos = rng.randrange(11)
        if good[pos] == good[pos + 1]:
            continue
        swapped = good[:pos] + good[pos + 1] + good[pos] + good[pos + 2 :]
        assert not verhoeff_ok(swapped)


def test_matches_python_stdnum_if_installed():
    """Cross-check against python-stdnum's Verhoeff. Skipped if it isn't installed
    (pip install -e '.[dev]' installs it)."""
    stdnum_verhoeff = pytest.importorskip("stdnum.verhoeff")
    rng = random.Random(3)
    for _ in range(500):
        number = "".join(str(rng.randint(0, 9)) for _ in range(12))
        assert verhoeff_ok(number) == stdnum_verhoeff.is_valid(number)
