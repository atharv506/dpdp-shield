"""Mask, send, restore: the whole trip. Every value is synthetic."""

from examples.safe_chat import safe_chat


def test_ai_never_sees_real_values_but_the_user_gets_them_back():
    seen = []

    def ai(prompt):
        seen.append(prompt)
        return "Paying <IN_UPI_1>, then calling <IN_PHONE_1>."

    reply = safe_chat("paise rahul.test@okaxis pe bhej do, call karo 98765 43210", ai)
    assert seen == ["paise <IN_UPI_1> pe bhej do, call karo <IN_PHONE_1>"]
    assert reply == "Paying rahul.test@okaxis, then calling 98765 43210."


def test_message_without_ids_is_unchanged():
    assert safe_chat("fees kab deni hai?", lambda prompt: prompt) == "fees kab deni hai?"
