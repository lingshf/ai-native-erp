"""UI-22 (D1270) evidence: why the ✦ panel title leaves the viewport, and how much room the answer gets.

Reads every CSS/TSX input with `git show <BASE>:<path>` so the numbers are reproducible.
FACTS are values and markup read at BASE. INFERENCES are heights computed from those values and
from text widths that PIL measures with the Windows fonts named first in --font-sans ("Segoe UI",
"Microsoft YaHei UI"). Chrome on Linux CI uses other fonts, so the verdict belongs to the browser
assertions (AC), not to these numbers.

Run from the repository root:  python design/tasks/UI-22-evidence/measure-ui22.py
"""

import re
import subprocess
import sys

BASE = "6c55a3c717788eb4c1151e96e892575c872b3ebc"
FONTS = "C:/Windows/Fonts/"
ANSWER_MAX = 1200  # D990: every demo answer <= 1,200 characters (design/roadmap.md:99)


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
shell = show("packages/web/src/theme/shell.css")
panel_css = show("packages/web/src/ai-interpret/ai-interpret.css")
panel_tsx = show("packages/web/src/ai-interpret/interpret-panel.tsx")


def token(name: str) -> float:
    return px(rf"--{name}:\s*([\d.]+)px", tokens, name)


APPBAR = token("appbar-h")
CONTROL = token("control-h")
CONTROL_NARROW = px(
    r"max-width:\s*760px\), \(pointer: coarse\)\s*\{\s*:root\s*\{\s*--control-h:\s*([\d.]+)px",
    shell,
    "narrow control-h",
)
SPACE = {n: token(f"space-{n}") for n in (1, 2, 3, 4, 5)}
LEADING = token("leading-md")
TEXT = token("text-md")
PANEL_W = px(r"--ai-interpret-w:\s*([\d.]+)px", panel_css, "--ai-interpret-w")
YIELD = px(r"@media \(min-width:\s*(\d+)px\)\s*\{\s*\.shell-body:has", panel_css, "yield")
panel_rule = re.search(r"\n\.ai-interpret \{([^}]*)\}", panel_css).group(1)
decl = dict(re.findall(r"([\w-]+):\s*([^;]+);", panel_rule))

print("FACTS (git show %s)" % BASE[:7])
print(
    f"  .ai-interpret {{ position: {decl['position']}; inset: {decl['inset']}; "
    f"overflow: {decl['overflow']}; width: {decl['width']}; padding: {decl['padding']} }}"
)
print(
    f"  --appbar-h {APPBAR:g}px  --control-h {CONTROL:g}px (<=760px or coarse: {CONTROL_NARROW:g}px)"
    f"  --leading-md {LEADING:g}px  --text-md {TEXT:g}px"
)
print(f"  panel width {PANEL_W:g}px, content yields from {YIELD:g}px")
aside = re.search(r"<aside(.*?)</aside>", panel_tsx, re.S).group(1)
children = re.findall(r"\n      (<[A-Za-z]+|\{[^\n]*)", aside)
print("  <aside> direct children (in order):", " ".join(c.split()[0] for c in children))
print("  answer receives focus when a request ends:", "answer.current?.focus()" in panel_tsx)
print("  ai-interpret.css imported by interpret-panel.tsx:", '"./ai-interpret.css"' in panel_tsx)

print()
print("INFERENCES")
pad_top = SPACE[4]
header_gap = SPACE[3]  # .ai-interpret > * { margin: 0 0 var(--space-3) }
for width, control in (("desktop", CONTROL), ("<=760px", CONTROL_NARROW)):
    print(
        f"  header block ({width}): padding-top {pad_top:g} + row {control:g} (btn-sm min-height)"
        f" + margin {header_gap:g} = {pad_top + control + header_gap:g}px"
    )

# Answer text box: panel 420 - border-left 1 - padding 2x20, then .ai-result padding 2x12, border 2.
text_w = PANEL_W - 1 - 2 * SPACE[5] - 2 * SPACE[3] - 2
print(f"  answer text width: {PANEL_W:g} - 1 - 2x{SPACE[5]:g} - 2x{SPACE[3]:g} - 2 = {text_w:g}px")

try:
    from PIL import ImageFont

    zh_font = ImageFont.truetype(FONTS + "msyh.ttc", int(TEXT))
    en_font = ImageFont.truetype(FONTS + "segoeui.ttf", int(TEXT))

    def lines_zh(n: int) -> int:
        per_line = int(text_w // zh_font.getlength("会"))
        return -(-n // per_line)

    def lines_en(n: int) -> int:
        words = (
            "The correction restates the prior period: retained earnings at the opening "
            "balance absorb the cumulative effect, net of income tax, and the comparative "
            "figures are adjusted. "
        ).split()
        text: list[str] = []
        while sum(len(w) + 1 for w in text) < n:
            text.extend(words)
        lines, line = 1, ""
        for word in text:
            trial = (line + " " + word).strip()
            if en_font.getlength(trial) <= text_w:
                line = trial
            else:
                lines, line = lines + 1, word
        return lines

    for lang, lines in (("zh", lines_zh(ANSWER_MAX)), ("en", lines_en(ANSWER_MAX))):
        print(
            f"  D990 worst answer {ANSWER_MAX} chars, {lang}: {lines} lines x {LEADING:g}"
            f" = {lines * LEADING:g}px of answer text alone"
        )
except (ImportError, OSError) as error:
    print("  (text widths skipped:", error, ")")

print("  panel = viewport - appbar; region below a fixed header = panel - header block - padding-bottom")
for height in (768, 844, 900, 1000):
    control = CONTROL_NARROW if height == 844 else CONTROL
    panel_h = height - APPBAR
    body = panel_h - (pad_top + control + header_gap) - SPACE[4]
    note = "  (390x844: narrow control-h)" if height == 844 else ""
    print(f"  {height}px: panel {panel_h:g}px, scrolling region {body:g}px{note}")
