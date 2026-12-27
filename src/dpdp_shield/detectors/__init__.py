"""Detectors for Indian personal data. Each one exposes ``detect(text) -> list[Entity]``."""

from dpdp_shield.detectors.aadhaar import detect_aadhaar

ALL_DETECTORS = (detect_aadhaar,)

__all__ = ["ALL_DETECTORS", "detect_aadhaar"]
