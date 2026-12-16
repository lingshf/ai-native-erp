# FAMA-66 (FA-34) independent recompute: integer cents, rates in hundredths of a percent.
import random

M = 99_999_999_999  # 999,999,999.99 in cents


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


def calc(existed, p0, s, r, k):
    if not existed:
        d = t = n = rs = u = 0
    else:
        d = s - p0
        t = rnd(d * r, 10000)
        n = d - t
        rs = rnd(n * k, 10000)
        u = n - rs
    assert t + n == d and rs + u == n
    cls = "adjusting" if existed else "non_adjusting"
    eff = "loss_increase" if d > 0 else "loss_decrease" if d < 0 else "none"
    return dict(D=d, T=t, N=n, R=rs, U=u), (cls, eff)


def show(name, existed, p0, s, r, k):
    v, c = calc(existed, p0, s, r, k)
    print(f"{name}: in existed {'yes' if existed else 'no'} P0 {fmt(p0)} S {fmt(s)} r {fmt(r)}% k {fmt(k)}%")
    print("    " + " ".join(f"{key} {fmt(x)}" for key, x in v.items()) + f" {c}")
    return v, c


cases = [
    ("sample", True, 80_000_000, 100_000_000, 2500, 1000),
    ("a decrease S 600,000", True, 80_000_000, 60_000_000, 2500, 1000),
    ("b equal S = P0", True, 80_000_000, 80_000_000, 2500, 1000),
    ("c non-adjusting", False, 80_000_000, 100_000_000, 2500, 1000),
    ("d1 half up D 0.02 r 25", True, 0, 2, 2500, 1000),
    ("d2 half down D -0.02 r 25", True, 2, 0, 2500, 1000),
    ("d3 below half D 0.01 r 33.33", True, 0, 1, 3333, 1000),
    ("e r 0 k 0", True, 0, 100_000_000, 0, 0),
    ("f r 100", True, 0, 100_000_000, 10000, 1000),
    ("w1 P0 0 S M r 0 k 0", True, 0, M, 0, 0),
    ("w2 P0 M S 0 r 100 k 0", True, M, 0, 10000, 0),
    ("w3 P0 0 S M r 0 k 100", True, 0, M, 0, 10000),
    ("w4 P0 M S 0 r 0 k 0", True, M, 0, 0, 0),
]
out = {}
for c in cases:
    out[c[0]] = show(*c)

print(f"cap M {fmt(M)} -> {len(fmt(M))} chars; signed -M {fmt(-M)} -> {len(fmt(-M))} chars")
w = {k: v for k, (v, _) in out.items()}
print("reached:",
      "w1 D = M", w["w1 P0 0 S M r 0 k 0"]["D"] == M, ";",
      "w1 U = M", w["w1 P0 0 S M r 0 k 0"]["U"] == M, ";",
      "w2 D = -M", w["w2 P0 M S 0 r 100 k 0"]["D"] == -M, ";",
      "w2 T = -M", w["w2 P0 M S 0 r 100 k 0"]["T"] == -M, ";",
      "w3 R = M", w["w3 P0 0 S M r 0 k 100"]["R"] == M, ";",
      "w4 U = -M", w["w4 P0 M S 0 r 0 k 0"]["U"] == -M)

rng = random.Random(66)
seen = {}
bound_ok = True
for _ in range(20000):
    existed = rng.random() < 0.7
    pick = lambda: rng.choice([0, M, rng.randint(0, M), rng.randint(0, 10_000)])
    p0, s = pick(), pick()
    if rng.random() < 0.1:
        s = p0
    r, k = rng.randint(0, 10000), rng.randint(0, 10000)
    v, c = calc(existed, p0, s, r, k)
    bound_ok &= all(-M <= x <= M for x in v.values())
    seen[c] = seen.get(c, 0) + 1
grid = [(a, b) for a in ("adjusting", "non_adjusting") for b in ("loss_increase", "loss_decrease", "none")]
for g in grid:
    print("random seed 66", g, seen.get(g, 0))
print("every random amount in [-M, M]:", bound_ok)
print("unreachable ('non_adjusting', 'loss_increase') seen:", ("non_adjusting", "loss_increase") in seen)
print("unreachable ('non_adjusting', 'loss_decrease') seen:", ("non_adjusting", "loss_decrease") in seen)
