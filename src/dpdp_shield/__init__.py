"""DPDP Shield: find and mask Indian personal data in English and Hinglish text
before it reaches an AI model."""

from dpdp_shield.entities import Entity
from dpdp_shield.masking import MODES, RedactResult, find_entities, redact, restore

__version__ = "0.2.0"

__all__ = ["Entity", "MODES", "RedactResult", "find_entities", "redact", "restore", "__version__"]
