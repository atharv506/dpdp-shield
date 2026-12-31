"""Detectors for Indian personal data. Each one is ``detect_x(text, min_score) -> list[Entity]``."""

from dpdp_shield.detectors.aadhaar import detect_aadhaar
from dpdp_shield.detectors.bank_account import detect_bank_account
from dpdp_shield.detectors.card import detect_card
from dpdp_shield.detectors.gstin import detect_gstin
from dpdp_shield.detectors.ifsc import detect_ifsc
from dpdp_shield.detectors.pan import detect_pan
from dpdp_shield.detectors.phone import detect_phone
from dpdp_shield.detectors.upi import detect_upi
from dpdp_shield.detectors.voter import detect_voter

ALL_DETECTORS = (
    detect_aadhaar,
    detect_pan,
    detect_upi,
    detect_phone,
    detect_gstin,
    detect_ifsc,
    detect_voter,
    detect_bank_account,
    detect_card,
)

__all__ = [
    "ALL_DETECTORS",
    "detect_aadhaar",
    "detect_bank_account",
    "detect_card",
    "detect_gstin",
    "detect_ifsc",
    "detect_pan",
    "detect_phone",
    "detect_upi",
    "detect_voter",
]
