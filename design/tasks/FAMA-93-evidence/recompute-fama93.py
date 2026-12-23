# FAMA-93 (D1348) MA-43 保险储备：交货期内需求不确定时，按缺货成本与储存成本之和最低确定保险储备。PO 独立复算。
# 只用标准库与 Fraction。金额以分（整数）计，概率以 0.01% 计（合计 10000），需求量为整数件。
# 平均需求、保险储备、期望缺货量与各项成本都是精确分数，显示时各自半分远离零到 0.01（同 exact-decimal.ts:5）。
from fractions import Fraction as Fr
import random

LEVELS = 5
PCT = 10_000                    # 100.00% 以 0.01% 计
RANGES = {"ordersPerYear": (1, 999_999), "stockoutCostPerUnit": (0, 99_999_999),
          "carryingCostPerUnit": (0, 99_999_999)}
for i in range(1, LEVELS + 1):
    RANGES[f"demand{i}"] = (0, 9_999_999)
    RANGES[f"probability{i}"] = (0, PCT)
WHOLE = {f"demand{i}" for i in range(1, LEVELS + 1)}
RULES = ("probability_sum", "levels_not_increasing")

ok = True

def check(cond, m):
    global ok
    if not cond:
        ok = False
        print("MISMATCH:", m)

def rnd(q):
    s = -1 if q < 0 else 1
    q = abs(Fr(q))
    n = q.numerator // q.denominator
    if 2 * (q - n) >= 1:
        n += 1
    return s * n

def grp(units):
    return f"{units // 100:,}.{units % 100:02d}"

def two(q):
    """精确值（元或件）→ 两位小数、千位分组的显示文本，只舍入一次。"""
    return grp(rnd(Fr(q) * 100))

# ---------- 字段规则（照 MA-40：先 trim，20 字符，整数字段不带小数点，都不带符号） ----------
def field_issue(name, text):
    t = (text or "").strip()
    if t == "":
        return "required"
    if len(t) > 20:
        return "invalid"
    head, dot, tail = t.partition(".")
    if not (head.isascii() and head.isdigit()):
        return "invalid"
    if name in WHOLE:
        if dot:
            return "invalid"
        units = int(head)
    else:
        if dot and not (1 <= len(tail) <= 2 and tail.isascii() and tail.isdigit()):
            return "invalid"
        units = int(head) * 100 + (int(tail.ljust(2, "0")) if dot else 0)
    lo, hi = RANGES[name]
    return "out_of_range" if units < lo or units > hi else None

# ---------- 计算 ----------
def calc(N, Ku, Kc, d, P):
    """N、Ku、Kc 以分计；d 为 5 个整数需求量；P 为 5 个概率（0.01%）。"""
    o = dict(inp=(N, Ku, Kc, tuple(d), tuple(P)))
    if sum(P) != PCT:
        o["rule"] = "probability_sum"
        return o
    if any(d[i] >= d[i + 1] for i in range(LEVELS - 1)):
        o["rule"] = "levels_not_increasing"
        return o
    o["rule"] = None
    p = [Fr(x, PCT) for x in P]
    mean = sum(di * pi for di, pi in zip(d, p))
    orders, ku, kc = Fr(N, 100), Fr(Ku, 100), Fr(Kc, 100)
    points = [mean] + [di for di, x in zip(d, P) if x > 0 and di > mean]
    rows = []
    for R in points:
        B = R - mean
        S = sum(max(dj - R, 0) * pj for dj, pj in zip(d, p))
        SC = ku * S * orders
        CC = B * kc
        rows.append(dict(R=R, B=B, S=S, SC=SC, CC=CC, TC=SC + CC))
    for a, b in zip(rows, rows[1:]):
        check(a["B"] < b["B"] and a["S"] > b["S"], "候选按保险储备递增，期望缺货量递减")
    low = min(r["TC"] for r in rows)
    best = next(i for i, r in enumerate(rows) if r["TC"] == low)     # 并列取保险储备较小者
    opt = rows[best]
    check(all(opt["TC"] <= r["TC"] for r in rows), "最低总成本")
    o.update(mean=mean, rows=rows, best=best, tie=sum(r["TC"] == low for r in rows) > 1,
             safetyStock="positive" if opt["B"] > 0 else "none",
             stockout="remaining" if opt["S"] > 0 else "none")
    if opt["B"] > 0:
        check(opt["CC"] < rows[0]["SC"] - opt["SC"], "positive：储存成本低于减少的缺货成本")
    check((opt["S"] == 0) == all(x == 0 or di <= opt["R"] for di, x in zip(d, P)), "S = 0 ⇔ 超过再订货点的概率为 0")
    o["shown"] = dict(N=grp(N), Ku=grp(Ku), Kc=grp(Kc), mean=two(mean), B=two(opt["B"]), R=two(opt["R"]),
                      S=two(opt["S"]), SC=two(opt["SC"]), CC=two(opt["CC"]), TC=two(opt["TC"]),
                      **{f"d{i + 1}": f"{d[i]:,}" for i in range(LEVELS)},
                      **{f"p{i + 1}": grp(P[i]) for i in range(LEVELS)})
    o["table"] = [(two(r["B"]), two(r["SC"]), two(r["CC"]), two(r["TC"])) for r in rows]
    return o

SAMPLE = dict(N=12, Ku=4, Kc=3, d=(80, 90, 100, 110, 120), P=(5, 20, 50, 20, 5))

def var(**kw):
    x = dict(SAMPLE, **kw)
    return (round(x["N"] * 100), round(x["Ku"] * 100), round(x["Kc"] * 100), tuple(x["d"]),
            tuple(round(v * 100) for v in x["P"]))

def show(name, o):
    if o["rule"]:
        print(f"  {name}: 阻断 {o['rule']}")
        return
    sh = o["shown"]
    rows = "；".join(f"{b}{'（最低）' if i == o['best'] else ''} | {sc} | {cc} | {tc}"
                    for i, (b, sc, cc, tc) in enumerate(o["table"]))
    print(f"  {name}: 平均需求 {sh['mean']}；候选 [保险储备 | 缺货成本 | 储存成本 | 总成本] {rows}")
    print(f"      最低：保险储备 {sh['B']} 再订货点 {sh['R']} 期望缺货 {sh['S']} 缺货成本 {sh['SC']} 储存成本 {sh['CC']} "
          f"总成本 {sh['TC']}；{o['safetyStock']} / {o['stockout']}{'；并列' if o['tie'] else ''}")

def is_(o, ss, so, table=None, tie=False, **shown):
    check(o["rule"] is None, f"未阻断 {o['inp']}")
    if o["rule"]:
        return
    check((o["safetyStock"], o["stockout"]) == (ss, so), f"论断 {o['inp']}: {o['safetyStock']}/{o['stockout']}")
    check(o["tie"] == tie, f"并列 {o['inp']}")
    if table is not None:
        check(o["table"] == table, f"{o['inp']} 表 {o['table']} != {table}")
    for k, want in shown.items():
        check(o["shown"][k] == want, f"{o['inp']} {k}: {o['shown'][k]} != {want}")

print("== 样例 MA-43 ==")
s = calc(*var())
show("样例", s)
is_(s, "positive", "remaining",
    table=[("0.00", "144.00", "0.00", "144.00"), ("10.00", "24.00", "30.00", "54.00"), ("20.00", "0.00", "60.00", "60.00")],
    mean="100.00", B="10.00", R="110.00", S="0.50", SC="24.00", CC="30.00", TC="54.00")
check(s["best"] == 1 and s["mean"] == 100 and [r["S"] for r in s["rows"]] == [3, Fr(1, 2), 0], "样例精确值等于显示值")

print("== 论断见证（每个组合一例，只改所列字段）==")
CASES = {
    "a": (dict(P=(0, 0, 100, 0, 0)), ("none", "none"), False,
          [("0.00", "0.00", "0.00", "0.00")], dict(mean="100.00", B="0.00", R="100.00", S="0.00", TC="0.00")),
    "b": (dict(Ku=40), ("positive", "none"), False,
          [("0.00", "1,440.00", "0.00", "1,440.00"), ("10.00", "240.00", "30.00", "270.00"),
           ("20.00", "0.00", "60.00", "60.00")], dict(B="20.00", R="120.00", S="0.00", SC="0.00", CC="60.00", TC="60.00")),
    "c": (dict(Ku=0.5), ("none", "remaining"), False,
          [("0.00", "18.00", "0.00", "18.00"), ("10.00", "3.00", "30.00", "33.00"), ("20.00", "0.00", "60.00", "60.00")],
          dict(B="0.00", R="100.00", S="3.00", SC="18.00", CC="0.00", TC="18.00")),
}
W_CASE = {}
for name, (kw, (ss, so), tie, table, shown) in CASES.items():
    o = calc(*var(**kw))
    show(name, o)
    is_(o, ss, so, table=table, tie=tie, **shown)
    W_CASE[name] = o
REACH = {(o["safetyStock"], o["stockout"]) for o in [s, *W_CASE.values()]}
check(len(REACH) == 4, "4 个组合都可达")

print("== 对照用例 ==")
t = calc(*var(Ku=1))
show("t（并列：保险储备 0 与 10 总成本同为 36，取较小者）", t)
is_(t, "none", "remaining", tie=True,
    table=[("0.00", "36.00", "0.00", "36.00"), ("10.00", "6.00", "30.00", "36.00"), ("20.00", "0.00", "60.00", "60.00")],
    B="0.00", S="3.00", TC="36.00")
k0 = calc(*var(Kc=0))
show("k0（单位储存成本 0：取最大的保险储备）", k0)
is_(k0, "positive", "none", B="20.00", R="120.00", TC="0.00")
check(k0["best"] == len(k0["rows"]) - 1, "k0 取最后一个候选")
u0 = calc(*var(Ku=0))
show("u0（单位缺货成本 0：保险储备 0）", u0)
is_(u0, "none", "remaining", B="0.00", S="3.00", SC="0.00", TC="0.00")
both0 = calc(*var(Ku=0, Kc=0))
show("u0k0（两项成本都为 0：全部并列，取 0）", both0)
is_(both0, "none", "remaining", tie=True, B="0.00", TC="0.00")
m = calc(*var(P=(5, 15, 45, 30, 5)))
show("m（平均需求 101.5 不是整数）", m)
is_(m, "positive", "remaining",
    table=[("0.00", "166.80", "0.00", "166.80"), ("8.50", "24.00", "25.50", "49.50"), ("18.50", "0.00", "55.50", "55.50")],
    mean="101.50", B="8.50", R="110.00", S="0.50", TC="49.50")
check(m["mean"] == Fr(203, 2) and m["rows"][0]["S"] == Fr(139, 40), "m 精确：平均 101.5，保险储备 0 时期望缺货 3.475")
check(two(m["rows"][0]["S"]) == "3.48", "m 保险储备 0 的期望缺货 3.475 显示 3.48（半分远离零）")
r = calc(*var(N=12.5, Ku=4.02, Kc=3.33, P=(5, 15, 45, 30, 5)))
show("r（两项成本各有半分：显示的两项之和比总成本多 0.01）", r)
opt_r = r["rows"][r["best"]]
check(opt_r["SC"] == Fr(5025, 200) and opt_r["CC"] == Fr(5661, 200), "r 精确 25.125 与 28.305")
is_(r, "positive", "remaining", B="8.50", R="110.00", S="0.50", SC="25.13", CC="28.31", TC="53.43")
check(rnd(opt_r["SC"] * 100) + rnd(opt_r["CC"] * 100) == rnd(opt_r["TC"] * 100) + 1, "r 两项显示之和比总成本多 0.01")
z = calc(*var(d=(100, 101, 102, 103, 104), P=(99.99, 0.01, 0, 0, 0)))
show("z（期望缺货量精确为正而显示 0.00）", z)
is_(z, "none", "remaining", mean="100.00", B="0.00", R="100.00", S="0.00", SC="0.00", TC="0.00")
check(z["rows"][0]["S"] == Fr(9999, 100_000_000) and z["rows"][0]["S"] > 0, "z 精确期望缺货 0.00009999 > 0")
check(z["rows"][1]["B"] == Fr(9999, 10000), "z 另一候选保险储备 0.9999（显示 1.00）")
low = calc(*var(d=(0, 1, 2, 3, 4), N=0.01, Ku=0, Kc=0, P=(100, 0, 0, 0, 0)))
show("o（下限：需求量 0，年订货次数 0.01，两项成本 0）", low)
is_(low, "none", "none", mean="0.00", B="0.00", R="0.00", S="0.00", TC="0.00")

print("== 整组规则（依次判定）==")
print("  1 probability_sum：5 个概率合计不等于 100.00%")
print("  2 levels_not_increasing：需求量 1 < 需求量 2 < … < 需求量 5 不成立（概率为 0 的行也须递增）")
x1 = calc(*var(P=(5, 20, 50, 20, 4.99)))
x1b = calc(*var(P=(5, 20, 50, 20, 5.01)))
x2 = calc(*var(d=(80, 90, 100, 100, 120)))
x2b = calc(*var(d=(80, 90, 100, 110, 120), P=(5, 20, 75, 0, 0)))
x2c = calc(*var(d=(80, 90, 100, 110, 105), P=(5, 20, 75, 0, 0)))
x12 = calc(*var(d=(120, 110, 100, 90, 80), P=(5, 20, 50, 20, 6)))
for nm, o, want in (("x1（合计 99.99%）", x1, "probability_sum"), ("x1′（合计 100.01%）", x1b, "probability_sum"),
                    ("x2（需求量 3、4 相等）", x2, "levels_not_increasing"),
                    ("x2′（概率为 0 的行仍递增，允许）", x2b, None),
                    ("x2″（概率为 0 的需求量 5 小于需求量 4）", x2c, "levels_not_increasing"),
                    ("x1+x2（同时违反，只报第一条）", x12, "probability_sum")):
    print(f"  {nm} → {o['rule']}")
    check(o["rule"] == want, nm)
show("x2′", x2b)
is_(x2b, "positive", "none", table=[("0.00", "108.00", "0.00", "108.00"), ("3.00", "0.00", "9.00", "9.00")],
    mean="97.00", B="3.00", R="100.00", S="0.00", TC="9.00")
check(x2b["mean"] == 97 and len(x2b["rows"]) == 2, "x2′ 概率为 0 的 110、120 不作候选：只有 97 与 100 两行")

print("== 字段错误 ==")
NCASES = [("n1", "ordersPerYear", "", "required"), ("n2", "stockoutCostPerUnit", "   ", "required"),
          ("n3", "demand1", "80.5", "invalid"), ("n4", "probability2", "-0", "invalid"),
          ("n5", "carryingCostPerUnit", "1e3", "invalid"), ("n6", "demand3", "1" * 21, "invalid"),
          ("n7", "ordersPerYear", "0", "out_of_range"), ("n8", "probability3", "100.01", "out_of_range"),
          ("n9", "demand5", "10000000", "out_of_range"), ("n10", "stockoutCostPerUnit", "1000000", "out_of_range")]
for nm, f, txt, want in NCASES:
    got = field_issue(f, txt)
    print(f"  {nm} {f} = {txt!r} → {got}")
    check(got == want, nm)
for f, txt in (("demand1", "0"), ("demand5", "9999999"), ("probability1", "0.00"), ("probability1", "100"),
               ("probability4", " 05.5 "), ("ordersPerYear", "0.01"), ("ordersPerYear", "9999.99"),
               ("stockoutCostPerUnit", "0"), ("carryingCostPerUnit", "999999.99"), ("demand2", " 090 ")):
    check(field_issue(f, txt) is None, f"有效 {f} {txt!r}")
check(field_issue("demand2", "90.0") == "invalid" and field_issue("ordersPerYear", "12.345") == "invalid",
      "整数字段不带小数点；两位小数字段至多 2 位")

print("== 宽度 ==")
w = calc(*var(N=9999.99, Ku=999_999.99, Kc=999_999.99, d=(0, 1, 2, 3, 9_999_999), P=(50, 0, 0, 0, 50)))
show("w", w)
S_MAX = Fr(9_999_999, 4)
check(w["rows"][0]["S"] == S_MAX, "w 保险储备 0 的期望缺货量取到上界 9,999,999 ÷ 4")
SC_MAX = Fr(99_999_999, 100) * S_MAX * Fr(999_999, 100)
CC_MAX = Fr(9_999_999) * Fr(99_999_999, 100)
BOUND = {"qty": len(two(9_999_999)), "cost": len(two(SC_MAX + CC_MAX))}
print("  期望缺货量上界", two(S_MAX), "；缺货成本上界", two(SC_MAX), "；储存成本上界", two(CC_MAX))
is_(w, "positive", "none", mean="4,999,999.50", B="4,999,999.50", R="9,999,999.00", S="0.00",
    table=[("0.00", two(SC_MAX), "0.00", two(SC_MAX)),
           ("4,999,999.50", "0.00", "4,999,999,450,000.01", "4,999,999,450,000.01")])
def widths(o):
    qty = [o["shown"][k] for k in ("mean", "B", "R", "S")] + [row[0] for row in o["table"]]
    cost = [o["shown"][k] for k in ("SC", "CC", "TC")] + [c for row in o["table"] for c in row[1:]]
    return dict(qty=max(map(len, qty)), cost=max(map(len, cost)))
print("  上界", BOUND, "w 实测", widths(w))
check(BOUND == {"qty": 12, "cost": 25} and widths(w) == {"qty": 12, "cost": 25}, "宽度上界 12 / 25 都由 w 取到")
sample_w = max(widths(o)["cost"] for o in [s, *W_CASE.values()])
print("  样例与见证成本最宽", sample_w)
check(sample_w == 8, "样例与见证成本最宽 8 字符（1,440.00）")

print("== 随机段（种子 93，4,000 组）==")
rng = random.Random(93)
def cents(hi):
    return 0 if rng.random() < 0.05 else min(hi, round(10 ** rng.uniform(0, 8)))
def levels():
    top = rng.choice((200, 2_000, 9_999_999))
    return sorted(rng.sample(range(0, top + 1), LEVELS))
def probs():
    used = rng.randint(1, LEVELS)
    cuts = sorted(rng.sample(range(1, PCT), used - 1))
    parts = [b - a for a, b in zip([0, *cuts], [*cuts, PCT])]
    P = [0] * LEVELS
    for i, x in zip(sorted(rng.sample(range(LEVELS), used)), parts):
        P[i] = x
    return P
counts, rules, ties, bad, rows_max = {}, {}, 0, 0, 0
for _ in range(4000):
    N = max(1, min(999_999, round(10 ** rng.uniform(0, 6))))
    Ku, Kc = cents(99_999_999), cents(99_999_999)
    if rng.random() < 0.3:
        Ku, Kc = rng.randint(0, 1000), rng.randint(0, 1000)
    d, P = levels(), probs()
    if rng.random() < 0.05:
        P[rng.randrange(LEVELS)] += rng.choice((-1, 1))
        P = [max(0, x) for x in P]
    if rng.random() < 0.05:
        i = rng.randrange(LEVELS - 1)
        d[i + 1] = d[i]
    o = calc(N, Ku, Kc, d, P)
    if o["rule"]:
        rules[o["rule"]] = rules.get(o["rule"], 0) + 1
        continue
    key = (o["safetyStock"], o["stockout"])
    counts[key] = counts.get(key, 0) + 1
    ties += o["tie"]
    rows_max = max(rows_max, len(o["rows"]))
    wd = widths(o)
    if any(wd[x] > BOUND[x] for x in BOUND) or len(o["table"][0]) > 4:
        bad += 1
for key in [(a, b) for a in ("none", "positive") for b in ("none", "remaining")]:
    print(f"  safetyStock={key[0]} stockout={key[1]}: {counts.get(key, 0)}")
for key in RULES:
    print(f"  阻断 {key}: {rules.get(key, 0)}")
print("  并列（取较小保险储备）:", ties, "；候选行数最多:", rows_max)
print("  超出宽度上界（应为 0）:", bad)
check(bad == 0 and rows_max <= LEVELS, "随机段宽度与行数")
print("  RANDOM", sorted(counts.items()), sorted(rules.items()), ties)
check(counts == {("none", "none"): 749, ("none", "remaining"): 1263, ("positive", "none"): 1567,
                 ("positive", "remaining"): 103}, "随机段论断计数")
check(rules == {"probability_sum": 142, "levels_not_increasing": 176}, "随机段规则计数")
check(ties == 5, "随机段并列计数")

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "年订货 {N} 次，单位缺货成本 {Ku}，单位年储存变动成本 {Kc}；交货期内需求量 {d1}、{d2}、{d3}、{d4}、{d5} 的概率依次为 {p1}%、{p2}%、{p3}%、{p4}%、{p5}%。",
         "en": "Orders per year {N}, stockout cost per unit {Ku}, annual carrying cost per unit {Kc}; lead-time demand {d1}, {d2}, {d3}, {d4}, {d5} with probabilities {p1}%, {p2}%, {p3}%, {p4}%, {p5}%."}
METHOD = {"zh": "交货期平均需求 {mean}，再订货点 {R}；年缺货成本 {SC}，保险储备年储存成本 {CC}，合计 {TC}。",
          "en": "Mean lead-time demand is {mean} and the reorder point {R}; annual stockout cost {SC}, safety stock carrying cost {CC}, total {TC}."}
SAFETY = {
    ("zh", "none"): "不设保险储备时总成本最低，再订货点就是交货期平均需求。",
    ("zh", "positive"): "保险储备 {B} 时总成本最低：它的年储存成本低于它减少的年缺货成本。",
    ("en", "none"): "Total cost is lowest with no safety stock, so the reorder point is the mean lead-time demand.",
    ("en", "positive"): "Total cost is lowest with {B} of safety stock: its carrying cost is below the stockout cost it saves.",
}
STOCKOUT = {
    ("zh", "none"): "此时交货期需求超过再订货点的概率为 0，每次期望缺货量为 0。",
    ("zh", "remaining"): "此时仍可能缺货，每次期望缺货量 {S}。",
    ("en", "none"): "Demand then exceeds the reorder point with probability 0, so expected shortage is 0.",
    ("en", "remaining"): "Shortages are still possible: expected shortage per order is {S}.",
}
TEACH = {
    "zh": ["交货期内需求不确定时，再订货点 = 交货期平均需求 + 保险储备。",
           "年缺货成本 = 单位缺货成本 × 每次期望缺货量 × 年订货次数，保险储备的储存成本 = 保险储备 × 单位年储存变动成本。",
           "以平均需求及高于它的各需求量依次作再订货点，取两项成本合计最低者。"],
    "en": ["With uncertain lead-time demand, reorder point = mean lead-time demand + safety stock.",
           "Annual stockout cost = stockout cost per unit × expected shortage per order × orders per year; carrying cost = safety stock × carrying cost per unit.",
           "The mean and each higher demand level are tried as the reorder point, and the lowest total of the two costs is taken."],
}
PRIN = {"zh": "管理会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Management accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
NEVER = ["分录", "一定", "保证", "应当", "建议", "最优", "最佳", "经济订货量", "服务水平", "正态分布", "标准差",
         "journal", "guarantee", "should", "recommend", "optimal", "best", "economic order quantity", "eoq",
         "service level", "normal distribution", "standard deviation"]
COMBOS = [(a, b) for a in ("none", "positive") for b in ("none", "remaining")]
def answer(lang, v, ss, so, teaching):
    sep = "" if lang == "zh" else " "
    body = [FACTS[lang].format(**v), METHOD[lang].format(**v), SAFETY[(lang, ss)].format(**v),
            STOCKOUT[(lang, so)].format(**v)]
    text = OPEN[lang] + sep + sep.join(body)
    return text + ("\n\n" + PRIN[lang] if teaching else "")
QTY, COST = two(9_999_999), two(SC_MAX + CC_MAX)
widest = dict(N="9,999.99", Ku="999,999.99", Kc="999,999.99", mean=QTY, B=QTY, R=QTY, S=two(S_MAX),
              SC=COST, CC=COST, TC=COST,
              **{f"d{i}": "9,999,999" for i in range(1, LEVELS + 1)}, **{f"p{i}": "100.00" for i in range(1, LEVELS + 1)})
print("  各占位最宽：次数 8、单位成本 10、需求量 9、概率 6、数量 12、成本 25 字符（成本取缺货成本与储存成本上界之和）")
bounds = {}
for lang in ("zh", "en"):
    for te in (False, True):
        mx = max((len(answer(lang, widest, a, b, te)), a, b) for a, b in COMBOS)
        bounds[(lang, te)] = mx[0]
        print(f"  {lang}{' + 原理' if te else ''}: {mx[0]}（最宽格 safetyStock={mx[1]} stockout={mx[2]}）")
print("  BOUNDS", bounds)
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
check(bounds == {("zh", False): 402, ("zh", True): 549, ("en", False): 725, ("en", True): 1134}, "D990 四格上界")
for lang in ("zh", "en"):
    for a, b in COMBOS:
        for v in (widest, s["shown"]):
            text = answer(lang, v, a, b, True).lower()
            hits = [x for x in NEVER if x.lower() in text]
            check(not hits, f"NEVER {lang} {a} {b} {hits}")
print(f"  NEVER 清单在 {len(COMBOS)} 个组合 × 中英回答全文（教学开）中 0 处")
lens = {}
for name, o in (("样例", s), ("a", W_CASE["a"]), ("b", W_CASE["b"]), ("c", W_CASE["c"])):
    for lang in ("zh", "en"):
        text = answer(lang, o["shown"], o["safetyStock"], o["stockout"], True)
        lens[(name, lang)] = len(text)
        print(f"== {name} 回答（{lang} + 原理，{len(text)} 字符）==")
        print(text)
print("  LENS", lens)
check(lens == {("样例", "zh"): 406, ("样例", "en"): 983, ("a", "zh"): 402, ("a", "en"): 987, ("b", "zh"): 416,
               ("b", "en"): 1001, ("c", "zh"): 395, ("c", "en"): 972}, "样例与见证回答长度")
print("ALL MATCH" if ok else "SOME MISMATCH")
