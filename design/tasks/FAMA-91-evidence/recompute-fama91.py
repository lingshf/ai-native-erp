# FAMA-91 (D1341) MA-42 营运资本筹资策略：易变现率与配合型 / 保守型 / 激进型。PO 独立复算。
# 只用标准库与 Fraction；金额以分（整数）计。易变现率精确（Fraction），显示时半分远离零到 0.01（同 exact-decimal.ts:5）。
from fractions import Fraction as Fr
import random

MAX = 99_999_999_999            # 999,999,999.99 元，以分计
HUNDRED = 100                   # 易变现率上限
KEYS = ("longTermAssets", "stableCurrentAssets", "volatileCurrentAssets", "equity", "longTermDebt",
        "operatingCurrentLiabilities")
LOWER = {"stableCurrentAssets": 1}   # 其余下限 0
RULES = ("long_term_assets_not_covered", "ratio_over_hundred")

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
    s = "-" if units < 0 else ""
    units = abs(units)
    return f"{s}{units // 100:,}.{units % 100:02d}"

# ---------- 字段规则（照 MA-40） ----------
def field_issue(name, text):
    t = (text or "").strip()
    if t == "":
        return "required"
    if len(t) > 20:
        return "invalid"
    head, dot, tail = t.partition(".")
    if not (head.isascii() and head.isdigit()) or (dot and not (1 <= len(tail) <= 2 and tail.isascii() and tail.isdigit())):
        return "invalid"
    cents = int(head) * 100 + (int(tail.ljust(2, "0")) if dot else 0)
    return "out_of_range" if cents < LOWER.get(name, 0) or cents > MAX else None

# ---------- 计算 ----------
def calc(LA, SCA, VCA, EQ, LD, OCL):
    S = EQ + LD + OCL                       # 长期资金来源（含经营性流动负债）
    o = dict(inp=(LA, SCA, VCA, EQ, LD, OCL), S=S)
    if S < LA:
        o["rule"] = "long_term_assets_not_covered"
        return o
    if S - LA > HUNDRED * SCA:
        o["rule"] = "ratio_over_hundred"
        return o
    o["rule"] = None
    free = S - LA                           # 长期资金支持长期资产后的余额，可支持经营性流动资产
    seasons = {}
    for tag, ca in (("trough", SCA), ("peak", SCA + VCA)):
        total = LA + ca
        seasons[tag] = dict(ca=ca, total=total, debt=max(0, total - S), idle=max(0, S - total), ratio=Fr(free, ca))
        check(seasons[tag]["debt"] - seasons[tag]["idle"] == total - S, "临时性负债 − 闲置资金 = 资产合计 − 长期资金")
    r0 = seasons["trough"]["ratio"]
    o.update(free=free, seasons=seasons,
             strategy="matching" if r0 == 1 else "conservative" if r0 > 1 else "aggressive",
             peakBorrowing="some" if seasons["peak"]["debt"] > 0 else "none")
    check(seasons["peak"]["ratio"] <= r0, "高峰易变现率不高于低谷")
    sh = dict(LA=grp(LA), SCA=grp(SCA), VCA=grp(VCA), EQ=grp(EQ), LD=grp(LD), OCL=grp(OCL), S=grp(S))
    for tag, k in (("trough", "0"), ("peak", "1")):
        x = seasons[tag]
        sh["ca" + k], sh["tot" + k], sh["B" + k], sh["I" + k] = grp(x["ca"]), grp(x["total"]), grp(x["debt"]), grp(x["idle"])
        sh["r" + k] = grp(rnd(x["ratio"] * 100))
    o["shown"] = sh
    return o

def yuan(*vals):
    return [round(x * 100) for x in vals]

SAMPLE = dict(longTermAssets=5_000_000, stableCurrentAssets=2_000_000, volatileCurrentAssets=3_000_000,
              equity=4_000_000, longTermDebt=2_500_000, operatingCurrentLiabilities=1_000_000)

def var(**kw):
    d = dict(SAMPLE, **kw)
    return yuan(*(d[k] for k in KEYS))

def show(name, o):
    if o["rule"]:
        print(f"  {name}: 阻断 {o['rule']}")
        return
    sh = o["shown"]
    print(f"  {name}: 长期资金 {sh['S']}；低谷 资产 {sh['tot0']} 临时性负债 {sh['B0']} 闲置 {sh['I0']} 易变现率 {sh['r0']}；"
          f"高峰 资产 {sh['tot1']} 临时性负债 {sh['B1']} 闲置 {sh['I1']} 易变现率 {sh['r1']}；{o['strategy']} / {o['peakBorrowing']}")

def is_(o, strategy, peak, **shown):
    check(o["rule"] is None, f"未阻断 {o['inp']}")
    if o["rule"]:
        return
    check((o["strategy"], o["peakBorrowing"]) == (strategy, peak), f"论断 {o['inp']}: {o['strategy']}/{o['peakBorrowing']}")
    for k, want in shown.items():
        check(o["shown"][k] == want, f"{o['inp']} {k}: {o['shown'][k]} != {want}")

print("== 样例 MA-42 ==")
s = calc(*var())
show("样例", s)
is_(s, "conservative", "some", S="7,500,000.00", ca0="2,000,000.00", tot0="7,000,000.00", B0="0.00", I0="500,000.00",
    r0="1.25", ca1="5,000,000.00", tot1="10,000,000.00", B1="2,500,000.00", I1="0.00", r1="0.50")
check(s["seasons"]["trough"]["ratio"] == Fr(5, 4) and s["seasons"]["peak"]["ratio"] == Fr(1, 2), "样例精确值等于显示值")

print("== 论断见证（每个可达组合一例，只改所列字段）==")
CASES = {
    "a": (dict(equity=3_500_000), ("matching", "some"),
          dict(S="7,000,000.00", r0="1.00", r1="0.40", B0="0.00", I0="0.00", B1="3,000,000.00")),
    "b": (dict(equity=3_000_000), ("aggressive", "some"),
          dict(S="6,500,000.00", r0="0.75", r1="0.30", B0="500,000.00", I0="0.00", B1="3,500,000.00")),
    "c": (dict(volatileCurrentAssets=500_000), ("conservative", "none"),
          dict(r0="1.25", r1="1.00", B1="0.00", I1="0.00", I0="500,000.00")),
    "d": (dict(equity=3_500_000, volatileCurrentAssets=0), ("matching", "none"),
          dict(r0="1.00", r1="1.00", B0="0.00", B1="0.00", I1="0.00")),
}
W_CASE = {}
for name, (kw, (st, pk), shown) in CASES.items():
    o = calc(*var(**kw))
    show(name, o)
    is_(o, st, pk, **shown)
    W_CASE[name] = o
REACH = {(o["strategy"], o["peakBorrowing"]) for o in [s, *W_CASE.values()]}
check(len(REACH) == 5 and ("aggressive", "none") not in REACH, "5 个可达组合各有见证")
print("  aggressive × none 不可达：低谷易变现率 < 1 ⇒ 长期资金 < 长期资产 + 稳定性流动资产 ≤ 高峰资产合计，高峰临时性负债 > 0")

print("== 对照用例（边界）==")
e = calc(*var(volatileCurrentAssets=500_000.01))
show("e（高峰资产合计比长期资金多 0.01）", e)
is_(e, "conservative", "some", B1="0.01", r1="1.00")
check(e["seasons"]["peak"]["ratio"] < 1, "e 高峰易变现率显示 1.00 而精确低于 1")
z = calc(*var(equity=3_500_000.01))
show("z′（低谷易变现率显示 1.00 但精确高于 1）", z)
is_(z, "conservative", "some", r0="1.00", I0="0.01", B1="2,999,999.99")
check(z["seasons"]["trough"]["ratio"] > 1, "z′ 精确高于 1")
z2 = calc(*var(equity=3_499_999.99))
show("z″（低谷易变现率显示 1.00 但精确低于 1）", z2)
is_(z2, "aggressive", "some", r0="1.00", B0="0.01")
r = calc(*var(volatileCurrentAssets=1_500_000))
show("r（高峰易变现率 2.5 ÷ 3.5 有舍入）", r)
is_(r, "conservative", "some", r1="0.71", B1="1,000,000.00")
check(r["seasons"]["peak"]["ratio"] == Fr(5, 7), "r 精确 5/7")
g0 = calc(*var(longTermAssets=7_500_000))
show("g′（长期资金恰等于长期资产，易变现率 0）", g0)
is_(g0, "aggressive", "some", r0="0.00", r1="0.00", B0="2,000,000.00", B1="5,000,000.00")
lo = calc(*var(longTermAssets=0, equity=0, longTermDebt=0, operatingCurrentLiabilities=0))
show("o（长期资产与长期资金都为 0，下限）", lo)
is_(lo, "aggressive", "some", r0="0.00", B0="2,000,000.00", B1="5,000,000.00")

print("== 整组规则（依次判定）==")
print("  1 long_term_assets_not_covered：股东权益 + 长期债务 + 经营性流动负债 < 长期资产（易变现率为负，超出本页口径）")
print("  2 ratio_over_hundred：低谷易变现率高于 100")
x1 = calc(*var(longTermAssets=7_500_000.01))
x2 = calc(*var(stableCurrentAssets=24_999.99))
x2b = calc(*var(stableCurrentAssets=25_000))
x12 = calc(*var(longTermAssets=7_500_000.01, stableCurrentAssets=0.01))
for nm, o, want in (("x1（长期资产比长期资金多 0.01）", x1, "long_term_assets_not_covered"),
                    ("x2（稳定性流动资产 24,999.99，易变现率略高于 100）", x2, "ratio_over_hundred"),
                    ("x2′（稳定性流动资产 25,000，易变现率恰为 100）", x2b, None),
                    ("x1+x2（同时违反，只报第一条）", x12, "long_term_assets_not_covered")):
    print(f"  {nm} → {o['rule']}")
    check(o["rule"] == want, nm)
show("x2′", x2b)
is_(x2b, "conservative", "some", r0="100.00", r1="0.83", I0="2,475,000.00", B1="525,000.00")

print("== 字段错误 ==")
NCASES = [("n1", "longTermAssets", "", "required"), ("n2", "equity", "   ", "required"),
          ("n3", "longTermDebt", "-1", "invalid"), ("n4", "volatileCurrentAssets", "1.234", "invalid"),
          ("n5", "operatingCurrentLiabilities", "1e3", "invalid"), ("n6", "equity", "1" * 21, "invalid"),
          ("n7", "stableCurrentAssets", "0", "out_of_range"), ("n8", "longTermAssets", "1000000000", "out_of_range")]
for nm, f, t, want in NCASES:
    got = field_issue(f, t)
    print(f"  {nm} {f} = {t!r} → {got}")
    check(got == want, nm)
for f, t in (("longTermAssets", "0"), ("volatileCurrentAssets", "0.00"), ("stableCurrentAssets", "0.01"),
             ("equity", "999999999.99"), ("longTermDebt", " 0100.5 ")):
    check(field_issue(f, t) is None, f"有效 {f} {t!r}")

print("== 宽度 ==")
M9 = 999_999_999.99
w = calc(*yuan(0, M9, M9, M9, M9, M9))
show("w", w)
is_(w, "conservative", "none", S="2,999,999,999.97", tot1="1,999,999,999.98", I0="1,999,999,999.98", r0="3.00")
w2 = calc(*yuan(M9, M9, M9, M9, 0, 0))
show("w2", w2)
is_(w2, "aggressive", "some", B1="1,999,999,999.98", tot1="2,999,999,999.97", r0="0.00")
BOUND = {"amount": len("2,999,999,999.97"), "ratio": len("100.00")}
def widths(o):
    sh = o["shown"]
    return dict(amount=max(len(sh[k]) for k in ("LA", "SCA", "VCA", "EQ", "LD", "OCL", "S", "ca0", "ca1", "tot0", "tot1",
                                                  "B0", "B1", "I0", "I1")),
                ratio=max(len(sh[k]) for k in ("r0", "r1")))
print("  上界", BOUND, "w 实测", widths(w), "w2 实测", widths(w2), "x2′ 实测", widths(x2b))
check(widths(w)["amount"] == 16 and widths(w2)["amount"] == 16 and widths(x2b)["ratio"] == 6, "宽度上界 16 / 6 都可达")
sample_w = max(widths(o)["amount"] for o in [s, *W_CASE.values()])
print("  样例与见证金额最宽", sample_w)
check(sample_w == 13, "样例与见证最宽 13 字符")

print("== 随机段（种子 91，4,000 组）==")
rng = random.Random(91)
def amt(lo=0):
    return max(lo, min(MAX, round(10 ** rng.uniform(0, 11))))
counts, rules, bad = {}, {}, 0
for _ in range(4000):
    LA = 0 if rng.random() < 0.05 else amt()
    SCA = amt(1)
    VCA = 0 if rng.random() < 0.1 else amt()
    target = LA + SCA * rng.choice((rng.uniform(0, 2), 1, rng.uniform(0.5, 1.5)))
    if rng.random() < 0.1:
        target = LA + SCA + VCA
    if rng.random() < 0.05:
        target = LA * rng.uniform(0.5, 1)
    parts = [rng.random() for _ in range(3)]
    tot = sum(parts)
    EQ, LD, OCL = (max(0, min(MAX, round(target * x / tot))) for x in parts)
    if rng.random() < 0.15:
        EQ = max(0, min(MAX, LA + SCA - LD - OCL)) if rng.random() < 0.7 else max(0, min(MAX, LA + SCA + VCA - LD - OCL))
    o = calc(LA, SCA, VCA, EQ, LD, OCL)
    if o["rule"]:
        rules[o["rule"]] = rules.get(o["rule"], 0) + 1
        continue
    key = (o["strategy"], o["peakBorrowing"])
    counts[key] = counts.get(key, 0) + 1
    wd = widths(o)
    if any(wd[x] > BOUND[x] for x in BOUND):
        bad += 1
for key in [(st, pk) for st in ("matching", "conservative", "aggressive") for pk in ("some", "none")]:
    print(f"  strategy={key[0]} peakBorrowing={key[1]}: {counts.get(key, 0)}")
for key in RULES:
    print(f"  阻断 {key}: {rules.get(key, 0)}")
print("  超出宽度上界（应为 0）:", bad)
check(bad == 0, "随机段宽度")
check(counts.get(("aggressive", "none"), 0) == 0, "随机段 aggressive × none 为 0")
print("  RANDOM", sorted(counts.items()), sorted(rules.items()))
check(counts == {("matching", "some"): 1039, ("matching", "none"): 165, ("conservative", "some"): 608,
                 ("conservative", "none"): 759, ("aggressive", "some"): 1118}, "随机段论断计数")
check(rules == {"long_term_assets_not_covered": 147, "ratio_over_hundred": 164}, "随机段规则计数")

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "长期资产 {LA}，稳定性流动资产 {SCA}，波动性流动资产（高峰）{VCA}；股东权益 {EQ}，长期债务 {LD}，经营性流动负债 {OCL}。",
         "en": "Long-term assets {LA}, permanent current assets {SCA}, temporary current assets at the peak {VCA}; equity {EQ}, long-term debt {LD}, spontaneous current liabilities {OCL}."}
METHOD = {"zh": "长期资金来源 {S}；低谷易变现率 {r0}，高峰易变现率 {r1}。",
          "en": "Long-term sources {S}; the long-term funding ratio is {r0} at the trough and {r1} at the peak."}
STRATEGY = {
    ("zh", "matching"): "低谷易变现率等于 1：长期资金恰好支持长期资产与稳定性流动资产，属于配合型筹资策略。",
    ("zh", "conservative"): "低谷易变现率 {r0} 大于 1：长期资金还支持了部分波动性流动资产，低谷时闲置资金 {I0}，属于保守型筹资策略。",
    ("zh", "aggressive"): "低谷易变现率 {r0} 小于 1：部分稳定性流动资产靠临时性负债支持，低谷时临时性负债 {B0}，属于激进型筹资策略。",
    ("en", "matching"): "The trough ratio is 1: long-term sources exactly fund long-term assets and permanent current assets, a matching strategy.",
    ("en", "conservative"): "The trough ratio {r0} is above 1: long-term sources also fund part of the temporary current assets, leaving {I0} idle at the trough, a conservative strategy.",
    ("en", "aggressive"): "The trough ratio {r0} is below 1: temporary debt funds part of the permanent current assets, with {B0} of it at the trough, an aggressive strategy.",
}
PEAK = {
    ("zh", "some"): "高峰时经营性资产超出长期资金的 {B1} 靠临时性负债支持。",
    ("zh", "none"): "高峰时长期资金仍足以支持全部经营性资产，不需要临时性负债。",
    ("en", "some"): "At the peak, temporary debt funds the {B1} of operating assets beyond long-term sources.",
    ("en", "none"): "Even at the peak, long-term sources fund all operating assets, so no temporary debt is needed.",
}
TEACH = {
    "zh": ["流动资产按需求是否随季节变化分为稳定性流动资产与波动性流动资产，资金来源分为长期资金与临时性负债。",
           "易变现率 =（股东权益 + 长期债务 + 经营性流动负债 − 长期资产）÷ 经营性流动资产。",
           "低谷时易变现率等于 1 为配合型，大于 1 为保守型，小于 1 为激进型。"],
    "en": ["Current assets split into permanent and seasonal (temporary) parts; funding splits into long-term sources and temporary debt.",
           "Long-term funding ratio = (equity + long-term debt + spontaneous current liabilities − long-term assets) ÷ operating current assets.",
           "At the trough, a ratio of 1 means a matching strategy, above 1 conservative and below 1 aggressive."],
}
PRIN = {"zh": "管理会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Management accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
NEVER = ["分录", "一定", "保证", "应当", "建议", "最优", "最佳", "放弃现金折扣", "实际利率",
         "journal", "guarantee", "should", "recommend", "optimal", "best", "effective rate"]
COMBOS = [(st, pk) for st in ("matching", "conservative", "aggressive") for pk in ("some", "none")
          if (st, pk) != ("aggressive", "none")]
def answer(lang, v, strategy, peak, teaching):
    sep = "" if lang == "zh" else " "
    body = [FACTS[lang].format(**v), METHOD[lang].format(**v), STRATEGY[(lang, strategy)].format(**v),
            PEAK[(lang, peak)].format(**v)]
    text = OPEN[lang] + sep + sep.join(body)
    return text + ("\n\n" + PRIN[lang] if teaching else "")
AMT = "999,999,999.99"
W3 = "2,999,999,999.97"
W2 = "1,999,999,999.98"
widest = dict(LA=AMT, SCA=AMT, VCA=AMT, EQ=AMT, LD=AMT, OCL=AMT, S=W3, r0="100.00", r1="100.00", I0=W2, B0=AMT, B1=W2)
print("  各占位最宽：输入 14、长期资金 16、低谷闲置与高峰临时性负债 16、低谷临时性负债 14、易变现率 6 字符")
bounds = {}
for lang in ("zh", "en"):
    for te in (False, True):
        m = max((len(answer(lang, widest, st, pk, te)), st, pk) for st, pk in COMBOS)
        bounds[(lang, te)] = m[0]
        print(f"  {lang}{' + 原理' if te else ''}: {m[0]}（最宽格 strategy={m[1]} peakBorrowing={m[2]}）")
print("  BOUNDS", bounds)
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
check(bounds == {("zh", False): 330, ("zh", True): 481, ("en", False): 696, ("en", True): 1109}, "D990 四格上界")
for lang in ("zh", "en"):
    for st, pk in COMBOS:
        text = answer(lang, widest, st, pk, True).lower()
        hits = [x for x in NEVER if x.lower() in text]
        check(not hits, f"NEVER {lang} {st} {pk} {hits}")
print(f"  NEVER 清单在 {len(COMBOS)} 个组合 × 中英全文中 0 处")
lens = {}
for name, o in (("样例", s), ("a", W_CASE["a"]), ("b", W_CASE["b"]), ("c", W_CASE["c"])):
    for lang in ("zh", "en"):
        text = answer(lang, o["shown"], o["strategy"], o["peakBorrowing"], True)
        lens[(name, lang)] = len(text)
        print(f"== {name} 回答（{lang} + 原理，{len(text)} 字符）==")
        print(text)
print("  LENS", lens)
check(lens == {("样例", "zh"): 449, ("样例", "en"): 1077, ("a", "zh"): 427, ("a", "en"): 1035,
               ("b", "zh"): 450, ("b", "en"): 1067, ("c", "zh"): 438, ("c", "en"): 1073}, "样例与见证回答长度")
print("ALL MATCH" if ok else "SOME MISMATCH")
