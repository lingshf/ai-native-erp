// FA-37 (D1304): one month of payroll at a software company — short-term pay accrued, paid and
// remitted, then two period-end accruals: accumulating paid absences and a termination benefit.
// Own data in the style of textbook examples; expected values are hand-calculated constants,
// recomputed by design/tasks/FA-37-evidence/recompute-fa37.py.
import type {
  JournalCycleScenario,
  TextbookAccount,
  TextbookLine,
  TextbookTrial,
} from "./types.ts";

const dr = (account: string, amount: string): TextbookLine => ({
  account,
  debit: amount,
  credit: "",
});
const cr = (account: string, amount: string): TextbookLine => ({
  account,
  debit: "",
  credit: amount,
});
const liability = (code: string, name: string): TextbookAccount => ({
  code,
  name,
  category: "LIABILITY",
  reportGroup: "otherLiabilities",
  normalSide: "CREDIT",
  contraOf: null,
});
const expense = (code: string, name: string): TextbookAccount => ({
  code,
  name,
  category: "EXPENSE",
  reportGroup: "operatingExpense",
  normalSide: "DEBIT",
  contraOf: null,
});

const accountMap = {
  银行存款: "1000",
  应付职工薪酬_工资: "2010",
  应付职工薪酬_社会保险费: "2011",
  应付职工薪酬_住房公积金: "2012",
  应付职工薪酬_累积带薪缺勤: "2013",
  应付职工薪酬_辞退福利: "2014",
  其他应付款: "2210",
  应交税费_应交个人所得税: "2220",
  实收资本: "3000",
  留存收益: "3100",
  主营业务收入: "4000",
  管理费用: "5300",
  销售费用: "5400",
};

/** A trial balance: every mapped account at 0.00 except the ones listed. */
const trial = (total: string, balances: Readonly<Record<string, string>>): TextbookTrial => ({
  debit: total,
  credit: total,
  balances: {
    ...Object.fromEntries(Object.values(accountMap).map((code) => [code, "0.00"])),
    ...balances,
  },
});

export const fa37EmployeeCompensation: JournalCycleScenario = {
  id: "FA-37",
  title: "青禾软件公司一月：职工薪酬 / Employee compensation",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["12 Current Liabilities"] },
    { book: "chuji-shiwu", chapters: ["第五章 负债"] },
    { book: "cpa-kuaiji", chapters: ["职工薪酬"] },
  ],
  company: {
    name: "青禾软件公司 / Qinghe Software Co.",
    currency: "CNY",
    scale: 2,
    year: 2026,
    closeMode: "monthly-teaching",
    month: "2026-01",
  },
  accountMap,
  accounts: [
    liability("2010", "应付职工薪酬—工资 / Payroll payable — wages"),
    liability("2011", "应付职工薪酬—社会保险费 / Payroll payable — social insurance"),
    liability("2012", "应付职工薪酬—住房公积金 / Payroll payable — housing fund"),
    liability("2013", "应付职工薪酬—累积带薪缺勤 / Payroll payable — accumulating paid absences"),
    liability("2014", "应付职工薪酬—辞退福利 / Payroll payable — termination benefits"),
    liability("2210", "其他应付款 / Other payables"),
    liability("2220", "应交税费—应交个人所得税 / Taxes payable — individual income tax"),
    expense("5300", "管理费用 / Administrative expenses"),
    expense("5400", "销售费用 / Selling expenses"),
  ],
  steps: [
    {
      id: "1",
      kind: "normal",
      date: "2026-01-02",
      description: "所有者投入资本 500,000 存入银行",
      lines: [dr("1000", "500000.00"), cr("3000", "500000.00")],
    },
    {
      id: "2",
      kind: "normal",
      date: "2026-01-15",
      description: "提供软件服务，收到银行存款 200,000",
      lines: [dr("1000", "200000.00"), cr("4000", "200000.00")],
    },
    {
      id: "3",
      kind: "normal",
      date: "2026-01-20",
      description: "计提本月工资 100,000：管理人员 60%、销售人员 40%",
      lines: [dr("5300", "60000.00"), dr("5400", "40000.00"), cr("2010", "100000.00")],
    },
    {
      id: "4",
      kind: "normal",
      date: "2026-01-20",
      description: "按工资计提单位社保 24% 即 24,000、公积金 10% 即 10,000，按同比例分摊",
      lines: [
        dr("5300", "20400.00"),
        dr("5400", "13600.00"),
        cr("2011", "24000.00"),
        cr("2012", "10000.00"),
      ],
    },
    {
      id: "5",
      kind: "normal",
      date: "2026-01-25",
      description:
        "发放工资 100,000：代扣个人社保 10.5% 与公积金 10% 共 20,500、个税 2,350，实发 77,150",
      lines: [
        dr("2010", "100000.00"),
        cr("2210", "20500.00"),
        cr("2220", "2350.00"),
        cr("1000", "77150.00"),
      ],
    },
    {
      id: "6",
      kind: "normal",
      date: "2026-01-28",
      description: "缴纳单位社保 24,000、公积金 10,000、代扣的 20,500 与个税 2,350，共 56,850",
      lines: [
        dr("2011", "24000.00"),
        dr("2012", "10000.00"),
        dr("2210", "20500.00"),
        dr("2220", "2350.00"),
        cr("1000", "56850.00"),
      ],
    },
    {
      id: "A1",
      kind: "adjusting",
      date: "2026-01-31",
      description: "调整：累积带薪缺勤，预期下期使用 12 天 × 日薪 400 元 = 4,800 元",
      lines: [dr("5300", "4800.00"), cr("2013", "4800.00")],
    },
    {
      id: "A2",
      kind: "adjusting",
      date: "2026-01-31",
      description: "调整：辞退福利，已公告、不可撤回的一次性补偿 30,000，一次性计提，不分期",
      lines: [dr("5300", "30000.00"), cr("2014", "30000.00")],
    },
  ],
  aiTouchpoint: { step: "A1", prompt: "计提累积带薪缺勤：12 天 × 日薪 400 元" },
  expected: {
    unadjusted: trial("700000.00", {
      "1000": "566000.00",
      "3000": "500000.00",
      "4000": "200000.00",
      "5300": "80400.00",
      "5400": "53600.00",
    }),
    adjusted: trial("734800.00", {
      "1000": "566000.00",
      "2013": "4800.00",
      "2014": "30000.00",
      "3000": "500000.00",
      "4000": "200000.00",
      "5300": "115200.00",
      "5400": "53600.00",
    }),
    postClosing: trial("566000.00", {
      "1000": "566000.00",
      "2013": "4800.00",
      "2014": "30000.00",
      "3000": "500000.00",
      "3100": "31200.00",
    }),
    statements: {
      revenue: "200000.00",
      expense: "168800.00",
      profit: "31200.00",
      assets: "566000.00",
      liabilities: "34800.00",
      capitalAndRetained: "500000.00",
      currentEarnings: "31200.00",
      equity: "531200.00",
      contra: [],
    },
    // Receipt 2; payments 5 and 6; capital 1.
    cashFlow: {
      operating: { inflow: "200000.00", outflow: "134000.00", net: "66000.00" },
      investing: { inflow: "0.00", outflow: "0.00", net: "0.00" },
      financing: { inflow: "500000.00", outflow: "0.00", net: "500000.00" },
      change: "566000.00",
      unclassified: 0,
    },
  },
};
