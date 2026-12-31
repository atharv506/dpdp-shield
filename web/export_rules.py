"""Keep the website's detectors the same as the Python ones: python -m web.export_rules

Writes src/rules.json (word lists) and src/parity.json (made-up messages with the
answers Python gives). `npm test` checks that the TypeScript code gives the same answers.
"""

from __future__ import annotations

import json
from pathlib import Path

from benchmark.run import FILES, load_templates, make_messages
from dpdp_shield import redact
from dpdp_shield.detectors import aadhaar, bank_account, card, gstin, ifsc, pan, phone, upi, voter

SRC = Path(__file__).with_name("src")
MODULES = (aadhaar, pan, upi, phone, gstin, ifsc, voter, bank_account, card)

# Odd cases the benchmark messages don't have.
EXTRA = (
    "",
    "fluid 2345 6789 0124",
    "2345-6789-0124 aur 2345 6789-0124",
    "+919876543210, 0091 98765 43210, 987-654-3210, 09876543210",
    "₹9876543210, Rs. 9876543210, 9876543210 rupees, 9876543210/-",
    "TXN9876543210 mob9876543210",
    "name@ybl.kal a.b@ybl root@server upi me@newbank x@example.com",
    "pan abcpe-1234-f ABCPE 0000 F abcpe1234f",
    "ye lo ABC1234567, abc1234567 aur ABC-1234567",
    "ye lo ABC1234567 order TKT1234567",
    "bank 9876543210 account 98765432101234567",
    "<IN_PAN_1> <IN_PAN_3> pan ABCPE1234F, pan XYZPE9876K",
    "4111 1111 1111 1111 aur 4111-1111-1111-1111 aur 4111111111111111",
    "4111 1111 1111 1112, 4111 1111-1111 1111, 3782 822463 10005, 378282246310005",
    "TXN4111111111111111 card4111111111111111 +4111111111111111 4111111111111111.5",
    "aadhar kyc 4111 1111 1111 1111",
    "account 4111111111111111",
    "A.B@ybl a.b@YBL ab@ybl call 98765 43210 ya +91 9876543210",
)


def build() -> dict[str, str]:
    rules = {
        "contextWords": {m.ENTITY_TYPE: list(m.CONTEXT_WORDS) for m in MODULES},
        "otherCodeWords": list(voter.OTHER_CODE_WORDS),
        "upiHandles": sorted(upi.KNOWN_HANDLES),
        "panHolderTypes": pan.HOLDER_TYPES,
        "gstinStateCodes": sorted(gstin.STATE_CODES),
    }
    texts = [text for f in FILES for text, _ in make_messages(load_templates("dev", f), copies=1)]
    parity = []
    for text in (*texts, *EXTRA):
        result = redact(text)
        parity.append(
            {
                "text": text,
                "entities": [e.as_dict() for e in result.entities],
                "token": result.text,
                "mask": redact(text, "mask").text,
                "last4": redact(text, "last4").text,
            }
        )
    dump = lambda data: json.dumps(data, ensure_ascii=False, indent=1) + "\n"  # noqa: E731
    return {"rules.json": dump(rules), "parity.json": dump(parity)}


if __name__ == "__main__":
    for name, content in build().items():
        (SRC / name).write_text(content, encoding="utf-8", newline="\n")
