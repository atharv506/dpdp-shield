"""An order ID can look exactly like a phone number. Every value is synthetic."""

import pytest

from dpdp_shield.detectors import detect_phone


@pytest.mark.parametrize(
    "text",
    [
        "bhai order 7732093717 cancel krna hai",
        "order id 6835419188 abhi tak nahi aaya",
        "order#7166114719 refund status check kro",
        "Your order number is 7115143551; thanks",
        "मेरा ऑर्डर 6575259275 कब पहुँचेगा?",
    ],
)
def test_order_id_is_not_a_phone(text):
    assert detect_phone(text) == []


@pytest.mark.parametrize(
    "text",
    [
        "order 7732093717 pe call karo",  # a phone word is nearby
        "order +917732093717 ko bhej do",  # +91 means it is a phone
        "order ke liye 7732093717",  # "order" is not right before the number
    ],
)
def test_real_phone_near_order_is_still_found(text):
    assert len(detect_phone(text)) == 1
