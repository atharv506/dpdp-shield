"""Web API. Run it with: python -m uvicorn dpdp_shield.api:app --reload
Then open http://127.0.0.1:8000/docs to try it in the browser.

Needs: pip install "dpdp-shield[api]"
"""

from __future__ import annotations

from typing import Literal

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, RedirectResponse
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
    "IN_CARD": "Debit or credit card number",
}
MAX_TEXT = 20_000  # characters in one request
MAX_BODY = 300_000  # bytes in one request; JSON can use 12 bytes for one character


class LimitBody:
    """Refuse a huge request while it is arriving, before it fills the memory."""

    def __init__(self, app) -> None:
        self.app = app

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        body = bytearray()
        more = True
        while more:
            message = await receive()
            if message["type"] == "http.disconnect":
                return
            body += message.get("body", b"")
            if len(body) > MAX_BODY:
                response = JSONResponse({"detail": "Request is too large"}, 413, {"Connection": "close"})
                return await response(scope, receive, send)
            more = message.get("more_body", False)

        replayed = False

        async def replay():
            nonlocal replayed
            if replayed:
                return await receive()
            replayed = True
            return {"type": "http.request", "body": bytes(body), "more_body": False}

        await self.app(scope, replay, send)


app = FastAPI(
    title="DPDP Shield",
    version=__version__,
    description=(
        "Masks Indian personal data in a message before you send it to an AI, and puts it back in the reply.\n\n"
        "1. Send the message to `/v1/redact` and pass only the returned `text` to your AI.\n"
        "2. Send the AI's reply and the `session_id` to `/v1/restore` within 10 minutes.\n\n"
        "This is a public demo: use made-up numbers only."
    ),
)
app.add_middleware(LimitBody)
sessions = SessionStore()


@app.exception_handler(RequestValidationError)
def bad_request(_request: Request, error: RequestValidationError) -> JSONResponse:
    """Say what is wrong without repeating the text, which may hold real values."""
    detail = [{key: e[key] for key in ("type", "loc", "msg")} for e in error.errors()]
    return JSONResponse({"detail": detail}, 422)


class RedactRequest(BaseModel):
    text: str = Field(
        max_length=MAX_TEXT, description="The message to mask.", examples=["mera pan ABCPE1234F hai, call 9876543210"]
    )
    mode: Literal["token", "mask", "last4"] = Field(
        "token", description="`token` can be restored later; `mask` and `last4` cannot."
    )


class RestoreRequest(BaseModel):
    text: str = Field(max_length=MAX_TEXT, description="The AI's reply, with tokens in it.", examples=["Got <IN_PAN_1>"])
    session_id: str = Field(description="The `session_id` that `/v1/redact` returned. Works for 10 minutes.")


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
