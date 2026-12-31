"""Tests for the week-2 detectors, run through find_entities so that overlaps
between detectors are covered too. Every value is synthetic."""

import random

import pytest

from dpdp_shield import find_entities, synthetic
from dpdp_shield.detectors import (
    detect_bank_account,
    detect_card,
    detect_gstin,
    detect_ifsc,
    detect_pan,
    detect_phone,
    detect_upi,
    detect_voter,
)
from dpdp_shield.detectors.gstin import gstin_check_char, is_valid_gstin

GSTIN = synthetic.fake_gstin(random.Random(7))


def found(text):
    entities = find_entities(text)
    assert all(text[e.start : e.end] == e.value for e in entities)
    return [(e.type, e.value) for e in entities]


@pytest.mark.parametrize(
    "text,expected",
    [
        # PAN
        ("mera pan ABCPE1234F hai", [("IN_PAN", "ABCPE1234F")]),
        ("ABCPE1234F", [("IN_PAN", "ABCPE1234F")]),
        ("pan card abcpe1234f", [("IN_PAN", "abcpe1234f")]),
        ("pan no ABCPE 1234 F", [("IN_PAN", "ABCPE 1234 F")]),
        ("code ABCPE 1234 F", []),
        ("pan ABCDE1234F", []),  # D is not a holder type
        ("pan ABCPE0000F", []),
        ("pan XABCPE1234F", []),
        # UPI
        ("paise rahul.test@okaxis pe bhej do", [("IN_UPI", "rahul.test@okaxis")]),
        ("send to 9876543210@ybl.", [("IN_UPI", "9876543210@ybl")]),
        ("call karo ya 9876543210@ybl", [("IN_UPI", "9876543210@ybl")]),
        ("a/c se 9876543210@paytm ko", [("IN_UPI", "9876543210@paytm")]),
        ("upi id rahul@newbank", [("IN_UPI", "rahul@newbank")]),
        ("ssh root@server", []),
        ("git@github:foo/bar", []),
        ("upi rahul@paytm.com", []),
        ("rahul@gmail.com ko mail karo", []),
        ("upi rahul@bank-mail.co.in", []),
        # Phone
        ("call karo 98765 43210", [("IN_PHONE", "98765 43210")]),
        ("mera number 9876543210 hai", [("IN_PHONE", "9876543210")]),
        ("+91 98765-43210", [("IN_PHONE", "+91 98765-43210")]),
        ("KYC ke liye call +919876543210", [("IN_PHONE", "+919876543210")]),
        ("09876543210", [("IN_PHONE", "09876543210")]),
        ("987-654-3210", [("IN_PHONE", "987-654-3210")]),
        ("mob9876543210", [("IN_PHONE", "9876543210")]),
        ("9876543210@gmail.com", [("IN_PHONE", "9876543210")]),
        ("TXN9876543210", []),
        ("₹9876543210", []),
        ("Rs. 9876543210", []),
        ("9876543210 rupees", []),
        ("9876543210.50", []),
        ("5876543210", []),
        ("OTP 987654", []),
        ("98765432101234567", []),
        # GSTIN: the PAN inside it is not reported separately
        (f"GST no {GSTIN}", [("IN_GSTIN", GSTIN)]),
        (f"pan {GSTIN.lower()}", [("IN_GSTIN", GSTIN.lower())]),
        # IFSC
        ("ifsc TEST0123456", [("IN_IFSC", "TEST0123456")]),
        ("TEST0ABC123", [("IN_IFSC", "TEST0ABC123")]),
        ("ifsc test0123456", [("IN_IFSC", "test0123456")]),
        ("test0123456", []),
        ("ifsc TEST1123456", []),
        # Voter ID
        ("voter card ABC1234567", [("IN_VOTER", "ABC1234567")]),
        ("mera chunav card ABC1234567 hai", [("IN_VOTER", "ABC1234567")]),
        ("election id ABC1234567", [("IN_VOTER", "ABC1234567")]),
        ("मेरा पहचान पत्र ABC1234567", [("IN_VOTER", "ABC1234567")]),
        ("ye lo ABC1234567", [("IN_VOTER", "ABC1234567")]),
        ("ye lo abc1234567", []),
        ("voter id ABC1234567, order kab aayega", [("IN_VOTER", "ABC1234567")]),
        ("election duty ka bill BIL2045517", []),
        ("order ABC1234567 kab aayega", []),
        ("order ABC1234567", []),
        # Bank account
        ("mera khata 12345678901234", [("IN_BANK_ACCOUNT", "12345678901234")]),
        ("a/c no 123456789", [("IN_BANK_ACCOUNT", "123456789")]),
        ("order 12345678901234", []),
        ("account mein ₹123456789 aaye", []),
        ("account 12345678", []),
        # Card: grouped, together, Amex, Hindi; the numbers are public test cards
        ("debit card 4111 1111 1111 1111 hai", [("IN_CARD", "4111 1111 1111 1111")]),
        ("ye lo 4111-1111-1111-1111", [("IN_CARD", "4111-1111-1111-1111")]),
        ("ye lo 4111111111111111", [("IN_CARD", "4111111111111111")]),
        ("amex 3782 822463 10005", [("IN_CARD", "3782 822463 10005")]),
        ("कार्ड 5555555555554444 ब्लॉक करो", [("IN_CARD", "5555555555554444")]),
        ("card4111111111111111", [("IN_CARD", "4111111111111111")]),
        ("card 4111 1111 1111 1112", []),  # wrong check digit
        ("card 4111 1111-1111 1111", []),  # mixed separators
        ("order 1111111111111117", []),  # no card starts with 1
        ("TXN4111111111111111", []),
        ("card 41111111111111111111", []),  # inside a longer number
        # its first 12 digits pass the Aadhaar check, but the whole card wins
        ("aadhar kyc 5555 5555 0001 0005", [("IN_CARD", "5555 5555 0001 0005")]),
        # a 16-digit account number that happens to pass the card check
        ("account 4111111111111111", [("IN_BANK_ACCOUNT", "4111111111111111")]),
        # Several types in one message, each with its own context
        (
            "a/c 12345678901234, IFSC TEST0123456, call karo 98765 43210, aadhar 2345 6789 0124",
            [
                ("IN_BANK_ACCOUNT", "12345678901234"),
                ("IN_IFSC", "TEST0123456"),
                ("IN_PHONE", "98765 43210"),
                ("IN_AADHAAR", "2345 6789 0124"),
            ],
        ),
    ],
)
def test_messages(text, expected):
    assert found(text) == expected


@pytest.mark.parametrize(
    "detect,make,word",
    [
        (detect_pan, synthetic.fake_pan, "pan"),
        (detect_upi, synthetic.fake_upi, "upi"),
        (detect_phone, synthetic.fake_phone, "call"),
        (detect_gstin, synthetic.fake_gstin, "gst"),
        (detect_ifsc, synthetic.fake_ifsc, "ifsc"),
        (detect_voter, synthetic.fake_voter, "voter"),
        (detect_bank_account, synthetic.fake_bank_account, "khata"),
        (detect_card, synthetic.fake_card, "card"),
    ],
)
def test_generated_fakes_are_always_found(detect, make, word):
    rng = random.Random(42)
    for _ in range(300):
        value = make(rng)
        entities = detect(f"{word} {value} hai")
        assert [e.value for e in entities] == [value]
        assert f"context:{word}" in entities[0].reasons


@pytest.mark.parametrize(
    "detect,make,word",
    [(detect_pan, synthetic.broken_pan, "pan"), (detect_gstin, synthetic.broken_gstin, "gst"), (detect_card, synthetic.broken_card, "card")],
)
def test_generated_hard_negatives_are_never_found(detect, make, word):
    rng = random.Random(43)
    for _ in range(300):
        assert detect(f"{word} {make(rng)}") == []


@pytest.mark.parametrize(
    "detect,text,score",
    [
        (detect_pan, "ABCPE1234F", 0.6),
        (detect_phone, "9876543210", 0.6),
        (detect_phone, "+91 9876543210", 0.8),
        (detect_upi, "rahul@ybl", 0.95),
        (detect_upi, "gpay rahul@newbank", 0.8),
        (detect_gstin, GSTIN, 0.8),
        (detect_ifsc, "TEST0123456", 0.6),
        (detect_voter, "voter ABC1234567", 0.8),
        (detect_voter, "ye lo ABC1234567", 0.6),
        (detect_bank_account, "khata 123456789", 0.8),
        (detect_card, "4111111111111111", 0.6),
        (detect_card, "4111 1111 1111 1111", 0.95),
        (detect_card, "card 4111111111111111", 0.95),
    ],
)
def test_scores_and_min_score(detect, text, score):
    assert [e.score for e in detect(text)] == [score]
    assert detect(text, min_score=score + 0.01) == []


def test_gstin_agrees_with_stdnum():
    gstin = pytest.importorskip("stdnum.in_.gstin")
    rng = random.Random(44)
    for _ in range(300):
        good, bad = synthetic.fake_gstin(rng), synthetic.broken_gstin(rng)
        assert is_valid_gstin(good) and not is_valid_gstin(bad)
        if good[:2] != "38":  # stdnum's state list is missing 38 (Ladakh)
            assert gstin.is_valid(good) and not gstin.is_valid(bad)


def test_ladakh_state_code_is_accepted():
    first14 = "38ABCPE1234F1Z"
    assert is_valid_gstin(first14 + gstin_check_char(first14))


def test_bank_is_a_clue_for_an_account_number():
    assert found("plz verify, bank-91088289275307") == [("IN_BANK_ACCOUNT", "91088289275307")]


def test_ifsc_code_is_a_clue_for_an_account_number():
    text = "NEFT ke liye details 91088289275307 aur ABCD0123456 hain"
    assert found(text) == [("IN_BANK_ACCOUNT", "91088289275307"), ("IN_IFSC", "ABCD0123456")]
