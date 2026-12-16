# FAMA-63 (FA-32 外币报表折算) independent recompute: sample, contrast cases, field errors,
# width bounds, magnitudes against 2^53, claim reachability and a rough D990 answer-length estimate.
# Amounts are integers in cents, rates integers in ten-thousandths; Fraction only to compare the
# rounded difference with the unrounded textbook formula.
from fractions import Fraction
import random
import re

M = 99_999_999_999  # cents, 999,999,999.99 (FA-30 / FA-31 limit)
R_MAX = 999_999  # ten-thousandths, 99.9999
R_MIN = 1  # 0.0001
SCALE = 10_000
TWO53 = 2 ** 53


def yuan(c):
    s = "-" if c < 0 else ""
    i, f = divmod(abs(c), 100)
    return f"{s}{i:,}.{f:02d}"


def rate(r):
    return f"{r // SCALE}.{r % SCALE:04d}"


def units(text, places):
    neg = text.startswith("-")
    i, _, f = (text[1:] if neg else text).partition(".")
    v = int(i + f.ljust(places, "0"))
    return -v if neg else v


def R(text):
    return units(text, 4)


def rnd(cents, r):
    """cents x rate / 10000, rounded half away from zero (exact-decimal.ts roundedUnits)."""
    n = cents * r
    size = (abs(n) * 2 + SCALE) // (SCALE * 2)
    return -size if n < 0 else size


def sign(x):
    return "gain" if x > 0 else ("loss" if x < 0 else "none")


def calc(a, l, k, np_, re0, oci0, rc, rk, ravg):
    at, lt, kt, npt = rnd(a, rc), rnd(l, rc), rnd(k, rk), rnd(np_, ravg)
    re_close = re0 + npt
    oci_close = at - lt - kt - re_close
    delta = oci_close - oci0
    assert at == lt + kt + re_close + oci_close  # balances to the cent by construction
    exact = (Fraction(a - l) * rc - Fraction(k) * rk - Fraction(np_) * ravg) / SCALE - re0 - oci0
    return {"A": at, "L": lt, "K": kt, "NP": npt, "RE": re_close, "OCI": oci_close,
            "delta": delta, "equity": at - lt, "exact": exact,
            "claims": {"differenceSign": sign(delta)}}


def show(name, args):
    res = calc(*args)
    a, l, k, np_, re0, oci0, rc, rk, ravg = args
    print(f"{name}: in A {yuan(a)} L {yuan(l)} K {yuan(k)} NP {yuan(np_)} RE0 {yuan(re0)} OCI0 {yuan(oci0)}"
          f" rC {rate(rc)} rK {rate(rk)} rAvg {rate(ravg)}")
    print(f"    A' {yuan(res['A'])} L' {yuan(res['L'])} K' {yuan(res['K'])} NP' {yuan(res['NP'])}"
          f" RE_close' {yuan(res['RE'])} OCI_close' {yuan(res['OCI'])} equity {yuan(res['equity'])}"
          f" delta {yuan(res['delta'])} {res['claims']}")
    if res["exact"] != res["delta"]:
        n = int(res["exact"] * SCALE)  # exact in ten-thousandths of a cent
        text = f"{'-' if n < 0 else ''}{abs(n) // SCALE:,}.{abs(n) % SCALE:04d}"
        print(f"    unrounded formula {text} cents; rounded delta {res['delta']:,} cents")
    return res


Y = 100  # yuan -> cents
base = dict(a=2_000_000 * Y, l=800_000 * Y, k=1_000_000 * Y, np_=150_000 * Y, re0=345_000 * Y,
            oci0=152_500 * Y, rc=R("7.1"), rk=R("6.8"), ravg=R("7.05"))


def case(**changes):
    d = dict(base)
    d.update(changes)
    return (d["a"], d["l"], d["k"], d["np_"], d["re0"], d["oci0"], d["rc"], d["rk"], d["ravg"])


cases = {
    "sample": case(),
    "a rC 6.9": case(rc=R("6.9")),
    "b rC 6.9625": case(rc=R("6.9625")),
    "c net loss NP -150,000 A 1,700,000": case(np_=-150_000 * Y, a=1_700_000 * Y),
    "c2 = c with rC 6.9": case(np_=-150_000 * Y, a=1_700_000 * Y, rc=R("6.9")),
    "d negative net assets A 700,000": case(a=700_000 * Y),
    "e all rates 7.1": case(rk=R("7.1"), ravg=R("7.1")),
    "e0 = e with RE0 355,000 OCI0 0": case(rk=R("7.1"), ravg=R("7.1"), re0=355_000 * Y, oci0=0),
    "f rC 7.0 (rC < rAvg, gain)": case(rc=R("7.0")),
    "g rK 7.2 (rC > rAvg, loss)": case(rk=R("7.2")),
    "z+ NP 0 A 1,850,000": case(np_=0, a=1_850_000 * Y),
    "z- NP 0 A 1,850,000 rC 6.9": case(np_=0, a=1_850_000 * Y, rc=R("6.9")),
    "z0 NP 0 A 1,850,000 rC 6.95": case(np_=0, a=1_850_000 * Y, rc=R("6.95")),
    "q1 rounding: equal rates, exact 0": (3, 1, 1, 1, 0, 0, 5_000, 5_000, 5_000),
    "q2 rounding: NP -0.01": (1, 1, 1, -1, 0, 0, 5_000, 5_000, 5_000),
    "w1 widest gain": (M, 1, 1, -M, -M, -M, R_MAX, R_MIN, R_MAX),
    "w2 widest loss": (1, M, M, M, M, M, R_MAX, R_MAX, R_MAX),
    "w3 smallest rates": (M, M, M, M, 0, 0, R_MIN, R_MIN, R_MIN),
    "w4 widest RE_close'": (M, M, M, M, M, 0, R_MIN, R_MIN, R_MAX),
}
print("== sample and contrast cases")
results = {name: show(name, args) for name, args in cases.items()}

print("== textbook decomposition of the sample (opening net assets 1,050,000 at 6.95)")
s = results["sample"]
print("1,050,000 x (7.10 - 6.95) + 150,000 x (7.10 - 7.05) =",
      yuan(1_050_000 * 15 + 150_000 * 5), "; page delta", yuan(s["delta"]))
net = rnd(1_200_000 * Y, R("7.1"))
print("net assets x closing rate", yuan(net), "- K' - RE_close' - OCI0 =", yuan(net - s["K"] - s["RE"] - base["oci0"]))
print("w3 small amounts: 0.01 x 0.0001 ->", yuan(rnd(1, R_MIN)), "; 49.99 x 0.0001 ->", yuan(rnd(4_999, R_MIN)),
      "; 50.00 x 0.0001 ->", yuan(rnd(5_000, R_MIN)))

# Field rules: trim, required, > 20 chars or bad form -> invalid, then the range.
AMOUNT = re.compile(r"^-?\d+(?:\.\d{1,2})?$")
RATE = re.compile(r"^-?\d+(?:\.\d{1,4})?$")
RANGES = {"A": (1, M), "L": (1, M), "K": (1, M), "NP": (-M, M), "RE0": (-M, M), "OCI0": (-M, M),
          "rC": (R_MIN, R_MAX), "rK": (R_MIN, R_MAX), "rAvg": (R_MIN, R_MAX)}


def issue(field, value):
    t = value.strip()
    if t == "":
        return "required"
    is_rate = field.startswith("r")
    if len(t) > 20 or not (RATE if is_rate else AMOUNT).match(t):
        return "invalid"
    lo, hi = RANGES[field]
    v = units(t, 4 if is_rate else 2)
    return "out_of_range" if v < lo or v > hi else None


print("== field errors (length after trim, code)")
k21 = "0" * 11 + "1000000.00"
k20 = "0" * 10 + "1000000.00"
field_cases = {
    "n1": {"A": "", "rC": "7.10001", "NP": "-1000000000.00"},
    "n2": {"rK": "0", "rAvg": "100", "RE0": "abc", "L": "0"},
    "n3": {"K": k21, "rC": "-7.1"},
    "legal edges": {"K": k20, "NP": "-0", "RE0": "-999999999.99", "rC": "99.9999", "rK": "0.0001",
                    "OCI0": " 0 ", "A": "0.01"},
}
for name, fields in field_cases.items():
    print(name, {f: (len(v.strip()), issue(f, v)) for f, v in fields.items()})

print("== structural upper bounds (cents)")
T = rnd(M, R_MAX)
bounds = {"translated A' L' K' <= T": T, "|NP'| <= T": T, "|equity A'-L'| <= T": T,
          "|RE_close'| <= M + T": M + T, "|OCI_close'| <= 3T + M": 3 * T + M, "|delta| <= 3T + 2M": 3 * T + 2 * M}
for name, b in bounds.items():
    print(f"{name}: {yuan(b)} -> {len(yuan(b))} chars unsigned, {len(yuan(-b))} signed; < 2^53 {b < TWO53}")
w1, w2, w4 = results["w1 widest gain"], results["w2 widest loss"], results["w4 widest RE_close'"]
print("reached: w1 OCI_close'", yuan(w1["OCI"]), "= 2T + M - 100", w1["OCI"] == 2 * T + M - 100,
      "; w2 OCI_close'", yuan(w2["OCI"]), "= -(3T + M) + 100", w2["OCI"] == -(3 * T + M) + 100)
print("reached: w1 delta", yuan(w1["delta"]), "= 2T + 2M - 100", w1["delta"] == 2 * T + 2 * M - 100,
      "; w2 delta", yuan(w2["delta"]), "= -(3T + 2M) + 100", w2["delta"] == -(3 * T + 2 * M) + 100)
print("reached: w1 RE_close'", yuan(w1["RE"]), "= -(M + T)", w1["RE"] == -(M + T),
      "; w4 RE_close'", yuan(w4["RE"]), "= M + T", w4["RE"] == M + T)
print("reached: w1 equity", yuan(w1["equity"]), "; w2 equity", yuan(w2["equity"]))
prod = M * R_MAX
print(f"largest product before division M x 999,999 = {prod:,} ({prod:.3e}); 2^53 = {TWO53:,}; "
      f"exceeds {prod > TWO53}; doubled numerator 2 x product + 10000 = {2 * prod + SCALE:,}")
print("input echo: amount", len(yuan(M)), "signed", len(yuan(-M)), "; rate", len(rate(R_MAX)))
T_ALT = rnd(M, 9_999_999)
print(f"rejected cap 999.9999: product {M * 9_999_999:,} ({M * 9_999_999:.3e}); T {yuan(T_ALT)} ({len(yuan(T_ALT))});"
      f" 3T + 2M {yuan(-(3 * T_ALT + 2 * M))} ({len(yuan(-(3 * T_ALT + 2 * M)))}); < 2^53 {3 * T_ALT + 2 * M < TWO53}")
print("foreign RE shown (A - L - K, derived):", yuan(M - 2), "to", yuan(1 - 2 * M), len(yuan(1 - 2 * M)), "chars;",
      "foreign equity A - L:", yuan(M - 1), "to", yuan(1 - M), len(yuan(1 - M)), "chars")

print("== random (seed 63)")
rng = random.Random(63)
combos = {}
max_dev = Fraction(0)
flips = 0
for _ in range(20_000):
    top = 10_000 if rng.random() < 0.2 else 10 ** rng.randint(3, 11)
    top = min(M, top)
    a, l, k = rng.randint(1, top), rng.randint(1, top), rng.randint(1, top)
    np_ = 0 if rng.random() < 0.05 else rng.randint(-top, top)
    rc = rng.randint(1, 120_000) if rng.random() < 0.5 else rng.randint(1, R_MAX)
    rk = rc if rng.random() < 0.1 else rng.randint(max(1, rc - 5_000), min(R_MAX, rc + 5_000))
    ravg = rc if rng.random() < 0.1 else rng.randint(max(1, rc - 5_000), min(R_MAX, rc + 5_000))
    re0 = rng.randint(-top, top)
    oci0 = 0 if rng.random() < 0.5 else rng.randint(-top, top)
    if rng.random() < 0.3:  # opening difference chosen so that the unrounded difference is about zero
        guess = (Fraction(a - l) * rc - Fraction(k) * rk - Fraction(np_) * ravg) / SCALE - re0
        oci0 = max(-M, min(M, round(guess)))
    res = calc(a, l, k, np_, re0, oci0, rc, rk, ravg)
    max_dev = max(max_dev, abs(res["exact"] - res["delta"]))
    if sign(res["delta"]) != sign(res["exact"]):
        flips += 1
    key = (res["claims"]["differenceSign"], "NP>0" if np_ > 0 else ("NP<0" if np_ < 0 else "NP=0"))
    combos[key] = combos.get(key, 0) + 1
for key in sorted(combos):
    print(key, combos[key])
print(f"max |rounded - unrounded| = {float(max_dev):.4f} cents (< 2); sign differs from the unrounded "
      f"formula in {flips} of 20,000")

print("== answer length estimate (design margin only)")
W_A, W_S, W_R = "99,999,899,999.00", "-99,999,899,999.00", "99.9999"
W_RE, W_D = "-100,999,899,998.99", "-301,999,699,996.98"
W_IN, W_INS = "999,999,999.99", "-999,999,999.99"
zh = {
    "facts": f"境外子公司资产 {W_IN}、负债 {W_IN}、实收资本 {W_IN}，本年净利润 {W_INS}（外币）；期初未分配利润 {W_INS} 元，期初外币报表折算差额 {W_INS} 元；期末汇率 {W_R}，实收资本的历史汇率 {W_R}，平均汇率 {W_R}。",
    "lines": f"资产、负债按期末汇率折算为 {W_A} 元与 {W_A} 元；实收资本按历史汇率折算为 {W_A} 元；净利润按平均汇率折算为 {W_S} 元，期末未分配利润 {W_RE} 元。",
    "gain": f"本年外币报表折算差额 {W_D} 元，贷记其他综合收益；期末其他综合收益（外币报表折算差额）余额 {W_D} 元，资产负债表平衡。",
    "loss": f"本年外币报表折算差额 {W_D} 元，借记其他综合收益；期末其他综合收益（外币报表折算差额）余额 {W_D} 元，资产负债表平衡。",
    "none": f"本年外币报表折算差额为 0；期末其他综合收益（外币报表折算差额）余额 {W_D} 元，资产负债表平衡。",
    "teach": "原则：资产、负债按资产负债表日的即期汇率折算，所有者权益项目除未分配利润外按发生时的即期汇率折算，利润表项目按平均汇率折算；产生的外币财务报表折算差额在资产负债表的其他综合收益项目下列示；每行先舍入到分，差额为倒挤数。",
}
en = {
    "facts": f"The foreign subsidiary has assets {W_IN}, liabilities {W_IN}, paid-in capital {W_IN} and net profit {W_INS} (foreign currency); opening retained earnings {W_INS} and opening translation difference {W_INS} (RMB); closing rate {W_R}, historical rate of capital {W_R}, average rate {W_R}.",
    "lines": f"Assets and liabilities at the closing rate are {W_A} and {W_A}; capital at the historical rate is {W_A}; net profit at the average rate is {W_S}, so closing retained earnings are {W_RE}.",
    "gain": f"This year's translation difference of {W_D} is credited to other comprehensive income; the closing balance is {W_D} and the balance sheet balances.",
    "loss": f"This year's translation difference of {W_D} is debited to other comprehensive income; the closing balance is {W_D} and the balance sheet balances.",
    "none": f"This year's translation difference is 0; the closing balance is {W_D} and the balance sheet balances.",
    "teach": "Principle: assets and liabilities at the closing spot rate, equity other than retained earnings at historical rates, income at the average rate; the difference sits in other comprehensive income; each line rounds to the cent and the difference is the residual.",
}
for lang, t in (("zh", zh), ("en", en)):
    for teaching in (False, True):
        best = max(len(" ".join([t["facts"], t["lines"], t[c]] + ([t["teach"]] if teaching else [])))
                   for c in ("gain", "loss", "none"))
        print(lang, "teaching" if teaching else "plain", best)
