"""The examples in the website's developer guide must match what the code really does."""

import json
from pathlib import Path

import pytest

from dpdp_shield import redact

GUIDE = json.loads((Path(__file__).parents[1] / "web/src/examples.json").read_text(encoding="utf-8"))


def test_api_examples():
    pytest.importorskip("fastapi")
    from fastapi.testclient import TestClient

    from dpdp_shield.api import app

    client = TestClient(app)
    answer = client.post("/v1/redact", json=GUIDE["redact"]["request"]).json()
    session_id = answer.pop("session_id")
    expected = {k: v for k, v in GUIDE["redact"]["response"].items() if k != "session_id"}
    assert answer == expected

    body = GUIDE["restore"]["request"]
    expired = client.post("/v1/restore", json=body)
    assert (expired.status_code, expired.json()) == (GUIDE["expired"]["status"], GUIDE["expired"]["response"])
    assert client.post("/v1/restore", json={**body, "session_id": session_id}).json() == GUIDE["restore"]["response"]


def test_masking_modes():
    for example in GUIDE["modes"]:
        assert redact(GUIDE["modesInput"], example["mode"]).text == example["text"]


def test_library_example_runs():
    names = {"ask_ai": lambda prompt: f"Got {prompt}"}
    exec(GUIDE["library"], names)
    assert names["answer"] == "Got mera pan ABCPE1234F hai"
