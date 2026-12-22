# FAMA-83 (D1322) MA-38 两种证券投资组合的风险与报酬。PO 独立复算。
# 只用标准库、Fraction 与整数开方；百分比输入为万分之一（10.00% = 1000），相关系数为百分之一（0.20 = 20）。
from fractions import Fraction as F
from math import isqrt
import random

ONE = 10000  # 100.00% 的万分之一数

def rnd(q):
    """Fraction 半分远离零到整数。"""
    s = -1 if q < 0 else 1
    q = abs(q)
    n = q.numerator // q.denominator
    if 2 * (q - n) >= 1:
        n += 1
    return s * n

def num(h):
    """万分之一（或百分之一）的整数 -> 两位小数文本，带符号与千分位。"""
    s = "-" if h < 0 else ""
    h = abs(h)
    return f"{s}{h // 100:,}.{h % 100:02d}"

def sqrt_units(M):
    """σp 的显示值（万分之一个数）n：(2n − 1)² · 10^10 ≤ 4M < (2n + 1)² · 10^10（n = 0 时只要右半）。"""
    n = (isqrt(4 * M // 10 ** 10) + 1) // 2
    assert 4 * M < (2 * n + 1) ** 2 * 10 ** 10
    assert n == 0 or (2 * n - 1) ** 2 * 10 ** 10 <= 4 * M
    return n

def calc(RA, sA, RB, sB, W, rho):
    WB = ONE - W
    a, b = W * sA, WB * sB              # w·σA、(1 − w)·σB，以 10^-8 计
    M = 100 * a * a + 100 * b * b + 2 * rho * a * b   # Vp × 10^10（Vp 以“万分之一”的平方计）
    o = {"RA": RA, "sA": sA, "RB": RB, "sB": sB, "W": W, "WB": WB, "rho": rho, "M": M}
    o["Rp_exact"] = F(W * RA + WB * RB, ONE)
    o["sbar_exact"] = F(a + b, ONE)
    o["Vp_exact"] = F(M, 10 ** 10)
    o["Rp"] = rnd(o["Rp_exact"])
    o["sbar"] = rnd(o["sbar_exact"])
    o["sp"] = sqrt_units(M)
    sL = min(sA, sB)
    o["sL"] = sL
    # 论断（与实现同口径）：只比较整数平方，不开方、不用浮点
    avg2 = 100 * (a + b) ** 2           # σ̄² × 10^10
    low2 = sL * sL * 10 ** 10           # min(σA, σB)² × 10^10
    o["cross"] = (M, avg2, low2)
    if M == avg2:
        o["choice"] = "noReduction"
    elif M < low2:
        o["choice"] = "belowLowerAsset"
    else:
        o["choice"] = "belowWeightedAverage"
    # σ̄² − σp² = 2ab(1 − ρ) ≥ 0；Vp ≥ (a − b)² ≥ 0；相等当且仅当 ρ = 1 或 ab = 0
    assert avg2 - M == 2 * a * b * (100 - rho) >= 0
    assert M >= 100 * (a - b) ** 2 >= 0
    assert (M == avg2) == (rho == 100 or a * b == 0)
    return o

def show(name, RA, sA, RB, sB, W, rho):
    o = calc(RA, sA, RB, sB, W, rho)
    print(f"{name}: RA {num(RA)}% sA {num(sA)}% RB {num(RB)}% sB {num(sB)}% w {num(W)}% ρ {num(rho)} | "
          f"B {num(o['WB'])}% Rp {num(o['Rp'])}% σp {num(o['sp'])}% σ̄ {num(o['sbar'])}% -> {o['choice']}")
    return o

ok = True
def check(c, m):
    global ok
    if not c:
        ok = False
        print("MISMATCH:", m)

S = (1000, 1200, 1800, 2000, 5000, 20)
def var(**k):
    names = ("RA", "sA", "RB", "sB", "W", "rho")
    v = dict(zip(names, S))
    v.update(k)
    return tuple(v[n] for n in names)

print("== 样例 MA-38（A 10%/12%，B 18%/20%，各投一半，相关系数 0.20）==")
s = show("样例", *S)
check(s["Vp_exact"] == 160 * 10 ** 4 and s["Rp"] == 1400 and s["sp"] == 1265 and s["sbar"] == 1600, "样例")
check(s["WB"] == 5000 and s["choice"] == "belowWeightedAverage", "样例论断")
print("  Vp = 160（%²），σp = √160 =", num(s["sp"]), "（两位）")
print("== 对照用例 ==")
a = show("a  ρ 1.00", *var(rho=100))
b = show("b  ρ −1.00", *var(rho=-100))
c = show("c  ρ 0", *var(rho=0))
d = show("d  w 100（只投 A）", *var(W=10000))
e = show("e  w 0（只投 B）", *var(W=0))
g = show("g  σA 0（A 无风险）", *var(sA=0))
f = show("f  w 1，ρ 0.99（显示 σp = σ̄，精确 σp 更低）", *var(W=100, rho=99))
f2 = show("f' w 56，ρ 0.18（显示 σp = σA，精确 σp 更低）", *var(W=5600, rho=18))
check(a["sp"] == 1600 and a["choice"] == "noReduction", "a")
check(b["sp"] == 400 and b["choice"] == "belowLowerAsset", "b")
check(c["Vp_exact"] == 136 * 10 ** 4 and c["sp"] == 1166 and c["choice"] == "belowLowerAsset", "c")
check(d["sp"] == 1200 and d["Rp"] == 1000 and d["WB"] == 0 and d["choice"] == "noReduction", "d")
check(e["sp"] == 2000 and e["Rp"] == 1800 and e["choice"] == "noReduction", "e")
check(g["sp"] == 1000 and g["sbar"] == 1000 and g["choice"] == "noReduction", "g")
check(f["sp"] == f["sbar"] == 1992 and f["choice"] == "belowWeightedAverage", "f")
check(f2["sp"] == 1200 == f2["sL"] and f2["choice"] == "belowLowerAsset", "f'")
for name, o in (("f", f), ("f'", f2)):
    M, avg2, low2 = o["cross"]
    print(f"  {name} 精确：σp² × 10^10 = {M}；σ̄² × 10^10 = {avg2}；min(σA, σB)² × 10^10 = {low2}")
print("== 宽度 ==")
w1 = show("w1 全部 100%，ρ 1.00", 10000, 10000, 10000, 10000, 5000, 100)
w2 = show("w2 σ 都是 100%，ρ −1.00，各一半（σp 降到 0）", 10000, 10000, 10000, 10000, 5000, -100)
check(w1["choice"] == "noReduction" and num(w1["sp"]) == "100.00" and w2["sp"] == 0, "宽度")
check(w2["choice"] == "belowLowerAsset", "w2 论断")
print("  值列最宽", len("100.00"), "字符（100.00）；相关系数最宽", len(num(-100)), "字符（-1.00）")
MAXP = max(100 * (10 ** 8) ** 2, (10 ** 4) ** 2 * 10 ** 10)
print("  整数比较最大值", MAXP, "> 2^53 =", 2 ** 53, "→ 必须用 bigint")
check(MAXP > 2 ** 53, "需 bigint")

print("== 随机段（种子 83，20,000 组）==")
rng = random.Random(83)
def pick(lo, hi):
    x = rng.random()
    if x < 0.05: return lo
    if x < 0.10: return hi
    if x < 0.55: return rng.randint(lo, min(hi, lo + 10 ** rng.randint(1, 3)))
    return rng.randint(lo, hi)
cells, bad, maxM = {}, 0, 0
for _ in range(20000):
    o = calc(pick(0, ONE), pick(0, ONE), pick(0, ONE), pick(0, ONE), pick(0, ONE), pick(-100, 100))
    cells[o["choice"]] = cells.get(o["choice"], 0) + 1
    maxM = max(maxM, *o["cross"])
    if o["M"] < 0 or o["sp"] > o["sbar"] or max(len(num(o[k])) for k in ("Rp", "sp", "sbar", "WB")) > 6:
        bad += 1
for k in ("noReduction", "belowLowerAsset", "belowWeightedAverage"):
    print(f"  diversification={k}: {cells.get(k, 0)}")
print("  Vp < 0、σp 显示大于 σ̄ 显示或宽于 6 字符（应为 0）:", bad)
print("  随机段整数比较最大值", maxM, "（> 2^53:", maxM > 2 ** 53, "）")
check(all(cells.get(k, 0) > 0 for k in ("noReduction", "belowLowerAsset", "belowWeightedAverage")) and bad == 0, "随机段")

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "证券 A 预期报酬率 {RA}%、标准差 {sA}%，证券 B 预期报酬率 {RB}%、标准差 {sB}%，投资于 A 的比例 {w}%，相关系数 {rho}。",
         "en": "A: expected return {RA}%, standard deviation {sA}%; B: expected return {RB}%, standard deviation {sB}%; share in A {w}%, correlation {rho}."}
METHOD = {"zh": "组合预期报酬率 = {w}% × {RA}% + {wB}% × {RB}% = {Rp}%；组合标准差 = √（{w}%² × {sA}%² + {wB}%² × {sB}%² + 2 × {w}% × {wB}% × {rho} × {sA}% × {sB}%）= {sp}%；加权平均标准差 = {w}% × {sA}% + {wB}% × {sB}% = {sbar}%。",
          "en": "Portfolio return = {w}% × {RA}% + {wB}% × {RB}% = {Rp}%; portfolio standard deviation = √({w}%² × {sA}%² + {wB}%² × {sB}%² + 2 × {w}% × {wB}% × {rho} × {sA}% × {sB}%) = {sp}%; weighted average standard deviation = {w}% × {sA}% + {wB}% × {sB}% = {sbar}%."}
CHOICE = {
    ("zh", "noReduction"): "组合标准差 {sp}% 等于加权平均标准差 {sbar}%，按本页口径这一组合没有分散风险。",
    ("zh", "belowLowerAsset"): "组合标准差 {sp}% 低于两种证券中较低的标准差 {sL}%，按本页口径组合的波动比单独持有任一种证券都小。",
    ("zh", "belowWeightedAverage"): "组合标准差 {sp}% 低于加权平均标准差 {sbar}%，但不低于两种证券中较低的标准差 {sL}%，按本页口径组合分散了一部分风险。",
    ("en", "noReduction"): "The {sp}% portfolio standard deviation equals the {sbar}% weighted average, so on this page's basis the portfolio spreads no risk.",
    ("en", "belowLowerAsset"): "The {sp}% portfolio standard deviation is below {sL}%, the lower of the two securities', so on this page's basis it varies less than either security alone.",
    ("en", "belowWeightedAverage"): "The {sp}% portfolio standard deviation is below the {sbar}% weighted average but not below {sL}%, the lower of the two, so on this page's basis it spreads part of the risk.",
}
TEACH = {
    "zh": ["组合的预期报酬率是两种证券预期报酬率按投资比例的加权平均。",
           "两种证券都有风险、各投一部分时，组合标准差只在相关系数为 1 时等于两种证券标准差的加权平均，相关系数小于 1 时低于加权平均。",
           "相关系数越小，组合标准差越低；相关系数为 −1 时组合标准差可以降到 0。"],
    "en": ["The portfolio's expected return is the average of the two, weighted by the shares invested.",
           "When both securities are risky and both are held, its standard deviation equals the weighted average of the two only when the correlation is 1, and is lower when the correlation is below 1.",
           "The lower the correlation, the lower the portfolio standard deviation; at −1 it can fall to 0."],
}
PRIN = {"zh": "管理会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Management accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
NEVER = ["CAPM", "β", "贝塔", "有效边界", "有效集", "资本市场线", "最优组合", "更好", "买入", "卖出", "资本成本",
         "beta", "efficient frontier", "capital market line", "optimal portfolio", "better", "buy", "sell", "cost of capital"]
VALUES = ("noReduction", "belowLowerAsset", "belowWeightedAverage")
def answer(lang, v, choice, teaching):
    sep = "" if lang == "zh" else " "
    t = OPEN[lang] + sep + sep.join([FACTS[lang].format(**v), METHOD[lang].format(**v), CHOICE[(lang, choice)].format(**v)])
    return t + ("\n\n" + PRIN[lang] if teaching else "")
widest = dict(RA="100.00", sA="100.00", RB="100.00", sB="100.00", w="100.00", wB="100.00", rho="-1.00",
              Rp="100.00", sp="100.00", sbar="100.00", sL="100.00")
bounds = {}
for lang in ("zh", "en"):
    for t in (False, True):
        m = max((len(answer(lang, widest, ch, t)), ch) for ch in VALUES)
        bounds[(lang, t)] = m[0]
        print(f"  {lang}{' + 原理' if t else ''}: {m[0]}（最宽格 choice={m[1]}）")
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
for lang in ("zh", "en"):
    for ch in VALUES:
        text = answer(lang, widest, ch, True).lower()
        hits = [w for w in NEVER if w.lower() in text]
        check(not hits, f"NEVER {lang} {ch} {hits}")
print("  NEVER 清单在 3 个取值 × 中英全文中 0 处")
def vs(o):
    return dict(RA=num(o["RA"]), sA=num(o["sA"]), RB=num(o["RB"]), sB=num(o["sB"]), w=num(o["W"]),
                wB=num(o["WB"]), rho=num(o["rho"]), Rp=num(o["Rp"]), sp=num(o["sp"]),
                sbar=num(o["sbar"]), sL=num(o["sL"]))
for name, o in (("样例", s), ("a", a), ("b", b)):
    for lang in ("zh", "en"):
        t = answer(lang, vs(o), o["choice"], True)
        print(f"== {name} 回答（{lang} + 原理，{len(t)} 字符）==")
        print(t)
print("== 图标路径 ==")
ICON = "M3 9c3-4 6-4 9 0s6 4 9 0M3 9c3 4 6 4 9 0s6-4 9 0M3 19h18"
print(" ", ICON, len(ICON), "字符")
check(len(ICON) <= 60, "图标 ≤ 60 字符")
print("ALL MATCH" if ok else "SOME MISMATCH")
