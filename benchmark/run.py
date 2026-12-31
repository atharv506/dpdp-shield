"""Run the benchmark: python -m benchmark.run

Uses the dev split. Pass --split test only for final numbers, never for tuning.
"""

from __future__ import annotations

import argparse
import hashlib
import random
from pathlib import Path
from typing import Callable

from benchmark.fill import fill
from benchmark.score import Span, count_hits, metrics
from dpdp_shield import find_entities

HERE = Path(__file__).parent
FILES = ("templates.txt", "messy.txt", "voter.txt", "card.txt")  # tidy, hard, extra voter ID, cards; scored separately

Message = tuple[str, list[Span]]  # the text, and the answer key


def split_of(template: str) -> str:
    """About 1 template in 5 is "test". Depends only on the text, so it never changes."""
    return "test" if hashlib.sha256(template.encode("utf-8")).digest()[0] % 5 == 0 else "dev"


def load_templates(split: str, file: str = "templates.txt") -> list[str]:
    lines = [line.strip() for line in (HERE / file).read_text(encoding="utf-8-sig").splitlines()]
    return [t for t in lines if t and not t.startswith("#") and split_of(t) == split]


def make_messages(templates: list[str], copies: int, seed: int = 1) -> list[Message]:
    rng = random.Random(seed)
    return [fill(t, rng) for t in templates for _ in range(copies)]


def shield(text: str) -> list[Span]:
    return [(e.type, e.start, e.end) for e in find_entities(text)]


TOOLS = ("shield", "presidio")


def get_tool(name: str) -> Callable[[str], list[Span]]:
    if name == "shield":
        return shield
    from benchmark.presidio_tool import MIN_SCORE, make_presidio  # only needed for this tool

    return make_presidio(MIN_SCORE)


def evaluate(
    messages: list[Message], detect: Callable[[str], list[Span]]
) -> dict[str, tuple[int, int, int]]:
    """Add up (tp, fp, fn) for each entity type over all messages.

    Example result: {"IN_PAN": (10, 0, 2), "IN_PHONE": (7, 1, 0)}
    """
    totals = {}
    for text, expected in messages:
        found = detect(text)
        types = {span[0] for span in expected + found}
        for entity_type in types:
            exp = [s for s in expected if s[0] == entity_type]
            got = [s for s in found if s[0] == entity_type]

            tp, fp, fn = count_hits(exp, got)   

            old = totals.get(entity_type, (0, 0, 0))
            totals[entity_type] = (old[0] + tp, old[1] + fp, old[2] + fn)
        
    return totals


def print_table(totals: dict[str, tuple[int, int, int]]) -> None:
    print(f"{'type':<17}{'precision':>10}{'recall':>8}{'f1':>7}{'missed':>8}{'false':>7}")
    for entity_type, (tp, fp, fn) in sorted(totals.items()):
        precision, recall, f1 = metrics(tp, fp, fn)
        print(f"{entity_type:<17}{precision:>10.3f}{recall:>8.3f}{f1:>7.3f}{fn:>8}{fp:>7}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--split", choices=("dev", "test"), default="dev")
    parser.add_argument("--copies", type=int, default=10, help="messages made from each template")
    parser.add_argument("--tool", choices=TOOLS, default="shield")
    args = parser.parse_args()
    detect = get_tool(args.tool)
    for file in FILES:
        messages = make_messages(load_templates(args.split, file), args.copies)
        print(f"\n{file}: {len(messages)} messages, {args.split} split, {args.tool}")
        print_table(evaluate(messages, detect))


if __name__ == "__main__":
    main()
