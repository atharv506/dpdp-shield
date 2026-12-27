import pytest

from benchmark.score import count_hits, metrics

PAN = ("IN_PAN", 9, 19)
PHONE = ("IN_PHONE", 30, 40)


def test_all_correct():
    assert count_hits([PAN, PHONE], [PHONE, PAN]) == (2, 0, 0)


def test_miss_and_false_alarm():
    assert count_hits([PAN], [PHONE]) == (0, 1, 1)


def test_span_off_by_one_is_not_a_hit():
    assert count_hits([PAN], [("IN_PAN", 9, 18)]) == (0, 1, 1)


def test_wrong_type_is_not_a_hit():
    assert count_hits([PAN], [("IN_VOTER", 9, 19)]) == (0, 1, 1)


def test_metrics():
    assert metrics(3, 1, 2) == pytest.approx((0.75, 0.6, 2 / 3))


def test_metrics_with_nothing():
    assert metrics(0, 0, 0) == (0.0, 0.0, 0.0)
