# FAMA-92 (D1347) FA-45 客户额外购买选择权（奖励积分）：按单独售价比例分摊交易价格，按兑换比例确认积分收入。
# PO 独立复算。只用标准库与 Fraction；金额以分（整数）计，兑换率以万分之一（0.01%）计，积分数为整数。
# 分摊额、累计收入与合同负债都保持精确（Fraction），每个显示值只在显示时半分远离零舍入一次
# （同 exact-decimal.ts:5 roundedUnits）。
from fractions import Fraction as Fr
import random

MAX_MONEY = 99_999_999_999      # 999,999,999.99 元，以分计
MAX_POINTS = 9_999_999          # 积分数上限（整数）
MAX_UNIT = 9_999                # 每积分单独售价 99.99 元，以分计
P100 = 10_000                   # 100.00%，以 0.01% 计
KEYS = ("contractPrice", "goodsStandalonePrice", "pointsGranted", "pointValue", "expectedRedemptionRate",
        "pointsRedeemed", "expectedTotalRedemption", "priorPointsRevenue")
RANGES = {"contractPrice": (1, MAX_MONEY), "goodsStandalonePrice": (1, MAX_MONEY),
          "pointsGranted": (1, MAX_POINTS), "pointValue": (1, MAX_UNIT), "expectedRedemptionRate": (1, P100),
          "pointsRedeemed": (0, MAX_POINTS), "expectedTotalRedemption": (1, MAX_POINTS),
          "priorPointsRevenue": (0, MAX_MONEY)}
WHOLE = ("pointsGranted", "pointsRedeemed", "expectedTotalRedemption")
RULES = ("expected_exceeds_granted", "redeemed_exceeds_expected", "prior_exceeds_cumulative")
ALLOC = ("discounted", "atStandalone", "premium")
REDEEM = ("none", "partial", "complete")
# 首次运行后锁定（随机段计数、显示差分布、D990 四格上界、样例与见证回答长度）
RANDOM_COUNTS = {("discounted", "none"): 281, ("discounted", "partial"): 364, ("discounted", "complete"): 232,
                 ("atStandalone", "none"): 46, ("atStandalone", "partial"): 66, ("atStandalone", "complete"): 57,
                 ("premium", "none"): 217, ("premium", "partial"): 313, ("premium", "complete"): 173}
RANDOM_RULES = {"expected_exceeds_granted": 999, "redeemed_exceeds_expected": 582, "prior_exceeds_cumulative": 670}
RANDOM_GAPS = ({0: 1749}, {0: 1749}, {-1: 44, 0: 1654, 1: 51})
D990_BOUNDS = {("zh", False): 413, ("zh", True): 546, ("en", False): 717, ("en", True): 1167}
ANSWER_LENS = {("样例", "zh"): 462, ("样例", "en"): 1081, ("t", "zh"): 466, ("t", "en"): 1085,
               ("c", "zh"): 459, ("c", "en"): 1074, ("h", "zh"): 452, ("h", "en"): 1099}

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
    s = "-" if units < 0 else ""
    units = abs(units)
    return f"{s}{units // 100:,}.{units % 100:02d}"

def money(cents_fr):
    return grp(rnd(cents_fr))

def whole(n):
    return f"{n:,}"

# ---------- 字段规则（照 MA-40：去空白、≤ 20 字符、无符号；金额与比率至多 2 位小数，积分数为整数；范围含下界） ----------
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
def calc(P, Sg, N, u, r, R, E, Q):
    """P、Sg、Q、u 以分；r 以 0.01%；N、R、E 为整数积分。"""
    o = dict(inp=(P, Sg, N, u, r, R, E, Q), rule=None)
    if E > N:
        o["rule"] = "expected_exceeds_granted"
        return o
    if R > E:
        o["rule"] = "redeemed_exceeds_expected"
        return o
    Sp = Fr(N * u * r, P100)            # 积分的单独售价（分，精确）
    S = Sg + Sp                         # 单独售价之和
    G = Fr(P) * Sg / S                  # 分摊至商品
    A = Fr(P) * Sp / S                  # 分摊至积分
    C = A * R / E                       # 累计应确认的积分收入
    if Q > C:                           # 以前期间已确认额超过精确的累计额：本页不处理冲回
        o["rule"] = "prior_exceeds_cumulative"
        return o
    I = C - Q                           # 本期确认的积分收入（I ≥ 0 且 Q 为整分，故 rnd(I) = rnd(C) − Q）
    L = A - C                           # 合同负债期末余额
    check(G + A == P and I >= 0 and L >= 0 and C <= A, "分摊与确认口径")
    check(rnd(I) == rnd(C) - Q, "本期收入 = 显示的累计额 − 以前期间")
    o.update(Sp=Sp, S=S, G=G, A=A, C=C, I=I, L=L,
             allocation="discounted" if P < S else "premium" if P > S else "atStandalone",
             redemption="none" if R == 0 else "complete" if R == E else "partial")
    gr, pr = Fr(Sg * P100) / S, Sp * P100 / S     # 分摊比例（0.01%）
    sh = dict(P=grp(P), Sg=grp(Sg), N=whole(N), u=grp(u), r=grp(r), R=whole(R), E=whole(E), Q=grp(Q),
              Sp=money(Sp), S=money(S), G=money(G), A=money(A), gr=grp(rnd(gr)), pr=grp(rnd(pr)),
              C=money(C), I=money(I), L=money(L))
    o["shown"] = sh
    o["gapP"] = rnd(G) + rnd(A) - P                 # 分摊表两行之和 − 合计行（分）
    o["gapR"] = rnd(gr) + rnd(pr) - P100            # 两行比例之和 − 100.00
    o["gapL"] = rnd(A) - rnd(C) - rnd(L)            # 分摊至积分 − 累计收入 − 显示的合同负债
    return o

def yuan(P, Sg, N, u, r, R, E, Q):
    c = lambda x: round(x * 100)
    return [c(P), c(Sg), N, c(u), c(r), R, E, c(Q)]

SAMPLE = dict(contractPrice=100_000, goodsStandalonePrice=100_000, pointsGranted=10_000, pointValue=1,
              expectedRedemptionRate=95, pointsRedeemed=4_500, expectedTotalRedemption=9_500, priorPointsRevenue=0)

def var(base=SAMPLE, **kw):
    d = dict(base, **kw)
    return yuan(*(d[k] for k in KEYS))

def show(name, o):
    if o["rule"]:
        print(f"  {name}: 阻断 {o['rule']}")
        return
    sh = o["shown"]
    print(f"  {name}: 积分单独售价 {sh['Sp']}，合计 {sh['S']}；商品 {sh['G']}（{sh['gr']}%），积分 {sh['A']}（{sh['pr']}%）；"
          f"累计 {sh['C']}，以前 {sh['Q']}，本期 {sh['I']}，合同负债 {sh['L']}；{o['allocation']} / {o['redemption']}")

TABLE = ("Sp", "S", "G", "A", "gr", "pr", "C", "I", "L")

def is_(o, allocation, redemption, **shown):
    check(o["rule"] is None, f"未阻断 {o['inp']}")
    if o["rule"]:
        return
    check((o["allocation"], o["redemption"]) == (allocation, redemption),
          f"论断 {o['inp']}: {o['allocation']}/{o['redemption']}")
    for k, want in shown.items():
        check(o["shown"][k] == want, f"{o['inp']} {k}: {o['shown'][k]} != {want}")

def full(o, allocation, redemption, vals):
    """逐值断言分摊表与摘要表的全部 9 个计算值（Sp S G A gr pr C I L）与两个论断。"""
    check(len(vals) == len(TABLE), "逐值断言须给全 9 个值")
    is_(o, allocation, redemption, **dict(zip(TABLE, vals)))

print("== 样例 FA-45 ==")
s = calc(*var())
show("样例", s)
full(s, "discounted", "partial",
     ("9,500.00", "109,500.00", "91,324.20", "8,675.80", "91.32", "8.68", "4,109.59", "4,109.59", "4,566.21"))
check(s["Sp"] == 950_000 and s["S"] == 10_950_000, "样例积分单独售价 9,500 与合计 109,500 精确")
check((s["gapP"], s["gapR"], s["gapL"]) == (0, 0, 0), "样例各表相加无舍入差")
print("  精确值：商品", float(s["G"] / 100), "积分", float(s["A"] / 100), "累计", float(s["C"] / 100), "负债", float(s["L"] / 100))

print("== 第二期（教材式续题：期末累计兑换 8,500，预计兑换总数改为 9,700，以前期间已确认 4,109.59）==")
t = calc(*var(pointsRedeemed=8_500, expectedTotalRedemption=9_700, priorPointsRevenue=4_109.59))
show("t", t)
full(t, "discounted", "partial",
     ("9,500.00", "109,500.00", "91,324.20", "8,675.80", "91.32", "8.68", "7,602.50", "3,492.91", "1,073.29"))

print("== 论断见证（3 × 3 个组合，样例为 discounted / partial；只改所列字段）==")
CASES = {
    "a": (dict(pointsRedeemed=0), ("discounted", "none"),
          ("9,500.00", "109,500.00", "91,324.20", "8,675.80", "91.32", "8.68", "0.00", "0.00", "8,675.80")),
    "b": (dict(pointsRedeemed=9_500), ("discounted", "complete"),
          ("9,500.00", "109,500.00", "91,324.20", "8,675.80", "91.32", "8.68", "8,675.80", "8,675.80", "0.00")),
    "c": (dict(contractPrice=109_500), ("atStandalone", "partial"),
          ("9,500.00", "109,500.00", "100,000.00", "9,500.00", "91.32", "8.68", "4,500.00", "4,500.00", "5,000.00")),
    "d": (dict(contractPrice=109_500, pointsRedeemed=0), ("atStandalone", "none"),
          ("9,500.00", "109,500.00", "100,000.00", "9,500.00", "91.32", "8.68", "0.00", "0.00", "9,500.00")),
    "e": (dict(contractPrice=109_500, pointsRedeemed=9_500), ("atStandalone", "complete"),
          ("9,500.00", "109,500.00", "100,000.00", "9,500.00", "91.32", "8.68", "9,500.00", "9,500.00", "0.00")),
    "f": (dict(contractPrice=120_000), ("premium", "partial"),
          ("9,500.00", "109,500.00", "109,589.04", "10,410.96", "91.32", "8.68", "4,931.51", "4,931.51", "5,479.45")),
    "g": (dict(contractPrice=120_000, pointsRedeemed=0), ("premium", "none"),
          ("9,500.00", "109,500.00", "109,589.04", "10,410.96", "91.32", "8.68", "0.00", "0.00", "10,410.96")),
    "h": (dict(contractPrice=120_000, pointsRedeemed=9_500), ("premium", "complete"),
          ("9,500.00", "109,500.00", "109,589.04", "10,410.96", "91.32", "8.68", "10,410.96", "10,410.96", "0.00")),
}
W_CASE = {}
for name, (kw, (al, rd), vals) in CASES.items():
    o = calc(*var(**kw))
    show(name, o)
    full(o, al, rd, vals)
    W_CASE[name] = o
REACH = {(o["allocation"], o["redemption"]) for o in [s, *W_CASE.values()]}
check(len(REACH) == 9, "9 个组合各有见证")
check(W_CASE["c"]["G"] == 10_000_000 and W_CASE["c"]["A"] == 950_000, "c：合同价款等于单独售价之和时各分得其单独售价")

print("== 对照用例（边界与舍入）==")
q = calc(*var(contractPrice=109_500, priorPointsRevenue=4_500))
show("q（以前期间已确认额恰等于精确累计额 4,500.00）", q)
full(q, "atStandalone", "partial",
     ("9,500.00", "109,500.00", "100,000.00", "9,500.00", "91.32", "8.68", "4,500.00", "0.00", "5,000.00"))
check(q["C"] == 450_000 and q["I"] == 0, "q：精确累计额 = 以前期间，本期 0")
r1 = calc(*var(contractPrice=0.01, goodsStandalonePrice=9_500))
show("r1（两行各 0.005 → 0.01；合同负债 0.00）", r1)
full(r1, "discounted", "partial", ("9,500.00", "19,000.00", "0.01", "0.01", "50.00", "50.00", "0.00", "0.00", "0.00"))
check((r1["gapP"], r1["gapR"], r1["gapL"]) == (1, 0, 1), "r1：分摊两行之和 0.02 比合同价款 0.01 多 0.01；0.01 − 0.00 比负债 0.00 多 0.01")
r2 = calc(*var(goodsStandalonePrice=12_345, pointsGranted=87_655, expectedRedemptionRate=100))
show("r2（比例 12.345% 与 87.655% 各进位，合计 100.01）", r2)
full(r2, "atStandalone", "partial",
     ("87,655.00", "100,000.00", "12,345.00", "87,655.00", "12.35", "87.66", "41,520.79", "41,520.79", "46,134.21"))
check((r2["gapP"], r2["gapR"], r2["gapL"]) == (0, 1, 0), "r2：比例两行之和 100.01")
ub = calc(*var(pointValue=0.01, expectedRedemptionRate=0.01))
show("u（下界：10,000 × 0.01 × 0.01% = 0.01）", ub)
full(ub, "discounted", "partial",
     ("0.01", "100,000.01", "99,999.99", "0.01", "100.00", "0.00", "0.00", "0.00", "0.01"))
check(ub["Sp"] == 1 and ub["A"] < 1 and ub["gapR"] == 0, "u：积分单独售价 0.01，精确分摊额 0.0099… 显示 0.01，比例 0.00")

print("== 整组规则（依次判定）==")
print("  1 expected_exceeds_granted：期末预计兑换积分总数 > 授予积分数")
print("  2 redeemed_exceeds_expected：截至期末累计已兑换积分 > 期末预计兑换积分总数")
print("  3 prior_exceeds_cumulative：以前期间已确认的积分收入 > 显示的累计应确认积分收入（本页不处理冲回）")
RULE_CASES = [
    ("x1（预计兑换 10,001 > 授予 10,000）", var(expectedTotalRedemption=10_001), "expected_exceeds_granted"),
    ("x1′（预计兑换 10,000 = 授予）", var(expectedTotalRedemption=10_000), None),
    ("x2（已兑换 9,501 > 预计 9,500）", var(pointsRedeemed=9_501), "redeemed_exceeds_expected"),
    ("x3（以前期间 4,109.59 > 精确累计 4,109.589…，等于显示的累计额也阻断）", var(priorPointsRevenue=4_109.59),
     "prior_exceeds_cumulative"),
    ("x3′（以前期间 4,109.58 < 精确累计）", var(priorPointsRevenue=4_109.58), None),
    ("x3″（尚无兑换，以前期间 0.01）", var(pointsRedeemed=0, priorPointsRevenue=0.01), "prior_exceeds_cumulative"),
    ("q′（同 q，以前期间 4,500.01）", var(contractPrice=109_500, priorPointsRevenue=4_500.01), "prior_exceeds_cumulative"),
    ("x1+x2（预计 10,001、已兑换 10,002，只报第一条）",
     var(expectedTotalRedemption=10_001, pointsRedeemed=10_002), "expected_exceeds_granted"),
    ("x2+x3（已兑换 9,501、以前期间 999,999，只报第二条）",
     var(pointsRedeemed=9_501, priorPointsRevenue=999_999), "redeemed_exceeds_expected"),
]
for nm, args, want in RULE_CASES:
    o = calc(*args)
    print(f"  {nm} → {o['rule']}")
    check(o["rule"] == want, nm)
x1b = calc(*var(expectedTotalRedemption=10_000))
show("x1′", x1b)
full(x1b, "discounted", "partial",
     ("9,500.00", "109,500.00", "91,324.20", "8,675.80", "91.32", "8.68", "3,904.11", "3,904.11", "4,771.69"))
x3b = calc(*var(priorPointsRevenue=4_109.58))
show("x3′", x3b)
full(x3b, "discounted", "partial",
     ("9,500.00", "109,500.00", "91,324.20", "8,675.80", "91.32", "8.68", "4,109.59", "0.01", "4,566.21"))

print("== 字段错误 ==")
NCASES = [("n1", "contractPrice", "", "required"), ("n2", "goodsStandalonePrice", "   ", "required"),
          ("n3", "pointsGranted", "10000.5", "invalid"), ("n4", "pointValue", "-0", "invalid"),
          ("n5", "expectedRedemptionRate", "1e3", "invalid"), ("n6", "contractPrice", "1" * 21, "invalid"),
          ("n7", "expectedRedemptionRate", "100.01", "out_of_range"), ("n8", "expectedTotalRedemption", "0", "out_of_range"),
          ("n9", "pointsGranted", "10000000", "out_of_range"), ("n10", "pointValue", "0", "out_of_range")]
for nm, f, tx, want in NCASES:
    got = field_issue(f, tx)
    print(f"  {nm} {f} = {tx!r} → {got}")
    check(got == want, nm)
for f, tx in (("pointsRedeemed", "0"), ("priorPointsRevenue", "0"), ("expectedRedemptionRate", "100"),
              ("expectedRedemptionRate", "0.01"), ("pointValue", "99.99"), ("contractPrice", "999999999.99"),
              ("pointsGranted", "9999999"), ("pointsGranted", " 010000 "), ("contractPrice", " 0100000.5 ")):
    check(field_issue(f, tx) is None, f"有效 {f} {tx!r}")
for f, tx, want in (("pointsGranted", "5.0", "invalid"), ("pointsRedeemed", "-1", "invalid"),
                    ("contractPrice", "0", "out_of_range"), ("pointValue", "100", "out_of_range"),
                    ("priorPointsRevenue", "1000000000", "out_of_range"), ("expectedRedemptionRate", "95%", "invalid")):
    check(field_issue(f, tx) == want, f"{f} {tx!r} → {want}")
check(units_of("contractPrice", " 0100000.5 ") == 10_000_050 and units_of("pointsGranted", " 010000 ") == 10_000,
      "0100000.5 = 100,000.50；010000 = 10,000")

print("== 宽度 ==")
w = calc(*yuan(999_999_999.99, 999_999_999.99, MAX_POINTS, 99.99, 100, MAX_POINTS, MAX_POINTS, 0))
show("w", w)
full(w, "discounted", "complete",
     ("999,899,900.01", "1,999,899,900.00", "500,025,026.24", "499,974,973.75", "50.00", "50.00",
      "499,974,973.75", "499,974,973.75", "0.00"))
BOUND = {"money": len("1,999,899,900.00"), "amount": len("999,999,999.99"), "ratio": len("100.00"),
         "points": len("9,999,999")}
def widths(o):
    sh = o["shown"]
    return dict(money=len(sh["S"]),
                amount=max(len(sh[k]) for k in ("P", "Sg", "Q", "Sp", "G", "A", "C", "I", "L")),
                ratio=max(len(sh[k]) for k in ("gr", "pr", "r")),
                points=max(len(sh[k]) for k in ("N", "R", "E")))
print("  上界", BOUND, "w 实测", dict(widths(w), ratio=6))
check(widths(w)["money"] == 16 and widths(w)["amount"] == 14 and widths(w)["points"] == 9, "w 达到宽度上界 16 / 14 / 9")
sample_w = max(max(widths(o)["money"], widths(o)["amount"]) for o in [s, t, *W_CASE.values()])
print("  样例、t 与见证金额最宽", sample_w)
check(sample_w == 10, "样例、t 与见证最宽 10 字符")

print("== 舍入差上界 ==")
print("  分摊表两行各舍入一次，精确和等于合同价款，只在两行都恰为半分时多 0.01（r1）；比例同理（r2）；")
print("  合同负债由精确值舍入，与“分摊至积分 − 累计收入”的显示值之差至多 0.01（r1）；本期收入 = 显示的累计额 − 以前期间，无差")

print("== 随机段（种子 92，4,000 组）==")
rng = random.Random(92)
def amt(lo=1):
    return max(lo, min(MAX_MONEY, round(10 ** rng.uniform(0, 11))))
def pts(lo=1, hi=MAX_POINTS):
    return max(lo, min(hi, round(10 ** rng.uniform(0, 7))))
counts, rules, bad, gp, gr_, gl = {}, {}, 0, {}, {}, {}
for _ in range(4000):
    Sg = amt()
    N = pts()
    u = rng.choice((100, 50, 1, MAX_UNIT, rng.randint(1, MAX_UNIT)))
    r = rng.choice((P100, 9_500, 8_000, rng.randint(1, P100)))
    E = rng.choice((N, rng.randint(1, N), rng.randint(1, N), N + 1 if N < MAX_POINTS else N))
    R = rng.choice((0, E, rng.randint(0, E), rng.randint(0, E), min(MAX_POINTS, E + 1)))
    Sp = Fr(N * u * r, P100)
    S = Sg + Sp
    P = rng.choice((amt(), amt(), int(S) if S.denominator == 1 else rnd(S), rnd(S) + 1, max(1, rnd(S) - 1)))
    P = max(1, min(MAX_MONEY, P))
    o0 = calc(P, Sg, N, u, r, R, E, 0)
    Cs = rnd(o0["C"]) if o0["rule"] is None else 0
    Q = rng.choice((0, 0, Cs, Cs + 1, rng.randint(0, Cs) if Cs else 0))
    o = calc(P, Sg, N, u, r, R, E, Q)
    if o["rule"]:
        rules[o["rule"]] = rules.get(o["rule"], 0) + 1
        continue
    key = (o["allocation"], o["redemption"])
    counts[key] = counts.get(key, 0) + 1
    gp[o["gapP"]] = gp.get(o["gapP"], 0) + 1
    gr_[o["gapR"]] = gr_.get(o["gapR"], 0) + 1
    gl[o["gapL"]] = gl.get(o["gapL"], 0) + 1
    wd = widths(o)
    if wd["money"] > BOUND["money"] or wd["amount"] > BOUND["amount"] or wd["points"] > BOUND["points"] \
            or wd["ratio"] > BOUND["ratio"]:
        bad += 1
for key in [(a, b) for a in ALLOC for b in REDEEM]:
    print(f"  allocation={key[0]} redemption={key[1]}: {counts.get(key, 0)}")
for key in RULES:
    print(f"  阻断 {key}: {rules.get(key, 0)}")
print("  分摊表显示差分布:", dict(sorted(gp.items())))
print("  比例显示差分布:", dict(sorted(gr_.items())))
print("  合同负债显示差分布:", dict(sorted(gl.items())))
print("  超出宽度上界（应为 0）:", bad)
check(bad == 0, "随机段宽度")
check(set(gp) <= {0, 1} and set(gr_) <= {0, 1} and set(gl) <= {-1, 0, 1}, "随机段显示差 ≤ 0.01")
check(counts == RANDOM_COUNTS, "随机段论断计数")
check(rules == RANDOM_RULES, "随机段规则计数")
check((gp, gr_, gl) == RANDOM_GAPS, "随机段显示差分布")

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "合同价款 {P}；商品单独售价 {Sg}；授予积分 {N} 分，每分单独售价 {u}，预计兑换率 {r}%；"
               "截至期末已兑换 {R} 分，预计兑换总数 {E} 分；以前期间已确认积分收入 {Q}。",
         "en": "Contract price {P}; goods stand-alone price {Sg}; {N} points granted at {u} each, expected redemption {r}%; "
               "{R} redeemed of {E} expected in total; points revenue recognised before {Q}."}
METHOD = {"zh": "积分的单独售价为 {Sp}。", "en": "The points' stand-alone price is {Sp}."}
ALLOCATION = {
    ("zh", "discounted"): "合同价款 {P} 低于商品与积分的单独售价之和 {S}，折扣按单独售价比例分摊：商品分得 {G}，积分分得 {A}。",
    ("zh", "atStandalone"): "合同价款 {P} 等于商品与积分的单独售价之和 {S}：商品分得 {G}，积分分得 {A}，各为其单独售价。",
    ("zh", "premium"): "合同价款 {P} 高于商品与积分的单独售价之和 {S}，溢价按单独售价比例分摊：商品分得 {G}，积分分得 {A}。",
    ("en", "discounted"): "The contract price {P} is below the total stand-alone price {S}, so the discount is shared in proportion: goods get {G}, points get {A}.",
    ("en", "atStandalone"): "The contract price {P} equals the total stand-alone price {S}: goods get {G} and points get {A}, each its own stand-alone price.",
    ("en", "premium"): "The contract price {P} exceeds the total stand-alone price {S}, so the premium is shared in proportion: goods get {G}, points get {A}.",
}
REDEMPTION = {
    ("zh", "none"): "截至期末尚无积分兑换：本期不确认积分收入，分摊至积分的 {A} 全部留在合同负债中。",
    ("zh", "partial"): "按已兑换 {R} 分占预计兑换总数 {E} 分的比例确认收入：累计 {C}，本期 {I}，合同负债余额 {L}。",
    ("zh", "complete"): "预计兑换的积分已全部兑换：分摊至积分的 {A} 全部确认为收入，本期 {I}，合同负债余额 0.00。",
    ("en", "none"): "No points have been redeemed: no points revenue this period, and all {A} allocated to the points stays a contract liability.",
    ("en", "partial"): "Revenue follows {R} redeemed of {E} expected points: {C} to date, {I} this period, and a contract liability of {L}.",
    ("en", "complete"): "All expected points have been redeemed: the {A} allocated to the points is all revenue, {I} this period, and the contract liability is 0.00.",
}
TEACH = {
    "zh": ["授予客户的奖励积分向客户提供了一项重大权利，构成单项履约义务。",
           "交易价格按商品与积分单独售价的相对比例分摊；积分的单独售价考虑了预计兑换的可能性。",
           "分摊至积分的金额先确认为合同负债，在积分兑换时按已兑换积分占预计兑换总数的比例确认收入。"],
    "en": ["Loyalty points give the customer a material right, which is a separate performance obligation.",
           "The transaction price is allocated by the relative stand-alone prices of the goods and the points; the points' price reflects the likelihood of redemption.",
           "The amount allocated to the points is a contract liability, recognised as revenue in proportion to the points redeemed over the total expected redemptions."],
}
PRIN = {"zh": "会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
NEVER = ["分录", "一定", "保证", "应当", "建议", "可变对价", "期望值", "退货",
         "journal", "guarantee", "should", "recommend", "variable consideration", "expected value", "refund"]
COMBOS = [(a, b) for a in ALLOC for b in REDEEM]
def answer(lang, v, allocation, redemption, teaching):
    sep = "" if lang == "zh" else " "
    body = [FACTS[lang].format(**v), METHOD[lang].format(**v), ALLOCATION[(lang, allocation)].format(**v),
            REDEMPTION[(lang, redemption)].format(**v)]
    text = OPEN[lang] + sep + sep.join(body)
    return text + ("\n\n" + PRIN[lang] if teaching else "")
AMT = "999,999,999.99"
PTS = "9,999,999"
widest = dict(P=AMT, Sg=AMT, N=PTS, u="99.99", r="100.00", R=PTS, E=PTS, Q=AMT, Sp=AMT, S="1,999,899,900.00",
              G=AMT, A=AMT, C=AMT, I=AMT, L=AMT)
print("  各占位最宽：金额 14、单独售价之和 16、积分数 9、每分单独售价 5、兑换率 6 字符")
bounds = {}
for lang in ("zh", "en"):
    for te in (False, True):
        m = max((len(answer(lang, widest, a, b, te)), a, b) for a, b in COMBOS)
        bounds[(lang, te)] = m[0]
        print(f"  {lang}{' + 原理' if te else ''}: {m[0]}（最宽格 allocation={m[1]} redemption={m[2]}）")
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
check(bounds == D990_BOUNDS, "D990 四格上界")
hits_total = 0
for lang in ("zh", "en"):
    for a, b in COMBOS:
        for v in (widest, s["shown"]):
            text = answer(lang, v, a, b, True).lower()
            hits = [x for x in NEVER if x.lower() in text]
            hits_total += len(hits)
            check(not hits, f"NEVER {lang} {a} {b} {hits}")
print(f"  NEVER 清单（{len(NEVER)} 项）在 {len(COMBOS)} 个组合 × 中英 × 回答全文（开头句、事实句、方法句、两句论断与原理段）中 {hits_total} 处")
lens = {}
for name, o in (("样例", s), ("t", t), ("c", W_CASE["c"]), ("h", W_CASE["h"])):
    for lang in ("zh", "en"):
        text = answer(lang, o["shown"], o["allocation"], o["redemption"], True)
        lens[(name, lang)] = len(text)
        print(f"== {name} 回答（{lang} + 原理，{len(text)} 字符）==")
        print(text)
check(lens == ANSWER_LENS, "样例与见证回答长度")
print("ALL MATCH" if ok else "SOME MISMATCH")
