# FAMA-87 (D1332) MA-40 投资项目敏感分析：最大最小法（各变量使净现值为 0 的临界值）与敏感系数。PO 独立复算。
# 只用标准库与 Fraction；金额为分（整数），百分比为万分之一（25.00% = 2500），寿命、销量为整数。
# 计算一律精确（Fraction），每个显示值只在显示时半分远离零舍入一次。
from fractions import Fraction as Fr
import random

PCT = 10_000                    # 100.00% 的万分之一数
MAX_BIG = 999_999_999           # 9,999,999.99 元（初始投资、年固定付现成本），以分计
MAX_UNIT = 999_999              # 9,999.99 元（单价、单位变动成本），以分计
MAX_VOLUME = 99_999
MAX_LIFE = 10
MAX_TAX = 9_999                 # 99.99%
MAX_RATE = 9_999                # 99.99%
COEF_HIGH, COEF_LOW = Fr(10_000), Fr(1, 10)
VARS = ("price", "volume", "unitVariableCost", "fixedCost", "investment")
ZH = {"price": "单价", "volume": "销量", "unitVariableCost": "单位变动成本", "fixedCost": "年固定付现成本",
      "investment": "初始投资"}
EN = {"price": "price", "volume": "volume", "unitVariableCost": "unit variable cost", "fixedCost": "fixed cash cost",
      "investment": "investment"}

ok = True

def rnd(q):
    """Fraction 半分远离零到整数。"""
    s = -1 if q < 0 else 1
    q = abs(Fr(q))
    n = q.numerator // q.denominator
    if 2 * (q - n) >= 1:
        n += 1
    return s * n

def grp(units, places):
    """整数个 10^-places -> 带千分位的文本（金额）。"""
    s = "-" if units < 0 else ""
    units = abs(units)
    d = 10 ** places
    return f"{s}{units // d:,}" + (f".{units % d:0{places}d}" if places else "")

def plain(units, places):
    """整数个 10^-places -> 不带千分位的文本（百分比、系数，同 exact-decimal.ts 的 fixed）。"""
    s = "-" if units < 0 else ""
    units = abs(units)
    d = 10 ** places
    return f"{s}{units // d}" + (f".{units % d:0{places}d}" if places else "")

def check(cond, m):
    global ok
    if not cond:
        ok = False
        print("MISMATCH:", m)

# ---------- 计算（元为单位的 Fraction） ----------
def annuity(R, n):
    """年金现值系数 A = den·(gⁿ − denⁿ) ÷ (num·gⁿ)，r = num/den，g = den + num。"""
    num, den = R, PCT
    g = den + num
    return Fr(den * (g ** n - den ** n), num * g ** n)

def npv_of(I, n, Q, p, v, F, T, A):
    D = I / n
    ocf = (Q * (p - v) - F) * (1 - T) + D * T
    return -I + ocf * A

def npv_dict(b, n, T, A):
    return npv_of(b["investment"], n, b["volume"], b["price"], b["unitVariableCost"], b["fixedCost"], T, A)

def calc(I_c, n, Q, p_c, v_c, F_c, T_b, R_b):
    I, p, v, F = Fr(I_c, 100), Fr(p_c, 100), Fr(v_c, 100), Fr(F_c, 100)
    T, A = Fr(T_b, PCT), annuity(R_b, n)
    check(A == sum(Fr(PCT, PCT + R_b) ** t for t in range(1, n + 1)), "年金现值系数闭式 = 逐年折现之和")
    D = I / n
    ocf = (Q * (p - v) - F) * (1 - T) + D * T
    pv = ocf * A
    npv = pv - I
    o = dict(inp=(I_c, n, Q, p_c, v_c, F_c, T_b, R_b), D=D, ocf=ocf, A=A, pv=pv, npv=npv, m=p - v)
    if npv <= 0:
        o["rule"] = "npv_not_positive"
        return o
    base = dict(price=p, volume=Fr(Q), unitVariableCost=v, fixedCost=F, investment=I)
    K = (I / A - D * T) / (1 - T)        # 净现值为 0 时 Q(p − v) − F 须等于的数
    crit = dict(price=v + (F + K) / Q, volume=(F + K) / (p - v), unitVariableCost=p - (F + K) / Q,
                fixedCost=Q * (p - v) - K,
                investment=(Q * (p - v) - F) * (1 - T) * A / (1 - T * A / n))
    up = {}
    for k in VARS:
        bb = dict(base)
        bb[k] = bb[k] * Fr(11, 10)
        up[k] = npv_dict(bb, n, T, A)
    coef = {k: (up[k] - npv) / npv / Fr(1, 10) for k in VARS}
    change = {k: (crit[k] - base[k]) / base[k] for k in VARS}
    for k in VARS:
        bb = dict(base)
        bb[k] = crit[k]
        check(npv_dict(bb, n, T, A) == 0, f"临界值使净现值为 0 {k}")
        check(change[k] * coef[k] == -1, f"变动率 × 敏感系数 = −1 {k}")
    o.update(base=base, crit=crit, up=up, coef=coef, change=change)
    mags = [abs(c) for c in coef.values()]
    if max(mags) > COEF_HIGH or min(mags) < COEF_LOW:
        o["rule"] = "sensitivity_out_of_range"
        return o
    o["rule"] = None
    top = max(mags)
    o["mostSensitive"] = [k for k in VARS if abs(coef[k]) == top]
    check(o["mostSensitive"] == ["price"], "单价恒为唯一最敏感")
    rest = {k: abs(coef[k]) for k in VARS if k != "price"}
    second = max(rest.values())
    runners = [k for k in VARS if k != "price" and rest[k] == second]
    o["runnerUp"] = {("volume",): "volume", ("unitVariableCost",): "unitVariableCost",
                     ("volume", "unitVariableCost"): "tie"}[tuple(runners)]
    exp = "volume" if p - v > v else "unitVariableCost" if p - v < v else "tie"
    check(o["runnerUp"] == exp, "其次者由 p − v 与 v 的比较决定")
    o["adverse"] = [k for k in VARS if abs(coef[k]) >= 10]
    o["adverseKind"] = "fragile" if o["adverse"] else "robust"
    o["shown"] = dict(m=grp(rnd(o["m"] * 100), 2), D=grp(rnd(D * 100), 2), ocf=grp(rnd(ocf * 100), 2),
                      A=plain(rnd(A * PCT), 4), pv=grp(rnd(pv * 100), 2), I=grp(I_c, 2), npv=grp(rnd(npv * 100), 2),
                      crit={k: grp(rnd(crit[k] * 100), 2) for k in VARS},
                      change={k: plain(rnd(change[k] * PCT), 2) for k in VARS},
                      up={k: grp(rnd(up[k] * 100), 2) for k in VARS},
                      coef={k: plain(rnd(coef[k] * 100), 2) for k in VARS})
    return o

def head(o):
    I_c, n, Q, p_c, v_c, F_c, T_b, R_b = o["inp"]
    return (f"I {grp(I_c, 2)} n {n} Q {Q:,} p {grp(p_c, 2)} v {grp(v_c, 2)} F {grp(F_c, 2)} "
            f"T {plain(T_b, 2)}% r {plain(R_b, 2)}%")

def show(name, *args, table=False):
    o = calc(*args)
    if o["rule"]:
        print(f"{name}: {head(o)} | 净现值精确 {o['npv']}（≈ {grp(rnd(o['npv'] * 100), 2)}）| 阻断 {o['rule']}")
        return o
    s = o["shown"]
    print(f"{name}: {head(o)}")
    print(f"    边际 {s['m']} 折旧 {s['D']} 营业现金流量 {s['ocf']} 系数 {s['A']} 现值 {s['pv']} 净现值 {s['npv']}"
          f" | 其次 {o['runnerUp']} | 不利 10% {o['adverseKind']} {o['adverse']}")
    if table:
        for k in VARS:
            print(f"    {ZH[k]}  临界值 {s['crit'][k]}  变动率 {s['change'][k]}%  "
                  f"+10% 后净现值 {s['up'][k]}  敏感系数 {s['coef'][k]}")
    else:
        print("    敏感系数 " + "  ".join(f"{ZH[k]} {s['coef'][k]}" for k in VARS))
    return o

def var(**kw):
    dd = dict(zip(("I", "n", "Q", "p", "v", "F", "T", "R"), S))
    dd.update(kw)
    return tuple(dd[k] for k in ("I", "n", "Q", "p", "v", "F", "T", "R"))

def is_(o, runner, adverse, **shown):
    check(o["rule"] is None, f"{o['inp']} 不应阻断")
    if o["rule"]:
        return
    check(o["runnerUp"] == runner, f"{o['inp']} runnerUp {o['runnerUp']} ≠ {runner}")
    check(o["adverse"] == adverse, f"{o['inp']} adverse {o['adverse']} ≠ {adverse}")
    for k, want in shown.items():
        got = o["shown"][k] if "." not in k else o["shown"][k.split(".")[0]][k.split(".")[1]]
        check(got == want, f"{o['inp']} {k} {got} ≠ {want}")

# ---------- 样例 ----------
S = (60_000_000, 5, 10_000, 10_000, 6_000, 20_000_000, 2500, 1000)
print("== 样例 MA-40（初始投资 600,000，寿命 5 年直线折旧无残值；年销量 10,000、单价 100、单位变动成本 60、"
      "年固定付现成本 200,000；所得税税率 25%，折现率 10%）==")
s = show("样例", *S, table=True)
is_(s, "unitVariableCost", ["price", "volume", "unitVariableCost"],
    m="40.00", D="120,000.00", ocf="180,000.00", A="3.7908", pv="682,341.62", npv="82,341.62",
    **{"crit.price": "97.10", "crit.volume": "9,275.95", "crit.unitVariableCost": "62.90",
       "crit.fixedCost": "228,962.02", "crit.investment": "701,598.54",
       "change.price": "-2.90", "change.volume": "-7.24", "change.unitVariableCost": "4.83",
       "change.fixedCost": "14.48", "change.investment": "16.93",
       "up.price": "366,650.63", "up.volume": "196,065.22", "up.unitVariableCost": "-88,243.79",
       "up.fixedCost": "25,479.82", "up.investment": "33,713.98",
       "coef.price": "34.53", "coef.volume": "13.81", "coef.unitVariableCost": "-20.72",
       "coef.fixedCost": "-6.91", "coef.investment": "-5.91"})
print(f"  精确：A = {s['A']}；净现值 = {s['npv']}")

print("== 对照用例 ==")
b = show("b  v 改 40、F 改 400,000（净现值不变；边际 60 > v，销量其次）", *var(v=4_000, F=40_000_000))
is_(b, "volume", ["price", "volume", "unitVariableCost", "fixedCost"])
c = show("c  v 改 50、F 改 300,000（净现值不变；p = 2v，并列其次）", *var(v=5_000, F=30_000_000))
is_(c, "tie", ["price", "volume", "unitVariableCost", "fixedCost"])
check(c["coef"]["volume"] == -c["coef"]["unitVariableCost"], "c 并列为精确相等")
d = show("d  样例改 p 150、v 80（各变量不利 10% 净现值仍为正；v 其次）", *var(p=15_000, v=8_000))
is_(d, "unitVariableCost", [])
e = show("e  d 改 v 70（robust，销量其次）", *var(p=15_000, v=7_000))
is_(e, "volume", [])
f = show("f  d 改 v 75（robust，并列）", *var(p=15_000, v=7_500))
is_(f, "tie", [])
g = show("g  单价敏感系数恰为 10（T 0，n 1，r 10%）", 717_000, 1, 100, 10_000, 1_000, 11_300, 0, 1000)
is_(g, "volume", ["price"], **{"coef.price": "10.00"})
check(g["coef"]["price"] == 10, "g 单价敏感系数精确为 10")
g1 = show("g' g 改 I 7,169.99（系数略低于 10，robust）", 716_999, 1, 100, 10_000, 1_000, 11_300, 0, 1000)
is_(g1, "volume", [], **{"coef.price": "10.00"})
h = show("h  单价敏感系数恰为 10,000（允许）", 80_000, 1, 1000, 100_000, 99_900, 2_000, 0, 1000)
check(h["rule"] is None and h["coef"]["price"] == 10_000, "h 系数精确 10,000 且不阻断")
is_(h, "unitVariableCost", ["price", "volume", "unitVariableCost"], **{"coef.price": "10000.00"})
h1 = show("h' h 改 I 800.01（系数超过 10,000）", 80_001, 1, 1000, 100_000, 99_900, 2_000, 0, 1000)
check(h1["rule"] == "sensitivity_out_of_range", "h' 阻断 sensitivity_out_of_range")
k = show("k  年固定付现成本敏感系数恰为 −0.1（允许）", 800_000, 1, 110, 10_000, 1_000, 10_000, 0, 1000)
check(k["rule"] is None and k["coef"]["fixedCost"] == Fr(-1, 10), "k 系数精确 −0.1 且不阻断")
is_(k, "volume", ["price"], **{"coef.fixedCost": "-0.10", "change.fixedCost": "1000.00"})
k1 = show("k' k 改 F 99.99（系数绝对值低于 0.1）", 800_000, 1, 110, 10_000, 1_000, 9_999, 0, 1000)
check(k1["rule"] == "sensitivity_out_of_range", "k' 阻断 sensitivity_out_of_range")
z = show("z  净现值恰为 0", 800_000, 1, 110, 10_000, 1_000, 110_000, 0, 1000)
check(z["rule"] == "npv_not_positive" and z["npv"] == 0, "z 净现值精确为 0 → npv_not_positive")
z1 = show("z' z 改 I 7,999.99（净现值 0.01，系数超过 10,000）", 799_999, 1, 110, 10_000, 1_000, 110_000, 0, 1000)
check(z1["rule"] == "sensitivity_out_of_range" and z1["npv"] == Fr(1, 100), "z' 阻断 sensitivity_out_of_range")
y = show("y  p = v（边际为 0，净现值必为负）", *var(p=6_000))
check(y["rule"] == "npv_not_positive" and y["npv"] < 0, "y 阻断 npv_not_positive")
x = show("x  样例改 r 20%（净现值为负）", *var(R=2000))
check(x["rule"] == "npv_not_positive" and x["npv"] < 0, "x 阻断 npv_not_positive")
t0 = show("t  样例改 T 0（无折旧抵税）", *var(T=0))
is_(t0, "unitVariableCost", ["price", "unitVariableCost"])
n1 = show("n  样例改 n 10、I 1,000,000", *var(n=10, I=100_000_000))
is_(n1, "unitVariableCost", ["price", "volume", "unitVariableCost", "fixedCost", "investment"])
s1 = show("s1 样例只改 v 45（边际 55 > v，其次改为销量）", *var(v=4_500))
is_(s1, "volume", [], npv="508,805.13", **{"coef.volume": "3.07"})
s2 = show("s2 样例只改 F 100,000（不利清单变短）", *var(F=10_000_000))
is_(s2, "unitVariableCost", [], npv="366,650.63", **{"coef.price": "7.75"})

print("== 整组规则（依次判定）==")
print("  1 npv_not_positive：净现值 ≤ 0（含 p ≤ v，此时净现值必为负）")
print("  2 sensitivity_out_of_range：任一敏感系数绝对值 > 10,000 或 < 0.1")
print("  z（净现值恰为 0）→", z["rule"], "；z' →", z1["rule"], "；h' →", h1["rule"], "；k' →", k1["rule"],
      "；y →", y["rule"], "；x →", x["rule"])

print("== 宽度（未阻断时的上界）==")
A_MAX = annuity(1, MAX_LIFE)   # r 0.01%、10 年，系数最大
A_MIN = annuity(MAX_RATE, 1)   # r 99.99%、1 年，系数最小
REV_MAX = Fr(MAX_VOLUME * MAX_UNIT, 100)
# 未阻断 ⇒ |初始投资的敏感系数| = I(1 − T·A/n) ÷ 净现值 ≥ 0.1 ⇒ 净现值 ≤ 10·I ≤ 10 × 9,999,999.99
NPV_B = Fr(MAX_BIG * 10, 100)
PV_B = NPV_B + Fr(MAX_BIG, 100)                 # 现值合计 = 净现值 + 初始投资
OCF_B = PV_B / A_MIN                            # 年税后营业现金流量 = 现值合计 ÷ A
UP_B = NPV_B + REV_MAX * A_MAX / 10             # +10% 后净现值 = 净现值 ± 0.1 × 该变量那一项，最大的一项 ≤ Q·p·A
W = dict(npv=grp(rnd(NPV_B * 100), 2), pv=grp(rnd(PV_B * 100), 2), ocf=grp(rnd(OCF_B * 100), 2),
         up=grp(-rnd(UP_B * 100), 2))
print(f"  年金现值系数 {plain(rnd(A_MIN * PCT), 4)}–{plain(rnd(A_MAX * PCT), 4)}；营业收入上限 {grp(rnd(REV_MAX * 100), 2)}")
print(f"  净现值 ≤ {W['npv']}（{len(W['npv'])} 字符）；营业现金流量现值 ≤ {W['pv']}（{len(W['pv'])}）；"
      f"年税后营业现金流量 ≤ {W['ocf']}（{len(W['ocf'])}）；+10% 后净现值绝对值 ≤ {W['up'][1:]}，带负号 {len(W['up'])} 字符")
CB = grp(MAX_BIG * 11, 2)
print(f"  临界值（|变动率| ≤ 1000%，临界值 ≤ 11 × 基准）：金额 ≤ {CB}（{len(CB)} 字符），"
      f"销量 ≤ {grp(MAX_VOLUME * 1100, 2)}（12），单价类 ≤ {grp(MAX_UNIT * 11, 2)}（10）；变动率最宽 -1000.00（8 字符），敏感系数最宽 -10000.00（9 字符）")
check((len(W["npv"]), len(W["pv"]), len(W["ocf"]), len(W["up"]), len(CB)) == (13, 14, 14, 17, 14), "宽度上界")
w = show("w  宽度见证（I、F 上限，Q、p 上限，r 0.01%，10 年）", MAX_BIG, 10, MAX_VOLUME, MAX_UNIT, 979_000, MAX_BIG, 0, 1)
check(w["rule"] is None, "w 不阻断")
wv = max((v for part in ("crit", "up") for v in w["shown"][part].values()), key=len)
widest_w = len(wv)
print("  w 表格值最宽", widest_w, "字符：", wv, "；单位变动成本 +10% 后净现值", w["shown"]["up"]["unitVariableCost"])
widest_sample = max(len(v) for o in (s, b, c, d, e, f, g, h, k, t0, n1)
                    for part in ("crit", "up", "coef", "change") for v in o["shown"][part].values())
print("  样例与对照用例表格值最宽", widest_sample, "字符")
check((widest_w, widest_sample) == (16, 12), "见证宽度")

print("== 随机段（种子 87，4,000 组）==")
rng = random.Random(87)
def pick(lo, hi):
    xx = rng.random()
    if xx < 0.05:
        return lo
    if xx < 0.1:
        return hi
    return int(lo + (hi - lo) * rng.random() ** 3)
counts, rules, bad = {}, {}, 0
for _ in range(4000):
    n = rng.randint(1, MAX_LIFE)
    Q = pick(1, MAX_VOLUME)
    v_c = pick(1, MAX_UNIT)
    u = rng.random()
    if u < 0.05 and 2 * v_c <= MAX_UNIT:
        p_c = 2 * v_c                    # 5% 的组取 p = 2v，让“并列其次”在随机段里出现
    else:
        p_c = min(MAX_UNIT, v_c + pick(1, MAX_UNIT)) if u < 0.8 else pick(1, MAX_UNIT)
    F_c = pick(1, MAX_BIG)
    I_c = pick(1, MAX_BIG)
    T_b = pick(0, MAX_TAX)
    R_b = pick(1, MAX_RATE)
    o = calc(I_c, n, Q, p_c, v_c, F_c, T_b, R_b)
    if o["rule"]:
        rules[o["rule"]] = rules.get(o["rule"], 0) + 1
    else:
        key = (o["runnerUp"], o["adverseKind"])
        counts[key] = counts.get(key, 0) + 1
        sh = o["shown"]
        if (len(sh["npv"]) > 13 or len(sh["pv"]) > 14 or len(sh["ocf"]) > 14
                or max(len(x) for x in sh["up"].values()) > 17 or max(len(x) for x in sh["crit"].values()) > 14
                or max(len(x) for x in sh["coef"].values()) > 9 or max(len(x) for x in sh["change"].values()) > 8):
            bad += 1
for key in [(r, a) for r in ("volume", "unitVariableCost", "tie") for a in ("fragile", "robust")]:
    print(f"  runnerUp={key[0]} adverse={key[1]}: {counts.get(key, 0)}")
for key in ("npv_not_positive", "sensitivity_out_of_range"):
    print(f"  阻断 {key}: {rules.get(key, 0)}")
print("  超出宽度上界（应为 0）:", bad)
check(bad == 0, "随机段宽度")
check(counts == {("volume", "fragile"): 10, ("volume", "robust"): 42, ("unitVariableCost", "fragile"): 75,
                 ("unitVariableCost", "robust"): 28, ("tie", "fragile"): 3, ("tie", "robust"): 7}
      and rules == {"npv_not_positive": 2170, "sensitivity_out_of_range": 1665}, "随机段计数")

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "初始投资 {I}，寿命 {n} 年（直线折旧、无残值）；年销量 {Q}，单价 {p}，单位变动成本 {v}，年固定付现成本 {F}；所得税税率 {T}%，折现率 {r}%。",
         "en": "Investment {I}, {n} years, straight-line, no salvage; volume {Q} a year, price {p}, unit variable cost {v}, fixed cash cost {F} a year; tax {T}%, discount rate {r}%."}
METHOD = {"zh": "年折旧 {D}，年税后营业现金流量 {ocf}，年金现值系数 {A}，净现值 {npv}；敏感系数 = 净现值变动百分比 ÷ 变量变动百分比（各变量单独 +10%）。",
          "en": "Depreciation {D}, after-tax operating cash flow {ocf} a year, annuity factor {A}, NPV {npv}; coefficient = % change in NPV ÷ % change in the variable (each +10% alone)."}
TOP = {"zh": "单价的敏感系数 {cp} 绝对值最大，临界值 {pc}，变动率 {pg}%。",
       "en": "Price is the most sensitive (coefficient {cp}; break-even {pc}, change {pg}%)."}
RUN = {
    ("zh", "volume"): "其次是销量（敏感系数 {cq}）：单位边际贡献 {m} 高于单位变动成本 {v}。",
    ("zh", "unitVariableCost"): "其次是单位变动成本（敏感系数 {cv}）：单位变动成本 {v} 高于单位边际贡献 {m}。",
    ("zh", "tie"): "销量与单位变动成本并列其次（敏感系数 {cq} 与 {cv}）：单位边际贡献 {m} 等于单位变动成本。",
    ("en", "volume"): "Next is volume ({cq}): the unit contribution margin {m} exceeds the unit variable cost {v}.",
    ("en", "unitVariableCost"): "Next is unit variable cost ({cv}): {v} exceeds the unit contribution margin {m}.",
    ("en", "tie"): "Volume and unit variable cost tie next ({cq}, {cv}): the unit contribution margin {m} equals the unit variable cost.",
}
ADV = {
    ("zh", "fragile"): "按本页口径，{list}单独不利变动 10% 就会使净现值不为正。",
    ("zh", "robust"): "按本页口径，各变量单独不利变动 10%，净现值仍为正。",
    ("en", "fragile"): "On this page's basis, a 10% adverse change in {list} alone leaves NPV not positive.",
    ("en", "robust"): "On this page's basis, NPV stays positive after any single 10% adverse change.",
}
TEACH = {
    "zh": ["临界值是使净现值为 0 的变量取值，变动率 = −1 ÷ 敏感系数。",
           "敏感系数绝对值越大，净现值对该变量越敏感。",
           "净现值为正时，单价总是最敏感。"],
    "en": ["A break-even value makes NPV 0; its change = −1 ÷ the coefficient.",
           "The larger the coefficient's size, the more sensitive NPV is.",
           "With a positive NPV, price always ranks first."],
}
PRIN = {"zh": "管理会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Management accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
NEVER = ["情景分析", "概率", "蒙特卡洛", "期望值", "标准差", "实物期权", "风险调整", "分录", "一定", "保证", "应当", "建议",
         "scenario", "probabilit", "monte carlo", "expected value", "standard deviation", "real option", "risk-adjusted",
         "journal", "guarantee", "should", "recommend"]
def joined(lang, names):
    if lang == "zh":
        return "、".join(ZH[xx] for xx in names)
    w = [EN[xx] for xx in names]
    return w[0] if len(w) == 1 else ", ".join(w[:-1]) + " or " + w[-1]
REACH = [(r, a) for r in ("volume", "unitVariableCost", "tie") for a in ("fragile", "robust")]
def answer(lang, v, runner, adverse, teaching):
    sep = "" if lang == "zh" else " "
    adv = ADV[(lang, "fragile" if adverse else "robust")].format(list=joined(lang, adverse) if adverse else "")
    body = [FACTS[lang].format(**v), METHOD[lang].format(**v), TOP[lang].format(**v), RUN[(lang, runner)].format(**v), adv]
    text = OPEN[lang] + sep + sep.join(body)
    return text + ("\n\n" + PRIN[lang] if teaching else "")
BIG, UNIT, PC = "9,999,999.99", "9,999.99", "99.99"
widest = dict(I=BIG, n="10", Q="99,999", p=UNIT, v=UNIT, F=BIG, T=PC, r=PC, m=UNIT, D=BIG, ocf=W["ocf"],
              A=plain(rnd(A_MAX * PCT), 4), npv=W["npv"], cp="10000.00", pc=grp(MAX_UNIT * 11, 2), pg="-1000.00",
              cq="10000.00", cv="-10000.00")
ALL = list(VARS)
print(f"  各占位最宽：大额 {len(BIG)}、单价类 {len(UNIT)}、销量 6、百分比 5、年 2、净现值 {len(W['npv'])}、年税后营业现金流量 {len(W['ocf'])}、"
      f"年金现值系数 {len(widest['A'])}、敏感系数 9、单价临界值 {len(widest['pc'])}、变动率 8 字符；不利清单取全部五个变量")
bounds = {}
for lang in ("zh", "en"):
    for te in (False, True):
        m = max((len(answer(lang, widest, r, ALL if a == "fragile" else [], te)), r, a) for r, a in REACH)
        bounds[(lang, te)] = m[0]
        print(f"  {lang}{' + 原理' if te else ''}: {m[0]}（最宽格 runnerUp={m[1]}，adverse={m[2]}）")
check(bounds == {("zh", False): 434, ("zh", True): 523, ("en", False): 846, ("en", True): 1076}, "D990 四格")
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
for lang in ("zh", "en"):
    for r, a in REACH:
        text = answer(lang, widest, r, ALL if a == "fragile" else [], True).lower()
        hits = [w for w in NEVER if w.lower() in text]
        check(not hits, f"NEVER {lang} {r} {a} {hits}")
print(f"  NEVER 清单在 {len(REACH)} 个组合 × 中英全文中 0 处")
def vs(o):
    I_c, n, Q, p_c, v_c, F_c, T_b, R_b = o["inp"]
    sh = o["shown"]
    return dict(I=grp(I_c, 2), n=n, Q=f"{Q:,}", p=grp(p_c, 2), v=grp(v_c, 2), F=grp(F_c, 2), T=plain(T_b, 2),
                r=plain(R_b, 2), m=sh["m"], D=sh["D"], ocf=sh["ocf"], A=sh["A"], npv=sh["npv"],
                cp=sh["coef"]["price"], pc=sh["crit"]["price"], pg=sh["change"]["price"],
                cq=sh["coef"]["volume"], cv=sh["coef"]["unitVariableCost"])
lens = {}
for name, o in (("样例", s), ("b", b), ("c", c), ("d", d)):
    for lang in ("zh", "en"):
        text = answer(lang, vs(o), o["runnerUp"], o["adverse"], True)
        lens[(name, lang)] = len(text)
        print(f"== {name} 回答（{lang} + 原理，{len(text)} 字符）==")
        print(text)
check(lens == {("样例", "zh"): 464, ("样例", "en"): 972, ("b", "zh"): 467, ("b", "en"): 999,
               ("c", "zh"): 478, ("c", "en"): 1024, ("d", "zh"): 453, ("d", "en"): 938}, "样例回答长度")

print("== 图标路径 ==")
ICON = "M12 3v18M5 6h14M7 10h10M8.5 14h7M10 18h4"
print(" ", ICON, len(ICON), "字符")
check(len(ICON) == 40, "图标 40 字符")
print("ALL MATCH" if ok else "SOME MISMATCH")
