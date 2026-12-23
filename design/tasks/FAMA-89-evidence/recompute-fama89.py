# FAMA-89 (D1337) MA-41 管理用财务报表分析（改进的杜邦分析体系）与连环替代法。PO 独立复算。
# 只用标准库与 Fraction；金额为分（整数）。比率一律精确（Fraction），每个显示值只在显示时半分远离零舍入一次：
# 百分比到 0.01%（万分之一），周转次数与净财务杠杆到 0.01，金额到分。
from fractions import Fraction as Fr
import random

MAX = 99_999_999_999            # 999,999,999.99 元，以分计（同 MA-29 funding-need-forecast-fields.ts:9）
HUNDRED = 100                   # 周转次数、净财务杠杆的上限（次 / 倍）
YEARS = ("prior", "current")
FIELDS = ("Revenue", "OperatingProfit", "Interest", "NetOperatingAssets", "NetDebt")
KEYS = [y + f for y in YEARS for f in FIELDS]
LOWER = {"Revenue": 1, "OperatingProfit": 0, "Interest": 0, "NetOperatingAssets": 1, "NetDebt": 1}
RULES = ("equity_not_positive", "rate_over_hundred", "times_over_hundred")
DRIVERS = ("operating", "interestRate", "leverage")

ok = True

def rnd(q):
    """Fraction 半分远离零到整数（同 exact-decimal.ts:5 roundedUnits）。"""
    s = -1 if q < 0 else 1
    q = abs(Fr(q))
    n = q.numerator // q.denominator
    if 2 * (q - n) >= 1:
        n += 1
    return s * n

def grp(units, places=2):
    """整数个 10^-places -> 带千分位的文本（页面经 page-text.ts:24 decimalText 分组）。"""
    s = "-" if units < 0 else ""
    units = abs(units)
    d = 10 ** places
    return f"{s}{units // d:,}" + (f".{units % d:0{places}d}" if places else "")

def pct_u(x):
    return rnd(x * 10_000)       # 0.01% 为单位

def times_u(x):
    return rnd(x * 100)          # 0.01 为单位

def check(cond, m):
    global ok
    if not cond:
        ok = False
        print("MISMATCH:", m)

# ---------- 字段规则（同 MA-40：去空白、≤ 20 字符、无符号、最多 2 位小数、范围） ----------
def base_name(name):
    return name[len("current"):] if name.startswith("current") else name[len("prior"):]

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
    return "out_of_range" if cents < LOWER[base_name(name)] or cents > MAX else None

def cents_of(text):
    head, dot, tail = text.strip().partition(".")
    return int(head) * 100 + (int(tail.ljust(2, "0")) if dot else 0)

# ---------- 计算 ----------
def year(S, P, I, A, D):
    """一年的五个输入（分）-> 精确比率。"""
    E = A - D
    return dict(S=S, P=P, I=I, A=A, D=D, E=E, N=P - I, pm=Fr(P, S), at=Fr(S, A), R=Fr(P, A), i=Fr(I, D),
                L=Fr(D, E) if E > 0 else None)

def rule_of(y0, y1):
    """整组规则，依次判定；返回第一条或 None。"""
    if any(y["A"] <= y["D"] for y in (y0, y1)):
        return "equity_not_positive"
    if any(y["P"] > y["S"] or y["I"] > y["D"] for y in (y0, y1)):
        return "rate_over_hundred"
    if any(y["S"] > HUNDRED * y["A"] or y["D"] > HUNDRED * y["E"] for y in (y0, y1)):
        return "times_over_hundred"
    return None

def sign(x):
    return "positive" if x > 0 else "negative" if x < 0 else "zero"

def calc(*vals):
    """vals：上年 S P I A D，本年 S P I A D（分）。"""
    y0, y1 = year(*vals[:5]), year(*vals[5:])
    o = dict(inp=vals, y0=y0, y1=y1, rule=rule_of(y0, y1))
    if o["rule"]:
        return o
    for y in (y0, y1):
        y["spread"] = y["R"] - y["i"]
        y["contrib"] = y["spread"] * y["L"]
        y["roe"] = y["R"] + y["contrib"]
        check(y["roe"] == Fr(y["N"], y["E"]), f"ROE = 净利润 ÷ 股东权益 {vals}")
        check(y["R"] == y["pm"] * y["at"], f"RNOA = 净利率 × 周转次数 {vals}")
    R0, i0, L0 = y0["R"], y0["i"], y0["L"]
    R1, i1, L1 = y1["R"], y1["i"], y1["L"]
    F0 = y0["roe"]
    F1 = R1 + (R1 - i0) * L0
    F2 = R1 + (R1 - i1) * L0
    F3 = R1 + (R1 - i1) * L1
    check(F3 == y1["roe"], "末次替代 = 本年 ROE")
    e = {"operating": F1 - F0, "interestRate": F2 - F1, "leverage": F3 - F2}
    d = F3 - F0
    check(sum(e.values()) == d, "三项影响之和 = 变动")
    check(e["operating"] == (R1 - R0) * (1 + L0), "e1 闭式")
    check(e["interestRate"] == -(i1 - i0) * L0, "e2 闭式")
    check(e["leverage"] == (R1 - i1) * (L1 - L0), "e3 闭式")
    size = {k: abs(v) for k, v in e.items()}
    top = max(size.values())
    leaders = [k for k in DRIVERS if size[k] == top]
    o.update(F=(F0, F1, F2, F3), e=e, d=d, spread=sign(y1["spread"]),
             driver=leaders[0] if len(leaders) == 1 else "tie")
    sh = {}
    for tag, y in (("0", y0), ("1", y1)):
        for k in ("S", "P", "I", "A", "D", "E", "N"):
            sh[k + tag] = grp(y[k])
        for k in ("pm", "R", "i", "spread", "contrib", "roe"):
            sh[{"spread": "s", "contrib": "c"}.get(k, k) + tag] = grp(pct_u(y[k]))
        sh["at" + tag], sh["L" + tag] = grp(times_u(y["at"])), grp(times_u(y["L"]))
    sh["F1"], sh["F2"] = grp(pct_u(F1)), grp(pct_u(F2))
    sh["e1"], sh["e2"], sh["e3"] = (grp(pct_u(e[k])) for k in DRIVERS)
    sh["d"] = grp(pct_u(d))
    o["shown"] = sh
    o["gap"] = sum(pct_u(e[k]) for k in DRIVERS) - pct_u(d)
    o["ygap"] = [pct_u(y["R"]) + pct_u(y["contrib"]) - pct_u(y["roe"]) for y in (y0, y1)]
    return o

def yuan(*xs):
    return tuple(round(x * 100) for x in xs)

def var(base, **kw):
    v = list(base)
    for k, x in kw.items():
        v[KEYS.index(k)] = round(x * 100)
    return tuple(v)

def show(name, o):
    print(f"{name}: " + " ".join(grp(x) for x in o["inp"][:5]) + " | " + " ".join(grp(x) for x in o["inp"][5:]))
    if o["rule"]:
        print(f"    阻断 {o['rule']}")
        return
    s = o["shown"]
    for tag, lab in (("0", "上年"), ("1", "本年")):
        print(f"    {lab}: 股东权益 {s['E' + tag]} 净利润 {s['N' + tag]} | 净利率 {s['pm' + tag]}% 周转 {s['at' + tag]} "
              f"RNOA {s['R' + tag]}% 利息率 {s['i' + tag]}% 差异率 {s['s' + tag]}% 杠杆 {s['L' + tag]} "
              f"贡献率 {s['c' + tag]}% ROE {s['roe' + tag]}%")
    print(f"    替代：{s['roe0']}% → {s['F1']}% → {s['F2']}% → {s['roe1']}%；影响 {s['e1']} / {s['e2']} / {s['e3']}，"
          f"变动 {s['d']}（显示差 {o['gap']}）| spread={o['spread']} mainDriver={o['driver']}")

def is_(o, spread, driver, **shown):
    check(o["rule"] is None, "未阻断")
    if o["rule"]:
        return
    check((o["spread"], o["driver"]) == (spread, driver), f"论断 {o['spread']} {o['driver']} ≠ {spread} {driver}")
    for k, v in shown.items():
        check(o["shown"][k] == v, f"{k} = {o['shown'][k]} ≠ {v}")

# ---------- 样例 ----------
SAMPLE = yuan(6_000_000, 360_000, 48_000, 2_400_000, 800_000, 7_560_000, 378_000, 84_000, 2_700_000, 1_200_000)
s = calc(*SAMPLE)
print("== 样例 MA-41（上年 营业收入 6,000,000 税后经营净利润 360,000 税后利息费用 48,000 净经营资产 2,400,000 净负债 800,000；"
      "本年 7,560,000 / 378,000 / 84,000 / 2,700,000 / 1,200,000）==")
show("样例", s)
is_(s, "positive", "leverage", E0="1,600,000.00", N0="312,000.00", E1="1,500,000.00", N1="294,000.00",
    pm0="6.00", at0="2.50", R0="15.00", i0="6.00", s0="9.00", L0="0.50", c0="4.50", roe0="19.50",
    pm1="5.00", at1="2.80", R1="14.00", i1="7.00", s1="7.00", L1="0.80", c1="5.60", roe1="19.60",
    F1="18.00", F2="17.50", e1="-1.50", e2="-0.50", e3="2.10", d="0.10")
check(s["gap"] == 0 and s["ygap"] == [0, 0], "样例全部精确到两位，没有舍入差")
check(s["F"] == (Fr(39, 200), Fr(18, 100), Fr(35, 200), Fr(98, 500)), "样例替代值精确")

print("== 论断组合见证（只改本年；上年同样例：RNOA 15%、利息率 6%、杠杆 0.5）==")
CASES = {
    "a": (dict(currentOperatingProfit=270_000), "positive", "operating",
          dict(R1="10.00", e1="-7.50", e2="-0.50", e3="0.90", d="-7.10")),
    "b": (dict(currentOperatingProfit=405_000, currentInterest=144_000), "positive", "interestRate",
          dict(R1="15.00", i1="12.00", e1="0.00", e2="-3.00", e3="0.90", d="-2.10")),
    "c": (dict(currentInterest=108_000), "positive", "tie",
          dict(i1="9.00", e1="-1.50", e2="-1.50", e3="1.50", d="-1.50")),
    "d": (dict(currentOperatingProfit=135_000), "negative", "operating",
          dict(R1="5.00", e1="-15.00", e2="-0.50", e3="-0.60", d="-16.10")),
    "e": (dict(currentOperatingProfit=405_000, currentInterest=192_000), "negative", "interestRate",
          dict(i1="16.00", e1="0.00", e2="-5.00", e3="-0.30", d="-5.30")),
    "f": (dict(currentOperatingProfit=315_000, currentInterest=320_000, currentNetOperatingAssets=2_100_000,
               currentNetDebt=2_000_000), "negative", "leverage",
          dict(E1="100,000.00", N1="-5,000.00", L1="20.00", e1="0.00", e2="-5.00", e3="-19.50", roe1="-5.00", d="-24.50")),
    "g": (dict(currentOperatingProfit=390_000, currentInterest=352_000, currentNetOperatingAssets=2_600_000,
               currentNetDebt=2_200_000), "negative", "tie",
          dict(L1="5.50", e1="0.00", e2="-5.00", e3="-5.00", d="-10.00")),
    "h": (dict(currentOperatingProfit=189_000), "zero", "operating",
          dict(R1="7.00", i1="7.00", s1="0.00", e1="-12.00", e2="-0.50", e3="0.00")),
    "j": (dict(currentOperatingProfit=405_000, currentInterest=180_000), "zero", "interestRate",
          dict(R1="15.00", i1="15.00", e1="0.00", e2="-4.50", e3="0.00")),
    "k": (dict(currentOperatingProfit=526_500, currentInterest=234_000), "zero", "tie",
          dict(R1="19.50", e1="6.75", e2="-6.75", e3="0.00", d="0.00")),
}
W_CASE = {}
for name, (kw, sp, dr, shown) in CASES.items():
    o = calc(*var(SAMPLE, **kw))
    show(name, o)
    is_(o, sp, dr, **shown)
    W_CASE[name] = o
REACH = {(o["spread"], o["driver"]) for o in [s, *W_CASE.values()]}
check(len(REACH) == 11 and ("zero", "leverage") not in REACH, "11 个可达组合各有见证")
print("  zero × leverage 不可达：经营差异率为 0 时 e3 = (R1 − i1)(L1 − L0) = 0，不可能绝对值唯一最大（全为 0 时判 tie）")

print("== 对照用例 ==")
zp = calc(*var(SAMPLE, currentOperatingProfit=189_000.01))
show("z′（本年经营差异率显示 0.00 但精确为正）", zp)
is_(zp, "positive", "operating", s1="0.00", c1="0.00", R1="7.00", i1="7.00")
check(zp["y1"]["spread"] > 0, "z′ 精确为正")
u = calc(*(SAMPLE[:5] + SAMPLE[:5]))
show("u（两年相同）", u)
is_(u, "positive", "tie", e1="0.00", e2="0.00", e3="0.00", d="0.00")
oz = calc(*var(SAMPLE, currentOperatingProfit=0, currentInterest=0))
show("o（本年税后经营净利润与税后利息费用都为 0，下限）", oz)
is_(oz, "zero", "operating", R1="0.00", i1="0.00", roe1="0.00", N1="0.00", e1="-22.50", e2="3.00", e3="0.00", d="-19.50")

# r：显示的三项影响相加 ≠ 显示的变动（从样例起逐分增加本年税后经营净利润，取第一个）
step = 0
while True:
    step += 1
    r = calc(*var(SAMPLE, currentOperatingProfit=378_000 + step / 100))
    if r["gap"] != 0:
        break
show(f"r（本年税后经营净利润 +{step / 100:.2f}）", r)
print("  RSTEP", step, r["gap"])
check(step == 7500 and r["gap"] == -1, "r：+75.00 时三项之和 0.10 比变动 0.11 少 0.01")
is_(r, "positive", "leverage", e1="-1.50", e2="-0.50", e3="2.10", d="0.11", roe1="19.61", R1="14.00", c1="5.60")
step2 = 0
while True:
    step2 += 1
    r2 = calc(*var(SAMPLE, currentOperatingProfit=378_000 + step2 / 100))
    if r2["ygap"][1] != 0:
        break
show(f"r′（本年税后经营净利润 +{step2 / 100:.2f}）", r2)
print("  R2STEP", step2, r2["ygap"])
check(step2 == 7500 and r2["ygap"] == [0, -1], "r′ 与 r 同一组：本年 14.00% + 5.60% = 19.60% 而 ROE 显示 19.61%")

print("== 整组规则（依次判定）==")
print("  1 equity_not_positive：任一年净经营资产 ≤ 净负债（股东权益不为正）")
print("  2 rate_over_hundred：任一年税后经营净利润 > 营业收入，或税后利息费用 > 净负债（比率高于 100%）")
print("  3 times_over_hundred：任一年营业收入 > 100 × 净经营资产，或净负债 > 100 × 股东权益（周转次数或净财务杠杆高于 100）")
x1 = calc(*var(SAMPLE, priorNetDebt=2_400_000))
x1b = calc(*var(SAMPLE, priorNetDebt=2_399_999.99))
x2 = calc(*var(SAMPLE, currentInterest=1_200_000.01))
x2b = calc(*var(SAMPLE, currentInterest=1_200_000))
x2c = calc(*var(SAMPLE, currentOperatingProfit=7_560_000.01))
x3 = calc(*var(SAMPLE, currentNetDebt=2_673_267.33))
x3b = calc(*var(SAMPLE, currentNetDebt=2_673_267.32))
x3c = calc(*var(SAMPLE, currentRevenue=270_000_000.01))
x13 = calc(*var(SAMPLE, priorNetDebt=2_400_000, currentInterest=1_200_000.01))
for nm, o, want in (("x1（上年净负债 = 净经营资产）", x1, "equity_not_positive"),
                    ("x1′（上年净负债少 0.01：越过规则 1，股东权益 0.01 落入规则 3）", x1b, "times_over_hundred"),
                    ("x2（本年税后利息费用 = 净负债 + 0.01）", x2, "rate_over_hundred"),
                    ("x2′（本年税后利息率恰为 100%）", x2b, None),
                    ("x2″（本年税后经营净利润 = 营业收入 + 0.01）", x2c, "rate_over_hundred"),
                    ("x3（本年净负债 2,673,267.33，净财务杠杆略高于 100）", x3, "times_over_hundred"),
                    ("x3′（本年净负债 2,673,267.32，净财务杠杆略低于 100）", x3b, None),
                    ("x3″（本年营业收入 270,000,000.01，周转次数略高于 100）", x3c, "times_over_hundred"),
                    ("x1+x2（同时违反，只报第一条）", x13, "equity_not_positive")):
    print(f"  {nm} → {o['rule']}")
    check(o["rule"] == want, f"{nm} 规则")
show("x3′", x3b)
check(x3b["shown"]["L1"] == "100.00" and x3b["y1"]["L"] < 100, "x3′ 杠杆显示 100.00 而精确低于 100")
check(x2b["shown"]["i1"] == "100.00", "x2′ 利息率 100.00%")
show("x2′", x2b)
check((x2b["spread"], x2b["driver"]) == ("negative", "interestRate"), "x2′ 论断 negative / interestRate")
check([pct_u(x2b["e"][k]) for k in DRIVERS] == [-150, -4700, -2580] and pct_u(x2b["d"]) == -7430
      and pct_u(x2b["y1"]["roe"]) == -5480, "x2′ 影响 -1.50 / -47.00 / -25.80，合计 -74.30，ROE -54.80")

print("== 字段错误（同 MA-40 三种代码）==")
NCASES = [("n1", "priorRevenue", "", "required"), ("n2", "priorRevenue", "   ", "required"),
          ("n3", "currentInterest", "-1", "invalid"), ("n4", "currentNetDebt", "1.234", "invalid"),
          ("n5", "priorOperatingProfit", "1e3", "invalid"), ("n6", "currentRevenue", "1" * 21, "invalid"),
          ("n7", "currentNetDebt", "0", "out_of_range"), ("n8", "priorNetOperatingAssets", "1000000000", "out_of_range")]
for nm, f, t, want in NCASES:
    got = field_issue(f, t)
    print(f"  {nm} {f} = {t!r} → {got}")
    check(got == want, nm)
for f, t in (("currentInterest", "0"), ("priorOperatingProfit", "0.00"), ("currentRevenue", "0.01"),
             ("priorNetDebt", "999999999.99"), ("currentNetOperatingAssets", " 0100.5 ")):
    check(field_issue(f, t) is None, f"有效 {f} {t!r}")
check(cents_of(" 0100.5 ") == 10050, "0100.5 = 100.50")
check(field_issue("currentRevenue", "0") == "out_of_range" and field_issue("currentNetOperatingAssets", "0") == "out_of_range",
      "营业收入与净经营资产下限 0.01")

print("== 宽度（未阻断时的上界）==")
# 规则 2、3 未触发 ⇒ 税后经营净利率 ∈ [0, 100%]，周转次数 ∈ (0, 100]，RNOA = 净利率 × 周转 ∈ [0, 10,000%]，
# 税后利息率 ∈ [0, 100%]，杠杆 ∈ (0, 100] ⇒ 差异率 ∈ [−100%, 10,000%]，贡献率 ∈ [−10,000%, 1,000,000%]，
# ROE ∈ [−10,000%, 1,010,000%]；F1、F2 同 ROE 的区间；|e1| = |ΔR|(1 + L0) ≤ 1,010,000，|e2| = |Δi|·L0 ≤ 10,000，
# |e3| = |差异率₁|·|ΔL| < 1,000,000，|变动| ≤ 1,020,000（百分点）。金额：净利润 ≥ −税后利息费用 ≥ −净负债 > −999,999,999.99。
BOUND = {"amount": len("-999,999,999.98"), "ratio": len("1,010,000.00"), "effect": len("-1,020,000.00")}
w = calc(*yuan(101_000_000, 101_000_000, 0, 1_010_000, 1_000_000,
               0.01, 0, 990_099_009, 999_999_999.09, 990_099_009))
show("w", w)
is_(w, "negative", "operating", roe0="1,010,000.00", roe1="-10,000.00", c0="1,000,000.00", R0="10,000.00",
    at0="100.00", L0="100.00", L1="100.00", i1="100.00", N1="-990,099,009.00", d="-1,020,000.00",
    e1="-1,010,000.00", e2="-10,000.00", e3="0.00")
def widths(o):
    sh = o["shown"]
    am = max(len(sh[k + t]) for k in ("A", "D", "E", "P", "I", "N") for t in "01")
    ra = max(len(sh[k + t]) for k in ("pm", "at", "R", "i", "s", "L", "c", "roe") for t in "01")
    ef = max(len(sh[k]) for k in ("roe0", "F1", "F2", "roe1", "e1", "e2", "e3", "d"))
    return dict(amount=am, ratio=ra, effect=ef)
ww = widths(w)
print(f"  上界：金额表 {BOUND['amount']} 字符，比率表 {BOUND['ratio']} 字符，替代表 {BOUND['effect']} 字符；w 实测 {ww}")
check(ww == {"amount": 15, "ratio": 12, "effect": 13} and BOUND == ww, "w 达到三张表的宽度上界")
check(w["y1"]["L"] == 100 and w["y0"]["at"] == 100 and w["y0"]["L"] == 100 and w["y1"]["i"] == 1 and w["y0"]["pm"] == 1,
      "w 恰在规则边界上")
sample_w = max(max(widths(o).values()) for o in [s, *W_CASE.values()])
print("  样例与论断见证表格值最宽", sample_w, "字符")
check(sample_w == 12, "样例与见证最宽 12 字符")

print("== 舍入差上界 ==")
# 三项影响与变动各舍入一次，误差各 ≤ 0.005 个百分点，显示差是 0.01 的整数倍且 ≤ 0.02；
# 差为 ±0.02 需四个误差同时为 ±0.005 且方向一致，半分远离零时误差符号 = 数值符号，三项同号则变动也同号，矛盾。
print("  显示的三项影响之和与显示的变动最多差 0.01（r 为见证）；同理，每年 RNOA + 杠杆贡献率与 ROE 的显示值最多差 0.01（r′）")

print("== 随机段（种子 89，4,000 组）==")
rng = random.Random(89)
def one_year():
    A = max(1, min(MAX, round(10 ** rng.uniform(2, 11))))
    D = max(1, min(MAX, round(A * rng.uniform(0.0, 1.15))))
    S = max(1, min(MAX, round(A * 10 ** rng.uniform(-2, 2.1))))
    P = max(0, min(MAX, round(S * rng.uniform(0.0, 1.05))))
    I = 0 if rng.random() < 0.05 else max(0, min(MAX, round(D * rng.uniform(0.0, 1.05))))
    return [S, P, I, A, D]
counts, rules, bad, gaps, ygaps = {}, {}, 0, {}, {}
for _ in range(4000):
    y0 = one_year()
    y1 = one_year() if rng.random() < 0.8 else [min(MAX, v * rng.choice((1, 1, 2))) for v in y0]
    o = calc(*y0, *y1)
    if o["rule"]:
        rules[o["rule"]] = rules.get(o["rule"], 0) + 1
        continue
    key = (o["spread"], o["driver"])
    counts[key] = counts.get(key, 0) + 1
    gaps[o["gap"]] = gaps.get(o["gap"], 0) + 1
    for g in o["ygap"]:
        ygaps[g] = ygaps.get(g, 0) + 1
    wd = widths(o)
    if any(wd[k] > BOUND[k] for k in BOUND):
        bad += 1
for key in [(sp, dr) for sp in ("positive", "negative", "zero") for dr in (*DRIVERS, "tie")]:
    print(f"  spread={key[0]} mainDriver={key[1]}: {counts.get(key, 0)}")
for key in RULES:
    print(f"  阻断 {key}: {rules.get(key, 0)}")
print("  替代表显示差分布:", dict(sorted(gaps.items())), "；比率表显示差分布:", dict(sorted(ygaps.items())))
print("  超出宽度上界（应为 0）:", bad)
check(bad == 0, "随机段宽度")
check(set(gaps) <= {-1, 0, 1} and set(ygaps) <= {-1, 0, 1}, "随机段显示差 ≤ 0.01")
check(counts.get(("zero", "leverage"), 0) == 0, "随机段 zero × leverage 为 0")
print("  RANDOM", sorted(counts.items()), sorted(rules.items()))
check(counts == {("positive", "operating"): 805, ("positive", "interestRate"): 50, ("positive", "leverage"): 283,
                 ("positive", "tie"): 62, ("negative", "operating"): 575, ("negative", "interestRate"): 186,
                 ("negative", "leverage"): 326, ("negative", "tie"): 49, ("zero", "operating"): 1}, "随机段论断计数")
check(rules == {"equity_not_positive": 968, "rate_over_hundred": 554, "times_over_hundred": 141}, "随机段规则计数")
check(gaps == {-1: 326, 0: 1672, 1: 339} and ygaps == {-1: 561, 0: 3505, 1: 608}, "随机段显示差分布")

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "上年 / 本年：营业收入 {S0} / {S1}，税后经营净利润 {P0} / {P1}，税后利息费用 {I0} / {I1}，"
               "净经营资产 {A0} / {A1}，净负债 {D0} / {D1}。",
         "en": "Prior / this year: revenue {S0} / {S1}, NOPAT {P0} / {P1}, after-tax interest {I0} / {I1}, "
               "NOA {A0} / {A1}, net debt {D0} / {D1}."}
METHOD = {"zh": "上年净经营资产净利率 {R0}%、税后利息率 {i0}%、净财务杠杆 {L0}，权益净利率 {roe0}%；"
                "本年依次为 {R1}%、{i1}%、{L1}、{roe1}%；权益净利率变动 {d} 个百分点。",
          "en": "Prior year: RNOA {R0}%, after-tax interest rate {i0}%, leverage {L0}, ROE {roe0}%; "
                "this year: {R1}%, {i1}%, {L1}, {roe1}%; change {d} points."}
FACTOR = {"zh": "连环替代法依次替换净经营资产净利率、税后利息率、净财务杠杆，影响分别为 {e1}、{e2}、{e3} 个百分点。",
          "en": "Chain substitution (RNOA, then the interest rate, then leverage) gives effects of {e1}, {e2} and {e3} points."}
SPREAD = {
    ("zh", "positive"): "本年经营差异率 {s1}% 为正：净经营资产净利率高于税后利息率，借款提高了权益净利率。",
    ("zh", "negative"): "本年经营差异率 {s1}% 为负：净经营资产净利率低于税后利息率，借款降低了权益净利率。",
    ("zh", "zero"): "本年经营差异率为 0：净经营资产净利率等于税后利息率，借款不改变权益净利率。",
    ("en", "positive"): "This year's operating spread ({s1}%) is positive: RNOA exceeds the after-tax interest rate, so debt raises ROE.",
    ("en", "negative"): "This year's operating spread ({s1}%) is negative: RNOA is below the after-tax interest rate, so debt lowers ROE.",
    ("en", "zero"): "This year's operating spread is 0: RNOA equals the after-tax interest rate, so debt leaves ROE unchanged.",
}
DRIVER = {
    ("zh", "operating"): "三项影响中净经营资产净利率变动的影响（{e1} 个百分点）绝对值最大，权益净利率的变动主要来自经营。",
    ("zh", "interestRate"): "三项影响中税后利息率变动的影响（{e2} 个百分点）绝对值最大，权益净利率的变动主要来自借款成本。",
    ("zh", "leverage"): "三项影响中净财务杠杆变动的影响（{e3} 个百分点）绝对值最大，权益净利率的变动主要来自借款比重。",
    ("zh", "tie"): "三项影响中有两项或三项的绝对值相同且最大，没有单一的主要因素。",
    ("en", "operating"): "The RNOA change has the largest effect ({e1} points): ROE moved mainly with operations.",
    ("en", "interestRate"): "The interest-rate change has the largest effect ({e2} points): ROE moved mainly with the cost of debt.",
    ("en", "leverage"): "The leverage change has the largest effect ({e3} points): ROE moved mainly with the share of debt.",
    ("en", "tie"): "Two or three effects share the largest size, so no single factor leads.",
}
TEACH = {
    "zh": ["管理用财务报表把资产、负债分为经营与金融两类，净经营资产 = 净负债 + 股东权益。",
           "权益净利率 = 净经营资产净利率 + 经营差异率 × 净财务杠杆，经营差异率为正时借款提高权益净利率。",
           "连环替代法按固定顺序逐项替换，各项影响之和等于权益净利率的变动。"],
    "en": ["Managerial statements split items into operating and financial ones: NOA = net debt + equity.",
           "ROE = RNOA + operating spread × leverage; with a positive spread, debt raises ROE.",
           "Chain substitution swaps one factor at a time; the effects sum to the change in ROE."],
}
PRIN = {"zh": "管理会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Management accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
NEVER = ["分录", "一定", "保证", "应当", "建议", "可持续增长", "企业价值", "平均余额", "传统杜邦",
         "journal", "guarantee", "should", "recommend", "sustainable growth", "valuation", "average balance"]
COMBOS = [(sp, dr) for sp in ("positive", "negative", "zero") for dr in (*DRIVERS, "tie") if (sp, dr) != ("zero", "leverage")]
def answer(lang, v, spread, driver, teaching):
    sep = "" if lang == "zh" else " "
    body = [FACTS[lang].format(**v), METHOD[lang].format(**v), FACTOR[lang].format(**v),
            SPREAD[(lang, spread)].format(**v), DRIVER[(lang, driver)].format(**v)]
    text = OPEN[lang] + sep + sep.join(body)
    return text + ("\n\n" + PRIN[lang] if teaching else "")
AMT = "999,999,999.99"
widest = dict(S0=AMT, P0=AMT, I0=AMT, A0=AMT, D0=AMT, S1=AMT, P1=AMT, I1=AMT, A1=AMT, D1=AMT,
              R0="10,000.00", R1="10,000.00", i0="100.00", i1="100.00", L0="100.00", L1="100.00",
              roe0="1,010,000.00", roe1="1,010,000.00", d="-1,020,000.00",
              e1="-1,010,000.00", e2="-10,000.00", e3="-1,000,000.00", s1="10,000.00")
print("  各占位最宽：金额 14、RNOA 9、利息率与杠杆 6、ROE 12、变动与 e1、e3 13、e2 10、差异率 9 字符")
bounds = {}
for lang in ("zh", "en"):
    for te in (False, True):
        m = max((len(answer(lang, widest, sp, dr, te)), sp, dr) for sp, dr in COMBOS)
        bounds[(lang, te)] = m[0]
        print(f"  {lang}{' + 原理' if te else ''}: {m[0]}（最宽格 spread={m[1]}，mainDriver={m[2]}）")
print("  BOUNDS", bounds)
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
check(bounds == {("zh", False): 560, ("zh", True): 704, ("en", False): 855, ("en", True): 1171}, "D990 四格上界")
for lang in ("zh", "en"):
    for sp, dr in COMBOS:
        text = answer(lang, widest, sp, dr, True).lower()
        hits = [x for x in NEVER if x.lower() in text]
        check(not hits, f"NEVER {lang} {sp} {dr} {hits}")
print(f"  NEVER 清单在 {len(COMBOS)} 个组合 × 中英全文中 0 处")
lens = {}
for name, o in (("样例", s), ("c", W_CASE["c"]), ("f", W_CASE["f"]), ("k", W_CASE["k"])):
    for lang in ("zh", "en"):
        text = answer(lang, o["shown"], o["spread"], o["driver"], True)
        lens[(name, lang)] = len(text)
        print(f"== {name} 回答（{lang} + 原理，{len(text)} 字符）==")
        print(text)
print("  LENS", lens)
check(lens == {("样例", "zh"): 596, ("样例", "en"): 1062, ("c", "zh"): 580, ("c", "en"): 1037,
               ("f", "zh"): 605, ("f", "en"): 1072, ("k", "zh"): 573, ("k", "en"): 1030}, "样例与见证回答长度")

print("== 图标路径 ==")
ICON = "M12 3v4M6 7h12M6 7v4M12 7v4M18 7v4M4 11h4v4H4zM10 11h4v4h-4zM16 11h4v4h-4zM4 19h16"
print(" ", ICON, len(ICON), "字符")
check(len(ICON) == 82, "图标路径 82 字符")
print("ALL MATCH" if ok else "SOME MISMATCH")
