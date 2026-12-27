"""Aadhaar detector tests. Every number here is synthetic (made up and generated
to pass the checksum). None is a real person's Aadhaar."""

import random

import pytest

from dpdp_shield.detectors.aadhaar import (
    BASE_SCORE,
    CONTEXT_SCORE,
    detect_aadhaar,
    is_valid_aadhaar,
)
from dpdp_shield.synthetic import broken_aadhaar, fake_aadhaar

# Synthetic, checksum-valid numbers (base digits chosen by hand, last digit computed).
VALID = ["234567890124", "987654321096", "567812345678", "712345678908"]


@pytest.mark.parametrize("digits", VALID)
def test_valid_numbers_pass_structure_check(digits):
    assert is_valid_aadhaar(digits)


@pytest.mark.parametrize(
    "digits,why",
    [
        ("234567890125", "wrong check digit"),
        ("134567890124", "starts with 1"),
        ("034567890124", "starts with 0"),
        ("23456789012", "11 digits"),
        ("2345678901245", "13 digits"),
        ("23456789012a", "has a letter"),
    ],
)
def test_invalid_numbers_fail(digits, why):
    assert not is_valid_aadhaar(digits), why


def test_palindrome_is_rejected_even_if_checksum_passes():
    # Search for a 12-digit palindrome that passes Verhoeff, to prove the extra rule works.
    from dpdp_shield.verhoeff import verhoeff_ok

    for n in range(200000, 1000000):
        half = str(n)
        pal = half + half[::-1]
        if verhoeff_ok(pal):
            assert not is_valid_aadhaar(pal)
            return
    pytest.skip("no checksum-valid palindrome found in range")


@pytest.mark.parametrize(
    "written",
    ["2345 6789 0124", "2345-6789-0124", "234567890124"],
)
def test_common_spellings_are_found(written):
    text = f"number is {written} ok"
    found = detect_aadhaar(text)
    assert len(found) == 1
    e = found[0]
    assert text[e.start : e.end] == written
    assert e.type == "IN_AADHAAR"


def test_mixed_separators_not_matched():
    assert detect_aadhaar("2345 6789-0124") == []


def test_inside_longer_number_not_matched():
    assert detect_aadhaar("order 92345678901245 shipped") == []
    assert detect_aadhaar("ref 1234567890124") == []


def test_checksum_failure_not_reported():
    assert detect_aadhaar("tracking 2345 6789 0125") == []


@pytest.mark.parametrize(
    "text,word",
    [
        ("bhai mera aadhar 2345 6789 0124 hai", "aadhar"),
        ("Aadhaar no: 9876 5432 1096", "aadhaar"),
        ("adhar card ka number 567812345678 bhej do", "adhar"),
        ("KYC ke liye 7123-4567-8908 chahiye", "kyc"),
        ("mera आधार 2345 6789 0124", "आधार"),
    ],
)
def test_hinglish_context_raises_score(text, word):
    found = detect_aadhaar(text)
    assert len(found) == 1
    assert found[0].score == CONTEXT_SCORE
    assert f"context:{word}" in found[0].reasons


def test_no_context_gives_base_score():
    found = detect_aadhaar("call me later 2345 6789 0124 thanks")
    assert len(found) == 1
    assert found[0].score == BASE_SCORE
    assert found[0].reasons == ("pattern", "verhoeff")


def test_short_context_word_needs_boundary():
    # "fluid" contains "uid" but is not a context word.
    found = detect_aadhaar("fluid tank 2345 6789 0124")
    assert found[0].score == BASE_SCORE


def test_min_score_can_require_context():
    assert detect_aadhaar("2345 6789 0124", min_score=0.9) == []
    assert len(detect_aadhaar("aadhar 2345 6789 0124", min_score=0.9)) == 1


def test_several_numbers_in_one_message():
    text = "mera aadhar 2345 6789 0124 aur papa ka 9876 5432 1096"
    found = detect_aadhaar(text)
    assert [text[e.start : e.end] for e in found] == ["2345 6789 0124", "9876 5432 1096"]


def test_phone_number_is_not_aadhaar():
    assert detect_aadhaar("call karo 98765 43210") == []
    assert detect_aadhaar("+91 9876543210") == []


def test_generated_fakes_are_always_found():
    rng = random.Random(42)
    for _ in range(300):
        value = fake_aadhaar(rng)
        found = detect_aadhaar(f"aadhar {value}")
        assert len(found) == 1 and found[0].value == value


def test_generated_hard_negatives_are_never_found():
    rng = random.Random(43)
    for _ in range(300):
        assert detect_aadhaar(f"aadhar {broken_aadhaar(rng)}") == []
