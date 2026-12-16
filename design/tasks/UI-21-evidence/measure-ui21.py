"""UI-21 (D1267) evidence: why the companies-page ✦ column is cut, and whether the proposal fits.

Reads every CSS/TSX/label input with `git show <BASE>:<path>` so the numbers are reproducible.
Facts are values read from CSS at BASE. Inferences are text widths that PIL measures with the
Windows fonts named first in --font-sans ("Segoe UI", "Microsoft YaHei UI"). Chrome on Linux CI
uses other fonts, so the verdict belongs to the browser assertions (AC), not to these numbers.

Run from the repository root:  python design/tasks/UI-21-evidence/measure-ui21.py
"""

import re
import subprocess
import sys

BASE = "9c78cc66d51b70035a832167605b0694b8265df5"
FONTS = "C:/Windows/Fonts/"


def show(path: str) -> str:
    return subprocess.run(
        ["git", "show", f"{BASE}:{path}"], capture_output=True, check=True, encoding="utf-8"
    ).stdout


def px(pattern: str, text: str, name: str) -> float:
    match = re.search(pattern, text, re.S)
    if not match:
        sys.exit(f"not found at {BASE[:7]}: {name}")
    return float(match.group(1))


tokens = show("packages/web/src/theme/tokens.css")
base = show("packages/web/src/theme/base.css")
components = show("packages/web/src/theme/components.css")
shell = show("packages/web/src/theme/shell.css")
companies = show("packages/web/src/companies/companies.css")
panel_css = show("packages/web/src/ai-interpret/ai-interpret.css")
samples_tsx = show("packages/web/src/companies/textbook-samples.tsx")
labels = show("packages/web/src/ui/company-labels.ts")


def token(name: str) -> float:
    return px(rf"--{name}:\s*([\d.]+)px", tokens, name)


REM = token(re.search(r"html\s*\{[^}]*font-size:\s*var\(--([\w-]+)\)", base).group(1))
NAV = token("nav-w")
SPACE = {n: token(f"space-{n}") for n in (1, 2, 3, 4, 8)}
PANEL = px(r"--ai-interpret-w:\s*([\d.]+)px", panel_css, "--ai-interpret-w")
YIELD = px(r"@media \(min-width:\s*(\d+)px\)\s*\{\s*\.shell-body:has", panel_css, "yield")
ROW_MIN = px(r'th\[scope="row"\]\s*\{[^}]*min-width:\s*([\d.]+)rem', companies, "row min") * REM
CHAPTERS_MIN = px(r"\.textbook-chapters\s*\{[^}]*min-width:\s*([\d.]+)rem", companies, "ul")
CHAPTERS_MIN *= REM
CELL_PAD = 2 * SPACE[3]  # .grid td / .grid th: padding 0 var(--space-3)
BTN_PAD = 2 * SPACE[4] + 2  # .btn: padding 0 var(--space-4), 1px border
BTN_SM_PAD = 2 * SPACE[2] + 2  # .btn-sm: padding 0 var(--space-2)
BADGE_PAD = 2 * SPACE[2] + 2  # .badge: padding 0 var(--space-2), 1px border
BADGE_GAP = SPACE[1]
wrap_class = re.search(r'<div className="([^"]+)">\s*<table className="grid textbook-table"', samples_tsx)


def label(lang: str, key: str) -> str:
    start = labels.index("export const companyEn" if lang == "en" else "export const companyZh")
    return re.search(rf'"{re.escape(key)}":\s*"([^"]*)"', labels[start:]).group(1)


try:
    from PIL import ImageFont
except ImportError:
    sys.exit("pip install pillow")


def font(file: str, size: int):
    return ImageFont.truetype(FONTS + file, size)


def width(text: str, size: int) -> float:
    """Semibold text: Segoe UI Semibold, CJK in Microsoft YaHei Bold, ✦ in Segoe UI Symbol."""
    latin, cjk, symbol = font("seguisb.ttf", size), font("msyhbd.ttc", size), font("seguisym.ttf", size)
    total = 0.0
    for char in text:
        face = symbol if char == "✦" else cjk if ord(char) > 0x2E80 else latin
        total += face.getlength(char)
    return total


def longest_word(text: str, size: int) -> float:
    """min-content of `white-space: normal; overflow-wrap: normal`: CJK breaks between characters."""
    pieces = re.findall(r"[\u2e80-\uffff]|[^\s\u2e80-\uffff]+", text)
    return max(width(piece, size) for piece in pieces)


def table(lang: str, proposal: dict | None) -> dict:
    t = lambda key: label(lang, key)  # noqa: E731
    head = {k: width(t(k), 13) + CELL_PAD for k in ("tb.sample", "tb.chapters", "tb.host", "co.open", "tb.explainColumn")}
    star = f"✦ {t('tb.explain')}"
    badge_text = t("tb.noData")
    if proposal is None:
        row, chapters = ROW_MIN, CHAPTERS_MIN + CELL_PAD
        badge = width("i", 12) + BADGE_GAP + width(badge_text, 12) + BADGE_PAD
        button = width(star, 14) + BTN_PAD
    else:
        row, chapters = proposal["row"] * REM, proposal["chapters"] * REM + CELL_PAD
        badge = max(proposal["badge"] * REM, width("i", 12) + BADGE_GAP + longest_word(badge_text, 12) + BADGE_PAD)
        button = max(proposal["star"] * REM, longest_word(star, 14) + BTN_PAD)
    columns = {
        "sample": max(row, head["tb.sample"]),
        "chapters": max(chapters, head["tb.chapters"]),
        "host": max(badge + CELL_PAD, head["tb.host"]),
        "open": max(width(t("co.open"), 13) + BTN_SM_PAD + CELL_PAD, head["co.open"]),
        "star": max(button + CELL_PAD, head["tb.explainColumn"]),
    }
    one_line = {
        "badge": width("i", 12) + BADGE_GAP + width(badge_text, 12) + BADGE_PAD,
        "button": width(star, 14) + BTN_PAD,
    }
    return {"columns": columns, "min": sum(columns.values()), "one_line": one_line, "button": button, "badge": badge}


GUTTER = 2 * SPACE[8]  # main: padding-inline var(--space-8); .card has no padding (components.css)
available = {
    "1440 panel open (>= yield, panel takes its width)": 1440 - NAV - PANEL - GUTTER,
    "1440 panel closed": min(1440 - NAV, 1440 + GUTTER) - GUTTER,
    "1024 panel closed": 1024 - NAV - GUTTER,
    "1024 panel open (< yield: panel overlays, D947)": 1024 - NAV - GUTTER,
    "390 (single column, main padding var(--space-4))": 390 - 2 * SPACE[4],
}
PROPOSAL = {"row": 11, "chapters": 11, "badge": 7, "star": 10}  # rem; UI-21 要求 ①

print(f"base {BASE}")
print("FACTS (CSS at base)")
print(f"  1rem = {REM:g}px (html font-size)   nav {NAV:g}  panel {PANEL:g}  yield from {YIELD:g}px")
print(f"  th[scope=row] min-width {ROW_MIN:g}px   .textbook-chapters min-width {CHAPTERS_MIN:g}px + cell padding {CELL_PAD:g}")
print(f"  table wrapper class: {wrap_class.group(1)!r} (no scroll-hint)" if wrap_class else "  wrapper not found")
print(f"  .grid-wrap overflow: {re.search(r'\.grid-wrap \{[^}]*overflow:\s*(\w+)', components).group(1)}")
print(f"  .card overflow: {re.search(r'\.card \{[^}]*overflow:\s*(\w+)', components).group(1)}")
print(f"  main overflow-wrap: {re.search(r'main \{[^}]*overflow-wrap:\s*([\w-]+)', shell).group(1)}")
print("  available content width (card = main content box):")
for name, value in available.items():
    print(f"    {name}: {value:g}")
print()
print("INFERENCE (PIL text widths, Windows fonts)")
for lang in ("en", "zh"):
    for title, proposal in (("now", None), (f"proposal {PROPOSAL}", PROPOSAL)):
        result = table(lang, proposal)
        cols = "  ".join(f"{k} {v:.0f}" for k, v in result["columns"].items())
        print(f"  {lang} {title}: min table {result['min']:.0f}  [{cols}]")
        for name, value in available.items():
            if "1024 panel open" in name:
                continue
            gap = value - result["min"]
            print(f"      {name}: {'fits' if gap >= 0 else 'scrolls'} ({gap:+.0f})")
        if proposal:
            lines = "1 line" if result["one_line"]["button"] <= result["button"] + 0.5 else "2 lines"
            print(f"      ✦ button floor {result['button']:.0f} vs one-line {result['one_line']['button']:.0f} -> {lines} at the floor")
            lines = "1 line" if result["one_line"]["badge"] <= result["badge"] + 0.5 else "2 lines"
            print(f"      badge floor {result['badge']:.0f} vs one-line {result['one_line']['badge']:.0f} -> {lines} at the floor")
