"""The extension people download from the website must match the code (`npm run zip` in extension/)."""

import zipfile
from pathlib import Path

import pytest

ROOT = Path(__file__).parents[1]
ZIP = ROOT / "web" / "public" / "dpdp-shield-chatgpt.zip"
FIX = "run `npm run zip` in extension/"


def files_in(folder: Path) -> dict[str, bytes]:
    # Git can change line endings on Windows, so compare without them.
    return {f.name: f.read_bytes().replace(b"\r\n", b"\n") for f in folder.iterdir()}


def zipped() -> dict[str, bytes]:
    with zipfile.ZipFile(ZIP) as z:
        return {name: z.read(name).replace(b"\r\n", b"\n") for name in z.namelist() if not name.endswith("/")}


def test_zip_has_the_current_manifest_popup_and_icons():
    inside = zipped()
    for name, content in files_in(ROOT / "extension" / "public").items():
        assert inside.get(name) == content, f"{name} is old: {FIX}"
    assert {"content.js", "background.js", "page.js", "popup.js"} <= inside.keys()


def test_zip_is_the_latest_build():
    dist = ROOT / "extension" / "dist"
    if not dist.exists():
        pytest.skip("the extension has not been built here")
    assert zipped() == files_in(dist), FIX
