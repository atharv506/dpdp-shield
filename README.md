# DPDP Shield

Masks Aadhaar, PAN, UPI IDs, phone and card numbers in English and Hinglish text before it reaches an AI model.

**[Try the demo](https://dpdp-shield-demo.onrender.com/)** · **[Get the ChatGPT extension](https://dpdp-shield-demo.onrender.com/extension/)** · [Developer guide](https://dpdp-shield-demo.onrender.com/developers/) · [API docs](https://dpdp-shield-i1vw.onrender.com/docs) (free server, the first load can take a minute)

![A message with a PAN and a phone number is typed on the demo website. The AI side shows only tokens, and the reply on the user's side shows the real values again.](docs/demo.gif)

*The [website demo](https://dpdp-shield-demo.onrender.com/), with made-up numbers and a pretend AI.*

> **Status: early prototype (v0.2.0).** The rule-based detectors, command-line tool and a first benchmark work. On a small synthetic test it found 93.4% of the IDs with 95.9% precision; see [Results](#results).

## Why

Indian teams paste customer chats, KYC notes and support tickets into AI tools, and those messages are full of Aadhaar, PAN, phone and UPI details. Masking them before the text leaves for an outside AI company is one practical security safeguard under India's Digital Personal Data Protection Act, 2023.

DPDP Shield helps with that one safeguard. **It does not make anyone "DPDP compliant" on its own, and it is not legal advice.**

## ChatGPT extension (early version)

`extension/` is a Chrome extension that masks your message when you send it on chatgpt.com. These two screenshots show the same real chat, with a made-up PAN and phone number:

| What you see | What ChatGPT got |
| --- | --- |
| ![The chat with the PAN and phone number visible, marked in orange](web/public/you-see.png) | ![The same chat with the tokens IN_PAN_4 and IN_PHONE_4 in their place, marked in green](web/public/chatgpt-got.png) |

1. You type your message as usual and press Enter or Send.
2. The extension stops the message, finds the IDs and replaces each one with a token, such as `[IN_PAN_4]`. Then it sends the message.
3. ChatGPT writes its reply using the tokens. It is not sent the real PAN or phone number in your message.
4. The extension shows the real values in your message and in the reply, marked in orange.
5. The button at the top switches between the two views, so you can check what was sent.

It works inside the browser and does not use our API. The number in a token only counts up: a new value gets the next number.

### Install it

It is not in the Chrome Web Store, so you add it by hand. You need Chrome on a computer, and no coding:

1. **[Download the zip](https://dpdp-shield-demo.onrender.com/dpdp-shield-chatgpt.zip)** (the same file is in this repo at `web/public/dpdp-shield-chatgpt.zip`).
2. Extract it and keep the folder. Chrome uses it every time it starts.
3. Open `chrome://extensions` and turn on **Developer mode**.
4. Click **Load unpacked** and pick the folder you extracted.
5. Reload ChatGPT and try it with made-up numbers first.

It does not update by itself: download the new zip, replace the files, and click the reload arrow in `chrome://extensions`.

To build it yourself instead, then load `extension/dist`:

```bash
cd extension
npm install
npm run build    # npm run zip also makes the download for the website
```

### Know the limits

- If it cannot mask a message, it blocks it. A long paste with IDs in it is refused, because ChatGPT may turn it into a file.
- In ChatGPT's editable email box, real values are drawn on top of the tokens. Do not type private IDs into that box: there is no send step to mask them, and ChatGPT may save it as you type.
- It covers typed text only, not files, photos, voice or the phone app, and it misses some IDs, like the rest of this project.
- You type in ChatGPT's own box and the real values are shown on its page, so code on that page could still read them. The extension changes what is sent as your message.
- Real values stay in the browser's memory until you close it. After that, old chats show the tokens.
- It can stop working when ChatGPT changes its page. If "private ID will be masked" does not appear while you type an ID, do not send it.

For developers: `npm test` loads it into your own Chrome and types into a fake ChatGPT page; nothing is sent to OpenAI.

## Results

Microsoft Presidio is a good free tool for finding personal data, but it has no built-in detector for UPI IDs, IFSC codes or Indian bank accounts. DPDP Shield covers all three.

Both tools were tested on 73 held-out Hinglish, Hindi and English message templates, each filled with 10 sets of made-up values (730 messages).

| | DPDP Shield | Presidio |
| --- | --- | --- |
| **All 8 types:** recall | **93.4%** | 45.8% |
| **All 8 types:** precision | **95.9%** | 86.6% |
| **Only the 5 types Presidio supports:** recall | **94.6%** | 94.1% |
| **Only the 5 types Presidio supports:** precision | **94.6%** | 86.6% |

Recall is the share of real IDs that were found (a miss is a leak). Precision is the share of flagged items that really were IDs.

On the 5 types both tools support, the two found about the same share. Presidio raised 54 false alarms against our 20. All 20 of ours, and 40 of Presidio's, come from 4 look-alike messages (such as order and ticket codes) that we added to test voter IDs.

**Speed** for one short message, on a Windows laptop:

| | DPDP Shield | Presidio |
| --- | --- | --- |
| Typical message (p50) | 0.02 ms | 4.2 ms |
| Slow message (p95) | 0.05 ms | 8.3 ms |

This is not a like-for-like race: Presidio also runs a language model on each message, which lets it find names and places. DPDP Shield uses rules only and finds neither.

<details>
<summary>Results for each type</summary>

"Slots" is how many different places in the templates hold that ID.

| Type | Slots | Shield recall | Shield precision | Presidio recall | Presidio precision |
| --- | --- | --- | --- | --- | --- |
| Aadhaar | 8 | 100% | 100% | 87.5% | 100% |
| PAN | 10 | 90.0% | 100% | 90.0% | 100% |
| Phone | 10 | 90.0% | 100% | 100% | 87.7% |
| GSTIN | 6 | 100% | 100% | 96.7% | 100% |
| Voter ID | 3 | 100% | 60.0% | 100% | 42.9% |
| UPI | 7 | 100% | 100% | not supported | - |
| IFSC | 13 | 92.3% | 100% | not supported | - |
| Bank account | 19 | 89.5% | 94.4% | not supported | - |

</details>

**Read these with care.** The messages are made up, not real chats, and the test is small: voter ID has only 3 slots. In the first test run it had 1, which we missed (0%). We then wrote more voter ID messages, improved the detector using the practice ones only, and ran the test two more times, once after each change (66.7%, then 100%). The same author wrote the new messages and the detector's word lists, so that score may flatter us. A hit counts only if the type and the exact position are right. Presidio ran with its Indian detectors switched on (they are off by default) and the minimum score that suited it best on our practice messages.

**Card numbers** came later (v0.2.0) and are not in the tables above. In a separate test of 100 messages from 10 new templates, all 80 card numbers were found. About 1 in 10 random 16-digit order numbers passes the card check digit by luck, so some will be masked by mistake. That test is easy and very small, and the same author wrote the messages and the detector, so expect worse on real chats. The results above did not change.

To run the benchmark on the practice (dev) messages, first follow the [Quick start](#quick-start), then:

```bash
python -m benchmark.run
python -m pip install -e ".[bench]"          # for the Presidio comparison
python -m spacy download en_core_web_lg
python -m benchmark.run --tool presidio
python -m benchmark.speed                    # add --tool presidio to compare
```

## Quick start

You need Python 3.11 or newer.

```bash
git clone https://github.com/atharv506/dpdp-shield
cd dpdp-shield
python -m pip install -e ".[dev]"
python -m pytest        # optional: runs the tests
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

From the command line (leave the text out to read it from stdin, which keeps it out of your shell history):

```bash
dpdp-shield redact "paise rahul.test@okaxis pe bhej do, call karo 98765 43210"
# paise <IN_UPI_1> pe bhej do, call karo <IN_PHONE_1>
dpdp-shield redact --mode last4 "call karo 98765 43210"
dpdp-shield redact --json "pan ABCPE1234F"   # also shows what was found and why
```

To talk to an AI safely, send it only `result.text`, and keep `result.mapping` to yourself. `examples/safe_chat.py` shows the whole trip with a pretend AI:

```text
You typed:     paise rahul.test@okaxis pe bhej do, call karo 98765 43210
The AI sees:   paise <IN_UPI_1> pe bhej do, call karo <IN_PHONE_1>
```

The number above is made up. All examples and tests in this repo use synthetic numbers only.

## Use it with Microsoft Presidio

Already using Presidio? Add all of DPDP Shield's detectors to it, including UPI, IFSC and bank accounts:

```bash
python -m pip install -e ".[presidio]"
python -m spacy download en_core_web_lg      # Presidio's default language model
```

```python
from presidio_analyzer import AnalyzerEngine
from dpdp_shield.presidio import ShieldRecognizer

engine = AnalyzerEngine()
engine.registry.add_recognizer(ShieldRecognizer())

shield_types = ShieldRecognizer().supported_entities
engine.analyze("paise rahul.test@okaxis pe bhej do", language="en", entities=shield_types)
# finds IN_UPI at 6-23 with score 0.95
```

Passing `entities` is optional. Without it, Presidio's own detectors for other countries run too, and one of them reported the made-up mobile number `9876543210` as a UK health service number.

## Web API

Try it live: **https://dpdp-shield-i1vw.onrender.com/docs** (a free server, so the first visit can take about a minute). Use made-up numbers only.

| Endpoint | What it does |
| --- | --- |
| `POST /v1/redact` | Masks a message and returns a `session_id` |
| `POST /v1/restore` | Puts the real values back in the AI's reply, using the `session_id` |
| `GET /v1/entities` | Lists the ID types it can find |

Real values are kept in memory for up to 10 minutes so that they can be restored, and are never written to disk or logs. To run it yourself:

```bash
docker build -t dpdp-shield .
docker run --rm -p 8000:8000 dpdp-shield     # then open http://127.0.0.1:8000/docs
```

## Website

`web/` is a demo (React and TypeScript) that shows what you typed, what the AI sees and the restored reply. The detectors run in the browser, so what you type is not sent anywhere. They are a TypeScript copy of the Python ones, and tests check that both give the same answers. It is live at https://dpdp-shield-demo.onrender.com/. The [developer guide](https://dpdp-shield-demo.onrender.com/developers/) covers the API, the library and the Presidio plug-in.

```bash
cd web
npm install
npm run dev      # npm test runs the comparison with the Python answers
```

## How it works

Every detector does three things:

1. **Pattern:** a regular expression finds the shape (for Aadhaar: 12 digits, often 4-4-4, first digit 2 to 9).
2. **Check:** a checksum or structure rule throws out look-alikes (for Aadhaar: the Verhoeff check digit, and no palindromes). This removes about 9 in 10 random 12-digit order or tracking numbers.
3. **Context:** nearby English or Hinglish words like *aadhar*, *adhar card*, *KYC* or *आधार* raise the confidence score.

| Type | What is checked | Needs a context word? |
| --- | --- | --- |
| `IN_AADHAAR` | 12 digits, Verhoeff check digit | No |
| `IN_PAN` | Structure and holder-type letter | Only if written with spaces or dashes |
| `IN_UPI` | `name@handle` with no dot after the handle | Only if the handle is not a known one |
| `IN_PHONE` | 10 digits starting 6 to 9, optional +91 / 0; skipped right after "order" | Only if glued to letters |
| `IN_GSTIN` | State code, embedded PAN, check character | No |
| `IN_IFSC` | 4 letters, a zero, 6 letters or digits | Only if not all capitals |
| `IN_VOTER` | 3 letters and 7 digits | Only if not in capitals, or near a word like "order" or "ticket" |
| `IN_BANK_ACCOUNT` | 9 to 18 digits | Always (a nearby IFSC code also counts) |
| `IN_CARD` | 16 digits (15 for Amex), first digits, Luhn check digit | Only if stuck to letters |

Each finding says why it was flagged, for example `["pattern", "verhoeff", "context:aadhar"]`.

### Masking modes

| Mode    | Output example     | Reversible |
| ------- | ------------------ | ---------- |
| `token` | `<IN_AADHAAR_1>`   | Yes, with `restore()` |
| `mask`  | `XXXX XXXX XXXX`   | No |
| `last4` | `XXXX XXXX 0124`   | No |

In `last4` mode a UPI ID keeps only its handle (`XXXXX@ybl`).

## Roadmap

- [x] Detectors for 8 types of Indian IDs and card numbers, with three masking modes
- [x] Benchmark on Hinglish, Hindi and English messages, compared with Presidio
- [x] Presidio plug-in, web API, website and ChatGPT extension
- [x] First version, v0.1.0 ([changelog](CHANGELOG.md))
- [x] Debit and credit card numbers, v0.2.0
- [ ] Bank accounts written with spaces, and IDs in Devanagari digits
- [ ] Extension support for Claude and Gemini
- [ ] Test messages written by other people
- [ ] Later, for teams: names in Hinglish text, as an option

## Limitations

- Prototype: it misses some IDs and flags some harmless numbers (see [Results](#results)).
- Not detected: names, addresses, emails, card expiry dates and CVVs, bank accounts written with spaces, and IDs typed in Devanagari digits.
- IDs typed with nothing between them, or stuck to a word (`pan noABCPE1234F`), are often missed.
- A UPI ID with no space after a full stop (`name@ybl.kal`) looks like an email and is missed.
- Tested on synthetic text only.
- No images or scanned KYC documents.

## License

MIT
