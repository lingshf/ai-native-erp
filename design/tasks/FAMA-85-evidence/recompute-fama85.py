# FAMA-85 (D1327) MA-39 可转换债券筹资：底线价值、投资者是否转换、税前筹资成本与可接受区间。PO 独立复算。
# 只用标准库与 Fraction；金额为分（整数），百分比为万分之一（12.00% = 1200），年数、股数为整数。
from fractions import Fraction as Fr
import random

PCT = 10_000                 # 100.00% 的万分之一数
MAX_AMOUNT = 99_999_999      # 999,999.99 元，以分计
MAX_RATIO = 10_000           # 每张可转换股数上限
MAX_YEARS = 10
# 内含报酬率照 MA-6（capital-budgeting-irr.ts）：比率以 10^-10 为单位，在 [−99%, 1,000%] 上二分，
# 区间窄于 10^-8 即停，再按精确符号定两位百分比。
RATE_UNIT = 10_000_000_000
LOWEST, HIGHEST, WIDTH = -9_900_000_000, 100_000_000_000, 100
UNITS_PER_SHOWN, HALF_SHOWN = 1_000_000, 500_000
MAX_HALVINGS = 31            # ceil(log2(1.099 × 10^11 ÷ 100)) = 31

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
    """整数个 10^-places -> 不带千分位的文本（百分比，同 exact-decimal.ts 的 fixed）。"""
    s = "-" if units < 0 else ""
    units = abs(units)
    d = 10 ** places
    return f"{s}{units // d}.{units % d:0{places}d}"

def cents(q):
    return rnd(q)

# ---------- 内含报酬率（照 MA-6 的算法独立重写） ----------
def npv_sign(P, flows, units):
    growth = RATE_UNIT + units
    k = len(flows)
    num = sum(f * RATE_UNIT ** (t + 1) * growth ** (k - t - 1) for t, f in enumerate(flows)) - P * growth ** k
    return (num > 0) - (num < 0)

def irr(P, flows):
    """返回 (状态, 两位百分比的百分之一单位, 二分次数)。"""
    lo, hi = LOWEST, HIGHEST
    ls, hs = npv_sign(P, flows, lo), npv_sign(P, flows, hi)
    if ls == 0:
        return "value", rnd(Fr(lo, UNITS_PER_SHOWN)), 0
    if hs == 0:
        return "value", rnd(Fr(hi, UNITS_PER_SHOWN)), 0
    if ls == hs:
        return "outOfRange", None, 0
    steps = 0
    while hi - lo >= WIDTH:
        mid = (lo + hi) // 2 if lo + hi >= 0 else -((-(lo + hi)) // 2)   # bigint 除法向零截断
        steps += 1
        sg = npv_sign(P, flows, mid)
        if sg == 0:
            return "value", rnd(Fr(mid, UNITS_PER_SHOWN)), steps
        if sg == ls:
            lo = mid
        else:
            hi = mid
    root = (lo + hi) // 2 if lo + hi >= 0 else -((-(lo + hi)) // 2)
    shown = rnd(Fr(root, UNITS_PER_SHOWN))
    def above(point):
        sg = npv_sign(P, flows, point)
        return point > 0 if sg == 0 else sg > 0
    if not above(shown * UNITS_PER_SHOWN - HALF_SHOWN):
        shown -= 1
    elif above(shown * UNITS_PER_SHOWN + HALF_SHOWN):
        shown += 1
    return "value", shown, steps

def npv_at(P, flows, rate):
    """精确净现值（元的 Fraction 倍数无关，只看符号）。rate 为 Fraction。"""
    return sum(Fr(f) / (1 + rate) ** (t + 1) for t, f in enumerate(flows)) - P

# ---------- 计算 ----------
NAMES = ("F", "P", "c", "n", "R", "S0", "g", "k", "C", "rd", "T", "ke")

def calc(F, P, c, n, R, S0, g, k, C, rd, T, ke):
    """F、P、S0、C 为分；c、g、rd、T、ke 为万分之一；n、k 为年；R 为股。"""
    o = {"in": (F, P, c, n, R, S0, g, k, C, rd, T, ke)}
    # 整组规则，按此顺序判定，第一条命中即阻断
    if k > n:
        o["rule"] = "call_after_term"
        return o
    if ke * PCT <= rd * (PCT - T):          # ke ÷ (1 − T) ≤ rd
        o["rule"] = "range_empty"
        return o
    coupon = cents(Fr(F * c, PCT))          # 每年利息，先按分舍入（现金流以分计）
    r = Fr(rd, PCT)
    rows = []
    for t in range(0, k + 1):
        left = n - t
        pb = sum(Fr(coupon) / (1 + r) ** j for j in range(1, left + 1)) + Fr(F) / (1 + r) ** left
        cv = Fr(S0) * (1 + Fr(g, PCT)) ** t * R
        rows.append((t, pb, cv, max(pb, cv)))
    cvk = cents(rows[k][2])                 # 第 k 年转换价值按分舍入后作为现金流
    convert = cvk > C
    terminal = cvk if convert else C
    flows = [coupon] * k
    flows[-1] += terminal
    o.update(coupon=coupon, rows=rows, cvk=cvk, terminal=terminal, flows=flows)
    if sum(flows) <= P:                     # 内含报酬率 ≤ 0
        o["rule"] = "irr_not_positive"
        return o
    st, shown, steps = irr(P, flows)
    o["steps"] = steps
    if st != "value":
        o["rule"] = "irr_out_of_range"
        return o
    assert steps <= MAX_HALVINGS
    o["rule"] = None
    kp = Fr(ke, PCT - T)                    # 税前股权成本 = ke ÷ (1 − T)
    at_rd = npv_at(P, flows, r)
    at_kp = npv_at(P, flows, kp)
    # 单一变号的现金流：净现值随折现率递减，所以按两端净现值的符号精确判定区间
    o["range"] = "tooLow" if at_rd <= 0 else "tooHigh" if at_kp >= 0 else "within"
    o["conversion"] = "convert" if convert else "redeem"
    o["kp"] = kp
    o["shown"] = dict(
        Ic=grp(coupon, 2), CVk=grp(cvk, 2), PBk=grp(cents(rows[k][1]), 2), FVk=grp(cents(rows[k][3]), 2),
        irr=plain(shown, 2), kp=plain(rnd(kp * PCT), 2), terminal=grp(terminal, 2),
        table=[(t, grp(cents(pb), 2), grp(cents(cv), 2), grp(cents(fv), 2)) for t, pb, cv, fv in rows])
    o["irr"] = shown
    return o

def head(o):
    F, P, c, n, R, S0, g, k, C, rd, T, ke = o["in"]
    return (f"F {grp(F, 2)} P {grp(P, 2)} c {plain(c, 2)}% n {n} R {R:,} S0 {grp(S0, 2)} g {plain(g, 2)}% "
            f"k {k} C {grp(C, 2)} rd {plain(rd, 2)}% T {plain(T, 2)}% ke {plain(ke, 2)}%")

def show(name, *args, table=False):
    o = calc(*args)
    if o["rule"]:
        print(f"{name}: {head(o)} | 阻断 {o['rule']}")
        return o
    s = o["shown"]
    print(f"{name}: {head(o)} | 利息 {s['Ic']} 第 k 年 纯债券 {s['PBk']} 转换 {s['CVk']} 底线 {s['FVk']} "
          f"现金流 {s['terminal']} | 税前成本 {s['irr']}% 税前股权成本 {s['kp']}%（二分 {o['steps']} 次）"
          f" -> range={o['range']} conversion={o['conversion']}")
    if table:
        for t, pb, cv, fv in s["table"]:
            print(f"    第 {t} 年  纯债券价值 {pb}  转换价值 {cv}  底线价值 {fv}")
    return o

ok = True
def check(cond, m):
    global ok
    if not cond:
        ok = False
        print("MISMATCH:", m)

S = (100_000, 100_000, 1000, 10, 40, 2200, 600, 8, 105_000, 1200, 2500, 1500)
def var(**kw):
    v = dict(zip(NAMES, S))
    v.update(kw)
    return tuple(v[x] for x in NAMES)

def is_(o, rng, conv, **shown):
    if o["rule"] or o["range"] != rng or o["conversion"] != conv:
        return False
    return all(o["shown"][key] == val for key, val in shown.items())

print("== 样例 MA-39（面值 1,000，平价发行，票面 10%，10 年；每张转 40 股，股价 22、年增 6%；第 8 年末按 1,050 赎回；普通债券 12%，税率 25%，股权成本 15%）==")
s = show("样例", *S, table=True)
TABLE = [
    (0, "887.00", "880.00", "887.00"), (1, "893.44", "932.80", "932.80"),
    (2, "900.65", "988.77", "988.77"), (3, "908.72", "1,048.09", "1,048.09"),
    (4, "917.77", "1,110.98", "1,110.98"), (5, "927.90", "1,177.64", "1,177.64"),
    (6, "939.25", "1,248.30", "1,248.30"), (7, "951.96", "1,323.19", "1,323.19"),
    (8, "966.20", "1,402.59", "1,402.59")]
check(is_(s, "within", "convert", Ic="100.00", CVk="1,402.59", PBk="966.20", FVk="1,402.59",
          irr="13.14", kp="20.00") and s["shown"]["table"] == TABLE, "样例")

print("== 对照用例 ==")
a = show("a  g 4%", *var(g=400))
b = show("b  g 2%", *var(g=200))
c = show("c  R 80", *var(R=80))
d = show("d  g 0，c 22%", *var(g=0, c=2200))
e = show("e  g 0，c 13%", *var(g=0, c=1300))
h = show("h  g 0，c 12%，C 1,000（IRR 恰为 12%）", *var(g=0, c=1200, C=100_000))
h1 = show("h' h 改 P 999.99", *var(g=0, c=1200, C=100_000, P=99_999))
h2 = show("h'' h 改 P 1,000.01", *var(g=0, c=1200, C=100_000, P=100_001))
t = show("t  g 0，c 20%，C 1,000（IRR 恰为 20%）", *var(g=0, c=2000, C=100_000))
q = show("q  g 0，S0 26.25（转换价值恰为 1,050）", *var(g=0, S0=2625))
check(is_(a, "tooLow", "convert", CVk="1,204.34", irr="11.68"), "a")
check(is_(b, "tooLow", "redeem", CVk="1,031.06", irr="10.43"), "b")
check(is_(c, "tooHigh", "convert", CVk="2,805.17", irr="20.67"), "c")
check(is_(d, "tooHigh", "redeem", PBk="1,169.01", CVk="880.00", irr="22.28"), "d")
check(is_(e, "within", "redeem", CVk="880.00", irr="13.39"), "e")
check(is_(h, "tooLow", "redeem", irr="12.00"), "h")
check(is_(h1, "within", "redeem", irr="12.00"), "h'")
check(is_(h2, "tooLow", "redeem", irr="12.00"), "h''")
check(is_(t, "tooHigh", "redeem", irr="20.00"), "t")
check(is_(q, "tooLow", "redeem", CVk="1,050.00", terminal="1,050.00"), "q")
print(f"  h 精确：NPV(12%) = {npv_at(h['in'][1], h['flows'], Fr(12, 100))}；h' = {npv_at(h1['in'][1], h1['flows'], Fr(12, 100))}；h'' = {npv_at(h2['in'][1], h2['flows'], Fr(12, 100))}")
print(f"  t 精确：NPV(20%) = {npv_at(t['in'][1], t['flows'], Fr(20, 100))}")

print("== 整组规则（依次判定）==")
r1 = show("r1 n 5（赎回年份 8 晚于期限）", *var(n=5))
r2 = show("r2 ke 9%（税前股权成本 12% = 普通债券利率）", *var(ke=900))
r3 = show("r3 P 2,500（现金流合计 2,202.59 < 发行价格）", *var(P=250_000))
r3b = show("r3' P 2,202.59（合计恰等于发行价格，IRR = 0）", *var(P=220_259))
r4 = show("r4 P 0.01（IRR 高于 1,000%）", *var(P=1))
r5 = show("r5 n 5 且 ke 9%（两条都违反，先报 call_after_term）", *var(n=5, ke=900))
check(r1["rule"] == "call_after_term" and r2["rule"] == "range_empty" and r3["rule"] == "irr_not_positive"
      and r3b["rule"] == "irr_not_positive" and r4["rule"] == "irr_out_of_range"
      and r5["rule"] == "call_after_term", "整组规则")
k10 = show("k10 n 10，k 10（到期即赎回，表 11 行）", *var(k=10))
check(k10["rule"] is None and len(k10["shown"]["table"]) == 11, "k = n")

print("== 宽度 ==")
wC = calc(MAX_AMOUNT, MAX_AMOUNT, 0, 10, MAX_RATIO, MAX_AMOUNT, 9999, 10, 1, 1, 0, 9999)
wB = calc(MAX_AMOUNT, MAX_AMOUNT, 9999, 10, 1, 1, 0, 1, MAX_AMOUNT, 1, 0, 9999)
CV_MAX = grp(cents(Fr(MAX_AMOUNT) * (1 + Fr(9999, PCT)) ** 10 * MAX_RATIO), 2)
print(f"  转换价值最宽（S0 上限、g 99.99%、R 10,000、第 10 年）{CV_MAX}（{len(CV_MAX)} 字符）")
pbw = wB["shown"]["table"][0][1]
print(f"  纯债券价值最宽（F 上限、c 99.99%、rd 0.01%、10 年）{pbw}（{len(pbw)} 字符）规则 {wB['rule']}")
print(f"  wC 规则 {wC['rule']}；每年利息最宽 {grp(cents(Fr(MAX_AMOUNT * 9999, PCT)), 2)}")
KP_MAX = plain(rnd(Fr(9999, PCT - 9999) * PCT), 2)
print(f"  税前股权成本最宽 {KP_MAX}（{len(KP_MAX)} 字符）；税前筹资成本最宽 1000.00（7 字符）")
check(CV_MAX == "10,234,881,049,497.60" and pbw == "10,992,503.19" and KP_MAX == "999900.00", "宽度")

print("== 随机段（种子 85，4,000 组）==")
rng = random.Random(85)
def pick(lo, hi):
    x = rng.random()
    if x < 0.05: return lo
    if x < 0.10: return hi
    if x < 0.70: return rng.randint(lo, min(hi, lo + 10 ** rng.randint(1, 5)))
    return rng.randint(lo, hi)
counts, rules, bad, most = {}, {}, 0, 0
for _ in range(4000):
    o = calc(pick(1, MAX_AMOUNT), pick(1, MAX_AMOUNT), pick(0, 9999), pick(1, 10), pick(1, MAX_RATIO),
             pick(1, MAX_AMOUNT), pick(0, 9999), pick(1, 10), pick(1, MAX_AMOUNT), pick(1, 9999),
             pick(0, 9999), pick(1, 9999))
    if o["rule"]:
        rules[o["rule"]] = rules.get(o["rule"], 0) + 1
        continue
    key = (o["range"], o["conversion"])
    counts[key] = counts.get(key, 0) + 1
    most = max(most, o["steps"])
    w = o["shown"]
    if (max(len(x) for row in w["table"] for x in row[1:]) > len(CV_MAX) or len(w["irr"]) > 7
            or len(w["kp"]) > len(KP_MAX)):
        bad += 1
for key in [(r, cv) for r in ("within", "tooLow", "tooHigh") for cv in ("convert", "redeem")]:
    print(f"  range={key[0]} conversion={key[1]}: {counts.get(key, 0)}")
for key in ("call_after_term", "range_empty", "irr_not_positive", "irr_out_of_range"):
    print(f"  阻断 {key}: {rules.get(key, 0)}")
print("  超出宽度上界（应为 0）:", bad, "；最多二分次数:", most)
check(sum(counts.values()) + sum(rules.values()) == 4000 and bad == 0 and most <= MAX_HALVINGS, "随机段")
RANDOM = ({("within", "convert"): 81, ("within", "redeem"): 32, ("tooLow", "convert"): 16,
           ("tooLow", "redeem"): 21, ("tooHigh", "convert"): 179, ("tooHigh", "redeem"): 64},
          {"call_after_term": 1817, "range_empty": 889, "irr_not_positive": 192, "irr_out_of_range": 709})
check((counts, rules) == RANDOM, "随机段计数")

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "面值 {F}，发行价格 {P}，票面利率 {c}%，期限 {n} 年；每张转换 {R} 股，股价 {S0}，年增长 {g}%；第 {k} 年末按 {C} 赎回；普通债券利率 {rd}%，税率 {T}%，股权成本 {ke}%。",
         "en": "Face {F}, price {P}, coupon {c}%, {n} years; converts into {R} shares at {S0}, growing {g}% a year; called at {C} at year {k}; straight-bond rate {rd}%, tax {T}%, cost of equity {ke}%."}
METHOD = {"zh": "每年利息 {Ic}，第 {k} 年末底线价值 {FVk}；投资者现金流的内含报酬率即税前筹资成本 {irr}%；税前股权成本 = {ke}% ÷（1 − {T}%）= {kp}%。",
          "en": "Coupon {Ic} a year; floor value {FVk} at year {k}; the investor's IRR, the pre-tax cost, is {irr}%; pre-tax cost of equity = {ke}% ÷ (1 − {T}%) = {kp}%."}
CONV = {
    ("zh", "convert"): "第 {k} 年末转换价值 {CVk} 高于赎回价格 {C}，投资者选择转换。",
    ("zh", "redeem"): "第 {k} 年末转换价值 {CVk} 不高于赎回价格 {C}，投资者接受赎回。",
    ("en", "convert"): "At year {k} the conversion value {CVk} is above the call price {C}, so the investor converts.",
    ("en", "redeem"): "At year {k} the conversion value {CVk} is not above the call price {C}, so the investor takes the call price.",
}
RANGE = {
    ("zh", "within"): "按本页口径，税前筹资成本 {irr}% 高于普通债券利率 {rd}%、低于税前股权成本 {kp}%，在可接受区间内。",
    ("zh", "tooLow"): "按本页口径，税前筹资成本 {irr}% 不高于普通债券利率 {rd}%，投资者不会购买；需提高票面利率或转换比率。",
    ("zh", "tooHigh"): "按本页口径，税前筹资成本 {irr}% 不低于税前股权成本 {kp}%，发行人不会发行；需降低票面利率或转换比率。",
    ("en", "within"): "On this page's basis, the pre-tax cost {irr}% is above the straight-bond rate {rd}% and below the pre-tax cost of equity {kp}%: within the acceptable range.",
    ("en", "tooLow"): "On this page's basis, the pre-tax cost {irr}% is not above the straight-bond rate {rd}%, so investors will not buy; raise the coupon or the conversion ratio.",
    ("en", "tooHigh"): "On this page's basis, the pre-tax cost {irr}% is not below the pre-tax cost of equity {kp}%, so the issuer will not issue; lower the coupon or the conversion ratio.",
}
TEACH = {
    "zh": ["底线价值是纯债券价值与转换价值中的较大者。",
           "税前筹资成本是使投资者各年现金流现值等于发行价格的折现率。",
           "它高于普通债券利率投资者才会购买，低于税前股权成本发行人才会发行。"],
    "en": ["The floor value is the larger of the straight-bond value and the conversion value.",
           "The pre-tax cost is the rate that prices the investor's cash flows at the issue price.",
           "Investors buy only above the straight-bond rate; the issuer issues only below the pre-tax cost of equity."],
}
PRIN = {"zh": "管理会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Management accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
NEVER = ["负债成分", "权益成分", "分录", "摊余成本", "稀释", "每股收益", "认股权证", "一定上涨", "保证", "应当", "建议",
         "liability component", "equity component", "journal", "amortised cost", "dilut", "earnings per share",
         "warrant", "guarantee", "should", "recommend"]
REACH = [(r, cv) for r in ("within", "tooLow", "tooHigh") for cv in ("convert", "redeem")]
def answer(lang, v, rng_, conv, teaching):
    sep = "" if lang == "zh" else " "
    body = [FACTS[lang].format(**v), METHOD[lang].format(**v), CONV[(lang, conv)].format(**v),
            RANGE[(lang, rng_)].format(**v)]
    text = OPEN[lang] + sep + sep.join(body)
    return text + ("\n\n" + PRIN[lang] if teaching else "")
AMT, PC = "999,999.99", "99.99"
widest = dict(F=AMT, P=AMT, c=PC, n="10", R="10,000", S0=AMT, g=PC, k="10", C=AMT, rd=PC, T=PC, ke=PC,
              Ic="999,899.99", PBk=CV_MAX, CVk=CV_MAX, FVk=CV_MAX, irr="1000.00", kp=KP_MAX)
print(f"  各占位最宽：输入金额 10、R 6、年 2、百分比 5、利息 10、三个价值 {len(CV_MAX)}、税前成本 7、税前股权成本 {len(KP_MAX)} 字符")
bounds = {}
for lang in ("zh", "en"):
    for te in (False, True):
        m = max((len(answer(lang, widest, r, cv, te)), r, cv) for r, cv in REACH)
        bounds[(lang, te)] = m[0]
        print(f"  {lang}{' + 原理' if te else ''}: {m[0]}（最宽格 range={m[1]}，conversion={m[2]}）")
check(bounds == {("zh", False): 428, ("zh", True): 530, ("en", False): 791, ("en", True): 1121}, "D990 四格")
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
for lang in ("zh", "en"):
    for r, cv in REACH:
        text = answer(lang, widest, r, cv, True).lower()
        hits = [w for w in NEVER if w.lower() in text]
        check(not hits, f"NEVER {lang} {r} {cv} {hits}")
print(f"  NEVER 清单在 {len(REACH)} 个组合 × 中英全文中 0 处")
def vs(o):
    F, P, c, n, R, S0, g, k, C, rd, T, ke = o["in"]
    return dict(F=grp(F, 2), P=grp(P, 2), c=plain(c, 2), n=n, R=f"{R:,}", S0=grp(S0, 2), g=plain(g, 2), k=k,
                C=grp(C, 2), rd=plain(rd, 2), T=plain(T, 2), ke=plain(ke, 2),
                **{x: o["shown"][x] for x in ("Ic", "PBk", "CVk", "FVk", "irr", "kp")})
lens = {}
for name, o in (("样例", s), ("b", b), ("c", c)):
    for lang in ("zh", "en"):
        text = answer(lang, vs(o), o["range"], o["conversion"], True)
        lens[(name, lang)] = len(text)
        print(f"== {name} 回答（{lang} + 原理，{len(text)} 字符）==")
        print(text)
check(lens == {("样例", "zh"): 466, ("样例", "en"): 1035, ("b", "zh"): 465, ("b", "en"): 1051,
               ("c", "zh"): 464, ("c", "en"): 1042}, "样例回答长度")
print("== 图标路径 ==")
ICON = "M3 6h8v12H3zM5.5 10h3M5.5 14h3M12 12h3M13.5 10.5 15 12l-1.5 1.5M16.5 18l2-5 1.5 2 1.5-6"
print(" ", ICON, len(ICON), "字符")
check(len(ICON) == 87, "图标 87 字符")
print("ALL MATCH" if ok else "SOME MISMATCH")
