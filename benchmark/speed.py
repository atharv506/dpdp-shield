"""Measure how long one message takes: python -m benchmark.speed [--tool presidio]

p50: half of the messages are faster than this (a typical message)
p95: 95% of the messages are faster than this (a slow message)
"""

from __future__ import annotations

import argparse
import time
from typing import Callable

from benchmark.run import FILES, TOOLS, get_tool, load_templates, make_messages


def time_each(texts: list[str], detect: Callable[[str], object]) -> list[float]:
    """Return how many milliseconds detect(text) took, for each text."""
    # TODO (yours): time.perf_counter() gives the current time in seconds.
    times = []
    for text in texts:
        start = time.perf_counter()
        detect(text)
        end = time.perf_counter()
        times.append((end - start) * 1000)
    return times


def percentile(times: list[float], p: float) -> float:
    """Return the value that p percent of the times are at or below.

    Example: percentile([30, 10, 20, 40], 50) -> 20
    """
    ordered = sorted(times)
    rank = -(-len(ordered) * p // 100)  # len * p / 100, rounded up
    return ordered[max(1, int(rank)) - 1]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--tool", choices=TOOLS, default="shield")
    args = parser.parse_args()
    detect = get_tool(args.tool)
    texts = [text for f in FILES for text, _ in make_messages(load_templates("dev", f), copies=3)]
    for text in texts[:20]:
        detect(text)  # warm up: the first calls are always slower
    times = time_each(texts, detect)
    print(f"{args.tool}: {len(times)} messages")
    print(f"p50 {percentile(times, 50):.3f} ms, p95 {percentile(times, 95):.3f} ms")


if __name__ == "__main__":
    main()
