# FAMA-79 (D1315) FA-39 企业合并：合并成本、商誉与同一控制下的初始投资成本。PO 独立复算。
# 只用标准库；金额为分，持股比例为万分之一（50.01% = 5001）。
import random

R = 10000

def rdiv(n, d):
    """n/d 半分远离零（d > 0）。"""
    s = -1 if n < 0 else 1
    q, r = divmod(abs(n), d)
    if 2 * r >= d:
        q += 1
    return s * q

def money(c):
    s = "-" if c < 0 else ""
    c = abs(c)
    return f"{s}{c // 100:,}.{c % 100:02d}"

def calc(kind, C, p, B, V, K):
    """kind: nonCommon / common。返回结果与两个论断。"""
    o = {"kind": kind, "C": C, "p": p, "B": B, "V": V, "K": K}
    if kind == "nonCommon":
        SF = rdiv(V * p, R)
        o.update(SF=SF, cost=C, NCI=V - SF)
        o["consideration"] = "exceeds" if C > SF else "notExceeds"
        o["GW"] = max(C - SF, 0)
        o["BG"] = max(SF - C, 0)
        o["entries"] = [("借", "长期股权投资", C), ("贷", "银行存款", C)]
    else:
        SB = rdiv(B * p, R)
        D = SB - C
        o.update(SB=SB, cost=SB)
        if C > SB:
            short = C - SB
            KR = min(short, K)
            RE = short - KR
            o.update(consideration="exceeds", D=short, KR=KR, RE=RE, KA=0)
            e = [("借", "长期股权投资", SB)]
            if KR: e.append(("借", "资本公积——股本溢价", KR))
            if RE: e.append(("借", "盈余公积、利润分配——未分配利润", RE))
            e.append(("贷", "银行存款", C))
        else:
            o.update(consideration="notExceeds", D=D, KR=0, RE=0, KA=D)
            e = [("借", "长期股权投资", SB), ("贷", "银行存款", C)]
            if D: e.append(("贷", "资本公积——股本溢价", D))
        o["entries"] = e
    dr = sum(a for s, _, a in o["entries"] if s == "借")
    cr = sum(a for s, _, a in o["entries"] if s == "贷")
    o["balanced"] = dr == cr
    return o

def show(name, kind, C, p, B, V, K):
    o = calc(kind, C, p, B, V, K)
    head = (f"{name}: {kind} C {money(C)} p {p/100:.2f}% B {money(B)} V {money(V)} K {money(K)} | ")
    if kind == "nonCommon":
        head += (f"份额 {money(o['SF'])} 商誉 {money(o['GW'])} 营业外收入 {money(o['BG'])} "
                 f"少数股东权益 {money(o['NCI'])} -> {o['consideration']}")
    else:
        head += (f"初始投资成本 {money(o['SB'])} 差额 {money(o['D'])} 冲资本公积 {money(o['KR'])} "
                 f"冲留存收益 {money(o['RE'])} 增资本公积 {money(o['KA'])} -> {o['consideration']}")
    print(head)
    for s, acct, a in o["entries"]:
        print(f"    {s}：{acct} {money(a)}")
    return o

ok = True
def check(cond, msg):
    global ok
    if not cond:
        ok = False
        print("MISMATCH:", msg)

S = dict(C=900000000, p=8000, B=800000000, V=1000000000, K=50000000)
print("== 样例 FA-39（非同一控制）==")
s1 = show("样例", "nonCommon", **S)
check(s1["GW"] == 100000000 and s1["NCI"] == 200000000, "样例商誉 1,000,000、少数股东权益 2,000,000")
print("== 样例切换为同一控制（用例 a）==")
s2 = show("a", "common", **S)
check(s2["SB"] == 640000000 and s2["KR"] == 50000000 and s2["RE"] == 210000000, "a")

print("== 对照用例 ==")
cases = {
    "b  非同一控制 C=7,000,000（负商誉）": ("nonCommon", dict(S, C=700000000)),
    "c  同一控制 C=6,000,000（增加资本公积）": ("common", dict(S, C=600000000)),
    "d  非同一控制 C=8,000,000（恰等于份额）": ("nonCommon", dict(S, C=800000000)),
    "d' 同一控制 C=6,400,000（恰等于初始成本）": ("common", dict(S, C=640000000)),
    "e  同一控制 K=3,000,000（资本公积足够）": ("common", dict(S, K=300000000)),
    "e' 同一控制 K=2,600,000（恰好冲完）": ("common", dict(S, K=260000000)),
    "f  非同一控制 p=100%（无少数股东）": ("nonCommon", dict(S, p=10000)),
    "g  p=50.01% B=V=1,234,567.89（舍入）": ("nonCommon", dict(S, p=5001, B=123456789, V=123456789)),
    "g' 同 g 同一控制": ("common", dict(S, p=5001, B=123456789, V=123456789)),
    "h  非同一控制 V=0": ("nonCommon", dict(S, V=0)),
}
res = {k: show(k, kind, **v) for k, (kind, v) in cases.items()}
check(res["b  非同一控制 C=7,000,000（负商誉）"]["BG"] == 100000000, "b")
check(res["c  同一控制 C=6,000,000（增加资本公积）"]["KA"] == 40000000, "c")
check(res["d  非同一控制 C=8,000,000（恰等于份额）"]["consideration"] == "notExceeds", "d")
check(res["d' 同一控制 C=6,400,000（恰等于初始成本）"]["consideration"] == "notExceeds", "d'")
check(res["e  同一控制 K=3,000,000（资本公积足够）"]["RE"] == 0, "e")
check(res["e' 同一控制 K=2,600,000（恰好冲完）"]["RE"] == 0 and res["e' 同一控制 K=2,600,000（恰好冲完）"]["KR"] == 260000000, "e'")
check(res["f  非同一控制 p=100%（无少数股东）"]["NCI"] == 0, "f")

print("== 宽度 ==")
M = 99999999999
w1 = show("w1 非同一控制最宽", "nonCommon", C=M, p=5001, B=M, V=M, K=M)
w2 = show("w2 同一控制最宽", "common", C=M, p=5001, B=0, V=M, K=0)
w3 = show("w3 最小", "nonCommon", C=1, p=10000, B=0, V=0, K=0)
print("结构上界", money(M), len(money(M)), "字符")
check(len(money(M)) == 14, "14 字符")

print("== 随机段（种子 79，20,000 组）==")
rng = random.Random(79)
def pick(lo, hi):
    c = rng.random()
    if c < 0.05: return lo
    if c < 0.10: return hi
    if c < 0.55: return rng.randint(lo, min(hi, lo + 10 ** rng.randint(1, 9)))
    return rng.randint(lo, hi)
cells, wide, unbalanced, oob = {}, 0, 0, 0
for _ in range(20000):
    kind = rng.choice(["nonCommon", "common"])
    C = pick(1, M); p = pick(5001, 10000); B = pick(0, M); V = pick(0, M); K = pick(0, M)
    o = calc(kind, C, p, B, V, K)
    cells[(kind, o["consideration"])] = cells.get((kind, o["consideration"]), 0) + 1
    if not o["balanced"]: unbalanced += 1
    if kind == "nonCommon":
        vals = [o["SF"], o["GW"], o["BG"], o["NCI"]]
        if o["GW"] - o["BG"] != C - o["SF"] or o["SF"] + o["NCI"] != V or o["SF"] > V: oob += 1
    else:
        vals = [o["SB"], o["D"], o["KR"], o["RE"], o["KA"]]
        if o["consideration"] == "exceeds":
            if o["KR"] > K or o["SB"] + o["KR"] + o["RE"] != C or o["KA"] != 0: oob += 1
        elif o["SB"] != C + o["KA"] or o["KR"] != 0 or o["RE"] != 0: oob += 1
    if any(v < 0 or len(money(v)) > 14 for v in vals): wide += 1
for k in [("nonCommon", "exceeds"), ("nonCommon", "notExceeds"), ("common", "exceeds"), ("common", "notExceeds")]:
    print(f"  格 controlType={k[0]} consideration={k[1]}: {cells.get(k, 0)}")
print("  unbalanced entries:", unbalanced)
print("  rows out of bounds:", oob)
print("  negative or wider than 14 characters:", wide)
check(len(cells) == 4 and unbalanced == 0 and oob == 0 and wide == 0, "随机段")

print("== D990 结构上界 ==")
def amt(c):
    return money(c).replace("-", "\u2212")
OPEN = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
FACTS = {
    "zh": "以银行存款 {C} 取得被合并方 {p}% 的股权：被合并方账面净资产 {B}，可辨认净资产公允价值 {V}，合并方资本公积（股本溢价）{K}。",
    "en": "Paid {C} in cash for {p}% of the acquiree: book net assets {B}, identifiable net assets at fair value {V}, acquirer's share premium {K}.",
}
CLAIM = {
    ("zh", "controlType", "nonCommon"): "非同一控制：长期股权投资按合并成本 {C} 入账，可辨认净资产公允价值份额 {SF}，少数股东权益 {NCI}。",
    ("zh", "controlType", "common"): "同一控制：长期股权投资按被合并方账面净资产的 {p}% 入账，初始投资成本 {SB}，不确认商誉。",
    ("en", "controlType", "nonCommon"): "Not under common control: the investment is carried at the {C} cost; the share of net assets at fair value is {SF} and the non-controlling interest {NCI}.",
    ("en", "controlType", "common"): "Under common control: the investment is carried at {p}% of book net assets, {SB}, with no goodwill.",
    ("zh", "nonCommon", "exceeds"): "合并成本 {C} 超过所取得份额 {SF}，差额 {GW} 在合并财务报表中确认为商誉。",
    ("zh", "nonCommon", "notExceeds"): "合并成本 {C} 不超过所取得份额 {SF}，差额 {BG} 计入当期营业外收入。",
    ("zh", "common", "exceeds"): "支付的对价 {C} 超过初始投资成本 {SB}，差额 {D} 先冲减资本公积（股本溢价）{KR}，不足部分冲减留存收益 {RE}。",
    ("zh", "common", "notExceeds"): "支付的对价 {C} 不超过初始投资成本 {SB}，差额 {KA} 计入资本公积（股本溢价）。",
    ("en", "nonCommon", "exceeds"): "The {C} cost exceeds the {SF} share, so the {GW} difference is goodwill in the consolidated statements.",
    ("en", "nonCommon", "notExceeds"): "The {C} cost does not exceed the {SF} share, so the {BG} difference is non-operating income of the period.",
    ("en", "common", "exceeds"): "The {C} paid exceeds the {SB} initial cost, so the {D} difference reduces share premium by {KR}, then retained earnings by {RE}.",
    ("en", "common", "notExceeds"): "The {C} paid does not exceed the {SB} initial cost, so the {KA} difference is added to share premium.",
}
TEACH = {
    "zh": ["参与合并的企业在合并前后均受同一方最终控制且非暂时性的，为同一控制下的企业合并：合并方按被合并方账面净资产的份额确认长期股权投资，与支付对价的差额调整资本公积（股本溢价），不足冲减的调整留存收益。",
           "其余为非同一控制下的企业合并：购买方按合并成本确认长期股权投资，合并成本超过所取得可辨认净资产公允价值份额的差额，在合并财务报表中确认为商誉。",
           "合并成本小于该份额的差额，经复核后计入当期损益。"],
    "en": ["Under common control (the same party ultimately controls both entities before and after, not transitorily) the acquirer carries the investment at its share of book net assets, and the difference from the price goes to share premium, then retained earnings.",
           "Otherwise it is carried at cost, and any excess over the share of identifiable net assets at fair value is consolidated goodwill.",
           "A shortfall below that share is, after reassessment, recognised in profit or loss."],
}
PRIN = {"zh": "会计原理：" + "".join(TEACH["zh"]) + "本页只计算，不记账。",
        "en": "Accounting principles: " + " ".join(TEACH["en"]) + " Nothing is posted."}
def answer(lang, v, kind, cons, teaching):
    sep = "" if lang == "zh" else " "
    body = sep.join([FACTS[lang].format(**v), CLAIM[(lang, "controlType", kind)].format(**v),
                     CLAIM[(lang, kind, cons)].format(**v)])
    text = OPEN[lang] + sep + body
    return text + ("\n\n" + PRIN[lang] if teaching else "")
W = "999,999,999.99"
widest = dict(C=W, p="100.00", B=W, V=W, K=W, SF=W, NCI=W, GW=W, BG=W, SB=W, D=W, KR=W, RE=W, KA=W)
bounds = {}
for lang in ("zh", "en"):
    for teaching in (False, True):
        best = max((len(answer(lang, widest, k, c, teaching)), k, c)
                   for k in ("nonCommon", "common") for c in ("exceeds", "notExceeds"))
        bounds[(lang, teaching)] = best[0]
        print(f"  {lang}{' + 原理' if teaching else ''}: {best[0]}（最宽格 controlType={best[1]} consideration={best[2]}）")
check(max(bounds.values()) <= 1200, "D990 上界 ≤ 1200")
print("  余量:", 1200 - max(bounds.values()))

def vs(o):
    keys = ["SF", "NCI", "GW", "BG", "SB", "D", "KR", "RE", "KA"]
    d = {k: amt(o[k]) for k in keys if k in o}
    d.update(C=amt(o["C"]), p=f"{o['p']/100:.2f}", B=amt(o["B"]), V=amt(o["V"]), K=amt(o["K"]))
    return d
for name, o in (("样例", s1), ("a", s2)):
    for lang in ("zh", "en"):
        a = answer(lang, vs(o), o["kind"], o["consideration"], True)
        print(f"== {name} 回答（{lang} + 原理，{len(a)} 字符）==")
        print(a)

print("== 图标路径 ==")
ICON = "M3 4h5v5H3ZM3 15h5v5H3ZM14 8h7v8h-7ZM8 6.5L14 10M8 17.5L14 14"
print(" ", ICON, len(ICON), "字符")
print("ALL MATCH" if ok else "SOME MISMATCH")
