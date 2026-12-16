# FAMA-64 (D1256): PO's independent recompute of FA-33 held for sale. Standard library only.
# Run from the repo root: python design/tasks/FAMA-64-evidence/recompute-fama64.py > out.txt
import random
import re

M = 99_999_999_999  # input cap in cents
AMOUNT = re.compile(r"^-?\d+(?:\.\d{1,2})?$")
FIELDS = ["cost", "accumulatedDepreciation", "priorImpairment",
          "classificationFairValue", "classificationCostsToSell",
          "closingFairValue", "closingCostsToSell"]
SHORT = ["C", "AD", "I0", "FV0", "CS0", "FV1", "CS1"]


def cents(text):
    neg = text.startswith("-")
    i, _, f = (text[1:] if neg else text).partition(".")
    v = int((i or "0") + f.ljust(2, "0"))
    return -v if neg else v


def field_issue(field, value):
    text = (value or "").strip()
    if text == "":
        return "required"
    if len(text) > 20 or not AMOUNT.match(text):
        return "invalid"
    low = 1 if field == "cost" else 0
    v = cents(text)
    return "out_of_range" if v < low or v > M else None


def money(c):
    s = "-" if c < 0 else ""
    c = abs(c)
    return f"{s}{c // 100:,}.{c % 100:02d}"


def calculate(raw):
    issues = [(f, field_issue(f, raw.get(f))) for f in FIELDS]
    issues = [(f, code) for f, code in issues if code]
    if issues:
        return {"status": "field", "issues": issues}
    v = {f: cents(raw[f].strip()) for f in FIELDS}
    C, AD, I0 = v["cost"], v["accumulatedDepreciation"], v["priorImpairment"]
    FV0, CS0 = v["classificationFairValue"], v["classificationCostsToSell"]
    FV1, CS1 = v["closingFairValue"], v["closingCostsToSell"]
    rules = []
    if AD + I0 > C:
        rules.append("book_value_negative")
    if CS0 > FV0:
        rules.append("classification_net_negative")
    if CS1 > FV1:
        rules.append("closing_net_negative")
    if rules:
        return {"status": "invalid", "rules": rules}
    BV = C - AD - I0
    NRV0 = FV0 - CS0
    L0 = max(BV - NRV0, 0)
    CA0 = min(BV, NRV0)
    NRV1 = FV1 - CS1
    D1 = NRV1 - CA0
    L1 = R = U = 0
    if D1 < 0:
        L1, CA1, remeasurement = -D1, NRV1, "impairment"
    elif D1 == 0:
        CA1, remeasurement = CA0, "none"
    else:
        R = min(D1, L0)
        U = D1 - R
        CA1 = CA0 + R
        remeasurement = "reversal" if D1 <= L0 else "capped"
    classification = "impaired" if L0 > 0 else "none"
    net = L0 + L1 - R
    assert CA1 == min(BV, NRV1)
    assert net == BV - CA1 and 0 <= net <= M
    for x in (BV, NRV0, L0, CA0, NRV1, L1, R, U, CA1, net):
        assert 0 <= x <= M
    return {"status": "calculated", "BV": BV, "NRV0": NRV0, "L0": L0, "CA0": CA0,
            "NRV1": NRV1, "D1": D1, "L1": L1, "R": R, "U": U, "CA1": CA1, "net": net,
            "claims": {"classification": classification, "remeasurement": remeasurement}}


SAMPLE = {"cost": "1000000.00", "accumulatedDepreciation": "400000.00",
          "priorImpairment": "50000.00", "classificationFairValue": "520000.00",
          "classificationCostsToSell": "20000.00", "closingFairValue": "540000.00",
          "closingCostsToSell": "15000.00"}
D = {**SAMPLE, "classificationFairValue": "600000.00"}
MAX = "999999999.99"
CASES = [
    ("sample", SAMPLE),
    ("a capped FV1 600,000", {**SAMPLE, "closingFairValue": "600000.00"}),
    ("b impairment FV1 480,000", {**SAMPLE, "closingFairValue": "480000.00"}),
    ("c none FV1 520,000 CS1 20,000", {**SAMPLE, "closingFairValue": "520000.00",
                                       "closingCostsToSell": "20000.00"}),
    ("d FV0 600,000", D),
    ("e d + FV1 600,000", {**D, "closingFairValue": "600000.00"}),
    ("f d + FV1 565,000", {**D, "closingFairValue": "565000.00"}),
    ("g NRV0 = BV (FV0 570,000)", {**SAMPLE, "classificationFairValue": "570000.00"}),
    ("r= NRV1 550,000.00", {**SAMPLE, "closingFairValue": "565000.00"}),
    ("r+ NRV1 550,000.01", {**SAMPLE, "closingFairValue": "565000.01"}),
    ("z0 C = AD, BV 0", {**SAMPLE, "cost": "100000.00", "accumulatedDepreciation": "100000.00",
                         "priorImpairment": "0"}),
    ("k FV1 = CS1, NRV1 0", {**SAMPLE, "closingFairValue": "15000.00"}),
    ("w1 widest L0 and R", {"cost": MAX, "accumulatedDepreciation": "0",
                            "priorImpairment": "0", "classificationFairValue": "0",
                            "classificationCostsToSell": "0", "closingFairValue": MAX,
                            "closingCostsToSell": "0"}),
    ("w2 widest L1", {"cost": MAX, "accumulatedDepreciation": "0", "priorImpairment": "0",
                      "classificationFairValue": MAX, "classificationCostsToSell": "0",
                      "closingFairValue": "0", "closingCostsToSell": "0"}),
    ("w3 widest U", {"cost": "0.01", "accumulatedDepreciation": "0.01", "priorImpairment": "0",
                     "classificationFairValue": "0", "classificationCostsToSell": "0",
                     "closingFairValue": MAX, "closingCostsToSell": "0"}),
    ("n1", {**SAMPLE, "cost": "", "accumulatedDepreciation": "abc",
            "classificationCostsToSell": "-0.01"}),
    ("n2", {**SAMPLE, "cost": "-0", "closingFairValue": "1000000000.00",
            "priorImpairment": "-0"}),
    ("n3", {**SAMPLE, "cost": "000000000001000000.00", "closingCostsToSell": "1.001"}),
    ("n3' 20 chars", {**SAMPLE, "cost": "00000000001000000.00"}),
    ("rb AD + I0 > C", {**SAMPLE, "priorImpairment": "600000.01"}),
    ("rb= AD + I0 = C", {**SAMPLE, "priorImpairment": "600000.00"}),
    ("rc0 CS0 > FV0", {**SAMPLE, "classificationCostsToSell": "520000.01"}),
    ("rc1 CS1 > FV1", {**SAMPLE, "closingCostsToSell": "540000.01"}),
    ("rall three rules", {**SAMPLE, "priorImpairment": "600000.01",
                          "classificationCostsToSell": "520000.01",
                          "closingCostsToSell": "540000.01"}),
]


def show(name, raw):
    print(f"{name}: in " + " ".join(f"{s} {raw[f]}" for s, f in zip(SHORT, FIELDS)))
    r = calculate(raw)
    if r["status"] == "field":
        print("    field " + " ".join(f"{f}:{c}" for f, c in r["issues"]))
    elif r["status"] == "invalid":
        print("    invalid " + " ".join(r["rules"]))
    else:
        keys = ["BV", "NRV0", "L0", "CA0", "NRV1", "D1", "L1", "R", "U", "CA1", "net"]
        print("    " + " ".join(f"{k} {money(r[k])}" for k in keys) + f" {r['claims']}")
    return r


results = {name: show(name, raw) for name, raw in CASES}

print(f"cap M {money(M)} -> {len(money(M))} chars; every shown amount lies in [0, M]")
w = {k: results[k] for k in ("w1 widest L0 and R", "w2 widest L1", "w3 widest U")}
print("reached: w1 L0 = M", w["w1 widest L0 and R"]["L0"] == M,
      "; w1 R = M", w["w1 widest L0 and R"]["R"] == M,
      "; w2 L1 = M", w["w2 widest L1"]["L1"] == M,
      "; w3 U = M", w["w3 widest U"]["U"] == M)

branches = {}
for name, r in results.items():
    if r["status"] == "calculated":
        key = (r["claims"]["classification"], r["claims"]["remeasurement"])
        branches.setdefault(key, name)
for key in sorted(branches):
    print("branch", key, "first witness:", branches[key])

rng = random.Random(64)
seen = {}
for _ in range(20_000):
    scale = rng.choice([100_00, 10_000_00, 1_000_000_00, M])
    C = rng.randint(1, scale)
    AD = rng.randint(0, C)
    I0 = rng.randint(0, C - AD) if rng.random() < 0.5 else 0
    BV = C - AD - I0
    FV0 = rng.randint(0, scale)
    CS0 = rng.randint(0, FV0 // 10 + 1) if FV0 else 0
    if rng.random() < 0.1:
        FV0, CS0 = BV + CS0, CS0
    FV1 = rng.randint(0, scale)
    CS1 = rng.randint(0, FV1 // 10 + 1) if FV1 else 0
    if rng.random() < 0.1:
        FV1 = FV0 - CS0 + CS1
    raw = dict(zip(FIELDS, (money(x).replace(",", "") for x in (C, AD, I0, FV0, CS0, FV1, CS1))))
    r = calculate(raw)
    if r["status"] == "calculated":
        key = (r["claims"]["classification"], r["claims"]["remeasurement"])
        seen[key] = seen.get(key, 0) + 1
for key in sorted(seen):
    print("random seed 64", key, seen[key])
print("unreachable ('none', 'reversal') seen:", ("none", "reversal") in seen)
