import time

from benchmark.speed import percentile, time_each


def test_one_time_for_each_text_in_order():
    seen = []
    assert len(time_each(["a", "b", "c"], seen.append)) == 3
    assert seen == ["a", "b", "c"]


def test_times_are_in_milliseconds():
    [ms] = time_each(["a"], lambda text: time.sleep(0.05))
    assert 40 < ms < 1000


def test_percentile():
    assert percentile([30, 10, 20, 40], 50) == 20
    assert percentile(list(range(1, 101)), 95) == 95
    assert percentile([7], 95) == 7
