# FAMA-81 (D1319) MA-37 短期筹资：放弃现金折扣成本与短期借款实际利率。PO 独立复算。
# 只用标准库与 Fraction；百分比输入为万分之一（2.00% = 200），天数为整数；一年按 360 天。
from fractions import Fraction as F
import random

YEAR = 360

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
    return f"{c // 100:,}.{c % 100:02d}"

def num(h):
    return f"{h // 100:,}.{h % 100:02d}"

def calc(d, D, N, r, k):
    o = {"d": d, "D": D, "N": N, "r": r, "k": k}
    if N <= D:
        o["invalid"] = "credit_not_after_discount"
        return o
    dd, rr, kk = F(d, 10000), F(r, 10000), F(k, 10000)
    C = dd / (1 - dd) * F(YEAR, N - D)
    U = 1 - kk
    E = rr / U
    o.update(C=C, U=U, E=E)
    # 整数交叉相乘（与实现同口径）：d·360·(10^4 − k) 对 r·(10^4 − d)·(N − D)
    left = d * YEAR * (10000 - k)
    right = r * (10000 - d) * (N - D)
    o["cross"] = (left, right)
    o["choice"] = "borrowToTakeDiscount" if left > right else ("forgoDiscount" if left < right else "indifferent")
    assert (C > E) == (left > right) and (C == E) == (left == right)
    return o

def show(name, *a):
    o = calc(*a)
    d, D, N, r, k = a
    head = f"{name}: d {num(d)}% D {D} N {N} r {num(r)}% k {num(k)}% | "
    if "invalid" in o:
        print(head + f"整组规则 {o['invalid']}")
    else:
        print(head + f"C {pct(o['C'])}% U {pct(o['U'])}% E {pct(o['E'])}% -> {o['choice']}")
    return o

ok = True
def check(c, m):
    global ok
    if not c:
        ok = False
        print("MISMATCH:", m)

print("== 样例 MA-37（2/10，n/30；名义 12%，补偿性余额 20%）==")
s = show("样例", 200, 10, 30, 1200, 2000)
check(s["C"] == F(36, 98) and s["E"] == F(3, 20) and s["choice"] == "borrowToTakeDiscount", "样例")
check(pct(s["C"]) == "36.73" and pct(s["U"]) == "80.00" and pct(s["E"]) == "15.00", "样例显示")
print("== 对照用例 ==")
a = show("a  1/10，n/60（放弃）", 100, 10, 60, 1200, 2000)
b = show("b  1/10，n/30；r 10% k 45%（相等）", 100, 10, 30, 1000, 4500)
b2 = show("b' 1/10，n/30；r 18.18% k 0（显示相等，精确 C 更高）", 100, 10, 30, 1818, 0)
c = show("c  折扣期 0 天", 200, 0, 30, 1200, 2000)
d0 = show("d  无补偿性余额 k 0", 200, 10, 30, 1200, 0)
e = show("e  整组规则 N = D", 200, 10, 10, 1200, 2000)
e2 = show("e' N = D + 1", 200, 10, 11, 1200, 2000)
check(a["choice"] == "forgoDiscount" and pct(a["C"]) == "7.27", "a")
check(b["C"] == b["E"] == F(2, 11) and b["choice"] == "indifferent", "b")
check(b2["choice"] == "borrowToTakeDiscount" and pct(b2["C"]) == pct(b2["E"]) == "18.18", "b'")
check(pct(c["C"]) == "24.49" and c["choice"] == "borrowToTakeDiscount", "c")
check(d0["E"] == F(12, 100) and pct(d0["U"]) == "100.00", "d")
check(e.get("invalid") == "credit_not_after_discount", "e")
check("invalid" not in e2 and pct(e2["C"]) == "734.69", "e'")

print("== 宽度 ==")
w1 = show("w1 C 最大（d 99.99%，N − D = 1）", 9999, 0, 1, 1, 0)
w2 = show("w2 E 最大、U 最小（r 100%，k 99.99%）", 1, 0, 365, 10000, 9999)
print("  C 文本", pct(w1["C"]), len(pct(w1["C"])), "字符；E 文本", pct(w2["E"]), len(pct(w2["E"])), "字符；U 最小", pct(w2["U"]))
check(len(pct(w1["C"])) == 14 and len(pct(w2["E"])) == 12 and pct(w2["U"]) == "0.01", "宽度")
print("  交叉相乘最大值", max(9999 * YEAR * 10000, 10000 * 10000 * 365), "< 2^53 =", 2 ** 53)
check(max(9999 * YEAR * 10000, 10000 * 10000 * 365) < 2 ** 53, "Number 安全整数")

print("== 随机段（种子 81，20,000 组）==")
rng = random.Random(81)
def pick(lo, hi):
    x = rng.random()
    if x < 0.05: return lo
    if x < 0.10: return hi
    if x < 0.55: return rng.randint(lo, min(hi, lo + 10 ** rng.randint(1, 3)))
    return rng.randint(lo, hi)
cells, inv, bad = {}, 0, 0
for _ in range(20000):
    o = calc(pick(1, 9999), pick(0, 365), pick(1, 365), pick(1, 10000), pick(0, 9999))
    if "invalid" in o:
        inv += 1
        continue
    cells[o["choice"]] = cells.get(o["choice"], 0) + 1
    if len(pct(o["C"])) > 14 or len(pct(o["E"])) > 12 or o["C"] <= 0 or o["E"] <= 0: bad += 1
for k in ("borrowToTakeDiscount", "forgoDiscount", "indifferent"):
    print(f"  choice={k}: {cells.get(k, 0)}")
print("  整组规则（不计算）:", inv)
print("  越界宽度或非正（应为 0）:", bad)
check(cells.get("borrowToTakeDiscount", 0) > 0 and cells.get("forgoDiscount", 0) > 0 and inv > 0 and bad == 0, "随机段")
print("  注：随机段几乎抽不到 indifferent，该取值由固定用例 b 见证。")

print("== D990 结构上界 ==")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {"zh": "现金折扣率 {d}%，折扣期 {D} 天，信用期 {N} 天，短期借款名义年利率 {r}%，补偿性余额比例 {k}%。",
         "en": "Cash discount {d}%, discount period {D} days, credit period {N} days, nominal loan rate {r}% a year, compensating balance {k}%."}
METHOD = {"zh": "放弃现金折扣的成本 = {d}% ÷（1 − {d}%）× 360 ÷（{N} − {D}）= {C}%；短期借款实际利率 = {r}% ÷（1 − {k}%）= {E}%。",
          "en": "Cost of forgoing the discount = {d}% ÷ (1 − {d}%) × 360 ÷ ({N} − {D}) = {C}%; effective loan rate = {r}% ÷ (1 − {k}%) = {E}%."}
CHOICE = {
    ("zh", "borrowToTakeDiscount"): "放弃现金折扣的成本 {C}% 高于短期借款实际利率 {E}%，按本页口径应借入短期借款，在折扣期内付款享受折扣。",
    ("zh", "forgoDiscount"): "放弃现金折扣的成本 {C}% 低于短期借款实际利率 {E}%，按本页口径应放弃折扣，在信用期末付款。",
    ("zh", "indifferent"): "放弃现金折扣的成本与短期借款实际利率相等，都是 {C}%，按本页口径两种做法成本相同。",
    ("en", "borrowToTakeDiscount"): "The {C}% cost of forgoing the discount is above the {E}% effective loan rate, so on this page's basis the company should borrow and pay within the discount period.",
    ("en", "forgoDiscount"): "The {C}% cost of forgoing the discount is below the {E}% effective loan rate, so on this page's basis the company should forgo the discount and pay at the end of the credit period.",
    ("en", "indifferent"): "The cost of forgoing the discount equals the effective loan rate at {C}%, so on this page's basis both choices cost the same.",
}
TEACH = {
    "zh": ["放弃现金折扣，等于为多占用（信用期 − 折扣期）天的货款付出折扣金额的代价，折成年利率就是放弃折扣的成本。",
           "银行要求补偿性余额时，企业只能动用借款的（1 − 补偿性余额比例），实际利率 = 名义利率 ÷（1 − 补偿性余额比例）。",
           "放弃折扣的成本高于借款实际利率时，借款享受折扣；低于时放弃折扣，在信用期末付款。"],
    "en": ["Forgoing a cash discount means paying the discount to keep the money for the extra days between the discount and credit periods; as a yearly rate this is the cost of forgoing it.",
           "When the bank requires a compensating balance, the company can use only (1 − that ratio) of the loan, so the effective rate is the nominal rate ÷ (1 − the ratio).",
           "If forgoing costs more than the effective loan rate, borrow and take the discount; if less, forgo it and pay at the end of the credit period."],
}
PRIN = {"zh": "管理会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Management accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
def answer(lang, v, choice, teaching):
    sep = "" if lang == "zh" else " "
    t = OPEN[lang] + sep + sep.join([FACTS[lang].format(**v), METHOD[lang].format(**v), CHOICE[(lang, choice)].format(**v)])
    return t + ("\n\n" + PRIN[lang] if teaching else "")
widest = dict(d="99.99", D="364", N="365", r="100.00", k="99.99", C="359,964,000.00", E="1,000,000.00")
bounds = {}
for lang in ("zh", "en"):
    for t in (False, True):
        m = max((len(answer(lang, widest, ch, t)), ch) for ch in ("borrowToTakeDiscount", "forgoDiscount", "indifferent"))
        bounds[(lang, t)] = m[0]
        print(f"  {lang}{' + 原理' if t else ''}: {m[0]}（最宽格 choice={m[1]}）")
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))
def vs(o):
    return dict(d=num(o["d"]), D=str(o["D"]), N=str(o["N"]), r=num(o["r"]), k=num(o["k"]),
                C=pct(o["C"]), E=pct(o["E"]))
for name, o in (("样例", s), ("a", a), ("b", b)):
    for lang in ("zh", "en"):
        t = answer(lang, vs(o), o["choice"], True)
        print(f"== {name} 回答（{lang} + 原理，{len(t)} 字符）==")
        print(t)
print("== 图标路径 ==")
ICON = "M3 16h18M7 13v6M17 13v6M7 4v6M4.5 7.5L7 10l2.5-2.5"
print(" ", ICON, len(ICON), "字符")
print("ALL MATCH" if ok else "SOME MISMATCH")