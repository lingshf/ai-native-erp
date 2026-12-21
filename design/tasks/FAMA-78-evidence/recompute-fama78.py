# FAMA-78 (D1312) MA-35 期权价值评估（单期二叉树）：PO 独立复算。只用标准库；金额为分，百分比为万分之一。
import random
from fractions import Fraction as F

R = 10000

def rnd(x):
    """半分远离零：x 为 Fraction。"""
    x = F(x)
    s = -1 if x < 0 else 1
    a = abs(x)
    q, r = divmod(a.numerator, a.denominator)
    if 2 * r >= a.denominator:
        q += 1
    return s * q

def money(c):
    s = "\u2212" if c < 0 else ""
    c = abs(c)
    return f"{s}{c // 100:,}.{c % 100:02d}"

def f4(u):
    return f"{u // R}.{u % R:04d}"

def calc(S0, u, d, K, r):
    if r >= u:
        return None
    Su, Sd = F(S0 * (R + u), R), F(S0 * (R - d), R)
    Cu, Cd = max(Su - K, 0), max(Sd - K, 0)
    Pu, Pd = max(K - Su, 0), max(K - Sd, 0)
    H = (Cu - Cd) / (Su - Sd)
    g = 1 + F(r, R)
    B = (H * Sd - Cd) / g
    C = H * S0 - B
    p = F(r + d, u + d)
    C2 = (p * Cu + (1 - p) * Cd) / g
    P = C - S0 + K / g
    P2 = (p * Pu + (1 - p) * Pd) / g
    assert C == C2 and P == P2 and 0 < p < 1
    Cr = rnd(C)
    IV = max(S0 - K, 0)
    TV = Cr - IV
    return dict(Su=rnd(Su), Sd=rnd(Sd), Cu=rnd(Cu), Cd=rnd(Cd), H4=rnd(H * R), B=rnd(B), C=Cr, p4=rnd(p * R),
                P=rnd(P), IV=IV, TV=TV,
                moneyness="inTheMoney" if S0 > K else "notInTheMoney",
                timeValue="hasTimeValue" if TV > 0 else "noTimeValue")

MK = ["Su", "Sd", "Cu", "Cd", "B", "C", "P", "IV", "TV"]
def show(name, **v):
    o = calc(**v)
    if o is None:
        print(f"{name}: outOfScope（无风险利率不低于上行幅度）")
        return None
    print(f"{name}: H {f4(o['H4'])} p {f4(o['p4'])} | " + " / ".join(money(o[k]) for k in MK)
          + f" | {o['moneyness']}；{o['timeValue']}")
    return o

ok = True
def check(cond, msg):
    global ok
    if not cond:
        ok = False
        print("MISMATCH:", msg)

print("列：套期保值比率 H / 上行概率 p | Su / Sd / Cu / Cd / 借款 B / 看涨 C / 看跌 P / 内在价值 / 时间价值")
print("== 样例 MA-35 ==")
SMP = dict(S0=6000, u=2500, d=2000, K=6200, r=300)
s = show("样例", **SMP)
check([s[k] for k in MK] == [7500, 4800, 1300, 0, 2244, 645, 665, 0, 645] and (s["H4"], s["p4"]) == (4815, 5111), "样例")
check((s["moneyness"], s["timeValue"]) == ("notInTheMoney", "hasTimeValue"), "样例论断")

print("== 对照用例 ==")
C = {
    "a K=40（两种状态都是实值）": dict(SMP, K=4000),
    "b K=40、r=0": dict(SMP, K=4000, r=0),
    "c K=80（上行也不行权）": dict(SMP, K=8000),
    "d K=60（平值）": dict(SMP, K=6000),
    "e r=0": dict(SMP, r=0),
    "f K=75（恰等于上行股价）": dict(SMP, K=7500),
    "w1 最宽：S0、u 取上界、d=99.99、K=0.01": dict(S0=999999999, u=100000, d=9999, K=1, r=0),
    "w2 最宽：K 取上界": dict(S0=999999999, u=100000, d=9999, K=999999999, r=9999),
    "x r=u=25（无套利条件不成立）": dict(SMP, r=2500),
}
r = {k: show(k, **v) for k, v in C.items()}
def cell(k):
    return (r[k]["moneyness"], r[k]["timeValue"])
check(cell("a K=40（两种状态都是实值）") == ("inTheMoney", "hasTimeValue"), "a")
check(cell("b K=40、r=0") == ("inTheMoney", "noTimeValue") and r["b K=40、r=0"]["TV"] == 0, "b")
check(cell("c K=80（上行也不行权）") == ("notInTheMoney", "noTimeValue") and r["c K=80（上行也不行权）"]["C"] == 0, "c")
check(cell("d K=60（平值）") == ("notInTheMoney", "hasTimeValue"), "d")
check(r["f K=75（恰等于上行股价）"]["C"] == 0, "f")
check(r["x r=u=25（无套利条件不成立）"] is None, "x")

print("== 随机段（种子 78，100,000 组）==")
rng = random.Random(78)
def pick(lo, hi):
    c = rng.random()
    if c < 0.05: return lo
    if c < 0.10: return hi
    if c < 0.55: return rng.randint(lo, min(hi, lo + 10 ** rng.randint(1, 7)))
    return rng.randint(lo, hi)
cells, oob, wide, blocked, p0 = {}, 0, 0, 0, 0
for _ in range(100000):
    S0 = pick(1, 999999999)
    v = dict(S0=S0, u=pick(1, 100000), d=pick(1, 9999), K=pick(1, 999999999), r=pick(0, 10000))
    if rng.random() < 0.5:
        v["K"] = max(1, S0 + rng.randint(-S0, S0))
    o = calc(**v)
    if o is None:
        blocked += 1
        continue
    cells[(o["moneyness"], o["timeValue"])] = cells.get((o["moneyness"], o["timeValue"]), 0) + 1
    if not (0 <= o["C"] <= v["S0"] and 0 <= o["P"] <= v["K"] and 0 <= o["B"] <= o["Sd"] and o["Sd"] <= v["S0"] <= o["Su"]
            and o["Su"] <= 10999999989 and 0 <= o["H4"] <= R and 0 <= o["p4"] <= R and o["TV"] >= 0):
        oob += 1
    p0 += o["p4"] == 0
    if any(len(money(o[k])) > 14 for k in MK):
        wide += 1
for k in [("inTheMoney", "hasTimeValue"), ("inTheMoney", "noTimeValue"), ("notInTheMoney", "hasTimeValue"), ("notInTheMoney", "noTimeValue")]:
    print(f"  格 moneyness={k[0]} timeValue={k[1]}: {cells.get(k, 0)}")
print("  blocked rows (r >= u):", blocked)
print("  rows out of bounds:", oob)
print("  rows wider than 14 characters:", wide)
print("  rows whose shown p is 0.0000:", p0)
check(len(cells) == 4 and oob == 0 and wide == 0, "随机段")

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
def facts(lang, v):
    if lang == "zh":
        return f"股票现价 {v['S0']}，一期后上行 {v['u']}% 或下行 {v['d']}%，执行价格 {v['K']}，一期无风险利率 {v['r']}%。"
    return f"Stock price {v['S0']}; over one period it rises {v['u']}% or falls {v['d']}%; strike {v['K']}; one-period risk-free rate {v['r']}%."
CLAIM = {
    ("zh", "moneyness", "inTheMoney"): "现价 {S0} 高于执行价格 {K}，看涨期权处于实值，内在价值 {IV}。",
    ("zh", "moneyness", "notInTheMoney"): "现价 {S0} 不高于执行价格 {K}，看涨期权不处于实值，内在价值 {IV}。",
    ("zh", "timeValue", "hasTimeValue"): "看涨期权价值 {C} 高于内在价值，时间价值 {TV}。",
    ("zh", "timeValue", "noTimeValue"): "看涨期权价值 {C} 不高于内在价值，没有时间价值。",
    ("en", "moneyness", "inTheMoney"): "The stock price {S0} is above the strike {K}, so the call is in the money with intrinsic value {IV}.",
    ("en", "moneyness", "notInTheMoney"): "The stock price {S0} is not above the strike {K}, so the call is not in the money; intrinsic value is {IV}.",
    ("en", "timeValue", "hasTimeValue"): "The call is worth {C}, above its intrinsic value; time value is {TV}.",
    ("en", "timeValue", "noTimeValue"): "The call is worth {C}, no more than its intrinsic value, so it has no time value.",
}
DETAIL = {"zh": "上行股价 {Su}、下行股价 {Sd}，到期价值 {Cu} / {Cd}；套期保值比率 {H}，借款 {B}；风险中性上行概率 {p}；看跌期权价值 {P}。",
          "en": "Up price {Su}, down price {Sd}; call payoffs {Cu} / {Cd}; hedge ratio {H}, borrowing {B}; risk-neutral up probability {p}; put value {P}."}
TEACH = {
    "zh": ["复制原理：买入 H 股股票并借入 B，组合到期价值与期权相同，期权价值 = H × 股价 − 借款，H = 期权价值差 ÷ 股价差。",
           "风险中性原理：上行概率 p =（无风险利率 + 下行幅度）÷（上行幅度 + 下行幅度），到期价值的期望值按无风险利率折现，与复制原理结果相同。",
           "看跌期权价值由平价关系得到：看跌 = 看涨 − 股价 + 执行价格现值；期权价值 = 内在价值 + 时间价值。"],
    "en": ["Replication: buy H shares and borrow B so the portfolio pays what the option pays; option value = H × price − borrowing, with H = payoff spread ÷ price spread.",
           "Risk neutrality: the up probability is p = (risk-free rate + down move) ÷ (up move + down move); discounting the expected payoff at the risk-free rate gives the same value.",
           "Put-call parity gives the put: put = call − stock price + PV of strike; option value = intrinsic value + time value."],
}
PRIN = {"zh": "管理会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Management accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
def answer(lang, v, m, t, teaching):
    sep = "" if lang == "zh" else " "
    body = sep.join([facts(lang, v), CLAIM[(lang, "moneyness", m)].format(**v), CLAIM[(lang, "timeValue", t)].format(**v),
                     DETAIL[lang].format(**v)])
    return OPEN[lang] + sep + body + ("\n\n" + PRIN[lang] if teaching else "")
M = "9,999,999.99"
widest = dict(S0=M, u="1000.00", d="99.99", K=M, r="100.00", IV=M, C=M, TV=M,
              Su="109,999,999.89", Sd=M, Cu="109,999,999.88", Cd=M, H="1.0000", B=M, p="1.0000", P=M)
bounds = {}
for lang in ("zh", "en"):
    for teaching in (False, True):
        best = max((len(answer(lang, widest, m, t, teaching)), m, t)
                   for m in ("inTheMoney", "notInTheMoney") for t in ("hasTimeValue", "noTimeValue"))
        bounds[(lang, teaching)] = best[0]
        print(f"  {lang}{' + 原理' if teaching else ''}: {best[0]}（最宽格 moneyness={best[1]} timeValue={best[2]}）")
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
vs = {k: money(s[k]) for k in MK}
vs.update(S0="60.00", u="25.00", d="20.00", K="62.00", r="3.00", H=f4(s["H4"]), p=f4(s["p4"]))
for lang in ("zh", "en"):
    a = answer(lang, vs, s["moneyness"], s["timeValue"], True)
    print(f"== 样例回答（{lang} + 原理，{len(a)} 字符）==")
    print(a)
print("ALL MATCH" if ok else "SOME MISMATCH")
