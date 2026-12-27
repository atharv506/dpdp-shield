import pytest

from dpdp_shield import redact, restore

MSG = "bhai mera aadhar 2345 6789 0124 hai, KYC kar dena"


def test_token_mode_and_restore_round_trip():
    result = redact(MSG, mode="token")
    assert result.text == "bhai mera aadhar <IN_AADHAAR_1> hai, KYC kar dena"
    assert result.mapping == {"<IN_AADHAAR_1>": "2345 6789 0124"}
    ai_reply = "Done, KYC started for <IN_AADHAAR_1>."
    assert restore(ai_reply, result.mapping) == "Done, KYC started for 2345 6789 0124."


def test_same_value_gets_same_token():
    text = "aadhar 2345 6789 0124, again 234567890124, papa ka 9876 5432 1096"
    result = redact(text)
    assert result.text == "aadhar <IN_AADHAAR_1>, again <IN_AADHAAR_1>, papa ka <IN_AADHAAR_2>"


def test_mask_mode_keeps_shape():
    assert redact(MSG, mode="mask").text == "bhai mera aadhar XXXX XXXX XXXX hai, KYC kar dena"


def test_last4_mode():
    assert redact(MSG, mode="last4").text == "bhai mera aadhar XXXX XXXX 0124 hai, KYC kar dena"


def test_text_without_ids_is_unchanged():
    text = "kal milte hain, order 1234 aaya?"
    result = redact(text)
    assert result.text == text and result.entities == [] and result.mapping == {}


def test_unknown_mode_raises():
    with pytest.raises(ValueError):
        redact(MSG, mode="blur")


def test_restore_handles_token_10_before_1():
    mapping = {f"<IN_AADHAAR_{i}>": f"v{i}" for i in range(1, 11)}
    assert restore("<IN_AADHAAR_10> <IN_AADHAAR_1>", mapping) == "v10 v1"


def test_entities_report_reasons():
    e = redact(MSG).entities[0]
    assert e.as_dict() == {
        "type": "IN_AADHAAR",
        "start": 17,
        "end": 31,
        "score": 0.95,
        "reasons": ["pattern", "verhoeff", "context:aadhar"],
    }
