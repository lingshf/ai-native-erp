# FAMA-97 (D1362) MA-45 寿命期不同的互斥项目：共同年限法与等额年金法。
# PO 独立复算。只用标准库与 Fraction；金额以分（整数）计，资本成本以 0.01% 计，寿命为整数年。
# 年金现值系数用闭式 (1 − (1 + k)^−n) / k 精确计算（D1328 先例：不引入 MA-6 的 capital-budgeting-exact.ts），
# 每个显示值只在显示时半分远离零舍入一次（金额到 0.01，系数到 0.0001；同 exact-decimal.ts:5 roundedUnits）。
# 脚本中的负数用 ASCII "-"，页面经 decimalText 显示为 "−"。英文事实句按寿命单复数写 year / years（寿命 1 年写 "1 year"）。
import math
import random
import sys
from fractions import Fraction as Fr

sys.stdout.reconfigure(encoding="utf-8", newline="\n")

MAX_MONEY = 999_999_999         # 原始投资、每年现金净流量 9,999,999.99 元，以分计
MAX_LIFE = 20
KEYS = ("investmentA", "annualCashFlowA", "lifeA", "investmentB", "annualCashFlowB", "lifeB", "discountRate")
RANGES = {"investmentA": (1, MAX_MONEY), "annualCashFlowA": (1, MAX_MONEY), "lifeA": (1, MAX_LIFE),
          "investmentB": (1, MAX_MONEY), "annualCashFlowB": (1, MAX_MONEY), "lifeB": (1, MAX_LIFE),
          "discountRate": (100, 5000)}
WHOLE = ("lifeA", "lifeB")
RULES = ("same_life",)
CHOICE = ("projectA", "projectB", "tie", "neither")
NAIVE = ("agrees", "misleads")
# 首次运行后锁定（随机段计数、显示并列计数、D990 四格上界、样例与见证回答长度）
RANDOM_COUNTS = {("neither", "agrees"): 212, ("neither", "misleads"): 29, ("projectA", "agrees"): 1560,
                 ("projectA", "misleads"): 93, ("projectB", "agrees"): 1477, ("projectB", "misleads"): 118}
RANDOM_RULES = {"same_life": 511}
RANDOM_SHOWN_TIES = 0
D990_BOUNDS = {("zh", False): 432, ("zh", True): 564, ("en", False): 751, ("en", True): 1165}
ANSWER_LENS = {("样例", "zh"): 494, ("样例", "en"): 1095, ("a", "zh"): 476, ("a", "en"): 1042,
               ("e", "zh"): 487, ("e", "en"): 1086, ("g", "zh"): 471, ("g", "en"): 1081}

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


def grp(units, places=2):
    s = "-" if units < 0 else ""
    units = abs(units)
    d = 10 ** places
    return f"{s}{units // d:,}.{units % d:0{places}d}"


def money(cents_fr):
    return grp(rnd(cents_fr))


def factor(f):
    return grp(rnd(f * 10_000), 4)


def sign(x):
    return (x > 0) - (x < 0)


# ---------- 字段规则（照 MA-44：去空白、≤ 20 字符、无符号；金额与比率至多 2 位小数，寿命为整数；范围含界） ----------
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
        v = int(head)
    else:
        if dot and not (tail.isascii() and tail.isdigit() and 1 <= len(tail) <= 2):
            return "invalid"
        v = int(head) * 100 + (int(tail.ljust(2, "0")) if dot else 0)
    lo, hi = RANGES[name]
    return "out_of_range" if not (lo <= v <= hi) else None


def parse(form):
    out = {}
    for k in KEYS:
        t = form[k].strip()
        if k in WHOLE:
            out[k] = int(t)
        else:
            head, _, tail = t.partition(".")
            out[k] = int(head) * 100 + (int(tail.ljust(2, "0")) if tail else 0)
    return out


# ---------- 计算 ----------
def pvifa(r, n):
    return (1 - (1 + r) ** -n) / r


def calc(v):
    nA, nB = v["lifeA"], v["lifeB"]
    if nA == nB:
        return {"rule": "same_life"}
    r = Fr(v["discountRate"], 10_000)
    L = nA * nB // math.gcd(nA, nB)
    ex = {}
    for p, n in (("A", nA), ("B", nB)):
        f = pvifa(r, n)
        npv = v["annualCashFlow" + p] * f - v["investment" + p]
        ea = npv / f
        reps = L // n
        chain = sum((1 + r) ** (-j * n) for j in range(reps))
        ex.update({"f" + p: f, "npv" + p: npv, "ea" + p: ea, "reps" + p: reps, "chain" + p: npv * chain})
    if ex["npvA"] < 0 and ex["npvB"] < 0:
        choice = "neither"
    else:
        choice = {1: "projectA", -1: "projectB", 0: "tie"}[sign(ex["eaA"] - ex["eaB"])]
    naive = "agrees" if sign(ex["npvA"] - ex["npvB"]) == sign(ex["eaA"] - ex["eaB"]) else "misleads"
    # 共同年限法与等额年金法的排序恒相同：共同年限净现值 = 等额年金 × L 年的年金现值系数
    check(sign(ex["chainA"] - ex["chainB"]) == sign(ex["eaA"] - ex["eaB"]), "共同年限排序 = 等额年金排序")
    check(ex["chainA"] == ex["eaA"] * pvifa(r, L) and ex["chainB"] == ex["eaB"] * pvifa(r, L), "共同年限恒等式")
    shown = {"fA": factor(ex["fA"]), "fB": factor(ex["fB"]), "L": f"{L}",
             "repsA": f"{ex['repsA']}", "repsB": f"{ex['repsB']}"}
    for k in ("npvA", "npvB", "eaA", "eaB", "chainA", "chainB"):
        shown[k] = money(ex[k])
    return {"rule": None, "exact": ex, "shown": shown, "choice": choice, "naive": naive, "L": L}


def values(v, r):
    s = dict(r["shown"])
    s.update(IA=grp(v["investmentA"]), CA=grp(v["annualCashFlowA"]), nA=f"{v['lifeA']}",
             IB=grp(v["investmentB"]), CB=grp(v["annualCashFlowB"]), nB=f"{v['lifeB']}",
             k=grp(v["discountRate"]),
             yA="year" if v["lifeA"] == 1 else "years", yB="year" if v["lifeB"] == 1 else "years")
    return s


SAMPLE = {"investmentA": "100000", "annualCashFlowA": "45000", "lifeA": "3",
          "investmentB": "160000", "annualCashFlowB": "40000", "lifeB": "6", "discountRate": "10"}
TABLE_KEYS = ("npvA", "npvB", "eaA", "eaB", "chainA", "chainB")


def run(form):
    v = parse(form)
    return v, calc(v)


def show(name, form):
    v, r = run(form)
    if r["rule"]:
        print(f"  {name}: 整组规则 {r['rule']}")
        return v, r
    s = r["shown"]
    print(f"  {name}: 系数 {s['fA']} / {s['fB']}；净现值 {s['npvA']} / {s['npvB']}；等额年金 {s['eaA']} / {s['eaB']}；"
          f"共同年限 {s['L']} 年（{s['repsA']} 次 / {s['repsB']} 次）净现值 {s['chainA']} / {s['chainB']}；"
          f"论断 {r['choice']} / {r['naive']}")
    return v, r


print("== 样例 MA-45 ==")
sv, s = show("样例", SAMPLE)
EXPECT_SAMPLE = {"fA": "2.4869", "fB": "4.3553", "L": "6", "repsA": "2", "repsB": "1",
                 "npvA": "11,908.34", "npvB": "14,210.43", "eaA": "4,788.52", "eaB": "3,262.82",
                 "chainA": "20,855.25", "chainB": "14,210.43"}
check(s["shown"] == EXPECT_SAMPLE, f"样例 11 个值 {s['shown']}")
check((s["choice"], s["naive"]) == ("projectA", "misleads"), "样例论断")

print("== 对照用例 ==")


def case(**kw):
    f = dict(SAMPLE)
    f.update({k: str(x) for k, x in kw.items()})
    return f


CASES = {
    "a": (case(investmentB="170000"), "projectA", "agrees", {"npvB": "4,210.43", "eaB": "966.75"}),
    "b": (case(investmentB="140000"), "projectB", "agrees", {"npvB": "34,210.43", "eaB": "7,854.97"}),
    "c": (dict(investmentA="160000", annualCashFlowA="40000", lifeA="6", investmentB="100000",
               annualCashFlowB="45000", lifeB="3", discountRate="10"), "projectB", "misleads",
          {"npvA": "14,210.43", "eaB": "4,788.52"}),
    "d": (dict(investmentA="100000", annualCashFlowA="110000", lifeA="1", investmentB="210000",
               annualCashFlowB="121000", lifeB="2", discountRate="10"), "tie", "agrees",
          {"npvA": "0.00", "npvB": "0.00", "eaA": "0.00", "eaB": "0.00", "chainA": "0.00", "chainB": "0.00"}),
    "e": (dict(investmentA="100000", annualCashFlowA="120000", lifeA="1", investmentB="210000",
               annualCashFlowB="131000", lifeB="2", discountRate="10"), "tie", "misleads",
          {"npvA": "9,090.91", "npvB": "17,355.37", "eaA": "10,000.00", "eaB": "10,000.00"}),
    "f": (case(investmentA="120000", investmentB="180000"), "neither", "agrees",
          {"npvA": "-8,091.66", "npvB": "-5,789.57"}),
    "g": (case(investmentA="115000", investmentB="179000"), "neither", "misleads",
          {"npvA": "-3,091.66", "npvB": "-4,789.57"}),
    "h": (case(investmentB="174210.43"), "projectA", "agrees", {"npvB": "0.00"}),
    "i": (case(investmentA="111908.35"), "projectB", "agrees",
          {"npvA": "-0.01", "eaA": "0.00", "npvB": "14,210.43"}),
    "w": (dict(investmentA="0.01", annualCashFlowA="9999999.99", lifeA="20", investmentB="9999999.99",
               annualCashFlowB="0.01", lifeB="19", discountRate="1"), "projectA", "agrees",
          {"L": "380", "npvA": "180,455,529.47", "chainA": "977,202,985.14", "chainB": "-56,728,345.90"}),
    "w″": (dict(investmentA="0.01", annualCashFlowA="9999999.99", lifeA="11", investmentB="9999999.99",
                annualCashFlowB="0.01", lifeB="1", discountRate="1"), "projectA", "agrees",
           {"L": "11", "chainB": "-104,713,045.10"}),
    "w′": (dict(investmentA="9999999.99", annualCashFlowA="0.01", lifeA="1", investmentB="0.01",
                annualCashFlowB="0.01", lifeB="2", discountRate="50"), "projectB", "agrees",
           {"npvA": "-9,999,999.98", "eaA": "-14,999,999.98", "npvB": "0.00", "chainA": "-16,666,666.64"}),
}
W_CASE = {}
for name, (form, ch, nv, expect) in CASES.items():
    v, r = show(name, form)
    W_CASE[name] = {"shown": values(v, r), "choice": r["choice"], "naive": r["naive"]}
    check((r["choice"], r["naive"]) == (ch, nv), f"{name} 论断 {r['choice']} {r['naive']}")
    for k, want in expect.items():
        check(r["shown"][k] == want, f"{name} {k} {r['shown'][k]} != {want}")
s["shown"] = values(sv, s)
combos_seen = {(W_CASE[n]["choice"], W_CASE[n]["naive"]) for n in W_CASE} | {("projectA", "misleads")}
check(combos_seen == {(a, b) for a in CHOICE for b in NAIVE}, f"8 个组合各有见证 {sorted(combos_seen)}")
print("  h：项目 B 净现值恰为 0，仍可接受（只有两者都小于 0 才是 neither）")
print("  i：项目 A 净现值 -0.01（等额年金精确 -0.004… 显示 0.00），只有 A 为负，选 B")
print("  w′：项目 B 净现值精确 0.00111… 显示 0.00，大于零，选 B")

print("== 整组规则 ==")
for name, form in (("x1", case(lifeB="3")), ("x1′", case(lifeA="20", lifeB="20"))):
    _, r = show(name, form)
    check(r["rule"] == "same_life", f"{name} 规则")

print("== 字段错误 ==")
FIELD_CASES = [
    ("n1", "investmentA", "", "required"),
    ("n2", "annualCashFlowB", "   ", "required"),
    ("n3", "lifeA", "3.5", "invalid"),
    ("n4", "investmentB", "-100", "invalid"),
    ("n5", "discountRate", "10%", "invalid"),
    ("n6", "annualCashFlowA", "1" * 21, "invalid"),
    ("n7", "investmentA", "0", "out_of_range"),
    ("n8", "lifeB", "21", "out_of_range"),
    ("n9", "discountRate", "0.99", "out_of_range"),
    ("n10", "discountRate", "50.01", "out_of_range"),
    ("n11", "annualCashFlowB", "1.234", "invalid"),
]
for n, k, t, want in FIELD_CASES:
    got = field_issue(k, t)
    print(f"  {n}: {k} = {t!r} -> {got}")
    check(got == want, f"{n}")
for k, t, want in (("investmentA", "0.01", None), ("lifeA", "1", None), ("lifeB", "20", None),
                   ("discountRate", "1", None), ("discountRate", "50", None), ("lifeA", "0", "out_of_range"),
                   ("annualCashFlowA", "10000000", "out_of_range"), ("investmentB", " 0160000.5 ", None)):
    check(field_issue(k, t) == want, f"边界 {k}={t!r}")

print("== 宽度（金额两端 × 资本成本两端 × 全部 380 对不同寿命）==")
widest_len, widest_at = 0, None
for I in (1, MAX_MONEY):
    for C in (1, MAX_MONEY):
        for bp in (100, 5000):
            for nA in range(1, MAX_LIFE + 1):
                for nB in range(1, MAX_LIFE + 1):
                    if nA == nB:
                        continue
                    v = {"investmentA": I, "annualCashFlowA": C, "lifeA": nA,
                         "investmentB": MAX_MONEY + 1 - I, "annualCashFlowB": MAX_MONEY + 1 - C, "lifeB": nB,
                         "discountRate": bp}
                    r = calc(v)
                    for k in TABLE_KEYS:
                        if len(r["shown"][k]) > widest_len:
                            widest_len, widest_at = len(r["shown"][k]), (k, r["shown"][k], I, C, bp, nA, nB)
print("  最宽显示值：", widest_len, "字符", widest_at)
check(widest_len <= 15, "最宽 ≤ 15 字符")
WIDEST = widest_len

print("== 随机段（4,000 组，种子 97）==")
rng = random.Random(97)
counts, rules = {}, {}
shown_ties = 0
for _ in range(4000):
    nA = rng.randint(1, MAX_LIFE)
    nB = nA if rng.random() < 0.08 else rng.randint(1, MAX_LIFE)
    base = 10 ** rng.randint(3, 8)
    C = rng.randint(1, base)
    v = {"investmentA": rng.randint(1, min(MAX_MONEY, C * rng.randint(1, 8))), "annualCashFlowA": C, "lifeA": nA,
         "investmentB": rng.randint(1, min(MAX_MONEY, C * rng.randint(1, 12))),
         "annualCashFlowB": rng.randint(1, min(MAX_MONEY, base)), "lifeB": nB,
         "discountRate": rng.randint(100, 5000) if rng.random() < 0.3 else rng.randint(100, 2000)}
    r = calc(v)
    if r["rule"]:
        rules[r["rule"]] = rules.get(r["rule"], 0) + 1
        continue
    key = (r["choice"], r["naive"])
    counts[key] = counts.get(key, 0) + 1
    if r["choice"] in ("projectA", "projectB") and r["shown"]["eaA"] == r["shown"]["eaB"]:
        shown_ties += 1
    check(max(len(r["shown"][k]) for k in TABLE_KEYS) <= WIDEST, "宽度越界")
for key in sorted(counts):
    print(f"  {key[0]} × {key[1]}: {counts[key]}")
print("  整组规则:", rules)
print("  等额年金显示相同但论断为 projectA / projectB:", shown_ties)
if RANDOM_COUNTS is not None:
    check(counts == RANDOM_COUNTS, "随机段计数")
    check(rules == RANDOM_RULES, "随机段规则计数")
    check(shown_ties == RANDOM_SHOWN_TIES, "随机段显示并列计数")
else:
    print("  LOCK counts", dict(sorted(counts.items())), "rules", rules, "ties", shown_ties)

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "资本成本 {k}%；项目 A 原始投资 {IA}，每年现金净流量 {CA}，寿命 {nA} 年；"
               "项目 B 原始投资 {IB}，每年现金净流量 {CB}，寿命 {nB} 年。",
         "en": "Cost of capital {k}%; project A: investment {IA}, {CA} a year for {nA} {yA}; "
               "project B: investment {IB}, {CB} a year for {nB} {yB}."}
METHOD = {"zh": "年金现值系数分别为 {fA} 与 {fB}，净现值分别为 {npvA} 与 {npvB}，等额年金分别为 {eaA} 与 {eaB}。",
          "en": "Annuity factors {fA} and {fB}; net present values {npvA} and {npvB}; "
                "equivalent annuities {eaA} and {eaB}."}
CHOICE_TEXT = {
    ("zh", "projectA"): "项目 A 的等额年金 {eaA} 高于项目 B 的 {eaB}：选择项目 A。",
    ("zh", "projectB"): "项目 B 的等额年金 {eaB} 高于项目 A 的 {eaA}：选择项目 B。",
    ("zh", "tie"): "两个项目的等额年金相等，都是 {eaA}：按等额年金无法区分。",
    ("zh", "neither"): "两个项目的净现值都小于零：两个都不可取。",
    ("en", "projectA"): "Project A's equivalent annuity {eaA} is higher than B's {eaB}: choose project A.",
    ("en", "projectB"): "Project B's equivalent annuity {eaB} is higher than A's {eaA}: choose project B.",
    ("en", "tie"): "Both equivalent annuities are {eaA}: the method cannot tell them apart.",
    ("en", "neither"): "Both net present values are below zero: neither project is acceptable.",
}
NAIVE_TEXT = {
    ("zh", "agrees"): "直接比较净现值得出的排序与等额年金相同。",
    ("zh", "misleads"): "直接比较净现值会得出不同的排序：寿命期不同，净现值不能直接比较。",
    ("en", "agrees"): "Comparing net present values directly gives the same ranking.",
    ("en", "misleads"): "Comparing net present values directly gives a different ranking: with unequal lives "
                        "they are not comparable.",
}
CLOSE = {"zh": "按共同年限 {L} 年重复投资（A {repsA} 次，B {repsB} 次），净现值分别为 {chainA} 与 {chainB}，排序与等额年金相同。",
         "en": "Repeated over a common {L} years (A × {repsA}, B × {repsB}), the net present values are "
               "{chainA} and {chainB}, ranked as the annuities are."}
TEACH = {
    "zh": ["互斥项目寿命期相同时，直接比较净现值。",
           "寿命期不同时，可以用共同年限法：把项目重复投资到相同的年限，再比较净现值；"
           "也可以用等额年金法：净现值除以年金现值系数，比较每年相当的金额。",
           "两种方法的排序相同，都假设项目可以按原样重复投资。"],
    "en": ["When mutually exclusive projects have equal lives, compare net present values directly.",
           "With unequal lives, either repeat each project over a common period and compare net present values, "
           "or divide each net present value by its annuity factor and compare the equivalent annuities.",
           "Both rank the projects the same way and assume each can be repeated unchanged."],
}
PRIN = {"zh": "管理会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Management accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
NEVER = ["分录", "一定", "保证", "应当", "建议", "内含报酬率", "敏感", "通货膨胀", "现值指数", "回收期",
         "journal", "guarantee", "should", "recommend", "internal rate", "sensitivity", "inflation",
         "profitability index", "payback"]
COMBOS = [(a, b) for a in CHOICE for b in NAIVE]


def answer(lang, v, choice, naive, teaching):
    sep = "" if lang == "zh" else " "
    body = [FACTS[lang].format(**v), METHOD[lang].format(**v), CHOICE_TEXT[(lang, choice)].format(**v),
            NAIVE_TEXT[(lang, naive)].format(**v), CLOSE[lang].format(**v)]
    text = OPEN[lang] + sep + sep.join(body)
    return text + ("\n\n" + PRIN[lang] if teaching else "")


AMT = "9" * WIDEST              # 只取长度：算得金额都按实测最宽占位
widest = {k: AMT for k in TABLE_KEYS}
widest.update(IA="9,999,999.99", CA="9,999,999.99", IB="9,999,999.99", CB="9,999,999.99", nA="20", nB="19",
              k="50.00", fA="99.9999", fB="99.9999", L="380", repsA="19", repsB="20", yA="years", yB="years")
print(f"  各占位最宽：输入金额 12、算得金额按 {WIDEST} 字符取宽、系数 7、年限 3、次数 2 字符")
bounds = {}
for lang in ("zh", "en"):
    for te in (False, True):
        mx = max((len(answer(lang, widest, a, b, te)), a, b) for a, b in COMBOS)
        bounds[(lang, te)] = mx[0]
        print(f"  {lang}{' + 原理' if te else ''}: {mx[0]}（最宽格 choice={mx[1]} naive={mx[2]}）")
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
if D990_BOUNDS is not None:
    check(bounds == D990_BOUNDS, "D990 四格上界")
else:
    print("  LOCK bounds", bounds)
hits_total = 0
for lang in ("zh", "en"):
    for a, b in COMBOS:
        for v in (widest, s["shown"]):
            text = answer(lang, v, a, b, True).lower()
            hits = [x for x in NEVER if x.lower() in text]
            hits_total += len(hits)
            check(not hits, f"NEVER {lang} {a} {b} {hits}")
print(f"  NEVER 清单（{len(NEVER)} 项）在 {len(COMBOS)} 个组合 × 中英 × 回答全文（开头句、事实句、方法句、两句论断、收尾句与原理段）中 {hits_total} 处")
lens = {}
for name, o in (("样例", {"shown": s["shown"], "choice": s["choice"], "naive": s["naive"]}),
                ("a", W_CASE["a"]), ("e", W_CASE["e"]), ("g", W_CASE["g"])):
    for lang in ("zh", "en"):
        text = answer(lang, o["shown"], o["choice"], o["naive"], True)
        lens[(name, lang)] = len(text)
        print(f"== {name} 回答（{lang} + 原理，{len(text)} 字符）==")
        print(text)
if ANSWER_LENS is not None:
    check(lens == ANSWER_LENS, "样例与见证回答长度")
else:
    print("  LOCK lens", lens)
print("ALL MATCH" if ok and None not in (RANDOM_COUNTS, RANDOM_SHOWN_TIES, D990_BOUNDS, ANSWER_LENS)
      else "SOME MISMATCH")
