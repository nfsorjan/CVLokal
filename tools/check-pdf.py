"""Check the real Chromium print output using a fictional fixture."""

import argparse
import re
import pymupdf
from pypdf import PdfReader

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("file")
parser.add_argument("--letter-name", help="Check a US Letter CV bearing this name.")
parser.add_argument("--title", help="Check the embedded PDF title.")
parser.add_argument("--website", help="Expected website link from the CV under test.")
parser.add_argument(
    "--project", help="Check project continuation headings and page numbering."
)
args = parser.parse_args()
document = PdfReader(args.file)
if args.title:
    assert document.metadata.title == args.title, document.metadata.title
    raise SystemExit(0)

pages = [p.extract_text() for p in document.pages]
text = "\n".join(pages)
if args.project:
    with pymupdf.open(args.file) as pdf:
        extracted = [page.get_text() for page in pdf]
    for parsed in (pages, extracted):
        project_pages = [page for page in parsed if "Milestone" in page]
        assert len(project_pages) >= 2
        assert all(args.project in page for page in project_pages)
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
assert args.website in links, f"Missing PDF link: {args.website}"
