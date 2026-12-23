# FAMA-90 (D1340) FA-44 可变对价：期望值法 / 最可能发生金额法与可变对价的限制。PO 独立复算。
# 只用标准库与 Fraction；金额以分（整数）计，概率以万分之一（0.01%）计。期望值精确（Fraction），
# 每个显示值只在显示时半分远离零舍入一次（同 exact-decimal.ts:5 roundedUnits）。
from fractions import Fraction as Fr
import random

MAX = 99_999_999_999            # 999,999,999.99 元，以分计
P100 = 10_000                   # 100.00%，以 0.01% 计
PROBS = ("probability1", "probability2", "probability3")
METHODS = ("expectedValue", "mostLikely")
RULES = ("probability_sum", "most_likely_tie")
KEYS = ("fixedConsideration", "amount1", "probability1", "amount2", "probability2", "amount3", "probability3",
        "method", "constraintAmount")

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

def grp(units):
    """整数个 0.01 -> 带千分位、两位小数的文本（页面经 page-text.ts decimalText 分组）。"""
    s = "-" if units < 0 else ""
    units = abs(units)
    return f"{s}{units // 100:,}.{units % 100:02d}"

def money(cents_fr):
    return grp(rnd(cents_fr))

# ---------- 字段规则（照 MA-40：去空白、≤ 20 字符、无符号、最多 2 位小数、范围；method 为枚举） ----------
def field_issue(name, text):
    t = (text or "").strip()
    if t == "":
        return "required"
    if name == "method":
        return None if t in METHODS else "invalid"
    if len(t) > 20:
        return "invalid"
    head, dot, tail = t.partition(".")
    if not (head.isascii() and head.isdigit()) or (dot and not (1 <= len(tail) <= 2 and tail.isascii() and tail.isdigit())):
        return "invalid"
    units = int(head) * 100 + (int(tail.ljust(2, "0")) if dot else 0)
    hi = P100 if name in PROBS else MAX
    return "out_of_range" if units > hi else None

def units_of(text):
    head, dot, tail = text.strip().partition(".")
    return int(head) * 100 + (int(tail.ljust(2, "0")) if dot else 0)

# ---------- 计算 ----------
def rule_of(v, p, method):
    """整组规则，依次判定；返回第一条或 None。"""
    if sum(p) != P100:
        return "probability_sum"
    top = max(p)
    if len({v[k] for k in range(3) if p[k] == top}) > 1:   # 页面总是并列显示两种估计，最可能发生金额须唯一
        return "most_likely_tie"
    return None

def calc(F, v1, p1, v2, p2, v3, p3, method, C):
    """金额（分）、概率（0.01%）。"""
    v, p = (v1, v2, v3), (p1, p2, p3)
    o = dict(inp=(F, v1, p1, v2, p2, v3, p3, method, C), rule=rule_of(v, p, method))
    if o["rule"]:
        return o
    terms = [Fr(v[k] * p[k], P100) for k in range(3)]
    E = sum(terms)
    top = max(p)
    M = Fr(next(v[k] for k in range(3) if p[k] == top))   # 概率最大者的金额（并列时金额相同，否则已阻断）
    X = E if method == "expectedValue" else M
    inc = min(X, Fr(C))
    exc = X - inc
    T = F + inc
    check(exc >= 0 and inc <= X and T == F + min(X, C), "限制口径")
    o.update(terms=terms, E=E, M=M, X=X, inc=inc, exc=exc, T=T,
             constraint="binding" if C < X else "notBinding",
             gap="expectedHigher" if E > M else "mostLikelyHigher" if M > E else "equal")
    sh = dict(F=grp(F), C=grp(C), E=money(E), M=money(M), X=money(X), inc=money(inc), exc=money(exc), T=money(T),
              G=money(abs(E - M)))
    for k in range(3):
        sh[f"v{k + 1}"] = grp(v[k])
        sh[f"p{k + 1}"] = grp(p[k])
        sh[f"t{k + 1}"] = money(terms[k])
    sh["tsum"] = grp(sum(rnd(t) for t in terms))
    o["gapE"] = sum(rnd(t) for t in terms) - rnd(E)   # 结果表三行相加 − 显示的期望值（分）
    o["shown"] = sh
    return o

def yuan(*vals):
    return [round(x * 100) if not isinstance(x, str) else x for x in vals]

SAMPLE = dict(fixedConsideration=1_000_000, amount1=0, probability1=20, amount2=100_000, probability2=30,
              amount3=200_000, probability3=50, method="expectedValue", constraintAmount=100_000)

def var(base=SAMPLE, **kw):
    d = dict(base, **kw)
    return yuan(*(d[k] for k in KEYS))

def show(name, o):
    if o["rule"]:
        print(f"  {name}: 阻断 {o['rule']}")
        return
    sh = o["shown"]
    print(f"  {name}: E {sh['E']}（三行 {sh['t1']} + {sh['t2']} + {sh['t3']} = {sh['tsum']}），M {sh['M']}，"
          f"估计 {sh['X']}，计入 {sh['inc']}，未计入 {sh['exc']}，交易价格 {sh['T']}，差 {sh['G']}；"
          f"{o['constraint']} / {o['gap']}")

def is_(o, constraint, gap, **shown):
    check(o["rule"] is None, f"未阻断 {o['inp']}")
    if o["rule"]:
        return
    check((o["constraint"], o["gap"]) == (constraint, gap), f"论断 {o['inp']}: {o['constraint']}/{o['gap']}")
    for k, want in shown.items():
        check(o["shown"][k] == want, f"{o['inp']} {k}: {o['shown'][k]} != {want}")

print("== 样例 FA-44 ==")
s = calc(*var())
show("样例", s)
is_(s, "binding", "mostLikelyHigher", t1="0.00", t2="30,000.00", t3="100,000.00", E="130,000.00", M="200,000.00",
    X="130,000.00", inc="100,000.00", exc="30,000.00", T="1,100,000.00", G="70,000.00")
check(s["gapE"] == 0 and s["E"] == 130_000_00, "样例精确值等于显示值")

print("== 论断见证（每个组合一例，只改所列字段）==")
CASES = {
    "a": (dict(constraintAmount=150_000), ("notBinding", "mostLikelyHigher"),
          dict(inc="130,000.00", exc="0.00", T="1,130,000.00")),
    "b": (dict(method="mostLikely", constraintAmount=300_000), ("notBinding", "mostLikelyHigher"),
          dict(X="200,000.00", inc="200,000.00", exc="0.00", T="1,200,000.00")),
    "c": (dict(method="mostLikely"), ("binding", "mostLikelyHigher"),
          dict(X="200,000.00", inc="100,000.00", exc="100,000.00", T="1,100,000.00")),
    "d": (dict(probability1=50, probability2=30, probability3=20), ("notBinding", "expectedHigher"),
          dict(E="70,000.00", M="0.00", X="70,000.00", inc="70,000.00", exc="0.00", T="1,070,000.00", G="70,000.00")),
    "e": (dict(probability1=50, probability2=30, probability3=20, constraintAmount=50_000), ("binding", "expectedHigher"),
          dict(E="70,000.00", inc="50,000.00", exc="20,000.00", T="1,050,000.00")),
    "f": (dict(probability1=0, probability2=0, probability3=100), ("binding", "equal"),
          dict(E="200,000.00", M="200,000.00", inc="100,000.00", exc="100,000.00", T="1,100,000.00", G="0.00")),
    "g": (dict(probability1=0, probability2=0, probability3=100, constraintAmount=200_000), ("notBinding", "equal"),
          dict(inc="200,000.00", exc="0.00", T="1,200,000.00")),
}
W_CASE = {}
for name, (kw, (cn, gp), shown) in CASES.items():
    o = calc(*var(**kw))
    show(name, o)
    is_(o, cn, gp, **shown)
    W_CASE[name] = o
REACH = {(o["constraint"], o["gap"]) for o in [s, *W_CASE.values()]}
check(len(REACH) == 6, "6 个组合各有见证")

print("== 对照用例（边界）==")
h = calc(*var(constraintAmount=130_000))
show("h（限制上限恰等于估计额）", h)
is_(h, "notBinding", "mostLikelyHigher", inc="130,000.00", exc="0.00", T="1,130,000.00")
k = calc(*var(constraintAmount=0))
show("k（限制上限 0）", k)
is_(k, "binding", "mostLikelyHigher", inc="0.00", exc="130,000.00", T="1,000,000.00")
z = calc(*var(amount2=100_000.01, constraintAmount=130_000))
show("z′（估计额精确 130,000.003，显示 130,000.00）", z)
is_(z, "binding", "mostLikelyHigher", t2="30,000.00", E="130,000.00", inc="130,000.00", exc="0.00", T="1,130,000.00")
check(z["exc"] == Fr(3, 10) and z["X"] > 130_000_00, "z′ 未计入精确 0.003 元、显示 0.00 但判 binding")
r = calc(*var(amount1=0.01, probability1=50, amount2=0.01, probability2=50, amount3=0, probability3=0,
              constraintAmount=1_000))
show("r（两行各 0.005 → 0.01，期望值 0.01）", r)
is_(r, "notBinding", "equal", t1="0.01", t2="0.01", t3="0.00", tsum="0.02", E="0.01", M="0.01")
check(r["gapE"] == 1, "r：结果表三行之和 0.02 比期望值 0.01 多 0.01")
dup = calc(*var(amount2=200_000, probability1=20, probability2=40, probability3=40, method="mostLikely",
                constraintAmount=300_000))
show("l（概率并列最大但金额相同，不阻断）", dup)
is_(dup, "notBinding", "mostLikelyHigher", E="160,000.00", M="200,000.00", T="1,200,000.00")
zero_all = calc(*var(fixedConsideration=0, amount1=0, amount2=0, amount3=0, constraintAmount=0))
show("o（全部金额为 0，下限）", zero_all)
is_(zero_all, "notBinding", "equal", E="0.00", M="0.00", T="0.00")

print("== 整组规则（依次判定）==")
print("  1 probability_sum：三个概率之和 ≠ 100.00%")
print("  2 most_likely_tie：概率最大的结果不止一个且金额不同（不论所选方法：页面总要显示唯一的最可能发生金额）")
x1 = calc(*var(probability3=49.99))
x1b = calc(*var(probability1=19.99, probability3=50.01))
x2 = calc(*var(probability1=20, probability2=40, probability3=40, method="mostLikely"))
x2b = calc(*var(probability1=20, probability2=40, probability3=40))
x12 = calc(*var(probability1=30, probability2=40, probability3=40, method="mostLikely"))
x2c = calc(*var(probability1=100, probability2=0, probability3=0, method="mostLikely"))
for nm, o, want in (("x1（概率合计 99.99%）", x1, "probability_sum"),
                    ("x1′（19.99 + 30 + 50.01 = 100）", x1b, None),
                    ("x2（最可能法，40% 并列，金额 100,000 与 200,000）", x2, "most_likely_tie"),
                    ("x2′（同 x2 但期望值法，同样阻断）", x2b, "most_likely_tie"),
                    ("x2″（最可能法，概率 100 / 0 / 0）", x2c, None),
                    ("x1+x2（合计 110% 且并列，只报第一条）", x12, "probability_sum")):
    print(f"  {nm} → {o['rule']}")
    check(o["rule"] == want, nm)
show("x1′", x1b)
is_(x1b, "binding", "mostLikelyHigher", t3="100,020.00", E="130,020.00", exc="30,020.00", T="1,100,000.00", G="69,980.00")
show("x2″", x2c)
is_(x2c, "notBinding", "equal", X="0.00", T="1,000,000.00")

print("== 字段错误 ==")
NCASES = [("n1", "fixedConsideration", "", "required"), ("n2", "amount1", "   ", "required"),
          ("n3", "amount2", "-1", "invalid"), ("n4", "probability1", "12.345", "invalid"),
          ("n5", "constraintAmount", "1e3", "invalid"), ("n6", "amount3", "1" * 21, "invalid"),
          ("n7", "probability2", "100.01", "out_of_range"), ("n8", "fixedConsideration", "1000000000", "out_of_range"),
          ("n9", "method", "median", "invalid"), ("n10", "method", "", "required")]
for nm, f, t, want in NCASES:
    got = field_issue(f, t)
    print(f"  {nm} {f} = {t!r} → {got}")
    check(got == want, nm)
for f, t in (("amount1", "0"), ("probability3", "100"), ("probability1", "0.00"), ("constraintAmount", "999999999.99"),
             ("fixedConsideration", " 0100.5 "), ("method", " mostLikely ")):
    check(field_issue(f, t) is None, f"有效 {f} {t!r}")
check(units_of(" 0100.5 ") == 10050, "0100.5 = 100.50")

print("== 宽度 ==")
w = calc(*yuan(999_999_999.99, 999_999_999.99, 100, 0, 0, 0, 0, "expectedValue", 999_999_999.99))
show("w", w)
is_(w, "notBinding", "equal", T="1,999,999,999.98", E="999,999,999.99", inc="999,999,999.99")
BOUND = {"amount": len("1,999,999,999.98"), "prob": len("100.00")}
def widths(o):
    sh = o["shown"]
    return dict(amount=max(len(sh[k]) for k in ("F", "C", "E", "M", "X", "inc", "exc", "T", "G", "v1", "v2", "v3",
                                                  "t1", "t2", "t3", "tsum")),
                prob=max(len(sh[k]) for k in ("p1", "p2", "p3")))
print("  上界", BOUND, "w 实测", widths(w))
check(widths(w) == BOUND, "w 达到宽度上界 16 / 6")
sample_w = max(widths(o)["amount"] for o in [s, *W_CASE.values()])
print("  样例与见证金额最宽", sample_w)
check(sample_w == 12, "样例与见证最宽 12 字符")

print("== 舍入差上界 ==")
print("  结果表三行各舍入一次，误差各 ≤ 0.005 元，与显示的期望值最多差 0.01（r 为见证）；摘要表其余各值精确相减，无差")

print("== 随机段（种子 90，4,000 组）==")
rng = random.Random(90)
def amt():
    return 0 if rng.random() < 0.08 else max(0, min(MAX, round(10 ** rng.uniform(0, 11))))
def probs():
    kind = rng.random()
    if kind < 0.1:
        return [rng.randint(0, P100) for _ in range(3)]
    if kind < 0.3:
        a = rng.choice((2_000, 2_500, 5_000, 3_000, 4_000))
        b = rng.choice((2_000, 2_500, 5_000, 3_000, 4_000))
        return [a, b, P100 - a - b] if a + b <= P100 else [a, P100 - a, 0]
    a = rng.randint(0, P100)
    b = rng.randint(0, P100 - a)
    return [a, b, P100 - a - b]
counts, rules, bad, gaps = {}, {}, 0, {}
for _ in range(4000):
    v = [amt() for _ in range(3)]
    if rng.random() < 0.1:
        v[1] = v[0]
    p = probs()
    method = rng.choice(METHODS)
    F = amt()
    o0 = calc(F, v[0], p[0], v[1], p[1], v[2], p[2], method, 0)
    C = amt() if o0["rule"] else rng.choice((amt(), rnd(o0["X"]), int(o0["X"]), int(o0["X"]) + 1, 0))
    C = max(0, min(MAX, C))
    o = calc(F, v[0], p[0], v[1], p[1], v[2], p[2], method, C)
    if o["rule"]:
        rules[o["rule"]] = rules.get(o["rule"], 0) + 1
        continue
    key = (o["constraint"], o["gap"])
    counts[key] = counts.get(key, 0) + 1
    gaps[o["gapE"]] = gaps.get(o["gapE"], 0) + 1
    wd = widths(o)
    if any(wd[x] > BOUND[x] for x in BOUND):
        bad += 1
for key in [(c, g) for c in ("binding", "notBinding") for g in ("expectedHigher", "mostLikelyHigher", "equal")]:
    print(f"  constraint={key[0]} methodGap={key[1]}: {counts.get(key, 0)}")
for key in RULES:
    print(f"  阻断 {key}: {rules.get(key, 0)}")
print("  结果表显示差分布:", dict(sorted(gaps.items())))
print("  超出宽度上界（应为 0）:", bad)
check(bad == 0, "随机段宽度")
check(set(gaps) <= {-1, 0, 1}, "随机段显示差 ≤ 0.01")
print("  RANDOM", sorted(counts.items()), sorted(rules.items()), sorted(gaps.items()))
check(counts == {("binding", "expectedHigher"): 893, ("binding", "mostLikelyHigher"): 649, ("binding", "equal"): 1,
                 ("notBinding", "expectedHigher"): 1201, ("notBinding", "mostLikelyHigher"): 713,
                 ("notBinding", "equal"): 7}, "随机段论断计数")
check(rules == {"probability_sum": 410, "most_likely_tie": 126}, "随机段规则计数")
check(gaps == {-1: 500, 0: 2369, 1: 595}, "随机段显示差分布")

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
METHOD_NAME = {("zh", "expectedValue"): "期望值法", ("zh", "mostLikely"): "最可能发生金额法",
               ("en", "expectedValue"): "expected value", ("en", "mostLikely"): "most likely amount"}
FACTS = {"zh": "固定对价 {F}；可能结果 {v1}（{p1}%）、{v2}（{p2}%）、{v3}（{p3}%）；方法：{m}；限制上限 {C}。",
         "en": "Fixed consideration {F}; outcomes {v1} ({p1}%), {v2} ({p2}%), {v3} ({p3}%); method: {m}; constraint limit {C}."}
METHOD = {"zh": "期望值 {E}，最可能发生金额 {M}，按所选方法估计的可变对价为 {X}。",
          "en": "Expected value {E}; most likely amount {M}; the chosen method estimates {X}."}
CONSTRAINT = {
    ("zh", "binding"): "估计额 {X} 高于限制上限 {C}：只把 {inc} 计入交易价格，{exc} 暂不计入，交易价格为 {T}。",
    ("zh", "notBinding"): "估计额 {X} 不高于限制上限 {C}：全部计入交易价格，交易价格为 {T}。",
    ("en", "binding"): "The estimate {X} exceeds the constraint limit {C}: only {inc} enters the transaction price, {exc} stays out, and the price is {T}.",
    ("en", "notBinding"): "The estimate {X} is within the constraint limit {C}: all of it enters the transaction price, which is {T}.",
}
GAP = {
    ("zh", "expectedHigher"): "期望值高于最可能发生金额，两种方法的估计相差 {G}。",
    ("zh", "mostLikelyHigher"): "最可能发生金额高于期望值，两种方法的估计相差 {G}。",
    ("zh", "equal"): "期望值与最可能发生金额相等，两种方法的估计相同。",
    ("en", "expectedHigher"): "The expected value exceeds the most likely amount by {G}.",
    ("en", "mostLikelyHigher"): "The most likely amount exceeds the expected value by {G}.",
    ("en", "equal"): "The expected value equals the most likely amount, so both methods give the same estimate.",
}
TEACH = {
    "zh": ["合同中的奖励、折扣、罚款等使对价金额不确定时，企业按期望值或最可能发生金额估计可变对价。",
           "期望值是各可能结果按概率加权的合计，适用于类似合同较多的情形；最可能发生金额适用于可能结果只有两种的情形。",
           "计入交易价格的可变对价，以极可能不会发生重大转回的金额为限，这一判断由企业作出。"],
    "en": ["When bonuses, discounts or penalties make the amount uncertain, variable consideration is estimated by the expected value or the most likely amount.",
           "The expected value weights each outcome by its probability and suits many similar contracts; the most likely amount suits a contract with only two possible outcomes.",
           "Variable consideration enters the transaction price only up to the amount that is highly probable not to reverse significantly; the entity makes that judgement."],
}
PRIN = {"zh": "会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
NEVER = ["分录", "一定", "保证", "应当", "建议", "单独售价", "履约进度", "收入确认时点",
         "journal", "guarantee", "should", "recommend", "stand-alone selling price", "progress"]
COMBOS = [(c, g) for c in ("binding", "notBinding") for g in ("expectedHigher", "mostLikelyHigher", "equal")]
def answer(lang, v, method, constraint, gap, teaching):
    sep = "" if lang == "zh" else " "
    vv = dict(v, m=METHOD_NAME[(lang, method)])
    body = [FACTS[lang].format(**vv), METHOD[lang].format(**vv), CONSTRAINT[(lang, constraint)].format(**vv),
            GAP[(lang, gap)].format(**vv)]
    text = OPEN[lang] + sep + sep.join(body)
    return text + ("\n\n" + PRIN[lang] if teaching else "")
AMT = "999,999,999.99"
widest = dict(F=AMT, v1=AMT, v2=AMT, v3=AMT, p1="100.00", p2="100.00", p3="100.00", C=AMT, E=AMT, M=AMT, X=AMT,
              inc=AMT, exc=AMT, G=AMT, T="1,999,999,999.98")
print("  各占位最宽：金额 14、交易价格 16、概率 6 字符；方法名取较长者")
bounds = {}
for lang in ("zh", "en"):
    for te in (False, True):
        m = max((len(answer(lang, widest, me, c, g, te)), me, c, g) for me in METHODS for c, g in COMBOS)
        bounds[(lang, te)] = m[0]
        print(f"  {lang}{' + 原理' if te else ''}: {m[0]}（最宽格 method={m[1]} constraint={m[2]} methodGap={m[3]}）")
print("  BOUNDS", bounds)
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
check(bounds == {("zh", False): 379, ("zh", True): 533, ("en", False): 650, ("en", True): 1169}, "D990 四格上界")
for lang in ("zh", "en"):
    for me in METHODS:
        for c, g in COMBOS:
            text = answer(lang, widest, me, c, g, True).lower()
            hits = [x for x in NEVER if x.lower() in text]
            check(not hits, f"NEVER {lang} {me} {c} {g} {hits}")
print(f"  NEVER 清单在 2 种方法 × {len(COMBOS)} 个组合 × 中英全文中 0 处")
lens = {}
for name, o in (("样例", s), ("c", W_CASE["c"]), ("d", W_CASE["d"]), ("g", W_CASE["g"])):
    for lang in ("zh", "en"):
        text = answer(lang, o["shown"], o["inp"][7], o["constraint"], o["gap"], True)
        lens[(name, lang)] = len(text)
        print(f"== {name} 回答（{lang} + 原理，{len(text)} 字符）==")
        print(text)
print("  LENS", lens)
check(lens == {("样例", "zh"): 464, ("样例", "en"): 1079, ("c", "zh"): 469, ("c", "en"): 1084,
               ("d", "zh"): 429, ("d", "en"): 1037, ("g", "zh"): 428, ("g", "en"): 1071}, "样例与见证回答长度")
print("ALL MATCH" if ok else "SOME MISMATCH")
