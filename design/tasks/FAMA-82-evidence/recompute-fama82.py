# FAMA-82 (D1321) FA-40 fair value measurement: the PO's independent recompute (rule 34).
# Standard library only. Money in integer cents; no floats, no rounding anywhere.
# Run in FAMA-82-evidence/ with PYTHONIOENCODING=utf-8:
#   python recompute-fama82.py > recompute-fama82.out.txt
import random

MAX = 99_999_999_999  # 999,999,999.99 in cents
problems = []


def check(cond, label):
    if not cond:
        problems.append(label)
        print("MISMATCH:", label)


def money(cents):
    sign = "-" if cents < 0 else ""
    cents = abs(cents)
    return f"{sign}{cents // 100:,}.{cents % 100:02d}"


def calc(pm, a, b):
    """pm: 'none' | 'A' | 'B'; a, b: (price, transaction, transport) in cents."""
    net = {"A": a[0] - a[1] - a[2], "B": b[0] - b[1] - b[2]}
    fv = {"A": a[0] - a[2], "B": b[0] - b[2]}
    if net["A"] <= 0 or net["B"] <= 0:
        return {"status": "invalid", "rule": "net_not_positive", "net": net, "fv": fv}
    if pm == "none" and net["A"] == net["B"]:
        return {"status": "invalid", "rule": "markets_tied", "net": net, "fv": fv}
    if pm == "none":
        m = "A" if net["A"] > net["B"] else "B"
    else:
        m = pm
    o = "B" if m == "A" else "A"
    if pm != "none":
        basis = "principal" if net[m] >= net[o] else "principalOverAdvantageous"
    else:
        basis = "mostAdvantageous" if fv[m] >= fv[o] else "mostAdvantageousNotHighest"
    return {"status": "valid", "net": net, "fv": fv, "market": m, "other": o,
            "fairValue": fv[m], "basis": basis}


# ---- wording (the book's Claim table, verbatim) ----
CLAIM = {
    "principal": {
        "zh": "市场 {M} 是主要市场，按其价格 {P} 减运输费用 {C} 计量，公允价值 {FV}；本市场的净额 {N} 也不低于市场 {O} 的 {NO}。",
        "en": "Market {M} is the principal market, so fair value is its {P} price less {C} transport, {FV}; its {N} net is also not below market {O}'s {NO}.",
    },
    "principalOverAdvantageous": {
        "zh": "市场 {M} 是主要市场，按其价格 {P} 减运输费用 {C} 计量，公允价值 {FV}；市场 {O} 的净额 {NO} 虽高于本市场的 {N}，有主要市场时仍用主要市场。",
        "en": "Market {M} is the principal market, so fair value is its {P} price less {C} transport, {FV}; market {O}'s {NO} net beats its {N}, but the principal market still applies.",
    },
    "mostAdvantageous": {
        "zh": "没有主要市场，市场 {M} 扣除交易费用和运输费用后的净额 {N} 高于市场 {O} 的 {NO}，是最有利市场；公允价值为其价格 {P} 减运输费用 {C}，即 {FV}，不低于市场 {O} 的 {FO}。",
        "en": "With no principal market, market {M} is the most advantageous: its {N} net after transaction and transport costs beats market {O}'s {NO}. Fair value is its {P} price less {C} transport, {FV}, not below market {O}'s {FO}.",
    },
    "mostAdvantageousNotHighest": {
        "zh": "没有主要市场，市场 {M} 扣除交易费用和运输费用后的净额 {N} 高于市场 {O} 的 {NO}，是最有利市场；公允价值为其价格 {P} 减运输费用 {C}，即 {FV}，低于市场 {O} 的 {FO}：交易费用只用来选市场，不计入公允价值。",
        "en": "With no principal market, market {M} is the most advantageous: its {N} net after transaction and transport costs beats market {O}'s {NO}. Fair value is its {P} price less {C} transport, {FV}, below market {O}'s {FO}: transaction costs only pick the market and are not part of fair value.",
    },
}
FACT = {
    "zh": "市场 A：价格 {PA}，交易费用 {TA}，运输费用 {CA}；市场 B：价格 {PB}，交易费用 {TB}，运输费用 {CB}；主要市场：{PM}。",
    "en": "Market A: price {PA}, transaction costs {TA}, transport costs {CA}; market B: price {PB}, transaction costs {TB}, transport costs {CB}; principal market: {PM}.",
}
PM_TEXT = {"zh": {"none": "无", "A": "市场 A", "B": "市场 B"},
           "en": {"none": "none", "A": "market A", "B": "market B"}}
TEACHING = {
    "zh": [
        "公允价值是市场参与者在计量日发生的有序交易中，出售一项资产所能收到的价格。",
        "有主要市场（交易量和交易活跃程度最高的市场）时按主要市场的价格计量；没有主要市场时，按扣除交易费用和运输费用后能以最高金额出售资产的最有利市场的价格计量。",
        "交易费用只用来比较市场，不调整公允价值；运输费用要从价格中扣除。",
    ],
    "en": [
        "Fair value is the price received to sell an asset in an orderly transaction between market participants at the measurement date.",
        "It uses the principal market (the greatest volume and level of activity) or, without one, the most advantageous market: the one that nets the most after transaction and transport costs.",
        "Transaction costs only compare markets and do not adjust fair value; transport costs are deducted from the price.",
    ],
}
OPENING = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
           "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
PRINCIPLES = {"zh": "会计原理：" + "".join(TEACHING["zh"]) + "本页只计算，不记账。",
              "en": "Accounting principles: " + " ".join(TEACHING["en"]) + " Nothing is posted."}


def fill(template, values):
    out = template
    for k, v in values.items():
        out = out.replace("{" + k + "}", v)
    assert "{" not in out, out
    return out


def answer(lang, pm, a, b, r, teaching):
    m, o = r["market"], r["other"]
    mk = a if m == "A" else b
    fact = fill(FACT[lang], {"PA": money(a[0]), "TA": money(a[1]), "CA": money(a[2]),
                             "PB": money(b[0]), "TB": money(b[1]), "CB": money(b[2]),
                             "PM": PM_TEXT[lang][pm]})
    claim = fill(CLAIM[r["basis"]][lang], {
        "M": m, "O": o, "P": money(mk[0]), "C": money(mk[2]), "FV": money(r["fairValue"]),
        "N": money(r["net"][m]), "NO": money(r["net"][o]), "FO": money(r["fv"][o])})
    sep = "" if lang == "zh" else " "
    text = OPENING[lang] + sep + fact + sep + claim
    if teaching:
        text += "\n\n" + PRINCIPLES[lang]
    return text


def show(name, pm, a, b):
    r = calc(pm, a, b)
    head = f"{name}: pm={pm} A={tuple(money(x) for x in a)} B={tuple(money(x) for x in b)}"
    if r["status"] == "invalid":
        print(f"{head} -> invalid {r['rule']}")
        return r
    print(f"{head} -> net A {money(r['net']['A'])} B {money(r['net']['B'])}; "
          f"fv A {money(r['fv']['A'])} B {money(r['fv']['B'])}; market {r['market']}; "
          f"fair value {money(r['fairValue'])}; basis {r['basis']}")
    return r


A0 = (2600, 300, 200)
B0 = (2500, 100, 200)

print("== sample and contrasts")
cases = {
    "sample": ("none", A0, B0),
    "a principal A": ("A", A0, B0),
    "b principal B": ("B", A0, B0),
    "c A transaction 1": ("none", (2600, 100, 200), B0),
    "d A transaction 2": ("none", (2600, 200, 200), B0),
    "d' A transaction 2, principal A": ("A", (2600, 200, 200), B0),
    "e A transport 23": ("none", (2600, 300, 2300), B0),
    "e' A transport 22.99": ("none", (2600, 300, 2299), B0),
    "f equal fair values": ("none", (2500, 200, 200), (2500, 100, 200)),
    "g principal B, B lower net": ("B", (2600, 100, 200), B0),
    "w1 widest": ("none", (MAX, 0, 0), (MAX, 1, 0)),
    "w2 widest principal": ("B", (MAX, 0, 0), (MAX - 1, 0, 0)),
}
results = {name: show(name, *args) for name, args in cases.items()}

expect = {
    "sample": ("B", 2300, "mostAdvantageousNotHighest"),
    "a principal A": ("A", 2400, "principalOverAdvantageous"),
    "b principal B": ("B", 2300, "principal"),
    "c A transaction 1": ("A", 2400, "mostAdvantageous"),
    "d' A transaction 2, principal A": ("A", 2400, "principal"),
    "e' A transport 22.99": ("B", 2300, "mostAdvantageous"),
    "f equal fair values": ("B", 2300, "mostAdvantageous"),
    "g principal B, B lower net": ("B", 2300, "principalOverAdvantageous"),
    "w1 widest": ("A", MAX, "mostAdvantageous"),
    "w2 widest principal": ("B", MAX - 1, "principalOverAdvantageous"),
}
for name, (m, fv, basis) in expect.items():
    r = results[name]
    check(r["status"] == "valid" and r["market"] == m and r["fairValue"] == fv
          and r["basis"] == basis, name)
check(results["d A transaction 2"].get("rule") == "markets_tied", "d tie")
check(results["e A transport 23"].get("rule") == "net_not_positive", "e rule")
check(results["sample"]["net"] == {"A": 2100, "B": 2200}, "sample nets")
check(results["sample"]["fv"] == {"A": 2400, "B": 2300}, "sample fair values")

print("== random (seed 82, 20,000 rows)")
rng = random.Random(82)
counts = {}
widest = 0
for _ in range(20_000):
    pm = rng.choice(["none", "A", "B"])
    rows = []
    for _m in range(2):
        p = rng.randint(1, 100_000)
        rows.append((p, rng.randint(0, p * 3 // 5), rng.randint(0, p * 3 // 5)))
    if rng.random() < 0.05:  # force equal nets so the tie rule is reached
        p, _t, t2 = rows[1]
        t = p - t2 - (rows[0][0] - rows[0][1] - rows[0][2])
        if t >= 0:
            rows[1] = (p, t, t2)
    r = calc(pm, *rows)
    key = r["rule"] if r["status"] == "invalid" else r["basis"]
    counts[key] = counts.get(key, 0) + 1
    if r["status"] == "valid":
        check(0 < r["fairValue"] <= MAX, "fair value in range")
        check(r["fairValue"] >= r["net"][r["market"]], "fair value not below net")
        widest = max(widest, len(money(r["fairValue"])), *(len(money(v)) for v in r["net"].values()))
        if pm == "none":
            check(r["net"][r["market"]] > r["net"][r["other"]], "most advantageous is highest net")
for key in ["principal", "principalOverAdvantageous", "mostAdvantageous",
            "mostAdvantageousNotHighest", "net_not_positive", "markets_tied"]:
    print(f"{key}: {counts.get(key, 0):,}")
print(f"widest random value: {widest} chars; widest legal value: {len(money(MAX))} chars")

print("== D990 structural bound (every amount 999,999,999.99, principal text widest)")
W = money(MAX)
bounds = {}
for lang in ("zh", "en"):
    pm_w = max(PM_TEXT[lang].values(), key=len)
    fact = fill(FACT[lang], {k: W for k in ["PA", "TA", "CA", "PB", "TB", "CB"]} | {"PM": pm_w})
    best = None
    for basis, texts in CLAIM.items():
        claim = fill(texts[lang], {"M": "A", "O": "B", "P": W, "C": W, "FV": W, "N": W, "NO": W, "FO": W})
        sep = "" if lang == "zh" else " "
        n = len(OPENING[lang] + sep + fact + sep + claim)
        if best is None or n > best[0]:
            best = (n, basis)
    bounds[lang] = best
    bounds[lang + "+"] = (best[0] + 2 + len(PRINCIPLES[lang]), best[1])
for k in ("zh", "zh+", "en", "en+"):
    print(f"{k}: {bounds[k][0]} ({bounds[k][1]})")
print(f"limit 1200, margin {1200 - bounds['en+'][0]}")
check(bounds["en+"][0] <= 1200, "D990 bound")

print("== answers")
for name in ("sample", "a principal A"):
    pm, a, b = cases[name]
    for lang in ("zh", "en"):
        text = answer(lang, pm, a, b, results[name], True)
        print(f"-- {name} {lang} + principles: {len(text)} chars")
        print(text)

print("== icon")
ICON = "M3 11h7v8H3ZM14 11h7v8h-7ZM2 11l2-5h5l2 5M13 11l2-5h5l2 5M15.5 15l1.5 1.5l2.5-2.5"
print(ICON)
print(f"{len(ICON)} chars")

print("ALL MATCH" if not problems else f"{len(problems)} MISMATCHES")
