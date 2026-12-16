# FAMA-62 (FA-31 非货币性资产交换) independent recompute: sample, contrast cases, width bounds,
# reachability of claim combinations and a rough D990 answer-length estimate.
# Integers in cents throughout; Fraction only to double-check the ratio test.
from fractions import Fraction
import random

MAX_AMOUNT = 99_999_999_999  # cents, 999,999,999.99 (FAMA-59 limit)
MAX_FEES = 9_999_999_999  # cents, 99,999,999.99


def yuan(c):
    s = "-" if c < 0 else ""
    c = abs(c)
    i, f = divmod(c, 100)
    return f"{s}{i:,}.{f:02d}"


def ratio_ok(direction, boot, fv):
    if direction == "none":
        return True
    if direction == "paid":
        exact = 3 * boot < fv
        assert exact == (Fraction(boot, boot + fv) < Fraction(1, 4))
        return exact
    exact = 4 * boot < fv
    assert exact == (Fraction(boot, fv) < Fraction(1, 4))
    return exact


def ratio_shown(direction, boot, fv):
    if direction == "none":
        bp = 0
    elif direction == "paid":
        bp = 10_000 * boot // (boot + fv)
    else:
        bp = 10_000 * boot // fv
    return f"{bp // 100}.{bp % 100:02d}%"


def calc(basis, ca, fv, direction, boot, fees):
    """basis 'yes' = fair value basis. Returns dict or ('invalid', codes)."""
    p = boot if direction == "paid" else 0
    r = boot if direction == "received" else 0
    cost_fv = fv + p - r + fees
    cost_ca = ca + p - r + fees
    codes = []
    if not ratio_ok(direction, boot, fv):
        codes.append("boot_ratio_at_least_25")
    if basis == "no" and cost_ca <= 0:
        codes.append("carrying_cost_not_positive")
    if codes:
        return ("invalid", codes)
    gain_fv = fv - ca
    if basis == "yes":
        cost, gain = cost_fv, gain_fv
        alt = {"basis": "carryingAmount", "cost": cost_ca if cost_ca > 0 else None, "gain": 0}
    else:
        cost, gain = cost_ca, 0
        alt = {"basis": "fairValue", "cost": cost_fv, "gain": gain_fv}
    # entry: (account, side, cents)
    debits = [("换入资产", cost), ("银行存款（收到补价）", r)]
    credits = [("换出资产（账面价值）", ca), ("银行存款（支付补价）", p), ("银行存款（相关税费）", fees),
               ("资产处置损益", gain)]
    lines = []
    for side, group in (("借", debits), ("贷", credits)):
        for acc, c in group:
            if c == 0:
                continue
            s = side if c > 0 else ("贷" if side == "借" else "借")
            lines.append((s, acc, abs(c)))
    dr = sum(c for s, _, c in lines if s == "借")
    cr = sum(c for s, _, c in lines if s == "贷")
    assert dr == cr, (dr, cr)
    claims = {"basis": "fairValue" if basis == "yes" else "carryingAmount",
              "gainLoss": "none" if gain == 0 else ("gain" if gain > 0 else "loss")}
    return {"ratio": ratio_shown(direction, boot, fv), "cost": cost, "gain": gain, "alt": alt,
            "lines": lines, "total": dr, "claims": claims}


def show(name, args):
    res = calc(*args)
    if res[0] == "invalid" if isinstance(res, tuple) else False:
        print(f"{name}: invalid {res[1]}")
        return res
    alt = res["alt"]
    altc = "不适用" if alt["cost"] is None else yuan(alt["cost"])
    print(f"{name}: ratio {res['ratio']} cost {yuan(res['cost'])} gain {yuan(res['gain'])} "
          f"alt[{alt['basis']}] cost {altc} gain {yuan(alt['gain'])} claims {res['claims']}")
    print("    " + "；".join(f"{s} {a} {yuan(c)}" for s, a, c in res["lines"]) + f"（合计 {yuan(res['total'])}）")
    return res


Y = 100  # yuan -> cents
sample = ("yes", 600_000 * Y, 750_000 * Y, "paid", 50_000 * Y, 10_000 * Y)
cases = {
    "sample": sample,
    "a 收到补价": ("yes", 600_000 * Y, 750_000 * Y, "received", 50_000 * Y, 10_000 * Y),
    "b 公允价值损失": ("yes", 600_000 * Y, 550_000 * Y, "paid", 50_000 * Y, 10_000 * Y),
    "c 账面价值计量": ("no", 600_000 * Y, 750_000 * Y, "paid", 50_000 * Y, 10_000 * Y),
    "d 无补价": ("yes", 600_000 * Y, 750_000 * Y, "none", 0, 10_000 * Y),
    "e 无税费": ("yes", 600_000 * Y, 750_000 * Y, "paid", 50_000 * Y, 0),
    "f 公允价值=账面价值": ("yes", 600_000 * Y, 600_000 * Y, "paid", 50_000 * Y, 10_000 * Y),
    "g 账面价值计量+收到补价": ("no", 600_000 * Y, 750_000 * Y, "received", 50_000 * Y, 10_000 * Y),
    "r- 支付 249,999.99": ("yes", 600_000 * Y, 750_000 * Y, "paid", 24_999_999, 10_000 * Y),
    "r= 支付 250,000.00": ("yes", 600_000 * Y, 750_000 * Y, "paid", 250_000 * Y, 10_000 * Y),
    "s- 收到 187,499.99": ("yes", 600_000 * Y, 750_000 * Y, "received", 18_749_999, 10_000 * Y),
    "s= 收到 187,500.00": ("yes", 600_000 * Y, 750_000 * Y, "received", 187_500 * Y, 10_000 * Y),
    "k 对照不适用": ("yes", 100_000 * Y, 750_000 * Y, "received", 150_000 * Y, 10_000 * Y),
    "k0 对照恰为 0": ("yes", 140_000 * Y, 750_000 * Y, "received", 150_000 * Y, 10_000 * Y),
    "k1 账面价值计量恰为 0": ("no", 140_000 * Y, 750_000 * Y, "received", 150_000 * Y, 10_000 * Y),
    "k2 账面价值计量 0.01": ("no", 14_000_001, 750_000 * Y, "received", 150_000 * Y, 10_000 * Y),
    "k3 两条整组规则": ("no", 100_000 * Y, 750_000 * Y, "received", 187_500 * Y, 10_000 * Y),
    "w1 最宽成本与收益": ("yes", 1, MAX_AMOUNT, "paid", 33_333_333_332, MAX_FEES),
    "w2 最宽损失": ("yes", MAX_AMOUNT, 1, "none", 0, MAX_FEES),
    "w3 账面价值计量最宽成本": ("no", MAX_AMOUNT, MAX_AMOUNT, "paid", 33_333_333_332, MAX_FEES),
    "w4 收到补价最宽": ("yes", 1, MAX_AMOUNT, "received", 24_999_999_999, MAX_FEES),
}
print("== sample and contrast cases")
for name, args in cases.items():
    show(name, args)

# Structural upper bounds (cents), checked against the constraint 3p < f / 4r < f.
print("== structural upper bounds")
p_max = (MAX_AMOUNT - 1) // 3
r_max = (MAX_AMOUNT - 1) // 4
cost_bound = MAX_AMOUNT + p_max + MAX_FEES
print("p_max", yuan(p_max), "r_max", yuan(r_max), "cost bound", yuan(cost_bound), len(yuan(cost_bound)))
print("gain bound", yuan(MAX_AMOUNT - 1), len(yuan(MAX_AMOUNT - 1)), "loss", yuan(1 - MAX_AMOUNT),
      len(yuan(1 - MAX_AMOUNT)))
print("slot <10^10 yuan ->", len("9,999,999,999.99"), "; |gain|<10^9 ->", len("-999,999,999.99"))
print("ratio max shown", ratio_shown("paid", 2499, 7501), ratio_shown("received", r_max, MAX_AMOUNT))

# Random reachability of (basis, gainLoss, direction, alt present)
print("== random (seed 62)")
rng = random.Random(62)
combos = {}
invalid = {}
for _ in range(20_000):
    basis = rng.choice(["yes", "no"])
    ca = rng.randint(1, 10 ** rng.randint(1, 11)) if rng.random() < 0.9 else rng.randint(1, MAX_AMOUNT)
    ca = min(ca, MAX_AMOUNT)
    fv = ca if rng.random() < 0.05 else min(MAX_AMOUNT, max(1, int(ca * rng.uniform(0.5, 1.5))))
    direction = rng.choice(["none", "paid", "received"])
    boot = 0 if direction == "none" else max(1, int(fv * rng.uniform(0, 0.4)))
    boot = min(boot, MAX_AMOUNT)
    fees = rng.randint(0, min(MAX_FEES, max(0, fv // 10)))
    res = calc(basis, ca, fv, direction, boot, fees)
    if isinstance(res, tuple):
        key = tuple(res[1])
        invalid[key] = invalid.get(key, 0) + 1
        continue
    key = (res["claims"]["basis"], res["claims"]["gainLoss"], direction,
           "alt" if res["alt"]["cost"] is not None else "alt-null")
    combos[key] = combos.get(key, 0) + 1
for k in sorted(combos):
    print(k, combos[k])
print("invalid", invalid)

# Rough D990 answer-length estimate (zh / en x teaching on / off) at the widest slots.
print("== answer length estimate (design margin only)")
W_AMT, W_COST, W_GAIN, W_RATIO = "999,999,999.99", "9,999,999,999.99", "999,999,999.98", "24.99%"
zh = {
    "facts": f"换出资产账面价值 {W_AMT} 元，公允价值 {W_AMT} 元；支付补价 {W_AMT} 元，相关税费 {W_AMT} 元；补价比例 {W_RATIO}，低于 25%，属于非货币性资产交换。",
    "fairValue": f"具有商业实质且公允价值能够可靠计量，按公允价值计量：换入资产成本 = 换出资产公允价值 + 支付的补价 − 收到的补价 + 相关税费 = {W_COST} 元。",
    "carryingAmount": f"不满足按公允价值计量的条件，按账面价值计量：换入资产成本 = 换出资产账面价值 + 支付的补价 − 收到的补价 + 相关税费 = {W_COST} 元，不确认损益。",
    "gain": f"换出资产公允价值高于账面价值，差额 {W_GAIN} 元贷记资产处置损益。",
    "loss": f"换出资产公允价值低于账面价值，差额 {W_GAIN} 元借记资产处置损益。",
    "none": "换出资产公允价值等于账面价值，不确认损益。",
    "alt": f"对照：若按账面价值计量，换入资产成本为 {W_COST} 元，不确认损益。",
    "teach": "原则：补价比例低于 25% 才属于非货币性资产交换；具有商业实质且公允价值能够可靠计量时以公允价值为基础计量并确认换出资产的损益，否则以账面价值为基础计量，不确认损益；补价调整换入资产成本；本页不含增值税。",
}
en = {
    "facts": f"Carrying amount {W_AMT}, fair value {W_AMT}; boot paid {W_AMT}, related taxes {W_AMT}; boot ratio {W_RATIO}, below 25%, so this is a non-monetary asset exchange.",
    "fairValue": f"It has commercial substance and a reliable fair value, so it is measured at fair value: cost of the asset received = fair value given up + boot paid − boot received + taxes = {W_COST}.",
    "carryingAmount": f"The fair-value conditions are not met, so it is measured at carrying amount: cost of the asset received = carrying amount given up + boot paid − boot received + taxes = {W_COST}; no gain or loss.",
    "gain": f"Fair value exceeds carrying amount: the difference {W_GAIN} is credited to gains on disposal of assets.",
    "loss": f"Fair value is below carrying amount: the difference {W_GAIN} is debited to losses on disposal of assets.",
    "none": "Fair value equals carrying amount: no gain or loss.",
    "alt": f"For comparison, at carrying amount the cost would be {W_COST}, with no gain or loss.",
    "teach": "Principle: below a 25% boot ratio; fair value with commercial substance, else carrying amount; boot adjusts the cost; no VAT here.",
}
for lang, t in (("zh", zh), ("en", en)):
    for teaching in (False, True):
        best = 0
        for basis in ("fairValue", "carryingAmount"):
            for gl in (("gain", "loss", "none") if basis == "fairValue" else ("none",)):
                parts = [t["facts"], t[basis]]
                if basis == "fairValue":
                    parts.append(t[gl])
                parts.append(t["alt"])
                if teaching:
                    parts.append(t["teach"])
                best = max(best, len(" ".join(parts)))
        print(lang, "teaching" if teaching else "plain", best)
