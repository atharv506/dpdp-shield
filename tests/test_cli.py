import json
import os
import subprocess
import sys

import pytest

from dpdp_shield.cli import main


def test_redact_argument(capsys):
    assert main(["redact", "pan ABCPE1234F"]) == 0
    assert capsys.readouterr().out == "pan <IN_PAN_1>\n"


def test_mode(capsys):
    main(["redact", "--mode", "last4", "call karo 98765 43210"])
    assert capsys.readouterr().out == "call karo XXXXX X3210\n"


def test_json_has_reasons_but_no_real_values(capsys):
    main(["redact", "--json", "pan ABCPE1234F"])
    out = capsys.readouterr().out
    assert "ABCPE1234F" not in out
    data = json.loads(out)
    assert data["text"] == "pan <IN_PAN_1>"
    assert data["entities"][0]["reasons"] == ["pattern", "structure", "context:pan"]


def test_unknown_mode_exits():
    with pytest.raises(SystemExit):
        main(["redact", "--mode", "blur", "hi"])


@pytest.mark.parametrize("args", [[], ["-"]])
def test_hindi_through_a_pipe(args):
    # A legacy code page here reproduces the Windows default on every OS.
    run = subprocess.run(
        [sys.executable, "-m", "dpdp_shield", "redact", *args],
        input="मेरा आधार 2345 6789 0124 ₹500\n".encode(),
        capture_output=True,
        env={**os.environ, "PYTHONIOENCODING": "cp1252", "PYTHONUTF8": "0"},
        check=True,
    )
    assert run.stdout.decode().splitlines() == ["मेरा आधार <IN_AADHAAR_1> ₹500"]
