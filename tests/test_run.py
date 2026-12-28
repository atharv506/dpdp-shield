from benchmark.run import evaluate

PAN = ("IN_PAN", 0, 10)
PHONE = ("IN_PHONE", 20, 30)


def test_adds_up_each_type_over_messages():
    messages = [("a", [PAN, PHONE]), ("b", [PAN])]
    found = {"a": [PAN], "b": [PAN]}
    assert evaluate(messages, found.get) == {"IN_PAN": (2, 0, 0), "IN_PHONE": (0, 0, 1)}


def test_false_alarm_in_a_message_with_no_ids():
    assert evaluate([("a", [])], lambda text: [PHONE]) == {"IN_PHONE": (0, 1, 0)}


def test_wrong_type_counts_against_both_types():
    messages = [("a", [PAN])]
    result = evaluate(messages, lambda text: [("IN_VOTER", 0, 10)])
    assert result == {"IN_PAN": (0, 0, 1), "IN_VOTER": (0, 1, 0)}
