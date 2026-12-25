# FAMA-98 (D1364) FA-48 合同中存在的重大融资成分。
# PO 独立复算。只用标准库与 Fraction；金额以分（整数）计，折现率以万分之一（0.01%）计，年数为整数。
# 交易价格、融资成分与逐年期初、期末余额保持精确（Fraction），每个显示值只在显示时半分远离零舍入一次
# （同 exact-decimal.ts:5 roundedUnits）；表 2 显示的利息 = 显示的期末 − 显示的期初（照 FA-14
# lease-liability-calc.ts:76、FA-15 debt-investment-calc.ts:62：余额锚定精确值，误差不逐年累积）。本页没有负数。
import random
import sys
from fractions import Fraction as Fr

sys.stdout.reconfigure(encoding="utf-8", newline="\n")

MAX_MONEY = 999_999_999         # 合同对价 9,999,999.99 元，以分计
MAX_YEARS = 10
MAX_RATE = 3_000                # 30.00 %，以万分之一计
EXPEDIENT_YEARS = 1             # 间隔不超过一年即采用简化处理（PO 已定 3）
KEYS = ("timing", "consideration", "years", "discountRate")
TIMINGS = ("deferred", "advance")
RANGES = {"consideration": (1, MAX_MONEY), "years": (1, MAX_YEARS), "discountRate": (0, MAX_RATE)}
EXPEDIENT = ("applied", "notApplied")
PRICE = ("below", "equal", "above")
# 首次运行后锁定（随机段计数、显示差分布、最宽值、D990 四格上界、样例与见证回答长度）
RANDOM_COUNTS = {("advance", "applied", "equal"): 361, ("advance", "notApplied", "above"): 1505,
                 ("advance", "notApplied", "equal"): 149, ("deferred", "applied", "equal"): 394,
                 ("deferred", "notApplied", "below"): 1442, ("deferred", "notApplied", "equal"): 149}
RANDOM_GAPS = {"gapPrice": {0: 4000}, "gapColumn": {0: 3245}, "gapInterest": {-1: 1858, 0: 15855, 1: 1828}}
RANDOM_WIDEST = 13
D990_BOUNDS = {("zh", False): 391, ("zh", True): 547, ("en", False): 759, ("en", True): 1164}
ANSWER_LENS = {("样例", "zh"): 518, ("样例", "en"): 1097, ("a", "zh"): 516, ("a", "en"): 1135,
               ("b", "zh"): 370, ("b", "en"): 893, ("c", "zh"): 438, ("c", "en"): 1016}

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
    """整数个 0.01 -> 带千分位、两位小数的文本。"""
    return f"{units // 100:,}.{units % 100:02d}"


def money(cents_fr):
    return grp(rnd(cents_fr))


def rate_text(r):
    """万分之一 -> 两位小数的百分数文本（10.00）。"""
    return f"{r // 100}.{r % 100:02d}"


# ---------- 字段规则（照 FA-43：付款方式为两值之一，逐字匹配；数字去空白、≤ 20 字符、无符号；
# 合同对价与折现率至多 2 位小数，年数为整数；范围含界） ----------
def field_issue(name, text):
    t = (text or "").strip()
    if t == "":
        return "required"
    if name == "timing":
        return None if text in TIMINGS else "invalid"
    if len(t) > 20:
        return "invalid"
    head, dot, tail = t.partition(".")
    if not (head.isascii() and head.isdigit()):
        return "invalid"
    if name == "years":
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
    out = {"timing": form["timing"]}
    for k in KEYS[1:]:
        t = form[k].strip()
        if k == "years":
            out[k] = int(t)
        else:
            head, _, tail = t.partition(".")
            out[k] = int(head) * 100 + (int(tail.ljust(2, "0")) if tail else 0)
    return out


# ---------- 计算 ----------
def calc(v):
    tm, K, n, R = v["timing"], v["consideration"], v["years"], v["discountRate"]
    rate = Fr(R, 10_000)
    applied = n <= EXPEDIENT_YEARS
    rows = []
    if applied:
        P = Fr(K)
    else:
        growth = (1 + rate) ** n
        P = Fr(K) / growth if tm == "deferred" else Fr(K) * growth
        opening = P if tm == "deferred" else Fr(K)
        for _ in range(n):
            interest = opening * rate
            rows.append((opening, interest, opening + interest))
            opening = opening + interest
    F = abs(Fr(K) - P)
    price = "below" if P < K else ("above" if P > K else "equal")
    ex = {"K": Fr(K), "P": P, "F": F, "rows": rows, "total": sum((i for _, i, _ in rows), Fr(0))}
    # 照 FA-14 lease-liability-calc.ts:76 与 FA-15 debt-investment-calc.ts:62：每个期初、期末余额由精确值只舍入一次，
    # 显示的利息 = 显示的期末 − 显示的期初，于是每行自洽、利息列相加 = 末年期末 − 首年期初，误差不逐年累积。
    bal = [rnd(o) for o, _, _ in rows] + ([rnd(rows[-1][2])] if rows else [])
    ex["shownInterest"] = [bal[t + 1] - bal[t] for t in range(len(rows))]
    shown = {"K": grp(K), "P": money(P), "F": money(F), "total": money(ex["total"]),
             "rows": [(grp(bal[t]), grp(ex["shownInterest"][t]), grp(bal[t + 1])) for t in range(len(rows))]}
    return {"exact": ex, "shown": shown, "expedient": "applied" if applied else "notApplied", "price": price}


def values(v, r):
    """回答与论断句的占位（都取显示值；年数为整数，折现率两位小数）。"""
    s = r["shown"]
    rows = s["rows"]
    return {"K": s["K"], "P": s["P"], "F": s["F"], "n": f"{v['years']}", "r": rate_text(v["discountRate"]),
            "I1": rows[0][1] if rows else "", "C1": rows[0][2] if rows else "",
            "In": rows[-1][1] if rows else "", "Cn": rows[-1][2] if rows else ""}


SAMPLE = {"timing": "deferred", "consideration": "1210000", "years": "2", "discountRate": "10"}


def run(form):
    v = parse(form)
    return v, calc(v)


def show(name, form):
    v, r = run(form)
    s = r["shown"]
    print(f"  {name}: {v['timing']} K {s['K']} n {v['years']} r {rate_text(v['discountRate'])}% -> "
          f"交易价格 {s['P']}；融资成分 {s['F']}；论断 {r['expedient']} / {r['price']}")
    for t, (o, i, c) in enumerate(s["rows"], 1):
        print(f"      第 {t} 年  期初 {o}  利息 {i}  期末 {c}")
    if s["rows"]:
        col = sum(r["exact"]["shownInterest"])
        print(f"      合计利息 {s['total']}（逐行显示值相加 {grp(col)}）")
    return v, r


def identities(name, v, r):
    """精确恒等式：融资成分 = |合同对价 − 交易价格|；逐年利息合计 = 融资成分；末年期末 = 合同对价（延期）
    或交易价格（预收）；期末 = 期初 + 利息；下年期初 = 上年期末。"""
    e = r["exact"]
    check(e["F"] == abs(e["K"] - e["P"]), f"{name} 融资成分")
    if r["expedient"] == "applied":
        check(e["P"] == e["K"] and e["F"] == 0 and not e["rows"], f"{name} 简化处理")
        return
    rows = e["rows"]
    check(len(rows) == v["years"], f"{name} 行数")
    check(e["total"] == e["F"], f"{name} 利息合计 = 融资成分")
    check(rows[-1][2] == (e["K"] if v["timing"] == "deferred" else e["P"]), f"{name} 末年期末")
    check(rows[0][0] == (e["P"] if v["timing"] == "deferred" else e["K"]), f"{name} 首年期初")
    for t, (o, i, c) in enumerate(rows):
        check(c == o + i, f"{name} 第 {t + 1} 年期末")
        check(i == o * Fr(v["discountRate"], 10_000), f"{name} 第 {t + 1} 年利息 = 期初 × 折现率")
        if t:
            check(o == rows[t - 1][2], f"{name} 第 {t + 1} 年期初")
    for t, si in enumerate(e["shownInterest"]):
        check(si >= 0, f"{name} 第 {t + 1} 年显示利息非负")


print("== 样例 FA-48 ==")
sv, s = show("样例", SAMPLE)
identities("样例", sv, s)
check((s["shown"]["K"], s["shown"]["P"], s["shown"]["F"], s["shown"]["total"])
      == ("1,210,000.00", "1,000,000.00", "210,000.00", "210,000.00"), "样例表 1 与合计")
check(s["shown"]["rows"] == [("1,000,000.00", "100,000.00", "1,100,000.00"),
                             ("1,100,000.00", "110,000.00", "1,210,000.00")], "样例表 2")
check((s["expedient"], s["price"]) == ("notApplied", "below"), "样例论断")

# ---------- 对照用例：逐值断言列出的显示值与两个论断 ----------
print("== 对照用例 ==")


def case(**kw):
    f = dict(SAMPLE)
    f.update({k: str(x) for k, x in kw.items()})
    return f


CASES = {
    "a": (case(timing="advance", consideration="1000000"), "notApplied", "above",
          {"P": "1,210,000.00", "F": "210,000.00", "total": "210,000.00",
           "rows": [("1,000,000.00", "100,000.00", "1,100,000.00"), ("1,100,000.00", "110,000.00", "1,210,000.00")]}),
    "b": (case(years="1"), "applied", "equal", {"P": "1,210,000.00", "F": "0.00", "rows": []}),
    "b′": (case(timing="advance", consideration="1000000", years="1"), "applied", "equal",
           {"P": "1,000,000.00", "F": "0.00", "rows": []}),
    "c": (case(discountRate="0"), "notApplied", "equal",
          {"P": "1,210,000.00", "F": "0.00", "total": "0.00",
           "rows": [("1,210,000.00", "0.00", "1,210,000.00")] * 2}),
    "c′": (case(timing="advance", consideration="1000000", discountRate="0"), "notApplied", "equal",
           {"P": "1,000,000.00", "F": "0.00", "total": "0.00"}),
    "d": (case(consideration="1000000", years="3", discountRate="6"), "notApplied", "below",
          {"P": "839,619.28", "F": "160,380.72", "total": "160,380.72",
           "rows": [("839,619.28", "50,377.16", "889,996.44"), ("889,996.44", "53,399.79", "943,396.23"),
                    ("943,396.23", "56,603.77", "1,000,000.00")]}),
    "d′": (case(timing="advance", consideration="1000000", years="3", discountRate="6"), "notApplied", "above",
           {"P": "1,191,016.00", "F": "191,016.00", "total": "191,016.00",
            "rows": [("1,000,000.00", "60,000.00", "1,060,000.00"), ("1,060,000.00", "63,600.00", "1,123,600.00"),
                     ("1,123,600.00", "67,416.00", "1,191,016.00")]}),
    "e": (case(consideration="1000000", years="10"), "notApplied", "below",
          {"P": "385,543.29", "F": "614,456.71", "total": "614,456.71"}),
    "r1": (case(consideration="1000000", discountRate="12"), "notApplied", "below",
           {"P": "797,193.88", "F": "202,806.12", "total": "202,806.12",
            "rows": [("797,193.88", "95,663.26", "892,857.14"), ("892,857.14", "107,142.86", "1,000,000.00")]}),
    "r2": (case(consideration="81.92", discountRate="2.4"), "notApplied", "below",
           {"P": "78.13", "F": "3.80", "total": "3.80", "rows": [("78.13", "1.87", "80.00"), ("80.00", "1.92", "81.92")]}),
    "r3": (case(consideration="0.01", years="10", discountRate="30"), "notApplied", "below",
           {"P": "0.00", "F": "0.01", "total": "0.01"}),
    "w": (case(timing="advance", consideration="9999999.99", years="10", discountRate="30"), "notApplied", "above",
          {"P": "137,858,491.71", "F": "127,858,491.72", "total": "127,858,491.72"}),
    "w′": (case(consideration="9999999.99", years="10", discountRate="30"), "notApplied", "below",
           {"P": "725,381.50", "F": "9,274,618.49", "total": "9,274,618.49"}),
}
W_CASE = {}
for name, (form, ex, pr, expect) in CASES.items():
    v, r = show(name, form)
    identities(name, v, r)
    W_CASE[name] = {"v": v, "r": r}
    check((r["expedient"], r["price"]) == (ex, pr), f"{name} 论断 {r['expedient']} {r['price']}")
    for k, want in expect.items():
        check(r["shown"][k] == want, f"{name} {k} {r['shown'][k]} != {want}")


def col_gap(r):
    return sum(r["exact"]["shownInterest"]) - rnd(r["exact"]["total"])


def price_gap(v, r):
    e = r["exact"]
    if v["timing"] == "deferred":
        return rnd(e["P"]) + rnd(e["F"]) - v["consideration"]
    return v["consideration"] + rnd(e["F"]) - rnd(e["P"])


def row_gaps(r):
    """显示利息 − 精确利息单独舍入（逐行恒等式 期初 + 利息 = 期末 对显示值恒成立，另行断言）。"""
    e = r["exact"]
    rows = e["rows"]
    for t, (o, i, c) in enumerate(rows):
        check(rnd(o) + e["shownInterest"][t] == rnd(c), "显示行 期初 + 利息 = 期末")
    return [e["shownInterest"][t] - rnd(i) for t, (_, i, _) in enumerate(rows)]


print("== 舍入见证 ==")
EXPECT_GAPS = {"样例": (0, 0, [0, 0]), "d": (0, 0, [0, 0, 0]), "r1": (0, 0, [-1, 0]), "r2": (-1, 1, [-1, 0]),
               "r3": (0, 0, [0] * 7 + [1, 0, 0]), "w": (0, 0, [0, -1, 1, 0, 0, 0, 0, 0, -1, 0]),
               "w′": (0, 0, [0] * 8 + [-1, 0]), "e": (0, 0, [0] * 5 + [1, -1, 0, 0, 0])}
for name, want in EXPECT_GAPS.items():
    v, r = (sv, s) if name == "样例" else (W_CASE[name]["v"], W_CASE[name]["r"])
    got = (col_gap(r), price_gap(v, r), row_gaps(r))
    print(f"  {name}: 利息列相加 − 合计 {got[0]:+d} 分；表 1 价格差 {got[1]:+d} 分；显示利息 − 精确利息单独舍入 {got[2]}")
    check(got == want, f"{name} 显示差 {got}")
print("  r1：第 1 年精确利息 95,663.265… 单独舍入为 95,663.27，但期末 892,857.142… 显示 892,857.14、期初显示 797,193.88，"
      "显示利息取二者之差 95,663.26；两行相加 202,806.12 = 合计")
print("  r2：交易价格精确 78.125 显示 78.13，融资成分精确 3.795 显示 3.80，表 1 相加 81.93 与合同对价 81.92 相差 0.01；"
      "利息列 1.87 + 1.92 = 3.79 与合计 3.80 相差 0.01（两处都来自 .5 分的进位，只有延期收款可能出现）")
print("  r3：交易价格精确 0.0026… 显示 0.00，论断仍按精确值为 below；第 8 年显示利息 0.01，其余各年 0.00，相加 0.01 = 合计")


def cut(cents_fr, places):
    """精确值（以分计）截断到 places 位小数的元文本，后接“…”。"""
    q = Fr(cents_fr) / 100
    units = q.numerator * 10 ** places // q.denominator
    return f"{units // 10 ** places:,}.{units % 10 ** places:0{places}d}…"


e_ex = W_CASE["e"]["r"]["exact"]
e6, e7 = e_ex["rows"][5][1], e_ex["rows"][6][1]
check((cut(e6, 3), money(e6), grp(e_ex["shownInterest"][5])) == ("62,092.132…", "62,092.13", "62,092.14"), "e 第 6 年")
check((cut(e7, 3), money(e7), grp(e_ex["shownInterest"][6])) == ("68,301.345…", "68,301.35", "68,301.34"), "e 第 7 年")
print(f"  e：第 6 年显示利息 {grp(e_ex['shownInterest'][5])}（精确 {cut(e6, 3)} 单独舍入为 {money(e6)}），"
      f"第 7 年 {grp(e_ex['shownInterest'][6])}（精确 {cut(e7, 3)} 单独舍入为 {money(e7)}）")
d_p = W_CASE["d"]["r"]["exact"]["P"]
check(cut(d_p, 4) == "839,619.2830…", "d 交易价格精确值")
print(f"  d：交易价格精确 {cut(d_p, 4)}")
REACHABLE = {("deferred", "applied", "equal"), ("deferred", "notApplied", "below"), ("deferred", "notApplied", "equal"),
             ("advance", "applied", "equal"), ("advance", "notApplied", "above"), ("advance", "notApplied", "equal")}
combos_seen = {(sv["timing"], s["expedient"], s["price"])} | {
    (W_CASE[n]["v"]["timing"], W_CASE[n]["r"]["expedient"], W_CASE[n]["r"]["price"]) for n in W_CASE}
check(combos_seen == REACHABLE, f"6 个可达组合各有见证 {sorted(combos_seen)}")
print("  可达组合（付款方式 × expedient × price）6 个，各有见证：", sorted(combos_seen))

print("== 整组规则 ==")
print("  无：4 个字段各自有效即可计算，✦ 不返回 invalid")

print("== 字段错误 ==")
FIELD_CASES = [
    ("n1", "consideration", "", "required"),
    ("n2", "years", "   ", "required"),
    ("n3", "years", "2.5", "invalid"),
    ("n4", "consideration", "0", "out_of_range"),
    ("n5", "discountRate", "30.01", "out_of_range"),
    ("n6", "discountRate", "-0", "invalid"),
    ("n7", "consideration", "1e3", "invalid"),
    ("n8", "discountRate", "10%", "invalid"),
    ("n9", "years", "11", "out_of_range"),
    ("n10", "years", "0", "out_of_range"),
    ("n11", "consideration", "1" * 21, "invalid"),
    ("n12", "consideration", "1.234", "invalid"),
    ("n13", "timing", "other", "invalid"),
    ("n14", "timing", "", "required"),
]
for n, k, t, want in FIELD_CASES:
    got = field_issue(k, t)
    print(f"  {n}: {k} = {t!r} -> {got}")
    check(got == want, f"{n}")
for k, t, want in (("consideration", "0.01", None), ("consideration", "9999999.99", None),
                   ("consideration", "10000000", "out_of_range"), ("years", "1", None), ("years", "10", None),
                   ("discountRate", "0", None), ("discountRate", "30", None), ("discountRate", "30.00", None),
                   ("discountRate", "0.5", None), ("consideration", "1,000", "invalid"),
                   ("consideration", " 01210000 ", None), ("years", "02", None), ("timing", " deferred ", "invalid"),
                   ("timing", "advance", None)):
    check(field_issue(k, t) == want, f"边界 {k}={t!r}")
check(parse(case(consideration=" 01210000 "))["consideration"] == 121_000_000, "规范值 1,210,000.00")
print("  边界 14 条与规范值 \" 01210000 \" -> 1,210,000.00 都已断言")

print("== 宽度 ==")


def widest_value(r):
    s = r["shown"]
    return max([len(s["K"]), len(s["P"]), len(s["F"]), len(s["total"])] + [len(x) for row in s["rows"] for x in row])


print("  样例最宽", widest_value(s), "字符；a 最宽", widest_value(W_CASE["a"]["r"]), "字符；w 最宽",
      widest_value(W_CASE["w"]["r"]), "字符（", W_CASE["w"]["r"]["shown"]["P"], "）")
check(widest_value(s) == 12 and widest_value(W_CASE["a"]["r"]) == 12, "样例与 a 最宽 12 字符")
check(widest_value(W_CASE["w"]["r"]) == 14, "w 最宽 14 字符")

print("== 随机段（4,000 组，种子 98）==")
rng = random.Random(98)
counts = {}
gaps = {"gapPrice": {}, "gapColumn": {}, "gapInterest": {}}
widest_seen = 0
for _ in range(4000):
    n = rng.randint(1, MAX_YEARS) if rng.random() < 0.9 else 1
    R = 0 if rng.random() < 0.1 else rng.randint(0, MAX_RATE)
    v = {"timing": rng.choice(TIMINGS), "consideration": rng.randint(1, MAX_MONEY // rng.choice([1, 1000, 100000])),
         "years": n, "discountRate": R}
    r = calc(v)
    identities("随机", v, r)
    key = (v["timing"], r["expedient"], r["price"])
    check(key in REACHABLE, f"不可达组合 {key}")
    counts[key] = counts.get(key, 0) + 1
    d = price_gap(v, r)
    check(abs(d) <= 1, f"价格显示差 {d}")
    gaps["gapPrice"][d] = gaps["gapPrice"].get(d, 0) + 1
    if r["exact"]["rows"]:
        d = col_gap(r)
        check(abs(d) <= 1, f"利息列显示差 {d}")
        gaps["gapColumn"][d] = gaps["gapColumn"].get(d, 0) + 1
        for d in row_gaps(r):
            check(abs(d) <= 1, f"利息显示差 {d}")
            gaps["gapInterest"][d] = gaps["gapInterest"].get(d, 0) + 1
    widest_seen = max(widest_seen, widest_value(r))
    check(widest_value(r) <= 14, "宽度越界")
gap_summary = {g: dict(sorted(d.items())) for g, d in gaps.items()}
for key in sorted(counts):
    print(f"  {key[0]} × {key[1]} × {key[2]}: {counts[key]}")
print("  显示差（表 1 价格差；利息列相加 − 合计；显示利息 − 精确利息单独舍入）:", gap_summary)
print("  最宽值:", widest_seen, "字符；宽度越界: 0")
if RANDOM_COUNTS is not None:
    check(counts == RANDOM_COUNTS, "随机段计数")
    check(gap_summary == RANDOM_GAPS, "随机段显示差分布")
    check(widest_seen == RANDOM_WIDEST, "随机段最宽值")
else:
    print("  LOCK counts", dict(sorted(counts.items())), "gaps", gap_summary, "widest", widest_seen)

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {
    ("zh", "deferred"): "延期收款（先转让商品，后一次收款）：合同对价 {K}，间隔 {n} 年，年折现率 {r}%。",
    ("zh", "advance"): "预收款（先一次收款，后转让商品）：合同对价 {K}，间隔 {n} 年，年折现率 {r}%。",
    ("en", "deferred"): "Deferred payment (goods first, paid later): consideration {K}, interval (years) {n}, "
                        "rate {r}% a year.",
    ("en", "advance"): "Advance payment (paid first, goods later): consideration {K}, interval (years) {n}, "
                       "rate {r}% a year.",
}
METHOD = {
    ("zh", "deferred"): "第 1 年利息收入 {I1}，期末摊余成本 {C1}；第 {n} 年利息收入 {In}，期末摊余成本 {Cn}。",
    ("zh", "advance"): "第 1 年利息费用 {I1}，期末合同负债 {C1}；第 {n} 年利息费用 {In}，期末合同负债 {Cn}。",
    ("en", "deferred"): "Year 1: interest income {I1}, amortised cost {C1}; "
                        "year {n}: interest income {In}, amortised cost {Cn}.",
    ("en", "advance"): "Year 1: interest expense {I1}, contract liability {C1}; "
                       "year {n}: interest expense {In}, contract liability {Cn}.",
}
EXPEDIENT_TEXT = {
    ("zh", "applied"): "间隔 {n} 年，不超过一年：采用简化处理，不考虑重大融资成分，交易价格即合同对价，不列逐年明细。",
    ("zh", "notApplied"): "间隔 {n} 年，超过一年：按年折现率 {r}% 计算重大融资成分，逐年按实际利率法确认利息。",
    ("en", "applied"): "An interval of {n} year is a year or less: the financing component is ignored "
                       "and the price is the consideration.",
    ("en", "notApplied"): "An interval of {n} years is over a year: the financing component is measured "
                          "at {r}% by the effective interest method.",
}
PRICE_TEXT = {
    ("zh", "below"): "交易价格 {P} 是合同对价 {K} 按 {r}% 折现 {n} 年的现值，低于合同对价：差额 {F} 为未实现融资收益，"
                     "在 {n} 年内按实际利率法确认为利息收入。",
    ("zh", "equal"): "交易价格 {P} 等于合同对价 {K}：不确认融资成分。",
    ("zh", "above"): "交易价格 {P} 是合同对价 {K} 按 {r}% 计息 {n} 年后的金额，高于合同对价：差额 {F} 在 {n} 年内"
                     "按实际利率法确认为利息费用，计入合同负债。",
    ("en", "below"): "The price {P} is {K} discounted at {r}% for {n} years, below the consideration: "
                     "the difference {F} is interest income over the {n} years.",
    ("en", "equal"): "The price {P} equals the consideration {K}: no financing component is recognised.",
    ("en", "above"): "The price {P} is {K} grown at {r}% for {n} years, above the consideration: "
                     "the difference {F} is interest expense over the {n} years, added to the contract liability.",
}
CLOSE = {"zh": "收入按交易价格 {P} 确认；融资成分 {F}。",
         "en": "Revenue is recognised at the price {P}; the financing component is {F}."}
TEACH = {
    "zh": ["合同中存在重大融资成分的，按假定客户在取得商品控制权时即以现金支付的应付金额（现销价格）确定交易价格。",
           "交易价格与合同对价之间的差额，在合同期间内采用实际利率法摊销，确认为利息收入或利息费用。",
           "合同开始日预计客户付款与商品转让的间隔不超过一年的，可以不考虑合同中存在的重大融资成分。"],
    "en": ["With a significant financing component, the price is the cash selling price when control "
           "of the goods passes.",
           "The difference between the price and the consideration is spread over the contract by the "
           "effective interest method as interest income or expense.",
           "If payment and transfer are expected to be a year or less apart, the financing component "
           "may be ignored."],
}
PRIN = {"zh": "会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
NEVER = ["分录", "一定", "保证", "应当", "建议", "可变对价", "退货", "积分", "合同取得成本", "增值税", "坏账", "租赁",
         "债权投资", "journal", "guarantee", "should", "recommend", "variable consideration", "refund", "loyalty",
         "costs to obtain", "vat", "bad debt", "lease", "bond"]
COMBOS = sorted(REACHABLE)


def answer(lang, v, timing, expedient, price, teaching):
    sep = "" if lang == "zh" else " "
    body = [FACTS[(lang, timing)].format(**v)]
    if expedient == "notApplied":
        body.append(METHOD[(lang, timing)].format(**v))
    body += [EXPEDIENT_TEXT[(lang, expedient)].format(**v), PRICE_TEXT[(lang, price)].format(**v),
             CLOSE[lang].format(**v)]
    text = OPEN[lang] + sep + sep.join(body)
    return text + ("\n\n" + PRIN[lang] if teaching else "")


AMT = "999,999,999.99"
widest = {"K": "9,999,999.99", "P": AMT, "F": AMT, "I1": AMT, "C1": AMT, "In": AMT, "Cn": AMT, "n": "10", "r": "30.00"}
print("  各占位最宽：合同对价 12 字符、算得金额按 14 字符取宽（实际最宽 137,858,491.71）、年数 2 字符、折现率 5 字符")
bounds = {}
for lang in ("zh", "en"):
    for te in (False, True):
        mx = max((len(answer(lang, widest, *c, te)), c) for c in COMBOS)
        bounds[(lang, te)] = mx[0]
        print(f"  {lang}{' + 原理' if te else ''}: {mx[0]}（最宽格 {mx[1][0]} / {mx[1][1]} / {mx[1][2]}）")
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
if D990_BOUNDS is not None:
    check(bounds == D990_BOUNDS, "D990 四格上界")
else:
    print("  LOCK bounds", bounds)
hits_total = 0
for lang in ("zh", "en"):
    for c in COMBOS:
        for v in (widest, values(sv, s)):
            text = answer(lang, v, *c, True).lower()
            hits = [x for x in NEVER if x.lower() in text]
            hits_total += len(hits)
            check(not hits, f"NEVER {lang} {c} {hits}")
print(f"  NEVER 清单（{len(NEVER)} 项）在 {len(COMBOS)} 个组合 × 中英 × 回答全文（开头句、事实句、方法句、两句论断、收尾句与原理段）中 {hits_total} 处")
lens = {}
for name, (v, r) in (("样例", (sv, s)), ("a", (W_CASE["a"]["v"], W_CASE["a"]["r"])),
                     ("b", (W_CASE["b"]["v"], W_CASE["b"]["r"])), ("c", (W_CASE["c"]["v"], W_CASE["c"]["r"]))):
    for lang in ("zh", "en"):
        text = answer(lang, values(v, r), v["timing"], r["expedient"], r["price"], True)
        lens[(name, lang)] = len(text)
        print(f"== {name} 回答（{lang} + 原理，{len(text)} 字符）==")
        print(text)
if ANSWER_LENS is not None:
    check(lens == ANSWER_LENS, "样例与见证回答长度")
else:
    print("  LOCK lens", lens)
print("ALL MATCH" if ok and None not in (RANDOM_COUNTS, RANDOM_GAPS, RANDOM_WIDEST, D990_BOUNDS, ANSWER_LENS)
      else "SOME MISMATCH")
