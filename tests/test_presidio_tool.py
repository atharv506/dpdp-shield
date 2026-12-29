"""These tests use a stand-in for Presidio's results, so Presidio is not needed."""

from types import SimpleNamespace

from benchmark.presidio_tool import to_spans


def result(entity_type, start, end, score):
    return SimpleNamespace(entity_type=entity_type, start=start, end=end, score=score)


def test_uses_our_name_for_the_type():
    assert to_spans([result("PHONE_NUMBER", 5, 15, 0.7)], 0.4) == [("IN_PHONE", 5, 15)]


def test_skips_low_scores_but_keeps_an_exact_match():
    results = [result("IN_PAN", 0, 10, 0.1), result("IN_PAN", 20, 30, 0.4)]
    assert to_spans(results, 0.4) == [("IN_PAN", 20, 30)]


def test_skips_types_we_do_not_compare():
    assert to_spans([result("PERSON", 0, 5, 0.85)], 0.4) == []
