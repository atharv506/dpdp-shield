"""Use DPDP Shield's detectors inside Microsoft Presidio.

Needs: pip install "dpdp-shield[presidio]"

    from presidio_analyzer import AnalyzerEngine
    from dpdp_shield.presidio import ShieldRecognizer

    engine = AnalyzerEngine()
    engine.registry.add_recognizer(ShieldRecognizer())
    engine.analyze("paise rahul.test@okaxis pe bhej do", language="en")
"""

from __future__ import annotations

from presidio_analyzer import EntityRecognizer, RecognizerResult

from dpdp_shield.entities import Entity
from dpdp_shield.masking import find_entities

ENTITY_TYPES = (
    "IN_AADHAAR",
    "IN_PAN",
    "IN_UPI",
    "IN_PHONE",
    "IN_GSTIN",
    "IN_IFSC",
    "IN_VOTER",
    "IN_BANK_ACCOUNT",
    "IN_CARD",
)


def to_results(found: list[Entity], wanted: list[str]) -> list[RecognizerResult]:
    """Turn our entities into Presidio results, keeping only the wanted types.

    Each entity e has e.type, e.start, e.end and e.score.
    A Presidio result is made with
    RecognizerResult(entity_type=..., start=..., end=..., score=...).
    """
    results = []
    for e in found:
        if e.type in wanted:
            results.append(
                RecognizerResult(
                    entity_type=e.type,
                    start=e.start,
                    end=e.end,
                    score=e.score,
                )
            )
    return results


class ShieldRecognizer(EntityRecognizer):
    """One Presidio recognizer that runs every DPDP Shield detector."""

    def __init__(self, supported_language: str = "en") -> None:
        super().__init__(
            supported_entities=list(ENTITY_TYPES),
            name="DPDPShieldRecognizer",
            supported_language=supported_language,
        )

    def load(self) -> None:
        """Nothing to load: the detectors are plain rules."""

    def analyze(self, text: str, entities: list[str], nlp_artifacts=None) -> list[RecognizerResult]:
        return to_results(find_entities(text), entities or self.supported_entities)
