"""FAMA-71 (MA-30) independent recompute: bond valuation (annual coupon, principal at maturity).

Standard library only. Amounts are integer cents; rates are integer hundredths of a percent
(8.00% = 800). Every derived amount is computed as an exact fraction and rounded once, half away
from zero: I = round(M x c); V = round(M x c / (1 + r)^t + M / (1 + r)^n) as one fraction; PVM = round(M / (1 + r)^n); PVI = V - PVM.
Run (Windows): set PYTHONIOENCODING=utf-8, then
    cmd /c "python recompute-fama71.py > recompute-fama71.out.txt"
The output is written as UTF-8 bytes with LF line endings.
The D990 templates below are the book's "论断清单", "中英教学段" and "演示回答" text.
"""

import random
import re
import sys

M_MAX = 99_999_999_999  # 999,999,999.99 in cents
R_MAX = 10_000  # 100.00% in hundredths of a percent
N_MAX = 30
ANSWER_LIMIT = 1200
KEYS = ("faceValue", "couponRate", "discountRate", "years", "price")
NUMBER = re.compile(r"^-?\d+(?:\.\d{1,2})?$")
WHOLE = re.compile(r"^-?\d+$")


def round_div(num, den):
    """num / den rounded half away from zero (den > 0)."""
    sign = -1 if num < 0 else 1
    q, r = divmod(abs(num), den)
    if 2 * r >= den:
        q += 1
    return sign * q


def compute(m, c, r, n, p):
    i = round_div(m * c, R_MAX)
    base, grown = R_MAX, R_MAX + r
    # V = sum_{t=1..n} (M x c) / (1 + r)^t + M / (1 + r)^n, one exact fraction over
    # R_MAX x grown^n, rounded once; the coupon is not rounded first, so c = r gives V = M exactly.
    annuity = sum(base ** t * grown ** (n - t) for t in range(1, n + 1))
    v = round_div(m * c * annuity + m * R_MAX * base ** n, R_MAX * grown ** n)
    pvm = round_div(m * base ** n, grown ** n)
    pvi = v - pvm  # the difference, so the three rows always add up
    pricing = "premium" if v > m else "discount" if v < m else "par"
    decision = "worth" if v > p else "notWorth" if v < p else "equal"
    return (i, pvi, pvm, v, v - p), (pricing, decision)


def fmt(cents):
    sign = "-" if cents < 0 else ""
    whole, part = divmod(abs(cents), 100)
    return f"{sign}{whole:,}.{part:02d}"


def cents(text):
    whole, _, part = text.replace(",", "").partition(".")
    return int(whole) * 100 + int(part.ljust(2, "0"))


# ---- field rules (book "输入"; precedent debt-investment.ts, funding-need-forecast fields) ----
LOWER = {"faceValue": 1, "couponRate": 0, "discountRate": 0, "years": 1, "price": 1}
UPPER = {"faceValue": M_MAX, "couponRate": R_MAX, "discountRate": R_MAX, "years": N_MAX, "price": M_MAX}


def field(key, raw):
    if raw is None or raw.strip() == "":
        return "required", None
    text = raw.strip()
    pattern = WHOLE if key == "years" else NUMBER
    if len(raw) > 20 or not pattern.match(text):
        return "invalid", None
    value = int(text.lstrip("-")) if key == "years" else cents(text.lstrip("-"))
    if text.startswith("-") and value != 0:
        return "out_of_range", None
    if value < LOWER[key] or value > UPPER[key]:
        return "out_of_range", None
    return None, value


def validate(form):
    if set(form) != set(KEYS):
        return "400"
    issues = [f"{key}:{code}" for key in KEYS for code in [field(key, form[key])[0]] if code]
    return ",".join(issues) if issues else "valid"


# ---- sample, contrast and width cases (book "样例 MA-30", "对照用例") ----
SAMPLE = dict(m=cents("1000"), c=800, r=1000, n=5, p=cents("920"))


def case(**changes):
    out = dict(SAMPLE)
    out.update(changes)
    return out


CASES = [
    ("MA-30", SAMPLE, ("80.00", "303.26", "620.92", "924.18", "4.18"), ("discount", "worth")),
    ("a par", case(r=800), ("80.00", "319.42", "680.58", "1,000.00", "80.00"), ("par", "worth")),
    ("b prem", case(r=600, p=cents("1100")), ("80.00", "336.99", "747.26", "1,084.25", "-15.75"), ("premium", "notWorth")),
    ("c eq", case(p=cents("924.18")), ("80.00", "303.26", "620.92", "924.18", "0.00"), ("discount", "equal")),
    ("d r=0", case(r=0), ("80.00", "400.00", "1,000.00", "1,400.00", "480.00"), ("premium", "worth")),
    ("e c=0", case(c=0), ("0.00", "0.00", "620.92", "620.92", "-299.08"), ("discount", "notWorth")),
    ("f n=1", case(n=1), ("80.00", "72.73", "909.09", "981.82", "61.82"), ("discount", "worth")),
    ("g n=30", case(n=30), ("80.00", "754.15", "57.31", "811.46", "-108.54"), ("discount", "notWorth")),
    ("h par=", case(r=800, p=cents("1000")), ("80.00", "319.42", "680.58", "1,000.00", "0.00"), ("par", "equal")),
    ("t1", dict(m=1, c=5000, r=0, n=1, p=1), ("0.01", "0.01", "0.01", "0.02", "0.01"), ("premium", "worth")),
    # t2: c > r, yet V and M differ by under half a cent, so the page says par (book "取整与平价").
    ("t2", dict(m=1, c=100, r=50, n=1, p=1), ("0.00", "0.00", "0.01", "0.01", "0.00"), ("par", "equal")),
    ("t3", dict(m=1, c=10000, r=10000, n=30, p=1), ("0.01", "0.01", "0.00", "0.01", "0.00"), ("par", "equal")),
    ("w1", dict(m=M_MAX, c=R_MAX, r=0, n=N_MAX, p=1), (fmt(M_MAX), "29,999,999,999.70", fmt(M_MAX), "30,999,999,999.69", "30,999,999,999.68"), ("premium", "worth")),
    ("w2", dict(m=1, c=0, r=R_MAX, n=N_MAX, p=M_MAX), ("0.00", "0.00", "0.00", "0.00", "-" + fmt(M_MAX)), ("discount", "notWorth")),
]

FORM = {"faceValue": "1000", "couponRate": "8", "discountRate": "10", "years": "5", "price": "920"}


def form(**changes):
    out = dict(FORM)
    out.update(changes)
    return out


N_CASES = [
    ("n1 M blank", form(faceValue=""), "faceValue:required"),
    ("n2 M = 0", form(faceValue="0"), "faceValue:out_of_range"),
    ("n2 M = 1000000000", form(faceValue="1000000000"), "faceValue:out_of_range"),
    ("n2 c = 100.01", form(couponRate="100.01"), "couponRate:out_of_range"),
    ("n2 r = -0.01", form(discountRate="-0.01"), "discountRate:out_of_range"),
    ("n2 r = -0 reads as 0", form(discountRate="-0"), "valid"),
    ("n2 n = 0", form(years="0"), "years:out_of_range"),
    ("n2 n = 31", form(years="31"), "years:out_of_range"),
    ("n3 n = 5.5", form(years="5.5"), "years:invalid"),
    ("n3 n = 5.0", form(years="5.0"), "years:invalid"),
    ("n2 P = 0", form(price="0"), "price:out_of_range"),
    ("n3 P = 920.001", form(price="920.001"), "price:invalid"),
    ("n3 21 characters", form(price="1" * 21), "price:invalid"),
    ("P above face is valid", form(price="1100"), "valid"),
    ("n3' extra key", dict(FORM, extra="1"), "400"),
    ("n3' missing key", {k: v for k, v in FORM.items() if k != "price"}, "400"),
    ("n3' with result", dict(FORM, result="{}"), "400"),
]

# ---- D990 templates (book "论断清单", "中英教学段", "演示回答") ----
CLAIMS = {
    "zh": {
        "premium": "债券价值 {V} 高于面值 {M}，按溢价估值。",
        "par": "债券价值 {V} 等于面值 {M}，按平价估值。",
        "discount": "债券价值 {V} 低于面值 {M}，按折价估值。",
        "worth": "债券价值比市场价格 {P} 高 {D}，按本页口径值得购买。",
        "notWorth": "债券价值比市场价格 {P} 低 {D}，按本页口径不值得购买。",
        "equal": "债券价值等于市场价格 {P}，按本页口径买与不买无差别。",
    },
    "en": {
        "premium": "The bond's value of {V} is above its face value of {M}, so it is valued at a premium.",
        "par": "The bond's value of {V} equals its face value of {M}, so it is valued at par.",
        "discount": "The bond's value of {V} is below its face value of {M}, so it is valued at a discount.",
        "worth": "The value is {D} above the market price of {P}, so on this page's basis the bond is worth buying.",
        "notWorth": "The value is {D} below the market price of {P}, so on this page's basis the bond is not worth buying.",
        "equal": "The value equals the market price of {P}, so on this page's basis buying makes no difference.",
    },
}
TEACHING = {
    "zh": ["债券价值等于未来各年利息和到期本金按折现率折成的现值之和。",
           "票面利率高于折现率时，债券价值高于面值（溢价）；两者相等时等于面值（平价）；票面利率较低时低于面值（折价）。",
           "债券价值高于市场价格时值得购买，低于市场价格时不值得购买。"],
    "en": ["A bond's value is the present value, at the discount rate, of its yearly interest and of the principal repaid at maturity.",
           "A coupon rate above the discount rate puts the value above face value (a premium); equal rates give par; a lower coupon rate gives a discount.",
           "The bond is worth buying when its value is above the market price, and not when it is below."],
}
# Opening sentence: same as MA-28 and MA-29 (packages/infra/src/demo-ai-dividend-policy.ts:15-18).
OPENING = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
           "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "面值 {M}，票面利率 {c}%，每年付息一次，期限 {n} 年，折现率 {r}%，市场价格 {P}。",
         "en": "Face value {M}, coupon rate {c}% paid once a year, term {n} years, discount rate {r}%, market price {P}."}
DETAIL = {"zh": "每年利息 {I}，利息现值 {PVI}，本金现值 {PVM}。",
          "en": "Annual interest {I}; present value of interest {PVI}; present value of principal {PVM}."}
# Principles paragraph as in demo-ai-dividend-policy.ts:53-56; joined after "\n\n" (demo-ai-interpret.ts:221).
PRINCIPLES = {"zh": "管理会计原理：" + "".join(TEACHING["zh"]) + "本页只计算，不记账。",
              "en": "Management accounting principles: " + " ".join(TEACHING["en"]) + " Nothing is posted."}
SEP = {"zh": "", "en": " "}
PRICING = ("premium", "par", "discount")
DECISION = ("worth", "notWorth", "equal")


def answer(language, pricing, decision, v, teaching):
    body = SEP[language].join([
        FACTS[language].format(**v),
        CLAIMS[language][pricing].format(**v),
        CLAIMS[language][decision].format(**v),
        DETAIL[language].format(**v),
    ])
    text = OPENING[language] + SEP[language] + body
    return f"{text}\n\n{PRINCIPLES[language]}" if teaching else text


def widest():
    """Widest legal value per placeholder (book "D990 结构上界")."""
    amount = fmt(M_MAX)  # 14 characters
    value = "30,999,999,999.69"  # 17 characters: V <= 31 x M_MAX
    return {"M": amount, "c": "100.00", "r": "100.00", "n": "30", "P": amount,
            "I": amount, "PVI": "29,999,999,999.70", "PVM": amount, "V": value, "D": value}


def main():
    out = []
    say = out.append
    ok = True

    say("== MA-30 sample and contrast cases (I / PVI / PVM / V / V-P ; pricing ; decision) ==")
    for name, c, want_rows, want_claims in CASES:
        rows, claims = compute(**c)
        got = tuple(fmt(x) for x in rows)
        match = got == want_rows and claims == want_claims
        ok &= match
        say(f"{name:7} {' / '.join(got)} ; {claims[0]} ; {claims[1]}  {'OK' if match else 'MISMATCH'}")
    w1 = next(c for n, c, _, _ in CASES if n == "w1")
    say(f"w1 V width: {len(fmt(compute(**w1)[0][3]))} characters")
    # Textbook check: with 4-place table factors (P/A,10%,5) = 3.7908 and (P/F,10%,5) = 0.6209.
    say(f"table-factor V for MA-30: {fmt(round_div(8000 * 37908, 10000) + round_div(100000 * 6209, 10000))} (this page: exact factors)")

    say("")
    say("== n-cases (field rules, strict keys) ==")
    for name, f, want in N_CASES:
        got = validate(f)
        match = got == want
        ok &= match
        say(f"{name:28} {got}  {'OK' if match else 'MISMATCH'}")

    say("")
    say("== random: random.Random(71), 100,000 valid sets ==")
    rng = random.Random(71)
    cells = {(a, b): 0 for a in PRICING for b in DECISION}
    out_of_bounds, rule_breaks, rule_break_max_m, reversed_ = 0, 0, 0, 0
    edge_amounts = [1, 2, 3, 99, 100, M_MAX - 1, M_MAX]

    def amount():
        x = rng.random()
        if x < 0.15:
            return rng.choice(edge_amounts)
        if x < 0.6:
            return rng.randint(1, 10 ** rng.randint(1, 11))
        return rng.randint(1, M_MAX)

    def rate():
        if rng.random() < 0.2:
            return rng.choice([0, 1, 500, 800, 1000, 9999, R_MAX])
        return rng.randint(0, R_MAX)

    for _ in range(100_000):
        m, c, n = amount(), rate(), rng.randint(1, N_MAX)
        r = c if rng.random() < 0.15 else rate()
        p = amount()
        rows, _ = compute(m, c, r, n, p)
        if rng.random() < 0.15 and 1 <= rows[3] <= M_MAX:
            p = rows[3]  # steer toward V = P so `equal` is witnessed in every row
        rows, claims = compute(m, c, r, n, p)
        i, pvi, pvm, v, d = rows
        if not (0 <= i <= m and 0 <= pvi <= n * m * c // R_MAX + 1 and 0 <= pvm <= m and v == pvi + pvm
                and 0 <= v <= 31 * M_MAX and d == v - p and abs(d) <= 31 * M_MAX - 1):
            out_of_bounds += 1
        textbook = "premium" if c > r else "discount" if c < r else "par"
        if textbook != claims[0]:
            # Only a tie is allowed: c != r, but V and M differ by less than half a cent.
            if claims[0] != "par":
                reversed_ += 1
            rule_breaks += 1
            rule_break_max_m = max(rule_break_max_m, m)
        cells[claims] += 1
    say(f"rows out of bounds: {out_of_bounds}")
    for (a, b), count in cells.items():
        say(f"cell {a:8} x {b:8}: {count}")
    ok &= out_of_bounds == 0 and reversed_ == 0 and all(count > 0 for count in cells.values())
    say(f"cells witnessed: {sum(count > 0 for count in cells.values())} / 9")
    say(f"pricing differs from the coupon-vs-discount-rate rule: {rule_breaks} sets (all par ties; reversed: {reversed_}), largest face value {fmt(rule_break_max_m)}")

    say("")
    say("== D990 structural upper bound (9 branches x widest placeholders) ==")
    expected = {("zh", False): 278, ("zh", True): 409, ("en", False): 573, ("en", True): 986}
    for (language, teaching), want in expected.items():
        lengths = {k: len(answer(language, k[0], k[1], widest(), teaching)) for k in cells}
        branch = max(lengths, key=lengths.get)
        got = lengths[branch]
        match = got == want and got <= ANSWER_LIMIT
        ok &= match
        label = language + ("+principles" if teaching else "")
        say(f"{label:14} {got} (widest {branch[0]} x {branch[1]}; limit {ANSWER_LIMIT}, margin {ANSWER_LIMIT - got})  {'OK' if match else 'MISMATCH'}")
    rows, sample_claims = compute(**SAMPLE)
    v = {"M": "1,000.00", "c": "8.00", "r": "10.00", "n": "5", "P": "920.00", "I": fmt(rows[0]),
         "PVI": fmt(rows[1]), "PVM": fmt(rows[2]), "V": fmt(rows[3]), "D": fmt(abs(rows[4]))}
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
