"""Regenerate src/fonts/stix-two-math-subset.woff2, the fallback math font.

A one-off asset, not part of `npm run build`. Run it to add symbols the subset
leaves out, or to pick up a new STIX release.

    python3 -m venv /tmp/mf && /tmp/mf/bin/pip install fonttools brotli
    curl -LO https://raw.githubusercontent.com/stipub/stixfonts/v2.13b171/fonts/static_otf/STIXTwoMath-Regular.otf
    /tmp/mf/bin/python scripts/math-font.py STIXTwoMath-Regular.otf

The full font is 552 KB as woff2; this keeps it near 100 KB. The script-size
alternates (`ssty`) are dropped on purpose: they add about 100 KB for slightly
sturdier superscripts. The licence (src/fonts/OFL.txt) allows subsetting, and
must stay next to the font.
"""

import pathlib
import sys

from fontTools import subset

OUT = pathlib.Path(__file__).resolve().parent.parent / "src/fonts/stix-two-math-subset.woff2"

RANGES = [
    # Text, accents, Greek
    "0020-007E 00A0 00A7 00AC 00AF 00B0 00B1 00B4 00B7 00D7 00F7 0131 0237",
    "02C6 02C7 02D8-02DC 0300-030C 0338 0391-03C9 03D1 03D5 03D6 03F0 03F1 03F5 20D7",
    # Punctuation, primes, invisible operators
    "2010-2016 2018-201D 2020-2022 2026 2032-2035 203E 2057 2061-2064",
    # Blackboard, script and Fraktur letters outside the main block; hbar, ell, Re, Im
    "2102 210A-2113 2115 2118-211D 2124 2128 212C 212D 212F-2131 2133-2135",
    # Arrows
    "2190-2199 219D 21A0 21A3 21A6 21A9 21AA 21BC-21CC 21D0-21D5 27F5-27FC",
    # Operators and relations
    "2200-2238 223C 223D 2240-224D 2250-2257 225C 2260-2267 226A 226B 226E-2273 227A-228B",
    "228E-229B 22A0-22AE 22B2-22B5 22C0-22C8 22D0 22D1 22EE-22F1 2A00-2A06 2A2F 2A7D 2A7E 2AAF 2AB0",
    # Brackets, braces, shapes
    "2308-230B 23B4 23B5 23DC-23DF 27E6-27EB 25A0 25A1 25B3 25BD 25CA 25CB 25CF 2605",
    # Bold, italic, script, Fraktur and blackboard letters; bold and italic Greek; digits
    "1D400-1D56B 1D6A4-1D755 1D7CA-1D7E1",
]

if len(sys.argv) != 2:
    sys.exit("usage: math-font.py STIXTwoMath-Regular.otf")

subset.main([
    sys.argv[1],
    "--unicodes=" + ",".join(" ".join(RANGES).split()),
    "--layout-features=ss01",
    "--name-IDs=0,1,2,3,4,5,6,13,14",
    "--no-hinting",
    "--desubroutinize",
    "--flavor=woff2",
    f"--output-file={OUT}",
])
print(f"{OUT.name}: {OUT.stat().st_size / 1024:.0f} KB")
