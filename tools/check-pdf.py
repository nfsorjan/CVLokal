"""Check the real Chromium print output using a fictional fixture."""

import argparse
from pypdf import PdfReader

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("file")
parser.add_argument("--letter-name", help="Check a US Letter CV bearing this name.")
parser.add_argument("--title", help="Check the embedded PDF title.")
parser.add_argument("--website", help="Expected website link from the CV under test.")
args = parser.parse_args()
document = PdfReader(args.file)
if args.title:
    assert document.metadata.title == args.title, document.metadata.title
    raise SystemExit(0)

pages = [p.extract_text() for p in document.pages]
text = "\n".join(pages)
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
