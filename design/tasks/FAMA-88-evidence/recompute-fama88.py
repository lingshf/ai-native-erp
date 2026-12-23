# FAMA-88 (D1336) FA-43 sale and leaseback, seller-lessee: the PO's independent recompute
# (rule 34). Standard library only. Money in integer cents, the discount rate in hundredths of a
# percent; every displayed value is rounded once, half away from zero, from an exact Fraction.
# Run in FAMA-88-evidence/ with PYTHONIOENCODING=utf-8:
#   python recompute-fama88.py > recompute-fama88.out.txt
import itertools
import random
import re
import subprocess
from fractions import Fraction

MAX = 99_999_999_999  # 999,999,999.99 in cents
RATE_MAX = 9_999  # 99.99 % in hundredths of a percent
TERM_MAX = 30
BASE = "f5aafcd8"
problems = []


def check(cond, label):
    if not cond:
        problems.append(label)
        print("MISMATCH:", label)


def rnd(value):
    """A Fraction to the nearest whole unit, half away from zero."""
    value = Fraction(value)
    sign = -1 if value < 0 else 1
    a = abs(value)
    whole = a.numerator // a.denominator
    if a - whole >= Fraction(1, 2):
        whole += 1
    return sign * whole


def money(cents):
    sign = "-" if cents < 0 else ""
    cents = abs(cents)
    return f"{sign}{cents // 100:,}.{cents % 100:02d}"


def quoted(cents):
    """demoAmount: grouped, to the cent, a true minus sign (U+2212) for negatives."""
    return money(cents).replace("-", "\u2212")


def pct(p):
    return f"{p // 100}.{p % 100:02d}"


def factor_text(units):
    """The annuity factor in ten-thousandths, shown with four places."""
    return f"{units // 10_000}.{units % 10_000:04d}"


def annuity(r, n):
    """Exact present value of 1 a year for n years in arrears at r hundredths of a percent."""
    g = 10_000 + r
    return Fraction(10_000 * (g ** n - 10_000 ** n), r * g ** n)


FIELDS = ["transfer", "carryingAmount", "fairValue", "price", "annualRent", "term", "discountRate"]


def calc(transfer, ca, fv, p, rent, n, r):
    if fv < ca:
        return {"status": "invalid", "rule": "fair_value_below_carrying"}
    if transfer == "notSale":
        return {"status": "valid", "transfer": "notSale", "ca": ca, "p": p, "dr": p, "cr": p,
                "pricing": "notSale", "gainShare": "notSale"}
    a = annuity(r, n)
    lv = rnd(rent * a)
    if p > fv:
        pricing, e = "aboveFair", p - fv
        m = lv - e
    elif p < fv:
        pricing, e = "belowFair", fv - p
        m = lv + e
    else:
        pricing, e = "atFair", 0
        m = lv
    if m <= 0:
        return {"status": "invalid", "rule": "leaseback_not_positive"}
    if m >= fv:
        return {"status": "invalid", "rule": "leaseback_whole_asset"}
    rou = rnd(Fraction(ca * m, fv))
    k = fv - ca
    tf = fv - m
    tc = ca - rou
    g = tf - tc
    rt = m - rou
    ll = m if pricing == "aboveFair" else lv
    lp = e if pricing == "aboveFair" else 0
    share = "mostRecognized" if 2 * m < fv else "mostDeferred" if 2 * m > fv else "even"
    return {"status": "valid", "transfer": "sale", "ca": ca, "fv": fv, "p": p, "rent": rent,
            "a": rnd(a * 10_000), "l": lv, "e": e, "m": m, "rou": rou, "k": k, "tf": tf, "tc": tc,
            "g": g, "rt": rt, "ll": ll, "lp": lp, "dr": p + rou, "cr": ca + ll + lp + g,
            "pricing": pricing, "gainShare": share}


# ---- wording (the book's Claim table, verbatim) ----
PRICING = {
    "aboveFair": {
        "zh": "转让价格 {P} 高于资产公允价值，高出的 {E} 作为出租人提供的额外融资，确认为金融负债；按市场条款计算的租回付款额现值为 {M}。",
        "en": "Price {P} exceeds fair value: the {E} excess is extra financing, a financial liability; market-terms lease value {M}.",
    },
    "belowFair": {
        "zh": "转让价格 {P} 低于资产公允价值，差额 {E} 作为预付租金，计入使用权资产；按市场条款计算的租回付款额现值为 {M}。",
        "en": "Price {P} is below fair value: the {E} gap is prepaid rent, added to the right-of-use asset; market-terms lease value {M}.",
    },
    "atFair": {
        "zh": "转让价格 {P} 等于资产公允价值，无需调整；租回付款额现值 {M} 即按市场条款计算的金额。",
        "en": "Price {P} equals fair value: no adjustment; the lease value {M} is already at market terms.",
    },
    "notSale": {
        "zh": "转让不属于销售：继续确认该资产，账面价值 {CA} 不变；收到的 {P} 确认为金融负债。",
        "en": "The transfer is not a sale: the asset stays at {CA}; the {P} received is a financial liability.",
    },
}
GAIN_SHARE = {
    "mostRecognized": {
        "zh": "租回部分 {M} 低于公允价值的一半，转让给出租人的权利占多数：处置利得总额 {K} 中确认 {G}，其余 {RT} 属于保留部分，不确认。",
        "en": "Leaseback {M} is under half of fair value, so most rights pass: of the {K} gain, {G} is recognised, {RT} retained.",
    },
    "mostDeferred": {
        "zh": "租回部分 {M} 高于公允价值的一半，保留的权利占多数：处置利得总额 {K} 中只确认 {G}，其余 {RT} 属于保留部分，不确认。",
        "en": "Leaseback {M} is over half of fair value, so most rights stay: of the {K} gain, only {G} is recognised, {RT} retained.",
    },
    "even": {
        "zh": "租回部分 {M} 恰为公允价值的一半：处置利得总额 {K} 中确认 {G}，其余 {RT} 属于保留部分，不确认。",
        "en": "Leaseback {M} is exactly half of fair value: of the {K} gain, {G} is recognised, {RT} retained.",
    },
    "notSale": {
        "zh": "不终止确认资产，不确认使用权资产，也不确认处置利得。",
        "en": "No derecognition, no right-of-use asset, no gain.",
    },
}
TRANSFER = {"sale": {"zh": "属于销售", "en": "is a sale"},
            "notSale": {"zh": "不属于销售", "en": "is not a sale"}}
FACT = {
    "zh": "转让{S}；资产账面价值 {CA}、公允价值 {FV}，转让价格 {P}；租回 {N} 年，每年年末支付租金 {R}，折现率 {r}%。",
    "en": "The transfer {S}; carrying amount {CA}, fair value {FV}, price {P}; {N}-year leaseback, {R} a year in arrears at {r}%.",
}
RESULT = {
    "sale": {
        "zh": "年金现值系数 {A}，租赁付款额现值 {L}；使用权资产 {ROU}，租赁负债 {LL}，确认的资产处置损益 {G}。",
        "en": "Annuity factor {A}, present value {L}; right-of-use asset {ROU}, lease liability {LL}, gain recognised {G}.",
    },
    "notSale": {
        "zh": "本次不计算租赁付款额现值与使用权资产。",
        "en": "No lease present value or right-of-use asset is computed.",
    },
}
TEACHING = {
    "zh": [
        "售后租回中，转让是否属于销售按收入准则中控制权是否转移判断；不属于销售的，卖方继续确认该资产，收到的款项确认为金融负债。",
        "属于销售的，卖方按原账面价值中与租回获得的使用权有关的部分计量使用权资产，只确认转让给出租人的权利有关的利得。",
        "转让价格高于公允价值的部分作为额外融资，低于公允价值的部分作为预付租金，均先按市场条款调整后再计量。",
    ],
    "en": [
        "The sale test is the revenue standard's control test; if it fails, the seller keeps the asset and books the cash as a financial liability.",
        "If it is a sale, the right-of-use asset is the retained share of the carrying amount; only the gain on rights passed to the lessor is recognised.",
        "A price off fair value is adjusted first: any excess is extra financing, any shortfall prepaid rent.",
    ],
}
OPENING = {"zh": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
           "en": "Demo interpretation: a template with these numbers filled in, not a real analysis."}
PRINCIPLES = {"zh": "会计原理：" + "".join(TEACHING["zh"]) + "本页只计算，不记账。",
              "en": "Accounting principles: " + " ".join(TEACHING["en"]) + " Nothing is posted."}
NEVER = ["减值", "折旧", "利息", "摊销", "实际利率", "所得税", "应当", "建议", "保证", "impairment",
         "depreciat", "interest", "amortis", "amortiz", "effective rate", "income tax", "should",
         "recommend", "guarantee"]


def fill(template, values):
    out = template
    for k, v in values.items():
        out = out.replace("{" + k + "}", v)
    assert "{" not in out, out
    return out


def parts(lang, inputs, r):
    transfer, ca, fv, p, rent, n, rate = inputs
    fact = fill(FACT[lang], {"S": TRANSFER[transfer][lang], "CA": quoted(ca), "FV": quoted(fv),
                             "P": quoted(p), "N": str(n), "R": quoted(rent), "r": pct(rate)})
    if r["transfer"] == "notSale":
        result = RESULT["notSale"][lang]
        values = {"CA": quoted(ca), "P": quoted(p)}
    else:
        result = fill(RESULT["sale"][lang], {"A": factor_text(r["a"]), "L": quoted(r["l"]),
                                             "ROU": quoted(r["rou"]), "LL": quoted(r["ll"]),
                                             "G": quoted(r["g"])})
        values = {"P": quoted(p), "FV": quoted(fv), "E": quoted(r["e"]), "M": quoted(r["m"]),
                  "K": quoted(r["k"]), "G": quoted(r["g"]), "RT": quoted(r["rt"])}
    pricing = fill(PRICING[r["pricing"]][lang], values)
    share = fill(GAIN_SHARE[r["gainShare"]][lang], values)
    return fact, result, pricing, share


def answer(lang, inputs, r, teaching):
    sep = "" if lang == "zh" else " "
    text = sep.join([OPENING[lang], *parts(lang, inputs, r)])
    if teaching:
        text += "\n\n" + PRINCIPLES[lang]
    return text


def show(name, inputs):
    r = calc(*inputs)
    transfer, ca, fv, p, rent, n, rate = inputs
    head = (f"{name}: transfer={transfer} CA={money(ca)} FV={money(fv)} P={money(p)} R={money(rent)} "
            f"n={n} r={pct(rate)}")
    if r["status"] == "invalid":
        print(f"{head}\n  -> invalid {r['rule']}")
        return r
    if r["transfer"] == "notSale":
        print(f"{head}\n  -> not a sale: asset {money(ca)}; financial liability {money(p)}; "
              f"entry Dr {money(r['dr'])} = Cr {money(r['cr'])}")
        return r
    print(f"{head}\n  -> A {factor_text(r['a'])} L {money(r['l'])} E {money(r['e'])} M {money(r['m'])}; "
          f"ROU {money(r['rou'])} K {money(r['k'])} FV-M {money(r['tf'])} CA-ROU {money(r['tc'])} "
          f"G {money(r['g'])} RT {money(r['rt'])}; LL {money(r['ll'])} LP {money(r['lp'])}; "
          f"entry Dr {money(r['dr'])} = Cr {money(r['cr'])}; {r['pricing']} / {r['gainShare']}")
    return r


def w(units):
    return units * 100


# sample FA-43: transfer, CA, FV, P, R, n, r
S = ("sale", w(3_000_000), w(5_000_000), w(5_400_000), w(480_000), 10, 500)


def change(**kw):
    vals = dict(zip(FIELDS, S))
    vals.update(kw)
    return tuple(vals[f] for f in FIELDS)


print("== sample and contrasts")
cases = {
    "sample": S,
    "a R 200,000": change(annualRent=w(200_000)),
    "b n 1, R 3,045,000": change(term=1, annualRent=w(3_045_000)),
    "c P 4,600,000": change(price=w(4_600_000)),
    "d P 4,600,000, R 200,000": change(price=w(4_600_000), annualRent=w(200_000)),
    "e P 4,600,000, n 1, R 2,205,000": change(price=w(4_600_000), term=1, annualRent=w(2_205_000)),
    "f P 5,000,000": change(price=w(5_000_000)),
    "g P 5,000,000, R 200,000": change(price=w(5_000_000), annualRent=w(200_000)),
    "h P 5,000,000, n 1, R 2,625,000": change(price=w(5_000_000), term=1, annualRent=w(2_625_000)),
    "i not a sale": change(transfer="notSale"),
    "j CA 0": change(carryingAmount=0),
    "k CA 0.01, FV 1,000,000, P 1,000,000, n 1, R 525,000":
        change(carryingAmount=1, fairValue=w(1_000_000), price=w(1_000_000), term=1, annualRent=w(525_000)),
    "r1 FV 2,999,999.99": change(fairValue=299_999_999),
    "r1' FV 3,000,000": change(fairValue=w(3_000_000)),
    "r1s not a sale, FV 2,999,999.99": change(transfer="notSale", fairValue=299_999_999),
    "r2 n 1, R 1,050,000, P 6,000,000": change(term=1, annualRent=w(1_050_000), price=w(6_000_000)),
    "r2' n 1, R 1,050,000, P 5,999,999.99": change(term=1, annualRent=w(1_050_000), price=599_999_999),
    "r3 R 750,000": change(annualRent=w(750_000)),
    "r3' n 1, R 5,670,000": change(term=1, annualRent=w(5_670_000)),
    "r3'' n 1, R 5,669,999.99": change(term=1, annualRent=566_999_999),
    "r3s not a sale, R 750,000": change(transfer="notSale", annualRent=w(750_000)),
    "r13 FV 2,999,999.99, R 750,000": change(fairValue=299_999_999, annualRent=w(750_000)),
    "w CA = FV = P = R = 999,999,999.99, n 1, r 0.01": ("sale", MAX, MAX, MAX, MAX, 1, 1),
}
results = {name: show(name, args) for name, args in cases.items()}

# expected (book): A, L, E, M, ROU, K, G, RT, LL, LP, Dr total, claims
EXPECT = {
    "sample": (77_217, 370_643_277, 40_000_000, 330_643_277, 198_385_966, 200_000_000, 67_742_689, 132_257_311,
               330_643_277, 40_000_000, 738_385_966, "aboveFair", "mostDeferred"),
    "a R 200,000": (77_217, 154_434_699, 40_000_000, 114_434_699, 68_660_819, 200_000_000, 154_226_120, 45_773_880,
                    114_434_699, 40_000_000, 608_660_819, "aboveFair", "mostRecognized"),
    "b n 1, R 3,045,000": (9_524, 290_000_000, 40_000_000, 250_000_000, 150_000_000, 200_000_000, 100_000_000,
                           100_000_000, 250_000_000, 40_000_000, 690_000_000, "aboveFair", "even"),
    "c P 4,600,000": (77_217, 370_643_277, 40_000_000, 410_643_277, 246_385_966, 200_000_000, 35_742_689, 164_257_311,
                      370_643_277, 0, 706_385_966, "belowFair", "mostDeferred"),
    "d P 4,600,000, R 200,000": (77_217, 154_434_699, 40_000_000, 194_434_699, 116_660_819, 200_000_000, 122_226_120,
                                 77_773_880, 154_434_699, 0, 576_660_819, "belowFair", "mostRecognized"),
    "e P 4,600,000, n 1, R 2,205,000": (9_524, 210_000_000, 40_000_000, 250_000_000, 150_000_000, 200_000_000,
                                        100_000_000, 100_000_000, 210_000_000, 0, 610_000_000, "belowFair", "even"),
    "f P 5,000,000": (77_217, 370_643_277, 0, 370_643_277, 222_385_966, 200_000_000, 51_742_689, 148_257_311,
                      370_643_277, 0, 722_385_966, "atFair", "mostDeferred"),
    "g P 5,000,000, R 200,000": (77_217, 154_434_699, 0, 154_434_699, 92_660_819, 200_000_000, 138_226_120, 61_773_880,
                                 154_434_699, 0, 592_660_819, "atFair", "mostRecognized"),
    "h P 5,000,000, n 1, R 2,625,000": (9_524, 250_000_000, 0, 250_000_000, 150_000_000, 200_000_000, 100_000_000,
                                        100_000_000, 250_000_000, 0, 650_000_000, "atFair", "even"),
    "j CA 0": (77_217, 370_643_277, 40_000_000, 330_643_277, 0, 500_000_000, 169_356_723, 330_643_277, 330_643_277,
               40_000_000, 540_000_000, "aboveFair", "mostDeferred"),
    "k CA 0.01, FV 1,000,000, P 1,000,000, n 1, R 525,000": (9_524, 50_000_000, 0, 50_000_000, 1, 99_999_999,
                                                             50_000_000, 49_999_999, 50_000_000, 0, 100_000_001,
                                                             "atFair", "even"),
    "r1' FV 3,000,000": (77_217, 370_643_277, 240_000_000, 130_643_277, 130_643_277, 0, 0, 0, 130_643_277,
                         240_000_000, 670_643_277, "aboveFair", "mostRecognized"),
    "r2' n 1, R 1,050,000, P 5,999,999.99": (9_524, 100_000_000, 99_999_999, 1, 1, 200_000_000, 200_000_000, 0, 1,
                                             99_999_999, 600_000_000, "aboveFair", "mostRecognized"),
    "r3'' n 1, R 5,669,999.99": (9_524, 539_999_999, 40_000_000, 499_999_999, 299_999_999, 200_000_000, 0,
                                 200_000_000, 499_999_999, 40_000_000, 839_999_999, "aboveFair", "mostDeferred"),
    "w CA = FV = P = R = 999,999,999.99, n 1, r 0.01": (9_999, 99_990_000_999, 0, 99_990_000_999, 99_990_000_999, 0,
                                                        0, 0, 99_990_000_999, 0, 199_990_000_998, "atFair",
                                                        "mostDeferred"),
}
for name, e in EXPECT.items():
    r = results[name]
    got = (r["a"], r["l"], r["e"], r["m"], r["rou"], r["k"], r["g"], r["rt"], r["ll"], r["lp"], r["dr"],
           r["pricing"], r["gainShare"]) if r["status"] == "valid" and r["transfer"] == "sale" else None
    if got != e:
        print("  got", got)
    check(got == e, name)
for name in ("i not a sale", "r3s not a sale, R 750,000"):
    r = results[name]
    check(r["status"] == "valid" and r["transfer"] == "notSale" and r["dr"] == r["cr"] == w(5_400_000),
          f"{name}: not a sale, entry 5,400,000.00")
check(results["r1 FV 2,999,999.99"].get("rule") == "fair_value_below_carrying", "r1 rule")
check(results["r1s not a sale, FV 2,999,999.99"].get("rule") == "fair_value_below_carrying", "r1s rule")
check(results["r2 n 1, R 1,050,000, P 6,000,000"].get("rule") == "leaseback_not_positive", "r2 rule")
check(results["r3 R 750,000"].get("rule") == "leaseback_whole_asset", "r3 rule")
check(results["r3' n 1, R 5,670,000"].get("rule") == "leaseback_whole_asset", "r3' rule (M = FV)")
check(results["r13 FV 2,999,999.99, R 750,000"].get("rule") == "fair_value_below_carrying",
      "r13 rule order: the first rule wins")
r_k = results["k CA 0.01, FV 1,000,000, P 1,000,000, n 1, R 525,000"]
check(Fraction(1 * r_k["m"], r_k["fv"]) == Fraction(1, 2) and r_k["rou"] == 1,
      "k ROU 0.005 -> 0.01 (half away from zero)")
for name, r in results.items():
    if r["status"] == "valid":
        check(r["dr"] == r["cr"], f"{name}: entry balances")

print("== x (out of scope): rent paid at the start of each year")
x_due = rnd(w(480_000) * annuity(500, 10) * Fraction(10_500, 10_000))
print(f"x: the sample's rent in advance would be worth {money(x_due)}, not {money(results['sample']['l'])}; "
      "the page only takes rent in arrears")
check(x_due == 389_175_440 and x_due != results["sample"]["l"], "x annuity due differs from the page's L")
check(len(EXPECT) == 15, "fifteen locked sale cases")

print("== ten claim combinations")
witness = {
    ("aboveFair", "mostDeferred"): "sample", ("aboveFair", "mostRecognized"): "a R 200,000",
    ("aboveFair", "even"): "b n 1, R 3,045,000", ("belowFair", "mostDeferred"): "c P 4,600,000",
    ("belowFair", "mostRecognized"): "d P 4,600,000, R 200,000",
    ("belowFair", "even"): "e P 4,600,000, n 1, R 2,205,000", ("atFair", "mostDeferred"): "f P 5,000,000",
    ("atFair", "mostRecognized"): "g P 5,000,000, R 200,000",
    ("atFair", "even"): "h P 5,000,000, n 1, R 2,625,000", ("notSale", "notSale"): "i not a sale",
}
for (pr, gs), name in witness.items():
    r = results[name]
    print(f"{pr} / {gs}: {name}")
    check((r["pricing"], r["gainShare"]) == (pr, gs), f"witness {pr}/{gs}")
check(len(witness) == 10, "ten witnesses")

print("== field checks (n1-n9)")
DECIMAL = re.compile(r"^\d+(\.\d{1,2})?$")
WHOLE = re.compile(r"^\d+$")


def field(text, low, high, whole=False):
    text = text.strip()
    if text == "":
        return "required"
    if len(text) > 20 or not (WHOLE if whole else DECIMAL).match(text):
        return "invalid"
    if whole:
        return "ok" if low <= int(text) <= high else "range"
    head, _, frac = text.partition(".")
    units = int(head) * 100 + int((frac + "00")[:2])
    return "ok" if low <= units <= high else "range"


n_cases = {
    "n1 term 0": (field("0", 1, TERM_MAX, True), "range"),
    "n2 term 2.5": (field("2.5", 1, TERM_MAX, True), "invalid"),
    "n3 discountRate 0": (field("0", 1, RATE_MAX), "range"),
    "n4 discountRate 100.00": (field("100.00", 1, RATE_MAX), "range"),
    "n5 carryingAmount -0": (field("-0", 0, MAX), "invalid"),
    "n6 price 5,400,000": (field("5,400,000", 1, MAX), "invalid"),
    "n7 annualRent empty": (field("", 1, MAX), "required"),
    "n8 fairValue 21 characters": (field("000000000005000000.00", 1, MAX), "invalid"),
    "n9 annualRent ' 480000.00 '": (field(" 480000.00 ", 1, MAX), "ok"),
}
check(len("000000000005000000.00") == 21, "n8 text is 21 characters")
check(len("00000000005000000.00") == 20 and field("00000000005000000.00", 1, MAX) == "ok",
      "20 characters are accepted")
for name, (got, want) in n_cases.items():
    print(f"{name}: {got}")
    check(got == want, name)

print("== widest legal values (grid of extremes)")
grid = {
    "transfer": ["sale"], "carryingAmount": [0, 1, MAX], "fairValue": [1, MAX], "price": [1, MAX],
    "annualRent": [1, 100, MAX], "term": [1, 10, TERM_MAX], "discountRate": [1, 500, RATE_MAX],
}
KEYS = ["l", "e", "m", "rou", "k", "tf", "tc", "g", "rt", "ll", "lp", "dr", "cr"]
widest = {k: (0, None) for k in KEYS}
grid_valid = 0
grid_rules = {}
for combo in itertools.product(*(grid[f] for f in FIELDS)):
    r = calc(*combo)
    if r["status"] != "valid":
        grid_rules[r["rule"]] = grid_rules.get(r["rule"], 0) + 1
        continue
    grid_valid += 1
    for k in KEYS:
        n = len(money(r[k]))
        if n > widest[k][0]:
            widest[k] = (n, money(r[k]))
print(f"valid grid rows: {grid_valid:,}; blocked: {grid_rules}")
for k in KEYS:
    print(f"{k}: {widest[k][0]} chars, e.g. {widest[k][1]}")
widest_factor = max(len(factor_text(rnd(annuity(r, n) * 10_000)))
                    for r in range(1, RATE_MAX + 1, 37) for n in (1, 10, TERM_MAX))
largest_factor = factor_text(rnd(annuity(1, TERM_MAX) * 10_000))
print(f"largest annuity factor (r 0.01, n 30): {largest_factor}; widest factor text {widest_factor} chars")
r_w = results["w CA = FV = P = R = 999,999,999.99, n 1, r 0.01"]
print(f"w: Dr = Cr = {money(r_w['dr'])} ({len(money(r_w['dr']))} chars)")
overall = max(v[0] for v in widest.values())
print(f"widest legal value in the grid: {overall} chars")
check(len(money(r_w["dr"])) == 16, "w total is 16 characters")
check(len(money(2 * MAX)) == 16, "2 x 999,999,999.99 is 16 characters")
check(overall <= 16, "grid within 16 characters")
check(all(widest[k][0] <= 14 for k in KEYS if k not in ("dr", "cr")), "every other value <= 14 characters")
check(largest_factor == "29.9535" and widest_factor == 7, "annuity factor at most 7 characters")

print("== random (seed 88, 20,000 rows)")
rng = random.Random(88)
counts = {}
rwidest = 0
g_direct_diff = 0
for _ in range(20_000):
    transfer = "notSale" if rng.random() < 0.1 else "sale"
    fv = rng.randint(100_000, 50_000_000_000)
    u = rng.random()
    if u < 0.05:
        ca = min(MAX, fv + rng.randint(1, fv))
    elif u < 0.10:
        ca = fv
    elif u < 0.15:
        ca = 0
    else:
        ca = rng.randint(0, fv)
    v = rng.random()
    if v < 0.4:
        p = min(MAX, fv + rng.randint(1, fv // 2 + 1))
    elif v < 0.7:
        p = max(1, fv - rng.randint(1, fv // 2 + 1))
    else:
        p = fv
    n = rng.choice([rng.randint(1, TERM_MAX), rng.choice([1, 5, 10, 20, TERM_MAX])])
    rate = rng.choice([rng.randint(1, RATE_MAX), rng.randint(100, 1_500)])
    if rng.random() < 0.1:  # aim at 2M = FV with a one-year lease so `even` is reached
        n = 1
        fv -= fv % 2
        ca = min(ca, fv) if u >= 0.05 else ca
        target = fv // 2 + p - fv
        rent = rnd(Fraction(target * (10_000 + rate), 10_000)) if target > 0 else 1
    else:
        target = fv * rng.randint(-100, 1_100) // 1_000 + p - fv
        rent = rnd(target / annuity(rate, n)) if target > 0 else 1
    rent = min(MAX, max(1, rent))
    r = calc(transfer, ca, fv, p, rent, n, rate)
    if r["status"] == "invalid":
        key = r["rule"]
    else:
        key = f"{r['pricing']}/{r['gainShare']}"
        check(r["dr"] == r["cr"], "Dr = Cr")
        if r["transfer"] == "sale":
            check(r["k"] == r["g"] + r["rt"], "K = G + RT")
            check(r["g"] >= 0 and r["rt"] >= 0, "G >= 0, RT >= 0")
            check(0 <= r["rou"] <= r["ca"], "0 <= ROU <= CA")
            check(0 < r["m"] < r["fv"] and r["l"] < r["p"], "0 < M < FV, L < P")
            check(r["ll"] + r["lp"] == r["l"] if r["pricing"] == "aboveFair" else r["ll"] == r["l"],
                  "lease liability + extra financing = L")
            if r["g"] != rnd(Fraction(r["k"] * (r["fv"] - r["m"]), r["fv"])):
                g_direct_diff += 1
            rwidest = max(rwidest, *(len(money(r[k_])) for k_ in KEYS))
    counts[key] = counts.get(key, 0) + 1
ORDER = [f"{a}/{b}" for a in ("aboveFair", "belowFair", "atFair")
         for b in ("mostRecognized", "even", "mostDeferred")] + [
    "notSale/notSale", "fair_value_below_carrying", "leaseback_not_positive", "leaseback_whole_asset"]
for key in ORDER:
    print(f"{key}: {counts.get(key, 0):,}")
check(sum(counts.values()) == 20_000 and set(counts) <= set(ORDER), "every random row is counted")
print(f"G differs from rnd(K x (FV - M) / FV): {g_direct_diff}")
check(g_direct_diff == 0, "the balancing gain equals the directly rounded share")
print(f"widest random value: {rwidest} chars")

print("== D990 structural bound")
# Every quoted amount is at most 999,999,999.99 (14 chars): CA <= FV, P, R are inputs; L < P;
# E = |P - FV| < max(P, FV); M < FV; ROU <= CA; K, G, RT <= FV; LL <= L. The factor is < 30 (7 chars).
U14 = quoted(MAX)
bounds = {}
for lang in ("zh", "en"):
    best = None
    for pr, gs in witness:
        transfer = "notSale" if pr == "notSale" else "sale"
        fact = fill(FACT[lang], {"S": TRANSFER[transfer][lang], "CA": U14, "FV": U14, "P": U14, "N": "30",
                                 "R": U14, "r": "99.99"})
        if transfer == "sale":
            result = fill(RESULT["sale"][lang], {"A": "99.9999", "L": U14, "ROU": U14, "LL": U14, "G": U14})
        else:
            result = RESULT["notSale"][lang]
        values = {"CA": U14, "P": U14, "FV": U14, "E": U14, "M": U14, "K": U14, "G": U14, "RT": U14}
        a = fill(PRICING[pr][lang], values)
        b = fill(GAIN_SHARE[gs][lang], values)
        sep = "" if lang == "zh" else " "
        n = len(sep.join([OPENING[lang], fact, result, a, b]))
        if best is None or n > best[0]:
            best = (n, f"{pr}/{gs}")
    bounds[lang] = best
    bounds[lang + "+"] = (best[0] + 2 + len(PRINCIPLES[lang]), best[1])
for k in ("zh", "zh+", "en", "en+"):
    print(f"{k}: {bounds[k][0]} ({bounds[k][1]})")
print(f"limit 1200, margin {1200 - bounds['en+'][0]}")
check(bounds["en+"][0] <= 1200, "D990 bound")
for k in KEYS:
    if k not in ("dr", "cr"):
        check(widest[k][0] <= len(U14), f"structural placeholder for {k} not narrower than the grid")
check(widest_factor <= len("99.9999"), "factor placeholder not narrower than any factor")

print("== answers")
lengths = {}
for name in ("sample", "c P 4,600,000", "i not a sale"):
    for lang in ("zh", "en"):
        text = answer(lang, cases[name], results[name], True)
        lengths[(name, lang)] = len(text)
        print(f"-- {name} {lang} + principles: {len(text)} chars")
        print(text)
never_hits = 0
for (pr, gs), name in witness.items():
    for lang in ("zh", "en"):
        for teaching in (False, True):
            text = answer(lang, cases[name], results[name], teaching).lower()
            never_hits += sum(text.count(word.lower()) for word in NEVER)
print(f"NEVER words in 10 combinations x zh/en x teaching off/on: {never_hits}")
check(never_hits == 0, "NEVER list")

print("== icon")
ICON = "M3 11L8 7L13 11V20H3ZM13 9h4a3.5 3.5 0 0 1 0 7h-4M15 14l-2 2l2 2"
print(ICON)
print(f"{len(ICON)} chars")
check(len(ICON) <= 90, "icon length")
dupes = subprocess.run(["git", "--no-pager", "grep", "-n", "-F", "-e", "a3.5 3.5 0 0 1 0 7h-4", BASE, "--",
                        "packages/web/src/app/icons.tsx", "design/tasks/UI-23-evidence/nav-icons.json"],
                       capture_output=True, text=True).stdout
print(f"git grep on {BASE}: {len(dupes.splitlines())} lines")
check(dupes == "", "icon unique")

print("== book figures")
BOOK = {
    "bounds": {"zh": 462, "zh+": 644, "en": 721, "en+": 1_150},
    "answers": {("sample", "zh"): 601, ("sample", "en"): 1_105, ("c P 4,600,000", "zh"): 594,
                ("c P 4,600,000", "en"): 1_110, ("i not a sale", "zh"): 423, ("i not a sale", "en"): 893},
    "counts": {"aboveFair/mostRecognized": 2_623, "aboveFair/even": 976, "aboveFair/mostDeferred": 2_539,
               "belowFair/mostRecognized": 2_280, "belowFair/even": 512, "belowFair/mostDeferred": 1_879,
               "atFair/mostRecognized": 2_316, "atFair/even": 276, "atFair/mostDeferred": 1_859,
               "notSale/notSale": 1_910, "fair_value_below_carrying": 1_029, "leaseback_not_positive": 504,
               "leaseback_whole_asset": 1_297},
    "grid": 66,
    "grid blocked": {"fair_value_below_carrying": 54, "leaseback_not_positive": 44, "leaseback_whole_asset": 160},
    "widest": 16,
    "random widest": 16,
    "icon": 64,
}
check(grid_rules == BOOK["grid blocked"], "book grid blocked rows")
for k, v in BOOK["bounds"].items():
    check(bounds[k][0] == v, f"book bound {k}")
for k, v in BOOK["answers"].items():
    check(lengths[k] == v, f"book answer length {k}")
for k in ORDER:
    check(counts.get(k, 0) == BOOK["counts"].get(k), f"book count {k}")
check(grid_valid == BOOK["grid"], "book grid rows")
check(len(money(r_w["dr"])) == BOOK["widest"], "book widest")
check(rwidest == BOOK["random widest"], "book random widest")
check(len(ICON) == BOOK["icon"], "book icon length")

print("ALL MATCH" if not problems else f"{len(problems)} MISMATCHES")
