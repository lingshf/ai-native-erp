# FAMA-96 (D1361) FA-47 合同取得成本与合同履约成本：资本化、摊销与减值测试。
# PO 独立复算。只用标准库与 Fraction；金额以分（整数）计，月数为整数。
# 摊销额与账面价值保持精确（Fraction），每个显示值只在显示时半分远离零舍入一次
# （同 exact-decimal.ts:5 roundedUnits）。脚本中的负数用 ASCII "-"，页面经 decimalText 显示为 "−"。
import random
import sys
from fractions import Fraction as Fr

sys.stdout.reconfigure(encoding="utf-8", newline="\n")

MAX_MONEY = 999_999_999         # 各金额 9,999,999.99 元，以分计
MAX_MONTHS = 120
EXPEDIENT_MONTHS = 12           # 摊销期不超过一年即采用简化处理（PO 已定 2）
KEYS = ("incrementalCost", "otherAcquisitionCost", "qualifyingFulfilmentCost", "otherFulfilmentCost",
        "amortisationMonths", "elapsedMonths", "remainingConsideration", "costsToCome")
RANGES = {"incrementalCost": (0, MAX_MONEY), "otherAcquisitionCost": (0, MAX_MONEY),
          "qualifyingFulfilmentCost": (0, MAX_MONEY), "otherFulfilmentCost": (0, MAX_MONEY),
          "amortisationMonths": (1, MAX_MONTHS), "elapsedMonths": (0, MAX_MONTHS),
          "remainingConsideration": (0, MAX_MONEY), "costsToCome": (0, MAX_MONEY)}
WHOLE = ("amortisationMonths", "elapsedMonths")
RULES = ("elapsed_exceeds_period",)
EXPEDIENT = ("applied", "capitalised")
IMPAIRMENT = ("nothingToTest", "none", "partial", "full")
# 首次运行后锁定（随机段计数、显示差分布、D990 四格上界、样例与见证回答长度）
RANDOM_COUNTS = {("applied", "full"): 728, ("applied", "none"): 543, ("applied", "nothingToTest"): 289,
                 ("applied", "partial"): 152, ("capitalised", "full"): 887, ("capitalised", "none"): 609,
                 ("capitalised", "nothingToTest"): 41, ("capitalised", "partial"): 299}
RANDOM_RULES = {"elapsed_exceeds_period": 452}
RANDOM_GAPS = {"gapA": {-1: 35, 0: 3513}, "gapP": {-1: 172, 0: 3376}, "gapCA": {-1: 228, 0: 3101, 1: 219}}
D990_BOUNDS = {("zh", False): 515, ("zh", True): 686, ("en", False): 720, ("en", True): 1166}
ANSWER_LENS = {("样例", "zh"): 624, ("样例", "en"): 1104, ("a", "zh"): 596, ("a", "en"): 1081,
               ("c", "zh"): 588, ("c", "en"): 1058, ("e", "zh"): 530, ("e", "en"): 1034}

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
    """整数个 0.01 -> 带千分位、两位小数的文本（负数前置 "-"）。"""
    s = "-" if units < 0 else ""
    units = abs(units)
    return f"{s}{units // 100:,}.{units % 100:02d}"


def money(cents_fr):
    return grp(rnd(cents_fr))


# ---------- 字段规则（照 FA-46：去空白、≤ 20 字符、无符号；金额至多 2 位小数，月数为整数；范围含界） ----------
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
def calc(v):
    A1, A2 = v["incrementalCost"], v["otherAcquisitionCost"]
    P1, P2 = v["qualifyingFulfilmentCost"], v["otherFulfilmentCost"]
    T, m = v["amortisationMonths"], v["elapsedMonths"]
    R, E = v["remainingConsideration"], v["costsToCome"]
    if m > T:
        return {"rule": "elapsed_exceeds_period"}
    applied = T <= EXPEDIENT_MONTHS
    capA = 0 if applied else A1
    capP = P1
    XA = A2 + (A1 if applied else 0)
    XP = P2
    monA, monP = Fr(capA, T), Fr(capP, T)
    accA, accP = Fr(capA * m, T), Fr(capP * m, T)
    caA, caP = Fr(capA * (T - m), T), Fr(capP * (T - m), T)
    CA = caA + caP
    net = R - E
    imp = max(Fr(0), CA - max(0, net))
    after = CA - imp
    if CA == 0:
        claim_i = "nothingToTest"
    elif imp == 0:
        claim_i = "none"
    elif imp == CA:
        claim_i = "full"
    else:
        claim_i = "partial"
    ex = {"spentA": A1 + A2, "spentP": P1 + P2, "XA": XA, "XP": XP, "capA": capA, "capP": capP,
          "monA": monA, "monP": monP, "accA": accA, "accP": accP, "caA": caA, "caP": caP,
          "CA": CA, "R": R, "E": E, "net": net, "imp": imp, "after": after}
    shown = {k: money(x) for k, x in ex.items()}
    return {"rule": None, "exact": ex, "shown": shown, "expedient": "applied" if applied else "capitalised",
            "impairment": claim_i}


def values(v, r):
    """回答与论断句的占位（都取显示值；月数为整数）。"""
    s = dict(r["shown"])
    s.update(A1=grp(v["incrementalCost"]), A2=grp(v["otherAcquisitionCost"]),
             P1=grp(v["qualifyingFulfilmentCost"]), P2=grp(v["otherFulfilmentCost"]),
             T=f"{v['amortisationMonths']:,}", m=f"{v['elapsedMonths']:,}")
    return s


SAMPLE = {"incrementalCost": "120000", "otherAcquisitionCost": "25000", "qualifyingFulfilmentCost": "360000",
          "otherFulfilmentCost": "50000", "amortisationMonths": "60", "elapsedMonths": "12",
          "remainingConsideration": "1000000", "costsToCome": "700000"}
TABLE_KEYS = ("spentA", "spentP", "XA", "XP", "capA", "capP", "monA", "monP", "accA", "accP", "caA", "caP",
              "CA", "R", "E", "net", "imp", "after")


def run(form):
    v = parse(form)
    return v, calc(v)


def show(name, form):
    v, r = run(form)
    if r["rule"]:
        print(f"  {name}: 整组规则 {r['rule']}")
        return v, r
    s = r["shown"]
    print(f"  {name}: 表 1 支出 {s['spentA']} / {s['spentP']}；计入当期损益 {s['XA']} / {s['XP']}；"
          f"确认为资产 {s['capA']} / {s['capP']}；每月摊销 {s['monA']} / {s['monP']}；"
          f"累计摊销 {s['accA']} / {s['accP']}；减值前账面价值 {s['caA']} / {s['caP']}")
    print(f"      表 2 合计 {s['CA']}；剩余对价 {s['R']}；估计成本 {s['E']}；差额 {s['net']}；"
          f"减值 {s['imp']}；减值后 {s['after']}；论断 {r['expedient']} / {r['impairment']}")
    return v, r


print("== 样例 FA-47 ==")
sv, s = show("样例", SAMPLE)
EXPECT_SAMPLE = {"spentA": "145,000.00", "spentP": "410,000.00", "XA": "25,000.00", "XP": "50,000.00",
                 "capA": "120,000.00", "capP": "360,000.00", "monA": "2,000.00", "monP": "6,000.00",
                 "accA": "24,000.00", "accP": "72,000.00", "caA": "96,000.00", "caP": "288,000.00",
                 "CA": "384,000.00", "R": "1,000,000.00", "E": "700,000.00", "net": "300,000.00",
                 "imp": "84,000.00", "after": "300,000.00"}
check(s["shown"] == EXPECT_SAMPLE, "样例 18 个值")
check((s["expedient"], s["impairment"]) == ("capitalised", "partial"), "样例论断")

# ---------- 对照用例：逐值断言列出的显示值与两个论断 ----------
print("== 对照用例 ==")


def case(**kw):
    f = dict(SAMPLE)
    f.update({k: str(x) for k, x in kw.items()})
    return f


CASES = {
    "a": (case(costsToCome="500000"), "capitalised", "none",
          {"net": "500,000.00", "imp": "0.00", "after": "384,000.00"}),
    "a′": (case(costsToCome="616000"), "capitalised", "none",
           {"net": "384,000.00", "imp": "0.00", "after": "384,000.00"}),
    "b": (case(costsToCome="1000000"), "capitalised", "full",
          {"net": "0.00", "imp": "384,000.00", "after": "0.00"}),
    "b′": (case(costsToCome="1200000"), "capitalised", "full",
           {"net": "-200,000.00", "imp": "384,000.00", "after": "0.00"}),
    "c": (case(amortisationMonths="12", elapsedMonths="6"), "applied", "none",
          {"XA": "145,000.00", "capA": "0.00", "monA": "0.00", "accA": "0.00", "caA": "0.00",
           "monP": "30,000.00", "accP": "180,000.00", "caP": "180,000.00", "CA": "180,000.00",
           "imp": "0.00", "after": "180,000.00"}),
    "d": (case(amortisationMonths="13"), "capitalised", "none",
          {"monA": "9,230.77", "caA": "9,230.77", "caP": "27,692.31", "CA": "36,923.08", "imp": "0.00"}),
    "e": (case(elapsedMonths="60"), "capitalised", "nothingToTest",
          {"accA": "120,000.00", "accP": "360,000.00", "caA": "0.00", "caP": "0.00", "CA": "0.00",
           "imp": "0.00", "after": "0.00"}),
    "f": (case(amortisationMonths="12", elapsedMonths="0", qualifyingFulfilmentCost="0"), "applied", "nothingToTest",
          {"XA": "145,000.00", "capA": "0.00", "capP": "0.00", "CA": "0.00", "imp": "0.00", "after": "0.00"}),
    "g": (case(amortisationMonths="12", elapsedMonths="0", costsToCome="1000000"), "applied", "full",
          {"CA": "360,000.00", "net": "0.00", "imp": "360,000.00", "after": "0.00"}),
    "h": (case(amortisationMonths="6", elapsedMonths="0"), "applied", "partial",
          {"monP": "60,000.00", "CA": "360,000.00", "imp": "60,000.00", "after": "300,000.00"}),
    "z": (case(elapsedMonths="0"), "capitalised", "partial",
          {"accA": "0.00", "accP": "0.00", "CA": "480,000.00", "imp": "180,000.00", "after": "300,000.00"}),
    "r1": (dict(incrementalCost="0.01", otherAcquisitionCost="0", qualifyingFulfilmentCost="0.01",
                otherFulfilmentCost="0", amortisationMonths="13", elapsedMonths="6",
                remainingConsideration="1", costsToCome="0"), "capitalised", "none",
           {"monA": "0.00", "monP": "0.00", "accA": "0.00", "accP": "0.00", "caA": "0.01", "caP": "0.01",
            "CA": "0.01", "imp": "0.00", "after": "0.01"}),
    "r2": (dict(incrementalCost="0.02", otherAcquisitionCost="0", qualifyingFulfilmentCost="0.02",
                otherFulfilmentCost="0", amortisationMonths="13", elapsedMonths="4",
                remainingConsideration="0.02", costsToCome="0"), "capitalised", "partial",
           {"accA": "0.01", "caA": "0.01", "caP": "0.01", "CA": "0.03", "net": "0.02", "imp": "0.01",
            "after": "0.02"}),
    "w": (dict(incrementalCost="9999999.99", otherAcquisitionCost="9999999.99",
               qualifyingFulfilmentCost="9999999.99", otherFulfilmentCost="9999999.99",
               amortisationMonths="120", elapsedMonths="0", remainingConsideration="0",
               costsToCome="9999999.99"), "capitalised", "full",
          {"spentA": "19,999,999.98", "spentP": "19,999,999.98", "CA": "19,999,999.98",
           "net": "-9,999,999.99", "imp": "19,999,999.98", "after": "0.00"}),
}
W_CASE = {}
for name, (form, ex, im, expect) in CASES.items():
    v, r = show(name, form)
    W_CASE[name] = {"shown": values(v, r), "expedient": r["expedient"], "impairment": r["impairment"]}
    check((r["expedient"], r["impairment"]) == (ex, im), f"{name} 论断 {r['expedient']} {r['impairment']}")
    for k, want in expect.items():
        check(r["shown"][k] == want, f"{name} {k} {r['shown'][k]} != {want}")
    # 恒等式（精确）：支出 = 计入当期损益 + 确认为资产；确认为资产 = 累计摊销 + 账面价值；
    # 减值后 = 合计 − 减值，且有减值时减值后 = max(0, 差额)
    e = r["exact"]
    check(e["spentA"] == e["XA"] + e["capA"] and e["spentP"] == e["XP"] + e["capP"], f"{name} 支出拆分")
    check(e["capA"] == e["accA"] + e["caA"] and e["capP"] == e["accP"] + e["caP"], f"{name} 摊销拆分")
    check(e["after"] == e["CA"] - e["imp"] and (e["imp"] == 0 or e["after"] == max(0, e["net"])), f"{name} 减值")
s["shown"] = values(sv, s)
print("  r1：两项账面价值精确 0.00538… 各显示 0.01，两者之和 0.02 与合计 0.01（精确 0.01077…）相差 0.01")
print("  r2：合计精确 0.02769… 显示 0.03，差额 0.02，减值精确 0.00769… 显示 0.01，减值后 0.02")
combos_seen = {(W_CASE[n]["expedient"], W_CASE[n]["impairment"]) for n in W_CASE} | {("capitalised", "partial")}
check(combos_seen == {(a, b) for a in EXPEDIENT for b in IMPAIRMENT}, f"8 个组合各有见证 {sorted(combos_seen)}")

print("== 整组规则 ==")
for name, form in (("x1", case(elapsedMonths="61")), ("x1″", case(amortisationMonths="1", elapsedMonths="2")),
                   ("x1‴", case(amortisationMonths="12", elapsedMonths="120"))):
    _, r = show(name, form)
    check(r["rule"] == "elapsed_exceeds_period", f"{name} 规则")
_, r = show("x1′（m = T）", case(elapsedMonths="60"))
check(r["rule"] is None, "x1′ 不阻断")

print("== 字段错误 ==")
FIELD_CASES = [
    ("n1", "incrementalCost", "", "required"),
    ("n2", "remainingConsideration", "   ", "required"),
    ("n3", "amortisationMonths", "60.5", "invalid"),
    ("n4", "otherAcquisitionCost", "-0", "invalid"),
    ("n5", "costsToCome", "1e3", "invalid"),
    ("n6", "qualifyingFulfilmentCost", "1" * 21, "invalid"),
    ("n7", "incrementalCost", "10000000", "out_of_range"),
    ("n8", "amortisationMonths", "0", "out_of_range"),
    ("n9", "elapsedMonths", "121", "out_of_range"),
    ("n10", "otherFulfilmentCost", "1.234", "invalid"),
]
for n, k, t, want in FIELD_CASES:
    got = field_issue(k, t)
    print(f"  {n}: {k} = {t!r} -> {got}")
    check(got == want, f"{n}")
for k, t, want in (("incrementalCost", "0", None), ("amortisationMonths", "120", None), ("elapsedMonths", "0", None),
                   ("costsToCome", "9999999.99", None), ("amortisationMonths", "121", "out_of_range"),
                   ("elapsedMonths", "6.0", "invalid"), ("incrementalCost", " 0120000.5 ", None),
                   ("remainingConsideration", "1,000", "invalid")):
    check(field_issue(k, t) == want, f"边界 {k}={t!r}")

print("== 宽度 ==")
widths = {k: len(x) for k, x in W_CASE["w"]["shown"].items() if k in TABLE_KEYS}
print("  w 最宽值：", max(widths.values()), "字符（", W_CASE["w"]["shown"]["spentA"], "与", W_CASE["w"]["shown"]["net"],
      "）；样例最宽", max(len(x) for k, x in s["shown"].items() if k in TABLE_KEYS), "字符")
check(max(widths.values()) == 13, "w 最宽 13 字符")

print("== 随机段（4,000 组，种子 96）==")
rng = random.Random(96)
counts, rules = {}, {}
gaps = {"gapA": {}, "gapP": {}, "gapCA": {}}
for _ in range(4000):
    T = rng.choice([rng.randint(1, 12), rng.randint(13, 120)])
    m = rng.randint(0, 130) if rng.random() < 0.15 else rng.randint(0, T)
    v = {"incrementalCost": rng.randint(0, MAX_MONEY // rng.choice([1, 1000, 100000])),
         "otherAcquisitionCost": rng.randint(0, 10 ** rng.randint(0, 9) - 1),
         "qualifyingFulfilmentCost": rng.randint(0, MAX_MONEY // rng.choice([1, 1000, 100000])),
         "otherFulfilmentCost": rng.randint(0, 10 ** rng.randint(0, 9) - 1),
         "amortisationMonths": T, "elapsedMonths": min(m, MAX_MONTHS),
         "remainingConsideration": rng.randint(0, MAX_MONEY // rng.choice([1, 1000])),
         "costsToCome": rng.randint(0, MAX_MONEY // rng.choice([1, 1000]))}
    r = calc(v)
    if r["rule"]:
        rules[r["rule"]] = rules.get(r["rule"], 0) + 1
        continue
    key = (r["expedient"], r["impairment"])
    counts[key] = counts.get(key, 0) + 1
    e = r["exact"]
    for g, d in (("gapA", rnd(e["capA"]) - rnd(e["accA"]) - rnd(e["caA"])),
                 ("gapP", rnd(e["capP"]) - rnd(e["accP"]) - rnd(e["caP"])),
                 ("gapCA", rnd(e["caA"]) + rnd(e["caP"]) - rnd(e["CA"]))):
        check(abs(d) <= 1, f"{g} 显示差 {d}")
        gaps[g][d] = gaps[g].get(d, 0) + 1
    check(max(len(x) for k, x in r["shown"].items() if k in TABLE_KEYS) <= 13, "宽度越界")
gap_summary = {g: dict(sorted(d.items())) for g, d in gaps.items()}
for key in sorted(counts):
    print(f"  {key[0]} × {key[1]}: {counts[key]}")
print("  整组规则:", rules)
print("  显示差（确认为资产 − 累计摊销 − 账面价值；两项账面价值之和 − 合计）:", gap_summary)
print("  宽度越界: 0")
if RANDOM_COUNTS is not None:
    check(counts == RANDOM_COUNTS, "随机段计数")
    check(rules == RANDOM_RULES, "随机段规则计数")
    check(gap_summary == RANDOM_GAPS, "随机段显示差分布")
else:
    print("  LOCK counts", dict(sorted(counts.items())), "rules", rules, "gaps", gap_summary)

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "增量取得成本 {A1}，其他取得支出 {A2}；满足条件的履约成本 {P1}，其他履约支出 {P2}；"
               "摊销期 {T} 个月，已摊销 {m} 个月；剩余对价 {R}，估计将要发生的成本 {E}。",
         "en": "To obtain: incremental {A1}, other {A2}; to fulfil: qualifying {P1}, other {P2}; "
               "{T} months, {m} elapsed; consideration left {R}, costs to come {E}."}
METHOD = {"zh": "计入当期损益 {XA} 与 {XP}；确认为合同取得成本 {capA}、合同履约成本 {capP}，累计摊销 {accA} 与 {accP}。",
          "en": "Expensed {XA} and {XP}; assets {capA} and {capP}, amortised so far {accA} and {accP}."}
EXPEDIENT_TEXT = {
    ("zh", "applied"): "摊销期 {T} 个月，不超过一年：增量取得成本 {A1} 采用简化处理，在发生时计入当期损益，不确认为资产。",
    ("zh", "capitalised"): "摊销期 {T} 个月，超过一年：增量取得成本 {A1} 确认为合同取得成本，每月摊销 {monA}。",
    ("en", "applied"): "{T} months is a year or less: the incremental cost {A1} is expensed as incurred.",
    ("en", "capitalised"): "{T} months is over a year: the incremental cost {A1} is an asset, amortised {monA} a month.",
}
IMPAIRMENT_TEXT = {
    ("zh", "nothingToTest"): "减值前账面价值为 {CA}，不需要减值测试。",
    ("zh", "none"): "减值前账面价值 {CA} 不高于剩余对价 {R} 减估计将要发生的成本 {E} 后的差额 {net}：不计提减值。",
    ("zh", "partial"): "减值前账面价值 {CA} 高于剩余对价 {R} 减估计将要发生的成本 {E} 后的差额 {net}："
                       "计提减值 {imp}，减值后账面价值为 {after}。",
    ("zh", "full"): "剩余对价 {R} 不超过估计将要发生的成本 {E}：减值前账面价值 {CA} 全部计提减值。",
    ("en", "nothingToTest"): "The carrying amount is {CA}; there is nothing to test for impairment.",
    ("en", "none"): "The carrying amount {CA} does not exceed {R} less {E}, which is {net}: no impairment.",
    ("en", "partial"): "The carrying amount {CA} exceeds {R} less {E}, which is {net}: an impairment of {imp} "
                       "leaves {after}.",
    ("en", "full"): "Consideration left {R} does not exceed costs to come {E}: all of {CA} is impaired.",
}
CLOSE = {"zh": "减值后合同成本账面价值合计 {after}。",
         "en": "After impairment the assets total {after}."}
TEACH = {
    "zh": ["为取得合同发生的增量成本预期能够收回的，确认为合同取得成本；摊销期不超过一年的，可以在发生时计入当期损益。",
           "为履行合同发生的成本，与合同直接相关、增加了未来用于履约的资源且预期能够收回的，确认为合同履约成本。",
           "两项资产按与相关收入确认相同的基础摊销；账面价值高于剩余对价减估计将要发生的成本的，超出部分计提减值。"],
    "en": ["Incremental costs of obtaining a contract are an asset if expected to be recovered; "
           "with a period of a year or less they may be expensed.",
           "Costs to fulfil a contract are an asset if directly related, adding resources for future "
           "performance and expected to be recovered.",
           "Both are amortised in line with the related revenue; any carrying amount above the consideration "
           "left less costs to come is impaired."],
}
PRIN = {"zh": "会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
NEVER = ["分录", "一定", "保证", "应当", "建议", "可变对价", "退货", "积分", "预计负债", "增值税", "坏账", "存货",
         "journal", "guarantee", "should", "recommend", "variable consideration", "refund", "loyalty",
         "provision", "vat", "bad debt", "inventory"]
COMBOS = [(a, b) for a in EXPEDIENT for b in IMPAIRMENT]


def answer(lang, v, expedient, impairment, teaching):
    sep = "" if lang == "zh" else " "
    body = [FACTS[lang].format(**v), METHOD[lang].format(**v), EXPEDIENT_TEXT[(lang, expedient)].format(**v),
            IMPAIRMENT_TEXT[(lang, impairment)].format(**v), CLOSE[lang].format(**v)]
    text = OPEN[lang] + sep + sep.join(body)
    return text + ("\n\n" + PRIN[lang] if teaching else "")


AMT = "99,999,999.99"
widest = {k: AMT for k in TABLE_KEYS}
widest.update(A1="9,999,999.99", A2="9,999,999.99", P1="9,999,999.99", P2="9,999,999.99", T="120", m="120",
              R="9,999,999.99", E="9,999,999.99")
print("  各占位最宽：输入金额 12、算得金额按 13 字符取宽（实际最宽 19,999,999.98）、月数 3 字符；"
      "论断句中的差额只在 none / partial 出现，此时为正，不带符号")
bounds = {}
for lang in ("zh", "en"):
    for te in (False, True):
        mx = max((len(answer(lang, widest, a, b, te)), a, b) for a, b in COMBOS)
        bounds[(lang, te)] = mx[0]
        print(f"  {lang}{' + 原理' if te else ''}: {mx[0]}（最宽格 expedient={mx[1]} impairment={mx[2]}）")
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
for name, o in (("样例", {"shown": s["shown"], "expedient": s["expedient"], "impairment": s["impairment"]}),
                ("a", W_CASE["a"]), ("c", W_CASE["c"]), ("e", W_CASE["e"])):
    for lang in ("zh", "en"):
        text = answer(lang, o["shown"], o["expedient"], o["impairment"], True)
        lens[(name, lang)] = len(text)
        print(f"== {name} 回答（{lang} + 原理，{len(text)} 字符）==")
        print(text)
if ANSWER_LENS is not None:
    check(lens == ANSWER_LENS, "样例与见证回答长度")
else:
    print("  LOCK lens", lens)
print("ALL MATCH" if ok and None not in (RANDOM_COUNTS, D990_BOUNDS, ANSWER_LENS) else "SOME MISMATCH")
