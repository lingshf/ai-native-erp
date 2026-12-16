# FAMA-68 (MA-28) independent recompute: integer cents, rates in hundredths of a percent.
import random
import subprocess
import sys

M = 99_999_999_999  # 999,999,999.99 in cents
BASE = "42aad48"


def rnd(num, den):
    """num / den rounded half away from zero (den > 0)."""
    q, r = divmod(abs(num), den)
    if 2 * r >= den:
        q += 1
    return q if num >= 0 else -q


def fmt(c):
    s = "-" if c < 0 else ""
    a = abs(c)
    return f"{s}{a // 100:,}.{a % 100:02d}"


def calc(ni, inv, e, p):
    eq = rnd(inv * e, 10000)
    dr = max(0, ni - eq)
    rr = ni - dr
    xr = max(0, eq - ni)
    dp = rnd(ni * p, 10000)
    rp = ni - dp
    delta = dr - dp
    assert dr + rr == ni and dp + rp == ni and rr == min(ni, eq)
    assert xr == eq - rr
    residual = "pays" if ni > eq else "none"
    comparison = "residual_higher" if delta > 0 else "fixed_higher" if delta < 0 else "equal"
    return dict(E=eq, Dr=dr, Rr=rr, Xr=xr, Dp=dp, Rp=rp, Delta=delta), (residual, comparison)


def show(name, ni, inv, e, p):
    v, c = calc(ni, inv, e, p)
    print(f"{name}: in NI {fmt(ni)} I {fmt(inv)} e {fmt(e)}% p {fmt(p)}%")
    print("    " + " ".join(f"{k} {fmt(x)}" for k, x in v.items()) + f" {c}")
    return v, c


S = (200_000_000, 180_000_000, 6000, 4000)
cases = [
    ("sample", *S),
    ("a NI 1,000,000 (NI < E)", 100_000_000, 180_000_000, 6000, 4000),
    ("b NI 1,080,000 (NI = E)", 108_000_000, 180_000_000, 6000, 4000),
    ("c p 0", 200_000_000, 180_000_000, 6000, 0),
    ("d p 100", 200_000_000, 180_000_000, 6000, 10000),
    ("e e 0", 200_000_000, 180_000_000, 0, 4000),
    ("f e 100", 200_000_000, 180_000_000, 10000, 4000),
    ("g p 46 (Dr = Dp)", 200_000_000, 180_000_000, 6000, 4600),
    ("h NI 1,000,000 p 0 (none, equal)", 100_000_000, 180_000_000, 6000, 0),
    ("d1 half up Dp: NI 0.01 I 0 p 50", 1, 0, 6000, 5000),
    ("d2 half up E: NI 0.02 I 0.01 e 50", 2, 1, 5000, 4000),
    ("d3 below half: NI 0.01 I 0.01 e 49.99 p 49.99", 1, 1, 4999, 4999),
    ("w1 NI M I 0 e 0 p 0", M, 0, 0, 0),
    ("w2 NI M I M e 100 p 100", M, M, 10000, 10000),
    ("w3 NI 0 I M e 100 p 40", 0, M, 10000, 4000),
    ("w4 NI M I M e 0 p 100", M, M, 0, 10000),
]
out = {}
for c in cases:
    out[c[0].split(" ")[0]] = show(*c)

print("sample fixed witnesses per branch:")
grid = [(a, b) for a in ("pays", "none") for b in ("residual_higher", "fixed_higher", "equal")]
for g in grid:
    names = [k for k, (_, c) in out.items() if c == g]
    print("   ", g, " ".join(names) if names else "UNREACHABLE (no witness)")

print(f"cap M {fmt(M)} -> {len(fmt(M))} chars; signed -M {fmt(-M)} -> {len(fmt(-M))} chars")
w = {k: v for k, (v, _) in out.items()}
print("reached:",
      "w1 Dr = M", w["w1"]["Dr"] == M, ";",
      "w1 Rp = M", w["w1"]["Rp"] == M, ";",
      "w1 Delta = M", w["w1"]["Delta"] == M, ";",
      "w2 E = M", w["w2"]["E"] == M, ";",
      "w2 Rr = M", w["w2"]["Rr"] == M, ";",
      "w2 Dp = M", w["w2"]["Dp"] == M, ";",
      "w2 Delta = -M", w["w2"]["Delta"] == -M, ";",
      "w3 Xr = M", w["w3"]["Xr"] == M, ";",
      "w4 Dr = Dp = M", w["w4"]["Dr"] == M == w["w4"]["Dp"])

rng = random.Random(68)
seen = {}
bound_ok = True
nonneg_ok = True
delta_negative = 0
none_equal_dp = set()
for _ in range(20000):
    pick = lambda: rng.choice([0, M, rng.randint(0, M), rng.randint(0, 10_000)])
    ni, inv = pick(), pick()
    rate = lambda: rng.choice([0, 10000, rng.randint(0, 10000)])
    e, p = rate(), rate()
    if rng.random() < 0.1:
        inv, e = ni, 10000
    v, c = calc(ni, inv, e, p)
    bound_ok &= all(-M <= x <= M for x in v.values())
    nonneg_ok &= all(x >= 0 for k, x in v.items() if k != "Delta")
    delta_negative += v["Delta"] < 0
    seen[c] = seen.get(c, 0) + 1
    if c == ("none", "equal"):
        none_equal_dp.add(v["Dp"] == 0 and v["Dr"] == 0)
for g in grid:
    print("random seed 68", g, seen.get(g, 0))
print("every random amount in [-M, M]:", bound_ok)
print("every amount but Delta >= 0:", nonneg_ok, "; Delta < 0 seen:", delta_negative > 0)
print("unreachable ('none', 'residual_higher') seen:", ("none", "residual_higher") in seen)
print("('none', 'equal') always has Dr = Dp = 0:", none_equal_dp == {True})


def count(args):
    r = subprocess.run(["git", "--no-pager", "grep", *args], capture_output=True, text=True, encoding="utf-8")
    return len([line for line in r.stdout.splitlines() if line.strip()])


print("python", sys.version.split()[0])
print("P1", BASE, "packages:", count(["-n", "-I", "-e", "\u80a1\u5229\u653f\u7b56", "-e", "dividendPolicy", BASE, "--", "packages"]))
print("P1b", BASE, "packages scripts docs/user:", count(["-n", "-I", "-i", "-e", "dividend-policy", "-e", "DividendPolicy",
      "-e", "dividend policy", "-e", "\u5269\u4f59\u80a1\u5229", "-e", "\u80a1\u5229\u652f\u4ed8\u7387",
      "-e", "payoutRatio", "-e", "payout ratio", "-e", "residual dividend", BASE, "--", "packages", "scripts", "docs/user"]))
print("P1w", BASE, "-i -w MA-28 ma28:", count(["-n", "-I", "-i", "-w", "-e", "MA-28", "-e", "ma28", BASE, "--", "packages", "scripts", "docs/user"]))
print("prefix /management/dividend", BASE, ":", count(["-n", "-I", "-F", "/management/dividend", BASE, "--", "packages"]))
print("chapter group", BASE, "packages/core/src/textbook:", count(["-n", "-I", "-F", "\u80a1\u5229\u5206\u914d", BASE, "--", "packages/core/src/textbook"]))
print("P4", BASE, "financial-leverage lines:", count(["-n", "-e", "financial-leverage", BASE, "--", "packages/core/src/textbook",
      "packages/core/src/contracts/demo-textbook.ts", "packages/web/src/app"]))
print("P5", BASE, "MA-27 lines in packages/infra/test:", count(["-n", "-e", "MA-27", BASE, "--", "packages/infra/test"]))
print("scopes", BASE, ":", count(["-n", "kind: z.literal(", BASE, "--", "packages/core/src/contracts/ai-interpret.ts"]))
print("nav", BASE, ":", count(["-n", "{ to: ", BASE, "--", "packages/web/src/app/navigation.ts"]))
