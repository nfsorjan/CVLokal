"""Check the real Chromium print output using a fictional fixture."""

import argparse
import re
import pymupdf
from pypdf import PdfReader

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("file")
parser.add_argument("--letter-name", help="Check a US Letter CV bearing this name.")
parser.add_argument("--title", help="Check the embedded PDF title.")
parser.add_argument("--headings", nargs="+", help="Expected section headings in order.")
parser.add_argument(
    "--website", nargs="+", help="Expected contact links from the CV under test."
)
parser.add_argument(
    "--project", help="Check project continuation headings and page numbering."
)
parser.add_argument(
    "--ats-stress",
    action="store_true",
    help="Check long ATS entries and unique identifying fields.",
)
args = parser.parse_args()
if args.headings:
    with pymupdf.open(args.file) as pdf:
        lines = [
            line.strip().casefold()
            for page in pdf
            for line in page.get_text().splitlines()
        ]
    expected = [heading.casefold() for heading in args.headings]
    assert [line for line in lines if line in expected] == expected
    raise SystemExit(0)

document = PdfReader(args.file)
if args.title:
    assert document.metadata.title == args.title, document.metadata.title
    raise SystemExit(0)

pages = [p.extract_text() for p in document.pages]
text = "\n".join(pages)
assert "127.0.0.1:4173" not in text, "Browser URL leaked into the printed CV"
if args.project or args.website:
    assert document.metadata.title == "Product Designer CV"
    assert document.metadata.title not in text, "Browser title leaked into the CV"
if args.ats_stress:
    with pymupdf.open(args.file) as pdf:
        extracted = [page.get_text() for page in pdf]
    for parsed in (pages, extracted):
        assert "Alex Morgan" in parsed[0] and "PRODUCT DESIGNER" not in parsed[0]
        normalized = re.sub(r"\s+", "", "".join(parsed))
        for heading in ("ProjectMeridian", "MeridianCooperative", "2021–2024"):
            assert normalized.count(heading) == 1, heading
        assert list(map(int, re.findall(r"K(\d{4})", normalized))) == list(range(5000))
        project_pages = [page for page in parsed if re.search(r"K\d{4}", page)]
        assert len(project_pages) >= 3
        assert "(continued)" not in parsed[0]
        assert all(page.count("(continued)") == 1 for page in parsed[1:])
        assert "Automatictranslation" not in normalized
    raise SystemExit(0)

if args.project:
    with pymupdf.open(args.file) as pdf:
        extracted = [page.get_text() for page in pdf]
    for parsed in (pages, extracted):
        project_pages = [page for page in parsed if "Milestone" in page]
        assert len(project_pages) >= 2
        for page in project_pages:
            # pypdf can insert spaces between glyphs in embedded variable fonts.
            # PyMuPDF independently checks the exact searchable heading below.
            heading_present = (
                args.project in page
                if parsed is extracted
                else any(
                    "".join(args.project.split()) in "".join(line.split())
                    for line in page.splitlines()
                )
            )
            assert heading_present, f"Project heading missing from page: {page[:180]!r}"
        assert "(continued)" not in project_pages[0]
        assert all("(continued)" in page for page in project_pages[1:])
        for index, page in enumerate(parsed, 1):
            assert f"{index} / {len(parsed)}" in page
        milestones = re.findall(r"Milestone\s+(\d+)", "\n".join(parsed))
        assert list(map(int, milestones)) == list(range(1, 101))
    raise SystemExit(0)

if args.letter_name:
    first_page = document.pages[0]
    assert abs(float(first_page.mediabox.width) - 612) < 2
    assert abs(float(first_page.mediabox.height) - 792) < 2
    assert args.letter_name in pages[0]
    raise SystemExit(0)

assert len(pages) >= 2, "Expected a multi-page CV"
assert text.index("Šárka") < text.index("Senior Product Designer")
assert "Müller" in text and "Žluťoučký" in text
assert "Local workspace" not in text and "Upload photo" not in text
assert abs(float(document.pages[0].mediabox.width) - 595) < 2
assert abs(float(document.pages[0].mediabox.height) - 842) < 2
links = [
    ref.get_object().get("/A", {}).get("/URI", "")
    for page in document.pages
    for ref in page.get("/Annots", [])
]
assert args.website, "Supply the CV website for the link check"
for url in args.website:
    assert url in links, f"Missing PDF link: {url}"
