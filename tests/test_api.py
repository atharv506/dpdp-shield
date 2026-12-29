"""The web API. Every value is synthetic."""

import pytest

pytest.importorskip("fastapi")
pytest.importorskip("httpx")

from fastapi.testclient import TestClient  # noqa: E402

from dpdp_shield.api import ENTITY_NAMES, MAX_BODY, MAX_TEXT, app  # noqa: E402
from dpdp_shield.detectors import ALL_DETECTORS  # noqa: E402

client = TestClient(app)


def redact(text, **options):
    return client.post("/v1/redact", json={"text": text, **options})


def test_home_page_opens_the_docs():
    response = client.get("/", follow_redirects=False)
    assert response.headers["location"] == "/docs"


def test_entities_lists_every_type():
    listed = client.get("/v1/entities").json()["entities"]
    assert len(listed) == len(ENTITY_NAMES) == len(ALL_DETECTORS)


def test_redact_hides_the_value_everywhere_in_the_answer():
    response = redact("mera pan ABCPE1234F hai")
    assert response.status_code == 200
    assert response.json()["text"] == "mera pan <IN_PAN_1> hai"
    assert "ABCPE1234F" not in response.text
    [entity] = response.json()["entities"]
    assert (entity["type"], entity["start"], entity["end"]) == ("IN_PAN", 9, 19)


def test_redact_then_restore():
    session_id = redact("mera pan ABCPE1234F hai").json()["session_id"]
    response = client.post("/v1/restore", json={"text": "Got <IN_PAN_1>", "session_id": session_id})
    assert response.json() == {"text": "Got ABCPE1234F"}


def test_mask_mode():
    assert redact("pan ABCPE1234F", mode="mask").json()["text"] == "pan XXXXXXXXXX"


def test_unknown_session():
    response = client.post("/v1/restore", json={"text": "hi", "session_id": "nope"})
    assert response.status_code == 404


def test_bad_requests():
    assert redact("hi", mode="wrong").status_code == 422
    assert redact("a" * (MAX_TEXT + 1)).status_code == 422


@pytest.mark.parametrize(
    "body",
    [{"txt": "pan ABCPE1234F"}, {"text": "pan ABCPE1234F", "mode": "ABCPE1234F"}, {"text": "ABCPE1234F" * MAX_TEXT}],
)
def test_errors_do_not_repeat_the_message(body):
    response = client.post("/v1/redact", json=body)
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"][0] == "body"
    assert "ABCPE1234F" not in response.text


def test_longest_allowed_text_fits():
    assert redact("\U0001f600" * MAX_TEXT).status_code == 200


def test_huge_request_is_refused():
    response = client.post("/v1/redact", content=b"x" * (MAX_BODY + 1))
    assert (response.status_code, response.json()) == (413, {"detail": "Request is too large"})
