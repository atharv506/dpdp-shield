"""Web API. Run it with: python -m uvicorn dpdp_shield.api:app --reload
Then open http://127.0.0.1:8000/docs to try it in the browser.

Needs: pip install "dpdp-shield[api]"
"""

from __future__ import annotations

from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field

from dpdp_shield import __version__, redact, restore
from dpdp_shield.sessions import SessionStore

ENTITY_NAMES = {
    "IN_AADHAAR": "Aadhaar number",
    "IN_PAN": "PAN",
    "IN_UPI": "UPI ID",
    "IN_PHONE": "Mobile number",
    "IN_GSTIN": "GSTIN",
    "IN_IFSC": "IFSC code",
    "IN_VOTER": "Voter ID",
    "IN_BANK_ACCOUNT": "Bank account number",
}
MAX_TEXT = 20_000  # characters in one request

app = FastAPI(title="DPDP Shield", version=__version__)
sessions = SessionStore()


class RedactRequest(BaseModel):
    text: str = Field(max_length=MAX_TEXT)
    mode: Literal["token", "mask", "last4"] = "token"


class RestoreRequest(BaseModel):
    text: str = Field(max_length=MAX_TEXT)
    session_id: str


@app.get("/", include_in_schema=False)
def home() -> RedirectResponse:
    return RedirectResponse("/docs")


@app.get("/v1/entities")
def list_entities() -> dict:
    """The types of personal data this API can find."""
    return {"entities": [{"type": t, "name": name} for t, name in ENTITY_NAMES.items()]}


@app.post("/v1/redact")
def redact_text(request: RedactRequest) -> dict:
    """Mask the personal data in a message."""
    result = redact(request.text, request.mode)
    session_id = sessions.save(result.mapping)
    return {
        "text": result.text,
        "entities": [e.as_dict() for e in result.entities],
        "session_id": session_id,
    }


@app.post("/v1/restore")
def restore_text(request: RestoreRequest) -> dict:
    """Put the real values back in the AI's reply."""
    mapping = sessions.get(request.session_id)
    if mapping is None:
        raise HTTPException(status_code=404, detail="Unknown or expired session_id")
    return {"text": restore(request.text, mapping)}
