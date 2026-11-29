"""Check the real Chromium print output using a fictional fixture."""

import sys
from pypdf import PdfReader

document = PdfReader(sys.argv[1])
pages = [p.extract_text() for p in document.pages]
text = "\n".join(pages)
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
assert any(url.startswith("https://alexmorgan.example") for url in links)
