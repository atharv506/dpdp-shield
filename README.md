# DPDP Shield

Masks Aadhaar, PAN, UPI IDs and phone numbers in English and Hinglish text before it reaches an AI model.

> **Status: early prototype (v0.0.1).** Only the Aadhaar detector is built so far. PAN, UPI, phone and the rest come next. See the roadmap below.

## Why

Indian teams paste customer chats, KYC notes and support tickets into AI tools, and those messages are full of Aadhaar, PAN, phone and UPI details. Masking them before the text leaves for an outside AI company is one practical security safeguard under India's Digital Personal Data Protection Act, 2023.

DPDP Shield helps with that one safeguard. **It does not make anyone "DPDP compliant" on its own, and it is not legal advice.**

## Quick start

```bash
git clone <this repo>
cd dpdp-shield
python -m pip install -e ".[dev]"
python -m pytest
```

```python
from dpdp_shield import redact, restore

msg = "bhai mera aadhar 2345 6789 0124 hai, KYC kar dena"

result = redact(msg, mode="token")
print(result.text)      # bhai mera aadhar <IN_AADHAAR_1> hai, KYC kar dena
print(result.mapping)   # {'<IN_AADHAAR_1>': '2345 6789 0124'}

ai_reply = "KYC started for <IN_AADHAAR_1>."
print(restore(ai_reply, result.mapping))  # KYC started for 2345 6789 0124.

print(redact(msg, mode="last4").text)    # bhai mera aadhar XXXX XXXX 0124 hai, ...
```

The number above is made up. All examples and tests in this repo use synthetic numbers only.

## How it works

Every detector does three things:

1. **Pattern:** a regular expression finds the shape (for Aadhaar: 12 digits, often 4-4-4, first digit 2 to 9).
2. **Check:** a checksum or structure rule throws out look-alikes (for Aadhaar: the Verhoeff check digit, and no palindromes). This removes about 9 in 10 random 12-digit order or tracking numbers.
3. **Context:** nearby English or Hinglish words like *aadhar*, *adhar card*, *KYC* or *आधार* raise the confidence score.

Each finding says why it was flagged, for example `["pattern", "verhoeff", "context:aadhar"]`.

### Masking modes

| Mode    | Output example     | Reversible |
| ------- | ------------------ | ---------- |
| `token` | `<IN_AADHAAR_1>`   | Yes, with `restore()` |
| `mask`  | `XXXX XXXX XXXX`   | No |
| `last4` | `XXXX XXXX 0124`   | No |

## Roadmap

- [x] Week 1: package, tests, CI, Aadhaar detector with Verhoeff, masking modes
- [ ] Week 2: PAN, phone, UPI, GSTIN, IFSC, voter ID detectors and a command-line tool
- [ ] Week 3: synthetic Hinglish benchmark (about 1,000 messages) with precision, recall and F1
- [ ] Week 4: plug detectors into Microsoft Presidio as custom recognizers
- [ ] Week 5: FastAPI service (`/v1/redact`, `/v1/restore`, `/v1/entities`)
- [ ] Week 6: web demo
- [ ] Week 7: ML layer for names in Hinglish text
- [ ] Week 8: results table, release v0.1.0

## Limitations

- Prototype: only Aadhaar is detected today.
- Tested on synthetic text only.
- No images or scanned KYC documents.

## License

MIT
