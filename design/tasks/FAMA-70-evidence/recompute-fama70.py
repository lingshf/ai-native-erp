"""FAMA-70 (MA-29) independent recompute: percentage-of-sales funding need forecast.

Standard library only. Amounts are integer cents; P and d are integer ten-thousandths
(5.00% = 500). Every derived amount is rounded once, half away from zero.
Run (Windows): set PYTHONIOENCODING=utf-8, then
    cmd /c "python recompute-fama70.py > recompute-fama70.out.txt"
The output is written as UTF-8 bytes with LF line endings.
The D990 templates below are the book's "Claim 渲染清单", "中英教学段" and "演示回答" text.
"""

import random
import re
import sys

M = 99_999_999_999  # 999,999,999.99 in cents
P_MAX = 10_000  # 100.00% in ten-thousandths
ANSWER_LIMIT = 1200
KEYS = ("baseSales", "forecastSales", "operatingAssets", "operatingLiabilities",
        "netProfitMargin", "payoutRatio", "financialAssets")
NUMBER = re.compile(r"^-?\d+(?:\.\d{1,2})?$")


def round_div(num, den):
    """num / den rounded half away from zero (den > 0)."""
    sign = -1 if num < 0 else 1
    q, r = divmod(abs(num), den)
    if 2 * r >= den:
        q += 1
    return sign * q


def compute(s0, s1, a0, l0, p, d, f):
    ds = s1 - s0
    da = round_div(a0 * ds, s0)
    dl = round_div(l0 * ds, s0)
    n = da - dl
    re_ = round_div(s1 * p * (P_MAX - d), P_MAX * P_MAX)
    e = n - f - re_
    sales = "increase" if ds > 0 else "decrease" if ds < 0 else "unchanged"
    financing = "need" if e > 0 else "surplus" if e < 0 else "none"
    return (ds, da, dl, n, re_, e), (sales, financing)


def fmt(cents):
    sign = "-" if cents < 0 else ""
    whole, part = divmod(abs(cents), 100)
    return f"{sign}{whole:,}.{part:02d}"


def cents(text):
    whole, _, part = text.replace(",", "").partition(".")
    return int(whole) * 100 + int(part.ljust(2, "0"))


# ---- field rules (book "输入"; precedent dividend-policy-fields.ts) ----
LOWER = {"baseSales": 1, "forecastSales": 1}
UPPER = {"netProfitMargin": 10_000, "payoutRatio": 10_000}  # hundredths of a percent


def field(key, raw):
    if raw is None or raw.strip() == "":
        return "required", None
    text = raw.strip()
    if len(raw) > 20 or not NUMBER.match(text):
        return "invalid", None
    value = cents(text.lstrip("-"))
    if text.startswith("-") and value != 0:
        return "out_of_range", None
    if value < LOWER.get(key, 0) or value > UPPER.get(key, M):
        return "out_of_range", None
    return None, value


def validate(form):
    if set(form) != set(KEYS):
        return "400"
    issues, values = [], {}
    for key in KEYS:
        code, value = field(key, form[key])
        if code:
            issues.append(f"{key}:{code}")
        values[key] = value
    if issues:
        return ",".join(issues)
    if values["forecastSales"] > 2 * values["baseSales"]:
        return "growth_too_large"
    return "valid"


# ---- sample, contrast and width cases (book "样例 MA-29", "对照用例") ----
SAMPLE = dict(s0=cents("10000000"), s1=cents("12000000"), a0=cents("6000000"),
              l0=cents("2000000"), p=500, d=4000, f=cents("100000"))
ZERO = dict(s0=0, s1=0, a0=0, l0=0, p=0, d=0, f=0)


def case(base, **changes):
    out = dict(base)
    out.update(changes)
    return out


CASES = [
    ("MA-29", SAMPLE, ("2,000,000.00", "1,200,000.00", "400,000.00", "800,000.00", "360,000.00", "340,000.00"), ("increase", "need")),
    ("a", case(SAMPLE, p=1000), ("2,000,000.00", "1,200,000.00", "400,000.00", "800,000.00", "720,000.00", "-20,000.00"), ("increase", "surplus")),
    ("b", case(SAMPLE, f=cents("440000")), ("2,000,000.00", "1,200,000.00", "400,000.00", "800,000.00", "360,000.00", "0.00"), ("increase", "none")),
    ("f", case(SAMPLE, d=10000), ("2,000,000.00", "1,200,000.00", "400,000.00", "800,000.00", "0.00", "700,000.00"), ("increase", "need")),
    ("h", case(SAMPLE, s1=cents("20000000")), ("10,000,000.00", "6,000,000.00", "2,000,000.00", "4,000,000.00", "600,000.00", "3,300,000.00"), ("increase", "need")),
    ("c", case(SAMPLE, s1=cents("9000000")), ("-1,000,000.00", "-600,000.00", "-200,000.00", "-400,000.00", "270,000.00", "-770,000.00"), ("decrease", "surplus")),
    ("c2", case(SAMPLE, a0=cents("2000000"), l0=cents("6000000"), s1=cents("9000000"), p=0, f=0), ("-1,000,000.00", "-200,000.00", "-600,000.00", "400,000.00", "0.00", "400,000.00"), ("decrease", "need")),
    ("c3", case(SAMPLE, a0=cents("6000000"), l0=cents("6000000"), s1=cents("9000000"), p=0, f=0), ("-1,000,000.00", "-600,000.00", "-600,000.00", "0.00", "0.00", "0.00"), ("decrease", "none")),
    ("e", case(SAMPLE, s1=cents("10000000")), ("0.00", "0.00", "0.00", "0.00", "300,000.00", "-400,000.00"), ("unchanged", "surplus")),
    ("e2", case(SAMPLE, s1=cents("10000000"), f=0, d=10000), ("0.00",) * 6, ("unchanged", "none")),
    ("d1", case(ZERO, s0=2, s1=3, a0=1), ("0.01", "0.01", "0.00", "0.01", "0.00", "0.01"), ("increase", "need")),
    ("d2", case(ZERO, s0=2, s1=1, a0=1), ("-0.01", "-0.01", "0.00", "-0.01", "0.00", "-0.01"), ("decrease", "surplus")),
    ("d3", case(ZERO, s0=3, s1=4, a0=1), ("0.01", "0.00", "0.00", "0.00", "0.00", "0.00"), ("increase", "none")),
    ("d4", case(ZERO, s0=1, s1=1, p=5000), ("0.00", "0.00", "0.00", "0.00", "0.01", "-0.01"), ("unchanged", "surplus")),
    ("d5", case(ZERO, s0=2, s1=1, l0=1), ("-0.01", "0.00", "-0.01", "0.01", "0.00", "0.01"), ("decrease", "need")),
    ("w1", case(ZERO, s0=1, s1=2, a0=M), ("0.01", fmt(M), "0.00", fmt(M), "0.00", fmt(M)), ("increase", "need")),
    ("w2", dict(s0=49_999_999_999, s1=99_999_999_998, a0=0, l0=M, p=10000, d=0, f=M), ("499,999,999.99", "0.00", fmt(M), fmt(-M), "999,999,999.98", "-2,999,999,999.96"), ("increase", "surplus")),
    ("w3", case(ZERO, s0=M, s1=1, l0=M), ("-999,999,999.98", "0.00", "-999,999,999.98", "999,999,999.98", "0.00", "999,999,999.98"), ("decrease", "need")),
]

FORM = {"baseSales": "10000000", "forecastSales": "12000000", "operatingAssets": "6000000",
        "operatingLiabilities": "2000000", "netProfitMargin": "5", "payoutRatio": "40",
        "financialAssets": "100000"}


def form(**changes):
    out = dict(FORM)
    out.update(changes)
    return out


N_CASES = [
    ("n1 S0 blank", form(baseSales=""), "baseSales:required"),
    ("n2 S0 = 0", form(baseSales="0"), "baseSales:out_of_range"),
    ("n2 F = 1000000000", form(financialAssets="1000000000"), "financialAssets:out_of_range"),
    ("n2 P = 100.01", form(netProfitMargin="100.01"), "netProfitMargin:out_of_range"),
    ("n2 F = -0.01", form(financialAssets="-0.01"), "financialAssets:out_of_range"),
    ("n2 F = -0 reads as 0", form(financialAssets="-0"), "valid"),
    ("n3 A0 = 6000000.001", form(operatingAssets="6000000.001"), "operatingAssets:invalid"),
    ("n3 21 characters", form(operatingAssets="1" * 21), "operatingAssets:invalid"),
    ("n4 S1 = 20000000.01", form(forecastSales="20000000.01"), "growth_too_large"),
    ("h  S1 = 20000000 (exactly 2x)", form(forecastSales="20000000"), "valid"),
    ("n3' extra key", dict(FORM, extra="1"), "400"),
    ("n3' missing key", {k: v for k, v in FORM.items() if k != "financialAssets"}, "400"),
    ("n3' with result", dict(FORM, result="{}"), "400"),
]

# ---- D990 templates (book "Claim 渲染清单", "中英教学段", "演示回答") ----
CLAIMS = {
    "zh": {
        "increase": "预计销售收入比基期增加 {dS}，经营资产与经营负债按销售百分比同比例增加。",
        "decrease": "预计销售收入比基期减少 {dS}，经营资产与经营负债按销售百分比同比例减少。",
        "unchanged": "预计销售收入与基期相同，经营资产与经营负债不变。",
        "need": "融资总需求 {N} 先由可动用的金融资产 {F} 和留存收益增加 {RE} 满足，还需外部融资 {E}。",
        "surplus": "融资总需求 {N} 减去可动用的金融资产 {F} 和留存收益增加 {RE} 后，资金剩余 {E}，无需外部融资。",
        "none": "融资总需求 {N} 恰好由可动用的金融资产 {F} 和留存收益增加 {RE} 满足，外部融资额为 0.00。",
    },
    "en": {
        "increase": "Forecast sales rise by {dS}; operating assets and spontaneous liabilities rise in proportion.",
        "decrease": "Forecast sales fall by {dS}; operating assets and spontaneous liabilities fall in proportion.",
        "unchanged": "Forecast sales equal base sales; operating assets and spontaneous liabilities do not change.",
        "need": "Available financial assets ({F}) and the increase in retained earnings ({RE}) meet part of the total financing need of {N}; {E} must be raised externally.",
        "surplus": "The total financing need of {N}, less available financial assets ({F}) and the increase in retained earnings ({RE}), leaves a surplus of {E}; no external financing is needed.",
        "none": "Available financial assets ({F}) and the increase in retained earnings ({RE}) exactly cover the total financing need of {N}; external financing is 0.00.",
    },
}
TEACHING = {
    "zh": ["销售百分比法假设经营资产和经营负债与销售收入保持稳定的百分比，融资总需求等于净经营资产的增加。",
           "融资总需求先由可动用的金融资产和留存收益增加满足，不足部分才需要外部融资。",
           "留存收益增加等于预计销售收入乘以预计销售净利率，再乘以（1 − 股利支付率）。"],
    "en": ["Percentage of sales: operating assets and spontaneous liabilities keep a stable share of sales, and the total financing need is the rise in net operating assets.",
           "Available financial assets and the increase in retained earnings meet it first; only the rest is raised externally.",
           "Retained earnings rise by forecast sales × net profit margin × (1 − payout ratio)."],
}
# Opening sentence: same as MA-28 (packages/infra/src/demo-ai-dividend-policy.ts:15-18).
OPENING = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
           "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "基期销售收入 {S0}，预计销售收入 {S1}；经营资产 {A0}，经营负债 {L0}；预计销售净利率 {P}%，股利支付率 {d}%，可动用的金融资产 {F}。",
         "en": "Base sales {S0}, forecast sales {S1}; operating assets {A0}, spontaneous liabilities {L0}; net profit margin {P}%, payout ratio {d}%, available financial assets {F}."}
CHANGE = {"zh": "经营资产变动 {dA}，经营负债变动 {dL}。",
          "en": "Operating assets change by {dA}, spontaneous liabilities by {dL}."}
# Principles paragraph as in demo-ai-dividend-policy.ts:53-56; joined after "\n\n" (demo-ai-interpret.ts:221).
PRINCIPLES = {"zh": "管理会计原理：" + "".join(TEACHING["zh"]) + "本页只计算，不记账。",
              "en": "Management accounting principles: " + " ".join(TEACHING["en"]) + " Nothing is posted."}
SEP = {"zh": "", "en": " "}


def answer(language, sales, financing, v, teaching):
    body = SEP[language].join([
        FACTS[language].format(**v),
        CLAIMS[language][sales].format(**v),
        CLAIMS[language][financing].format(**v),
        CHANGE[language].format(**v),
    ])
    text = OPENING[language] + SEP[language] + body
    return f"{text}\n\n{PRINCIPLES[language]}" if teaching else text


def widest(financing):
    """Widest legal value per placeholder (book "D990 结构上界")."""
    amount = fmt(M)  # 14 characters
    signed = "\u2212" + amount  # 15 characters
    return {"S0": amount, "S1": amount, "A0": amount, "L0": amount, "F": amount,
            "P": "100.00", "d": "100.00", "dS": amount, "RE": amount,
            "N": signed if financing == "surplus" else amount,
            "dA": signed, "dL": signed, "E": "2,999,999,999.96"}


def main():
    out = []
    say = out.append
    ok = True

    say("== MA-29 sample and contrast cases (dS / dA / dL / N / RE / E ; sales ; financing) ==")
    for name, c, want_rows, want_claims in CASES:
        rows, claims = compute(**c)
        got = tuple(fmt(x) for x in rows)
        match = got == want_rows and claims == want_claims
        ok &= match
        say(f"{name:6} {' / '.join(got)} ; {claims[0]} ; {claims[1]}  {'OK' if match else 'MISMATCH'}")
    w2 = next(c for n, c, _, _ in CASES if n == "w2")
    say(f"w2 E width: {len(fmt(compute(**w2)[0][5]))} characters")

    say("")
    say("== n-cases (field rules, whole-set rule, strict keys) ==")
    for name, f, want in N_CASES:
        got = validate(f)
        match = got == want
        ok &= match
        say(f"{name:32} {got}  {'OK' if match else 'MISMATCH'}")

    say("")
    say("== random: random.Random(70), 200,000 valid sets ==")
    rng = random.Random(70)
    cells = {(s, fn): 0 for s in ("increase", "decrease", "unchanged") for fn in ("need", "surplus", "none")}
    e_min, e_max, out_of_bounds = 0, 0, 0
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
        if rng.random() < 0.1:
            # Steer toward E = 0 so `none` is witnessed in every reachable row.
            rows, _ = compute(s0, s1, a0, l0, p, d, 0)
            if 0 <= rows[3] - rows[4] <= M:
                f = rows[3] - rows[4]
        rows, claims = compute(s0, s1, a0, l0, p, d, f)
        ds, da, dl, n, re_, e = rows
        if not (abs(ds) <= M and abs(da) <= a0 and abs(dl) <= l0 and abs(n) <= M
                and 0 <= re_ <= M and -2_999_999_999_96 <= e <= M
                and n == da - dl and e == n - f - re_):
            out_of_bounds += 1
        e_min, e_max = min(e_min, e), max(e_max, e)
        cells[claims] += 1
    say(f"rows out of bounds: {out_of_bounds}")
    say(f"E observed range: [{fmt(e_min)}, {fmt(e_max)}] within [-2,999,999,999.96, {fmt(M)}]")
    for (s, fn), count in cells.items():
        say(f"cell {s:9} x {fn:7}: {count}")
    reachable = [k for k in cells if k != ("unchanged", "need")]
    ok &= out_of_bounds == 0 and all(cells[k] > 0 for k in reachable) and cells[("unchanged", "need")] == 0
    say(f"reachable cells witnessed: {sum(cells[k] > 0 for k in reachable)} / 8; unchanged x need: {cells[('unchanged', 'need')]}")

    say("")
    say("== D990 structural upper bound (8 branches x widest placeholders) ==")
    expected = {("zh", False): 366, ("zh", True): 508, ("en", False): 718, ("en", True): 1133}
    for (language, teaching), want in expected.items():
        lengths = {k: len(answer(language, k[0], k[1], widest(k[1]), teaching)) for k in reachable}
        branch = max(lengths, key=lengths.get)
        got = lengths[branch]
        match = got == want and got <= ANSWER_LIMIT
        ok &= match
        label = language + ("+principles" if teaching else "")
        say(f"{label:14} {got} (widest {branch[0]} x {branch[1]}; limit {ANSWER_LIMIT}, margin {ANSWER_LIMIT - got})  {'OK' if match else 'MISMATCH'}")
    _, sample_claims = compute(**SAMPLE)
    v = {"S0": "10,000,000.00", "S1": "12,000,000.00", "A0": "6,000,000.00", "L0": "2,000,000.00",
         "P": "5.00", "d": "40.00", "F": "100,000.00", "dS": "2,000,000.00", "dA": "1,200,000.00",
         "dL": "400,000.00", "N": "800,000.00", "RE": "360,000.00", "E": "340,000.00"}
    for language in ("zh", "en"):
        say(f"sample {language}+principles length: {len(answer(language, *sample_claims, v, True))}")

    say("")
    say("ALL MATCH" if ok else "SOME MISMATCH")
    sys.stdout.buffer.write(("\n".join(out) + "\n").encode("utf-8"))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
