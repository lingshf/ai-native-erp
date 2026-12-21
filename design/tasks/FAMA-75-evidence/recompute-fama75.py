# FAMA-75 (D1309) FA-38 出租人租赁：PO 独立复算。只用标准库；金额为分，利率为万分之一。
import random
from fractions import Fraction as F

R = 10000

def rnd(x):
    """半分远离零：x 为 Fraction（分）。"""
    s = -1 if x < 0 else 1
    a = abs(x)
    q, r = divmod(a.numerator, a.denominator)
    if 2 * r >= a.denominator:
        q += 1
    return s * q

def money(c):
    s = "-" if c < 0 else ""
    c = abs(c)
    return f"{s}{c // 100:,}.{c % 100:02d}"

def pv_parts(P, n, r, U, k):
    """第 k 期末尚余 n-k 次收款与未担保余值的精确现值（分）。"""
    m = n - k
    v = F(R, R + r)
    pay = sum((P * v ** t for t in range(1, m + 1)), F(0))
    res = U * v ** m
    return pay, res

def calc(P, n, r, U, L):
    if n > L:
        return {"rule": "term_exceeds_life"}
    pay, res = pv_parts(P, n, r, U, 0)
    fv_exact = pay + res
    term = 4 * n >= 3 * L
    pvmet = pay * 10 >= 9 * fv_exact
    finance = term or pvmet
    out = {
        "PVp": rnd(pay), "FV": rnd(fv_exact), "nP": n * P, "U": U,
        "term": "met" if term else "notMet", "presentValue": "met" if pvmet else "notMet",
        "class": "finance" if finance else "operating", "fv_exact": fv_exact,
    }
    if finance:
        G = n * P + U
        N = rnd(fv_exact)
        rows, opening = [], N
        for k in range(1, n + 1):
            p2, r2 = pv_parts(P, n, r, U, k)
            closing = rnd(p2 + r2)
            interest = closing - opening + P
            rows.append((k, opening, interest, P, closing))
            opening = closing
        out.update(G=G, N=N, UF=G - N, rows=rows, I1=rows[0][2])
    return out

def show(name, P, n, r, U, L):
    o = calc(P, n, r, U, L)
    if "rule" in o:
        print(f"{name}: 整组规则 {o['rule']}")
        return o
    line = (f"{name}: P {money(P)} n {n} r {r/100:.2f}% U {money(U)} L {L} | PVp {money(o['PVp'])} "
            f"FV {money(o['FV'])} term {o['term']} pv {o['presentValue']} -> {o['class']}")
    if o["class"] == "finance":
        line += f" | G {money(o['G'])} N {money(o['N'])} UF {money(o['UF'])} I1 {money(o['I1'])}"
    else:
        line += f" | 每期租金收入 {money(P)} 合计 {money(o['nP'])}"
    print(line)
    return o

ok = True
def check(cond, msg):
    global ok
    if not cond:
        ok = False
        print("MISMATCH:", msg)

print("== 样例 FA-38 ==")
S = dict(P=10000000, n=5, r=600, U=2000000, L=6)
o = show("样例", **S)
for k, op, it, p, cl in o["rows"]:
    print(f"  期 {k}: 期初 {money(op)} 利息收入 {money(it)} 收款 {money(p)} 期末 {money(cl)}")
check(o["rows"][-1][4] == S["U"], "末期期末 = U")
check(sum(r[2] for r in o["rows"]) == o["UF"], "利息合计 = 未实现融资收益")

print("== 对照用例 ==")
cases = {
    "a  L=7（只满足现值标准）": dict(S, L=7),
    "b  U=200000（只满足租赁期标准）": dict(S, U=20000000),
    "c  L=7 且 U=200000（经营租赁）": dict(S, L=7, U=20000000),
    "d  n=3 L=4（恰 75%）": dict(S, n=3, L=4),
    "e  r=0 P=18000 U=10000（现值恰 90%）": dict(P=1800000, n=5, r=0, U=1000000, L=7),
    "e' r=0 P=18000 U=10000.01（现值不到 90%）": dict(P=1800000, n=5, r=0, U=1000001, L=7),
    "f  U=0": dict(S, U=0),
    "n4 n=7 L=6": dict(S, n=7),
    "n4' n=6 L=6（合法）": dict(S, n=6),
}
res = {k: show(k, **v) for k, v in cases.items()}
check(res["a  L=7（只满足现值标准）"]["term"] == "notMet" and res["a  L=7（只满足现值标准）"]["class"] == "finance", "a")
check(res["b  U=200000（只满足租赁期标准）"]["presentValue"] == "notMet" and res["b  U=200000（只满足租赁期标准）"]["class"] == "finance", "b")
check(res["c  L=7 且 U=200000（经营租赁）"]["class"] == "operating", "c")
check(res["d  n=3 L=4（恰 75%）"]["term"] == "met", "d")
check(res["e  r=0 P=18000 U=10000（现值恰 90%）"]["presentValue"] == "met", "e")
check(res["e' r=0 P=18000 U=10000.01（现值不到 90%）"]["presentValue"] == "notMet", "e'")
check("rule" in res["n4 n=7 L=6"], "n4")

print("== 宽度 ==")
w1 = show("w1 最宽", P=99999999999, n=60, r=1, U=99999999999, L=60)
print("  最宽值:", money(w1["G"]), len(money(w1["G"])))
w2 = show("w2 r=20 n=60", P=99999999999, n=60, r=2000, U=99999999999, L=60)
print("  第 1 期利息收入:", money(w2["I1"]), len(money(w2["I1"])))
w3 = show("w3 最小", P=1, n=1, r=1, U=0, L=1)
Gmax = 60 * 99999999999 + 99999999999
print("结构上界 G =", money(Gmax), len(money(Gmax)), "字符")
check(len(money(Gmax)) == 17, "17 字符")

print("== 随机段（种子 74，20,000 组）==")
rng = random.Random(74)
cells, oob, wide, neg_interest, minint = {}, 0, 0, 0, None
def pick(lo, hi):
    c = rng.random()
    if c < 0.05: return lo
    if c < 0.10: return hi
    if c < 0.55: return rng.randint(lo, min(hi, lo + 10 ** rng.randint(1, 8)))
    return rng.randint(lo, hi)
for _ in range(20000):
    L = pick(1, 100)
    n = pick(1, min(60, L))
    P = pick(1, 99999999999)
    U = pick(0, 99999999999)
    r = pick(0, 2000)
    o = calc(P, n, r, U, L)
    cells[(o["term"], o["presentValue"])] = cells.get((o["term"], o["presentValue"]), 0) + 1
    vals = [o["PVp"], o["FV"], o["nP"]]
    if o["class"] == "finance":
        vals += [o["G"], o["N"], o["UF"]]
        if o["rows"][-1][4] != U or sum(x[2] for x in o["rows"]) != o["UF"]:
            oob += 1
        for x in o["rows"]:
            vals += [x[1], x[2], x[4]]
            if x[2] < 0: neg_interest += 1
            minint = x[2] if minint is None else min(minint, x[2])
        if not (0 <= o["N"] <= o["G"]): oob += 1
    if any(len(money(v)) > 17 for v in vals): wide += 1
for k in [("met", "met"), ("met", "notMet"), ("notMet", "met"), ("notMet", "notMet")]:
    print(f"  格 term={k[0]} presentValue={k[1]}: {cells.get(k, 0)}")
print("  rows out of bounds:", oob)
print("  rows wider than 17 characters:", wide)
print("  negative interest rows:", neg_interest, "min interest:", money(minint))
check(len(cells) == 4 and oob == 0 and wide == 0, "随机段")

print("== D990 结构上界 ==")
def amt(c):  # demoAmount：千分位，负号 U+2212
    return money(c).replace("-", "\u2212")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
def facts(lang, v):
    if lang == "zh":
        return f"每期末收租金 {v['P']}，租赁期 {v['n']} 期，内含利率每期 {v['r']}%，未担保余值 {v['U']}，使用寿命 {v['L']} 期。"
    return f"Rent {v['P']} at each period end for {v['n']} periods, implicit rate {v['r']}% a period, unguaranteed residual {v['U']}, useful life {v['L']} periods."
CLAIM = {
    ("zh", "term", "met"): "租赁期 {n} 期达到使用寿命 {L} 期的 75%，满足租赁期标准。",
    ("zh", "term", "notMet"): "租赁期 {n} 期不到使用寿命 {L} 期的 75%，不满足租赁期标准。",
    ("zh", "pv", "met"): "租赁收款额现值 {PVp} 达到公允价值 {FV} 的 90%，满足现值标准。",
    ("zh", "pv", "notMet"): "租赁收款额现值 {PVp} 不到公允价值 {FV} 的 90%，不满足现值标准。",
    ("en", "term", "met"): "The {n}-period term is at least 75% of the {L}-period useful life, so the term test is met.",
    ("en", "term", "notMet"): "The {n}-period term is under 75% of the {L}-period useful life, so the term test is not met.",
    ("en", "pv", "met"): "The receipts' present value of {PVp} is at least 90% of the {FV} fair value, so the present-value test is met.",
    ("en", "pv", "notMet"): "The receipts' present value of {PVp} is under 90% of the {FV} fair value, so the present-value test is not met.",
}
DETAIL = {
    ("zh", "finance"): "据此分类为融资租赁：租赁投资总额 {G}，租赁投资净额 {N}，未实现融资收益 {UF}。",
    ("zh", "operating"): "据此分类为经营租赁：每期确认租金收入 {P}，租赁期合计 {nP}。",
    ("en", "finance"): "So it is a finance lease: gross investment {G}, net investment {N}, unearned finance income {UF}.",
    ("en", "operating"): "So it is an operating lease: rental income of {P} each period, {nP} over the term.",
}
TEACH = {
    "zh": ["实质上转移了与资产所有权有关的几乎全部风险和报酬的租赁，出租人分为融资租赁，其余为经营租赁。",
           "融资租赁下，出租人按租赁投资净额（租赁收款额与未担保余值按内含利率折成的现值）入账，投资总额超出净额的部分按实际利率法确认为利息收入。",
           "经营租赁下，出租人保留该资产，按直线法把租金确认为收入。"],
    "en": ["A lessor classifies a lease as a finance lease if it transfers substantially all the risks and rewards of ownership, and otherwise as an operating lease.",
           "Under a finance lease the lessor carries the net investment, the receipts and unguaranteed residual discounted at the implicit rate, and earns the rest of the gross investment as interest by the effective-interest method.",
           "Under an operating lease the lessor keeps the asset and recognises the rent as income on a straight-line basis."],
}
PRIN = {"zh": "会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
def answer(lang, v, term, pv, teaching):
    cls = "finance" if (term == "met" or pv == "met") else "operating"
    sep = "" if lang == "zh" else " "
    body = sep.join([facts(lang, v), CLAIM[(lang, "term", term)].format(**v),
                     CLAIM[(lang, "pv", pv)].format(**v), DETAIL[(lang, cls)].format(**v)])
    text = OPEN[lang] + sep + body
    return text + ("\n\n" + PRIN[lang] if teaching else "")
W17 = "60,999,999,999.39"
widest = dict(P="999,999,999.99", n="60", r="20.00", U="999,999,999.99", L="100",
              PVp=W17, FV=W17, G=W17, N=W17, UF=W17, I1=W17, nP=W17)
bounds = {}
for lang in ("zh", "en"):
    for teaching in (False, True):
        best = max(((len(answer(lang, widest, t, p, teaching)), t, p)
                    for t in ("met", "notMet") for p in ("met", "notMet")))
        bounds[(lang, teaching)] = best[0]
        print(f"  {lang}{' + 原理' if teaching else ''}: {best[0]}（最宽格 term={best[1]} presentValue={best[2]}）")
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))

s = calc(**S)
vs = dict(P=amt(S["P"]), n=str(S["n"]), r="6.00", U=amt(S["U"]), L=str(S["L"]),
          PVp=amt(s["PVp"]), FV=amt(s["FV"]), G=amt(s["G"]), N=amt(s["N"]), UF=amt(s["UF"]),
          I1=amt(s["I1"]), nP=amt(s["nP"]))
for lang in ("zh", "en"):
    a = answer(lang, vs, s["term"], s["presentValue"], True)
    print(f"== 样例回答（{lang} + 原理，{len(a)} 字符）==")
    print(a)
print("ALL MATCH" if ok else "SOME MISMATCH")
