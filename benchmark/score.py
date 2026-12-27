"""Score a detector: compare what it found with what is really in the text.

Each item is a tuple (type, start, end), for example ("IN_PAN", 9, 19).
A found item is a hit only if type, start and end all match exactly.
"""

from __future__ import annotations

Span = tuple[str, int, int]


def count_hits(expected: list[Span], found: list[Span]) -> tuple[int, int, int]:
    """Return (tp, fp, fn) for one message.

    tp: in both lists
    fp: found, but not expected (false alarm)
    fn: expected, but not found (a miss, which means a leak)
    """
    tp = len(set(expected) & set(found))
    fp = len(set(found) - set(expected))
    fn = len(set(expected) - set(found))
    
    return tp, fp, fn
    


def metrics(tp: int, fp: int, fn: int) -> tuple[float, float, float]:
    """Return (precision, recall, f1).

    precision: of everything found, how much was right
    recall:    of everything expected, how much was found
    f1:        2 * precision * recall / (precision + recall)

    If a division would be by zero, use 0.0 for that number.
    """
    precision = tp / (tp + fp) if tp + fp > 0 else 0.0
    recall = tp / (tp + fn) if tp + fn > 0 else 0.0

    f1 = 2 * precision * recall / (precision + recall) if precision + recall > 0 else 0.0

    return precision, recall, f1

