# FAMA-69 (FA-36) independent recompute: integer cents, rates in hundredths of a percent.
# Output is ASCII only: Chinese text is measured, never printed.
import random
import subprocess

M = 99_999_999_999  # 999,999,999.99 in cents
BASE = "6c55a3c"


def rnd(num, den):
    """num / den rounded half away from zero (den > 0)."""
    q, r = divmod(abs(num), den)
    if 2 * r >= den:
        q += 1
    return q if num >= 0 else -q


def fmt(c):
    if c is None:
        return "n/a"
    s = "-" if c < 0 else ""
    a = abs(c)
    return f"{s}{a // 100:,}.{a % 100:02d}"


def sign(x):
    return "increase" if x > 0 else "decrease" if x < 0 else "none"


def calc(practicable, a0, a1, a2, r, k):
    t2 = rnd(a2 * r, 10000)
    n2 = a2 - t2
    assert t2 + n2 == a2
    if practicable:
        t0 = rnd(a0 * r, 10000)
        n0 = a0 - t0
        t1 = rnd(a1 * r, 10000)
        n1 = a1 - t1
        c = n0 + n1
        rs = rnd(c * k, 10000)
        u = c - rs
        assert t0 + n0 == a0 and t1 + n1 == a1 and rs + u == c
        method, cumulative = "retrospective_application", sign(c)
    else:
        t0 = n0 = t1 = n1 = c = None
        rs = u = 0
        method, cumulative = "prospective_application", "not_determined"
    values = dict(T0=t0, N0=n0, T1=t1, N1=n1, C=c, R=rs, U=u, T2=t2, N2=n2)
    return values, (method, cumulative, sign(n2))


def show(name, practicable, a0, a1, a2, r, k):
    v, cl = calc(practicable, a0, a1, a2, r, k)
    print(f"{name}: in practicable {'yes' if practicable else 'no'} A0 {fmt(a0)} A1 {fmt(a1)} "
          f"A2 {fmt(a2)} r {fmt(r)}% k {fmt(k)}%")
    print("    " + " ".join(f"{key} {fmt(x)}" for key, x in v.items()) + f" {cl}")
    return v, cl


S = (70_000_000, 50_000_000, 20_000_000)  # A0, A1, A2 of the sample
cases = [
    ("sample", True, *S, 2500, 1000),
    ("a A0 -900,000 A1 100,000", True, -90_000_000, 10_000_000, S[2], 2500, 1000),
    ("b A1 -700,000 (C = 0)", True, S[0], -70_000_000, S[2], 2500, 1000),
    ("b2 all differences 0", True, 0, 0, 0, 2500, 1000),
    ("c impracticable", False, *S, 2500, 1000),
    ("c2 impracticable A2 -200,000", False, S[0], S[1], -20_000_000, 2500, 1000),
    ("c3 impracticable A2 0", False, S[0], S[1], 0, 2500, 1000),
    ("e r 0 k 0", True, *S, 0, 0),
    ("f r 100", True, *S, 10000, 1000),
    ("g A2 -200,000", True, S[0], S[1], -20_000_000, 2500, 1000),
    ("d1 half up A0 0.02 r 25", True, 2, 0, 0, 2500, 1000),
    ("d2 negative half A0 -0.02 r 25", True, -2, 0, 0, 2500, 1000),
    ("d3 below half A0 0.01 r 33.33", True, 1, 0, 0, 3333, 1000),
    ("d4 R half up A0 0.01 r 0 k 50", True, 1, 0, 0, 0, 5000),
    ("d5 R negative half A0 -0.01 r 0 k 50", True, -1, 0, 0, 0, 5000),
    ("d6 T2 half up A2 0.02 r 25", True, 0, 0, 2, 2500, 1000),
    ("w1 A0 A1 A2 M r 0 k 0", True, M, M, M, 0, 0),
    ("w2 A0 A1 A2 -M r 0 k 100", True, -M, -M, -M, 0, 10000),
    ("w3 A0 A1 A2 -M r 100", True, -M, -M, -M, 10000, 1000),
    ("w4 A0 A1 -M A2 0 r 0 k 0", True, -M, -M, 0, 0, 0),
]
out = {}
for case in cases:
    out[case[0].split(" ")[0]] = show(*case)

w = {key: v for key, (v, _) in out.items()}
print(f"cap M {fmt(M)} -> {len(fmt(M))} chars; signed -M {fmt(-M)} -> {len(fmt(-M))} chars")
print(f"cap 2M {fmt(2 * M)} -> {len(fmt(2 * M))} chars; signed -2M {fmt(-2 * M)} -> {len(fmt(-2 * M))} chars")
print("reached:",
      "w1 C = 2M", w["w1"]["C"] == 2 * M, ";",
      "w1 U = 2M", w["w1"]["U"] == 2 * M, ";",
      "w1 N2 = M", w["w1"]["N2"] == M, ";",
      "w2 C = -2M", w["w2"]["C"] == -2 * M, ";",
      "w2 R = -2M", w["w2"]["R"] == -2 * M, ";",
      "w3 T0 = T1 = T2 = -M", w["w3"]["T0"] == w["w3"]["T1"] == w["w3"]["T2"] == -M, ";",
      "w4 U = -2M", w["w4"]["U"] == -2 * M)

methods = ("retrospective_application", "prospective_application")
cumulatives = ("increase", "decrease", "none", "not_determined")
currents = ("increase", "decrease", "none")
grid = [(m, c) for m in methods for c in cumulatives]
grid3 = [(m, c) for m in methods for c in currents]
witness, witness3 = {}, {}
for name, (_, cl) in out.items():
    witness.setdefault(cl[:2], []).append(name)
    witness3.setdefault((cl[0], cl[2]), []).append(name)
for g in grid:
    print("witness method x cumulative", g, ", ".join(witness.get(g, [])) or "NONE")
for g in grid3:
    print("witness method x current", g, ", ".join(witness3.get(g, [])) or "NONE")

rng = random.Random(69)
seen, seen3 = {}, {}
bound_ok = True
for _ in range(20000):
    practicable = rng.random() < 0.6
    pick = lambda: rng.choice([0, M, -M, rng.randint(-M, M), rng.randint(-10_000, 10_000)])
    a0, a1, a2 = pick(), pick(), pick()
    if rng.random() < 0.1:
        a1 = -a0
    r, k = rng.randint(0, 10000), rng.randint(0, 10000)
    v, cl = calc(practicable, a0, a1, a2, r, k)
    for key, x in v.items():
        if x is None:
            continue
        cap = 2 * M if key in ("C", "R", "U") else M
        bound_ok &= -cap <= x <= cap
    seen[cl[:2]] = seen.get(cl[:2], 0) + 1
    seen3[(cl[0], cl[2])] = seen3.get((cl[0], cl[2]), 0) + 1
for g in grid:
    print("random seed 69", g, seen.get(g, 0))
for g in grid3:
    print("random seed 69 current", g, seen3.get(g, 0))
print("every random amount within its cap (C, R, U 2M; others M):", bound_ok)
reachable = [g for g in grid if g in (("retrospective_application", "increase"),
                                       ("retrospective_application", "decrease"),
                                       ("retrospective_application", "none"),
                                       ("prospective_application", "not_determined"))]
print("4 reachable method x cumulative cells seen:", all(seen.get(g, 0) > 0 for g in reachable))
print("4 unreachable method x cumulative cells seen:",
      any(seen.get(g, 0) > 0 for g in grid if g not in reachable))
print("6 method x current cells seen:", all(seen3.get(g, 0) > 0 for g in grid3))

# D990 structural bound (rule 34). Templates are the claim texts and demo answer of the task
# book; every placeholder takes its widest legal form. U+2212 is the demo minus (one char).
MINUS = "\u2212"
AM = fmt(M)                     # 14: unsigned per-year amount
SAM = MINUS + AM                # 15: signed per-year amount
A2M = fmt(2 * M)                # 16: unsigned C, R, U (claims quote magnitudes)
RATE = "100.00"

zh = {
    "open": "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
    "facts_yes": f"累积影响数能切实可行地确定：是；税前利润差异：上年以前各年 {SAM}，上年 {SAM}，本年 {SAM}；所得税税率 {RATE}%，盈余公积提取比例 {RATE}%。",
    "facts_no": f"累积影响数能切实可行地确定：否；税前利润差异：上年以前各年 {SAM}，上年 {SAM}，本年 {SAM}；所得税税率 {RATE}%，盈余公积提取比例 {RATE}%。",
    "retro": "累积影响数能切实可行地确定，采用追溯调整法：调整本年年初留存收益和比较报表相关数字。",
    "prosp": "累积影响数不能切实可行地确定，采用未来适用法：不计算累积影响数，年初留存收益不调整。",
    "inc": f"累积影响数（税后）为 {A2M}，本年年初留存收益调增，其中盈余公积 {A2M}、未分配利润 {A2M}。",
    "dec": f"累积影响数（税后）为减少 {A2M}，本年年初留存收益调减，其中盈余公积 {A2M}、未分配利润 {A2M}。",
    "none": "累积影响数为 0.00，年初留存收益不调整。",
    "nd": "以前各年的差异不追溯。",
    "cur_inc": f"本年税前利润增加 {AM}，所得税费用增加 {AM}，净利润增加 {AM}。",
    "cur_dec": f"本年税前利润减少 {AM}，所得税费用减少 {AM}，净利润减少 {AM}。",
    "cur_none": "本年净利润不受影响。",
    "changes": f"所得税影响：上年以前各年 {SAM}，上年 {SAM}。",
    "sep": "",
    "principles": "会计原理："
    + "累积影响数能切实可行地确定时采用追溯调整法，否则采用未来适用法。"
    + "累积影响数是以前各年税前利润差异的税后合计，调整本年年初留存收益，分为盈余公积与未分配利润。"
    + "本页只给所得税影响净额，假定差异全部计入损益。"
    + "本页只计算，不记账。",
}
en = {
    "open": "Demo interpretation: a template with these numbers filled in, not a real analysis.",
    "facts_yes": f"Cumulative effect practicable: yes; profit-before-tax differences: earlier years {SAM}, prior year {SAM}, this year {SAM}; tax rate {RATE}%, reserve rate {RATE}%.",
    "facts_no": f"Cumulative effect practicable: no; profit-before-tax differences: earlier years {SAM}, prior year {SAM}, this year {SAM}; tax rate {RATE}%, reserve rate {RATE}%.",
    "retro": "The cumulative effect is practicable, so the change is applied retrospectively: opening retained earnings and comparatives are adjusted.",
    "prosp": "The cumulative effect is impracticable, so the change is applied prospectively: no cumulative effect is computed and opening retained earnings are not adjusted.",
    "inc": f"The cumulative effect after tax is {A2M}, raising opening retained earnings: surplus reserve {A2M}, undistributed profit {A2M}.",
    "dec": f"The cumulative effect after tax is a reduction of {A2M}, lowering opening retained earnings: surplus reserve {A2M}, undistributed profit {A2M}.",
    "none": "The cumulative effect is 0.00; opening retained earnings are not adjusted.",
    "nd": "Earlier years' differences are not carried back.",
    "cur_inc": f"This year profit before tax rises by {AM}, tax expense by {AM} and net profit by {AM}.",
    "cur_dec": f"This year profit before tax falls by {AM}, tax expense by {AM} and net profit by {AM}.",
    "cur_none": "This year's net profit is unaffected.",
    "changes": f"Tax effect: earlier years {SAM}, prior year {SAM}.",
    "sep": " ",
    "principles": "Accounting principles: "
    + "Retrospective if the cumulative effect is practicable, otherwise prospective. "
    + "The cumulative effect, earlier years' after-tax differences, adjusts opening retained earnings (surplus reserve and undistributed profit). "
    + "Net tax effect only; all differences go through profit or loss. "
    + "Nothing is posted.",
}

def answer(words, method, cumulative, current, teaching):
    retro = method == "retrospective_application"
    parts = [words["facts_yes" if retro else "facts_no"], words["retro" if retro else "prosp"],
             words[{"increase": "inc", "decrease": "dec", "none": "none",
                    "not_determined": "nd"}[cumulative]],
             words[{"increase": "cur_inc", "decrease": "cur_dec", "none": "cur_none"}[current]]]
    if retro:
        parts.append(words["changes"])
    head = words["open"] + ("" if words["sep"] == "" else " ")
    text = head + words["sep"].join(parts)
    return text + ("\n\n" + words["principles"] if teaching else "")


branches = [(m, c, cur) for (m, c) in reachable for cur in currents]
print("D990 branches (reachable method x cumulative x current):", len(branches))
worst = 0
for lang, words in (("zh", zh), ("en", en)):
    for teaching in (False, True):
        lengths = [len(answer(words, *b, teaching)) for b in branches]
        best = max(lengths)
        worst = max(worst, best)
        print(f"D990 bound {lang}{'+principles' if teaching else ''}: {best} "
              f"(branch {branches[lengths.index(best)]})")
print("D990 limit 1200; worst", worst, "; margin", 1200 - worst, "; within:", worst <= 1200)


def grep_count(args):
    res = subprocess.run(["git", "grep", "-n", "-I", *args], capture_output=True, text=True,
                         encoding="utf-8")
    return len([line for line in res.stdout.splitlines() if line])


gaps = [
    ("P1a (zh cumulative effect) | policyChange | accountingPolicy -- packages",
     ["-e", "累积影响数", "-e", "policyChange", "-e", "accountingPolicy", BASE, "--", "packages"]),
    ("P1b -i accounting-policy | policy-change | FA-36 | (zh retrospective application | prospective application) -- packages scripts docs",
     ["-i", "-e", "accounting-policy", "-e", "policy-change", "-e", "FA-36", "-e", "追溯调整法",
      "-e", "未来适用法", BASE, "--", "packages", "scripts", "docs"]),
    ("P1c -i -w fa36 -- packages scripts docs",
     ["-i", "-w", "-e", "fa36", BASE, "--", "packages", "scripts", "docs"]),
    ("P1d -F \"/accounting -- packages",
     ["-F", "-e", "\"/accounting", BASE, "--", "packages"]),
    ("P2a (zh accounting policy change) -- packages docs/user",
     ["-e", "会计政策变更", BASE, "--", "packages", "docs/user"]),
    ("P2b (zh retrospective adjustment) -- packages docs/user",
     ["-e", "追溯调整", BASE, "--", "packages", "docs/user"]),
    ("P3 toHaveLength(63) | (zh 63 samples / rows / catalogue) -- packages docs/user scripts",
     ["-e", "toHaveLength(63)", "-e", "样例共 63", "-e", "63 行", "-e", "目录 63", BASE, "--",
      "packages", "docs/user", "scripts"]),
    ("P4 error-correction -- textbook, demo-textbook.ts, web/src/app",
     ["-e", "error-correction", BASE, "--", "packages/core/src/textbook",
      "packages/core/src/contracts/demo-textbook.ts", "packages/web/src/app"]),
    ("P5 FA-35 -- packages/infra/test", ["-e", "FA-35", BASE, "--", "packages/infra/test"]),
    ("scopes kind: z.literal( -- ai-interpret.ts",
     ["-e", "kind: z.literal(", BASE, "--", "packages/core/src/contracts/ai-interpret.ts"]),
    ("nav { to:  -- navigation.ts", ["-F", "-e", "{ to: ", BASE, "--", "packages/web/src/app/navigation.ts"]),
    ("blocked= -- packages/web/src (lines)", ["-F", "-e", "blocked=", BASE, "--", "packages/web/src"]),
]
for label, args in gaps:
    print(f"grep {BASE} {label}: {grep_count(args)}")
