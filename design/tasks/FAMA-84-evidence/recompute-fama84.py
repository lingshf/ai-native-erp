# FAMA-84 (D1326) FA-41 defined benefit plan: the PO's independent recompute (rule 34).
# Standard library only. Money in integer cents, the discount rate in hundredths of a percent;
# the only rounding is the two interest amounts, each half up to the cent.
# Run in FAMA-84-evidence/ with PYTHONIOENCODING=utf-8:
#   python recompute-fama84.py > recompute-fama84.out.txt
import random
import re

MAX = 99_999_999_999  # 999,999,999.99 in cents
RATE_MAX = 10_000  # 100.00 % in hundredths of a percent
problems = []


def check(cond, label):
    if not cond:
        problems.append(label)
        print("MISMATCH:", label)


def money(cents):
    sign = "-" if cents < 0 else ""
    cents = abs(cents)
    return f"{sign}{cents // 100:,}.{cents % 100:02d}"


def rate_text(r):
    return f"{r // 100}.{r % 100:02d}"


def interest(base, r):
    """base cents x r hundredths of a percent, half up to the cent (both factors >= 0)."""
    return (base * r + 5_000) // 10_000


FIELDS = ["openingObligation", "openingAssets", "discountRate", "currentServiceCost",
          "contributions", "benefitsPaid", "closingObligation", "closingAssets"]


def calc(dbo0, a0, r, sc, c, b, dbo1, a1):
    ic = interest(dbo0, r)
    ii = interest(a0, r)
    if b > dbo0 + sc + ic or b > a0 + ii + c:
        return {"status": "invalid", "rule": "benefits_exceed_balance"}
    if a0 > dbo0 or a1 > dbo1:
        return {"status": "invalid", "rule": "plan_surplus"}
    exp_dbo = dbo0 + sc + ic - b
    exp_a = a0 + ii + c - b
    agl = dbo1 - exp_dbo  # > 0 actuarial loss
    ra = a1 - exp_a  # > 0 return above interest income
    ni = ic - ii
    pl = sc + ni
    oci = ra - agl  # < 0 loss
    nl0 = dbo0 - a0
    nl1 = dbo1 - a1
    claim = "loss" if oci < 0 else "gain" if oci > 0 else "none"
    return {"status": "valid", "ic": ic, "ii": ii, "ni": ni, "expDbo": exp_dbo, "expA": exp_a,
            "agl": agl, "ra": ra, "pl": pl, "oci": oci, "nl0": nl0, "nl1": nl1,
            "remeasurement": claim}


# ---- wording (the book's Claim table, verbatim) ----
CLAIM = {
    "loss": {
        "zh": "重新计量为损失 {OCI}，计入其他综合收益，以后不转入损益：{OB}，{AS}。",
        "en": "Remeasurements are a loss of {OCI}, in other comprehensive income and never reclassified: {OB}; {AS}.",
    },
    "gain": {
        "zh": "重新计量为利得 {OCI}，计入其他综合收益，以后不转入损益：{OB}，{AS}。",
        "en": "Remeasurements are a gain of {OCI}, in other comprehensive income and never reclassified: {OB}; {AS}.",
    },
    "none": {
        "zh": "重新计量合计为 0.00，其他综合收益不变：{OB}，{AS}。",
        "en": "Remeasurements net to 0.00, so other comprehensive income is unchanged: {OB}; {AS}.",
    },
}
OBLIGATION = {  # by the sign of AGL
    "zh": {1: "义务的精算损失 {X}", -1: "义务的精算利得 {X}", 0: "义务没有精算利得或损失"},
    "en": {1: "an actuarial loss of {X} on the obligation", -1: "an actuarial gain of {X} on the obligation",
           0: "no actuarial gain or loss on the obligation"},
}
ASSETS = {  # by the sign of RA
    "zh": {1: "计划资产回报比利息收入多 {X}", -1: "计划资产回报比利息收入少 {X}", 0: "计划资产回报等于利息收入"},
    "en": {1: "plan assets returned {X} more than interest income",
           -1: "plan assets returned {X} less than interest income",
           0: "plan assets returned exactly interest income"},
}
FACT = {
    "zh": "义务期初 {DBO0}、期末 {DBO1}；计划资产期初 {A0}、期末 {A1}；折现率 {R}%；当期服务成本 {SC}；缴存额 {C}；支付的福利 {B}。",
    "en": "Obligation {DBO0} to {DBO1}; plan assets {A0} to {A1}; discount rate {R}%; service cost {SC}; contributions {C}; benefits paid {B}.",
}
RESULT = {
    "zh": "计入当期损益 {PL}：服务成本 {SC} 加净利息 {NI}（利息费用 {IC} 减利息收入 {II}）；期末净负债 {NL1}。",
    "en": "Profit or loss bears {PL}: service cost {SC} plus net interest {NI} ({IC} interest cost less {II} interest income); closing net liability {NL1}.",
}
TEACHING = {
    "zh": [
        "设定受益计划的净负债等于设定受益义务现值减计划资产公允价值。",
        "当期服务成本与净利息（期初净负债乘以折现率，即利息费用减利息收入）计入当期损益。",
        "精算利得或损失与计划资产回报扣除利息收入后的部分属于重新计量，计入其他综合收益，以后不得转入损益。",
    ],
    "en": [
        "The net defined benefit liability is the present value of the obligation less the fair value of plan assets.",
        "Service cost and net interest (the opening net liability times the discount rate) go to profit or loss.",
        "Actuarial gains and losses and the return on plan assets excluding interest income are remeasurements, in other comprehensive income and never reclassified.",
    ],
}
OPENING = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
           "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
PRINCIPLES = {"zh": "会计原理：" + "".join(TEACHING["zh"]) + "本页只计算，不记账。",
              "en": "Accounting principles: " + " ".join(TEACHING["en"]) + " Nothing is posted."}


def sign(x):
    return (x > 0) - (x < 0)


def fill(template, values):
    out = template
    for k, v in values.items():
        out = out.replace("{" + k + "}", v)
    assert "{" not in out, out
    return out


def claim_text(lang, claim, oci_abs, agl, ra):
    ob = fill(OBLIGATION[lang][sign(agl)], {"X": money(abs(agl))})
    asx = fill(ASSETS[lang][sign(ra)], {"X": money(abs(ra))})
    return fill(CLAIM[claim][lang], {"OCI": oci_abs, "OB": ob, "AS": asx})


def answer(lang, inputs, r, teaching):
    dbo0, a0, rate, sc, c, b, dbo1, a1 = inputs
    fact = fill(FACT[lang], {"DBO0": money(dbo0), "DBO1": money(dbo1), "A0": money(a0), "A1": money(a1),
                             "R": rate_text(rate), "SC": money(sc), "C": money(c), "B": money(b)})
    result = fill(RESULT[lang], {"PL": money(r["pl"]), "SC": money(sc), "NI": money(r["ni"]),
                                 "IC": money(r["ic"]), "II": money(r["ii"]), "NL1": money(r["nl1"])})
    claim = claim_text(lang, r["remeasurement"], money(abs(r["oci"])), r["agl"], r["ra"])
    sep = "" if lang == "zh" else " "
    text = sep.join([OPENING[lang], fact, result, claim])
    if teaching:
        text += "\n\n" + PRINCIPLES[lang]
    return text


def show(name, inputs):
    r = calc(*inputs)
    head = f"{name}: " + " ".join(
        f"{k}={rate_text(v) if k == 'discountRate' else money(v)}" for k, v in zip(FIELDS, inputs))
    if r["status"] == "invalid":
        print(f"{head}\n  -> invalid {r['rule']}")
        return r
    print(f"{head}\n  -> IC {money(r['ic'])} II {money(r['ii'])} NI {money(r['ni'])} PL {money(r['pl'])}; "
          f"expected DBO {money(r['expDbo'])} AGL {money(r['agl'])}; expected assets {money(r['expA'])} "
          f"RA {money(r['ra'])}; OCI {money(r['oci'])}; NL0 {money(r['nl0'])} NL1 {money(r['nl1'])}; "
          f"remeasurement {r['remeasurement']}")
    return r


def w(units):
    return units * 100


# sample FA-41: DBO0, A0, r, SC, C, B, DBO1, A1
S = (w(1000), w(800), 500, w(120), w(100), w(60), w(1150), w(870))


def change(**kw):
    vals = dict(zip(FIELDS, S))
    vals.update(kw)
    return tuple(vals[f] for f in FIELDS)


print("== sample and contrasts")
cases = {
    "sample": S,
    "a closing assets 930": change(closingAssets=w(930)),
    "b closing assets 920": change(closingAssets=w(920)),
    "c closing obligation 1,050": change(closingObligation=w(1050)),
    "d closing assets 1,200": change(closingAssets=w(1200)),
    "d' closing assets 1,150": change(closingAssets=w(1150)),
    "e benefits 941": change(benefitsPaid=w(941)),
    "e' benefits 940": change(benefitsPaid=w(940)),
    "e2 opening assets 1,000, contributions 500, benefits 1,171":
        change(openingAssets=w(1000), contributions=w(500), benefitsPaid=w(1171)),
    "e2' opening assets 1,000, contributions 500, benefits 1,170":
        change(openingAssets=w(1000), contributions=w(500), benefitsPaid=w(1170)),
    "f rate 0": change(discountRate=0),
    "g opening assets 1,000.01": change(openingAssets=100_001),
    "h opening obligation 1,000.10": change(openingObligation=100_010),
    "w1 widest actuarial loss": (MAX, 0, RATE_MAX, MAX, 0, 0, 1, 0),
    "w2 widest return": (MAX, MAX, RATE_MAX, 0, MAX, 0, MAX, 0),
}
results = {name: show(name, args) for name, args in cases.items()}

# expected (book): IC, II, NI, PL, AGL, RA, OCI, NL0, NL1, claim
expect = {
    "sample": (w(50), w(40), w(10), w(130), w(40), -w(10), -w(50), w(200), w(280), "loss"),
    "a closing assets 930": (w(50), w(40), w(10), w(130), w(40), w(50), w(10), w(200), w(220), "gain"),
    "b closing assets 920": (w(50), w(40), w(10), w(130), w(40), w(40), 0, w(200), w(230), "none"),
    "c closing obligation 1,050": (w(50), w(40), w(10), w(130), -w(60), -w(10), w(50), w(200), w(180), "gain"),
    "d' closing assets 1,150": (w(50), w(40), w(10), w(130), w(40), w(270), w(230), w(200), 0, "gain"),
    "e' benefits 940": (w(50), w(40), w(10), w(130), w(920), w(870), -w(50), w(200), w(280), "loss"),
    "e2' opening assets 1,000, contributions 500, benefits 1,170":
        (w(50), w(50), 0, w(120), w(1150), w(490), -w(660), 0, w(280), "loss"),
    "f rate 0": (0, 0, 0, w(120), w(90), w(30), -w(60), w(200), w(280), "loss"),
    "h opening obligation 1,000.10": (5_001, w(40), 1_001, 13_001, 3_989, -w(10), -4_989, 20_010, w(280), "loss"),
    "w1 widest actuarial loss": (MAX, 0, MAX, 2 * MAX, 1 - 3 * MAX, 0, 3 * MAX - 1, MAX, 1, "gain"),
    "w2 widest return": (MAX, MAX, 0, 0, -MAX, -3 * MAX, -2 * MAX, 0, MAX, "loss"),
}
for name, e in expect.items():
    r = results[name]
    got = (r["ic"], r["ii"], r["ni"], r["pl"], r["agl"], r["ra"], r["oci"], r["nl0"], r["nl1"],
           r["remeasurement"]) if r["status"] == "valid" else None
    check(got == e, name)
check(results["d closing assets 1,200"].get("rule") == "plan_surplus", "d rule")
check(results["e benefits 941"].get("rule") == "benefits_exceed_balance", "e rule")
check(results["e2 opening assets 1,000, contributions 500, benefits 1,171"].get("rule")
      == "benefits_exceed_balance", "e2 rule")
check(results["g opening assets 1,000.01"].get("rule") == "plan_surplus", "g rule")
check(money(results["w1 widest actuarial loss"]["agl"]) == "-2,999,999,999.96", "w1 width")
check(money(results["w2 widest return"]["ra"]) == "-2,999,999,999.97", "w2 width")

print("== field checks (n1-n4)")
DECIMAL2 = re.compile(r"^\d+(\.\d{1,2})?$")


def field(text, low, high):
    text = text.strip()
    if text == "":
        return "required"
    if len(text) > 20 or not DECIMAL2.match(text):
        return "invalid"
    whole, _, frac = text.partition(".")
    units = int(whole) * 100 + int((frac + "00")[:2])
    return "ok" if low <= units <= high else "range"


n_cases = {
    "n1 discountRate 100.01": (field("100.01", 0, RATE_MAX), "range"),
    "n2 closingObligation 0": (field("0", 1, MAX), "range"),
    "n3 closingAssets 870元": (field("870元", 0, MAX), "invalid"),
    "n4 currentServiceCost empty": (field("", 0, MAX), "required"),
}
for name, (got, want) in n_cases.items():
    print(f"{name}: {got}")
    check(got == want, name)

print("== random (seed 84, 20,000 rows)")
rng = random.Random(84)
counts = {}
widest = 0
for _ in range(20_000):
    dbo0 = rng.randint(0, 10_000_000)
    a0 = rng.randint(0, dbo0 * 11 // 10)
    rate = rng.choice([0, rng.randint(0, 1_000), rng.randint(0, RATE_MAX)])
    sc = rng.randint(0, 2_000_000)
    c = rng.randint(0, 2_000_000)
    b = rng.randint(0, 3_000_000)
    ic, ii = interest(dbo0, rate), interest(a0, rate)
    dbo1 = max(1, dbo0 + sc + ic - b + rng.randint(-500_000, 500_000))
    a1 = max(0, a0 + ii + c - b + rng.randint(-500_000, 500_000))
    if rng.random() < 0.05:  # force zero remeasurement so `none` is reached
        a1 = max(0, (a0 + ii + c - b) + (dbo1 - (dbo0 + sc + ic - b)))
    r = calc(dbo0, a0, rate, sc, c, b, dbo1, a1)
    key = r["rule"] if r["status"] == "invalid" else r["remeasurement"]
    counts[key] = counts.get(key, 0) + 1
    if r["status"] == "valid":
        check(r["nl0"] >= 0 and r["nl1"] >= 0, "net liabilities not negative")
        check(r["ni"] >= 0, "net interest not negative")
        check(r["nl1"] == r["nl0"] + r["pl"] - r["oci"] - c, "net liability identity")
        check(r["oci"] == (a1 - a0 - ii - c) - (dbo1 - dbo0 - sc - ic), "OCI does not depend on benefits")
        widest = max(widest, *(len(money(r[k])) for k in ("ic", "ii", "ni", "pl", "agl", "ra", "oci", "nl0", "nl1")))
for key in ["loss", "gain", "none", "benefits_exceed_balance", "plan_surplus"]:
    print(f"{key}: {counts.get(key, 0):,}")
print(f"widest random value: {widest} chars; widest legal value: 17 chars (w1, w2)")

print("== D990 structural bound (inputs 999,999,999.99, rate 100.00, P&L 16 chars, remeasurement amounts 16 chars)")
W14, W16 = money(MAX), money(4 * MAX)
bounds = {}
for lang in ("zh", "en"):
    fact = fill(FACT[lang], {k: W14 for k in ["DBO0", "DBO1", "A0", "A1", "SC", "C", "B"]} | {"R": "100.00"})
    result = fill(RESULT[lang], {"PL": money(2 * MAX), "SC": W14, "NI": W14, "IC": W14, "II": W14, "NL1": W14})
    best = None
    for claim, texts in CLAIM.items():
        for so in (1, -1, 0):
            for sa in (1, -1, 0):
                ob = fill(OBLIGATION[lang][so], {"X": W16})
                asx = fill(ASSETS[lang][sa], {"X": W16})
                text = fill(texts[lang], {"OCI": W16, "OB": ob, "AS": asx})
                sep = "" if lang == "zh" else " "
                n = len(sep.join([OPENING[lang], fact, result, text]))
                if best is None or n > best[0]:
                    best = (n, claim)
    bounds[lang] = best
    bounds[lang + "+"] = (best[0] + 2 + len(PRINCIPLES[lang]), best[1])
for k in ("zh", "zh+", "en", "en+"):
    print(f"{k}: {bounds[k][0]} ({bounds[k][1]})")
print(f"limit 1200, margin {1200 - bounds['en+'][0]}")
check(bounds["en+"][0] <= 1200, "D990 bound")

print("== answers")
lengths = {}
for name in ("sample", "a closing assets 930"):
    for lang in ("zh", "en"):
        text = answer(lang, cases[name], results[name], True)
        lengths[(name, lang)] = len(text)
        print(f"-- {name} {lang} + principles: {len(text)} chars")
        print(text)

print("== icon")
ICON = "M12 3l7 3v6c0 4-3 7-7 9c-4-2-7-5-7-9V6zM12 8a2 2 0 1 1 0 4a2 2 0 1 1 0-4M9 16c1-2 5-2 6 0"
print(ICON)
print(f"{len(ICON)} chars")
check(len(ICON) <= 90, "icon length")

print("== book figures")
BOOK = {
    "bounds": {"zh": 408, "zh+": 544, "en": 714, "en+": 1127},
    "answers": {("sample", "zh"): 403, ("sample", "en"): 986,
                ("a closing assets 930", "zh"): 403, ("a closing assets 930", "en"): 986},
    "counts": {"loss": 6300, "gain": 5941, "none": 609, "benefits_exceed_balance": 3901, "plan_surplus": 3249},
    "icon": 89,
}
for k, v in BOOK["bounds"].items():
    check(bounds[k][0] == v, f"book bound {k}")
for k, v in BOOK["answers"].items():
    check(lengths[k] == v, f"book answer length {k}")
for k, v in BOOK["counts"].items():
    check(counts.get(k, 0) == v, f"book count {k}")
check(len(ICON) == BOOK["icon"], "book icon length")

print("ALL MATCH" if not problems else f"{len(problems)} MISMATCHES")
