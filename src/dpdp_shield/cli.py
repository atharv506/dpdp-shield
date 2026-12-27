"""Command line: ``dpdp-shield redact "text"``, or pipe the text in on stdin."""

from __future__ import annotations

import argparse
import json
import sys
from typing import Sequence

from dpdp_shield import __version__
from dpdp_shield.masking import MODES, redact


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="dpdp-shield", description="Mask Indian personal data in English and Hinglish text."
    )
    parser.add_argument("--version", action="version", version=f"dpdp-shield {__version__}")
    commands = parser.add_subparsers(dest="command", required=True)
    cmd = commands.add_parser("redact", help="print the text with personal data masked")
    cmd.add_argument("text", nargs="?", help="text to mask; leave out (or use -) to read stdin")
    cmd.add_argument("--mode", choices=MODES, default="token", help="default: token")
    cmd.add_argument(
        "--json", action="store_true", help="print masked text plus what was found and why, never the real values"
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    args = _build_parser().parse_args(argv)
    # Windows pipes default to a legacy code page that can't hold Hindi or ₹.
    for stream in (sys.stdin, sys.stdout):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")
    from_stdin = args.text in (None, "-")
    text = sys.stdin.read() if from_stdin else args.text
    result = redact(text, mode=args.mode)
    if args.json:
        output = {"text": result.text, "entities": [e.as_dict() for e in result.entities]}
        print(json.dumps(output, ensure_ascii=False, indent=2))
    else:
        print(result.text, end="" if from_stdin and result.text.endswith("\n") else "\n")
    return 0
