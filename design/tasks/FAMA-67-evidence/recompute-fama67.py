# FAMA-67 (FA-35) independent recompute: integer cents, rates in hundredths of a percent.
import random
import subprocess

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


def calc(material, b, c, r, k):
    d = c - b
    t = rnd(d * r, 10000)
    n = d - t
    if material:
        rs = rnd(n * k, 10000)
        u = n - rs
    else:
        rs = u = 0
    assert t + n == d
    assert (rs + u == n) if material else (rs == 0 and u == 0)
    method = "retrospective_restatement" if material else "current_period"
    eff = "profit_overstated" if d > 0 else "profit_understated" if d < 0 else "none"
    return dict(D=d, T=t, N=n, R=rs, U=u), (method, eff)


def show(name, material, b, c, r, k):
    v, cl = calc(material, b, c, r, k)
    print(f"{name}: in material {'yes' if material else 'no'} B {fmt(b)} C {fmt(c)} r {fmt(r)}% k {fmt(k)}%")
    print("    " + " ".join(f"{key} {fmt(x)}" for key, x in v.items()) + f" {cl}")
    return v, cl


cases = [
    ("sample", True, 0, 50_000_000, 2500, 1000),
    ("a overstated B 800,000", True, 80_000_000, 50_000_000, 2500, 1000),
    ("b equal B = C", True, 50_000_000, 50_000_000, 2500, 1000),
    ("c immaterial", False, 0, 50_000_000, 2500, 1000),
    ("c2 immaterial B 800,000", False, 80_000_000, 50_000_000, 2500, 1000),
    ("c3 immaterial B = C", False, 50_000_000, 50_000_000, 2500, 1000),
    ("d1 half up D 0.02 r 25", True, 0, 2, 2500, 1000),
    ("d2 half down D -0.02 r 25", True, 2, 0, 2500, 1000),
    ("d3 below half D 0.01 r 33.33", True, 0, 1, 3333, 1000),
    ("e r 0 k 0", True, 0, 50_000_000, 0, 0),
    ("f r 100", True, 0, 50_000_000, 10000, 1000),
    ("w1 B 0 C M r 0 k 0", True, 0, M, 0, 0),
    ("w2 B M C 0 r 100 k 0", True, M, 0, 10000, 0),
    ("w3 B 0 C M r 0 k 100", True, 0, M, 0, 10000),
    ("w4 B M C 0 r 0 k 0", True, M, 0, 0, 0),
]
out = {}
for case in cases:
    out[case[0]] = show(*case)

print(f"cap M {fmt(M)} -> {len(fmt(M))} chars; signed -M {fmt(-M)} -> {len(fmt(-M))} chars")
w = {key: v for key, (v, _) in out.items()}
print("reached:",
      "w1 D = M", w["w1 B 0 C M r 0 k 0"]["D"] == M, ";",
      "w1 U = M", w["w1 B 0 C M r 0 k 0"]["U"] == M, ";",
      "w2 D = -M", w["w2 B M C 0 r 100 k 0"]["D"] == -M, ";",
      "w2 T = -M", w["w2 B M C 0 r 100 k 0"]["T"] == -M, ";",
      "w3 R = M", w["w3 B 0 C M r 0 k 100"]["R"] == M, ";",
      "w4 U = -M", w["w4 B M C 0 r 0 k 0"]["U"] == -M)

grid = [(a, b) for a in ("retrospective_restatement", "current_period")
        for b in ("profit_overstated", "profit_understated", "none")]
witness = {}
for name, (_, cl) in out.items():
    witness.setdefault(cl, []).append(name.split(" ")[0])
for g in grid:
    print("witness", g, ", ".join(witness.get(g, [])) or "NONE")

rng = random.Random(67)
seen = {}
bound_ok = True
for _ in range(20000):
    material = rng.random() < 0.5
    pick = lambda: rng.choice([0, M, rng.randint(0, M), rng.randint(0, 10_000)])
    b, c = pick(), pick()
    if rng.random() < 0.1:
        c = b
    r, k = rng.randint(0, 10000), rng.randint(0, 10000)
    v, cl = calc(material, b, c, r, k)
    bound_ok &= all(-M <= x <= M for x in v.values())
    seen[cl] = seen.get(cl, 0) + 1
for g in grid:
    print("random seed 67", g, seen.get(g, 0))
print("every random amount in [-M, M]:", bound_ok)
print("every branch reached:", all(seen.get(g, 0) > 0 for g in grid))


def grep_count(args):
    res = subprocess.run(["git", "grep", "-n", "-I", *args], capture_output=True, text=True,
                         encoding="utf-8")
    return len([line for line in res.stdout.splitlines() if line])


gaps = [
    ("P1a (zh error correction) | errorCorrection -- packages",
     ["-e", "差错更正", "-e", "errorCorrection", BASE, "--", "packages"]),
    ("P1b -i error-correction | ErrorCorrection | FA-35 | prior-period error | (zh prior-period error) -- packages scripts docs",
     ["-i", "-e", "error-correction", "-e", "ErrorCorrection", "-e", "FA-35", "-e", "prior-period error",
      "-e", "前期差错", BASE, "--", "packages", "scripts", "docs"]),
    ("P1c -i -w fa35 -- packages scripts docs",
     ["-i", "-w", "-e", "fa35", BASE, "--", "packages", "scripts", "docs"]),
    ("P2 (zh retrospective restatement | prior-year P&L adjustment | opening retained earnings) | CAS 28 | restatement -- packages docs/user",
     ["-e", "追溯重述", "-e", "以前年度损益调整", "-e", "年初留存收益", "-e", "CAS 28", "-e", "restatement",
      BASE, "--", "packages", "docs/user"]),
    ("P3 toHaveLength(61) | (zh 61 samples / rows / catalogue) -- packages docs/user scripts",
     ["-e", "toHaveLength(61)", "-e", "样例共 61", "-e", "61 行", "-e", "目录 61", BASE, "--", "packages",
      "docs/user", "scripts"]),
    ("P5 FA-34 -- packages/infra/test", ["-e", "FA-34", BASE, "--", "packages/infra/test"]),
    ("scopes kind: z.literal( -- ai-interpret.ts",
     ["-e", "kind: z.literal(", BASE, "--", "packages/core/src/contracts/ai-interpret.ts"]),
    ("nav { to:  -- navigation.ts", ["-F", "-e", "{ to: ", BASE, "--", "packages/web/src/app/navigation.ts"]),
]
for label, args in gaps:
    print(f"grep {BASE} {label}: {grep_count(args)}")
