# DPDP Shield: project context

This file is the single source of truth for the project. A fresh Claude Code session (or any developer) should be able to continue the work from this file alone. **Update it in the same commit as any decision or finished step.**

Last updated: 2026-12-27 (end of week 1)

---

## 1. Goal

DPDP Shield is an open-source Python library, API and web demo that finds Indian personal data (Aadhaar, PAN, UPI IDs, phone numbers and more) in English and Hinglish text and masks it before the text reaches an AI model (ChatGPT, Claude, Gemini and so on). After the AI answers, masked values can be put back (`restore`).

- **Owner:** Atharv, ECE undergraduate. Public GitHub name: **Atharv** (account `atharv506`). This project sits in the web and AI side of the portfolio.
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
├── pyproject.toml            package metadata; zero runtime deps; dev extra = pytest, pytest-cov, python-stdnum; pytest config
├── LICENSE                   MIT
├── .gitignore
├── .github/workflows/tests.yml   CI: installs -e ".[dev]" and runs pytest with coverage on Python 3.11-3.13
├── src/dpdp_shield/
│   ├── __init__.py           public API: redact, restore, find_entities, Entity, MODES, RedactResult, __version__
│   ├── entities.py           Entity dataclass (type, start, end, value, score, reasons) + as_dict()
│   ├── verhoeff.py           Verhoeff tables, verhoeff_ok(number), verhoeff_check_digit(number)
│   ├── synthetic.py          fake_aadhaar() makes checksum-valid made-up numbers; broken_aadhaar() makes hard negatives
│   ├── masking.py            find_entities() runs detectors and drops overlaps; redact(text, mode); restore(text, mapping)
│   └── detectors/
│       ├── __init__.py       ALL_DETECTORS tuple; add each new detector here
│       └── aadhaar.py        detect_aadhaar(text, min_score); is_valid_aadhaar(digits); CONTEXT_WORDS; scores
└── tests/
    ├── test_verhoeff.py      textbook example (236 -> 3), every typo and neighbour swap caught, stdnum cross-check
    ├── test_aadhaar.py       structure rules, spellings, longer numbers, Hinglish context, min_score, fakes and hard negatives
    └── test_masking.py       token/mask/last4, round trip with restore, repeated values, entity dict
```

**How to add a new detector (pattern for week 2):** create `src/dpdp_shield/detectors/<name>.py` with `detect_<name>(text, min_score=...) -> list[Entity]`, add it to `ALL_DETECTORS` in `detectors/__init__.py`, add fake/broken generators to `synthetic.py`, add `tests/test_<name>.py`, and log the rules in the Decision log.

## 5. How to run

Repo: https://github.com/atharv506/dpdp-shield (private). Work on `main` for now; use branches and pull requests once others contribute.

```bash
git clone https://github.com/atharv506/dpdp-shield
cd dpdp-shield
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
python -m pip install -e ".[dev]"
python -m pytest                                      # all tests
python -m pytest --cov=dpdp_shield --cov-report=term-missing
```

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

### Not done yet from week 1

- [ ] Read Presidio's "getting started" and "adding recognizers" docs (Atharv's reading task)

## 7. Next steps (weeks 2 to 8)

Each week ends in something you can show. If a week slips, move the ML layer (week 7) later rather than skipping the benchmark.

### Week 2: the other detectors

Build each like `aadhaar.py`: pattern + check + context words, with tests and synthetic generators.

| ID | Format | Check | Main false alarm |
| --- | --- | --- | --- |
| PAN (`IN_PAN`) | 10 chars: 3 letters, status letter, name letter, 4 digits (0001-9999), check letter | 4th letter in A B C F G H J L P T (P = person, C = company); structure only | Product codes |
| UPI ID (`IN_UPI`) | `username@handle`; letters, digits, some apps allow `. - _` | Handle is a bank/app code with no dot after `@` (e.g. @okaxis, @ybl, @paytm) | Email addresses |
| Phone (`IN_PHONE`) | 10 digits starting 6/7/8/9, optional +91 / 91 / 0 | Strip spaces and dashes first | Amounts, OTPs |
| GSTIN (`IN_GSTIN`) | 15 chars: 2-digit state code, PAN, entity number, usually Z, check char | Embedded PAN valid; check char via python-stdnum | Invoice numbers |
| IFSC (`IN_IFSC`) | 11 chars: 4-letter bank code, `0`, 6-char branch | 5th char is 0 | Rare |
| Voter ID (`IN_VOTER`) | 3 letters + 7 digits | No checksum, so **require** a context word (voter, EPIC) | Many codes |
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

## 8. Open questions

- Keep MIT, or prefer Apache-2.0 before going public?
- Demo framework: React (Vite) or Next.js?
