# DPDP Shield: project context

This file is the single source of truth for the project. A fresh Claude Code session (or any developer) should be able to continue the work from this file alone. **Update it in the same commit as any decision or finished step.**

Last updated: 2026-12-29 (week 6)

---

## 1. Goal

DPDP Shield is an open-source Python library, API and web demo that finds Indian personal data (Aadhaar, PAN, UPI IDs, phone numbers and more) in English and Hinglish text and masks it before the text reaches an AI model (ChatGPT, Claude, Gemini and so on). After the AI answers, masked values can be put back (`restore`).

- **Owner:** **Atharv** (GitHub account `atharv506`), ECE undergraduate. This project sits in the web and AI side of the portfolio.
- **What it is:** a portfolio prototype, not a product. Presidio and paid tools (Protecto, Microsoft Purview) already catch Aadhaar and PAN. The edge is three things: **UPI IDs, Hinglish context words, and published accuracy numbers on Hinglish text.**
- **Time and money budget:** 8 weeks, about 8 to 10 hours a week, ₹0.
- **Why now:** India's DPDP Act 2023 Rules were notified in November 2025. The main company duties (security safeguards, penalties up to ₹250 crore) start on 13 May 2027. Masking data before it goes to an AI vendor is one practical safeguard.
- **Honesty rule for all docs:** DPDP Shield helps with one safeguard. Never say it makes anyone "DPDP compliant". Not legal advice.

Full build plan (Claude Doc, made 2026-12-26): "DPDP Shield: build plan". The key parts are copied into this file so you don't need it.

## 2. Stack and why

| Layer | Choice | Why |
| --- | --- | --- |
| Language | Python 3.11+ | Presidio, FastAPI and ML libraries are all Python |
| Packaging | `pyproject.toml`, setuptools, `src/` layout | Standard, pip-installable, `src/` stops tests from importing the wrong copy |
| Tests | pytest (+ pytest-cov) | Simple, standard; CI badge for the README |
| CI | GitHub Actions, Python 3.11 / 3.12 / 3.13 | Free for public repos |
| Checksum | Own Verhoeff code, cross-checked with `python-stdnum` | Write it to learn it; stdnum proves it is right |
| Engine (week 4) | Microsoft Presidio Analyzer + Anonymizer | Add Indian recognizers instead of rebuilding an engine |
| ML layer (week 7) | spaCy first, then HingBERT or MuRIL (Hugging Face) | Names in Hinglish; HingBERT scored 79.7 F1 vs 62.2 for Gemini zero-shot on Hinglish NER (arXiv 2509.02514) |
| API (week 5) | FastAPI + Uvicorn in Docker | Free docs page, easy deploy |
| Hosting | Render free web service | Free 750 h/month; sleeps after 15 min idle, about 1 min to wake. New Hugging Face Gradio/Docker Spaces need a paid PRO plan, so not used |
| Demo (week 6) | React or Next.js + Tailwind, static (GitHub Pages or Vercel) | Fits the web side of the portfolio |

## 3. Decision log

Newest first. Add a row for every decision, with the date and the reason.

| Date | Decision | Reason |
| --- | --- | --- |
| 2026-12-31 | Name detection moves to "later, for teams", as an option; card numbers come first | Atharv: ChatGPT already knows the user's own name and email. Names of other people matter mostly for teams |
| 2026-12-31 | `IN_CARD`: 16 digits (Amex 15), known first digits, Luhn check. No clue word needed; written in groups scores 0.95 | A missed card is a leak, and only about 1 in 10 random numbers pass Luhn. The high score lets the whole card win over its first 12 digits, which can look like an Aadhaar |
| 2026-12-31 | Card messages are scored separately in `benchmark/card.txt`; the published 730-message numbers stay for the first 8 types | Adding easy card messages would raise the total without the detectors getting better |
| 2026-12-29 | `extension/src/page.ts` also wraps `stopPropagation`, `stopImmediatePropagation` and `DataTransfer.setData`, only to signal `replies.ts` during a copy | A page can stop the copy event before we see it, and then tokens were copied with no warning |
| 2026-12-29 | Version 0.1.0 comes before name detection, which moves to the next version | The product works and is live; names are a separate, larger piece of work |
| 2026-12-29 | API errors never repeat the request text, and a request over 300,000 bytes is refused (413) while it arrives | Error text can end up in a caller's logs; a 30 MB request was read in full before |
| 2026-12-29 | `redact` skips a token number already written in the message (Python and website) | `restore` put the real PAN in place of a typed `<IN_PAN_1>` |
| 2026-12-29 | README order: why, extension, results, then setup | Visitors should see what it does before how to install it |
| 2026-12-29 | The website has a separate developer guide at `/developers/`. Its request, response and library examples live in `web/src/examples.json`, and `tests/test_guide_examples.py` runs them against the real code | Developers need more than one code box; tested examples cannot go out of date unnoticed |
| 2026-12-29 | Voter ID no longer always needs a clue word: capitals score 0.6 unless an "other code" word (order, ticket, bill...) is near. Replaces the voter part of the 2026-12-27 rule | A missed ID is a leak; a false alarm only masks an order number, and it is put back in the reply |
| 2026-12-29 | Voter ID clue words include chunav card, election id, voting card, पहचान पत्र and similar, but not "election" or "चुनाव" alone | Those were most of the misses; "election duty bill BIL2045517" must not be flagged |
| 2026-12-29 | Website design: a chat window beside what the AI receives; orange always means private, teal means masked; one light theme; Anek font (Latin and Devanagari). Page text and numbers are in `web/src/content.ts` | Atharv rejected the earlier yellow design; the working demo is the most convincing thing to show first |
| 2026-12-29 | Website: React with Vite, detectors translated to TypeScript and run in the browser. Python generates the word lists and expected answers (`python -m web.export_rules`); tests on both sides fail if the two versions differ | Private and instant, no waiting for the sleeping API; the extension can reuse the code |
| 2026-12-29 | Atharv writes Python parts only; Claude writes the frontend | Their choice |
| 2026-12-29 | Stay on Render's free plan instead of AWS's | The AWS Free plan for new accounts ends after 6 months or when its credits run out, and the app then goes offline |
| 2026-12-29 | No Chrome Web Store (Atharv does not want to pay the fee). People download a zip from the website and use Load unpacked. The zip is committed in `web/public/`, and `tests/test_extension_zip.py` fails if it is older than the code | Works while the repo is private, needs no coding; the cost is no automatic updates |
| 2026-12-29 | In editable boxes (ChatGPT's email box) real values are drawn on top of the tokens (`src/covers.ts`) and never written into the text; pasting an ID there is refused | ChatGPT may save what is in the box, so a real value written there could be sent to it |
| 2026-12-29 | ChatGPT's copy buttons copy real values (`src/page.ts` catches the copy, `src/replies.ts` writes it); a pasted token with no saved value shows a warning | Atharv copied an old message and got tokens, so there was nothing to mask or restore |
| 2026-12-29 | Extension tokens are `[IN_PAN_1]`, not `<IN_PAN_1>` (library, API and website keep `<...>`) | On the real site ChatGPT put `<escape>` tags around `<IN_PAN_1>` in an email |
| 2026-12-29 | Extension has a button that switches the chat between real values and what ChatGPT got | The real PAN stays on screen, so it looked as if nothing was masked; a product must show the proof |
| 2026-12-29 | The ChatGPT extension is built before launch and masks when the user presses Enter or Send (changes the "after launch, with a Mask button" part of the row below) | Atharv wants to type in ChatGPT and have it masked by itself; it is the strongest showcase |
| 2026-12-29 | Extension: uses `web/src/shield.ts`, no server. If the text is not exactly as expected after masking, the message is blocked. Real values live in `chrome.storage.session` (memory only); only the token counters are saved, so an old token never gets a new value | A silent leak is worse than a blocked message |
| 2026-12-29 | The project is presented as a website, with the API, library and benchmark behind it. A browser extension (ChatGPT only, with a Mask button) comes after launch as version 2 | People can try a link at once; an extension must be installed and can break when the chat page changes. Detectors that run in the browser can be reused in the extension |
| 2026-12-29 | API: token maps stay in memory for 10 minutes, at most 1,000, under a random ID; responses never contain real values except `/v1/restore`; 20,000 characters per request; one worker | Nothing personal is stored on disk or logged. Several workers would not share the maps |
| 2026-12-29 | `Entity.value` and `RedactResult.mapping` are left out of printed output (`repr=False`) | While writing the example, the whole result was passed to the AI, which showed it the real values |
| 2026-12-29 | Our own masking and `restore` are kept instead of Presidio's anonymizer | They already do the reversible round trip with no dependency |
| 2026-12-29 | One Presidio recognizer runs all 8 detectors, in the optional extra `presidio`; types keep our names (`IN_PHONE`, not `PHONE_NUMBER`) | `find_entities` settles overlaps between our detectors before Presidio sees them; the core stays free of dependencies |
| 2026-12-29 | Test split was run once; failing test messages are not inspected or tuned on. The next measured version needs new test messages | Keeps the published score fair |
| 2026-12-29 | Presidio is compared with its Indian recognizers switched on (off by default) and a minimum score of 0.3, its best on the dev split | A fair comparison; at its default of 0 it flags most 10-character words with 4 digits as a PAN |
| 2026-12-29 | Bank account: the word "bank" or a nearby IFSC code is enough evidence | Both were behind misses in the dev messages; people usually send the IFSC with the account number |
| 2026-12-29 | Known limit: two IDs typed with nothing between them (`{IFSC}{ACCOUNT}`) are missed | No reliable way to see where one ends |
| 2026-12-28 | Phone: a number right after "order", "order id", "order#" or "ऑर्डर" is skipped, unless a phone word is nearby or it has +91; "संपर्क" (contact) added as a phone word | Every phone false alarm in the messy dev messages was an order ID; real phones must not be lost |
| 2026-12-28 | Tidy (`templates.txt`) and messy (`messy.txt`) messages are scored in separate tables | Easy messages would hide the misses in the hard ones |
| 2026-12-28 | Test split: about 20% of templates, chosen by a SHA-256 hash of the template text; never tune on it | Fixed before any score was seen; adding templates later never moves an old one between splits |
| 2026-12-27 | Atharv writes some of each step themselves (stub + tests + hint from Claude) | They asked to be involved in the coding |
| 2026-12-27 | Benchmark code lives in `benchmark/`, outside the installed package; a hit needs the same type, start and end | It is a tool for measuring the library, not part of it |
| 2026-12-27 | Week-2 types: `IN_PAN`, `IN_UPI`, `IN_PHONE`, `IN_GSTIN`, `IN_IFSC`, `IN_VOTER`, `IN_BANK_ACCOUNT` | From the plan |
| 2026-12-27 | Shared scores in `detectors/_common.py`: 0.6 shape only, 0.8 strong evidence (+91, GSTIN check character, unknown UPI handle + context), 0.95 context word or unmistakable value | Scores must be comparable, because overlaps are settled by score |
| 2026-12-27 | Context words are searched within 40 characters on both sides, never inside the value itself | `pan@ybl` must not be its own context |
| 2026-12-27 | UPI: a known handle always scores 0.95; an unknown handle is reported only near a context word; a dot after the handle means email | New handles keep appearing, but `root@server` is not a UPI ID. 0.95 makes `9876543210@ybl` win over the phone number inside it |
| 2026-12-27 | Phone: amounts (₹, Rs, rupees, decimals) are skipped; digits glued to letters need a context word; a phone inside an email is still masked | `TXN9876543210` is usually a transaction ID, `mob9876543210` is a phone |
| 2026-12-27 | Aadhaar no longer matches right after `+` | About 1 in 10 `+919876543210` numbers would pass Verhoeff by chance |
| 2026-12-27 | PAN: any letter case; spaced or dashed forms need a context word; number part 0000 rejected | People type PAN in lowercase; `ABCPE 1234 F` alone is weak evidence |
| 2026-12-27 | GSTIN: own mod-36 check character, state codes 01-38, 97 and 99 | Cross-checked with `python-stdnum`, whose list is missing 38 (Ladakh) |
| 2026-12-27 | IFSC without a context word must be all capitals; voter ID and bank account always need a context word and score 0.8 | Weak shapes; a phone or Aadhaar with its own context wins the overlap |
| 2026-12-27 | Bank accounts are matched only as unbroken digits | Spaced groups look like too many other numbers; revisit after the benchmark |
| 2026-12-27 | Same-value rule per type: UPI compares the full ID (case ignored), phone compares the last 10 digits, others ignore case, spaces and dashes | `a.b@ybl` and `ab@ybl` are different people; `+91 98765 43210` and `9876543210` are the same |
| 2026-12-27 | `last4` mode on a UPI ID hides the whole username and keeps the handle | The last 4 characters of `a@ybl` would show nearly all of it |
| 2026-12-27 | Overlap check uses a sorted lookup (`bisect`) instead of comparing all pairs | 20,000 numbers in one text took 34 s; would let one request stall the API |
| 2026-12-27 | CLI `dpdp-shield redact` uses argparse; `--json` never prints real values or the token map; input and output are always UTF-8 | No new dependency; safe to log; Windows pipes break Hindi otherwise |
| 2026-12-27 | Commits carry no Claude co-author trailer; author and committer are `Atharv <97298176+atharv506@users.noreply.github.com>`. The first two commits were rewritten and force-pushed to remove the trailer | Atharv wants only their own account shown as a contributor |
| 2026-12-27 | GitHub repo (`atharv506/dpdp-shield`) starts **private**; made public only when Atharv says so | Making a repo public is a public post |
| 2026-12-27 | Core package has **zero runtime dependencies** (`dependencies = []`); Presidio, FastAPI, ML go in optional extras later | Fast install, easy to test, library stays usable on its own |
| 2026-12-27 | `python-stdnum` is a dev-only dependency; its cross-check test skips when it isn't installed | Proves our Verhoeff matches a tested library without forcing a dependency |
| 2026-12-27 | Every detector returns the shared `Entity` dataclass with `type, start, end, value, score, reasons` | One format for masking, API and demo; `reasons` feeds the demo's "why" column |
| 2026-12-27 | Entity type names follow Presidio style: `IN_AADHAAR` (later `IN_PAN`, `IN_UPI`, `IN_PHONE`, ...) | Makes week-4 Presidio wrapping painless |
| 2026-12-27 | Aadhaar scoring: pattern + Verhoeff = 0.6; plus a context word within 40 characters = 0.95. Checksum failures are never reported | Checksum removes about 9 in 10 random 12-digit numbers; context separates real Aadhaar from order IDs |
| 2026-12-27 | Aadhaar pattern accepts `234567890124`, `2345 6789 0124`, `2345-6789-0124`; the two separators must match; no digits allowed right before or after | Matches how people type it, avoids catching 12 digits inside longer numbers |
| 2026-12-27 | Aadhaar rules: first digit 2 to 9, 12 digits, Verhoeff check digit, not a palindrome | UIDAI's public format |
| 2026-12-27 | Context words for Aadhaar include spelling variants (`aadhaar, aadhar, adhar, adhaar`), `uid, uidai, kyc, e-kyc, ekyc` and Devanagari `आधार`. Words of 3 letters or fewer need a word boundary on both sides | People misspell Aadhaar; "fluid" must not count as "uid" |
| 2026-12-27 | Three masking modes: `token` (reversible, `<IN_AADHAAR_1>`), `mask` (`XXXX XXXX XXXX`), `last4` (`XXXX XXXX 0124`) | From the plan; `last4` matches how masked Aadhaar copies look |
| 2026-12-27 | In `token` mode the same number (ignoring spaces/dashes) gets the same token | The AI can still tell two mentions are the same person |
| 2026-12-27 | Overlapping findings: keep the higher score, then the longer span | Needed once PAN/phone/UPI detectors can overlap |
| 2026-12-27 | `restore` replaces longest tokens first | So `<IN_AADHAAR_10>` is not broken by `<IN_AADHAAR_1>` |
| 2026-12-27 | Only synthetic ID numbers anywhere in the repo, generated by `dpdp_shield.synthetic` | Privacy; never commit a real person's ID |
| 2026-12-27 | License: MIT | Simple and common for portfolio open source; change before going public if wanted |
| 2026-12-26 | Build on Presidio rather than compete with it | Presidio already has Aadhaar and PAN recognizers; our value is UPI, Hinglish, benchmark |
| 2026-12-26 | Rules and checksums first, ML only for names and addresses (week 7) | Rules are fast, explainable, easy to test |
| 2026-12-26 | API on Render free tier, not Hugging Face Spaces | New Gradio/Docker Spaces need paid PRO |
| 2026-12-26 | PAN is checked by structure only (4th letter in A B C F G H J L P T) | The PAN check-letter formula is not public |

## 4. Map of the main files

```
dpdp-shield/
├── PROJECT_CONTEXT.md        this file: goal, decisions, progress, plan
├── CLAUDE.md                 short rules for Claude Code; points here
├── README.md                 public-facing intro, quick start, roadmap, limitations
├── pyproject.toml            package metadata; zero runtime deps; `dpdp-shield` command; dev extra = pytest, pytest-cov, python-stdnum; pytest config
├── LICENSE                   MIT
├── CHANGELOG.md              what is new in each version
├── docs/demo.gif             the demo at the top of the README
├── .gitignore
├── .github/workflows/tests.yml   CI: installs -e ".[dev]" and runs pytest with coverage on Python 3.11-3.13
├── benchmark/                templates.txt + messy.txt + voter.txt + card.txt (messages with slots), fill.py (fake values + answer key), score.py (hits, precision, recall, F1), run.py (main program), speed.py (time per message), presidio_tool.py (plain Presidio)
├── examples/safe_chat.py     mask a message, ask a pretend AI, restore the reply
├── src/dpdp_shield/
│   ├── __init__.py           public API: redact, restore, find_entities, Entity, MODES, RedactResult, __version__
│   ├── entities.py           Entity dataclass (type, start, end, value, score, reasons) + as_dict()
│   ├── verhoeff.py           Verhoeff tables, verhoeff_ok(number), verhoeff_check_digit(number)
│   ├── synthetic.py          fake_<type>() makers for every type; broken_aadhaar/pan/gstin() make hard negatives
│   ├── cli.py                `dpdp-shield redact` (argument or stdin, --mode, --json); __main__.py allows python -m dpdp_shield
│   ├── masking.py            find_entities() runs detectors and drops overlaps; redact(text, mode); restore(text, mapping)
│   ├── presidio.py           ShieldRecognizer: use our detectors inside Microsoft Presidio (extra `presidio`)
│   ├── api.py                FastAPI app (extra `api`); run with `python -m uvicorn dpdp_shield.api:app --reload`
│   ├── sessions.py           SessionStore: token maps in memory with a time limit
│   └── detectors/
│       ├── __init__.py       ALL_DETECTORS tuple; add each new detector here
│       ├── _common.py        shared scores, context-word search, amount check, Entity builder
│       ├── aadhaar.py        detect_aadhaar(text, min_score); is_valid_aadhaar(digits); CONTEXT_WORDS
│       └── pan.py, upi.py, phone.py, gstin.py, ifsc.py, voter.py, bank_account.py, card.py   same pattern
├── web/                      website: src/shield.ts (detectors in TypeScript), src/App.tsx (home page), src/content.ts (its text, samples and results), developers/ and src/Developers.tsx (developer guide), src/examples.json (the guide's examples), src/ui.tsx (shared header, footer, screenshots and code box), extension/ and src/Extension.tsx (install page), privacy/ and src/Privacy.tsx, public/ (extension zip and screenshots), export_rules.py (writes rules.json and parity.json from the Python code)
├── extension/                Chrome extension for chatgpt.com: src/content.ts (catches send, restores replies), src/editor.ts (reads and changes the text box), src/background.ts + src/vault.ts (tokens and values), src/replies.ts (real values in the chat, and the switch), src/covers.ts (real values drawn over editable boxes), src/page.ts (catches copy buttons), src/notice.ts, src/popup.ts, public/ (manifest, popup, icons), test/ (fake ChatGPT page driven in real Chrome); `dist/` is what Chrome loads
└── tests/
    ├── test_verhoeff.py      textbook example (236 -> 3), every typo and neighbour swap caught, stdnum cross-check
    ├── test_aadhaar.py       structure rules, spellings, longer numbers, Hinglish context, min_score, fakes and hard negatives
    ├── test_detectors.py     week-2 detectors on whole messages (with overlaps), fakes, hard negatives, scores, stdnum GSTIN check
    ├── test_phone_order.py   order IDs are skipped, real phones near "order" are kept
    ├── test_score.py, test_fill.py, test_run.py, test_speed.py, test_presidio_tool.py   benchmark code (no Presidio install needed)
    ├── test_presidio.py      our detectors inside Presidio's engine; skipped if Presidio is not installed (so also in CI)
    ├── test_api.py, test_sessions.py   web API and its token-map store
    ├── test_extension_zip.py   the extension download matches the code; after changing the extension run `npm run zip`
    ├── test_guide_examples.py  developer guide examples match the real API and library
    ├── test_web_rules.py     website word lists and expected answers match the Python code
    ├── test_cli.py           arguments, stdin, --mode, --json, Hindi through a pipe
    └── test_masking.py       token/mask/last4, round trip with restore, repeated values, overlaps, entity dict
```

**How to add a new detector:** create `src/dpdp_shield/detectors/<name>.py` with `detect_<name>(text, min_score=...) -> list[Entity]` using the helpers in `_common.py`, add it to `ALL_DETECTORS` in `detectors/__init__.py`, add fake/broken generators to `synthetic.py`, add cases to `tests/test_detectors.py`, and log the rules in the Decision log.

## 5. How to run

Repo: https://github.com/atharv506/dpdp-shield (public). Work on `main` for now; use branches and pull requests once others contribute.

```bash
git clone https://github.com/atharv506/dpdp-shield
cd dpdp-shield
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
python -m pip install -e ".[dev]"
python -m pytest                                      # all tests
python -m pytest --cov=dpdp_shield --cov-report=term-missing
```

Benchmark: `python -m benchmark.run` (dev split); add `--tool presidio` to compare, `--copies 3` to go faster. `--split test` is for final numbers only.

Extension: `cd extension`, `npm install`, `npm test` (builds it, then opens real Chrome with a fake ChatGPT page; set `CHROME_PATH` if Chrome is somewhere else). CI runs only the build and `vault.test.ts`.

Website: `cd web`, `npm install`, `npm run dev`; tests with `npm test`. After changing a detector, run `python -m web.export_rules` and update `web/src/shield.ts` to match.

Command line: `dpdp-shield redact "mera pan ABCPE1234F hai"` (or pipe text in; `--mode mask|last4`, `--json`).

Quick try:

```python
from dpdp_shield import redact, restore
r = redact("bhai mera aadhar 2345 6789 0124 hai", mode="token")
r.text      # 'bhai mera aadhar <IN_AADHAAR_1> hai'
restore("Done for <IN_AADHAAR_1>", r.mapping)
```

## 6. Progress

### Done (week 1, 2026-12-27)

- [x] Package layout (`src/`), `pyproject.toml`, MIT license, `.gitignore`
- [x] GitHub Actions workflow running pytest on Python 3.11, 3.12, 3.13: first run green on 2026-12-27, 48 passed, 100% coverage
- [x] Verhoeff checksum written by hand + check-digit generator
- [x] Aadhaar detector with pattern, checksum, palindrome rule, Hinglish/Devanagari context words and scores
- [x] Masking modes `token`, `mask`, `last4` and `restore`
- [x] Synthetic value generators for tests and the future benchmark
- [x] 48 tests, all passing in CI (the stdnum cross-check runs there; it skips locally if `python-stdnum` isn't installed)
- [x] Pushed to GitHub: private repo `atharv506/dpdp-shield`, branch `main` (2026-12-27)
- [x] README with quick start, how it works, roadmap, limitations

### Done (week 2, 2026-12-27)

- [x] Detectors for PAN, UPI, phone, GSTIN, IFSC, voter ID and bank account, with synthetic generators
- [x] Command-line tool `dpdp-shield redact`
- [x] 127 tests passing locally (Python 3.12, Windows)

Known gaps to measure in week 3: `name@ybl.kal` (no space after a full stop) is missed as an email; Devanagari digits, card numbers, emails and spaced bank accounts are not detected.

### Done (week 3, 2026-12-29)

- [x] Scoring functions `count_hits` and `metrics` in `benchmark/score.py`, written by Atharv, with `tests/test_score.py`
- [x] Installed locally in `.venv` for the comparison: `presidio-analyzer` (the `bench` extra) and `en_core_web_lg`; `faker` is installed but not used
- [x] UPI: added the `fam` handle and more context words (mostly Hindi), by Atharv; no test for them yet
- [x] 165 message templates in `benchmark/templates.txt` (40 have no slot, so they test false alarms)
- [x] `fill` in `benchmark/fill.py` turns a template into a message plus the exact position of each fake value, written by Atharv
- [x] `evaluate` in `benchmark/run.py`, written by Atharv; run with `python -m benchmark.run`. Look-alike slots in `fill.py`: ORDER, OTP, AMOUNT, DATE, PINCODE, EMAIL
- [x] First dev-split run on the tidy templates: every type 1.000 except bank account recall 0.909. The templates are too easy, so do not quote these numbers
- [x] An IFSC code within 40 characters counts as a clue for an account number, by Atharv: tidy dev misses 20 -> 0
- [x] 151 messy messages in `benchmark/messy.txt` (116 dev, 35 test), provided by Atharv; the test split now covers every ID type
- [x] First messy dev run, before any fix: phone precision 0.882; recall bank account 0.833, GSTIN 0.889, PAN 0.900, IFSC 0.941; everything else 1.000
- [x] Order IDs no longer flagged as phones, by Atharv: messy dev false alarms 28 -> 1, no new misses
- [x] "bank" is a clue word for account numbers ("बैंक" not added yet), by Atharv: messy dev misses 20 -> 10
- [ ] Known limit, left for later: IDs glued to a word or to each other (`pan noABCPE1234F`)
- [x] Presidio comparison: `python -m benchmark.run --tool presidio` (needs the `bench` extra and `en_core_web_lg`); `to_spans` written by Atharv
- [x] Dev result: Presidio ties on Aadhaar, GSTIN and voter ID; it has more false alarms on phone and PAN, and no recognizer for UPI, IFSC or Indian bank accounts. Dev numbers favour us, since we fixed our detectors on them
- [x] Test split run once for both tools (2026-12-29, 67 templates x 10 copies, code at commit 73a1d30); results below
- [x] Results published in the README
- [x] Voter ID fix: more clue words, 67 new messages, second test run (0/1 -> 2/3 slots)
- [x] Voter ID without a clue word, third test run (3/3 slots, precision 0.600)
- [x] Speed per message on the dev split (`python -m benchmark.speed`, `time_each` written by Atharv): shield p50 0.023 ms, p95 0.049 ms; Presidio p50 4.187 ms, p95 8.268 ms (Windows laptop). Presidio also runs a spaCy model, so it does more work

#### Third test run, voter ID without a clue word (2026-12-29, current published numbers)

Capital-letter voter IDs are now flagged without a clue word, unless a word like "order" or "ticket" is near. Words came from dev messages only. Presidio was not run again; its numbers are from the second run, on the same messages.

| | Shield recall | Shield precision |
| --- | --- | --- |
| IN_VOTER (3 slots) | 1.000 | 0.600 |
| All types (76 slots) | 0.934 | 0.959 |
| Only the 5 types Presidio supports (37 slots) | 0.946 | 0.946 |

Cost: 20 new false alarms, from 2 of the 4 look-alike test templates. Not looked at or tuned for. The test has now been run three times, so new messages from someone else are needed before trusting more gains.

#### Second test run, after adding voter ID clue words (2026-12-29)

73 templates x 10 copies. First run had one voter ID template, missed (0%). Added `benchmark/voter.txt` (67 messages: 61 dev, 6 test), then clue words chosen from dev misses only; voter dev recall there 0.294 -> 0.882. The test was run once per tool after that. Failing test messages were not looked at. Claude wrote both the messages and the clue words, so messages from someone else would be a fairer test.

| | Shield recall | Shield precision | Presidio recall | Presidio precision |
| --- | --- | --- | --- | --- |
| IN_VOTER (3 slots) | 0.667 | 1.000 | 1.000 | 0.429 |
| All types (76 slots) | 0.921 | 0.986 | 0.458 | 0.866 |
| Only the 5 types Presidio supports (37 slots) | 0.919 | 1.000 | 0.941 | 0.866 |

Other types are unchanged. Presidio's false alarms went from 14 to 54: 40 come from 4 look-alike templates in `voter.txt`.

#### First test run (2026-12-29)

Tidy and messy messages together. "Slots" is the number of different places an ID appears; each was filled 10 times.

| Type | Slots | Shield recall | Shield precision | Presidio recall | Presidio precision |
| --- | --- | --- | --- | --- | --- |
| IN_AADHAAR | 8 | 1.000 | 1.000 | 0.875 | 1.000 |
| IN_BANK_ACCOUNT | 19 | 0.895 | 0.944 | 0.000 | - |
| IN_GSTIN | 6 | 1.000 | 1.000 | 0.967 | 1.000 |
| IN_IFSC | 13 | 0.923 | 1.000 | 0.000 | - |
| IN_PAN | 10 | 0.900 | 1.000 | 0.900 | 1.000 |
| IN_PHONE | 10 | 0.900 | 1.000 | 1.000 | 0.877 |
| IN_UPI | 7 | 1.000 | 1.000 | 0.000 | - |
| IN_VOTER | 1 | 0.000 | - | 1.000 | 1.000 |
| All types | 74 | 0.919 | 0.986 | 0.443 | 0.959 |
| Only the 5 types Presidio supports | 35 | 0.914 | 1.000 | 0.937 | 0.959 |

Small sample: one missed template moves a type's recall a lot (voter ID has a single template). The failing test messages were not looked at; improve detectors with new dev messages only.

### Done (week 4, 2026-12-29)

- [x] `ShieldRecognizer` in `src/dpdp_shield/presidio.py` runs all our detectors inside Presidio; `to_results` written by Atharv
- [x] Round trip (mask, pretend AI, restore) in `examples/safe_chat.py`, tested in `tests/test_safe_chat.py`
- [x] Real values are hidden when a `RedactResult` or `Entity` is printed
- [x] README section on using it with Presidio

### Done (week 5, 2026-12-29)

- [x] API in `src/dpdp_shield/api.py`: `POST /v1/redact` (written by Atharv), `POST /v1/restore`, `GET /v1/entities`; tried live on 2026-12-29
- [x] Dockerfile built and run on 2026-12-29 (219 MB): redact and restore work, no message text in the logs
- [x] Live on Render (Atharv's account, free plan, deploys from `main`): https://dpdp-shield-i1vw.onrender.com/docs, tested on 2026-12-29

### Week 6 (in progress)

- [x] Website in `web/` (Vite, React, TypeScript), written by Claude
- [x] Website live on Render as a Static Site (Atharv's account, Root Directory `web`, deploys from `main`): https://dpdp-shield-demo.onrender.com/, both pages tested on 2026-12-29
- [x] ChatGPT extension, first version, written by Claude; 22 tests. Also tried on the real chatgpt.com, logged out, with a made-up PAN and the send request blocked on our side: the request held `<IN_PAN_1>`, not the PAN
- [x] Extension works on logged-in ChatGPT (tested by Atharv, 2026-12-29): the PAN was masked and the reply arrived. In a second test the reply contained the token: ChatGPT called it a masked placeholder, and the real value was shown to the user
- [x] Extension: "Show what ChatGPT got" button, tokens split over several page elements, privacy page (`/privacy/`), `npm run zip`
- [x] Full flow confirmed by Atharv on logged-in ChatGPT with version 0.1.1: PAN and phone masked, real values shown in ChatGPT's email, no `<escape>` tags
- [x] Extension 0.1.4: real values are drawn over tokens in ChatGPT's email box, and the switch works there. Confirmed by Atharv on logged-in ChatGPT; those two screenshots are in the README and on the website (`web/public/`)
- [x] Extension: copy buttons on the real site. Atharv got tokens from the email copy icon in Chrome with an earlier version (probably 0.1.4). 0.1.5 fixes five ways of copying that gave tokens in our tests (`extension/test/copy-ways.ts`). Confirmed by Atharv on logged-in ChatGPT in Brave (2026-12-29): the copied email had the real PAN and phone. Not yet repeated in Chrome
- [x] Extension page on the website (`/extension/`) with download, install steps and limits; section on the home page; install steps in the README
- [ ] Extension: then Claude, own text box
- [x] Developer guide page at `/developers/`, with fuller API descriptions in `/docs`
- [x] Website link added to the README
- [x] Checked before going public: all 41 commits scanned for keys, emails, paths and ID numbers (none private found); API and token fixes above; screenshots on the website can be enlarged
- [x] GitHub links on the website (menu, footer, extension page, developer guide); Atharv made the repo public on 2026-12-29, and CI is green
- [x] Demo GIF (`docs/demo.gif`, recorded on the live website), `CHANGELOG.md`, version 0.1.0
- [x] v0.1.0 release published on GitHub by Atharv (2026-12-29)

### Card numbers (2026-12-31)

- [x] `detectors/card.py` with `luhn_ok`, `fake_card` and `broken_card`, the website copy, Presidio, API and extension 0.1.6; written by Claude
- [x] 49 card templates in `benchmark/card.txt`. Dev: recall 1.000, precision 0.986. Test, run once: 1.000 and 1.000, 10 templates (only 1 is a look-alike). Claude wrote both messages and detector, so treat it as a smoke test
- [x] Dev and test results for the first 8 types are exactly the same as before
- [x] Extension 0.1.6 tried on the real, logged-in ChatGPT in Atharv's Chrome with the test card 4111 1111 1111 1111 (run by Claude, 2026-12-31, one message in a temporary chat): the notice showed, ChatGPT got `[IN_CARD_1]`, and the reply showed the real number. Chrome was still running 0.1.4 until the extension was reloaded. Copy buttons not tried with a card
- [ ] Next: spaced bank accounts, Devanagari digits, then Claude and Gemini in the extension

### Reading from week 1

- [x] Read Presidio's "getting started" and "adding recognizers" docs (Atharv's reading task)

## 7. Next steps (weeks 3 to 8)

Each week ends in something you can show. If a week slips, move the ML layer (week 7) later rather than skipping the benchmark.

### Week 2: the other detectors (done, kept for reference)

Build each like `aadhaar.py`: pattern + check + context words, with tests and synthetic generators.

| ID | Format | Check | Main false alarm |
| --- | --- | --- | --- |
| PAN (`IN_PAN`) | 10 chars: 3 letters, status letter, name letter, 4 digits (0001-9999), check letter | 4th letter in A B C F G H J L P T (P = person, C = company); structure only | Product codes |
| UPI ID (`IN_UPI`) | `username@handle`; letters, digits, some apps allow `. - _` | Handle is a bank/app code with no dot after `@` (e.g. @okaxis, @ybl, @paytm) | Email addresses |
| Phone (`IN_PHONE`) | 10 digits starting 6/7/8/9, optional +91 / 91 / 0 | Strip spaces and dashes first | Amounts, OTPs |
| GSTIN (`IN_GSTIN`) | 15 chars: 2-digit state code, PAN, entity number, usually Z, check char | Embedded PAN valid; check char via python-stdnum | Invoice numbers |
| IFSC (`IN_IFSC`) | 11 chars: 4-letter bank code, `0`, 6-char branch | 5th char is 0 | Rare |
| Voter ID (`IN_VOTER`) | 3 letters + 7 digits | No checksum; context words (voter, EPIC, chunav card, election id, पहचान पत्र) raise the score, words like "order" block it | Many codes |
| Bank account | Varies | Only near a/c, account, khata, IFSC | Any long number |

- Hinglish context words to start with: aadhar, aadhaar, adhar, aadhaar card, pan card, pan no, mera number, mobile no, call karo, upi id, gpay, phonepe, paise bhej, khata, account no, voter card.
- Milestone: a command-line tool, `dpdp-shield redact "text"`, prints masked text (add `[project.scripts]` in pyproject).

### Week 3: benchmark (the most valuable part)

- 60-100 Hinglish/English templates with slots, e.g. "bhai mera aadhar {AADHAAR} hai, kal tak KYC kar dena", "paise {UPI} pe bhej do, call karo {PHONE}".
- Fill with generated fakes (Faker `en_IN` for names and addresses).
- About 30% hard negatives: order IDs, OTPs, amounts like ₹12,34,567, dates, pincodes, 12-digit numbers failing Verhoeff, normal emails.
- About 150 hand-written messy messages (typos, mixed scripts, odd spacing), fake values only.
- Freeze a 20% test split; never tune on it.
- Metrics per type: recall (most important, a miss is a leak), precision, F1, latency p50/p95. A hit counts only when type and exact span match.
- Compare: plain Presidio vs DPDP Shield rules vs rules + ML.
- Milestone: first results table against plain Presidio.

### Week 4: Presidio integration and masking

- Wrap each detector as a Presidio custom recognizer (`presidio` goes in an optional extra).
- Masking modes already exist; connect them to Presidio's anonymizer or keep ours.
- Milestone: redact, send, restore round trip works in a test.

### Week 5: API

- FastAPI: `POST /v1/redact`, `POST /v1/restore`, `GET /v1/entities`, plus a Dockerfile. Deploy on Render free tier.
- Token map lives in memory for a few minutes, keyed by `session_id`, never written to logs.
- Milestone: live API link with auto docs.

### Week 6: web demo

- One page: "What you typed" (IDs highlighted by type) and "What the AI sees", five sample Hinglish messages to click, mode switch, table of what was found and why.
- Idea: port the rule detectors to TypeScript so the demo runs in the browser instantly and text never leaves the device.
- Use a mock AI reply; never put an API key in a public demo.
- Milestone: public demo link.

### Week 7: ML layer for names

- Try spaCy's English model first and record its score; then fine-tune HingBERT or MuRIL on Google Colab's free GPU for person and place names.
- Milestone: names F1 in the results table.

### Week 8: polish and launch

- README order: one line, demo GIF + link, results table, quick start, how it works, "Why not just Presidio?", limitations.
- CI badge, coverage above 80%, CHANGELOG, tag v0.1.0. Optional: PR to Presidio with the UPI recognizer.
- Make the repo public (Atharv's call), pin it on the profile, short LinkedIn post.

### Browser extension (moved ahead of launch)

- First version is built, see Progress. Next: logged-in ChatGPT, then Claude.

## 8. Open questions

- Keep MIT, or prefer Apache-2.0 before going public?
