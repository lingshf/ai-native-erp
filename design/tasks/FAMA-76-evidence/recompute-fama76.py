# FAMA-76 (D1310) MA-33 产品定价：PO 独立复算。只用标准库；金额为分，百分比为万分之一。
import random
from fractions import Fraction as F

R = 10000

def rnd(x):
    """半分远离零：x 为 Fraction（分）。"""
    x = F(x)
    s = -1 if x < 0 else 1
    a = abs(x)
    q, r = divmod(a.numerator, a.denominator)
    if 2 * r >= a.denominator:
        q += 1
    return s * q

def money(c):
    s = "-" if c < 0 else ""
    c = abs(c)
    return f"{s}{c // 100:,}.{c % 100:02d}"

def calc(DM, DL, VOH, FOH, Q, m1, m2, TP, tm):
    VMC = DM + DL + VOH
    FOHu = rnd(F(FOH, Q))
    UMC = VMC + FOHu
    P1 = rnd(F(UMC * (R + m1), R))
    P2 = rnd(F(VMC * (R + m2), R))
    TPr = rnd(F(TP * tm, R))
    TC = TP - TPr
    gap = UMC - TC
    return dict(VMC=VMC, FOHu=FOHu, UMC=UMC, P1=P1, P2=P2, TP=TP, TPr=TPr, TC=TC, gap=gap,
                gapClaim="aboveTarget" if gap > 0 else "withinTarget",
                fullPrice="aboveMarket" if P1 > TP else "notAboveMarket")

KEYS = ["VMC", "FOHu", "UMC", "P1", "P2", "TP", "TPr", "TC", "gap"]
def show(name, **v):
    o = calc(**v)
    print(f"{name}: " + " / ".join(money(o[k]) for k in KEYS) + f" | gap {o['gapClaim']}；fullPrice {o['fullPrice']}")
    return o

ok = True
def check(cond, msg):
    global ok
    if not cond:
        ok = False
        print("MISMATCH:", msg)

print("列：VMC / FOHu / UMC / P1 / P2 / TP / TPr / TC / gap")
print("== 样例 MA-33 ==")
S = dict(DM=6000, DL=3000, VOH=1000, FOH=40000000, Q=10000, m1=3000, m2=7000, TP=17500, tm=2500)
s = show("样例", **S)
check([s[k] for k in KEYS] == [10000, 4000, 14000, 18200, 17000, 17500, 4375, 13125, 875], "样例")

print("== 对照用例 ==")
C = {
    "a m1=20": dict(S, m1=2000),
    "b tm=20（gap 恰为 0）": dict(S, tm=2000),
    "c tm=20、m1=25（P1 恰等于 TP）": dict(S, tm=2000, m1=2500),
    "d Q=8000": dict(S, Q=8000),
    "e FOH=0": dict(S, FOH=0),
    "t1 FOH=0.01、Q=2（单位固定费用 0.005 → 0.01）": dict(S, FOH=1, Q=2),
    "t2 DM=0.10、DL=VOH=0、FOH=0、m1=5、m2=5（0.105 → 0.11）": dict(S, DM=10, DL=0, VOH=0, FOH=0, m1=500, m2=500),
    "t3 TP=0.10、tm=5（目标利润 0.005 → 0.01）": dict(S, TP=10, tm=500),
    "w1 最宽": dict(DM=99999999, DL=99999999, VOH=99999999, FOH=99999999999, Q=1, m1=50000, m2=100000, TP=999999999, tm=0),
    "w2 最负差距": dict(DM=1, DL=0, VOH=0, FOH=0, Q=9999999, m1=0, m2=0, TP=999999999, tm=0),
    "w3 tm=99.99": dict(S, tm=9999),
}
r = {k: show(k, **v) for k, v in C.items()}
check((r["a m1=20"]["gapClaim"], r["a m1=20"]["fullPrice"]) == ("aboveTarget", "notAboveMarket"), "a")
check((r["b tm=20（gap 恰为 0）"]["gapClaim"], r["b tm=20（gap 恰为 0）"]["fullPrice"]) == ("withinTarget", "aboveMarket"), "b")
c = r["c tm=20、m1=25（P1 恰等于 TP）"]
check((c["gapClaim"], c["fullPrice"], c["P1"]) == ("withinTarget", "notAboveMarket", 17500), "c")
check(r["t1 FOH=0.01、Q=2（单位固定费用 0.005 → 0.01）"]["FOHu"] == 1, "t1")
check(r["t2 DM=0.10、DL=VOH=0、FOH=0、m1=5、m2=5（0.105 → 0.11）"]["P1"] == 11, "t2")
check(r["t3 TP=0.10、tm=5（目标利润 0.005 → 0.01）"]["TPr"] == 1, "t3")
w1 = r["w1 最宽"]
print("  w1 最宽值:", money(w1["P1"]), len(money(w1["P1"])), "字符")
check(len(money(w1["P1"])) == 16, "16 字符")

print("== 随机段（种子 75，100,000 组）==")
rng = random.Random(75)
def pick(lo, hi):
    c = rng.random()
    if c < 0.05: return lo
    if c < 0.10: return hi
    if c < 0.55: return rng.randint(lo, min(hi, lo + 10 ** rng.randint(1, 7)))
    return rng.randint(lo, hi)
cells, oob, wide, tc0 = {}, 0, 0, 0
for _ in range(100000):
    v = dict(DM=pick(1, 99999999), DL=pick(0, 99999999), VOH=pick(0, 99999999),
             FOH=pick(0, 99999999999), Q=pick(1, 9999999), m1=pick(0, 50000), m2=pick(0, 100000),
             TP=pick(1, 999999999), tm=pick(0, 9999))
    o = calc(**v)
    cells[(o["gapClaim"], o["fullPrice"])] = cells.get((o["gapClaim"], o["fullPrice"]), 0) + 1
    if not (o["UMC"] == o["VMC"] + o["FOHu"] and o["TC"] == o["TP"] - o["TPr"] and o["gap"] == o["UMC"] - o["TC"]
            and 0 < o["UMC"] <= 100299999996 and 0 <= o["TC"] <= o["TP"] and o["P1"] >= o["UMC"] and o["P2"] >= o["VMC"]
            and -999999998 <= o["gap"] <= 100299999996):
        oob += 1
    tc0 += o["TC"] == 0
    if any(len(money(o[k])) > 16 for k in KEYS):
        wide += 1
for k in [("aboveTarget", "aboveMarket"), ("aboveTarget", "notAboveMarket"), ("withinTarget", "aboveMarket"), ("withinTarget", "notAboveMarket")]:
    print(f"  格 gap={k[0]} fullPrice={k[1]}: {cells.get(k, 0)}")
print("  rows out of bounds:", oob)
print("  target cost 0.00 rows:", tc0)
print("  rows wider than 16 characters:", wide)
check(len(cells) == 4 and oob == 0 and wide == 0, "随机段")

print("== D990 结构上界 ==")
def amt(c):
    return money(c).replace("-", "\u2212")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
def facts(lang, v):
    if lang == "zh":
        return (f"单位直接材料 {v['DM']}、直接人工 {v['DL']}、变动制造费用 {v['VOH']}，固定制造费用 {v['FOH']}，产量 {v['Q']} 件；"
                f"完全成本加成率 {v['m1']}%，变动成本加成率 {v['m2']}%；目标价格 {v['TP']}，目标利润率 {v['tm']}%。")
    return (f"Unit direct materials {v['DM']}, direct labour {v['DL']}, variable overhead {v['VOH']}; fixed overhead {v['FOH']} for {v['Q']} units; "
            f"full-cost markup {v['m1']}%, variable-cost markup {v['m2']}%; target price {v['TP']}, target margin {v['tm']}%.")
CLAIM = {
    ("zh", "gap", "aboveTarget"): "单位制造成本 {UMC} 高于目标成本 {TC}，要降低 {gap} 才能达到目标利润。",
    ("zh", "gap", "withinTarget"): "单位制造成本 {UMC} 不高于目标成本 {TC}，按目标价格能达到目标利润。",
    ("zh", "price", "aboveMarket"): "完全成本加成价格 {P1} 高于目标价格 {TP}。",
    ("zh", "price", "notAboveMarket"): "完全成本加成价格 {P1} 不高于目标价格 {TP}。",
    ("en", "gap", "aboveTarget"): "The unit manufacturing cost of {UMC} is above the target cost of {TC}, so it must fall by {gap} to reach the target profit.",
    ("en", "gap", "withinTarget"): "The unit manufacturing cost of {UMC} is not above the target cost of {TC}, so the target price earns the target profit.",
    ("en", "price", "aboveMarket"): "The full-cost-plus price of {P1} is above the target price of {TP}.",
    ("en", "price", "notAboveMarket"): "The full-cost-plus price of {P1} is not above the target price of {TP}.",
}
DETAIL = {"zh": "单位变动成本 {VMC}，变动成本加成价格 {P2}。",
          "en": "Unit variable cost {VMC}; variable-cost-plus price {P2}."}
TEACH = {
    "zh": ["完全成本加成法以单位制造成本为基数加成定价，加成要弥补销售和管理费用并提供利润。",
           "变动成本加成法以单位变动成本为基数加成定价，加成要弥补全部固定成本并提供利润。",
           "目标成本法从市场可接受的目标价格出发，减去目标利润得到目标成本，单位成本高于目标成本的部分就是要降低的成本。"],
    "en": ["Full-cost-plus pricing adds a markup to unit manufacturing cost; the markup must cover selling and administrative costs and give a profit.",
           "Variable-cost-plus pricing adds a markup to unit variable cost; the markup must cover all fixed costs and give a profit.",
           "Target costing starts from the price the market will accept and deducts the target profit to get the target cost; any unit cost above it must be cut."],
}
PRIN = {"zh": "管理会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Management accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
def answer(lang, v, g, p, teaching):
    sep = "" if lang == "zh" else " "
    body = sep.join([facts(lang, v), CLAIM[(lang, "gap", g)].format(**v), CLAIM[(lang, "price", p)].format(**v), DETAIL[lang].format(**v)])
    return OPEN[lang] + sep + body + ("\n\n" + PRIN[lang] if teaching else "")
W = "1,002,999,999.96"
widest = dict(DM="999,999.99", DL="999,999.99", VOH="999,999.99", FOH="999,999,999.99", Q="9,999,999",
              m1="500.00", m2="1000.00", TP="9,999,999.99", tm="99.99",
              VMC="2,999,999.97", FOHu="999,999,999.99", UMC=W, P1="6,017,999,999.76", P2="32,999,999.67",
              TPr="9,999,999.99", TC="9,999,999.99", gap=W)
bounds = {}
for lang in ("zh", "en"):
    for teaching in (False, True):
        best = max((len(answer(lang, widest, g, p, teaching)), g, p)
                   for g in ("aboveTarget", "withinTarget") for p in ("aboveMarket", "notAboveMarket"))
        bounds[(lang, teaching)] = best[0]
        print(f"  {lang}{' + 原理' if teaching else ''}: {best[0]}（最宽格 gap={best[1]} fullPrice={best[2]}）")
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
vs = {k: amt(s[k]) for k in KEYS}
vs.update(DM="60.00", DL="30.00", VOH="10.00", FOH="400,000.00", Q="10,000", m1="30.00", m2="70.00", TP="175.00", tm="25.00")
for lang in ("zh", "en"):
    a = answer(lang, vs, s["gapClaim"], s["fullPrice"], True)
    print(f"== 样例回答（{lang} + 原理，{len(a)} 字符）==")
    print(a)
print("ALL MATCH" if ok else "SOME MISMATCH")
