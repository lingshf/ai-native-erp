# FAMA-77 (D1311) MA-34 租赁或购买决策：PO 独立复算。只用标准库；金额为分，百分比与系数为万分之一。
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

def pct(u):
    return f"{u // 100}.{u % 100:02d}"

def calc(P, T, n, L, Rv, t, rd, rp):
    if n > T:
        return None
    D = rnd(F(P, T))
    S = rnd(F(D * t, R))
    r = F(rd * (R - t), R * R)
    AF = F(n) if r == 0 else (1 - 1 / (1 + r) ** n) / r
    AF4 = rnd(AF * R)
    DF4 = rnd(R / (1 + F(rp, R)) ** n)
    PVS = rnd(F(S * AF4, R))
    BV = rnd(F(P * (T - n), T))
    G = Rv - BV
    TG = rnd(F(G * t, R))
    RC = Rv - TG
    PVR = rnd(F(RC * DF4, R))
    PC = P - PVS - PVR
    LA = rnd(F(L * (R - t), R))
    PVL = rnd(F(LA * AF4, R))
    NAL = PC - PVL
    return dict(rbp=rnd(r * R), AF4=AF4, DF4=DF4, D=D, S=S, PVS=PVS, BV=BV, G=G, TG=TG, RC=RC, PVR=PVR,
                PC=PC, LA=LA, PVL=PVL, NAL=NAL,
                decision="leaseBetter" if NAL > 0 else "leaseNotBetter",
                residualTax="gainTaxed" if G > 0 else "noGainTax")

MK = ["D", "S", "PVS", "BV", "G", "TG", "RC", "PVR", "PC", "LA", "PVL", "NAL"]
def show(name, **v):
    o = calc(**v)
    if o is None:
        print(f"{name}: outOfScope（租期长于税法折旧年限）")
        return None
    print(f"{name}: r {pct(o['rbp'])}% AF {f4(o['AF4'])} DF {f4(o['DF4'])} | " + " / ".join(money(o[k]) for k in MK)
          + f" | {o['decision']}；{o['residualTax']}")
    return o

ok = True
def check(cond, msg):
    global ok
    if not cond:
        ok = False
        print("MISMATCH:", msg)

print("列：税后借款利率 / 年金现值系数 / 复利现值系数 | D / S / PVS / BV / G / TG / RC / PVR / PC / LA / PVL / NAL")
print("== 样例 MA-34 ==")
SMP = dict(P=120000000, T=8, n=6, L=23000000, Rv=20000000, t=2500, rd=800, rp=1200)
s = show("样例", **SMP)
check((s["rbp"], s["AF4"], s["DF4"]) == (600, 49173, 5066), "样例系数")
check([s[k] for k in MK] == [15000000, 3750000, 18439875, 30000000, -10000000, -2500000, 22500000, 11398500,
                             90161625, 17250000, 84823425, 5338200], "样例")
check((s["decision"], s["residualTax"]) == ("leaseBetter", "noGainTax"), "样例论断")

print("== 对照用例 ==")
C = {
    "a L=245000": dict(SMP, L=24500000),
    "b R=300000（恰为账面价值）": dict(SMP, Rv=30000000),
    "c R=400000、L=220000": dict(SMP, Rv=40000000, L=22000000),
    "d R=400000": dict(SMP, Rv=40000000),
    "e n=T=8": dict(SMP, n=8),
    "f t=0": dict(SMP, t=0),
    "g rd=0": dict(SMP, rd=0),
    "h 零：t=rd=rp=0、R=0、L=200000": dict(SMP, t=0, rd=0, rp=0, Rv=0, L=20000000),
    "t1 P=0.03、T=2、n=1（折旧 0.015 → 0.02）": dict(SMP, P=3, T=2, n=1, Rv=0, L=1),
    "w1 最宽（净租赁优势最负）": dict(P=1, T=50, n=50, L=999999999, Rv=9999999999, t=0, rd=0, rp=0),
    "w2 最宽（净租赁优势最正）": dict(P=9999999999, T=50, n=50, L=1, Rv=0, t=0, rd=0, rp=0),
    "w3 高折现：rd=rp=100、n=T=50": dict(SMP, T=50, n=50, rd=10000, rp=10000),
    "x n=9 > T=8": dict(SMP, n=9),
}
r = {k: show(k, **v) for k, v in C.items()}
def cell(k):
    return (r[k]["decision"], r[k]["residualTax"])
check(cell("a L=245000") == ("leaseNotBetter", "noGainTax"), "a")
check(r["b R=300000（恰为账面价值）"]["G"] == 0 and r["b R=300000（恰为账面价值）"]["residualTax"] == "noGainTax", "b")
check(cell("c R=400000、L=220000") == ("leaseBetter", "gainTaxed"), "c")
check(cell("d R=400000") == ("leaseNotBetter", "gainTaxed"), "d")
check(r["e n=T=8"]["BV"] == 0, "e")
check(r["f t=0"]["S"] == 0 and r["f t=0"]["TG"] == 0, "f")
check(r["g rd=0"]["AF4"] == 60000, "g")
check(r["h 零：t=rd=rp=0、R=0、L=200000"]["NAL"] == 0 and r["h 零：t=rd=rp=0、R=0、L=200000"]["decision"] == "leaseNotBetter", "h")
check(r["t1 P=0.03、T=2、n=1（折旧 0.015 → 0.02）"]["D"] == 2, "t1")
check(r["x n=9 > T=8"] is None, "x")
for k in ("w1 最宽（净租赁优势最负）", "w2 最宽（净租赁优势最正）"):
    print(f"  {k}: NAL {money(r[k]['NAL'])} {len(money(r[k]['NAL']))} 字符；PVL {money(r[k]['PVL'])}")
check(money(r["w1 最宽（净租赁优势最负）"]["NAL"]) == "\u2212599,999,999.48", "w1")

print("== 随机段（种子 77，20,000 组）==")
rng = random.Random(77)
def pick(lo, hi):
    c = rng.random()
    if c < 0.05: return lo
    if c < 0.10: return hi
    if c < 0.55: return rng.randint(lo, min(hi, lo + 10 ** rng.randint(1, 7)))
    return rng.randint(lo, hi)
cells, oob, wide, blocked = {}, 0, 0, 0
for _ in range(20000):
    T = pick(1, 50)
    v = dict(P=pick(1, 9999999999), T=T, n=pick(1, 50), L=pick(1, 999999999), Rv=pick(0, 9999999999),
             t=pick(0, 9999), rd=pick(0, 10000), rp=pick(0, 10000))
    if rng.random() < 0.8:
        v["n"] = rng.randint(1, T)
    o = calc(**v)
    if o is None:
        blocked += 1
        continue
    cells[(o["decision"], o["residualTax"])] = cells.get((o["decision"], o["residualTax"]), 0) + 1
    if not (o["PC"] == v["P"] - o["PVS"] - o["PVR"] and o["NAL"] == o["PC"] - o["PVL"] and o["RC"] == v["Rv"] - o["TG"]
            and o["G"] == v["Rv"] - o["BV"] and 0 <= o["BV"] <= v["P"] and 0 <= o["S"] <= o["D"] <= v["P"]
            and 0 <= o["AF4"] <= v["n"] * R and 0 <= o["DF4"] <= R and 0 <= o["RC"] <= 9999999999
            and 0 <= o["PVS"] <= v["P"] + 26 and -10000000025 <= o["PC"] <= v["P"] and 0 <= o["PVL"] <= 49999999950
            and -59999999975 <= o["NAL"] <= 9999999998):
        oob += 1
    if any(len(money(o[k])) > 15 for k in MK):
        wide += 1
for k in [("leaseBetter", "gainTaxed"), ("leaseBetter", "noGainTax"), ("leaseNotBetter", "gainTaxed"), ("leaseNotBetter", "noGainTax")]:
    print(f"  格 decision={k[0]} residualTax={k[1]}: {cells.get(k, 0)}")
print("  blocked rows (n > T):", blocked)
print("  rows out of bounds:", oob)
print("  rows wider than 15 characters:", wide)
check(len(cells) == 4 and oob == 0 and wide == 0, "随机段")

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
def facts(lang, v):
    if lang == "zh":
        return (f"设备购置成本 {v['P']}，税法折旧年限 {v['T']} 年，租期 {v['n']} 年，期末残值变现 {v['R']}，每年年末租金 {v['L']}；"
                f"所得税税率 {v['t']}%，税前借款利率 {v['rd']}%，残值折现率 {v['rp']}%。")
    return (f"Cost {v['P']}, tax life {v['T']} years, lease term {v['n']} years, residual proceeds {v['R']}, year-end rent {v['L']}; "
            f"tax rate {v['t']}%, pre-tax borrowing rate {v['rd']}%, residual discount rate {v['rp']}%.")
CLAIM = {
    ("zh", "decision", "leaseBetter"): "净租赁优势 {NAL} 为正：税后租金现值 {PVL} 低于购买的净成本现值 {PC}，租赁更划算。",
    ("zh", "decision", "leaseNotBetter"): "净租赁优势 {NAL} 不为正：税后租金现值 {PVL} 不低于购买的净成本现值 {PC}，租赁不比购买划算。",
    ("zh", "residualTax", "gainTaxed"): "期末残值变现 {R} 高于账面价值 {BV}，利得 {G} 要交所得税 {TG}，税后残值现金流 {RC}。",
    ("zh", "residualTax", "noGainTax"): "期末残值变现 {R} 不高于账面价值 {BV}，没有利得要交税（损失可抵税），税后残值现金流 {RC}。",
    ("en", "decision", "leaseBetter"): "Net advantage of leasing {NAL} is positive: after-tax rent costs {PVL} in present value, less than the {PC} net cost of buying.",
    ("en", "decision", "leaseNotBetter"): "Net advantage of leasing {NAL} is not positive: after-tax rent costs {PVL} in present value, not less than the {PC} net cost of buying.",
    ("en", "residualTax", "gainTaxed"): "Residual proceeds {R} exceed book value {BV}; the {G} gain is taxed {TG}, leaving {RC} after tax.",
    ("en", "residualTax", "noGainTax"): "Residual proceeds {R} do not exceed book value {BV}, so no gain is taxed (a loss saves tax); after tax the residual brings {RC}.",
}
DETAIL = {"zh": "折旧抵税现值 {PVS}，残值现值 {PVR}；税后借款利率 {r}%，年金现值系数 {AF}，复利现值系数 {DF}。",
          "en": "PV of tax shields {PVS}; PV of residual {PVR}; after-tax borrowing rate {r}%, annuity factor {AF}, discount factor {DF}."}
TEACH = {
    "zh": ["租赁或购买决策比较两种方式税后现金流出的现值：净租赁优势 = 购买的净成本现值 − 税后租金现值，为正时租赁更划算。",
           "租金和折旧抵税的风险与借款相当，用税后借款利率折现；期末残值风险较大，用项目要求的报酬率折现。",
           "残值变现高于账面价值的利得要交所得税，低于账面价值的损失可以抵税。"],
    "en": ["Lease or buy compares the present value of after-tax outflows: net advantage of leasing = net cost of buying − PV of after-tax rent; lease if it is positive.",
           "Rent and tax shields are as risky as debt and use the after-tax borrowing rate; the residual is riskier and uses the project's required return.",
           "A gain over book value on disposal is taxed; a loss saves tax."],
}
PRIN = {"zh": "管理会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Management accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
def answer(lang, v, d, g, teaching):
    sep = "" if lang == "zh" else " "
    body = sep.join([facts(lang, v), CLAIM[(lang, "decision", d)].format(**v), CLAIM[(lang, "residualTax", g)].format(**v),
                     DETAIL[lang].format(**v)])
    return OPEN[lang] + sep + body + ("\n\n" + PRIN[lang] if teaching else "")
M13 = "99,999,999.99"
widest = dict(P=M13, T="50", n="50", R=M13, L="9,999,999.99", t="99.99", rd="100.00", rp="100.00",
              D=M13, S=M13, PVS=M13, BV=M13, G="\u221299,999,999.99", TG="\u221299,989,999.99", RC=M13, PVR=M13,
              PC="\u2212100,000,000.25", LA="9,999,999.99", PVL="499,999,999.50", NAL="\u2212599,999,999.75",
              r="100.00", AF="50.0000", DF="1.0000")
bounds = {}
for lang in ("zh", "en"):
    for teaching in (False, True):
        best = max((len(answer(lang, widest, d, g, teaching)), d, g)
                   for d in ("leaseBetter", "leaseNotBetter") for g in ("gainTaxed", "noGainTax"))
        bounds[(lang, teaching)] = best[0]
        print(f"  {lang}{' + 原理' if teaching else ''}: {best[0]}（最宽格 decision={best[1]} residualTax={best[2]}）")
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
vs = {k: money(s[k]) for k in MK}
vs.update(P="1,200,000.00", T="8", n="6", R="200,000.00", L="230,000.00", t="25.00", rd="8.00", rp="12.00",
          r=pct(s["rbp"]), AF=f4(s["AF4"]), DF=f4(s["DF4"]))
for lang in ("zh", "en"):
    a = answer(lang, vs, s["decision"], s["residualTax"], True)
    print(f"== 样例回答（{lang} + 原理，{len(a)} 字符）==")
    print(a)
print("ALL MATCH" if ok else "SOME MISMATCH")
