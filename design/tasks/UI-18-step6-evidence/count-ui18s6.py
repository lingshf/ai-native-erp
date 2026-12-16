"""UI-18 step 6 (D1264): the counts behind the task book, recomputed from one commit.

Usage (from the repository root):
    python design/tasks/UI-18-step6-evidence/count-ui18s6.py <commit>

Every file is read with `git show` / `git grep` at <commit>, so the working tree does not matter.
Derived from step 5's script (design/tasks/UI-18-step5-evidence/count-ui18s5.py); only the file
lists differ. Sections:
  A. the eight "costing" page files: hand-written `disabled` lines, `blocked=` lines and
     `aria-describedby="...-blocked"` lines;
  B. packages/web/src as a whole: `blocked=` (lines / files) and hand-written `disabled` lines;
  C. the eight pages' tests: lines containing `disabled`;
  D. duplicate CSS selectors by FULL selector (D1231), the same rules as steps 2 and 3:
     comments stripped (line numbers kept); a selector list split on top-level commas; whitespace
     collapsed and one space around > + ~; keyed by (at-rule context, selector), so the same
     selector inside @media and at the top level is NOT a duplicate; @keyframes / @font-face skipped.
     D1 = the eight CSS files of this step; D2 = steps 2 to 5's twenty-six files (regression,
     expected 0 once step 5 has merged; step 5's two files still count 4 before that).
Exit code 1 when D1 or D2 has a duplicate.
"""

import re
import subprocess
import sys

SRC = "packages/web/src/"
PAGES = [
    ("/management/activity-costing", "management/ActivityCosting.tsx",
     "management/activity-costing.css", "activity-costing"),
    ("/management/process-costing", "management/ProcessCosting.tsx",
     "management/process-costing.css", "process-costing"),
    ("/management/job-costing", "management/JobCosting.tsx", "management/job-costing.css",
     "job-costing"),
    ("/management/support-allocation", "management/SupportAllocation.tsx",
     "management/support-allocation.css", "support-allocation"),
    ("/management/joint-products", "management/JointProducts.tsx",
     "management/joint-products.css", "joint-products"),
    ("/management/variable-costing", "management/VariableCosting.tsx",
     "management/variable-costing.css", "variable-costing"),
    ("/management/variance", "management/Variance.tsx", "management/variance.css", "variance"),
    ("/management/high-low", "high-low/HighLow.tsx", "high-low/high-low.css", "high-low"),
]
REGRESSION_CSS = [
    "financial-instruments/debt-investment.css",
    "financial-instruments/fvoci-debt.css",
    "financial-instruments/fair-value-investment.css",
    "financial-instruments/expected-credit-loss.css",
    "financial-instruments/bond-payable.css",
    "long-term-investment/equity-method.css",
    "consolidation/consolidation.css",
    "asset-group-impairment/asset-group-impairment.css",
    "borrowing-costs/borrowing-costs.css",
    "government-grant/government-grant.css",
    "investment-property/investment-property.css",
    "lease/lease-liability.css",
    "provisions/provisions.css",
    "equity/profit-appropriation.css",
    "earnings/earnings-per-share.css",
    "share-based-payment/share-based-payment.css",
    "debt-restructuring/debt-restructuring.css",
    "revenue/revenue-recognition.css",
    "income-tax/deferred-tax.css",
    "receivables/bad-debt-allowance.css",
    "management/cvp.css",
    "sales-mix/sales-mix.css",
    "management/special-order.css",
    "management/make-or-buy.css",
    "management/keep-or-drop.css",
    "management/product-mix.css",
]
NON_SELECTOR_AT_RULES = ("@keyframes", "@-webkit-keyframes", "@font-face", "@page")


def git(*args):
    done = subprocess.run(["git", *args], capture_output=True, encoding="utf-8")
    if done.returncode not in (0, 1):  # git grep: 1 = no match
        sys.exit(done.stderr)
    return [line for line in done.stdout.splitlines() if line]


def grep(commit, pattern, *paths, extended=False):
    flag = "-E" if extended else "-F"
    return git("--no-pager", "grep", "-n", flag, "-e", pattern, commit, "--", *paths)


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
    """Yield (context, selector, line) for every selector heading a style rule; line = the
    selector's own line."""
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
            offset = start
            for part in split_top_commas(prelude):
                lead = len(part) - len(part.lstrip())
                if part.strip():
                    line = text.count("\n", 0, offset + lead) + 1
                    yield context, normalise(part), line
                offset += len(part) + 1
            stack.append(("rule", None))
        start = index + 1


def duplicates(commit, paths):
    total = 0
    for path in paths:
        text = subprocess.run(
            ["git", "show", f"{commit}:{SRC}{path}"], capture_output=True, check=True, encoding="utf-8"
        ).stdout
        seen = {}
        for context, selector, line in selectors(text):
            seen.setdefault((context, selector), []).append(line)
        dups = {key: lines for key, lines in seen.items() if len(lines) > 1}
        total += len(dups)
        lines_in_file = text.count("\n") + (0 if text.endswith("\n") else 1)
        print(f"  {path} ({lines_in_file} lines, {len(seen)} selectors): {len(dups)} duplicate(s)")
        for (context, selector), lines in sorted(dups.items(), key=lambda item: item[1][0]):
            print(f"    {selector}  [{context}]  " + ", ".join(f":{n}" for n in lines))
    print(f"  TOTAL duplicate selectors: {total} in {len(paths)} files")
    return total


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    commit = sys.argv[1]
    print(f"commit {git('rev-parse', commit)[0]}")

    print("A. page files: hand-written disabled / blocked= / aria-describedby=*-blocked")
    for route, page, _, _ in PAGES:
        path = SRC + page
        hand = grep(commit, r"^ *disabled$", path, extended=True)
        blocked = grep(commit, "blocked=", path)
        described = grep(commit, r'aria-describedby="[a-z-]*-blocked"', path, extended=True)
        at = lambda hits: ",".join(":" + h.split(":")[2] for h in hits) or "-"
        print(f"  {route:32} {page:33} disabled {len(hand)} ({at(hand)})  blocked= {len(blocked)}"
              f" ({at(blocked)})  describedby {len(described)} ({at(described)})")

    print("B. packages/web/src")
    blocked = grep(commit, "blocked=", "packages/web/src")
    files = {h.split(":")[1] for h in blocked}
    hand = grep(commit, r"^ *disabled$", "packages/web/src", extended=True)
    print(f"  blocked= {len(blocked)} lines / {len(files)} files; hand-written disabled {len(hand)} lines")

    print("C. tests: lines containing 'disabled'")
    total = 0
    for _, _, _, stem in PAGES:
        hits = grep(commit, "disabled", f"packages/web/test/{stem}*")
        total += len(hits)
        print(f"  {stem}*: {len(hits)}")
        for hit in hits:
            print("    " + hit.split(":", 1)[1])
    print(f"  TOTAL {total}")

    print("D1. this step's eight CSS files")
    d1 = duplicates(commit, [css for _, _, css, _ in PAGES])
    print("D2. steps 2 to 5's twenty-six CSS files (regression)")
    d2 = duplicates(commit, REGRESSION_CSS)
    sys.exit(1 if d1 or d2 else 0)


if __name__ == "__main__":
    main()
