"""S75 ④ (D1288) independent recompute: MA-29 claim wording for c2 and for F = RE = 0.

Standard library only. Reuses the FAMA-70 recompute (design/tasks/FAMA-70-evidence/recompute-fama70.py)
for the calculation, cases and D990 templates, and checks:
  1. why c2 (sales fall) still needs external financing;
  2. decrease x need  =>  N > 0 and |dL| > |dA|  (so one reason sentence fits every such result);
  3. which of the 3 x 3 x 2 cells of (sales, financing, offsets) can occur;
  4. the D990 structural upper bound with the new sentences.
Run (Windows), from this directory: set PYTHONIOENCODING=utf-8, then
    cmd /c "python recompute-s75-fama70-wording.py > recompute-s75-fama70-wording.out.txt"
The output is written as UTF-8 bytes with LF line endings.
"""

import importlib
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "FAMA-70-evidence"))
base = importlib.import_module("recompute-fama70")
compute, fmt, cents, case = base.compute, base.fmt, base.cents, base.case
SAMPLE, ZERO, M, P_MAX = base.SAMPLE, base.ZERO, base.M, base.P_MAX
ANSWER_LIMIT = base.ANSWER_LIMIT


def offsets(f, re_):
    """The new claim: is anything set against N before external financing?"""
    return "present" if f + re_ > 0 else "absent"


# ---- the book's sentences (S75-fama70-wording.md "设计") ----
REASON = {
    "zh": "经营负债减少得更多，净经营资产反而增加。",
    "en": "Spontaneous liabilities fall more, so net operating assets rise.",
}
ABSENT = {
    "zh": {
        "need": "融资总需求 {N} 全部需外部融资。",
        "surplus": "融资总需求为 {N}，资金剩余 {E}，无需外部融资。",
        "none": "融资总需求为 {N}，外部融资额为 0.00。",
    },
    "en": {
        "need": "The total financing need of {N} must all be raised externally.",
        "surplus": "The total financing need of {N} leaves a surplus of {E}; no external financing is needed.",
        "none": "The total financing need is {N}; external financing is 0.00.",
    },
}


def claim_text(language, sales, financing, offs, v):
    out = [base.CLAIMS[language][sales].format(**v)]
    if sales == "decrease" and financing == "need":
        out.append(REASON[language])
    table = base.CLAIMS[language] if offs == "present" else ABSENT[language]
    out.append(table[financing].format(**v))
    return out


def answer(language, sales, financing, offs, v, teaching):
    sep = base.SEP[language]
    body = sep.join([base.FACTS[language].format(**v), *claim_text(language, sales, financing, offs, v),
                     base.CHANGE[language].format(**v)])
    text = base.OPENING[language] + sep + body
    return f"{text}\n\n{base.PRINCIPLES[language]}" if teaching else text


def widest(financing, offs):
    """As FAMA-70's widest(), with E tightened: need has 0 < E = N - F - RE <= N <= M (F, RE >= 0);
    when offsets are absent F = RE = 0 and |E| = |N|."""
    v = base.widest(financing)
    if financing == "need":
        v["E"] = fmt(M)
    if offs == "absent":
        v.update(F="0.00", RE="0.00")
        v["E"] = v["N"].lstrip("\u2212")
    return v


CASES = [
    # name, inputs, (sales, financing, offsets)
    ("MA-29", SAMPLE, ("increase", "need", "present")),
    ("c2", case(SAMPLE, a0=cents("2000000"), l0=cents("6000000"), s1=cents("9000000"), p=0, f=0), ("decrease", "need", "absent")),
    ("c4", case(SAMPLE, a0=cents("2000000"), l0=cents("6000000"), s1=cents("9000000")), ("decrease", "need", "present")),
    ("c3", case(SAMPLE, a0=cents("6000000"), l0=cents("6000000"), s1=cents("9000000"), p=0, f=0), ("decrease", "none", "absent")),
    ("a2", case(SAMPLE, a0=cents("2000000"), l0=cents("6000000"), p=0, f=0), ("increase", "surplus", "absent")),
    ("e2", case(SAMPLE, s1=cents("10000000"), f=0, d=10000), ("unchanged", "none", "absent")),
    ("d1", case(ZERO, s0=2, s1=3, a0=1), ("increase", "need", "absent")),
    ("d2", case(ZERO, s0=2, s1=1, a0=1), ("decrease", "surplus", "absent")),
    ("d3", case(ZERO, s0=3, s1=4, a0=1), ("increase", "none", "absent")),
    ("d5", case(ZERO, s0=2, s1=1, l0=1), ("decrease", "need", "absent")),
    ("w3", case(ZERO, s0=M, s1=1, l0=M), ("decrease", "need", "absent")),
    ("b", case(SAMPLE, f=cents("440000")), ("increase", "none", "present")),
    ("c", case(SAMPLE, s1=cents("9000000")), ("decrease", "surplus", "present")),
    ("e", case(SAMPLE, s1=cents("10000000")), ("unchanged", "surplus", "present")),
]


def main():
    out = []
    say = out.append
    ok = True

    say("== 1. c2 decomposition (why falling sales still need external financing) ==")
    c2 = next(c for n, c, _ in CASES if n == "c2")
    (ds, da, dl, n, re_, e), _ = compute(**c2)
    say(f"S0 {fmt(c2['s0'])}  S1 {fmt(c2['s1'])}  A0 {fmt(c2['a0'])}  L0 {fmt(c2['l0'])}  P {c2['p']}  d {c2['d']}  F {fmt(c2['f'])}")
    say(f"dS {fmt(ds)}  dA {fmt(da)}  dL {fmt(dl)}  N = dA - dL = {fmt(n)}  RE {fmt(re_)}  E = N - F - RE = {fmt(e)}")
    released, lost = -da, -dl
    say(f"operating assets released {fmt(released)} < spontaneous liabilities lost {fmt(lost)}: {released < lost}")
    say(f"F = {fmt(c2['f'])}, RE = {fmt(re_)}: the S74 Backlog 19 guess (released assets < fall in RE or dividends) does not apply")
    ok &= released < lost and re_ == 0 and c2["f"] == 0 and e == n == 40_000_000

    say("")
    say("== 2. cases (sales ; financing ; offsets) ==")
    for name, c, want in CASES:
        (_, _, _, _, re_, _), (s, fn) = compute(**c)
        got = (s, fn, offsets(c["f"], re_))
        match = got == want
        ok &= match
        say(f"{name:6} {' ; '.join(got)}  {'OK' if match else 'MISMATCH'}")

    say("")
    say("== 3. random: random.Random(75), 200,000 valid sets ==")
    rng = random.Random(75)
    cells = {(s, fn, o): 0 for s in ("increase", "decrease", "unchanged")
             for fn in ("need", "surplus", "none") for o in ("present", "absent")}
    reason_breaks = 0
    edge_amounts = [0, 1, 2, 3, M - 1, M]

    def amount(low=0):
        r = rng.random()
        if r < 0.15:
            return max(low, rng.choice(edge_amounts))
        if r < 0.55:
            return rng.randint(low, max(low, 10 ** rng.randint(1, 11)))
        return rng.randint(low, M)

    def ratio():
        if rng.random() < 0.2:
            return rng.choice([0, 1, 5000, 9999, 10000])
        return rng.randint(0, P_MAX)

    for _ in range(200_000):
        s0 = amount(1)
        mode = rng.random()
        if mode < 0.1:
            s1 = s0
        elif mode < 0.15:
            s1 = min(2 * s0, M)
        else:
            s1 = rng.randint(1, min(2 * s0, M))
        a0, l0, f = amount(), amount(), amount()
        p, d = ratio(), ratio()
        if rng.random() < 0.3:
            # Steer toward F = RE = 0 so every reachable `absent` cell is witnessed.
            f, p = 0, 0
        if rng.random() < 0.1:
            rows, _ = compute(s0, s1, a0, l0, p, d, 0)
            if 0 <= rows[3] - rows[4] <= M:
                f = rows[3] - rows[4]
        (ds, da, dl, n, re_, e), (s, fn) = compute(s0, s1, a0, l0, p, d, f)
        if s == "decrease" and fn == "need" and not (n > 0 and abs(dl) > abs(da)):
            reason_breaks += 1
        cells[(s, fn, offsets(f, re_))] += 1
    say(f"decrease x need without N > 0 and |dL| > |dA|: {reason_breaks}")
    unreachable = {("unchanged", "need", "present"), ("unchanged", "need", "absent"),
                   ("unchanged", "surplus", "absent"), ("unchanged", "none", "present")}
    for key, count in cells.items():
        say(f"cell {key[0]:9} x {key[1]:7} x {key[2]:7}: {count}{'  (unreachable)' if key in unreachable else ''}")
    reachable = [k for k in cells if k not in unreachable]
    ok &= reason_breaks == 0 and all(cells[k] > 0 for k in reachable) and all(cells[k] == 0 for k in unreachable)
    say(f"reachable cells witnessed: {sum(cells[k] > 0 for k in reachable)} / {len(reachable)}; unreachable seen: {sum(cells[k] for k in unreachable)}")

    say("")
    say(f"== 4. D990 structural upper bound ({len(reachable)} branches x widest placeholders) ==")
    for language in ("zh", "en"):
        for teaching in (False, True):
            lengths = {k: len(answer(language, *k, widest(k[1], k[2]), teaching)) for k in reachable}
            branch = max(lengths, key=lengths.get)
            got = lengths[branch]
            ok &= got <= ANSWER_LIMIT
            dn = ("decrease", "need", "present")
            label = language + ("+principles" if teaching else "")
            say(f"{label:14} {got} (widest {' x '.join(branch)}; limit {ANSWER_LIMIT}, margin {ANSWER_LIMIT - got}); "
                f"decrease x need x present {lengths[dn]}  {'OK' if got <= ANSWER_LIMIT else 'OVER'}")

    say("")
    say("== 5. c2 claim sentences and answer length (demo, teaching on) ==")
    v = {"S0": "10,000,000.00", "S1": "9,000,000.00", "A0": "2,000,000.00", "L0": "6,000,000.00",
         "P": "0.00", "d": "40.00", "F": "0.00", "dS": "1,000,000.00", "dA": "\u2212200,000.00",
         "dL": "\u2212600,000.00", "N": "400,000.00", "RE": "0.00", "E": "400,000.00"}
    for language in ("zh", "en"):
        say(f"[{language}] " + " | ".join(claim_text(language, "decrease", "need", "absent", v)))
        say(f"[{language}] length {len(answer(language, 'decrease', 'need', 'absent', v, True))}")

    say("")
    say("ALL MATCH" if ok else "SOME MISMATCH")
    sys.stdout.buffer.write(("\n".join(out) + "\n").encode("utf-8"))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
