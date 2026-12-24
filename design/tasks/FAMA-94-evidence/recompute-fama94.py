# FAMA-94 (D1352) FA-46 附有销售退回条款的销售：应付退货款、应收退货成本、资产负债表日重估与退货期满结算。
# PO 独立复算。只用标准库与 Fraction；金额以分（整数）计，退货率以万分之一（0.01%）计，数量为整数件。
# 应付退货款、应收退货成本与各项调整都保持精确（Fraction），每个显示值只在显示时半分远离零舍入一次
# （同 exact-decimal.ts:5 roundedUnits）。脚本中的负数用 ASCII "-"，页面经 decimalText 显示为 "−"。
import random
import sys
from fractions import Fraction as Fr

sys.stdout.reconfigure(encoding="utf-8", newline="\n")

MAX_UNITS = 99_999              # 销售数量与实际退货数量上限（整数件）
MAX_UNIT_MONEY = 999_999        # 单位售价、单位成本 9,999.99 元，以分计
P100 = 10_000                   # 100.00%，以 0.01% 计
KEYS = ("quantitySold", "unitPrice", "unitCost", "expectedReturnRate", "revisedReturnRate", "unitsReturned")
RANGES = {"quantitySold": (1, MAX_UNITS), "unitPrice": (1, MAX_UNIT_MONEY), "unitCost": (1, MAX_UNIT_MONEY),
          "expectedReturnRate": (0, P100), "revisedReturnRate": (0, P100), "unitsReturned": (0, MAX_UNITS)}
WHOLE = ("quantitySold", "unitsReturned")
RULES = ("returned_exceeds_sold",)
REEST = ("lower", "unchanged", "higher")
SETTLE = ("fewer", "asExpected", "more")
# 首次运行后锁定（随机段计数、显示差分布、D990 四格上界、样例与见证回答长度）
RANDOM_COUNTS = {("lower", "fewer"): 223, ("lower", "asExpected"): 171, ("lower", "more"): 602,
                 ("unchanged", "fewer"): 450, ("unchanged", "asExpected"): 262, ("unchanged", "more"): 673,
                 ("higher", "fewer"): 475, ("higher", "asExpected"): 166, ("higher", "more"): 397}
RANDOM_RULES = {"returned_exceeds_sold": 581}
RANDOM_GAPS = {"gapF": {-1: 85, 0: 3254, 1: 80}, "gapB": {-1: 72, 0: 3268, 1: 79},
               "gapS": {0: 3343, 1: 76}, "gapSC": {0: 3346, 1: 73},
               "gapRev": {-1: 83, 0: 3229, 1: 107}, "gapCost": {-1: 73, 0: 3237, 1: 109}}
D990_BOUNDS = {("zh", False): 512, ("zh", True): 637, ("en", False): 797, ("en", True): 1172}
ANSWER_LENS = {("样例", "zh"): 547, ("样例", "en"): 1096, ("b", "zh"): 571, ("b", "en"): 1109,
               ("d", "zh"): 513, ("d", "en"): 1008, ("h", "zh"): 575, ("h", "en"): 1110}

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


def whole(n):
    return f"{n:,}"


# ---------- 字段规则（照 MA-40 / FA-45：去空白、≤ 20 字符、无符号；金额与比率至多 2 位小数，数量为整数；范围含界） ----------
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
        units = int(head)
    else:
        if dot and not (1 <= len(tail) <= 2 and tail.isascii() and tail.isdigit()):
            return "invalid"
        units = int(head) * 100 + (int(tail.ljust(2, "0")) if dot else 0)
    lo, hi = RANGES[name]
    return "out_of_range" if units < lo or units > hi else None


def units_of(name, text):
    head, dot, tail = text.strip().partition(".")
    return int(head) if name in WHOLE else int(head) * 100 + (int(tail.ljust(2, "0")) if dot else 0)


# ---------- 计算 ----------
def calc(n, p, c, r0, r1, k):
    """p、c 以分；r0、r1 以 0.01%；n、k 为整数件。"""
    o = dict(inp=(n, p, c, r0, r1, k), rule=None)
    if k > n:
        o["rule"] = "returned_exceeds_sold"
        return o
    T, K = n * p, n * c                 # 售价总额、成本总额（整分）
    F0 = Fr(T * r0, P100)               # 销售时应付退货款
    B0 = Fr(K * r0, P100)               # 销售时应收退货成本
    F1 = Fr(T * r1, P100)               # 资产负债表日应付退货款余额
    B1 = Fr(K * r1, P100)               # 资产负债表日应收退货成本余额
    aF, aB = F1 - F0, B1 - B0           # 资产负债表日调整（负债、资产；带符号）
    RP, RC = k * p, k * c               # 实际退货：退还价款、收回商品成本（整分）
    dR, dC = F1 - RP, B1 - RC           # 余额减实际退货（带符号）= 退货期满对收入、成本的调整
    Rev0, Cost0 = T - F0, K - B0        # 销售时确认的收入、成本
    aRev, aCost = -aF, -aB              # 资产负债表日对收入、成本的调整
    Rev, Cost = (n - k) * p, (n - k) * c
    check(Rev0 + aRev + dR == Rev and Cost0 + aCost + dC == Cost, "累计收入与成本 = 未退回部分")
    check(F0 + aF == F1 and B0 + aB == B1 and RP + dR == F1 and RC + dC == B1, "负债与资产的变动")
    o.update(T=T, K=K, F0=F0, B0=B0, F1=F1, B1=B1, aF=aF, aB=aB, RP=RP, RC=RC, dR=dR, dC=dC,
             Rev0=Rev0, Cost0=Cost0, aRev=aRev, aCost=aCost, Rev=Rev, Cost=Cost,
             reestimate="lower" if r1 < r0 else "higher" if r1 > r0 else "unchanged",
             settlement="fewer" if k * P100 < n * r1 else "more" if k * P100 > n * r1 else "asExpected")
    sh = dict(n=whole(n), p=grp(p), c=grp(c), r0=grp(r0), r1=grp(r1), k=whole(k),
              F0=money(F0), B0=money(B0), aF=money(aF), aB=money(aB), F1=money(F1), B1=money(B1),
              RP=grp(RP), RC=grp(RC), dR=money(dR), dC=money(dC),
              Rev0=money(Rev0), Cost0=money(Cost0), aRev=money(aRev), aCost=money(aCost),
              Rev=grp(Rev), Cost=grp(Cost))
    # 论断句只引用不带符号的金额（“减少 / 增加”“余下 / 差额”表方向）
    sh.update(uaF=money(abs(aF)), uaB=money(abs(aB)), udR=money(abs(dR)), udC=money(abs(dC)))
    o["shown"] = sh
    o["gapF"] = rnd(F0) + rnd(aF) - rnd(F1)            # 负债列：销售时 + 调整 − 余额
    o["gapB"] = rnd(B0) + rnd(aB) - rnd(B1)            # 资产列：同上
    o["gapS"] = rnd(F1) - RP - rnd(dR)                 # 负债列：余额 − 实际退货 − 差额行
    o["gapSC"] = rnd(B1) - RC - rnd(dC)                # 资产列：同上
    o["gapRev"] = rnd(Rev0) + rnd(aRev) + rnd(dR) - Rev        # 收入列三行之和 − 累计
    o["gapCost"] = rnd(Cost0) + rnd(aCost) + rnd(dC) - Cost    # 成本列三行之和 − 累计
    return o


def yuan(n, p, c, r0, r1, k):
    m = lambda x: round(x * 100)
    return [n, m(p), m(c), m(r0), m(r1), k]


SAMPLE = dict(quantitySold=5_000, unitPrice=500, unitCost=400, expectedReturnRate=20, revisedReturnRate=15,
              unitsReturned=600)


def var(base=SAMPLE, **kw):
    d = dict(base, **kw)
    return yuan(*(d[k] for k in KEYS))


def show(name, o):
    if o["rule"]:
        print(f"  {name}: 阻断 {o['rule']}")
        return
    sh = o["shown"]
    print(f"  {name}: 负债/资产 销售时 {sh['F0']} / {sh['B0']}，调整 {sh['aF']} / {sh['aB']}，余额 {sh['F1']} / {sh['B1']}，"
          f"实际退货 {sh['RP']} / {sh['RC']}，差额 {sh['dR']} / {sh['dC']}；"
          f"收入/成本 销售时 {sh['Rev0']} / {sh['Cost0']}，调整 {sh['aRev']} / {sh['aCost']}，"
          f"期满 {sh['dR']} / {sh['dC']}，累计 {sh['Rev']} / {sh['Cost']}；{o['reestimate']} / {o['settlement']}")


# 表 1：F0 B0 aF aB F1 B1 RP RC dR dC；表 2：Rev0 Cost0 aRev aCost (dR dC) Rev Cost —— 不重复的 16 个值
TABLE = ("F0", "B0", "aF", "aB", "F1", "B1", "RP", "RC", "dR", "dC", "Rev0", "Cost0", "aRev", "aCost", "Rev", "Cost")


def is_(o, reestimate, settlement, **shown):
    check(o["rule"] is None, f"未阻断 {o['inp']}")
    if o["rule"]:
        return
    check((o["reestimate"], o["settlement"]) == (reestimate, settlement),
          f"论断 {o['inp']}: {o['reestimate']}/{o['settlement']}")
    for k, want in shown.items():
        check(o["shown"][k] == want, f"{o['inp']} {k}: {o['shown'][k]} != {want}")


def full(o, reestimate, settlement, vals):
    """逐值断言两张表全部 16 个不重复的计算值与两个论断。"""
    check(len(vals) == len(TABLE), "逐值断言须给全 16 个值")
    is_(o, reestimate, settlement, **dict(zip(TABLE, vals)))


print("== 样例 FA-46 ==")
s = calc(*var())
show("样例", s)
full(s, "lower", "fewer",
     ("500,000.00", "400,000.00", "-125,000.00", "-100,000.00", "375,000.00", "300,000.00",
      "300,000.00", "240,000.00", "75,000.00", "60,000.00",
      "2,000,000.00", "1,600,000.00", "125,000.00", "100,000.00", "2,200,000.00", "1,760,000.00"))
check(s["T"] == 250_000_000 and s["K"] == 200_000_000, "样例售价总额 2,500,000 与成本总额 2,000,000")
check(all(s[g] == 0 for g in ("gapF", "gapB", "gapS", "gapSC", "gapRev", "gapCost")), "样例各列相加无舍入差")

print("== 论断见证（3 × 3 个组合，样例为 lower / fewer；只改所列字段）==")
CASES = {
    "a": (dict(unitsReturned=750), ("lower", "asExpected"),
          ("500,000.00", "400,000.00", "-125,000.00", "-100,000.00", "375,000.00", "300,000.00",
           "375,000.00", "300,000.00", "0.00", "0.00",
           "2,000,000.00", "1,600,000.00", "125,000.00", "100,000.00", "2,125,000.00", "1,700,000.00")),
    "b": (dict(unitsReturned=900), ("lower", "more"),
          ("500,000.00", "400,000.00", "-125,000.00", "-100,000.00", "375,000.00", "300,000.00",
           "450,000.00", "360,000.00", "-75,000.00", "-60,000.00",
           "2,000,000.00", "1,600,000.00", "125,000.00", "100,000.00", "2,050,000.00", "1,640,000.00")),
    "c": (dict(revisedReturnRate=20), ("unchanged", "fewer"),
          ("500,000.00", "400,000.00", "0.00", "0.00", "500,000.00", "400,000.00",
           "300,000.00", "240,000.00", "200,000.00", "160,000.00",
           "2,000,000.00", "1,600,000.00", "0.00", "0.00", "2,200,000.00", "1,760,000.00")),
    "d": (dict(revisedReturnRate=20, unitsReturned=1_000), ("unchanged", "asExpected"),
          ("500,000.00", "400,000.00", "0.00", "0.00", "500,000.00", "400,000.00",
           "500,000.00", "400,000.00", "0.00", "0.00",
           "2,000,000.00", "1,600,000.00", "0.00", "0.00", "2,000,000.00", "1,600,000.00")),
    "e": (dict(revisedReturnRate=20, unitsReturned=1_200), ("unchanged", "more"),
          ("500,000.00", "400,000.00", "0.00", "0.00", "500,000.00", "400,000.00",
           "600,000.00", "480,000.00", "-100,000.00", "-80,000.00",
           "2,000,000.00", "1,600,000.00", "0.00", "0.00", "1,900,000.00", "1,520,000.00")),
    "f": (dict(revisedReturnRate=25), ("higher", "fewer"),
          ("500,000.00", "400,000.00", "125,000.00", "100,000.00", "625,000.00", "500,000.00",
           "300,000.00", "240,000.00", "325,000.00", "260,000.00",
           "2,000,000.00", "1,600,000.00", "-125,000.00", "-100,000.00", "2,200,000.00", "1,760,000.00")),
    "g": (dict(revisedReturnRate=25, unitsReturned=1_250), ("higher", "asExpected"),
          ("500,000.00", "400,000.00", "125,000.00", "100,000.00", "625,000.00", "500,000.00",
           "625,000.00", "500,000.00", "0.00", "0.00",
           "2,000,000.00", "1,600,000.00", "-125,000.00", "-100,000.00", "1,875,000.00", "1,500,000.00")),
    "h": (dict(revisedReturnRate=25, unitsReturned=1_400), ("higher", "more"),
          ("500,000.00", "400,000.00", "125,000.00", "100,000.00", "625,000.00", "500,000.00",
           "700,000.00", "560,000.00", "-75,000.00", "-60,000.00",
           "2,000,000.00", "1,600,000.00", "-125,000.00", "-100,000.00", "1,800,000.00", "1,440,000.00")),
}
W_CASE = {}
for name, (kw, (re_, st), vals) in CASES.items():
    o = calc(*var(**kw))
    show(name, o)
    full(o, re_, st, vals)
    W_CASE[name] = o
REACH = {(o["reestimate"], o["settlement"]) for o in [s, *W_CASE.values()]}
check(len(REACH) == 9, "9 个组合各有见证")

print("== 对照用例（边界与舍入）==")
z = calc(*var(expectedReturnRate=0, revisedReturnRate=0, unitsReturned=0))
show("z（不预计退货、也无退货：负债与资产都为 0）", z)
full(z, "unchanged", "asExpected",
     ("0.00", "0.00", "0.00", "0.00", "0.00", "0.00", "0.00", "0.00", "0.00", "0.00",
      "2,500,000.00", "2,000,000.00", "0.00", "0.00", "2,500,000.00", "2,000,000.00"))
z2 = calc(*var(expectedReturnRate=0, revisedReturnRate=0))
show("z2（退货率都为 0，却有 600 件退货：全部冲减收入与成本）", z2)
full(z2, "unchanged", "more",
     ("0.00", "0.00", "0.00", "0.00", "0.00", "0.00", "300,000.00", "240,000.00", "-300,000.00", "-240,000.00",
      "2,500,000.00", "2,000,000.00", "0.00", "0.00", "2,200,000.00", "1,760,000.00"))
a100 = calc(*var(expectedReturnRate=100, revisedReturnRate=100, unitsReturned=5_000))
show("all（退货率都为 100%，全部退回：收入与成本都为 0）", a100)
full(a100, "unchanged", "asExpected",
     ("2,500,000.00", "2,000,000.00", "0.00", "0.00", "2,500,000.00", "2,000,000.00",
      "2,500,000.00", "2,000,000.00", "0.00", "0.00", "0.00", "0.00", "0.00", "0.00", "0.00", "0.00"))
r1 = calc(*yuan(1, 0.01, 0.01, 50, 50, 0))
show("r1（单价 0.01、退货率 50%：负债与收入各为半分，各进为 0.01）", r1)
full(r1, "unchanged", "fewer",
     ("0.01", "0.01", "0.00", "0.00", "0.01", "0.01", "0.00", "0.00", "0.01", "0.01",
      "0.01", "0.01", "0.00", "0.00", "0.01", "0.01"))
check((r1["gapRev"], r1["gapCost"], r1["gapF"], r1["gapS"]) == (1, 1, 0, 0), "r1：收入列 0.01 + 0.00 + 0.01 比累计 0.01 多 0.01")
r2 = calc(*yuan(1, 0.01, 0.01, 40, 60, 0))
show("r2（0.004 → 0.00、0.006 → 0.01、调整 0.002 → 0.00）", r2)
full(r2, "higher", "fewer",
     ("0.00", "0.00", "0.00", "0.00", "0.01", "0.01", "0.00", "0.00", "0.01", "0.01",
      "0.01", "0.01", "0.00", "0.00", "0.01", "0.01"))
check((r2["gapF"], r2["gapB"], r2["gapRev"]) == (-1, -1, 1), "r2：负债列 0.00 + 0.00 比余额 0.01 少 0.01；收入列 0.01 + 0.00 + 0.01 比累计多 0.01；上调的金额显示 0.00")
r3 = calc(*yuan(2, 0.01, 0.01, 75, 75, 2))
show("r3（余额 0.015 → 0.02，退还 0.02，差额 -0.005 → -0.01）", r3)
full(r3, "unchanged", "more",
     ("0.02", "0.02", "0.00", "0.00", "0.02", "0.02", "0.02", "0.02", "-0.01", "-0.01",
      "0.01", "0.01", "0.00", "0.00", "0.00", "0.00"))
check((r3["gapS"], r3["gapRev"]) == (1, 0), "r3：余额 0.02 − 退还 0.02 比差额行 -0.01 多 0.01")
x1b = calc(*var(unitsReturned=5_000))
show("x1′（实际退货 5,000 = 销售数量）", x1b)
full(x1b, "lower", "more",
     ("500,000.00", "400,000.00", "-125,000.00", "-100,000.00", "375,000.00", "300,000.00",
      "2,500,000.00", "2,000,000.00", "-2,125,000.00", "-1,700,000.00",
      "2,000,000.00", "1,600,000.00", "125,000.00", "100,000.00", "0.00", "0.00"))
u = calc(*yuan(1, 0.01, 0.01, 0, 0, 0))
show("u（下界：1 件、0.01 元、退货率 0）", u)
full(u, "unchanged", "asExpected",
     ("0.00", "0.00", "0.00", "0.00", "0.00", "0.00", "0.00", "0.00", "0.00", "0.00",
      "0.01", "0.01", "0.00", "0.00", "0.01", "0.01"))

print("== 整组规则 ==")
print("  1 returned_exceeds_sold：退货期满实际退货数量 > 销售数量")
RULE_CASES = [
    ("x1（实际退货 5,001 > 销售 5,000）", var(unitsReturned=5_001), "returned_exceeds_sold"),
    ("x1′（实际退货 5,000 = 销售数量）", var(unitsReturned=5_000), None),
    ("x1″（销售 1 件、退货 2 件）", yuan(1, 500, 400, 20, 15, 2), "returned_exceeds_sold"),
    ("x1‴（实际退货上限 99,999 > 销售 5,000）", var(unitsReturned=99_999), "returned_exceeds_sold"),
]
for nm, args, want in RULE_CASES:
    o = calc(*args)
    print(f"  {nm} → {o['rule']}")
    check(o["rule"] == want, nm)

print("== 字段错误 ==")
NCASES = [("n1", "quantitySold", "", "required"), ("n2", "unitPrice", "   ", "required"),
          ("n3", "quantitySold", "5000.5", "invalid"), ("n4", "unitCost", "-0", "invalid"),
          ("n5", "expectedReturnRate", "1e3", "invalid"), ("n6", "unitPrice", "1" * 21, "invalid"),
          ("n7", "revisedReturnRate", "100.01", "out_of_range"), ("n8", "quantitySold", "0", "out_of_range"),
          ("n9", "unitsReturned", "100000", "out_of_range"), ("n10", "unitPrice", "0", "out_of_range")]
for nm, f, tx, want in NCASES:
    got = field_issue(f, tx)
    print(f"  {nm} {f} = {tx!r} → {got}")
    check(got == want, nm)
for f, tx in (("unitsReturned", "0"), ("expectedReturnRate", "0"), ("revisedReturnRate", "0.00"),
              ("expectedReturnRate", "100"), ("revisedReturnRate", "0.01"), ("unitPrice", "9999.99"),
              ("unitCost", "0.01"), ("quantitySold", "99999"), ("quantitySold", " 05000 "), ("unitPrice", " 0500.5 ")):
    check(field_issue(f, tx) is None, f"有效 {f} {tx!r}")
for f, tx, want in (("unitsReturned", "5.0", "invalid"), ("unitsReturned", "-1", "invalid"),
                    ("unitCost", "0", "out_of_range"), ("unitCost", "10000", "out_of_range"),
                    ("quantitySold", "100000", "out_of_range"), ("expectedReturnRate", "20%", "invalid")):
    check(field_issue(f, tx) == want, f"{f} {tx!r} → {want}")
check(units_of("unitPrice", " 0500.5 ") == 50_050 and units_of("quantitySold", " 05000 ") == 5_000,
      "0500.5 = 500.50；05000 = 5,000")

print("== 宽度 ==")
w = calc(*yuan(MAX_UNITS, 9_999.99, 9_999.99, 100, 0, MAX_UNITS))
show("w", w)
full(w, "lower", "more",
     ("999,989,000.01", "999,989,000.01", "-999,989,000.01", "-999,989,000.01", "0.00", "0.00",
      "999,989,000.01", "999,989,000.01", "-999,989,000.01", "-999,989,000.01",
      "0.00", "0.00", "999,989,000.01", "999,989,000.01", "0.00", "0.00"))
BOUND = {"value": len("-999,989,000.01"), "unit": len("9,999.99"), "rate": len("100.00"), "count": len("99,999")}


def widths(o):
    sh = o["shown"]
    return dict(value=max(len(sh[k]) for k in TABLE), unit=max(len(sh["p"]), len(sh["c"])),
                rate=max(len(sh["r0"]), len(sh["r1"])), count=max(len(sh["n"]), len(sh["k"])))


print("  上界", BOUND, "w 实测", widths(w))
check(widths(w) == BOUND, "w 达到宽度上界 15 / 8 / 6 / 6")
sample_w = max(widths(o)["value"] for o in [s, *W_CASE.values()])
print("  样例与见证 a–h 表格值最宽", sample_w)
check(sample_w == 12, "样例与见证最宽 12 字符（2,000,000.00）")

print("== 舍入差上界 ==")
print("  负债与资产列：销售时 + 调整 与余额之差至多 0.01（r2）；余额 − 实际退货 与差额行之差至多 0.01（r3）；")
print("  收入与成本列：三行之和与累计之差至多 0.01（r1）；累计 = (销售 − 退货) × 单价，是整分，无舍入")

print("== 随机段（种子 94，4,000 组）==")
rng = random.Random(94)


def cnt(lo=1, hi=MAX_UNITS):
    return max(lo, min(hi, round(10 ** rng.uniform(0, 5))))


def unit():
    return rng.choice((50_000, 40_000, 1, MAX_UNIT_MONEY, max(1, min(MAX_UNIT_MONEY, round(10 ** rng.uniform(0, 6))))))


def rate():
    return rng.choice((0, P100, 2_000, 1_500, 2_500, rng.randint(0, P100), rng.randint(0, P100)))


counts, rules, bad = {}, {}, 0
gaps = {g: {} for g in ("gapF", "gapB", "gapS", "gapSC", "gapRev", "gapCost")}
for _ in range(4000):
    n = cnt()
    p, c = unit(), unit()
    r0 = rate()
    r1 = rng.choice((r0, rate(), rate()))
    exp_k = n * r1 // P100 if (n * r1) % P100 == 0 else rng.randint(0, n)
    k = rng.choice((0, n, exp_k, exp_k, rng.randint(0, n), rng.randint(0, n), min(MAX_UNITS, n + 1)))
    o = calc(n, p, c, r0, r1, k)
    if o["rule"]:
        rules[o["rule"]] = rules.get(o["rule"], 0) + 1
        continue
    key = (o["reestimate"], o["settlement"])
    counts[key] = counts.get(key, 0) + 1
    for g in gaps:
        gaps[g][o[g]] = gaps[g].get(o[g], 0) + 1
    wd = widths(o)
    if any(wd[x] > BOUND[x] for x in BOUND):
        bad += 1
for key in [(a, b) for a in REEST for b in SETTLE]:
    print(f"  reestimate={key[0]} settlement={key[1]}: {counts.get(key, 0)}")
for key in RULES:
    print(f"  阻断 {key}: {rules.get(key, 0)}")
for g, d in gaps.items():
    print(f"  {g} 显示差分布:", dict(sorted(d.items())))
print("  超出宽度上界（应为 0）:", bad)
check(bad == 0, "随机段宽度")
check(all(set(d) <= {-1, 0, 1} for d in gaps.values()), "随机段显示差 ≤ 0.01")
gap_summary = {g: dict(sorted(d.items())) for g, d in gaps.items()}
if RANDOM_COUNTS is not None:
    check(counts == RANDOM_COUNTS, "随机段论断计数")
    check(rules == RANDOM_RULES, "随机段规则计数")
    check(gap_summary == RANDOM_GAPS, "随机段显示差分布")
else:
    print("  LOCK counts", dict(sorted(counts.items())), "rules", rules, "gaps", gap_summary)

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "销售 {n} 件，单位售价 {p}，单位成本 {c}；销售时预计退货率 {r0}%，资产负债表日重估退货率 {r1}%；"
               "退货期满实际退货 {k} 件。",
         "en": "{n} units sold at {p}, unit cost {c}; return rate {r0}% at sale, {r1}% at the balance sheet date; "
               "{k} units returned."}
METHOD = {"zh": "销售时确认应付退货款 {F0}、应收退货成本 {B0}，确认收入 {Rev0}、成本 {Cost0}。",
          "en": "At sale: refund liability {F0}, return asset {B0}, revenue {Rev0}, cost {Cost0}."}
REESTIMATE = {
    ("zh", "lower"): "资产负债表日退货率由 {r0}% 下调为 {r1}%：应付退货款减少 {uaF}，增加收入；应收退货成本减少 {uaB}，增加成本。",
    ("zh", "unchanged"): "资产负债表日退货率仍为 {r1}%：应付退货款 {F1} 与应收退货成本 {B1} 不作调整。",
    ("zh", "higher"): "资产负债表日退货率由 {r0}% 上调为 {r1}%：应付退货款增加 {uaF}，冲减收入；应收退货成本增加 {uaB}，冲减成本。",
    ("en", "lower"): "The rate is revised down from {r0}% to {r1}%: the refund liability and return asset drop by {uaF} "
                     "and {uaB}, added to revenue and cost.",
    ("en", "unchanged"): "The rate stays at {r1}%: the refund liability {F1} and return asset {B1} are unchanged.",
    ("en", "higher"): "The rate is revised up from {r0}% to {r1}%: the refund liability and return asset grow by {uaF} "
                      "and {uaB}, taken off revenue and cost.",
}
SETTLEMENT = {
    ("zh", "fewer"): "实际退货 {k} 件，少于按 {r1}% 预计的数量：退还价款 {RP}，应付退货款余下的 {udR} 确认为收入；"
                     "收回商品成本 {RC}，应收退货成本余下的 {udC} 结转为成本。",
    ("zh", "asExpected"): "实际退货 {k} 件，与按 {r1}% 预计的数量相同：应付退货款 {F1} 正好用于退还价款，"
                          "应收退货成本 {B1} 正好转为收回的商品，收入与成本不再调整。",
    ("zh", "more"): "实际退货 {k} 件，多于按 {r1}% 预计的数量：退还价款 {RP} 超过应付退货款 {F1}，差额 {udR} 冲减收入；"
                    "收回商品成本 {RC} 超过应收退货成本 {B1}，差额 {udC} 冲减成本。",
    ("en", "fewer"): "Fewer than expected at {r1}% came back: after refunds of {RP}, the remaining liability "
                     "{udR} becomes revenue; after goods back at cost {RC}, the remaining asset {udC} becomes cost.",
    ("en", "asExpected"): "As many as expected at {r1}% came back: the liability {F1} covers the refunds and the "
                          "asset {B1} becomes the goods taken back; no further change.",
    ("en", "more"): "More than expected at {r1}% came back: refunds of {RP} exceed the liability {F1} by "
                    "{udR}, taken off revenue; goods back at cost {RC} exceed the asset {B1} by {udC}, taken off cost.",
}
CLOSE = {"zh": "退货期满累计确认收入 {Rev}、成本 {Cost}。",
         "en": "In total, revenue is {Rev} and cost {Cost}."}
TEACH = {
    "zh": ["附有销售退回条款的销售，按预期有权收取的对价确认收入，预计退回部分确认为应付退货款。",
           "预计退回商品的成本确认为应收退货成本，其余结转为营业成本。",
           "每个资产负债表日重估退货率，退货期满按实际退货结算，差额都调整收入与成本。"],
    "en": ["With a right of return, revenue is the consideration expected to be kept; expected refunds are a refund liability.",
           "The cost of goods expected back is a return asset; the rest goes to cost of sales.",
           "The rate is re-estimated at each balance sheet date and actual returns are settled at the end, each change going to revenue and cost."],
}
PRIN = {"zh": "会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
NEVER = ["分录", "一定", "保证", "应当", "建议", "可变对价", "期望值", "积分", "预计负债", "增值税", "坏账",
         "journal", "guarantee", "should", "recommend", "variable consideration", "expected value", "loyalty",
         "provision", "vat", "bad debt"]
COMBOS = [(a, b) for a in REEST for b in SETTLE]


def answer(lang, v, reestimate, settlement, teaching):
    sep = "" if lang == "zh" else " "
    body = [FACTS[lang].format(**v), METHOD[lang].format(**v), REESTIMATE[(lang, reestimate)].format(**v),
            SETTLEMENT[(lang, settlement)].format(**v), CLOSE[lang].format(**v)]
    text = OPEN[lang] + sep + sep.join(body)
    return text + ("\n\n" + PRIN[lang] if teaching else "")


AMT = "999,999,999.99"
widest = dict(n="99,999", p="9,999.99", c="9,999.99", r0="100.00", r1="100.00", k="99,999",
              F0=AMT, B0=AMT, F1=AMT, B1=AMT, uaF=AMT, uaB=AMT, RP=AMT, RC=AMT, udR=AMT, udC=AMT,
              Rev0=AMT, Cost0=AMT, Rev=AMT, Cost=AMT)
print("  各占位最宽：金额 14、单位售价与单位成本 8、退货率 6、数量 6 字符；论断句只引用不带符号的金额")
bounds = {}
for lang in ("zh", "en"):
    for te in (False, True):
        m = max((len(answer(lang, widest, a, b, te)), a, b) for a, b in COMBOS)
        bounds[(lang, te)] = m[0]
        print(f"  {lang}{' + 原理' if te else ''}: {m[0]}（最宽格 reestimate={m[1]} settlement={m[2]}）")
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
for name, o in (("样例", s), ("b", W_CASE["b"]), ("d", W_CASE["d"]), ("h", W_CASE["h"])):
    for lang in ("zh", "en"):
        text = answer(lang, o["shown"], o["reestimate"], o["settlement"], True)
        lens[(name, lang)] = len(text)
        print(f"== {name} 回答（{lang} + 原理，{len(text)} 字符）==")
        print(text)
if ANSWER_LENS is not None:
    check(lens == ANSWER_LENS, "样例与见证回答长度")
else:
    print("  LOCK lens", lens)
print("ALL MATCH" if ok and None not in (RANDOM_COUNTS, D990_BOUNDS, ANSWER_LENS) else "SOME MISMATCH")
