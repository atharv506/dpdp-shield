import random

from benchmark.fill import fill


def test_no_slot():
    assert fill("fees kal dena", random.Random(1)) == ("fees kal dena", [])


def test_one_slot():
    text, spans = fill("pan {PAN} hai", random.Random(1))
    assert spans == [("IN_PAN", 4, 14)]
    assert text == "pan " + text[4:14] + " hai"


def test_later_spans_use_positions_in_the_new_text():
    text, spans = fill("{PHONE} aur {IFSC}.", random.Random(1))
    assert spans == [("IN_PHONE", 0, 10), ("IN_IFSC", 15, 26)]
    assert text[10:15] == " aur " and text.endswith(".")


def test_same_seed_same_message():
    assert fill("upi {UPI}", random.Random(5)) == fill("upi {UPI}", random.Random(5))


def test_look_alike_is_not_in_the_answer_key():
    text, spans = fill("order {ORDER} pan {PAN}", random.Random(1))
    assert [s[0] for s in spans] == ["IN_PAN"]
    assert "{" not in text
