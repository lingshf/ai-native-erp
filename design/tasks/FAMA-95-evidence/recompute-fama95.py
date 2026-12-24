# FAMA-95 (D1353) MA-44 陆续供应和使用的经济订货量与自制外购比较。PO 独立复算。
# 只用标准库（Fraction、math.isqrt、decimal）。金额与每日数量以分（0.01）计，储存变动成本率以 0.01% 计，年需要量为整数件。
# 平方根的显示：照 MA-20（economic-order-quantity-calc.ts:99、:108），先取 ⌊√⌊x·10⁶⌋⌋（千分位），再 (+5)//10，
# 等于精确值四舍五入（半分进位）到 0.01；另用 decimal（60 位精度、ROUND_HALF_UP）逐值交叉核对。
# 有理数（单位储存变动成本、购置成本）照 exact-decimal.ts:5 半分远离零，只舍入一次。
from decimal import Decimal, getcontext, ROUND_HALF_UP
from fractions import Fraction as Fr
from math import isqrt
import random
import sys

sys.stdout.reconfigure(encoding="utf-8", newline="\n")

getcontext().prec = 60
CENT_MAX = 99_999_999
RANGES = {"annualDemand": (1, 9_999_999), "dailyUsage": (1, CENT_MAX), "carryingRate": (1, 10_000),
          "setupCost": (1, CENT_MAX), "makeUnitCost": (1, CENT_MAX), "dailyOutput": (1, CENT_MAX),
          "orderCost": (1, CENT_MAX), "buyUnitPrice": (1, CENT_MAX)}
WHOLE = {"annualDemand"}
RULES = ("output_not_above_usage",)

ok = True
decimal_checked = 0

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
    """有理数（元或件）→ 两位小数、千位分组，只舍入一次。"""
    return grp(rnd(Fr(q) * 100))

def sq_units(x2):
    """√x2（x2 为非负有理数）的显示值，以 0.01 计；方法同 MA-20。另用 decimal 交叉核对。"""
    global decimal_checked
    x2 = Fr(x2)
    thousandths = isqrt(x2.numerator * 1_000_000 // x2.denominator)
    units = (thousandths + 5) // 10
    dec = (Decimal(x2.numerator) / Decimal(x2.denominator)).sqrt().quantize(Decimal("0.01"), ROUND_HALF_UP)
    check(int(dec * 100) == units, f"isqrt 与 decimal 不一致 {x2}")
    decimal_checked += 1
    return units

def sq(x2):
    return grp(sq_units(x2))

def sgn(x):
    return (x > 0) - (x < 0)

def sgn_lin(a, s, b):
    """sign(a + s·√b)：a 为有理数，s ∈ {−1, 0, 1}，b ≥ 0 为有理数。"""
    if s == 0 or b == 0:
        return sgn(a)
    if s > 0:
        return 1 if a >= 0 else sgn(b - a * a)
    return -1 if a <= 0 else sgn(a * a - b)

def sgn_diff(x, A, B):
    """sign(x + √A − √B)，精确，不用浮点：先看 x + √A 的符号，非负时两边平方。"""
    if sgn_lin(x, 1, A) < 0:
        return -1
    return sgn_lin(x * x + A - B, sgn(x), 4 * x * x * A)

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
def column(D, d, r, K, U, p):
    """一列：p 为 None 时是外购（一次到货，基本模型）。d、K、U、p 以分计，r 以 0.01% 计。"""
    kc = Fr(U * r, 10 ** 6)
    f = Fr(1) if p is None else Fr(p - d, p)
    k = Fr(K, 100)
    q2 = 2 * k * D / (kc * f)
    c = dict(kc=kc, q2=q2, max2=q2 * f * f, lots2=Fr(D * D) / q2, tc2=2 * k * D * kc * f,
             days2=None if p is None else q2 / (Fr(p, 100) ** 2), du=Fr(D * U, 100))
    tc_units = sq_units(c["tc2"])
    c["shown"] = dict(kc=two(kc), q=sq(q2), days="—" if p is None else sq(c["days2"]), max=sq(c["max2"]),
                      avg=sq(c["max2"] / 4), lots=sq(c["lots2"]), tc=grp(tc_units), du=two(c["du"]),
                      total=grp(rnd(c["du"] * 100) + tc_units))
    return c

ROWS = ("kc", "q", "days", "max", "avg", "lots", "tc", "du", "total")

def calc(D, d, r, Km, Um, p, Kb, Ub):
    o = dict(inp=(D, d, r, Km, Um, p, Kb, Ub))
    if p <= d:
        o["rule"] = "output_not_above_usage"
        return o
    o["rule"] = None
    m, b = column(D, d, r, Km, Um, p), column(D, d, r, Kb, Ub, None)
    diff = sgn_diff(m["du"] - b["du"], m["tc2"], b["tc2"])
    o.update(make=m, buy=b, diff=diff, cheaper={-1: "make", 1: "buy", 0: "same"}[diff],
             tradeOff="yes" if sgn(m["du"] - b["du"]) * sgn(m["tc2"] - b["tc2"]) < 0 else "no")
    o["table"] = [(m["shown"][k], b["shown"][k]) for k in ROWS]
    o["shown"] = dict(D=f"{D:,}", d=grp(d), r=grp(r), Km=grp(Km), Um=grp(Um), p=grp(p), Kb=grp(Kb), Ub=grp(Ub),
                      Qm=m["shown"]["q"], days=m["shown"]["days"], maxm=m["shown"]["max"], TCm=m["shown"]["tc"],
                      DUm=m["shown"]["du"], Tm=m["shown"]["total"], Qb=b["shown"]["q"], TCb=b["shown"]["tc"],
                      DUb=b["shown"]["du"], Tb=b["shown"]["total"])
    return o

def decimal_diff(o):
    """旁证：60 位 decimal 算出的“自制总成本 − 外购总成本”。"""
    m, b = o["make"], o["buy"]
    root = lambda x: (Decimal(x.numerator) / Decimal(x.denominator)).sqrt()
    du = lambda x: Decimal(x.numerator) / Decimal(x.denominator)
    return du(m["du"]) + root(m["tc2"]) - du(b["du"]) - root(b["tc2"])

SAMPLE = dict(D=3600, d=10, r=20, Km=600, Um=3, p=50, Kb=10, Ub=4)

def var(**kw):
    x = dict(SAMPLE, **kw)
    return (x["D"], *(round(Fr(str(x[k])) * 100) for k in ("d", "r", "Km", "Um", "p", "Kb", "Ub")))

NAMES = ("单位储存变动成本", "经济批量", "每批送货天数", "最高库存", "平均库存", "年批次", "存货相关总成本",
         "加：购置成本", "总成本")

def show(name, o):
    if o["rule"]:
        print(f"  {name}: 阻断 {o['rule']}")
        return
    print(f"  {name}: [项目 | 自制 | 外购]")
    for nm, (a, b) in zip(NAMES, o["table"]):
        print(f"      {nm} | {a} | {b}")
    print(f"      论断：cheaper={o['cheaper']} tradeOff={o['tradeOff']}")

def is_(o, cheaper, trade, table=None, **shown):
    check(o["rule"] is None, f"未阻断 {o['inp']}")
    if o["rule"]:
        return
    check((o["cheaper"], o["tradeOff"]) == (cheaper, trade), f"论断 {o['inp']}: {o['cheaper']}/{o['tradeOff']}")
    if table is not None:
        check(o["table"] == table, f"{o['inp']} 表 {o['table']} != {table}")
    for k, want in shown.items():
        check(o["shown"][k] == want, f"{o['inp']} {k}: {o['shown'][k]} != {want}")

print("== 样例 MA-44 ==")
s = calc(*var())
show("样例", s)
is_(s, "make", "yes", table=[
    ("0.60", "0.80"), ("3,000.00", "300.00"), ("60.00", "—"), ("2,400.00", "300.00"), ("1,200.00", "150.00"),
    ("1.20", "12.00"), ("1,440.00", "240.00"), ("10,800.00", "14,400.00"), ("12,240.00", "14,640.00")])
check(s["make"]["q2"] == 3000 ** 2 and s["make"]["tc2"] == 1440 ** 2 and s["buy"]["q2"] == 300 ** 2
      and s["buy"]["tc2"] == 240 ** 2 and s["make"]["lots2"] == Fr(36, 25), "样例每个平方根都是精确值，显示值即精确值")

print("== 论断见证（6 个组合各一例，只改所列字段）==")
CASES = {
    "a": (dict(Km=6), ("make", "no"),
          [("0.60", "0.80"), ("300.00", "300.00"), ("6.00", "—"), ("240.00", "300.00"), ("120.00", "150.00"),
           ("12.00", "12.00"), ("144.00", "240.00"), ("10,800.00", "14,400.00"), ("10,944.00", "14,640.00")]),
    "b": (dict(Km=5400), ("buy", "yes"),
          [("0.60", "0.80"), ("9,000.00", "300.00"), ("180.00", "—"), ("7,200.00", "300.00"), ("3,600.00", "150.00"),
           ("0.40", "12.00"), ("4,320.00", "240.00"), ("10,800.00", "14,400.00"), ("15,120.00", "14,640.00")]),
    "c": (dict(Um=4, Km=200), ("buy", "no"),
          [("0.80", "0.80"), ("1,500.00", "300.00"), ("30.00", "—"), ("1,200.00", "300.00"), ("600.00", "150.00"),
           ("2.40", "12.00"), ("960.00", "240.00"), ("14,400.00", "14,400.00"), ("15,360.00", "14,640.00")]),
    "e": (dict(Km=337.5, Ub=3.24), ("same", "yes"),
          [("0.60", "0.65"), ("2,250.00", "333.33"), ("45.00", "—"), ("1,800.00", "333.33"), ("900.00", "166.67"),
           ("1.60", "10.80"), ("1,080.00", "216.00"), ("10,800.00", "11,664.00"), ("11,880.00", "11,880.00")]),
    "f": (dict(Um=4, Km=12.5), ("same", "no"),
          [("0.80", "0.80"), ("375.00", "300.00"), ("7.50", "—"), ("300.00", "300.00"), ("150.00", "150.00"),
           ("9.60", "12.00"), ("240.00", "240.00"), ("14,400.00", "14,400.00"), ("14,640.00", "14,640.00")]),
}
W_CASE = {}
for name, (kw, (ch, tr), table) in CASES.items():
    o = calc(*var(**kw))
    show(name, o)
    is_(o, ch, tr, table=table)
    W_CASE[name] = o
REACH = {(o["cheaper"], o["tradeOff"]) for o in [s, *W_CASE.values()]}
check(len(REACH) == 6, "6 个组合都可达")
check(W_CASE["e"]["make"]["tc2"] == 1080 ** 2 and W_CASE["e"]["buy"]["tc2"] == 216 ** 2
      and W_CASE["e"]["buy"]["kc"] == Fr(648, 1000), "e 精确：自制 10,800 + 1,080 = 外购 11,664 + 216 = 11,880；外购单位储存变动成本 0.648 显示 0.65")

print("== 对照用例 ==")
g = calc(*var(Km=25, Um=10, p=30))
show("g（平方根不尽：各值由精确值舍入一次）", g)
is_(g, "buy", "no", Qm="367.42", days="12.25", maxm="244.95", TCm="489.90", DUm="36,000.00", Tm="36,489.90")
check(g["table"][4][0] == "122.47" and g["table"][5][0] == "9.80", "g 平均库存 122.47、年批次 9.80")
check(g["make"]["q2"] == 135_000, "g 精确 Q² = 135,000（Q = 367.4234…）")
h = calc(*var(D=3721, Km=15.36))
show("h（年批次精确为 7.625：半分进位显示 7.63）", h)
is_(h, "make", "no", Qm="488.00", days="9.76", maxm="390.40", TCm="234.24", Tm="11,397.24",
    Qb="305.00", TCb="244.00", Tb="15,128.00")
check(h["make"]["lots2"] == Fr(61, 8) ** 2 and h["table"][5] == ("7.63", "12.20"), "h 年批次 7.625 → 7.63（不是 7.62）")
check(h["table"][4][0] == "195.20", "h 平均库存 195.20")
t = calc(*var(Km=82.8, Ub=3.09))
show("t（两列总成本都显示 11,334.94，精确值自制低约 0.0045）", t)
is_(t, "make", "yes", Tm="11,334.94", Tb="11,334.94", TCm="534.94", TCb="210.94", DUm="10,800.00", DUb="11,124.00")
check(t["diff"] == -1 and -Decimal("0.005") < decimal_diff(t) < Decimal("-0.004"), "t 精确差在 −0.005 与 −0.004 之间")
lo = calc(*var(D=1, d=0.01, r=0.01, Km=0.01, Um=0.01, p=0.02, Kb=0.01, Ub=0.01))
show("o（下限：各字段取最小合法值）", lo)
is_(lo, "make", "no", Qm="200.00", days="10,000.00", maxm="100.00", TCm="0.00", DUm="0.01",
    Tm="0.01", Qb="141.42", TCb="0.00", Tb="0.01")
check(lo["table"][0] == ("0.00", "0.00") and lo["make"]["kc"] == Fr(1, 10 ** 6), "o 单位储存变动成本精确 0.000001，显示 0.00")

print("== 整组规则 ==")
print("  1 output_not_above_usage：日产量不高于每日耗用量（陆续供应模型要求 p > d）")
x1 = calc(*var(p=10))
x2 = calc(*var(p=9.99))
x3 = calc(*var(p=10.01))
for nm, o, want in (("x1（日产量 = 每日耗用量 10）", x1, "output_not_above_usage"),
                    ("x2（日产量 9.99 < 10）", x2, "output_not_above_usage"),
                    ("x3（日产量 10.01，只高 0.01，允许）", x3, None)):
    print(f"  {nm} → {o['rule']}")
    check(o["rule"] == want, nm)
show("x3", x3)
is_(x3, "make", "no", Qm="84,895.23", days="8,481.04", maxm="84.81", TCm="50.89", Tm="10,850.89")
check(x3["make"]["max2"] < 85 ** 2 and x3["make"]["q2"] > 84_895 ** 2, "x3 日产量只比耗用量高 0.01：经济批量很大，最高库存很小")

print("== 字段错误 ==")
NCASES = [("n1", "annualDemand", "", "required"), ("n2", "setupCost", "   ", "required"),
          ("n3", "annualDemand", "3600.5", "invalid"), ("n4", "dailyUsage", "-0", "invalid"),
          ("n5", "orderCost", "1e3", "invalid"), ("n6", "buyUnitPrice", "1" * 21, "invalid"),
          ("n7", "annualDemand", "0", "out_of_range"), ("n8", "carryingRate", "100.01", "out_of_range"),
          ("n9", "dailyOutput", "0", "out_of_range"), ("n10", "makeUnitCost", "1000000", "out_of_range")]
for nm, f, txt, want in NCASES:
    got = field_issue(f, txt)
    print(f"  {nm} {f} = {txt!r} → {got}")
    check(got == want, nm)
for f, txt in (("annualDemand", "1"), ("annualDemand", "9999999"), ("carryingRate", "0.01"), ("carryingRate", "100"),
               ("dailyUsage", " 010.5 "), ("dailyOutput", "999999.99"), ("setupCost", "0.01"),
               ("buyUnitPrice", "999999.99"), ("annualDemand", " 03600 ")):
    check(field_issue(f, txt) is None, f"有效 {f} {txt!r}")
check(field_issue("annualDemand", "3600.0") == "invalid" and field_issue("setupCost", "600.005") == "invalid"
      and field_issue("carryingRate", "0") == "out_of_range" and field_issue("orderCost", "0.00") == "out_of_range",
      "整数字段不带小数点；两位小数字段至多 2 位；下限 0.01")

print("== 宽度 ==")
QTY_ROWS, COST_ROWS = (1, 2, 3, 4, 5), (0, 6, 7, 8)
def widths(o):
    qty = [c for i in QTY_ROWS for c in o["table"][i] if c != "—"]
    cost = [c for i in COST_ROWS for c in o["table"][i]]
    return dict(qty=max(map(len, qty)), cost=max(map(len, cost)))
w = calc(*var(D=9_999_999, d=999_999.98, r=0.01, Km=999_999.99, Um=0.01, p=999_999.99, Kb=999_999.99, Ub=999_999.99))
show("w（数量上界：自制经济批量）", w)
w2 = calc(*var(D=9_999_999, d=0.01, r=100, Km=999_999.99, Um=999_999.99, p=999_999.99, Kb=999_999.99,
               Ub=999_999.99))
show("w2（金额上界：外购总成本）", w2)
BOUND = {"qty": len(w["shown"]["Qm"]), "cost": len(w2["shown"]["Tb"])}
print("  上界", BOUND, "w", widths(w), "w2", widths(w2), "；数量", w["shown"]["Qm"], "；金额", w2["shown"]["Tb"])
check(BOUND == {"qty": 21, "cost": 21} and widths(w)["qty"] == 21 and widths(w2)["cost"] == 21
      and w["shown"]["Qm"] == "44,721,356,866,714.19" and w2["shown"]["Tb"] == "10,004,471,035,686.68",
      "宽度上界 21 / 21 分别由 w 的自制经济批量、w2 的外购总成本取到")
w3 = calc(*var(D=9_999_999, d=0.01, r=0.01, Km=999_999.99, Um=0.01, p=0.02, Kb=999_999.99, Ub=0.01))
show("w3（送货天数与外购经济订货量的上界）", w3)
# 回答各占位的上界：每项都由上式在合法域上单调取到（见本书“宽度”一节）
PH = {"Qm": w["shown"]["Qm"], "Qb": w3["shown"]["Qb"], "days": w3["shown"]["days"], "TCm": w2["shown"]["TCb"],
      "TCb": w2["shown"]["TCb"], "DUm": w2["shown"]["DUb"], "DUb": w2["shown"]["DUb"], "Tm": w2["shown"]["Tb"],
      "Tb": w2["shown"]["Tb"]}
print("  占位上界", {k: (v, len(v)) for k, v in PH.items()})
check({k: len(v) for k, v in PH.items()} == {"Qm": 21, "Qb": 16, "days": 18, "TCm": 16, "TCb": 16, "DUm": 20,
                                             "DUb": 20, "Tm": 21, "Tb": 21}, "回答占位上界")
sample_w = max(max(widths(o).values()) for o in [s, *W_CASE.values()])
print("  样例与见证最宽", sample_w)
check(sample_w == 9, "样例与见证最宽 9 字符（如 15,360.00）")

print("== 随机段（种子 95，4,000 组）==")
rng = random.Random(95)
def cents():
    return max(1, min(CENT_MAX, round(10 ** rng.uniform(0, 8))))
counts, rules, bad, dec_bad = {}, {}, 0, 0
for _ in range(4000):
    D = max(1, min(9_999_999, round(10 ** rng.uniform(0, 7))))
    d = cents()
    p = min(CENT_MAX, d + cents()) if rng.random() < 0.9 else rng.randint(1, d)
    r = rng.randint(1, 10_000)
    Km, Um, Kb, Ub = cents(), cents(), cents(), cents()
    if rng.random() < 0.4:
        Um, Ub = rng.randint(100, 2000), rng.randint(100, 2000)
        Km, Kb = rng.randint(100, 100_000), rng.randint(100, 10_000)
    if rng.random() < 0.03:
        Ub = Um
        Kb = max(1, rnd(Fr(Km * (p - d), p))) if p > d else Kb
    o = calc(D, d, r, Km, Um, p, Kb, Ub)
    if o["rule"]:
        rules[o["rule"]] = rules.get(o["rule"], 0) + 1
        continue
    key = (o["cheaper"], o["tradeOff"])
    counts[key] = counts.get(key, 0) + 1
    wd = widths(o)
    if any(wd[x] > BOUND[x] for x in BOUND):
        bad += 1
    dd = decimal_diff(o)
    if abs(dd) > Decimal("1e-40") and sgn(dd) != o["diff"]:
        dec_bad += 1
    m, b = o["make"], o["buy"]
    check(m["max2"] < m["q2"] and m["lots2"] * m["q2"] == D * D, "最高库存低于经济批量；年批次 × 经济批量 = 年需要量")
    check(m["tc2"] == (2 * Fr(Km, 100) * D) ** 2 / m["q2"], "存货相关总成本 = 2KD ÷ Q*（生产准备成本与储存成本相等）")
COMBOS = [(a, x) for a in ("make", "buy", "same") for x in ("yes", "no")]
for key in COMBOS:
    print(f"  cheaper={key[0]} tradeOff={key[1]}: {counts.get(key, 0)}")
for key in RULES:
    print(f"  阻断 {key}: {rules.get(key, 0)}")
print("  超出宽度上界（应为 0）:", bad, "；精确判定与 decimal 旁证不一致（应为 0）:", dec_bad)
check(bad == 0 and dec_bad == 0, "随机段宽度与判定旁证")
print("  RANDOM", sorted(counts.items()), sorted(rules.items()))
check(counts == {("make", "yes"): 548, ("make", "no"): 1279, ("buy", "yes"): 626, ("buy", "no"): 1162,
                 ("same", "no"): 1}, "随机段论断计数")
check(rules == {"output_not_above_usage": 384}, "随机段规则计数")
print("  平方根显示 isqrt 与 decimal 逐值一致：", decimal_checked, "个")

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "年需要量 {D} 件，每日耗用 {d}，储存变动成本率 {r}%；自制每次生产准备成本 {Km}、单位成本 {Um}、日产量 {p}；外购每次订货成本 {Kb}、单价 {Ub}。",
         "en": "Annual demand {D}, daily usage {d}, carrying rate {r}%; make: setup cost {Km} per run, unit cost {Um}, daily output {p}; buy: order cost {Kb}, unit price {Ub}."}
METHOD = {"zh": "自制按陆续供应模型：经济批量 {Qm}，每批送货 {days} 天，存货相关总成本 {TCm}，购置成本 {DUm}，总成本 {Tm}。外购按基本模型：经济订货量 {Qb}，存货相关总成本 {TCb}，购置成本 {DUb}，总成本 {Tb}。",
          "en": "Make (gradual supply): lot {Qm}, delivered over {days} days, inventory cost {TCm}, acquisition cost {DUm}, total {Tm}. Buy (basic model): order quantity {Qb}, inventory cost {TCb}, acquisition cost {DUb}, total {Tb}."}
CHEAPER = {
    ("zh", "make"): "自制的总成本低于外购。",
    ("zh", "buy"): "外购的总成本低于自制。",
    ("zh", "same"): "自制与外购的总成本相同。",
    ("en", "make"): "Making costs less in total than buying.",
    ("en", "buy"): "Buying costs less in total than making.",
    ("en", "same"): "Making and buying cost the same in total.",
}
TRADE = {
    ("zh", "yes"): "一个方案的购置成本较低，另一个的存货相关总成本较低，所以比较两项之和。",
    ("zh", "no"): "一个方案的购置成本与存货相关总成本都不高于另一个。",
    ("en", "yes"): "One option costs less to acquire and the other less to hold, so the totals are compared.",
    ("en", "no"): "One option is no higher on both acquisition and inventory cost.",
}
TEACH = {
    "zh": ["边送货边耗用时，最高库存 = 经济批量 × (1 − d/p)，d 为每日耗用量，p 为日产量。",
           "经济批量 = √(2KD ÷ (Kc(1 − d/p)))，存货相关总成本 = √(2KDKc(1 − d/p))，K 为每次生产准备成本，D 为年需要量，Kc 为单位储存变动成本。",
           "外购按基本模型计算；自制与外购比较购置成本与存货相关总成本之和。"],
    "en": ["When stock arrives while it is used, peak stock = lot × (1 − d/p), with d daily usage and p daily output.",
           "Economic lot = √(2KD ÷ (Kc(1 − d/p))) and inventory cost = √(2KDKc(1 − d/p)), with K setup cost, D annual demand and Kc carrying cost per unit.",
           "Buying follows the basic model; the options are compared on acquisition plus inventory cost."],
}
PRIN = {"zh": "管理会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Management accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
NEVER = ["分录", "一定", "保证", "应当", "应该", "建议", "最优", "最佳", "数量折扣", "缺货", "保险储备",
         "journal", "guarantee", "should", "recommend", "optimal", "best", "quantity discount", "shortage",
         "stockout", "stock-out", "safety stock"]
def answer(lang, v, ch, tr, teaching):
    sep = "" if lang == "zh" else " "
    body = [FACTS[lang].format(**v), METHOD[lang].format(**v), CHEAPER[(lang, ch)], TRADE[(lang, tr)]]
    text = OPEN[lang] + sep + sep.join(body)
    return text + ("\n\n" + PRIN[lang] if teaching else "")
widest = dict(D="9,999,999", d="999,999.99", r="100.00", Km="999,999.99", Um="999,999.99", p="999,999.99",
              Kb="999,999.99", Ub="999,999.99", **PH)
print("  各占位最宽：年需要量 9、每日数量与金额 10、比率 6；自制经济批量 21、外购经济订货量 16、送货天数 18、"
      "存货相关总成本 16、购置成本 21、总成本 21 字符")
bounds = {}
for lang in ("zh", "en"):
    for te in (False, True):
        mx = max((len(answer(lang, widest, a, b, te)), a, b) for a, b in COMBOS)
        bounds[(lang, te)] = mx[0]
        print(f"  {lang}{' + 原理' if te else ''}: {mx[0]}（最宽格 cheaper={mx[1]} tradeOff={mx[2]}）")
print("  BOUNDS", bounds)
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
check(bounds == {("zh", False): 463, ("zh", True): 653, ("en", False): 764, ("en", True): 1161}, "D990 四格上界")
for lang in ("zh", "en"):
    for a, b in COMBOS:
        for v in (widest, s["shown"]):
            text = answer(lang, v, a, b, True).lower()
            hits = [x for x in NEVER if x.lower() in text]
            check(not hits, f"NEVER {lang} {a} {b} {hits}")
print(f"  NEVER 清单在 {len(COMBOS)} 个组合 × 中英回答全文（教学开）中 0 处")
lens = {}
for name, o in (("样例", s), *W_CASE.items()):
    for lang in ("zh", "en"):
        text = answer(lang, o["shown"], o["cheaper"], o["tradeOff"], True)
        lens[(name, lang)] = len(text)
        if name in ("样例", "b"):
            print(f"== {name} 回答（{lang} + 原理，{len(text)} 字符）==")
            print(text)
print("  LENS", lens)
check(lens == {("样例", "zh"): 516, ("样例", "en"): 1023, ("a", "zh"): 499, ("a", "en"): 991, ("b", "zh"): 519,
               ("b", "en"): 1026, ("c", "zh"): 504, ("c", "en"): 996, ("e", "zh"): 517, ("e", "en"): 1025,
               ("f", "zh"): 501, ("f", "en"): 994}, "样例与见证回答长度")
print("ALL MATCH" if ok else "SOME MISMATCH")
