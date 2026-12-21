# FAMA-80 (D1316) MA-36 可持续增长率（期末权益口径）。PO 独立复算。
# 只用标准库与 Fraction；百分比输入为万分之一（10.00% = 1000），次数与倍数为百分之一（1.00 = 100）。
from fractions import Fraction as F
import random

def rnd(q):
    """Fraction 半分远离零到整数。"""
    s = -1 if q < 0 else 1
    q = abs(q)
    n = q.numerator // q.denominator
    if 2 * (q - n) >= 1:
        n += 1
    return s * n

def pct(q):
    """比例 -> 百分数两位小数文本。"""
    c = rnd(q * 10000)
    s = "-" if c < 0 else ""
    c = abs(c)
    return f"{s}{c // 100:,}.{c % 100:02d}"

def num(h):
    return f"{h // 100:,}.{h % 100:02d}"

def calc(PM, AT, EM, b, gp):
    roe = F(PM, 10000) * F(AT, 100) * F(EM, 100)
    x = roe * F(b, 10000)
    o = {"PM": PM, "AT": AT, "EM": EM, "b": b, "gp": gp, "roe": roe, "x": x}
    if x >= 1:
        o["invalid"] = "retained_roe_not_below_one"
        return o
    g = x / (1 - x)
    G = F(gp, 10000)
    breq = G / ((1 + G) * roe)
    o.update(g=g, breq=breq)
    if G <= g:
        o["gap"] = "within"
    elif breq <= 1:
        o["gap"] = "retentionCloses"
    else:
        o["gap"] = "retentionCannotClose"
    return o

def show(name, *a):
    o = calc(*a)
    PM, AT, EM, b, gp = a
    head = f"{name}: PM {num(PM)}% AT {num(AT)} EM {num(EM)} b {num(b)}% gp {num(gp)}% | ROE {pct(o['roe'])}% "
    if "invalid" in o:
        print(head + f"留存 ROE {pct(o['x'])}% -> 整组规则 {o['invalid']}")
    else:
        print(head + f"g {pct(o['g'])}% 所需留存率 {pct(o['breq'])}% -> {o['gap']}")
    return o

ok = True
def check(c, m):
    global ok
    if not c:
        ok = False
        print("MISMATCH:", m)

print("== 样例 MA-36 ==")
s = show("样例", 1000, 100, 200, 4000, 1200)
check(s["roe"] == F(1, 5) and s["g"] == F(2, 23) and s["gap"] == "retentionCloses", "样例")
check(pct(s["g"]) == "8.70" and pct(s["breq"]) == "53.57", "样例显示")
print("== 对照用例 ==")
a = show("a  gp 8%（不超过）", 1000, 100, 200, 4000, 800)
b = show("b  gp 50%（只靠留存不够）", 1000, 100, 200, 4000, 5000)
c = show("c  b 100% gp 25%（恰等于）", 1000, 100, 200, 10000, 2500)
c2 = show("c' gp 8.70%（显示相等但高于精确 g）", 1000, 100, 200, 4000, 870)
d = show("d  所需留存率恰为 100%：b 40% gp 25%", 1000, 100, 200, 4000, 2500)
e = show("e  b 0（g 为 0）", 1000, 100, 200, 0, 0)
f = show("f  整组规则 PM 50 AT 1 EM 2 b 100", 5000, 100, 200, 10000, 1200)
f2 = show("f' 刚好低于 1：b 99.99%", 5000, 100, 200, 9999, 1200)
check(a["gap"] == "within", "a"); check(b["gap"] == "retentionCannotClose" and pct(b["breq"]) == "166.67", "b")
check(c["g"] == F(1, 4) and c["gap"] == "within" and c["breq"] == 1, "c")
check(c2["gap"] == "retentionCloses" and pct(c2["g"]) == "8.70", "c'")
check(d["breq"] == 1 and d["gap"] == "retentionCloses", "d")
check(e["g"] == 0 and e["gap"] == "within", "e")
check(f.get("invalid") == "retained_roe_not_below_one", "f")
check("invalid" not in f2 and pct(f2["g"]) == "999,900.00", "f'")

print("== 宽度 ==")
w = show("w1 g 最大（x = 1 − 10^-12）", 9901, 3737, 351, 77, 10000)
check(w["x"] == 1 - F(1, 10 ** 12), "x 上界")
print("  g 文本", pct(w["g"]), len(pct(w["g"])), "字符")
w2 = show("w2 所需留存率最大（ROE 最小，gp 100%）", 1, 1, 100, 10000, 10000)
print("  所需留存率文本", pct(w2["breq"]), len(pct(w2["breq"])), "字符")
check(len(pct(w["g"])) == 21 and len(pct(w2["breq"])) == 13, "宽度")

print("== 不可达格的证明检查 ==")
print("  gp ≤ g ⇒ gp/(1+gp) ≤ g/(1+g) = x ⇒ 所需留存率 = gp/((1+gp)·ROE) ≤ x/ROE = b ≤ 100%")

print("== 随机段（种子 80，20,000 组）==")
rng = random.Random(80)
def pick(lo, hi):
    r = rng.random()
    if r < 0.05: return lo
    if r < 0.10: return hi
    if r < 0.55: return rng.randint(lo, min(hi, lo + 10 ** rng.randint(1, 4)))
    return rng.randint(lo, hi)
cells, inv, bad, imp = {}, 0, 0, 0
for _ in range(20000):
    o = calc(pick(1, 10000), pick(1, 10000), pick(100, 10000), pick(0, 10000), pick(0, 10000))
    if "invalid" in o:
        inv += 1
        continue
    cells[o["gap"]] = cells.get(o["gap"], 0) + 1
    G = F(o["gp"], 10000)
    if G <= o["g"] and o["breq"] > F(o["b"], 10000): imp += 1
    if len(pct(o["g"])) > 21 or len(pct(o["breq"])) > 13 or o["g"] < 0: bad += 1
for k in ("within", "retentionCloses", "retentionCannotClose"):
    print(f"  gap={k}: {cells.get(k, 0)}")
print("  整组规则（不计算）:", inv)
print("  不超过却需要更高留存率（应为 0）:", imp)
print("  越界宽度（应为 0）:", bad)
check(len(cells) == 3 and inv > 0 and imp == 0 and bad == 0, "随机段")

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "销售净利率 {PM}%，期末总资产周转次数 {AT}，期末权益乘数 {EM}，利润留存率 {b}%，计划增长率 {gp}%。",
         "en": "Net profit margin {PM}%, asset turnover {AT}, equity multiplier {EM} (closing balances), retention ratio {b}%, planned growth {gp}%."}
METHOD = {"zh": "权益净利率为 {ROE}%，可持续增长率 = {ROE}% × {b}% ÷（1 − {ROE}% × {b}%）= {g}%。",
          "en": "Return on equity is {ROE}%, so the sustainable growth rate is {ROE}% × {b}% ÷ (1 − {ROE}% × {b}%) = {g}%."}
GAP = {
    ("zh", "within"): "计划增长率 {gp}% 不超过可持续增长率 {g}%，不必增发新股或改变经营效率、财务政策。",
    ("zh", "retentionCloses"): "计划增长率 {gp}% 超过可持续增长率 {g}%；其他比率不变时，利润留存率需提高到 {breq}%。",
    ("zh", "retentionCannotClose"): "计划增长率 {gp}% 超过可持续增长率 {g}%；其他比率不变时所需利润留存率 {breq}% 超过 100%，只提高留存做不到，需提高经营效率、财务杠杆或增发新股。",
    ("en", "within"): "Planned growth of {gp}% does not exceed the {g}% sustainable rate, so no new shares or change in efficiency or financial policy is needed.",
    ("en", "retentionCloses"): "Planned growth of {gp}% exceeds the {g}% sustainable rate; with the other ratios unchanged, retention must rise to {breq}%.",
    ("en", "retentionCannotClose"): "Planned growth of {gp}% exceeds the {g}% sustainable rate; with the other ratios unchanged it needs retention of {breq}%, above 100%, so the company must improve efficiency, raise leverage or issue shares.",
}
TEACH = {
    "zh": ["可持续增长率是不增发新股、不回购股票，经营效率和财务政策不变时，销售所能达到的最大增长率。",
           "按期末权益计算，可持续增长率 = 权益净利率 × 利润留存率 ÷（1 − 权益净利率 × 利润留存率）。",
           "计划增长率超过它时，需要提高销售净利率、资产周转率、权益乘数或利润留存率，或者增发新股，否则资金不足。"],
    "en": ["The sustainable growth rate is the highest sales growth a company can reach without issuing or buying back shares while its efficiency and financial policy stay unchanged.",
           "On closing balances it equals return on equity × retention ÷ (1 − return on equity × retention).",
           "Growth above it needs a higher margin, turnover, equity multiplier or retention, or new shares; otherwise funds run short."],
}
PRIN = {"zh": "管理会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Management accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
def answer(lang, v, gap, teaching):
    sep = "" if lang == "zh" else " "
    t = OPEN[lang] + sep + sep.join([FACTS[lang].format(**v), METHOD[lang].format(**v), GAP[(lang, gap)].format(**v)])
    return t + ("\n\n" + PRIN[lang] if teaching else "")
widest = dict(PM="100.00", AT="100.00", EM="100.00", b="100.00", gp="100.00",
              ROE="100,000,000.00", g="99,999,999,999,900.00", breq="50,000,000.00")
bounds = {}
for lang in ("zh", "en"):
    for t in (False, True):
        m = max((len(answer(lang, widest, k, t)), k) for k in ("within", "retentionCloses", "retentionCannotClose"))
        bounds[(lang, t)] = m[0]
        print(f"  {lang}{' + 原理' if t else ''}: {m[0]}（最宽格 gap={m[1]}）")
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
print("  说明：ROE 文本上界取 100.00 × 100.00 × 100.00 = 1,000,000 倍 = 100,000,000.00%；该组合必触发整组规则（b > 0 时），b = 0 时 g = 0，作为结构上界保守放宽。")
def vs(o):
    return dict(PM=num(o["PM"]), AT=num(o["AT"]), EM=num(o["EM"]), b=num(o["b"]), gp=num(o["gp"]),
                ROE=pct(o["roe"]), g=pct(o["g"]), breq=pct(o["breq"]))
for name, o in (("样例", s), ("a", a), ("b", b)):
    for lang in ("zh", "en"):
        t = answer(lang, vs(o), o["gap"], True)
        print(f"== {name} 回答（{lang} + 原理，{len(t)} 字符）==")
        print(t)
print("== 图标路径 ==")
ICON = "M4 20h16M6 16l4-4 3 3 6-7M15 8h4v4"
print(" ", ICON, len(ICON), "字符")
print("ALL MATCH" if ok else "SOME MISMATCH")
