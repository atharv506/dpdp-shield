import pytest

from dpdp_shield import Entity, find_entities, redact, restore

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


def test_same_phone_and_pan_written_differently_share_a_token():
    result = redact("call 98765 43210 or +919876543210, pan ABCPE1234F / abcpe1234f")
    assert result.text == "call <IN_PHONE_1> or <IN_PHONE_1>, pan <IN_PAN_1> / <IN_PAN_1>"


def test_upi_ids_differing_only_by_a_dot_stay_separate():
    result = redact("a.b@ybl aur ab@ybl")
    assert result.text == "<IN_UPI_1> aur <IN_UPI_2>"
    assert restore(result.text, result.mapping) == "a.b@ybl aur ab@ybl"


def test_last4_never_shows_a_upi_username():
    assert redact("a@ybl, rahul.k@okaxis", mode="last4").text == "X@ybl, XXXXX.X@okaxis"


def test_overlaps_keep_higher_score_then_longer_span():
    def detector(*spans):
        return lambda text: [Entity("T", s, e, text[s:e], score) for s, e, score in spans]

    text = "x" * 20
    found = find_entities(
        text, [detector((0, 5, 0.6), (4, 8, 0.9), (8, 10, 0.6)), detector((12, 15, 0.8), (11, 16, 0.8))]
    )
    assert [(e.start, e.end) for e in found] == [(4, 8), (8, 10), (11, 16)]


def test_printing_a_result_does_not_show_real_values():
    from dpdp_shield import redact

    result = redact("pan ABCPE1234F")
    assert "ABCPE1234F" not in f"{result} {result!r} {result.entities}"
    assert result.mapping == {"<IN_PAN_1>": "ABCPE1234F"}  # still there for restore()


def test_a_token_typed_in_the_message_is_not_reused():
    result = redact("old <IN_PAN_1>, pan ABCPE1234F")
    assert result.text == "old <IN_PAN_1>, pan <IN_PAN_2>"
    assert restore(result.text, result.mapping) == "old <IN_PAN_1>, pan ABCPE1234F"
