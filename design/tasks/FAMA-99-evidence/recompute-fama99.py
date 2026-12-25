# FAMA-99 (D1365) MA-46 资本结构决策：资本成本比较法与企业价值比较法。
# PO 独立复算。只用标准库与 Fraction；金额以分（整数）计，百分比以 0.01% 计，β 以 0.01 计。
# 永续、无增长：Ks = Rf + β × (Rm − Rf)；S = (EBIT − D × Kd) × (1 − T) ÷ Ks；V = D + S；
# WACC = Kd × (1 − T) × D ÷ V + Ks × S ÷ V。中间值全部精确，股权资本成本不先舍入（与 MA-23 的
# cost-of-capital-calc.ts:45–:47 先舍入 Rs 不同）；每个显示值只在显示时半分远离零舍入一次
# （金额到 0.01，百分比到 0.01%；同 exact-decimal.ts:5 roundedUnits）。
# 每个用例断言恒等式 WACC × V = EBIT × (1 − T)，因而企业价值最大 ⇔ 加权平均资本成本最低。
import random
import sys
from fractions import Fraction as Fr

sys.stdout.reconfigure(encoding="utf-8", newline="\n")

MAX_MONEY = 99_999_999_999      # 999,999,999.99 元，以分计
PLANS = (1, 2, 3)
KEYS = ("ebit", "taxRate", "riskFree", "marketReturn",
        "debt1", "debtRate1", "beta1", "debt2", "debtRate2", "beta2", "debt3", "debtRate3", "beta3")
RANGES = {"ebit": (1, MAX_MONEY), "taxRate": (0, 5_000), "riskFree": (0, 2_000), "marketReturn": (0, 4_000)}
for _p in PLANS:
    RANGES.update({f"debt{_p}": (0, MAX_MONEY), f"debtRate{_p}": (0, 3_000), f"beta{_p}": (1, 500)})
RULES = ("market_not_above_risk_free", "interest_not_below_ebit")
BEST = ("plan1", "plan2", "plan3", "tie")
LEVERAGE = ("adds", "none")
ZH_NUM = {1: "一", 2: "二", 3: "三"}
# 首次运行后锁定（随机段计数、显示并列计数、宽度、D990 四格上界、样例与见证回答长度）
RANDOM_COUNTS = {("plan1", "adds"): 735, ("plan1", "none"): 153, ("plan2", "adds"): 669, ("plan2", "none"): 166,
                 ("plan3", "adds"): 732, ("plan3", "none"): 158, ("tie", "none"): 1}
RANDOM_RULES = {"interest_not_below_ebit": 1198, "market_not_above_risk_free": 188}
RANDOM_SHOWN_TIES = 0
WIDEST_LOCK = 24
D990_BOUNDS = {("zh", False): 433, ("zh", True): 575, ("en", False): 753, ("en", True): 1146}
ANSWER_LENS = {("样例", "zh"): 500, ("样例", "en"): 1079, ("a", "zh"): 492, ("a", "en"): 1065,
               ("c", "zh"): 504, ("c", "en"): 1076, ("d", "zh"): 488, ("d", "en"): 1054}

ok = True


def check(cond, m):
    global ok
    if not cond:
        ok = False
        print("MISMATCH:", m)


def rnd(q):
    """Fraction 半分远离零到整数（同 exact-decimal.ts:5 roundedUnits）。"""
    s = -1 if q < 0 else 1
    q = abs(Fr(q))
    n = q.numerator // q.denominator
    if 2 * (q - n) >= 1:
        n += 1
    return s * n


def grp(units, places=2):
    s = "-" if units < 0 else ""
    units = abs(units)
    d = 10 ** places
    return f"{s}{units // d:,}.{units % d:0{places}d}"


def money(cents):
    return grp(rnd(cents))


def pct(rate):
    """精确比率（如 Fr(108, 1000)）显示为两位小数的百分数，不带 %。"""
    return grp(rnd(rate * 10_000))


# ---------- 字段规则（照 MA-45：去空白、≤ 20 字符、无符号、至多 2 位小数；范围含界） ----------
def field_issue(name, text):
    t = (text or "").strip()
    if t == "":
        return "required"
    if len(t) > 20:
        return "invalid"
    head, dot, tail = t.partition(".")
    if not (head.isascii() and head.isdigit()):
        return "invalid"
    if dot and not (tail.isascii() and tail.isdigit() and 1 <= len(tail) <= 2):
        return "invalid"
    v = int(head) * 100 + (int(tail.ljust(2, "0")) if dot else 0)
    lo, hi = RANGES[name]
    return "out_of_range" if not (lo <= v <= hi) else None


def parse(form):
    out = {}
    for k in KEYS:
        head, _, tail = form[k].strip().partition(".")
        out[k] = int(head) * 100 + (int(tail.ljust(2, "0")) if tail else 0)
    return out


# ---------- 计算 ----------
def rule(v):
    if v["marketReturn"] <= v["riskFree"]:
        return "market_not_above_risk_free"
    for p in PLANS:
        if v[f"debt{p}"] * v[f"debtRate{p}"] >= v["ebit"] * 10_000:
            return "interest_not_below_ebit"
    return None


def plan_exact(v, p):
    t = Fr(v["taxRate"], 10_000)
    rf, rm = Fr(v["riskFree"], 10_000), Fr(v["marketReturn"], 10_000)
    d, kd, beta = v[f"debt{p}"], Fr(v[f"debtRate{p}"], 10_000), Fr(v[f"beta{p}"], 100)
    ks = rf + beta * (rm - rf)
    s = (v["ebit"] - d * kd) * (1 - t) / ks
    val = d + s
    wacc = kd * (1 - t) * d / val + ks * s / val
    return {"d": d, "ks": ks, "s": s, "v": val, "w": wacc}


def calc(v):
    r = rule(v)
    if r:
        return {"rule": r}
    nopat = v["ebit"] * (1 - Fr(v["taxRate"], 10_000))
    ex = {p: plan_exact(v, p) for p in PLANS}
    for p in PLANS:
        e = ex[p]
        check(e["ks"] > 0 and e["s"] > 0, f"Ks、S 为正 {p}")
        check(e["w"] * e["v"] == nopat, f"恒等式 WACC × V = EBIT × (1 − T)（方案 {p}）")
        check(rnd(e["v"]) == e["d"] + rnd(e["s"]), f"V 的显示值 = D + S 的显示值（方案 {p}）")
    top = max(ex[p]["v"] for p in PLANS)
    winners = [p for p in PLANS if ex[p]["v"] == top]
    best = f"plan{winners[0]}" if len(winners) == 1 else "tie"
    # 企业价值最大 ⇔ 加权平均资本成本最低（精确）
    low = min(ex[p]["w"] for p in PLANS)
    check(winners == [p for p in PLANS if ex[p]["w"] == low], "最大 V 的方案 = 最低 WACC 的方案")
    least = min(ex[p]["d"] for p in PLANS)
    base = max(ex[p]["v"] for p in PLANS if ex[p]["d"] == least)
    gain = top - base
    leverage = "adds" if gain > 0 else "none"
    shown = {"nopat": money(nopat), "gain": money(gain), "vTop": money(top), "wTop": pct(ex[winners[0]]["w"]),
             "winners": winners}
    for p in PLANS:
        e = ex[p]
        shown.update({f"ks{p}": pct(e["ks"]), f"s{p}": money(e["s"]), f"v{p}": money(e["v"]), f"w{p}": pct(e["w"])})
    return {"rule": None, "exact": ex, "shown": shown, "best": best, "leverage": leverage, "gain": gain}


def values(v, r):
    s = dict(r["shown"])
    s.update(ebit=grp(v["ebit"]), t=grp(v["taxRate"]), rf=grp(v["riskFree"]), rm=grp(v["marketReturn"]))
    for p in PLANS:
        s.update({f"d{p}": grp(v[f"debt{p}"]), f"kd{p}": grp(v[f"debtRate{p}"]), f"b{p}": grp(v[f"beta{p}"])})
    return s


SAMPLE = {"ebit": "5000000", "taxRate": "25", "riskFree": "6", "marketReturn": "10",
          "debt1": "0", "debtRate1": "0", "beta1": "1.2",
          "debt2": "10000000", "debtRate2": "8", "beta2": "1.3",
          "debt3": "20000000", "debtRate3": "10", "beta3": "1.8"}
TABLE_KEYS = tuple(f"{k}{p}" for p in PLANS for k in ("ks", "s", "v", "w"))
AMOUNT_KEYS = tuple(f"{k}{p}" for p in PLANS for k in ("s", "v")) + ("gain",)


def run(form):
    v = parse(form)
    return v, calc(v)


def show(name, form):
    v, r = run(form)
    if r["rule"]:
        print(f"  {name}: 整组规则 {r['rule']}")
        return v, r
    s = r["shown"]
    print(f"  {name}: 股权资本成本 {s['ks1']}% / {s['ks2']}% / {s['ks3']}%；股权价值 {s['s1']} / {s['s2']} / {s['s3']}；"
          f"企业价值 {s['v1']} / {s['v2']} / {s['v3']}；加权平均资本成本 {s['w1']}% / {s['w2']}% / {s['w3']}%；"
          f"税后息税前利润 {s['nopat']}；高出 {s['gain']}；论断 {r['best']} / {r['leverage']}")
    return v, r


print("== 样例 MA-46 ==")
sv, s = show("样例", SAMPLE)
EXPECT_SAMPLE = {"ks1": "10.80", "ks2": "11.20", "ks3": "13.20",
                 "s1": "34,722,222.22", "s2": "28,125,000.00", "s3": "17,045,454.55",
                 "v1": "34,722,222.22", "v2": "38,125,000.00", "v3": "37,045,454.55",
                 "w1": "10.80", "w2": "9.84", "w3": "10.12",
                 "nopat": "3,750,000.00", "gain": "3,402,777.78", "vTop": "38,125,000.00", "wTop": "9.84",
                 "winners": [2]}
check(s["shown"] == EXPECT_SAMPLE, f"样例 16 个值 {s['shown']}")
check((s["best"], s["leverage"]) == ("plan2", "adds"), "样例论断")
check(s["exact"][2]["s"] == 28_125_000_00 and s["exact"][2]["v"] == 38_125_000_00, "样例方案二精确为整数")

print("== 对照用例 ==")


def case(**kw):
    f = dict(SAMPLE)
    f.update({k: str(x) for k, x in kw.items()})
    return f


def swap(form, order):
    """把方案按 order（如 (2, 1, 3)）重新排成方案一、二、三。"""
    f = dict(form)
    for new, old in zip(PLANS, order):
        for k in ("debt", "debtRate", "beta"):
            f[f"{k}{new}"] = form[f"{k}{old}"]
    return f


A_FORM = case(beta2="2", beta3="2.5")
CASES = {
    "a": (A_FORM, "plan1", "none",
          {"ks2": "14.00", "s2": "22,500,000.00", "v2": "32,500,000.00", "ks3": "16.00", "v3": "34,062,500.00",
           "w1": "10.80", "w2": "11.54", "w3": "11.01", "gain": "0.00"}),
    "b": (case(beta3="1.5"), "plan3", "adds",
          {"ks3": "12.00", "s3": "18,750,000.00", "v3": "38,750,000.00", "w3": "9.68", "gain": "4,027,777.78"}),
    "c": (case(debt3="10000000", debtRate3="9.5", beta3="1.2"), "tie", "adds",
          {"ks3": "10.80", "s3": "28,125,000.00", "v3": "38,125,000.00", "w3": "9.84", "gain": "3,402,777.78"}),
    "d": (case(debt2="0", debtRate2="0", beta2="1.2", beta3="2.5"), "tie", "none",
          {"v1": "34,722,222.22", "v2": "34,722,222.22", "v3": "34,062,500.00", "gain": "0.00"}),
    "e": (swap(SAMPLE, (2, 1, 3)), "plan1", "adds", {"v1": "38,125,000.00", "v2": "34,722,222.22"}),
    "f": (swap(A_FORM, (2, 1, 3)), "plan2", "none", {"v2": "34,722,222.22", "gain": "0.00"}),
    "g": (swap(A_FORM, (2, 3, 1)), "plan3", "none", {"v3": "34,722,222.22", "gain": "0.00"}),
    "h": (swap(SAMPLE, (3, 1, 2)), "plan3", "adds", {"v3": "38,125,000.00", "gain": "3,402,777.78"}),
    "r": (case(debt3="10426136.37", debtRate3="8", beta3="1.32"), "plan3", "adds",
          {"v2": "38,125,000.00", "v3": "38,125,000.00", "w2": "9.84", "w3": "9.84", "gain": "3,402,777.78"}),
    "k": (case(debt1="5000000", debtRate1="5"), "plan2", "adds",
          {"ks1": "10.80", "s1": "32,986,111.11", "v1": "37,986,111.11", "w1": "9.87", "gain": "138,888.89"}),
    "w": (dict(ebit="999999999.99", taxRate="0", riskFree="0", marketReturn="0.01",
               debt1="999999999.99", debtRate1="0", beta1="0.01", debt2="0", debtRate2="30", beta2="0.01",
               debt3="999999999.99", debtRate3="30", beta3="5"), "plan1", "adds",
          {"ks1": "0.00", "s1": "999,999,999,990,000.00", "v1": "1,000,000,999,989,999.99",
           "v2": "999,999,999,990,000.00", "gain": "999,999,999.99", "w1": "0.00"}),
    "w′": (dict(ebit="0.01", taxRate="50", riskFree="20", marketReturn="40",
                debt1="0", debtRate1="30", beta1="5", debt2="0", debtRate2="0", beta2="0.01",
                debt3="0.01", debtRate3="30", beta3="5"), "plan2", "none",
           {"ks1": "120.00", "s1": "0.00", "v1": "0.00", "ks2": "20.20", "s2": "0.02", "v3": "0.01",
            "w1": "120.00", "w2": "20.20", "gain": "0.00"}),
}
W_CASE = {}
for name, (form, bst, lev, expect) in CASES.items():
    v, r = show(name, form)
    W_CASE[name] = {"shown": values(v, r), "best": r["best"], "leverage": r["leverage"]}
    check((r["best"], r["leverage"]) == (bst, lev), f"{name} 论断 {r['best']} {r['leverage']}")
    for k, want in expect.items():
        check(r["shown"][k] == want, f"{name} {k} {r['shown'][k]} != {want}")
s["shown"] = values(sv, s)
combos_seen = {(W_CASE[n]["best"], W_CASE[n]["leverage"]) for n in W_CASE} | {("plan2", "adds")}
check(combos_seen == {(a, b) for a in BEST for b in LEVERAGE}, f"8 个组合各有见证 {sorted(combos_seen)}")
_, rr = run(CASES["r"][0])
check(0 < rr["exact"][3]["v"] - rr["exact"][2]["v"] < Fr(1, 2), "r：方案三精确高出不足半分")
print(f"  r：方案三比方案二精确高出 {float(rr['exact'][3]['v'] - rr['exact'][2]['v']):.4f} 分，"
      "两者都显示 38,125,000.00，加权平均资本成本都显示 9.84%，论断选方案三")
_, rc = run(CASES["c"][0])
check(rc["exact"][2]["v"] == rc["exact"][3]["v"] and rc["exact"][2]["ks"] != rc["exact"][3]["ks"],
      "c：方案二、三债务相同、β 不同，企业价值精确相等")
print("  c：方案二、三债务都是 10,000,000.00，税前债务资本成本 8% / 9.5%、β 1.30 / 1.20，企业价值精确相等")
_, rk = run(CASES["k"][0])
check(rk["exact"][1]["ks"] == s["exact"][1]["ks"], "k：方案一 β 不变，Ks 不变")
print("  k：方案一借 5,000,000（5%）而 β 仍为 1.20：股权资本成本不变，企业价值升到 37,986,111.11；"
      "β 必须随债务调高，否则债务越多价值越高，论断只照所填数字判定")
_, rw2 = run(CASES["w′"][0])
check(0 < rw2["exact"][1]["v"] < Fr(1, 2), "w′：方案一企业价值精确为正、显示 0.00")
print(f"  w′：方案一企业价值精确 {float(rw2['exact'][1]['v']):.6f} 分，显示 0.00")

print("== 整组规则 ==")
for name, form, want in (("x1", case(marketReturn="6"), "market_not_above_risk_free"),
                         ("x2", case(marketReturn="5"), "market_not_above_risk_free"),
                         ("x3", case(debtRate3="25"), "interest_not_below_ebit"),
                         ("x4", case(debt2="70000000"), "interest_not_below_ebit"),
                         ("x5", case(marketReturn="6", debtRate3="25"), "market_not_above_risk_free")):
    _, r = show(name, form)
    check(r["rule"] == want, f"{name} 规则 {r['rule']}")
_, r_edge = show("x3′", case(debtRate3="24.99"))
check(r_edge["rule"] is None, "x3′：利息 4,998,000 < EBIT，不触发")
print("== 字段错误 ==")
FIELD_CASES = [
    ("n1", "ebit", "", "required"),
    ("n2", "beta2", "   ", "required"),
    ("n3", "taxRate", "25%", "invalid"),
    ("n4", "debt3", "-100", "invalid"),
    ("n5", "beta1", "1.205", "invalid"),
    ("n6", "debt2", "1" * 21, "invalid"),
    ("n7", "ebit", "0", "out_of_range"),
    ("n8", "beta3", "0", "out_of_range"),
    ("n9", "riskFree", "20.01", "out_of_range"),
    ("n10", "debtRate1", "30.01", "out_of_range"),
    ("n11", "taxRate", "50.01", "out_of_range"),
    ("n12", "marketReturn", "40.01", "out_of_range"),
]
for n, k, t, want in FIELD_CASES:
    got = field_issue(k, t)
    print(f"  {n}: {k} = {t!r} -> {got}")
    check(got == want, f"{n}")
for k, t, want in (("ebit", "0.01", None), ("ebit", "999999999.99", None), ("ebit", "1000000000", "out_of_range"),
                   ("debt1", "0", None), ("taxRate", "0", None), ("taxRate", "50", None), ("riskFree", "0", None),
                   ("marketReturn", "40", None), ("beta2", "0.01", None), ("beta2", "5", None),
                   ("beta2", "5.01", "out_of_range"), ("debtRate3", "30", None),
                   ("debt2", " 01000000.5 ", None)):
    check(field_issue(k, t) == want, f"边界 {k}={t!r}")
check(parse(case(debt2=" 01000000.5 "))["debt2"] == 100_000_050, "规范值 1,000,000.50")

print("== 宽度（各字段两端，Rm 取 Rf + 0.01 与 40.00）==")
widest = {"amount": (0, None), "pct": (0, None)}
for E in (1, MAX_MONEY):
    for T in (0, 5_000):
        for rf in (0, 2_000):
            for rm in (rf + 1, 4_000):
                for D in (0, 1, MAX_MONEY):
                    for kd in (0, 3_000):
                        for b in (1, 500):
                            v = {"ebit": E, "taxRate": T, "riskFree": rf, "marketReturn": rm}
                            for p in PLANS:
                                v.update({f"debt{p}": D if p == 1 else 0, f"debtRate{p}": kd, f"beta{p}": b})
                            r = calc(v)
                            if r["rule"]:
                                continue
                            for k in AMOUNT_KEYS:
                                if len(r["shown"][k]) > widest["amount"][0]:
                                    widest["amount"] = (len(r["shown"][k]), (k, r["shown"][k], E, T, rf, rm, D, kd, b))
                            for k in ("ks1", "w1"):
                                if len(r["shown"][k]) > widest["pct"][0]:
                                    widest["pct"] = (len(r["shown"][k]), (k, r["shown"][k], E, T, rf, rm, D, kd, b))
print("  最宽金额：", widest["amount"][0], "字符", widest["amount"][1])
print("  最宽百分数（不含 %）：", widest["pct"][0], "字符", widest["pct"][1])
WIDEST = widest["amount"][0]
check(WIDEST == WIDEST_LOCK, "最宽金额字符数")
check(widest["pct"][0] == 6, "最宽百分数 6 字符（200.00）")
check(len(W_CASE["w"]["shown"]["v1"]) == WIDEST, "w 达到最宽")

print("== 随机段（4,000 组，种子 99）==")
rng = random.Random(99)
counts, rules = {}, {}
shown_ties = 0
for _ in range(4000):
    E = rng.randint(1, 10 ** rng.randint(4, 11)) if rng.random() < 0.3 else rng.randint(1, 50) * 10 ** rng.randint(5, 8)
    E = min(E, MAX_MONEY)
    rf = rng.randint(0, 2_000) if rng.random() < 0.3 else rng.randint(200, 800)
    rm = rng.randint(0, 4_000) if rng.random() < 0.3 else rf + rng.randint(1, 1_000)
    v = {"ebit": E, "taxRate": rng.choice((0, 1_500, 2_500, rng.randint(0, 5_000))), "riskFree": rf,
         "marketReturn": min(rm, 4_000)}
    for p in PLANS:
        d = rng.randint(0, MAX_MONEY) if rng.random() < 0.1 else E * rng.randint(0, 12) // 2
        v.update({f"debt{p}": min(d, MAX_MONEY), f"debtRate{p}": rng.randint(0, 3_000) if rng.random() < 0.3
                  else rng.randint(300, 1_200), f"beta{p}": rng.randint(1, 500) if rng.random() < 0.3
                  else rng.randint(60, 250)})
    r = calc(v)
    if r["rule"]:
        rules[r["rule"]] = rules.get(r["rule"], 0) + 1
        continue
    key = (r["best"], r["leverage"])
    counts[key] = counts.get(key, 0) + 1
    vs = [r["shown"][f"v{p}"] for p in PLANS]
    if r["best"] != "tie" and vs.count(r["shown"]["vTop"]) > 1:
        shown_ties += 1
    check(max(len(r["shown"][k]) for k in AMOUNT_KEYS) <= WIDEST, "宽度越界")
for key in sorted(counts):
    print(f"  {key[0]} × {key[1]}: {counts[key]}")
print("  整组规则:", dict(sorted(rules.items())))
print("  企业价值显示相同但论断为单一方案:", shown_ties)
check(counts == RANDOM_COUNTS, f"随机段计数 {dict(sorted(counts.items()))}")
check(rules == RANDOM_RULES, f"随机段规则计数 {rules}")
check(shown_ties == RANDOM_SHOWN_TIES, "随机段显示并列计数")

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "息税前利润 {ebit}，所得税税率 {t}%，无风险报酬率 {rf}%，市场平均报酬率 {rm}%；"
               "三个方案的债务分别为 {d1}、{d2} 与 {d3}。",
         "en": "EBIT {ebit}, tax rate {t}%, risk-free rate {rf}%, market return {rm}%; "
               "debt {d1}, {d2} and {d3} in plans 1 to 3."}
METHOD = {"zh": "企业价值分别为 {v1}、{v2} 与 {v3}，加权平均资本成本分别为 {w1}%、{w2}% 与 {w3}%。",
          "en": "Enterprise values are {v1}, {v2} and {v3}; weighted average costs of capital are "
                "{w1}%, {w2}% and {w3}%."}
BEST_TEXT = {
    "zh": "方案{k}的企业价值最高、加权平均资本成本最低：两种方法都选方案{k}。",
    "en": "Plan {k} has the highest enterprise value and the lowest weighted average cost of capital: "
          "both methods choose plan {k}.",
}
TIE_TEXT = {
    "zh": "{names}的企业价值相等、加权平均资本成本也相等：两种方法都无法区分。",
    "en": "{names} tie on enterprise value and on weighted average cost of capital: neither method can tell "
          "them apart.",
}
LEVERAGE_TEXT = {
    ("zh", "adds"): "最高的企业价值比债务最少的方案高出 {gain}：这组数字下，举债提高了企业价值。",
    ("zh", "none"): "没有方案的企业价值高于债务最少的方案：这组数字下，增加债务没有提高企业价值。",
    ("en", "adds"): "The highest value exceeds the least-debt plan's by {gain}: here, borrowing adds value.",
    ("en", "none"): "No plan's value exceeds the least-debt plan's: here, more debt adds no value.",
}
CLOSE = {"zh": "每个方案的加权平均资本成本都等于税后息税前利润 {nopat} 除以企业价值，所以两种方法结论相同。",
         "en": "Each weighted average cost of capital is the after-tax EBIT, {nopat}, over enterprise value, "
               "so the methods agree."}
TEACH = {
    "zh": ["企业价值比较法：息税前利润永续不变、利润全部分配时，股权价值等于净利润除以股权资本成本，"
           "加上债务得企业价值，最高者最佳。",
           "资本成本比较法：加权平均资本成本最低者最佳；按市场价值加权时两法结论相同。",
           "多借债可多得利息抵税，但会推高股权与债务的资本成本。"],
    "en": ["Enterprise value method: with EBIT constant and all earnings paid out, equity is net income over "
           "the cost of equity; plus debt, that is enterprise value, and the highest is best.",
           "Cost of capital method: the lowest weighted average cost is best; at market weights both agree.",
           "Debt adds a tax shield but raises the costs of equity and debt."],
}
PRIN = {"zh": "管理会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Management accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
NEVER = ["分录", "一定", "保证", "应当", "建议", "每股收益", "无差别", "MM 理论", "权衡理论", "破产", "增长", "账面",
         "journal", "guarantee", "should", "recommend", "earnings per share", "indifference", "modigliani",
         "trade-off", "bankruptcy", "growth", "book value"]
TIE_SETS = ([1, 2], [1, 3], [2, 3], [1, 2, 3])


def names(lang, winners):
    if lang == "zh":
        parts = [f"方案{ZH_NUM[p]}" for p in winners]
        return "、".join(parts[:-1]) + "与" + parts[-1]
    nums = [str(p) for p in winners]
    return "Plans " + ", ".join(nums[:-1]) + " and " + nums[-1]


def best_text(lang, v, best):
    if best == "tie":
        return TIE_TEXT[lang].format(names=names(lang, v["winners"]), **{k: x for k, x in v.items() if k != "names"})
    p = int(best[-1])
    return BEST_TEXT[lang].format(k=ZH_NUM[p] if lang == "zh" else p, **v)


def answer(lang, v, best, leverage, teaching):
    sep = "" if lang == "zh" else " "
    body = [FACTS[lang].format(**v), METHOD[lang].format(**v), best_text(lang, v, best),
            LEVERAGE_TEXT[(lang, leverage)].format(**v), CLOSE[lang].format(**v)]
    text = OPEN[lang] + sep + sep.join(body)
    return text + ("\n\n" + PRIN[lang] if teaching else "")


AMT = "9" * WIDEST              # 只取长度：算得金额按实测最宽占位
wide = {k: AMT for k in AMOUNT_KEYS}
wide.update(ebit="999,999,999.99", t="50.00", rf="20.00", rm="40.00", nopat="999,999,999.99", vTop=AMT, wTop="200.00")
for p in PLANS:
    wide.update({f"d{p}": "999,999,999.99", f"kd{p}": "30.00", f"b{p}": "5.00", f"ks{p}": "200.00",
                 f"w{p}": "200.00"})
print(f"  各占位最宽：输入金额 14、算得金额 {WIDEST}、税后息税前利润 14、百分数 6、β 4 字符；并列取三方并列")
bounds = {}
COMBOS = [(a, b) for a in BEST for b in LEVERAGE]
for lang in ("zh", "en"):
    for te in (False, True):
        best_len = (0, None, None)
        for a, b in COMBOS:
            for winners in (TIE_SETS if a == "tie" else ([int(a[-1])],)):
                ln = len(answer(lang, dict(wide, winners=winners), a, b, te))
                best_len = max(best_len, (ln, a, b))
        bounds[(lang, te)] = best_len[0]
        print(f"  {lang}{' + 原理' if te else ''}: {best_len[0]}（最宽格 best={best_len[1]} leverage={best_len[2]}）")
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
check(bounds == D990_BOUNDS, f"D990 四格上界 {bounds}")
hits_total = 0
for lang in ("zh", "en"):
    for a, b in COMBOS:
        for v in (dict(wide, winners=[1, 2, 3] if a == "tie" else [1]), s["shown"]):
            text = answer(lang, v, a, b, True).lower()
            hits = [x for x in NEVER if x.lower() in text]
            hits_total += len(hits)
            check(not hits, f"NEVER {lang} {a} {b} {hits}")
print(f"  NEVER 清单（{len(NEVER)} 项）在 {len(COMBOS)} 个组合 × 中英 × 回答全文（开头句、事实句、方法句、两句论断、收尾句与原理段）中 {hits_total} 处")
for lang in ("zh", "en"):
    for p in PLANS:
        print(f"  {lang} best=plan{p}: {best_text(lang, s['shown'], f'plan{p}')}")
    for w in TIE_SETS:
        print(f"  {lang} tie {w}: {best_text(lang, dict(s['shown'], winners=w), 'tie')}")
lens = {}
for name, o in (("样例", {"shown": s["shown"], "best": s["best"], "leverage": s["leverage"]}),
                ("a", W_CASE["a"]), ("c", W_CASE["c"]), ("d", W_CASE["d"])):
    for lang in ("zh", "en"):
        text = answer(lang, o["shown"], o["best"], o["leverage"], True)
        lens[(name, lang)] = len(text)
        print(f"== {name} 回答（{lang} + 原理，{len(text)} 字符）==")
        print(text)
check(lens == ANSWER_LENS, f"样例与见证回答长度 {lens}")
print("ALL MATCH" if ok else "SOME MISMATCH")
