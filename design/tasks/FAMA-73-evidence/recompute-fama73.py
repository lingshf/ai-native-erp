"""FAMA-73 (MA-32) independent recompute: entity DCF valuation, 3 forecast years plus perpetual growth.

Standard library only. Amounts are integer cents; rates are integer hundredths of a percent
(10.00% = 1000, R = 10,000). Every derived amount is one exact fraction rounded once, half away
from zero:
    PVt  = round(Ft x R^t / (R + w)^t)                      t = 1, 2, 3
    TV   = round(F3 x (R + g) / (w - g))
    PVTV = round(F3 x (R + g) x R^3 / ((w - g) x (R + w)^3))   from the exact TV, not the rounded TV
    PVF  = PV1 + PV2 + PV3 ; E = PVF + PVTV ; Q = E - ND
The whole-set rule w > g is judged only when every field is valid.
Run (Windows): set PYTHONIOENCODING=utf-8, then
    cmd /c "python recompute-fama73.py > recompute-fama73.out.txt"
The output is written as UTF-8 bytes with LF line endings.
The D990 templates below are the book's "论断清单", "中英教学段" and "演示回答" text.
"""

import random
import re
import sys
from fractions import Fraction

F_MAX = 99_999_999  # 999,999.99 in cents
ND_MAX = 99_999_999_999  # 999,999,999.99 in cents
R = 10_000  # 100.00% in hundredths of a percent
G_MAX = 5_000  # 50.00%
TV_MAX = F_MAX * (R + G_MAX)  # w - g >= 1 bp: 1,499,999,985,000 cents
ANSWER_LIMIT = 1200
KEYS = ("fcf1", "fcf2", "fcf3", "wacc", "growthRate", "netDebt")
NUMBER = re.compile(r"^-?\d+(?:\.\d{1,2})?$")


def round_div(num, den):
    """num / den rounded half away from zero (den > 0)."""
    sign = -1 if num < 0 else 1
    q, r = divmod(abs(num), den)
    if 2 * r >= den:
        q += 1
    return sign * q


def compute(f1, f2, f3, w, g, nd):
    pv = [round_div(f * R ** t, (R + w) ** t) for t, f in ((1, f1), (2, f2), (3, f3))]
    tv = round_div(f3 * (R + g), w - g)
    pvtv = round_div(f3 * (R + g) * R ** 3, (w - g) * (R + w) ** 3)
    pvf = sum(pv)
    e = pvf + pvtv
    q = e - nd
    terminal = "dominant" if pvtv > pvf else "notDominant"
    equity = "positive" if q > 0 else "nonPositive"
    return (*pv, pvf, tv, pvtv, e, q), (terminal, equity)


def exact_e(f1, f2, f3, w, g, nd):
    pv = sum(Fraction(f * R ** t, (R + w) ** t) for t, f in ((1, f1), (2, f2), (3, f3)))
    return pv + Fraction(f3 * (R + g) * R ** 3, (w - g) * (R + w) ** 3)


def fmt(cents):
    sign = "-" if cents < 0 else ""
    whole, part = divmod(abs(cents), 100)
    return f"{sign}{whole:,}.{part:02d}"


def cents(text):
    neg = text.startswith("-")
    whole, _, part = text.lstrip("-").replace(",", "").partition(".")
    value = int(whole) * 100 + int(part.ljust(2, "0"))
    return -value if neg else value


# ---- field rules (book "输入"; precedent MA-29 to MA-31 fields; signed fields per D1280 ①) ----
LOWER = {"fcf1": -F_MAX, "fcf2": -F_MAX, "fcf3": 1, "wacc": 1, "growthRate": 0, "netDebt": -ND_MAX}
UPPER = {"fcf1": F_MAX, "fcf2": F_MAX, "fcf3": F_MAX, "wacc": R, "growthRate": G_MAX, "netDebt": ND_MAX}


def field(key, raw):
    if raw is None or raw.strip() == "":
        return "required", None
    text = raw.strip()
    if len(text) > 20 or not NUMBER.match(text):
        return "invalid", None
    value = cents(text)
    if value < LOWER[key] or value > UPPER[key]:
        return "out_of_range", None
    return None, value


def validate(form):
    """'400' for a wrong key set; field issues in Tab order; then the whole-set rule; else 'valid'."""
    if set(form) != set(KEYS):
        return "400"
    checked = {key: field(key, form[key]) for key in KEYS}
    issues = [f"{key}:{checked[key][0]}" for key in KEYS if checked[key][0]]
    if issues:
        return ",".join(issues)
    if checked["wacc"][1] <= checked["growthRate"][1]:
        return "rule:growth_not_below_wacc"
    return "valid"


# ---- sample, contrast and width cases (book "样例 MA-32", "对照用例") ----
SAMPLE = dict(f1=cents("600"), f2=cents("700"), f3=cents("800"), w=1000, g=500, nd=cents("3000"))


def case(**changes):
    out = dict(SAMPLE)
    out.update(changes)
    return out


# rows: PV1 / PV2 / PV3 / PVF / TV / PVTV / E / Q
CASES = [
    ("MA-32", SAMPLE,
     ("545.45", "578.51", "601.05", "1,725.01", "16,800.00", "12,622.09", "14,347.10", "11,347.10"),
     ("dominant", "positive")),
    ("a w=30 g=0", case(w=3000, g=0),
     ("461.54", "414.20", "364.13", "1,239.87", "2,666.67", "1,213.78", "2,453.65", "-546.35"),
     ("notDominant", "nonPositive")),
    ("b ND=20000", case(nd=cents("20000")),
     ("545.45", "578.51", "601.05", "1,725.01", "16,800.00", "12,622.09", "14,347.10", "-5,652.90"),
     ("dominant", "nonPositive")),
    ("c w=30 g=0 ND=-500", case(w=3000, g=0, nd=cents("-500")),
     ("461.54", "414.20", "364.13", "1,239.87", "2,666.67", "1,213.78", "2,453.65", "2,953.65"),
     ("notDominant", "positive")),
    ("d ND=E", case(nd=cents("14347.10")),
     ("545.45", "578.51", "601.05", "1,725.01", "16,800.00", "12,622.09", "14,347.10", "0.00"),
     ("dominant", "nonPositive")),
    ("e F1<0", case(f1=cents("-500"), f2=cents("200")),
     ("-454.55", "165.29", "601.05", "311.79", "16,800.00", "12,622.09", "12,933.88", "9,933.88"),
     ("dominant", "positive")),
]
# t1 / t2 / w1 / w2 are found by main() and printed; the book quotes the printed rows.

FORM = {"fcf1": "600", "fcf2": "700", "fcf3": "800", "wacc": "10", "growthRate": "5", "netDebt": "3000"}


def form(**changes):
    out = dict(FORM)
    out.update(changes)
    return out


N_CASES = [
    ("n1 F1 blank", form(fcf1=""), "fcf1:required"),
    ("n1 ND blank", form(netDebt=""), "netDebt:required"),
    ("n2 F1 = -1000000", form(fcf1="-1000000"), "fcf1:out_of_range"),
    ("n2' F1 = -999999.99", form(fcf1="-999999.99"), "valid"),
    ("n2' F2 = 0", form(fcf2="0"), "valid"),
    ("n2 F3 = 0", form(fcf3="0"), "fcf3:out_of_range"),
    ("n2 F3 = -1", form(fcf3="-1"), "fcf3:out_of_range"),
    ("n2 F3 = 1000000", form(fcf3="1000000"), "fcf3:out_of_range"),
    ("n2 w = 0", form(wacc="0"), "wacc:out_of_range"),
    ("n2 w = 100.01", form(wacc="100.01"), "wacc:out_of_range"),
    ("n2 g = -0.01", form(growthRate="-0.01"), "growthRate:out_of_range"),
    ("n2' g = -0 reads as 0", form(growthRate="-0"), "valid"),
    ("n2 g = 50.01", form(growthRate="50.01"), "growthRate:out_of_range"),
    ("n2' ND = -999999999.99", form(netDebt="-999999999.99"), "valid"),
    ("n2 ND = 1000000000", form(netDebt="1000000000"), "netDebt:out_of_range"),
    ("n3 F1 = 600.001", form(fcf1="600.001"), "fcf1:invalid"),
    ("n3 w = 10%", form(wacc="10%"), "wacc:invalid"),
    ("n3 F1 = --1", form(fcf1="--1"), "fcf1:invalid"),
    ("n3 21 characters", form(netDebt="1" * 21), "netDebt:invalid"),
    ("trim before length", form(netDebt=" " * 5 + "3000" + " " * 15), "valid"),
    ("n4 w = g", form(growthRate="10"), "rule:growth_not_below_wacc"),
    ("n4 w < g", form(growthRate="12"), "rule:growth_not_below_wacc"),
    ("n4' w < g, ND blank", form(growthRate="12", netDebt=""), "netDebt:required"),
    ("n4'' w = 50.01, g = 50", form(growthRate="50", wacc="50.01"), "valid"),
    ("n3' extra key", dict(FORM, extra="1"), "400"),
    ("n3' missing key", {k: v for k, v in FORM.items() if k != "netDebt"}, "400"),
    ("n3' with result", dict(FORM, result="{}"), "400"),
]

# ---- D990 templates (book "论断清单", "中英教学段", "演示回答") ----
CLAIMS = {
    "zh": {
        "dominant": "终值现值 {PVTV} 高于预测期现金流量现值合计 {PVF}，企业价值主要来自预测期以后。",
        "notDominant": "终值现值 {PVTV} 不高于预测期现金流量现值合计 {PVF}，企业价值主要不是来自预测期以后。",
        "positive": "企业实体价值 {E} 减去净债务 {ND}，股权价值为 {Q}。",
        "nonPositive": "企业实体价值 {E} 减去净债务 {ND}，股权价值为 {Q}，不大于零，按本页口径股权没有价值。",
    },
    "en": {
        "dominant": "The terminal value's present value of {PVTV} is above the {PVF} total present value of the forecast years, so most of the value comes after them.",
        "notDominant": "The terminal value's present value of {PVTV} is not above the {PVF} total present value of the forecast years, so most of the value does not come after them.",
        "positive": "The entity value of {E} less net debt of {ND} gives an equity value of {Q}.",
        "nonPositive": "The entity value of {E} less net debt of {ND} gives an equity value of {Q}; at zero or below, the equity has no value on this page's basis.",
    },
}
TEACHING = {
    "zh": ["企业实体价值等于预测期各年实体现金流量和预测期末终值按加权平均资本成本折成的现值之和。",
           "预测期以后现金流量按固定比率永续增长且增长率低于资本成本时，终值等于第 3 年现金流量乘以一加增长率，再除以资本成本与增长率之差。",
           "股权价值等于企业实体价值减去净债务。"],
    "en": ["Entity value is the present value, at the weighted average cost of capital, of each forecast year's free cash flow plus the terminal value.",
           "When later cash flows grow at a constant rate below the cost of capital, the terminal value is the third year's cash flow times one plus the growth rate, divided by the cost of capital less the growth rate.",
           "Equity value is the entity value less net debt."],
}
# Opening sentence and PRINCIPLES frame: same as MA-31 (FAMA-72-evidence/recompute-fama72.py OPENING, PRINCIPLES).
OPENING = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
           "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "第 1 至 3 年实体现金流量 {F1}、{F2}、{F3}，加权平均资本成本 {w}%，永续增长率 {g}%，净债务 {ND}。",
         "en": "Free cash flow for years 1 to 3 {F1}, {F2} and {F3}, weighted average cost of capital {w}%, perpetual growth rate {g}%, net debt {ND}."}
DETAIL = {"zh": "各年现值 {PV1}、{PV2}、{PV3}，终值 {TV}。",
          "en": "Present values by year {PV1}, {PV2} and {PV3}; terminal value {TV}."}
PRINCIPLES = {"zh": "管理会计原理：" + "".join(TEACHING["zh"]) + "本页只计算，不记账。",
              "en": "Management accounting principles: " + " ".join(TEACHING["en"]) + " Nothing is posted."}
SEP = {"zh": "", "en": " "}
TERMINAL = ("dominant", "notDominant")
EQUITY = ("positive", "nonPositive")


def answer(language, terminal, equity, v, teaching):
    body = SEP[language].join([
        FACTS[language].format(**v),
        CLAIMS[language][terminal].format(**v),
        CLAIMS[language][equity].format(**v),
        DETAIL[language].format(**v),
    ])
    text = OPENING[language] + SEP[language] + body
    return f"{text}\n\n{PRINCIPLES[language]}" if teaching else text


def figures(f1, f2, f3, w, g, nd, rows):
    pv1, pv2, pv3, pvf, tv, pvtv, e, q = rows
    return {"F1": fmt(f1), "F2": fmt(f2), "F3": fmt(f3), "w": fmt(w), "g": fmt(g), "ND": fmt(nd),
            "PV1": fmt(pv1), "PV2": fmt(pv2), "PV3": fmt(pv3), "PVF": fmt(pvf), "TV": fmt(tv),
            "PVTV": fmt(pvtv), "E": fmt(e), "Q": fmt(q)}


# Structural intervals (book "D990 结构上界"): |PVt| <= |Ft|; 0 <= PVTV <= TV <= TV_MAX.
E_MAX = 3 * F_MAX + TV_MAX
E_MIN = -2 * F_MAX
BOUNDS = {"PVF": (E_MIN, 3 * F_MAX), "E": (E_MIN, E_MAX), "Q": (E_MIN - ND_MAX, E_MAX + ND_MAX)}


def wider(low, high):
    return max((fmt(low), fmt(high)), key=len)


def widest():
    """Widest legal text per placeholder, each at its own structural widest."""
    neg = fmt(-F_MAX)  # -999,999.99: 11 characters
    return {"F1": neg, "F2": neg, "F3": fmt(F_MAX), "w": "100.00", "g": "50.00", "ND": fmt(-ND_MAX),
            "PV1": neg, "PV2": neg, "PV3": fmt(F_MAX), "TV": fmt(TV_MAX), "PVTV": fmt(TV_MAX),
            **{k: wider(*b) for k, b in BOUNDS.items()}}


def main():
    out = []
    say = out.append
    ok = True

    say("== MA-32 sample and contrast cases (PV1 / PV2 / PV3 / PVF / TV / PVTV / E / Q ; terminal ; equity) ==")
    for name, c, want_rows, want_claims in CASES:
        rows, claims = compute(**c)
        got = tuple(fmt(x) for x in rows)
        match = got == want_rows and claims == want_claims
        ok &= match
        say(f"{name:19} {' / '.join(got)} ; {claims[0]} ; {claims[1]}  {'OK' if match else 'MISMATCH'}")
        e_gap = abs(Fraction(rows[6]) - exact_e(**c))
        say(f"{'':19} |E - exact E| = {float(e_gap):.4f} cents")

    say("")
    say("== t: PVTV from the exact TV vs from the rounded TV (search over F3, w = 10%, g = 4%) ==")
    t1 = None
    for f3 in range(1, 10_000):
        c = case(f3=f3, g=400)
        rows, _ = compute(**c)
        tv, pvtv = rows[4], rows[5]
        from_rounded = round_div(tv * R ** 3, (R + c["w"]) ** 3)
        if from_rounded != pvtv:
            t1 = (c, rows, from_rounded)
            break
    ok &= t1 is not None
    c, rows, from_rounded = t1
    say(f"t1 F3={fmt(c['f3'])}: TV {fmt(rows[4])}, PVTV {fmt(rows[5])} (from the rounded TV it would be {fmt(from_rounded)})")

    say("")
    say("== t2: a half-cent PV rounds away from zero on both signs ==")
    t2 = next((w, f) for w in range(1, R + 1) for f in range(1, 1_000)
              if (2 * f * R) % (R + w) == 0 and (2 * f * R // (R + w)) % 2 == 1)
    w, f = t2
    for f in (f, -f):
        say(f"t2 w={fmt(w)}% F1={fmt(f)}: exact PV1 = {Fraction(f * R, R + w)} cents -> {fmt(round_div(f * R, R + w))}")

    say("")
    say("== widths (book \"宽度\") ==")
    w1 = dict(f1=F_MAX, f2=F_MAX, f3=F_MAX, w=1, g=0, nd=-ND_MAX)  # largest E and Q
    w2 = dict(f1=-F_MAX, f2=-F_MAX, f3=1, w=1, g=0, nd=ND_MAX)  # smallest Q
    w3 = dict(f1=F_MAX, f2=F_MAX, f3=F_MAX, w=G_MAX + 1, g=G_MAX, nd=0)  # largest TV
    for name, c in (("w1", w1), ("w2", w2), ("w3", w3)):
        rows, claims = compute(**c)
        texts = [fmt(x) for x in rows]
        say(f"{name} {' / '.join(texts)} ; {claims[0]} ; {claims[1]}")
        say(f"{'':3}widest {max(len(t) for t in texts)} characters")
        ok &= max(len(t) for t in texts) <= 17
    ok &= fmt(compute(**w3)[0][4]) == fmt(TV_MAX)
    for key, bound in BOUNDS.items():
        say(f"structural {key:4} {fmt(bound[0])} to {fmt(bound[1])}: widest {len(wider(*bound))} characters")
        ok &= len(wider(*bound)) <= 17

    say("")
    say("== n-cases (field rules, whole-set rule, strict keys) ==")
    for name, f, want in N_CASES:
        got = validate(f)
        match = got == want
        ok &= match
        say(f"{name:26} {got}  {'OK' if match else 'MISMATCH'}")

    say("")
    say("== random: random.Random(73), 100,000 valid sets ==")
    rng = random.Random(73)
    cells = {(a, b): 0 for a in TERMINAL for b in EQUITY}
    out_of_bounds, wide, from_rounded_tv, max_gap = 0, 0, 0, Fraction(0)

    def amount(top, signed):
        x = rng.random()
        if x < 0.15:
            v = rng.choice([1, 2, 3, 99, 100, top - 1, top])
        elif x < 0.6:
            v = rng.randint(1, min(top, 10 ** rng.randint(1, 11)))
        else:
            v = rng.randint(1, top)
        if signed and rng.random() < 0.3:
            v = -v
        if signed and rng.random() < 0.05:
            v = 0
        return v

    def growth_rate():
        x = rng.random()
        if x < 0.3:
            return 0
        if x < 0.45:
            return rng.choice([1, 500, G_MAX - 1, G_MAX])
        return rng.randint(0, G_MAX)

    def wacc(g):
        x = rng.random()
        if x < 0.15:
            return g + 1
        if x < 0.25:
            return R
        return rng.randint(g + 1, R)

    for _ in range(100_000):
        f1, f2, f3 = amount(F_MAX, True), amount(F_MAX, True), amount(F_MAX, False)
        g = growth_rate()
        w = wacc(g)
        nd = amount(ND_MAX, True)
        if rng.random() < 0.15:
            e = compute(f1, f2, f3, w, g, 0)[0][6]
            if abs(e) <= ND_MAX:
                nd = e  # steer toward Q = 0 so the boundary is witnessed
        c = dict(f1=f1, f2=f2, f3=f3, w=w, g=g, nd=nd)
        rows, claims = compute(**c)
        pv1, pv2, pv3, pvf, tv, pvtv, e, q = rows
        if not (0 <= pvtv <= tv <= TV_MAX and all(lo <= x <= hi for x, (lo, hi) in zip((pvf, e, q), BOUNDS.values())) and pvf == pv1 + pv2 + pv3 and e == pvf + pvtv and q == e - nd):
            out_of_bounds += 1
        if max(len(fmt(x)) for x in rows) > 17:
            wide += 1
        if round_div(tv * R ** 3, (R + w) ** 3) != pvtv:
            from_rounded_tv += 1
        max_gap = max(max_gap, abs(Fraction(e) - exact_e(**c)))
        cells[claims] += 1
    say(f"rows out of bounds: {out_of_bounds}")
    say(f"rows wider than 17 characters: {wide}")
    say(f"max |E - exact E|: {float(max_gap):.4f} cents (bound 2)")
    for (a, b), count in cells.items():
        say(f"cell {a:11} x {b:11}: {count}")
    ok &= out_of_bounds == 0 and wide == 0 and max_gap <= 2 and all(count > 0 for count in cells.values())
    say(f"cells witnessed: {sum(count > 0 for count in cells.values())} / 4")
    say(f"PVTV from the rounded TV would differ: {from_rounded_tv} sets")

    say("")
    say("== D990 structural upper bound (4 branches x widest placeholders) ==")
    for language in ("zh", "en"):
        for teaching in (False, True):
            lengths = {k: len(answer(language, k[0], k[1], widest(), teaching)) for k in cells}
            branch = max(lengths, key=lengths.get)
            got = lengths[branch]
            ok &= got <= ANSWER_LIMIT
            label = language + ("+principles" if teaching else "")
            say(f"{label:14} {got} (widest {branch[0]} x {branch[1]}; limit {ANSWER_LIMIT}, margin {ANSWER_LIMIT - got})")
    rows, sample_claims = compute(**SAMPLE)
    v = figures(**SAMPLE, rows=rows)
    for language in ("zh", "en"):
        text = answer(language, *sample_claims, v, True)
        say(f"sample {language}+principles length: {len(text)}")
        say(text.replace("\n\n", " | "))

    say("")
    say("ALL MATCH" if ok else "SOME MISMATCH")
    sys.stdout.buffer.write(("\n".join(out) + "\n").encode("utf-8"))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
