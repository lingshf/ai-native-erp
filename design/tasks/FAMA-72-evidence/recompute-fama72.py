"""FAMA-72 (MA-31) independent recompute: share valuation with constant dividend growth (g = 0 included).

Standard library only. Amounts are integer cents; rates are integer hundredths of a percent
(5.00% = 500, R = 10,000). Every derived amount is one exact fraction rounded once, half away
from zero: D1 = round(D0 x (1 + g)); V = round(D0 x (1 + g) / (rs - g)), computed from D0, not
from the rounded D1; D = V - P. The whole-set rule rs > g is judged only when every field is valid.
Run (Windows): set PYTHONIOENCODING=utf-8, then
    cmd /c "python recompute-fama72.py > recompute-fama72.out.txt"
The output is written as UTF-8 bytes with LF line endings.
The D990 templates below are the book's "论断清单", "中英教学段" and "演示回答" text.
"""

import random
import re
import sys

D_MAX = 99_999_999  # 999,999.99 in cents
P_MAX = 99_999_999_999  # 999,999,999.99 in cents
R = 10_000  # 100.00% in hundredths of a percent
G_MAX = 5_000  # 50.00%
V_MAX = D_MAX * (R + G_MAX)  # rs - g >= 1 bp: 1,499,999,985,000 cents
ANSWER_LIMIT = 1200
KEYS = ("dividend", "growthRate", "requiredReturn", "price")
NUMBER = re.compile(r"^-?\d+(?:\.\d{1,2})?$")


def round_div(num, den):
    """num / den rounded half away from zero (den > 0)."""
    sign = -1 if num < 0 else 1
    q, r = divmod(abs(num), den)
    if 2 * r >= den:
        q += 1
    return sign * q


def compute(d0, g, rs, p):
    d1 = round_div(d0 * (R + g), R)
    # V = D1 / (rs - g) with the exact D1 = D0 x (1 + g): one fraction over (rs - g), rounded once.
    v = round_div(d0 * (R + g), rs - g)
    growth = "zero" if g == 0 else "constant"
    decision = "worth" if v > p else "notWorth" if v < p else "equal"
    return (d1, v, v - p), (growth, decision)


def fmt(cents):
    sign = "-" if cents < 0 else ""
    whole, part = divmod(abs(cents), 100)
    return f"{sign}{whole:,}.{part:02d}"


def cents(text):
    whole, _, part = text.replace(",", "").partition(".")
    return int(whole) * 100 + int(part.ljust(2, "0"))


# ---- field rules (book "输入"; precedent MA-29 / MA-30 fields) ----
LOWER = {"dividend": 1, "growthRate": 0, "requiredReturn": 1, "price": 1}
UPPER = {"dividend": D_MAX, "growthRate": G_MAX, "requiredReturn": R, "price": P_MAX}


def field(key, raw):
    if raw is None or raw.strip() == "":
        return "required", None
    text = raw.strip()
    if len(text) > 20 or not NUMBER.match(text):
        return "invalid", None
    value = cents(text.lstrip("-"))
    if text.startswith("-") and value != 0:
        return "out_of_range", None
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
    if checked["requiredReturn"][1] <= checked["growthRate"][1]:
        return "rule:growth_not_below_return"
    return "valid"


# ---- sample, contrast and width cases (book "样例 MA-31", "对照用例") ----
SAMPLE = dict(d0=cents("2"), g=500, rs=1000, p=cents("40"))


def case(**changes):
    out = dict(SAMPLE)
    out.update(changes)
    return out


CASES = [
    ("MA-31", SAMPLE, ("2.10", "42.00", "2.00"), ("constant", "worth")),
    ("a g=0", case(g=0), ("2.00", "20.00", "-20.00"), ("zero", "notWorth")),
    ("b P=V", case(p=cents("42")), ("2.10", "42.00", "0.00"), ("constant", "equal")),
    ("c g=0 P=V", case(g=0, p=cents("20")), ("2.00", "20.00", "0.00"), ("zero", "equal")),
    ("d g=0 P<V", case(g=0, p=cents("15")), ("2.00", "20.00", "5.00"), ("zero", "worth")),
    ("e rs=12", case(rs=1200), ("2.10", "30.00", "-10.00"), ("constant", "notWorth")),
    ("f rs-g=1bp", case(g=999), ("2.20", "21,998.00", "21,958.00"), ("constant", "worth")),
    # t1: D1 is exactly half a cent and rounds up; V uses the exact D1 (150.00, not 0.02 / 0.01% = 200.00).
    ("t1", dict(d0=1, g=G_MAX, rs=G_MAX + 1, p=1), ("0.02", "150.00", "149.99"), ("constant", "worth")),
    # t2: V is exactly 2.5 cents and rounds up.
    ("t2", dict(d0=1, g=0, rs=4000, p=3), ("0.01", "0.03", "0.00"), ("zero", "equal")),
    ("w1", dict(d0=D_MAX, g=G_MAX, rs=G_MAX + 1, p=1), ("1,499,999.99", "14,999,999,850.00", "14,999,999,849.99"), ("constant", "worth")),
    ("w2", dict(d0=1, g=0, rs=R, p=P_MAX), ("0.01", "0.01", "-999,999,999.98"), ("zero", "notWorth")),
]

FORM = {"dividend": "2", "growthRate": "5", "requiredReturn": "10", "price": "40"}


def form(**changes):
    out = dict(FORM)
    out.update(changes)
    return out


N_CASES = [
    ("n1 D0 blank", form(dividend=""), "dividend:required"),
    ("n2 D0 = 0", form(dividend="0"), "dividend:out_of_range"),
    ("n2 D0 = 1000000", form(dividend="1000000"), "dividend:out_of_range"),
    ("n2 g = -0.01", form(growthRate="-0.01"), "growthRate:out_of_range"),
    ("n2 g = 50.01", form(growthRate="50.01"), "growthRate:out_of_range"),
    ("n2' g = -0 reads as 0", form(growthRate="-0"), "valid"),
    ("n2 rs = 0", form(requiredReturn="0"), "requiredReturn:out_of_range"),
    ("n2 rs = 100.01", form(requiredReturn="100.01"), "requiredReturn:out_of_range"),
    ("n2 P = 0", form(price="0"), "price:out_of_range"),
    ("n3 D0 = 2.001", form(dividend="2.001"), "dividend:invalid"),
    ("n3 g = 5%", form(growthRate="5%"), "growthRate:invalid"),
    ("n3 21 characters", form(price="1" * 21), "price:invalid"),
    ("trim before length", form(price=" " * 5 + "40" + " " * 15), "valid"),
    ("n4 rs = g", form(growthRate="10"), "rule:growth_not_below_return"),
    ("n4 rs < g", form(growthRate="12"), "rule:growth_not_below_return"),
    ("n4' rs < g, P blank", form(growthRate="12", price=""), "price:required"),
    ("n4'' rs = 50.01, g = 50", form(growthRate="50", requiredReturn="50.01"), "valid"),
    ("n3' extra key", dict(FORM, extra="1"), "400"),
    ("n3' missing key", {k: v for k, v in FORM.items() if k != "price"}, "400"),
    ("n3' with result", dict(FORM, result="{}"), "400"),
]

# ---- D990 templates (book "论断清单", "中英教学段", "演示回答") ----
CLAIMS = {
    "zh": {
        "zero": "股利不增长，按零增长模型，股票价值 {V} 等于每年股利除以必要报酬率 {rs}%。",
        "constant": "股利每年按 {g}% 固定增长，按固定增长模型，股票价值 {V} 等于下一年股利除以必要报酬率 {rs}% 与增长率之差。",
        "worth": "股票价值比市场价格 {P} 高 {D}，按本页口径值得购买。",
        "notWorth": "股票价值比市场价格 {P} 低 {D}，按本页口径不值得购买。",
        "equal": "股票价值等于市场价格 {P}，按本页口径买与不买无差别。",
    },
    "en": {
        "zero": "Dividends do not grow, so under the zero-growth model the share's value of {V} is the yearly dividend divided by the required return of {rs}%.",
        "constant": "Dividends grow at {g}% a year, so under the constant-growth model the share's value of {V} is next year's dividend divided by the required return of {rs}% less the growth rate.",
        "worth": "The value is {D} above the market price of {P}, so on this page's basis the share is worth buying.",
        "notWorth": "The value is {D} below the market price of {P}, so on this page's basis the share is not worth buying.",
        "equal": "The value equals the market price of {P}, so on this page's basis buying makes no difference.",
    },
}
TEACHING = {
    "zh": ["股票价值等于未来各年股利按必要报酬率折成的现值之和。",
           "股利每年按固定比率增长且增长率低于必要报酬率时，股票价值等于下一年股利除以两者之差；增长率为零时，等于每年股利除以必要报酬率。",
           "股票价值高于市场价格时值得购买，低于市场价格时不值得购买。"],
    "en": ["A share's value is the present value, at the required return, of all its future dividends.",
           "When dividends grow at a constant rate below the required return, the value is next year's dividend divided by the difference; with zero growth it is the yearly dividend divided by the required return.",
           "The share is worth buying when its value is above the market price, and not when it is below."],
}
# Opening sentence and PRINCIPLES frame: same as MA-30 (FAMA-71-evidence/recompute-fama71.py:171, :178).
OPENING = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
           "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "最近一期每股股利 {D0}，股利增长率 {g}%，必要报酬率 {rs}%，市场价格 {P}。",
         "en": "Latest dividend per share {D0}, dividend growth rate {g}%, required return {rs}%, market price {P}."}
DETAIL = {"zh": "预计下一年每股股利 {D1}。",
          "en": "Expected dividend per share next year {D1}."}
PRINCIPLES = {"zh": "管理会计原理：" + "".join(TEACHING["zh"]) + "本页只计算，不记账。",
              "en": "Management accounting principles: " + " ".join(TEACHING["en"]) + " Nothing is posted."}
SEP = {"zh": "", "en": " "}
GROWTH = ("zero", "constant")
DECISION = ("worth", "notWorth", "equal")


def answer(language, growth, decision, v, teaching):
    body = SEP[language].join([
        FACTS[language].format(**v),
        CLAIMS[language][growth].format(**v),
        CLAIMS[language][decision].format(**v),
        DETAIL[language].format(**v),
    ])
    text = OPENING[language] + SEP[language] + body
    return f"{text}\n\n{PRINCIPLES[language]}" if teaching else text


def widest():
    """Widest legal value per placeholder (book "D990 结构上界")."""
    value = fmt(V_MAX)  # 17 characters
    return {"D0": fmt(D_MAX), "g": "50.00", "rs": "100.00", "P": fmt(P_MAX),
            "D1": fmt(round_div(D_MAX * (R + G_MAX), R)), "V": value, "D": value}


def main():
    out = []
    say = out.append
    ok = True

    say("== MA-31 sample and contrast cases (D1 / V / V-P ; growth ; decision) ==")
    for name, c, want_rows, want_claims in CASES:
        rows, claims = compute(**c)
        got = tuple(fmt(x) for x in rows)
        match = got == want_rows and claims == want_claims
        ok &= match
        say(f"{name:11} {' / '.join(got)} ; {claims[0]} ; {claims[1]}  {'OK' if match else 'MISMATCH'}")
    w1 = next(c for n, c, _, _ in CASES if n == "w1")
    say(f"w1 V width: {len(fmt(compute(**w1)[0][1]))} characters (V_MAX {fmt(V_MAX)})")
    t1 = next(c for n, c, _, _ in CASES if n == "t1")
    d1 = compute(**t1)[0][0]
    say(f"t1 V from the rounded D1 would be {fmt(round_div(d1 * R, t1['rs'] - t1['g']))} (this page: exact D1)")

    say("")
    say("== n-cases (field rules, whole-set rule, strict keys) ==")
    for name, f, want in N_CASES:
        got = validate(f)
        match = got == want
        ok &= match
        say(f"{name:26} {got}  {'OK' if match else 'MISMATCH'}")

    say("")
    say("== random: random.Random(72), 100,000 valid sets ==")
    rng = random.Random(72)
    cells = {(a, b): 0 for a in GROWTH for b in DECISION}
    out_of_bounds, from_rounded_d1, below_d0 = 0, 0, 0

    def amount(top):
        x = rng.random()
        if x < 0.15:
            return rng.choice([1, 2, 3, 99, 100, top - 1, top])
        if x < 0.6:
            return rng.randint(1, min(top, 10 ** rng.randint(1, 11)))
        return rng.randint(1, top)

    def growth_rate():
        x = rng.random()
        if x < 0.3:
            return 0
        if x < 0.45:
            return rng.choice([1, 500, G_MAX - 1, G_MAX])
        return rng.randint(0, G_MAX)

    def required_return(g):
        x = rng.random()
        if x < 0.15:
            return g + 1
        if x < 0.25:
            return R
        return rng.randint(g + 1, R)

    for _ in range(100_000):
        d0 = amount(D_MAX)
        g = growth_rate()
        rs = required_return(g)
        p = amount(P_MAX)
        if rng.random() < 0.15:
            v = compute(d0, g, rs, p)[0][1]
            if v <= P_MAX:
                p = v  # steer toward V = P so `equal` is witnessed in both rows
        rows, claims = compute(d0, g, rs, p)
        d1, v, d = rows
        if not (d0 <= d1 <= round_div(3 * d0, 2) and 1 <= v <= V_MAX and d == v - p
                and -(P_MAX - 1) <= d <= V_MAX - 1):
            out_of_bounds += 1
        if v < d0:
            below_d0 += 1
        if round_div(d1 * R, rs - g) != v:
            from_rounded_d1 += 1
        cells[claims] += 1
    say(f"rows out of bounds: {out_of_bounds}")
    say(f"V below D0: {below_d0}")
    for (a, b), count in cells.items():
        say(f"cell {a:8} x {b:8}: {count}")
    ok &= out_of_bounds == 0 and below_d0 == 0 and all(count > 0 for count in cells.values())
    say(f"cells witnessed: {sum(count > 0 for count in cells.values())} / 6")
    say(f"V from the rounded D1 would differ: {from_rounded_d1} sets")

    say("")
    say("== D990 structural upper bound (6 branches x widest placeholders) ==")
    expected = {("zh", False): 257, ("zh", True): 394, ("en", False): 578, ("en", True): 1019}
    for (language, teaching), want in expected.items():
        lengths = {k: len(answer(language, k[0], k[1], widest(), teaching)) for k in cells}
        branch = max(lengths, key=lengths.get)
        got = lengths[branch]
        match = got == want and got <= ANSWER_LIMIT
        ok &= match
        label = language + ("+principles" if teaching else "")
        say(f"{label:14} {got} (widest {branch[0]} x {branch[1]}; limit {ANSWER_LIMIT}, margin {ANSWER_LIMIT - got})  {'OK' if match else 'MISMATCH'}")
    rows, sample_claims = compute(**SAMPLE)
    v = {"D0": "2.00", "g": "5.00", "rs": "10.00", "P": "40.00", "D1": fmt(rows[0]),
         "V": fmt(rows[1]), "D": fmt(abs(rows[2]))}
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
