"""Helpers shared by the detectors: context words, scores and amount checks."""

from __future__ import annotations

import re
from typing import Iterable

from dpdp_shield.entities import Entity

# Scores mean the same thing in every detector.
BASE_SCORE = 0.6  # the shape (and check, if there is one) matches, nothing else
STRONG_SCORE = 0.8  # extra evidence, such as a +91 prefix or a strict checksum
CONTEXT_SCORE = 0.95  # a context word is nearby, or the value is unmistakable

# How many characters before or after a match we search for a context word.
CONTEXT_WINDOW = 40


def context_regex(words: Iterable[str]) -> re.Pattern[str]:
    """Build one regex for a list of context words.

    Words of 3 letters or fewer need a word boundary on both sides, so "fluid"
    does not count as "uid". Longer words may run into the next word
    ("aadharcard"), which people often type.
    """

    def one(word: str) -> str:
        return re.escape(word) + (r"(?![a-z])" if len(word) <= 3 else "")

    longest_first = sorted(words, key=len, reverse=True)
    return re.compile(r"(?<![a-z])(" + "|".join(map(one, longest_first)) + ")", re.IGNORECASE)


def context_word_near(pattern: re.Pattern[str], text: str, start: int, end: int) -> str | None:
    """Return the context word close to text[start:end], or None.

    The value itself is blanked out, so "pan@ybl" can't be its own context.
    """
    before = text[max(0, start - CONTEXT_WINDOW) : start]
    after = text[end : end + CONTEXT_WINDOW]
    m = pattern.search(before + "\n" + after)
    return m.group(1).lower() if m else None


_CURRENCY_BEFORE = re.compile(r"(?:₹|(?<![a-z])(?:rs\.?|inr))\s*$", re.IGNORECASE)
_CURRENCY_AFTER = re.compile(r"\s*(?:/-|(?:rs|inr|rupees?|rupaye|rupay)(?![a-z]))", re.IGNORECASE)


def looks_like_amount(text: str, start: int, end: int) -> bool:
    """True for '₹9876543210', 'Rs. 9876543210' or '9876543210 rupees'."""
    return bool(
        _CURRENCY_BEFORE.search(text[max(0, start - 8) : start]) or _CURRENCY_AFTER.match(text, end)
    )


def entity_from_match(
    entity_type: str, m: re.Match[str], score: float, reasons: Iterable[str], word: str | None = None
) -> Entity:
    """Build the Entity for a whole regex match, adding the context reason if any."""
    all_reasons = tuple(reasons) + ((f"context:{word}",) if word else ())
    return Entity(entity_type, m.start(), m.end(), m.group(0), score, all_reasons)
