"""Our detectors running inside Presidio. Skipped when Presidio is not installed.
Every value is synthetic."""

import pytest

pytest.importorskip("presidio_analyzer")

from presidio_analyzer import AnalyzerEngine, RecognizerRegistry  # noqa: E402
from presidio_analyzer.nlp_engine import SpacyNlpEngine  # noqa: E402

from dpdp_shield.detectors import ALL_DETECTORS  # noqa: E402
from dpdp_shield.entities import Entity  # noqa: E402
from dpdp_shield.presidio import ENTITY_TYPES, ShieldRecognizer, to_results  # noqa: E402

UPI = Entity("IN_UPI", 6, 23, "rahul.test@okaxis", 0.95)
PAN = Entity("IN_PAN", 30, 40, "ABCPE1234F", 0.6)


def as_tuples(results):
    return [(r.entity_type, r.start, r.end, r.score) for r in results]


def test_every_detector_type_is_listed():
    assert len(ENTITY_TYPES) == len(ALL_DETECTORS)


def test_converts_each_entity():
    assert as_tuples(to_results([UPI, PAN], ["IN_UPI", "IN_PAN"])) == [
        ("IN_UPI", 6, 23, 0.95),
        ("IN_PAN", 30, 40, 0.6),
    ]


def test_skips_types_that_were_not_asked_for():
    assert as_tuples(to_results([UPI, PAN], ["IN_PAN"])) == [("IN_PAN", 30, 40, 0.6)]


def test_works_inside_the_presidio_engine():
    import spacy

    nlp_engine = SpacyNlpEngine()
    nlp_engine.nlp = {"en": spacy.blank("en")}  # our rules need no language model
    registry = RecognizerRegistry(recognizers=[ShieldRecognizer()])
    engine = AnalyzerEngine(registry=registry, nlp_engine=nlp_engine, supported_languages=["en"])

    text = "paise rahul.test@okaxis pe bhej do, ifsc ABCD0123456"
    found = {(r.entity_type, text[r.start : r.end]) for r in engine.analyze(text, language="en")}
    assert found == {("IN_UPI", "rahul.test@okaxis"), ("IN_IFSC", "ABCD0123456")}
