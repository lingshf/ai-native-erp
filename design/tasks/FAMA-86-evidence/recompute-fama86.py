# FAMA-86 (D1331) FA-42 cost method to equity method after a partial disposal: the PO's
# independent recompute (rule 34). Standard library only. Money in integer cents, percentages in
# hundredths of a percent; every displayed value is rounded once, half away from zero, from an
# exact Fraction.
# Run in FAMA-86-evidence/ with PYTHONIOENCODING=utf-8:
#   python recompute-fama86.py > recompute-fama86.out.txt
import itertools
import random
import re
import subprocess
from fractions import Fraction

MAX = 99_999_999_999  # 999,999,999.99 in cents
PCT = 10_000  # 100.00 % in hundredths of a percent
problems = []


def check(cond, label):
    if not cond:
        problems.append(label)
        print("MISMATCH:", label)


def rnd(value):
    """A Fraction of cents to whole cents, half away from zero."""
    value = Fraction(value)
    sign = -1 if value < 0 else 1
    a = abs(value)
    whole = a.numerator // a.denominator
    if a - whole >= Fraction(1, 2):
        whole += 1
    return sign * whole


def money(cents):
    sign = "-" if cents < 0 else ""
    cents = abs(cents)
    return f"{sign}{cents // 100:,}.{cents % 100:02d}"


def quoted(cents):
    """demoAmount: grouped, to the cent, a true minus sign (U+2212) for negatives."""
    return money(cents).replace("-", "\u2212")


def pct(p):
    return f"{p // 100}.{p % 100:02d}"


FIELDS = ["originalCost", "originalPercent", "acquisitionFairNetAssets", "disposedPercent",
          "disposalProceeds", "priorProfit", "priorDividends", "currentProfit", "ociChange",
          "reserveRate"]
PERCENT_FIELDS = {"originalPercent", "disposedPercent", "reserveRate"}


def calc(c0, p0, fv0, pd, p, npp, d, npc, oci, r):
    p1 = p0 - pd
    if p1 > 5_000:
        return {"status": "invalid", "rule": "remaining_still_control"}
    if p1 < 2_000:
        return {"status": "invalid", "rule": "remaining_below_influence"}
    dc = rnd(Fraction(c0 * pd, p0))
    rc = c0 - dc
    g = p - dc
    rs = rnd(Fraction(fv0 * p1, PCT))
    diff = rc - rs
    ba = max(rs - rc, 0)
    sp = rnd(Fraction((npp - d) * p1, PCT))
    sc = rnd(Fraction(npc * p1, PCT))
    so = rnd(Fraction(oci * p1, PCT))
    ac = rc + ba + sp + sc + so
    if ac < 0:
        return {"status": "invalid", "rule": "excess_loss"}
    re_ = ba + sp
    sr = rnd(Fraction(re_ * r, PCT))
    up = re_ - sr
    iy = g + sc
    initial = "goodwill" if diff > 0 else "bargain" if diff < 0 else "none"
    disposal = "gain" if g > 0 else "loss" if g < 0 else "none"
    return {"status": "valid", "p1": p1, "dc": dc, "g": g, "rc": rc, "rs": rs, "diff": diff,
            "ba": ba, "sp": sp, "sc": sc, "so": so, "ac": ac, "re": re_, "sr": sr, "up": up,
            "iy": iy, "initialDifference": initial, "disposal": disposal}


# ---- wording (the book's Claim table, verbatim) ----
INITIAL = {
    "goodwill": {
        "zh": "剩余投资成本 {RC} 高于按剩余比例享有的取得日可辨认净资产公允价值份额 {RS}，差额 {X} 为商誉，不调整投资成本。",
        "en": "Remaining cost {RC} is above its {RS} share of fair net assets: {X} goodwill, no adjustment.",
    },
    "bargain": {
        "zh": "剩余投资成本 {RC} 低于按剩余比例享有的取得日可辨认净资产公允价值份额 {RS}，差额 {X} 调增投资成本并计入留存收益。",
        "en": "Remaining cost {RC} is below its {RS} share of fair net assets: {X} added to cost and retained earnings.",
    },
    "none": {
        "zh": "剩余投资成本 {RC} 等于按剩余比例享有的取得日可辨认净资产公允价值份额，不调整投资成本。",
        "en": "Remaining cost {RC} equals its share of fair net assets: no adjustment.",
    },
}
DISPOSAL = {
    "gain": {
        "zh": "处置价款 {P} 高于处置部分的账面价值 {DC}，处置收益 {G}；本年投资收益合计 {IY}。",
        "en": "Proceeds {P} exceed the {DC} carrying amount sold: a {G} gain; investment income {IY}.",
    },
    "loss": {
        "zh": "处置价款 {P} 低于处置部分的账面价值 {DC}，处置损失 {G}；本年投资收益合计 {IY}。",
        "en": "Proceeds {P} are below the {DC} carrying amount sold: a {G} loss; investment income {IY}.",
    },
    "none": {
        "zh": "处置价款 {P} 等于处置部分的账面价值，没有处置损益；本年投资收益合计 {IY}。",
        "en": "Proceeds {P} equal the carrying amount sold: no gain or loss; investment income {IY}.",
    },
}
FACT = {
    "zh": "原投资成本 {C0}、持股 {P0}%，取得日可辨认净资产公允价值 {FV0}；处置 {PD}%，价款 {P}；以前年度净利润 {NPP}、现金股利 {D}，本年处置前净利润 {NPC}，其他综合收益变动 {OCI}；盈余公积提取比例 {R}%。",
    "en": "Cost {C0} for {P0}%, fair net assets {FV0}; sold {PD}% for {P}; prior profit {NPP}, dividends {D}, this year {NPC}, OCI {OCI}; reserve {R}%.",
}
RESULT = {
    "zh": "剩余持股 {P1}%：调整留存收益 {RE}，本年处置前净损益份额 {SC} 计入投资收益，其他综合收益份额 {SO}；追溯调整后的账面价值 {AC}。",
    "en": "Retained {P1}%: retained earnings {RE}, this year's share {SC} to investment income, OCI {SO}; adjusted carrying amount {AC}.",
}
TEACHING = {
    "zh": [
        "因处置部分股权丧失控制、但仍有重大影响或共同控制时，剩余股权由成本法改按权益法核算。",
        "剩余投资成本小于按剩余比例享有的取得日可辨认净资产公允价值份额的，差额调增投资成本并计入留存收益。",
        "取得日至处置日被投资单位的净损益、现金股利与其他综合收益按剩余比例追溯调整：以前年度的计入留存收益，本年的计入投资收益，其他综合收益计入其他综合收益。",
    ],
    "en": [
        "Selling part of a subsidiary but keeping significant influence moves the rest to the equity method.",
        "A retained cost below its share of the acquisition-date fair value is topped up through retained earnings.",
        "Profit, dividends and OCI since acquisition follow at the retained percentage: earlier years to retained earnings, this year to investment income.",
    ],
}
OPENING = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
           "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
PRINCIPLES = {"zh": "会计原理：" + "".join(TEACHING["zh"]) + "本页只计算，不记账。",
              "en": "Accounting principles: " + " ".join(TEACHING["en"]) + " Nothing is posted."}
NEVER = ["合并财务报表", "合并报表", "重新计量", "金融资产", "分录", "借记", "贷记", "所得税", "增资",
         "应当", "建议", "保证", "consolidat", "remeasur", "financial asset", "journal", "debit",
         "credit", "income tax", "should", "recommend", "guarantee"]


def fill(template, values):
    out = template
    for k, v in values.items():
        out = out.replace("{" + k + "}", v)
    assert "{" not in out, out
    return out


def answer(lang, inputs, r, teaching):
    c0, p0, fv0, pd, p, npp, d, npc, oci, rate = inputs
    fact = fill(FACT[lang], {"C0": quoted(c0), "P0": pct(p0), "FV0": quoted(fv0), "PD": pct(pd),
                             "P": quoted(p), "NPP": quoted(npp), "D": quoted(d), "NPC": quoted(npc),
                             "OCI": quoted(oci), "R": pct(rate)})
    result = fill(RESULT[lang], {"P1": pct(r["p1"]), "RE": quoted(r["re"]),
                                 "SC": quoted(r["sc"]), "SO": quoted(r["so"]),
                                 "AC": quoted(r["ac"])})
    initial = fill(INITIAL[r["initialDifference"]][lang],
                   {"RC": quoted(r["rc"]), "RS": quoted(r["rs"]), "X": quoted(abs(r["diff"]))})
    disposal = fill(DISPOSAL[r["disposal"]][lang],
                    {"P": quoted(p), "DC": quoted(r["dc"]), "G": quoted(abs(r["g"])), "IY": quoted(r["iy"])})
    sep = "" if lang == "zh" else " "
    text = sep.join([OPENING[lang], fact, result, initial, disposal])
    if teaching:
        text += "\n\n" + PRINCIPLES[lang]
    return text


def show(name, inputs):
    r = calc(*inputs)
    head = f"{name}: " + " ".join(
        f"{k}={pct(v) if k in PERCENT_FIELDS else money(v)}" for k, v in zip(FIELDS, inputs))
    if r["status"] == "invalid":
        print(f"{head}\n  -> invalid {r['rule']}")
        return r
    print(f"{head}\n  -> P1 {pct(r['p1'])}; DC {money(r['dc'])} G {money(r['g'])}; RC {money(r['rc'])} "
          f"RS {money(r['rs'])} RC-RS {money(r['diff'])} BA {money(r['ba'])}; SP {money(r['sp'])} "
          f"SC {money(r['sc'])} SO {money(r['so'])}; AC {money(r['ac'])}; RE {money(r['re'])} "
          f"SR {money(r['sr'])} UP {money(r['up'])}; IY {money(r['iy'])}; "
          f"{r['initialDifference']} / {r['disposal']}")
    return r


def w(units):
    return units * 100


# sample FA-42: C0, p0, FV0, pd, P, NPp, D, NPc, OCI, r
S = (w(6_000_000), 6_000, w(9_000_000), 2_000, w(2_600_000), w(1_500_000), w(300_000), w(500_000),
     w(200_000), 1_000)


def change(**kw):
    vals = dict(zip(FIELDS, S))
    vals.update(kw)
    return tuple(vals[f] for f in FIELDS)


print("== sample and contrasts")
cases = {
    "sample": S,
    "a FV0 10,000,000": change(acquisitionFairNetAssets=w(10_000_000)),
    "b FV0 11,000,000": change(acquisitionFairNetAssets=w(11_000_000)),
    "c P 2,000,000": change(disposalProceeds=w(2_000_000)),
    "d P 1,800,000": change(disposalProceeds=w(1_800_000)),
    "e FV0 10,000,000, P 2,000,000": change(acquisitionFairNetAssets=w(10_000_000), disposalProceeds=w(2_000_000)),
    "f FV0 10,000,000, P 1,800,000": change(acquisitionFairNetAssets=w(10_000_000), disposalProceeds=w(1_800_000)),
    "g FV0 11,000,000, P 2,000,000": change(acquisitionFairNetAssets=w(11_000_000), disposalProceeds=w(2_000_000)),
    "h FV0 11,000,000, P 1,800,000": change(acquisitionFairNetAssets=w(11_000_000), disposalProceeds=w(1_800_000)),
    "i NPp -500,000, NPc -800,000, OCI -100,000": change(priorProfit=-w(500_000), currentProfit=-w(800_000),
                                                         ociChange=-w(100_000)),
    "j r 0": change(reserveRate=0),
    "k C0 6,000,000.01, p0 80, pd 40": change(originalCost=600_000_001, originalPercent=8_000, disposedPercent=4_000),
    "k2 pd 35, NPc -0.02": change(disposedPercent=3_500, currentProfit=-2),
    "r1 pd 40.01": change(disposedPercent=4_001),
    "r1' pd 40": change(disposedPercent=4_000),
    "r2 p0 70.01": change(originalPercent=7_001),
    "r2' p0 70": change(originalPercent=7_000),
    "r3 pd 60": change(disposedPercent=6_000),
    "r4 NPp -10,401,000": change(priorProfit=-w(10_401_000)),
    "r4' NPp -10,400,000": change(priorProfit=-w(10_400_000)),
}
results = {name: show(name, args) for name, args in cases.items()}

# expected (book): DC, G, RC, RS, BA, SP, SC, SO, AC, RE, SR, UP, IY, claims
expect = {
    "sample": (w(2_000_000), w(600_000), w(4_000_000), w(3_600_000), 0, w(480_000), w(200_000), w(80_000),
               w(4_760_000), w(480_000), w(48_000), w(432_000), w(800_000), "goodwill", "gain"),
    "a FV0 10,000,000": (w(2_000_000), w(600_000), w(4_000_000), w(4_000_000), 0, w(480_000), w(200_000),
                         w(80_000), w(4_760_000), w(480_000), w(48_000), w(432_000), w(800_000), "none", "gain"),
    "b FV0 11,000,000": (w(2_000_000), w(600_000), w(4_000_000), w(4_400_000), w(400_000), w(480_000),
                         w(200_000), w(80_000), w(5_160_000), w(880_000), w(88_000), w(792_000), w(800_000),
                         "bargain", "gain"),
    "c P 2,000,000": (w(2_000_000), 0, w(4_000_000), w(3_600_000), 0, w(480_000), w(200_000), w(80_000),
                      w(4_760_000), w(480_000), w(48_000), w(432_000), w(200_000), "goodwill", "none"),
    "d P 1,800,000": (w(2_000_000), -w(200_000), w(4_000_000), w(3_600_000), 0, w(480_000), w(200_000),
                      w(80_000), w(4_760_000), w(480_000), w(48_000), w(432_000), 0, "goodwill", "loss"),
    "i NPp -500,000, NPc -800,000, OCI -100,000":
        (w(2_000_000), w(600_000), w(4_000_000), w(3_600_000), 0, -w(320_000), -w(320_000), -w(40_000),
         w(3_320_000), -w(320_000), -w(32_000), -w(288_000), w(280_000), "goodwill", "gain"),
    "j r 0": (w(2_000_000), w(600_000), w(4_000_000), w(3_600_000), 0, w(480_000), w(200_000), w(80_000),
              w(4_760_000), w(480_000), 0, w(480_000), w(800_000), "goodwill", "gain"),
    "k C0 6,000,000.01, p0 80, pd 40":
        (300_000_001, -w(400_000) - 1, w(3_000_000), w(3_600_000), w(600_000), w(480_000), w(200_000),
         w(80_000), w(4_360_000), w(1_080_000), w(108_000), w(972_000), -w(200_000) - 1, "bargain", "loss"),
    "r1' pd 40": (w(4_000_000), -w(1_400_000), w(2_000_000), w(1_800_000), 0, w(240_000), w(100_000),
                  w(40_000), w(2_380_000), w(240_000), w(24_000), w(216_000), -w(1_300_000), "goodwill", "loss"),
    "r4' NPp -10,400,000": (w(2_000_000), w(600_000), w(4_000_000), w(3_600_000), 0, -w(4_280_000),
                            w(200_000), w(80_000), 0, -w(4_280_000), -w(428_000), -w(3_852_000), w(800_000),
                            "goodwill", "gain"),
}
for name, e in expect.items():
    r = results[name]
    got = (r["dc"], r["g"], r["rc"], r["rs"], r["ba"], r["sp"], r["sc"], r["so"], r["ac"], r["re"], r["sr"],
           r["up"], r["iy"], r["initialDifference"], r["disposal"]) if r["status"] == "valid" else None
    check(got == e, name)
check(results["k2 pd 35, NPc -0.02"]["sc"] == -1, "k2 half away from zero (-0.005 -> -0.01)")
check(results["k2 pd 35, NPc -0.02"]["p1"] == 2_500, "k2 retained 25.00")
check(results["r1 pd 40.01"].get("rule") == "remaining_below_influence", "r1 rule")
check(results["r2 p0 70.01"].get("rule") == "remaining_still_control", "r2 rule")
check(results["r2' p0 70"]["p1"] == 5_000, "r2' retained 50.00 is computed")
check(results["r3 pd 60"].get("rule") == "remaining_below_influence", "r3 rule")
check(results["r4 NPp -10,401,000"].get("rule") == "excess_loss", "r4 rule")

print("== nine claim combinations")
witness = {
    ("goodwill", "gain"): "sample", ("none", "gain"): "a FV0 10,000,000", ("bargain", "gain"): "b FV0 11,000,000",
    ("goodwill", "none"): "c P 2,000,000", ("goodwill", "loss"): "d P 1,800,000",
    ("none", "none"): "e FV0 10,000,000, P 2,000,000", ("none", "loss"): "f FV0 10,000,000, P 1,800,000",
    ("bargain", "none"): "g FV0 11,000,000, P 2,000,000", ("bargain", "loss"): "h FV0 11,000,000, P 1,800,000",
}
for (ini, dis), name in witness.items():
    r = results[name]
    print(f"{ini} / {dis}: {name}")
    check((r["initialDifference"], r["disposal"]) == (ini, dis), f"witness {ini}/{dis}")
check(len(witness) == 9, "nine witnesses")

print("== field checks (n1-n6)")
UNSIGNED = re.compile(r"^\d+(\.\d{1,2})?$")
SIGNED = re.compile(r"^-?\d+(\.\d{1,2})?$")


def field(text, low, high, signed=False):
    text = text.strip()
    if text == "":
        return "required"
    if len(text) > 20 or not (SIGNED if signed else UNSIGNED).match(text):
        return "invalid"
    neg = text.startswith("-")
    whole, _, frac = text.lstrip("-").partition(".")
    units = int(whole) * 100 + int((frac + "00")[:2])
    units = -units if neg else units
    return "ok" if low <= units <= high else "range"


n_cases = {
    "n1 originalPercent 50.00": (field("50.00", 5_001, PCT), "range"),
    "n2 disposedPercent 0": (field("0", 1, 9_999), "range"),
    "n3 priorProfit 1,500,000": (field("1,500,000", -MAX, MAX, True), "invalid"),
    "n4 reserveRate empty": (field("", 0, PCT), "required"),
    "n5 currentProfit -0": (field("-0", -MAX, MAX, True), "ok"),
    "n6 disposalProceeds -1": (field("-1", 0, MAX), "invalid"),
}
for name, (got, want) in n_cases.items():
    print(f"{name}: {got}")
    check(got == want, name)

print("== widest legal values (grid of extremes)")
grid = {
    "originalCost": [1, MAX], "originalPercent": [5_001, 7_000, PCT], "acquisitionFairNetAssets": [0, MAX],
    "disposedPercent": [1, 2_000, 3_000, 5_000, 8_000], "disposalProceeds": [0, MAX],
    "priorProfit": [-MAX, MAX], "priorDividends": [0, MAX], "currentProfit": [-MAX, MAX],
    "ociChange": [-MAX, MAX], "reserveRate": [0, PCT],
}
KEYS = ["dc", "g", "rc", "rs", "diff", "ba", "sp", "sc", "so", "ac", "re", "sr", "up", "iy"]
widest = {k: (0, None) for k in KEYS}
grid_valid = 0
for combo in itertools.product(*(grid[f] for f in FIELDS)):
    r = calc(*combo)
    if r["status"] != "valid":
        continue
    grid_valid += 1
    for k in KEYS:
        n = len(money(r[k]))
        if n > widest[k][0]:
            widest[k] = (n, money(r[k]))
print(f"valid grid rows: {grid_valid:,}")
for k in KEYS:
    print(f"{k}: {widest[k][0]} chars, e.g. {widest[k][1]}")
overall = max(v[0] for v in widest.values())
print(f"widest legal value: {overall} chars")
W1 = (MAX, 5_001, 0, 1, 0, MAX, 0, MAX, MAX, 0)
r_w1 = show("w1 widest carrying amount", W1)
W2 = (MAX, PCT, 0, 5_000, MAX, -MAX, 0, MAX, 0, 0)
r_w2 = show("w2 widest investment income", W2)
W3 = (MAX, PCT, 0, 5_000, 0, MAX, 0, -MAX, 0, 0)
r_w3 = show("w3 widest negative investment income", W3)
check(r_w1["ac"] == 249_980_003_998, "w1 carrying amount 2,499,800,039.98")
check(r_w2["iy"] == MAX, "w2 investment income 999,999,999.99")
check(money(r_w3["iy"]) == "-1,000,000,000.00", "w3 investment income -1,000,000,000.00")
check(overall == len(money(r_w3["iy"])), "w3 is the widest legal value")

print("== random (seed 86, 20,000 rows)")
rng = random.Random(86)
counts = {}
rwidest = 0
for _ in range(20_000):
    p0 = rng.choice([rng.randint(5_001, PCT), rng.choice([5_100, 6_000, 7_000, 8_000, PCT])])
    if rng.random() < 0.8:
        pd = rng.randint(max(1, p0 - 5_000), min(9_999, p0 - 2_000)) if p0 - 2_000 >= max(1, p0 - 5_000) \
            else rng.randint(1, p0 - 1)
    else:
        pd = rng.randint(1, p0 - 1)
    c0 = rng.randint(1, 1_000_000_000)
    p1 = p0 - pd
    dc = rnd(Fraction(c0 * pd, p0))
    fv0 = rng.randint(0, 3_000_000_000)
    if rng.random() < 0.1 and p1 > 0:  # aim at RS = RC so `none` is reached
        fv0 = rnd(Fraction((c0 - dc) * PCT, p1))
    p = dc if rng.random() < 0.1 else max(0, dc + rng.randint(-dc // 2 - 1, dc // 2 + 1))
    npp = rng.randint(-300_000_000, 600_000_000)
    d = rng.randint(0, 200_000_000)
    npc = rng.randint(-200_000_000, 300_000_000)
    oci = rng.randint(-100_000_000, 100_000_000)
    rate = rng.choice([0, 1_000, rng.randint(0, PCT)])
    r = calc(c0, p0, fv0, pd, p, npp, d, npc, oci, rate)
    if r["status"] == "invalid":
        key = r["rule"]
    else:
        key = f"{r['initialDifference']}/{r['disposal']}"
        check(r["dc"] + r["rc"] == c0, "DC + RC = C0")
        check(r["ac"] == r["rc"] + r["re"] + r["sc"] + r["so"], "AC = RC + RE + SC + SO")
        check(r["re"] == r["sr"] + r["up"], "RE = SR + UP")
        check(r["iy"] == r["g"] + r["sc"], "IY = G + SC")
        check(r["ba"] == max(-r["diff"], 0), "BA = max(RS - RC, 0)")
        check(r["ac"] >= 0 and 2_000 <= r["p1"] <= 5_000, "AC >= 0, P1 in 20-50")
        rwidest = max(rwidest, *(len(money(r[k])) for k in KEYS))
    counts[key] = counts.get(key, 0) + 1
ORDER = [f"{i}/{d_}" for i in ("goodwill", "none", "bargain") for d_ in ("gain", "none", "loss")] + [
    "remaining_still_control", "remaining_below_influence", "excess_loss"]
for key in ORDER:
    print(f"{key}: {counts.get(key, 0):,}")
print(f"widest random value: {rwidest} chars")

print("== D990 structural bound")
# Analytic bounds on each quoted value (the answer quotes |G| and |RC - RS|):
#   RC, DC, RS, |RC - RS|, |G| <= 999,999,999.99 -> 14 chars;  SC, SO in [-500,000,000.00, 500,000,000.00] -> 15;
#   RE in [-999,999,999.99, 1,000,000,000.00] and AC in [0, 2,500,000,000.00) -> 16;
#   IY in [-1,000,000,000.00, 1,500,000,000.00) -> 17 with its sign.
U14 = quoted(MAX)  # 999,999,999.99
S15 = quoted(-MAX)  # −999,999,999.99
W16 = quoted(4 * MAX)  # 3,999,999,999.96
S17 = quoted(-4 * MAX)  # −3,999,999,999.96
bounds = {}
for lang in ("zh", "en"):
    fact = fill(FACT[lang], {"C0": U14, "P0": "100.00", "FV0": U14, "PD": "99.99", "P": U14, "NPP": S15,
                             "D": U14, "NPC": S15, "OCI": S15, "R": "100.00"})
    result = fill(RESULT[lang], {"P1": "50.00", "RE": W16, "SC": S15, "SO": S15, "AC": W16})
    best = None
    for ini, dis in itertools.product(INITIAL, DISPOSAL):
        a = fill(INITIAL[ini][lang], {"RC": U14, "RS": U14, "X": U14})
        b = fill(DISPOSAL[dis][lang], {"P": U14, "DC": U14, "G": U14, "IY": S17})
        sep = "" if lang == "zh" else " "
        n = len(sep.join([OPENING[lang], fact, result, a, b]))
        if best is None or n > best[0]:
            best = (n, f"{ini}/{dis}")
    bounds[lang] = best
    bounds[lang + "+"] = (best[0] + 2 + len(PRINCIPLES[lang]), best[1])
for k in ("zh", "zh+", "en", "en+"):
    print(f"{k}: {bounds[k][0]} ({bounds[k][1]})")
print(f"limit 1200, margin {1200 - bounds['en+'][0]}")
check(bounds["en+"][0] <= 1200, "D990 bound")
for k, bound in {"rc": U14, "dc": U14, "rs": U14, "sc": S15, "so": S15, "re": W16, "sr": W16, "ac": W16,
                 "iy": S17}.items():
    check(widest[k][0] <= len(bound), f"structural placeholder for {k} not narrower than the grid")
check(len(money(abs(-MAX))) == len(U14), "|G| and |RC - RS| fit 14 chars")

print("== answers")
lengths = {}
for name in ("sample", "b FV0 11,000,000", "d P 1,800,000"):
    for lang in ("zh", "en"):
        text = answer(lang, cases[name], results[name], True)
        lengths[(name, lang)] = len(text)
        print(f"-- {name} {lang} + principles: {len(text)} chars")
        print(text)
never_hits = 0
for (ini, dis), name in witness.items():
    for lang in ("zh", "en"):
        text = answer(lang, cases[name], results[name], True).lower()
        never_hits += sum(text.count(word.lower()) for word in NEVER)
print(f"NEVER words in 9 combinations x zh/en (teaching on): {never_hits}")
check(never_hits == 0, "NEVER list")

print("== icon")
ICON = "M3 12a6 6 0 1 0 12 0a6 6 0 1 0 -12 0ZM9 6v12M15 12h6M18 9l3 3l-3 3"
print(ICON)
print(f"{len(ICON)} chars")
check(len(ICON) <= 90, "icon length")
dupes = subprocess.run(["git", "--no-pager", "grep", "-n", "-F", "-e", "M9 6v12M15 12h6", "c287ae1e", "--",
                        "packages/web/src/app/icons.tsx", "design/tasks/UI-23-evidence/nav-icons.json"],
                       capture_output=True, text=True).stdout
print(f"git grep on c287ae1e: {len(dupes.splitlines())} lines")
check(dupes == "", "icon unique")

print("== book figures")
BOOK = {
    "bounds": {"zh": 544, "zh+": 727, "en": 744, "en+": 1141},
    "answers": {("sample", "zh"): 656, ("sample", "en"): 1057, ("b FV0 11,000,000", "zh"): 659,
                ("b FV0 11,000,000", "en"): 1070, ("d P 1,800,000", "zh"): 650, ("d P 1,800,000", "en"): 1054},
    "counts": {"goodwill/gain": 1742, "goodwill/none": 400, "goodwill/loss": 1688, "none/gain": 712,
               "none/none": 183, "none/loss": 775, "bargain/gain": 5379, "bargain/none": 1203,
               "bargain/loss": 5400, "remaining_still_control": 1207, "remaining_below_influence": 1115,
               "excess_loss": 196},
    "widest": 17,
    "icon": 66,
}
for k, v in BOOK["bounds"].items():
    check(bounds[k][0] == v, f"book bound {k}")
for k, v in BOOK["answers"].items():
    check(lengths[k] == v, f"book answer length {k}")
for k, v in BOOK["counts"].items():
    check(counts.get(k, 0) == v, f"book count {k}")
check(overall == BOOK["widest"], "book widest")
check(len(ICON) == BOOK["icon"], "book icon length")

print("ALL MATCH" if not problems else f"{len(problems)} MISMATCHES")
