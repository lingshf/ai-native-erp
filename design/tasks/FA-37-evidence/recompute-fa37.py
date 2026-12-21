"""FA-37 (D1304): recompute the employee-compensation walkthrough from its step lines.

Python stdlib only, integer cents. Every expected value in the task book is asserted here;
the last line must read "ALL MATCH".

Run (Windows, from this directory):
    set PYTHONIOENCODING=utf-8
    cmd /c "python recompute-fa37.py > recompute-fa37.out.txt"
The output file is UTF-8 with LF line endings.
"""

import sys

sys.stdout.reconfigure(encoding="utf-8", newline="\n")

ACCOUNTS = {
    "1000": ("银行存款", "ASSET", "cash"),
    "2010": ("应付职工薪酬—工资", "LIABILITY", "otherLiabilities"),
    "2011": ("应付职工薪酬—社会保险费", "LIABILITY", "otherLiabilities"),
    "2012": ("应付职工薪酬—住房公积金", "LIABILITY", "otherLiabilities"),
    "2013": ("应付职工薪酬—累积带薪缺勤", "LIABILITY", "otherLiabilities"),
    "2014": ("应付职工薪酬—辞退福利", "LIABILITY", "otherLiabilities"),
    "2210": ("其他应付款", "LIABILITY", "otherLiabilities"),
    "2220": ("应交税费—应交个人所得税", "LIABILITY", "otherLiabilities"),
    "3000": ("实收资本", "EQUITY", "capital"),
    "3100": ("留存收益", "EQUITY", "retainedEarnings"),
    "4000": ("主营业务收入", "REVENUE", "sales"),
    "5300": ("管理费用", "EXPENSE", "operatingExpense"),
    "5400": ("销售费用", "EXPENSE", "operatingExpense"),
}
DEBIT_NORMAL = {"ASSET", "EXPENSE"}


def c(yuan):
    """Whole yuan to integer cents."""
    return yuan * 100


GROSS = c(100_000)
EMPLOYER_SI, EMPLOYER_HF = 24, 10  # percent of gross
PERSONAL_SI_PERMILLE, PERSONAL_HF = 105, 10  # 10.5 % and 10 %
IIT = c(2_350)  # given withholding; the tax computation is out of scope
ABSENCE_DAYS, DAY_RATE = 12, c(400)
TERMINATION = c(30_000)

employer_si = GROSS * EMPLOYER_SI // 100
employer_hf = GROSS * EMPLOYER_HF // 100
personal = GROSS * PERSONAL_SI_PERMILLE // 1000 + GROSS * PERSONAL_HF // 100
net_pay = GROSS - personal - IIT
absence = ABSENCE_DAYS * DAY_RATE
admin_share, sales_share = 60, 40  # percent of gross, also used for employer costs

STEPS = [
    ("1", "normal", "2026-01-02", [("1000", c(500_000), 0), ("3000", 0, c(500_000))]),
    ("2", "normal", "2026-01-15", [("1000", c(200_000), 0), ("4000", 0, c(200_000))]),
    ("3", "normal", "2026-01-20", [
        ("5300", GROSS * admin_share // 100, 0),
        ("5400", GROSS * sales_share // 100, 0),
        ("2010", 0, GROSS),
    ]),
    ("4", "normal", "2026-01-20", [
        ("5300", (employer_si + employer_hf) * admin_share // 100, 0),
        ("5400", (employer_si + employer_hf) * sales_share // 100, 0),
        ("2011", 0, employer_si),
        ("2012", 0, employer_hf),
    ]),
    ("5", "normal", "2026-01-25", [
        ("2010", GROSS, 0),
        ("2210", 0, personal),
        ("2220", 0, IIT),
        ("1000", 0, net_pay),
    ]),
    ("6", "normal", "2026-01-28", [
        ("2011", employer_si, 0),
        ("2012", employer_hf, 0),
        ("2210", personal, 0),
        ("2220", IIT, 0),
        ("1000", 0, employer_si + employer_hf + personal + IIT),
    ]),
    ("A1", "adjusting", "2026-01-31", [("5300", absence, 0), ("2013", 0, absence)]),
    ("A2", "adjusting", "2026-01-31", [("5300", TERMINATION, 0), ("2014", 0, TERMINATION)]),
]

failures = []


def yuan(cents):
    sign = "-" if cents < 0 else ""
    cents = abs(cents)
    return f"{sign}{cents // 100:,}.{cents % 100:02d}"


def check(label, got, want):
    ok = got == want
    if not ok:
        failures.append(label)
    print(f"{'OK  ' if ok else 'FAIL'} {label}: {yuan(got)} (expected {yuan(want)})")


def balances(kinds):
    """Signed balance on each account's normal side after the steps of the given kinds."""
    out = {code: 0 for code in ACCOUNTS}
    for _, kind, _, lines in STEPS:
        if kind not in kinds:
            continue
        for code, dr, cr in lines:
            normal_debit = ACCOUNTS[code][1] in DEBIT_NORMAL
            out[code] += (dr - cr) if normal_debit else (cr - dr)
    return out


def trial(bal):
    debit = sum(v for k, v in bal.items() if ACCOUNTS[k][1] in DEBIT_NORMAL)
    credit = sum(v for k, v in bal.items() if ACCOUNTS[k][1] not in DEBIT_NORMAL)
    return debit, credit


print("== Step vouchers (debit = credit) ==")
for sid, kind, date, lines in STEPS:
    dr = sum(line[1] for line in lines)
    cr = sum(line[2] for line in lines)
    check(f"step {sid} {date} {kind} balanced, {len(lines)} lines", dr, cr)
    for code, d, k in lines:
        side = "借" if d else "贷"
        print(f"       {side} {code} {ACCOUNTS[code][0]} {yuan(d or k)}")

print("\n== Derived amounts ==")
check("employer social insurance 24 %", employer_si, c(24_000))
check("employer housing fund 10 %", employer_hf, c(10_000))
check("personal SI 10.5 % + HF 10 % withheld", personal, c(20_500))
check("net pay = gross - withheld - IIT", net_pay, c(77_150))
check("cumulative paid absence 12 days x 400", absence, c(4_800))
check("step 6 remittance", employer_si + employer_hf + personal + IIT, c(56_850))

unadj = balances({"normal"})
adj = balances({"normal", "adjusting"})

print("\n== Unadjusted trial ==")
d, k = trial(unadj)
check("unadjusted debit", d, c(700_000))
check("unadjusted credit", k, c(700_000))
want_unadj = {"1000": c(566_000), "3000": c(500_000), "4000": c(200_000),
              "5300": c(80_400), "5400": c(53_600)}
for code in ACCOUNTS:
    check(f"unadjusted {code} {ACCOUNTS[code][0]}", unadj[code], want_unadj.get(code, 0))

print("\n== Adjusted trial ==")
d, k = trial(adj)
check("adjusted debit", d, c(734_800))
check("adjusted credit", k, c(734_800))
want_adj = {**want_unadj, "5300": c(115_200), "2013": c(4_800), "2014": c(30_000)}
for code in ACCOUNTS:
    check(f"adjusted {code} {ACCOUNTS[code][0]}", adj[code], want_adj.get(code, 0))

revenue = sum(v for k, v in adj.items() if ACCOUNTS[k][1] == "REVENUE")
expense = sum(v for k, v in adj.items() if ACCOUNTS[k][1] == "EXPENSE")
profit = revenue - expense

post = dict(adj)
for code in ACCOUNTS:
    if ACCOUNTS[code][1] in {"REVENUE", "EXPENSE"}:
        post[code] = 0
post["3100"] += profit

print("\n== Post-closing trial ==")
d, k = trial(post)
check("post-closing debit", d, c(566_000))
check("post-closing credit", k, c(566_000))
want_post = {"1000": c(566_000), "2013": c(4_800), "2014": c(30_000),
             "3000": c(500_000), "3100": c(31_200)}
for code in ACCOUNTS:
    check(f"post-closing {code} {ACCOUNTS[code][0]}", post[code], want_post.get(code, 0))

print("\n== Statements ==")
assets = sum(v for k, v in adj.items() if ACCOUNTS[k][1] == "ASSET")
liabilities = sum(v for k, v in adj.items() if ACCOUNTS[k][1] == "LIABILITY")
capital_and_retained = sum(v for k, v in adj.items() if ACCOUNTS[k][1] == "EQUITY")
check("revenue", revenue, c(200_000))
check("expense", expense, c(168_800))
check("profit", profit, c(31_200))
check("assets", assets, c(566_000))
check("liabilities", liabilities, c(34_800))
check("capitalAndRetained", capital_and_retained, c(500_000))
check("currentEarnings", profit, c(31_200))
check("equity", capital_and_retained + profit, c(531_200))
check("assets = liabilities + equity", assets, liabilities + capital_and_retained + profit)

print("\n== Cash flow (direct, default classes: cash / capital -> financing / else operating) ==")
flows = {"operating": [0, 0], "investing": [0, 0], "financing": [0, 0]}
unclassified = 0
for sid, kind, date, lines in STEPS:
    cash = sum(d - k for code, d, k in lines if ACCOUNTS[code][2] == "cash")
    if cash == 0:
        continue
    groups = {ACCOUNTS[code][2] for code, _, _ in lines if ACCOUNTS[code][2] != "cash"}
    if "fixedAssets" in groups:
        cls = "investing"
    elif groups & {"capital", "otherEquity", "retainedEarnings"}:
        cls = "financing"
    else:
        cls = "operating"
    flows[cls][0 if cash > 0 else 1] += abs(cash)
    print(f"       step {sid}: {cls} {yuan(cash)}")
check("operating inflow", flows["operating"][0], c(200_000))
check("operating outflow", flows["operating"][1], c(134_000))
check("operating net", flows["operating"][0] - flows["operating"][1], c(66_000))
check("investing net", flows["investing"][0] - flows["investing"][1], 0)
check("financing inflow", flows["financing"][0], c(500_000))
check("financing net", flows["financing"][0] - flows["financing"][1], c(500_000))
change = sum(i - o for i, o in flows.values())
check("cash change", change, c(566_000))
check("cash change = closing bank", change, adj["1000"])
check("unclassified vouchers", unclassified, 0)

print()
print("ALL MATCH" if not failures else f"MISMATCH: {len(failures)} -> {failures}")
sys.exit(1 if failures else 0)
