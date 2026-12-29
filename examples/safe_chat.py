"""Chat with an AI without showing it real IDs: python examples/safe_chat.py

The AI here is a pretend one, so no API key is needed and nothing leaves the computer.
"""

from __future__ import annotations

from typing import Callable

from dpdp_shield import redact, restore


def safe_chat(message: str, ask_ai: Callable[[str], str]) -> str:
    """Mask the message, ask the AI, and put the real values back in its reply."""
    result = redact(message)
    reply = ask_ai(result.text)  # only the masked text, never result itself
    return restore(reply, result.mapping)


def pretend_ai(prompt: str) -> str:
    print("The AI sees:  ", prompt)
    return f"Sure! I will use these details: {prompt}"


if __name__ == "__main__":
    message = "paise rahul.test@okaxis pe bhej do, call karo 98765 43210"
    print("You typed:    ", message)
    print("You get back: ", safe_chat(message, pretend_ai))
