"""Plain Microsoft Presidio, set up to be compared fairly with DPDP Shield.

Presidio's Indian recognizers are off by default. They are switched on here,
because leaving them off would make the comparison unfair.
Needs: pip install -e ".[bench]" and the spaCy model en_core_web_lg.
"""

from __future__ import annotations

from typing import Callable

from benchmark.score import Span

# Presidio's name -> our name. Presidio has no recognizer for UPI IDs, IFSC
# codes or Indian bank accounts, so those types are missing here.
NAMES = {
    "IN_AADHAAR": "IN_AADHAAR",
    "IN_PAN": "IN_PAN",
    "IN_GSTIN": "IN_GSTIN",
    "IN_VOTER": "IN_VOTER",
    "PHONE_NUMBER": "IN_PHONE",
}

# Picked on the dev split: Presidio's best score there. At its default of 0 it
# flags most 10-character words containing 4 digits as a PAN.
MIN_SCORE = 0.3


def to_spans(results: list, min_score: float) -> list[Span]:
    """Turn Presidio's results into our (type, start, end) spans.

    Each result r has r.entity_type, r.start, r.end and r.score.
    Skip a result if its type is not in NAMES, or its score is below min_score.
    """

    spans = []
    for r in results:
        if r.entity_type in NAMES and r.score >= min_score:
            spans.append((NAMES[r.entity_type], r.start, r.end))
    return spans


def make_presidio(min_score: float) -> Callable[[str], list[Span]]:
    """Return a function that runs Presidio on a text, like ``shield`` in run.py."""
    from presidio_analyzer import AnalyzerEngine
    from presidio_analyzer.predefined_recognizers import (
        InAadhaarRecognizer,
        InGstinRecognizer,
        InPanRecognizer,
        InVoterRecognizer,
    )

    engine = AnalyzerEngine()
    for recognizer in (InAadhaarRecognizer, InPanRecognizer, InGstinRecognizer, InVoterRecognizer):
        engine.registry.add_recognizer(recognizer())

    def detect(text: str) -> list[Span]:
        return to_spans(engine.analyze(text=text, language="en", entities=list(NAMES)), min_score)

    return detect
