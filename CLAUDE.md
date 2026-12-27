# CLAUDE.md

Read `PROJECT_CONTEXT.md` first. It holds the goal, every decision so far with its reason, a map of the files, how to run tests, what is done and the plan for each remaining week.

Rules for working in this repo:

- Use only synthetic (made-up) ID numbers in code, tests and docs. Generate them with `dpdp_shield.synthetic`. Never use a real person's Aadhaar, PAN, phone or UPI ID.
- Run `python -m pytest` before every commit; keep it green.
- After any decision or finished step, update `PROJECT_CONTEXT.md` (Decision log and Progress sections) in the same commit.
- Keep `dependencies = []` in the core package unless a decision in PROJECT_CONTEXT.md says otherwise; heavy libraries (Presidio, FastAPI, ML) go in optional extras.
- Never claim the tool makes anyone "DPDP compliant".
- Commits carry no `Co-Authored-By: Claude` (or any Claude) trailer, and author and committer are always `Atharv <97298176+atharv506@users.noreply.github.com>`. The owner wants only themselves listed as a contributor.
