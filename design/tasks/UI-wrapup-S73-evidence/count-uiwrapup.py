"""S73 ④ UI wrap-up (D1273): the counts behind the task book, recomputed from one commit.

Usage (from the repository root):
    python design/tasks/UI-wrapup-S73-evidence/count-uiwrapup.py <commit>

Every file is read with `git grep` / `git show` at <commit>, so the working tree does not matter.
Sections:
  A. packages/web/src: `blocked=` (lines / files) and hand-written `disabled` lines (UI-18 rule);
  B. pages that keep the ✦ usable while its panel is open (the FAMA-42 / D1120 rule `|| opened)`,
     and RevenueRecognition's `|| panel.open)`), and pages whose reason is the panel's own pending
     text first (`if (panel.pending) return`): a non-empty `blocked` does not always mean bad inputs;
  C. interpretation scopes in core/contracts/ai-interpret.ts: all, those with `inputs` on the same
     line, and the trade scopes (none carries inputs: the F1 rule "a scope with inputs: a 400 means
     the page's inputs" leaves trade scopes alone);
  D. web tests that lock AiErrorBar's words for a 400 (must stay unchanged under F1);
  E. test helpers: `explainDescribedBy` definitions (H) and `expectInViewport`'s `top >= 0` (G);
  F. duplicate CSS selectors by FULL selector (D1231) in the CSS files ④a / ④b may touch. Some
     are older than ④ (6761c79: companies.css 3, shell.css 4); ④ may not add any.
Exit code 1 when a file in F has more duplicates than on 6761c79.
"""

import re
import subprocess
import sys

SRC = "packages/web/src/"
# path -> duplicate selectors on 6761c79 (older than ④; ④ may not add any)
CSS = {
    "companies/companies.css": 3,
    "theme/shell.css": 4,
    "government-grant/government-grant.css": 0,
    "management/investment-center.css": 0,
}
NON_SELECTOR_AT_RULES = ("@keyframes", "@-webkit-keyframes", "@font-face", "@page")


def git(*args):
    done = subprocess.run(["git", *args], capture_output=True, encoding="utf-8")
    if done.returncode not in (0, 1):  # git grep: 1 = no match
        sys.exit(done.stderr)
    return [line for line in done.stdout.splitlines() if line]


def grep(commit, pattern, *paths, extended=False, files=False):
    flag = "-E" if extended else "-F"
    mode = "-l" if files else "-n"
    return git("--no-pager", "grep", mode, flag, "-e", pattern, commit, "--", *paths)


def strip_comments(text):
    return re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group(0)), text, flags=re.S)


def split_top_commas(prelude):
    parts, depth, current = [], 0, []
    for ch in prelude:
        if ch in "([":
            depth += 1
        elif ch in ")]":
            depth -= 1
        if ch == "," and depth == 0:
            parts.append("".join(current))
            current = []
        else:
            current.append(ch)
    parts.append("".join(current))
    return parts


def normalise(selector):
    selector = re.sub(r"\s*([>+~])\s*", r" \1 ", selector)
    return re.sub(r"\s+", " ", selector).strip()


def normalise_at(prelude):
    prelude = re.sub(r"\s+", " ", prelude).strip()
    return re.sub(r"\(\s*", "(", re.sub(r"\s*\)", ")", re.sub(r"\s*:\s*", ": ", prelude)))


def selectors(text):
    """Yield (context, selector) for every selector heading a style rule (same rules as UI-18)."""
    text = strip_comments(text)
    stack, start = [], 0
    for index, ch in enumerate(text):
        if ch not in "{};":
            continue
        prelude = text[start:index]
        if ch in ";}":
            if ch == "}" and stack:
                stack.pop()
            start = index + 1
            continue
        head = prelude.strip()
        if any(kind == "skip" for kind, _ in stack):
            stack.append(("skip", None))
        elif head.startswith("@"):
            kind = "skip" if head.split()[0].lower() in NON_SELECTOR_AT_RULES else "at"
            stack.append((kind, normalise_at(head)))
        elif any(kind == "rule" for kind, _ in stack):
            stack.append(("rule", None))
        else:
            context = " / ".join(p for kind, p in stack if kind == "at") or "(top level)"
            for part in split_top_commas(prelude):
                if part.strip():
                    yield context, normalise(part)
            stack.append(("rule", None))
        start = index + 1


def duplicates(commit):
    total, grown = 0, 0
    for path, baseline in CSS.items():
        text = subprocess.run(
            ["git", "show", f"{commit}:{SRC}{path}"], capture_output=True, check=True, encoding="utf-8"
        ).stdout
        seen = {}
        for key in selectors(text):
            seen[key] = seen.get(key, 0) + 1
        dups = [key for key, count in seen.items() if count > 1]
        total += len(dups)
        grown += len(dups) > baseline
        lines = text.count("\n") + (0 if text.endswith("\n") else 1)
        print(f"  {path} ({lines} lines, {len(seen)} selectors): {len(dups)} duplicate(s), 6761c79 {baseline}")
        for context, selector in dups:
            print(f"    {selector}  [{context}]")
    print(f"  TOTAL duplicate selectors: {total} in {len(CSS)} files; files above 6761c79: {grown}")
    return grown


def where(hits):
    return [":".join(hit.split(":")[1:3]) for hit in hits]


def show(hits):
    for hit in hits:
        print("    " + hit.split(":", 1)[1].strip())


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    commit = sys.argv[1]
    sys.stdout.reconfigure(encoding="utf-8")  # the output has ✦ and Chinese; Windows defaults to cp936
    print(f"commit {git('rev-parse', commit)[0]}")

    print("A. packages/web/src")
    blocked = grep(commit, "blocked=", "packages/web/src")
    files = {hit.split(":")[1] for hit in blocked}
    hand = grep(commit, r"^ *disabled$", "packages/web/src", extended=True)
    print(f"  blocked= {len(blocked)} lines / {len(files)} files")
    print(f"  hand-written disabled {len(hand)} lines: " + ", ".join(where(hand)))

    print("B. ✦ kept usable while its panel is open ('|| opened)')")
    opened = grep(commit, "|| opened)", "packages/web/src", files=True)
    print(f"  {len(opened)} files")
    for hit in opened:
        print("    " + hit.split(":", 1)[1])
    panel_open = grep(commit, "|| panel.open)", "packages/web/src", files=True)
    print(f"  '|| panel.open)' {len(panel_open)} files: " + ", ".join(h.split(":", 1)[1] for h in panel_open))
    pending = grep(commit, "if (panel.pending) return", "packages/web/src", files=True)
    print(f"  reason is the pending text first ('if (panel.pending) return') {len(pending)} files")

    print("C. interpretation scopes (core/contracts/ai-interpret.ts)")
    contract = "packages/core/src/contracts/ai-interpret.ts"
    kinds = grep(commit, "kind: z.literal(", contract)
    one_line = grep(commit, r'kind: z\.literal\("[A-Za-z]+"\), inputs:', contract, extended=True)
    trade = grep(commit, r'kind: z\.literal\("trade[A-Za-z]*"\)', contract, extended=True)
    print(f"  kind: z.literal( {len(kinds)} lines; with inputs on the same line {len(one_line)}")
    print(f"  trade scopes {len(trade)}; of them with inputs {sum('inputs' in hit for hit in trade)}")

    print("D. web tests locking AiErrorBar's words for a 400")
    show(grep(commit, '["a 400"', "packages/web/test"))

    print("E. test helpers")
    show(grep(commit, "export const explainDescribedBy", "packages/web/test"))
    show(grep(commit, "box.top >= 0", "packages/infra/test/support"))

    print("F. duplicate selectors (D1231) in the CSS files ④ may touch (no file may grow)")
    if duplicates(commit):
        sys.exit(1)


if __name__ == "__main__":
    main()
