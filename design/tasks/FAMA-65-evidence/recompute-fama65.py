# FAMA-65 (D1258): independent recompute of MA-27, financial leverage, total leverage and the
# EPS indifference point. Standard library only: integers and fractions, no floats.
# Money is in cents, the tax rate in hundredths of a percent, shares are whole numbers.
import random
from fractions import Fraction as Q

CAP = 99_999_999_999          # 999,999,999.99 yuan in cents
SHARES_CAP = 9_999_999_999
TAX_CAP = 9_999               # 99.99 %

def rnd(q, places):
    """q rounded half away from zero to whole units of 10^-places."""
    n = q * (10 ** places)
    neg = n < 0
    n = -n if neg else n
    units = (n.numerator * 2 + n.denominator) // (n.denominator * 2)
    return -units if neg else units

def fixed(units, places, group=True):
    sign = "-" if units < 0 else ""
    size = -units if units < 0 else units
    whole, frac = divmod(size, 10 ** places)
    w = f"{whole:,}" if group else str(whole)
    return f"{sign}{w}.{str(frac).rjust(places, '0')}" if places else f"{sign}{w}"

def money_in(c):
    return fixed(c, 2, False)

def calc(M, F, I, PD, t, N, dN, dI):
    """All inputs already valid; returns a dict of exact and shown values."""
    if M <= F:
        return {"status": "invalid", "code": "ebit_not_positive"}
    u = Q(10000 - t, 10000)                    # 1 - T
    e = M - F
    plans = {"A": (I, N + dN), "B": (I + dI, N)}
    out = {"status": "calculated", "EBIT": e, "DOL": Q(M, e)}
    a = {}
    for p, (ip, np_) in plans.items():
        a[p] = ip + Q(PD) / u
        out["EPS" + p] = ((e - ip) * u - PD) / Q(np_ * 100)   # yuan per share
        if e > a[p]:
            out["DFL" + p] = Q(e) / (e - a[p])
            out["DTL" + p] = Q(M) / (e - a[p])
        else:
            out["DFL" + p] = out["DTL" + p] = None
    star = I + Q(PD) / u + Q(dI * (N + dN), dN)
    out["star"] = star
    out["EPSstar"] = Q(dI) * u / Q(dN * 100)
    out["choice"] = "debt" if e > star else "equity" if e < star else "indifferent"
    out["leverageDefined"] = ("both" if e > a["B"] else "equityOnly" if e > a["A"] else "neither")
    out["a"] = a
    return out

def shown(r):
    if r["status"] != "calculated":
        return f"invalid {r['code']}"
    ratio = lambda q: "-" if q is None else fixed(rnd(q, 2), 2)
    parts = [
        f"EBIT {fixed(r['EBIT'], 2)}",
        f"DOL {ratio(r['DOL'])}",
        f"A: DFL {ratio(r['DFLA'])} DTL {ratio(r['DTLA'])} EPS {fixed(rnd(r['EPSA'], 4), 4)}",
        f"B: DFL {ratio(r['DFLB'])} DTL {ratio(r['DTLB'])} EPS {fixed(rnd(r['EPSB'], 4), 4)}",
        f"EBIT* {fixed(rnd(r['star'], 0), 2)} EPS* {fixed(rnd(r['EPSstar'], 4), 4)}",
        f"{r['choice']} / {r['leverageDefined']}",
    ]
    return "\n    ".join(parts)

def yuan(s):
    """'1,234.56' style input -> cents."""
    w, _, f = s.replace(",", "").partition(".")
    return int(w) * 100 + int((f + "00")[:2])

SAMPLE = dict(M="3000000.00", F="1400000.00", I="200000.00", PD="75000.00", T="25.00",
              N="1000000", dN="200000", dI="200000.00")

def run(change=None):
    x = dict(SAMPLE, **(change or {}))
    args = (yuan(x["M"]), yuan(x["F"]), yuan(x["I"]), yuan(x["PD"]), yuan(x["T"]),
            int(x["N"]), int(x["dN"]), yuan(x["dI"]))
    return x, calc(*args)

def show(label, change=None):
    x, r = run(change)
    keys = " ".join(f"{k} {x[k]}" for k in SAMPLE)
    print(f"{label}: in {keys}")
    print("    " + shown(r))
    return r

print("MA-27 recompute (FAMA-65, D1258)")
s = show("sample")
CASES = [
    ("b indifferent F 1,500,000", {"F": "1500000.00"}),
    ("c equity/both F 1,700,000", {"F": "1700000.00"}),
    ("c+ EBIT = EBIT* + 0.01", {"F": "1499999.99"}),
    ("c- EBIT = EBIT* - 0.01", {"F": "1500000.01"}),
    ("d equity/equityOnly F 2,600,000", {"F": "2600000.00"}),
    ("e EBIT = a_B F 2,500,000", {"F": "2500000.00"}),
    ("e+ EBIT = a_B + 0.01", {"F": "2499999.99"}),
    ("f EBIT = a_A F 2,700,000", {"F": "2700000.00"}),
    ("f+ EBIT = a_A + 0.01", {"F": "2699999.99"}),
    ("g neither F 2,900,000", {"F": "2900000.00"}),
    ("p0 PD 0", {"PD": "0.00"}),
    ("p0t PD 0 and T 0", {"PD": "0.00", "T": "0.00"}),
    ("t0 T 0 (PD 75,000)", {"T": "0.00"}),
    ("x0 no fixed cost no interest no PD", {"F": "0.00", "I": "0.00", "PD": "0.00"}),
    ("h rounding DTL vs DOL x DFL", {"F": "1300000.00"}),
    ("ri rule F = M", {"F": "3000000.00"}),
    ("ri+ rule F = M + 0.01", {"F": "3000000.01"}),
]
results = {"sample": s}
for label, change in CASES:
    results[label.split()[0]] = show(label, change)

h = results["h"]
dol = rnd(h["DOL"], 2)
for p in "AB":
    prod = rnd(Q(dol, 100) * Q(rnd(h["DFL" + p], 2), 100), 2)
    print(f"h plan {p}: DTL {fixed(rnd(h['DTL' + p], 2), 2)} shown DOL x shown DFL {fixed(prod, 2)}"
          f" equal {rnd(h['DTL' + p], 2) == prod}")

print("sample checks:")
print("    EPS_A = EPS_B at EBIT*:", run({"F": "1500000.00"})[1]["EPSA"] == run({"F": "1500000.00"})[1]["EPSB"]
      == s["EPSstar"])
print("    EBIT* = a_B + dI*N/dN:", s["star"] == s["a"]["B"] + Q(200000_00 * 1000000, 200000))
print("    PD 0: EBIT* same for T 25 and T 0:", results["p0"]["star"] == results["p0t"]["star"])

# Width corners (analytic bounds checked by construction)
print("width:")
w_dol = calc(CAP, CAP - 1, 0, 0, 0, 1, 1, 1)
print(f"    wDOL M max F = M - 0.01: DOL {fixed(rnd(w_dol['DOL'], 2), 2)} ({len(fixed(rnd(w_dol['DOL'], 2), 2))} chars)")
# u = 9999 coprime with 10000; 9999*(e-I) - 10000*PD = 1 with e - I = 9999, PD = 9998
e = CAP
wA = calc(CAP, 0, e - 9999, 9998, 1, 1, 1, 1)
txt = fixed(rnd(wA["DTLA"], 2), 2)
print(f"    wA F 0 I {money_in(e - 9999)} PD 99.98 T 0.01: DFL_A = DTL_A {txt} ({len(txt)} chars)"
      f" exact {wA['DTLA'] == CAP * 9999}")
wB = calc(CAP, 0, 0, 9998, 1, 1, 1, e - 9999)
txt = fixed(rnd(wB["DTLB"], 2), 2)
print(f"    wB F 0 I 0 dI {money_in(e - 9999)} PD 99.98 T 0.01: DFL_B = DTL_B {txt} ({len(txt)} chars)"
      f" {wB['choice']} / {wB['leverageDefined']}")
# bound proof: denominator (u(e-a_I) - 10000 PD)/u >= 1/u cents, so ratio <= M_cents * u <= CAP * 9999
print(f"    ratio bound CAP * 9999 = {fixed(CAP * 9999 * 100, 2)} ({len(fixed(CAP * 9999 * 100, 2))} chars)")
wS = calc(CAP, 0, CAP, CAP, TAX_CAP, SHARES_CAP, 1, CAP)
txt = fixed(rnd(wS["star"], 0), 2)
print(f"    wS EBIT* max (I, PD, dI max, T 99.99, N max, dN 1): {txt} ({len(txt)} chars)")
wE = calc(CAP, 0, 0, 0, 0, 1, 1, 1)
txt = fixed(rnd(wE["EPSB"], 4), 4)
print(f"    wE EPS_B max (F 0 I 0 PD 0 T 0 N 1 dI 0.01): {txt} ({len(txt)} chars); EPS* {fixed(rnd(calc(CAP, 0, 0, 0, 0, 1, 1, CAP)['EPSstar'], 4), 4)} (dI max, dN 1)")
wN = calc(CAP, CAP - 1, CAP, CAP, 0, 1, 1, CAP)
txt = fixed(rnd(wN["EPSB"], 4), 4)
print(f"    wN EPS_B min (F = M - 0.01, I, PD, dI max, T 0, N 1): {txt} ({len(txt)} chars)")
print(f"    wN EPS_A {fixed(rnd(wN['EPSA'], 4), 4)}")

# Seeded random check: 5 reachable branches, 4 unreachable never seen, DFL_B > DFL_A
rng = random.Random(65)
seen = {}
dfl_ok = True
eps_ok = True
for i in range(20000):
    N = rng.randint(1, 10 ** rng.randint(1, 10) - 1)
    dN = rng.randint(1, 10 ** rng.randint(1, 10) - 1)
    t = rng.choice([0, 2500, rng.randint(0, TAX_CAP)])
    PD = rng.choice([0, rng.randint(0, 10 ** rng.randint(2, 11) - 1)])
    I = rng.randint(0, 10 ** rng.randint(2, 11) - 1)
    dI = rng.randint(1, 10 ** rng.randint(2, 11) - 1)
    M = rng.randint(1, CAP)
    if i % 4 == 0:
        # equality mode: make EBIT* whole cents and set EBIT to it
        t, PD = 0, 0
        dI = dN * rng.randint(1, 50)
        star = I + dI * (N + dN) // dN
        if star > CAP or I > CAP or dI > CAP:
            continue
        M = rng.randint(star, CAP)
        F = M - star
        if F == M:
            continue
    else:
        F = rng.randint(0, M - 1)
    if min(I, PD, dI) < 0 or max(I, PD, dI, M) > CAP or max(N, dN) > SHARES_CAP:
        continue
    r = calc(M, F, I, PD, t, N, dN, dI)
    key = (r["choice"], r["leverageDefined"])
    seen[key] = seen.get(key, 0) + 1
    if r["DFLA"] is not None and r["DFLB"] is not None and not r["DFLB"] > r["DFLA"]:
        dfl_ok = False
    order = (r["EPSB"] > r["EPSA"], r["EPSB"] == r["EPSA"], r["EPSB"] < r["EPSA"])
    want = {"debt": (True, False, False), "indifferent": (False, True, False),
            "equity": (False, False, True)}[r["choice"]]
    if order != want:
        eps_ok = False
for key in [("debt", "both"), ("indifferent", "both"), ("equity", "both"),
            ("equity", "equityOnly"), ("equity", "neither")]:
    print(f"random seed 65 {key} {seen.get(key, 0)}")
for key in [("debt", "equityOnly"), ("debt", "neither"),
            ("indifferent", "equityOnly"), ("indifferent", "neither")]:
    print(f"unreachable {key} seen: {key in seen}")
print("DFL_B > DFL_A whenever both defined:", dfl_ok)
print("EPS order matches choice:", eps_ok)

# Rounding ties (review of #1072): the choice is judged on exact values, but the shown EBIT and
# EBIT* (cents) or the shown EPS of the two plans (4 places) can be equal. shownTie is "none"
# when indifferent; otherwise "ebit" when shown EBIT = shown EBIT*, else "eps" when the shown EPS
# are equal, else "none".
def tie(r):
    if r["status"] != "calculated" or r["choice"] == "indifferent":
        return "none"
    if r["EBIT"] == rnd(r["star"], 0):
        return "ebit"
    if rnd(r["EPSA"], 4) == rnd(r["EPSB"], 4):
        return "eps"
    return "none"

print("rounding:")
h2 = calc(1000000, 990000, 3300, 0, 2500, 1000000, 200000, 20000000)
dol, dfl = rnd(h2["DOL"], 2), rnd(h2["DFLA"], 2)
prod = rnd(Q(dol, 100) * Q(dfl, 100), 2)
print(f"    h2 M 10000.00 F 9900.00 I 33.00 PD 0: DOL {fixed(dol, 2)} DFL_A {fixed(dfl, 2)}"
      f" DTL_A {fixed(rnd(h2['DTLA'], 2), 2)} shown product {fixed(prod, 2)}"
      f" {h2['choice']} / {h2['leverageDefined']}")
WIT = [
    ("z", (100, 0, 0, 0, 0, 298, 3, 1)),
    ("z+", (100, 0, 0, 0, 0, 987, 10, 1)),
    ("q1", (100, 0, 0, 0, 0, 1000000, 1000000, 100)),
    ("q2", (100, 0, 0, 0, 0, 1, 1000, 100)),
    ("q3", (100, 0, 10100, 0, 0, 10000, 1, 1)),
]
for label, args in WIT:
    r = calc(*args)
    M, F, I, PD, t, N, dN, dI = args
    print(f"    {label} M {money_in(M)} F {money_in(F)} I {money_in(I)} PD {money_in(PD)} T {money_in(t)}"
          f" N {N} dN {dN} dI {money_in(dI)}:"
          f" EBIT {fixed(r['EBIT'], 2)} EBIT* {fixed(rnd(r['star'], 0), 2)} exact EBIT* {r['star']}"
          f" EPS {fixed(rnd(r['EPSA'], 4), 4)} / {fixed(rnd(r['EPSB'], 4), 4)}"
          f" {r['choice']} / {r['leverageDefined']} / {tie(r)}")
for label in ["sample", "b", "c", "c+", "c-", "d", "e", "e+", "f", "f+", "g", "h"]:
    print(f"    tie {label}: {tie(results[label])}")

# Seeded search over small inputs, where ties are common, for every (choice, leverageDefined,
# shownTie) combination; prints the first witness of each.
rng = random.Random(651)
found = {}
count = {}
for i in range(200000):
    M = rng.randint(1, 10 ** rng.randint(1, 6))
    F = rng.randint(0, M - 1)
    I = rng.choice([0, rng.randint(0, 10 ** rng.randint(1, 6))])
    PD = rng.choice([0, rng.randint(0, 10 ** rng.randint(1, 4))])
    t = rng.choice([0, 2500, rng.randint(0, TAX_CAP)])
    N = rng.randint(1, 10 ** rng.randint(1, 10) - 1)
    dN = rng.randint(1, 10 ** rng.randint(1, 10) - 1)
    dI = rng.randint(1, 10 ** rng.randint(0, 6))
    if i % 4 == 0:
        t, PD = 0, 0
        dI = dN * rng.randint(1, 3)
        star = I + dI * (N + dN) // dN
        if star > CAP or star < 1:
            continue
        M = rng.randint(star + (1 if star == 0 else 0), max(star, 1) * 2)
        F = M - star
        if F >= M:
            continue
    if max(M, I, PD, dI) > CAP or max(N, dN) > SHARES_CAP:
        continue
    r = calc(M, F, I, PD, t, N, dN, dI)
    key = (r["choice"], r["leverageDefined"], tie(r))
    count[key] = count.get(key, 0) + 1
    found.setdefault(key, (M, F, I, PD, t, N, dN, dI))
ALL = [(c, l, k) for c in ("debt", "indifferent", "equity")
       for l in ("both", "equityOnly", "neither") for k in ("none", "eps", "ebit")]
for key in ALL:
    w = found.get(key)
    if w:
        M, F, I, PD, t, N, dN, dI = w
        print(f"    seed 651 {key} {count[key]} first M {money_in(M)} F {money_in(F)} I {money_in(I)}"
              f" PD {money_in(PD)} T {money_in(t)} N {N} dN {dN} dI {money_in(dI)}")
    else:
        print(f"    seed 651 {key} 0")
