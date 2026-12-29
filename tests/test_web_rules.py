from web.export_rules import SRC, build


def test_website_files_match_the_python_detectors():
    """If this fails, run: python -m web.export_rules, then npm test in web/."""
    for name, content in build().items():
        assert (SRC / name).read_text(encoding="utf-8") == content, name
