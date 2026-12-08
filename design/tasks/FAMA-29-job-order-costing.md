# FAMA-29 第十二批教学样例：分批法（MA-15，S48）

- Sprint：[S48](S48.md) 第 ② 项（D1024）。设计见本文 D1031，并行与首屏规则见 S48 D1027 与本文“预期 bundle 增长”（S48 首屏上限由 D1031 更新）。依据：[FAMA 教学场景](FAMA-teaching-scenarios.md) §1 的范围（本项把“分批法”从“以后再做”中提出，仍是计算器，不接入账簿）与 §2.1 的样例表。
- 基线：main `e797ad8`（AI-19 #767 已合并；FAMA-28 #769 开发中）。
- **依赖：FAMA-28 合并后才开工**。本项与 FAMA-28 改同一批写死样例数、教材契约、`web/src/app/` 数据模块与目录末尾；FAMA-28 合并后 rebase，再按“现状”表重新 grep 一遍，以实际 base 为准。
- 打包基线：首屏 **推算** = 153,794 B（AI-19 #767 实测，±0）+ FAMA-28 的实际增量（+ AI-20 已合并时的实际增量，D454 ≤ ±10 B）。**本项第一次 bundle-measure 须在实际 base 上实测首屏**：
  - 不等于推算值时，在 PR 正文写出差额与来由；
  - 差额不能由已合并的 FAMA-28 正文实测值与 D454 项解释时，停下报 TL，不按推算计算。
- 不加迁移；实现中发现需要迁移或索引，停下报 PO 与 TL（D685）。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名，不复制教材文字与数字。
- 独立 QA：**需要**（新增界面，D1010 ②）。

## 来由

管理会计已有作业成本法（MA-7）与分步法（MA-8），但没有分批法：学员看不到“按订单（批次）归集成本、按预定分配率分配制造费用、期末多分配或少分配制造费用如何处理”这一条完整链路。分批法是成本会计的第一种基本方法，与分步法对照才能说清“成本对象不同、在产品处理不同”。S48 D1024 把它排为第 ② 项。

所依教材（只记来源与章名）：
- OpenStax《Principles of Accounting, Volume 2》第 4 章 Job Order Costing（预定制造费用分配率、分批成本单、多分配与少分配）；
- 人大《管理会计学》与《成本会计》分批法章；
- CPA《财务成本管理》产品成本计算章（分批法）。

样例与对照用例的数字全部自编。

## 现状（main `e797ad8`，按 FAMA-28 合并后的值写）

- FAMA-28 合并后教学样例 25 个（FA-1..FA-11、MA-1..MA-14），目录最后一项为 FA-11。管理会计走查慢测 `infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`（174 行），用例 “management accounting with the mouse: MA-1 to MA-14 (en, green)”，上限 90 s，最后一步 `samples.walkMa14(page, writes, list)`；`infra/test/support/textbook-walkthrough-samples.ts`（18 行）最后一行导出 `walkMa14`。
- 管理会计目录 `core/src/textbook/catalogue-ma.ts` 最后一项为 MA-14（`route: "/management/transfer-pricing"`）；`core/src/textbook/catalogue.ts` 的 `order` 数组 FAMA-28 后末尾为 `"MA-14"`、`"FA-11"`。教材契约路由枚举在两处：`core/src/contracts/demo-textbook.ts` 的 `textbookSampleSchema.route` 与 `catalogue.ts` 的 `TextbookRoute`。
- 侧栏“管理会计”组（`web/src/app/navigation.ts:73–88`）14 个链接，分步法 `/management/process-costing`（`shell.processCosting`，第 82 行）之后是特殊订单。
- 页面与计算器先例：
  - MA-8 分步法（同组、同为成本计算方法）：`contracts/process-costing.ts`（+`-calc.ts`、`-ratio.ts`）、`web/src/management/ProcessCosting.tsx`；
  - MA-14 转移定价（最近的计算器，结构与拆分方式照抄）：`contracts/transfer-pricing.ts`、`textbook/ma14-transfer-pricing.ts`、`web/src/management/TransferPricing.tsx` 与 `transfer-pricing-*.ts(x)`、`infra/src/demo-ai-transfer-pricing.ts`、`infra/test/support/textbook-walkthrough-ma14.ts`。
- 共用工具：`core/src/contracts/exact-decimal.ts` 的 `roundedUnits`（半分远离零）与 `fixed`（零不带负号）；新计算直接复用，不另写舍入。
- **全仓写死的样例数与侧栏序列**（按 FAMA-28 合并后的值；行号以 rebase 后 grep 为准）：见验收 9，依据 D1022 ④。

  | 位置 | FAMA-28 后的值 | 改为 |
  | --- | --- | --- |
  | `infra/test/http/demo-textbook.test.ts`（标题 “twenty-five”、`toHaveLength(25)`） | 25 | 26（“twenty-six”） |
  | `infra/test/http/companies-textbook-gui.slow.test.ts`（标题 “twenty-five … FA-11 from FAMA-11..28”、`1 + 25`、最后一行 FA-11 及其 href） | 25 / FA-11 | 26（标题追加 MA-15，“FAMA-11..29”）/ 最后一行 MA-15，href `#/management/job-costing?sample=MA-15` |
  | `web/test/ledger-ratio-analysis-page.test.tsx`（注释 “9 + 16 = 25 links”、`changed` 映射、`toHaveLength(25)`） | 25 | 26（注释 “9 + 17 = 26”，映射追加 `"MA-15": "#/management/job-costing?company=TB01&sample=MA-15"`；`unchanged` 的 9 不变） |
  | `infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts:140` 标题 “MA-1 to MA-14” | MA-14 | “MA-1 to MA-15” |
  | `web/test/App.test.tsx:412`、`:457` 侧栏序列（`shell.processCosting` 之后） | — | 插入 `shell.jobCosting` |
  | `web/test/app-route-table-baseline.ts:53–56`（路由表 process-costing 一项）、`:236`（导航行） | — | 各在 process-costing 之后插入 `/management/job-costing` 一项 |
  | `docs/user/teaching-samples.md`（FAMA-28 新增的“S48 起样例共 25 个”） | 25 | 不改（历史口径）；其后新增“FAMA-29 起样例共 26 个”一条 |
  | `docs/user/teaching-samples.md`（“公司页有 25 行样例目录（…）”）与样例表 | 25 | 26（括号内追加“FAMA-28 时是 25 行”）；样例表追加 MA-15 行 |
  | `docs/user/ui-guide.md`（FAMA-28 的 S48 段） | — | 同段追加“教学样例目录 26 行，新增 MA-15；‘管理会计’组在分步法之后新增‘分批法’” |
  | `docs/user/management-accounting.md` | — | 在分步法（MA-8）一节之后新增 MA-15 一节 |

  `packages/infra/bench/` 中出现的 25、26 与样例无关，不改。

## 设计（D1031）

- 新页面 `/management/job-costing`（`web/src/management/JobCosting.tsx`）。
  - 名称：“分批法”（en “Job order costing”）。
  - 导航短键 `shell.jobCosting`，放“管理会计”组、**分步法之后**（成本计算方法相邻；该组变为 15 个链接）。这是插入而不是追加，所以 `App.test` 与路由基线是在中间插入一项。
  - `?sample=MA-15` 预填深链；预填只作初始状态，读取一次后从地址去掉（同 MA-14）。
  - 边输入边算，没有“计算”按钮。页面顶部写明“只在浏览器里计算，不读公司账簿，不生成凭证”。
- **页面一句话**：“分批法按订单（批次）归集成本：直接材料与直接人工直接计入，制造费用按年初预定的分配率分配；期末实际制造费用与已分配数的差额（少分配或多分配）结转到销售成本。”
- **假设**（页面注明）：
  - 单一工厂预定分配率，分配基础为直接人工工时；
  - 期初没有在产品与产成品；
  - 多分配 / 少分配的差额**全部**转入销售成本（简化法；按在产品、产成品、销售成本比例分摊不在范围）；
  - 订单状态三选一：已售（成本进入销售成本）、完工未售（产成品）、在产（在产品）。
- **输入**：

  | 键 | 中文 | 规则 |
  | --- | --- | --- |
  | `budgetedOverhead` | 预计全年制造费用 | 0 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `budgetedLabourHours` | 预计全年直接人工工时 | 0.01 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `actualOverhead` | 本期实际制造费用 | 0 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `jobs` | 订单 | 1–5 行，按位置标为 J1..J5（没有自由文本）；每行 `status` 取枚举 `sold`（已售）、`finished`（完工未售）、`inProcess`（在产）；`units` 整数 1 ≤ x ≤ 1,000,000,000；`directMaterials`、`directLabour` 各 0 ≤ x ≤ 999,999,999.99，最多 2 位小数；`labourHours` 0 ≤ x ≤ 999,999,999.99，最多 2 位小数 |

  没有整组规则：每个字段合规就一定能算（各订单都可以是同一状态、工时可以为 0）。所以解读没有 `invalid` 状态；字段规则（含行数 1–5、未知 `status`、`units` 非整数）不合规为 400。
- **计算**（纯函数 `calculateJobCosting`，与 schema 同在新 `core/src/contracts/job-costing.ts`）：全部按**精确有理数**运算（BigInt，不用浮点），只在下面规定的位置舍入。
  - 预定分配率 r = 预计制造费用 / 预计工时，**精确保留**；页面与结果 JSON 显示 4 位小数（半位远离零），显示值不参与计算。
  - 每张订单：已分配制造费用 = 工时 × r，**舍入到分**（半分远离零）；订单成本 = 直接材料 + 直接人工 + 已分配制造费用（分值）；单位成本 = 订单成本 / 数量，舍入到分，只对已售与完工订单给出，在产订单为 `null`（页面写“—”）。
  - 合计：直接材料、直接人工、已分配制造费用（各订单分值之和，不对合计重新按 r 计算）、订单成本合计。
  - 在产品 = 在产订单成本之和；产成品 = 完工未售订单成本之和；调整前销售成本 = 已售订单成本之和。三者之和恒等于订单成本合计（单元测试对全部用例断言）。
  - 差额 = 实际制造费用 − 已分配制造费用（分值）；> 0 为少分配 `"under"`，< 0 为多分配 `"over"`，= 0 为 `"zero"`。
  - 调整后销售成本 = 调整前销售成本 + 差额。没有已售订单时同样结转（差额全部进入销售成本，见用例 3）。
  - **两层输出**（同 MA-14）：精确层 `jobCostingExact(inputs)` 只供单元测试与格式化；公开层 `calculateJobCosting(inputs)` 是页面、HTTP 与解读上下文唯一使用的结果。
- **与分步法对照**（静态说明表，页面与“会计原理”共用文字，不计算）：成本对象（订单 / 生产步骤）、典型行业（定制、项目 / 大量连续生产）、在产品处理（在产订单成本全额留在在产品 / 按约当产量在完工与在产品之间分配）。
- **样例 MA-15**（自编）：预计制造费用 480,000.00，预计工时 16,000.00，r = 30.0000；实际制造费用 63,500.00。

  | 订单 | 状态 | 数量 | 直接材料 | 直接人工 | 工时 | 已分配制造费用 | 订单成本 | 单位成本 |
  | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | J1 | 已售 | 100 | 40,000.00 | 24,000.00 | 1,200.00 | 36,000.00 | 100,000.00 | 1,000.00 |
  | J2 | 完工未售 | 50 | 18,000.00 | 9,000.00 | 450.00 | 13,500.00 | 40,500.00 | 810.00 |
  | J3 | 在产 | 80 | 22,000.00 | 8,000.00 | 400.00 | 12,000.00 | 42,000.00 | — |

  - 合计：直接材料 80,000.00、直接人工 41,000.00、已分配制造费用 61,500.00、订单成本 182,500.00。
  - 在产品 42,000.00；产成品 40,500.00；调整前销售成本 100,000.00。
  - 差额 63,500.00 − 61,500.00 = 2,000.00（少分配 `"under"`）；调整后销售成本 102,000.00。
- **对照用例**（单元测试与场景测试的常数；除注明外与样例相同）：
  1. **多分配**：实际制造费用 58,000.00。差额 −3,500.00（`"over"`），调整后销售成本 96,500.00。
  2. **恰好分配**：实际制造费用 61,500.00。差额 0.00（`"zero"`），调整后销售成本 100,000.00。
  3. **全部在产**：三张订单都改为 `inProcess`。在产品 182,500.00，产成品 0.00，调整前销售成本 0.00，差额 2,000.00，调整后销售成本 2,000.00；三张订单单位成本都为 `null`。
  4. **精确分配率**：预计制造费用 100,000.00，预计工时 3,000.00（r = 100/3，显示 33.3333）；一张已售订单，数量 3，直接材料 100.00，直接人工 0.00，工时 152.00；实际制造费用 5,066.67。
     - 精确层已分配 15200/3 → 公开层 5,066.67（若用页面显示的四位分配率 33.3333 × 152 = 5,066.6616，会得到 5,066.66，是错的）；
     - 订单成本 5,166.67，单位成本 1,722.22；差额 0.00（`"zero"`），调整后销售成本 5,166.67。
  5. **半分舍入**：预计制造费用 1,000.00，预计工时 8,000.00（r = 0.125，显示 0.1250）；两张已售订单，各数量 1、直接材料与直接人工 0.00、工时 1.00；实际制造费用 0.25。
     - 每张已分配精确 0.125 → 0.13（半分远离零）；已分配合计 0.26（不是 2 × 0.125 = 0.25 再舍入）；
     - 差额 −0.01（`"over"`），调整前销售成本 0.26，调整后 0.25。
- **结果 JSON**（解读上下文 `result`；金额为 2 位小数字符串，`predeterminedRate` 为 4 位小数字符串，`units` 为整数字符串）。样例：

  ```json
  {
    "predeterminedRate": "30.0000",
    "jobs": [
      { "job": "J1", "status": "sold", "units": "100",
        "directMaterials": "40000.00", "directLabour": "24000.00",
        "appliedOverhead": "36000.00", "totalCost": "100000.00", "unitCost": "1000.00" }
    ],
    "totals": { "directMaterials": "80000.00", "directLabour": "41000.00",
                "appliedOverhead": "61500.00", "totalCost": "182500.00" },
    "workInProcess": "42000.00", "finishedGoods": "40500.00", "costOfGoodsSold": "100000.00",
    "actualOverhead": "63500.00", "overheadDifference": "2000.00", "differenceEffect": "under",
    "adjustedCostOfGoodsSold": "102000.00"
  }
  ```

  - `jobs` 按输入顺序，每行键集合相同（上面只写出第一行）；在产订单 `unitCost` 为 `null`。
  - 键名与顺序以此为准。
- **演示回答**（`infra/src/demo-ai-job-costing.ts`）：
  - 样例：引用“30.0000”“61500.00”“2000.00”“102000.00”，说明少分配的含义（实际制造费用高于按预定率分配的数），并说明 J3 的 42000.00 留在在产品、不进入本期销售成本。
  - `"over"`（用例 1）说明多分配冲减销售成本；`"zero"`（用例 2）只写“实际制造费用与已分配数相等，销售成本不调整”；`zero` 分支的文字对任何输入都相同。
  - 教学模式开启时说明“预定分配率”“分批成本单”“多分配 / 少分配”“简化法与按比例分摊的区别”，并与 MA-8 分步法对照成本对象与在产品处理。
  - 中英各一。
- **解读范围** `jobCosting`：
  - 请求 `{ kind: "jobCosting", inputs }`，服务端用同一纯函数重算；请求夹带 `result`、缺键或多余键、任一字段不合规（含行数、未知 `status`、非整数 `units`）→ 400。
  - 上下文顶层键严格为协议键 `scope` / `teaching` / `language` 加业务键 `inputs`（原样）与 `result`（上面的 JSON）。
  - 不发送：公司名称与编号、科目余额、凭证、任何台账数据、样例编号。
  - `rows` 恒为 1。指令文本只陈述计算所示内容，同 `transferPricingInstructions` 的写法；写明“已分配制造费用按精确分配率逐单舍入到分，不用显示的分配率相乘”。

**工具输入边界**（D900）：
- 字段规则 `jobCostingFieldIssue`（逐字段）在页面、核心 schema、HTTP 三层共用。
- 每个边界三层各测 N 与 N+1：
  - 预计工时 0.01 与 0.00、上限与上限加 0.01；
  - 预计制造费用、实际制造费用、各订单直接材料、直接人工、工时 0 与 −0.01、上限与上限加 0.01；
  - `units` 1 与 0、1,000,000,000 与 1,000,000,001、`1.5`（非整数）；
  - 订单 1 行与 0 行、5 行与 6 行，未知 `status`；
  - 2 与 3 位小数。
- 全部字段取上限（5 行、预计工时 0.01）时不溢出、不丢精度，三项余额之和仍等于订单成本合计（单元测试）。

## 冲突域

- core：
  - 新 `contracts/job-costing.ts`（如超 250 行，展示部分拆 `job-costing-figures.ts`，精确计算拆 `job-costing-calc.ts`，同 MA-8）；
  - `core/package.json` 子路径 `@erp/core/contracts/job-costing` 与边界数据模块（只追加 `coreEntries` 与 `applicationContracts` 两行），`core/test/package-exports.test.ts` 追加一项；
  - 新 `application/ai-interpret-scopes/job-costing.ts`；解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `jobCosting`）、OpenAPI（只追加）；
  - `textbook/`：新 `ma15-job-costing.ts`（对照用例多时另拆 `-contrasts.ts`）、`figures-ma15.ts`；`catalogue-ma.ts` 末尾追加 MA-15（`...calculator`），`catalogue.ts` 的 `order` 数组末尾追加 `"MA-15"`（在 `"FA-11"` 之后，即目录最后一项；§2.1 表同样追加在最后），`index.ts` 追加一项；
  - **教材契约**：`demo-textbook.ts` 路由枚举与 `TextbookRoute` 各追加 `/management/job-costing`。FAMA-28 合并后到本项合并前唯一修改者。
- infra：
  - 新演示模板 `demo-ai-job-costing.ts`，`demo-ai-interpret.ts` 分派只追加一行；D990 长度表追加用例；
  - 新 `infra/test/http/ai-interpret-ma-s48.test.ts`；新 `infra/test/scenarios/textbook/ma15-job-costing.test.ts`；
  - 新 `infra/test/support/textbook-walkthrough-ma15.ts`，`textbook-walkthrough-samples.ts` 追加一行 `walkMa15`；
  - 管理会计走查慢测：在 `walkMa14` 之后加一次 `samples.walkMa15(page, writes, list)`，标题按现状表改。本 Sprint 唯一修改者；财务会计走查慢测不碰。
  - 现状表列出的写死样例数所在测试文件（只改计数、标题与最后一行断言）。
- web：
  - 新 `web/src/management/JobCosting.tsx`、`job-costing-*.ts(x)`、`use-job-costing.ts`、`job-costing.css`；
  - `web/src/app/` 三个数据模块（`navigation.ts`、`routes.ts`、`lazy-pages.ts`）与 `ui/labels.ts`（只按“首屏”条款改）；FAMA-28 合并后到本项合并前唯一修改者；
  - `web/test/App.test.tsx` 侧栏序列与 `app-route-table-baseline.ts`（在 process-costing 之后插入）；解读文案（只追加）。
- docs：现状表所列 `docs/user/` 三个文件；[FAMA 教学场景](FAMA-teaching-scenarios.md) §2.1 的 MA-15 行“系统现状”改为已交付（实现 PR 内）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- **不碰**：
  - AI-20 的专属文件：`web/src/trade-quotes/`、`infra/src/storage/trade-quotes.ts` 与 `trade-quote-list-summary.ts`、`tradeQuoteList` 范围、报价 Bench 与夹具、`ai-origin-seed.ts`；
  - FAMA-28 已合并的 `web/src/income-tax/` 与 `deferredTax` 范围；`App.tsx`、其他计算器页面与其契约（含 `process-costing*`、`transfer-pricing*`）、`ai-interpret.css` 与面板组件、迁移。
- **与 AI-20 共同的只追加文件**：见 S48 D1027。后合并者 rebase 后只解决追加行冲突；有冲突解决的 rebase 不走 D1010 ③ 简化复审。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | MA-15 手算常数（公开层 `calculateJobCosting`）：样例的分配率、每张订单的已分配制造费用 / 订单成本 / 单位成本、四项合计、在产品、产成品、调整前销售成本、差额与 `differenceEffect`、调整后销售成本逐键等于“设计”；对照用例 1–5 每个键 | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/job-costing.test.ts`、`infra/test/scenarios/textbook/ma15-job-costing.test.ts` |
| 2 | 精度与不变式（精确层断言分数，公开层断言字符串，分别写）：<br>• 用例 4：精确层 r = 100/3、已分配 15200/3；公开层显示率 “33.3333”、已分配 “5066.67”（不是用显示率算出的 “5066.66”）、订单成本 “5166.67”、单位成本 “1722.22”；<br>• 用例 5：精确层每张 1/8；公开层每张 “0.13”、合计 “0.26”、差额 “-0.01”；<br>• 对全部用例与边界组合：公开层 在产品 + 产成品 + 调整前销售成本 = 订单成本合计；已分配合计 = 各订单分值之和；调整后销售成本 = 调整前 + 差额；<br>• 全部字段取上限不溢出、不丢精度；<br>• 字段边界 N / N+1 三层 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=MA-15` 预填，显示分配率、订单表（每行：订单、状态、数量、直接材料、直接人工、工时、已分配制造费用、订单成本、单位成本）、合计行、三项余额、差额与调整后销售成本，以及与分步法的对照表；<br>• 样例与用例 1、3、4、5 的每格等于 AC1、AC2 公开层的同一组手算值（组件测试逐格断言，不经 HTTP）；<br>• 差额方向用文字（“少分配” / “多分配” / “无差额”）加图标，不只靠颜色；在产订单单位成本显示“—”；用例 4 页面注明“按精确分配率计算”；<br>• 可增删订单行（1–5 行），字段错误显示在该格并由 `role="alert"` 朗读；<br>• 只用键盘可完成全部输入与增删行；<br>• 中英、红绿；缺键测试 | 组件测试 | Linux CI | 新增 `web/test/job-costing.test.tsx`（如超 250 行，按 MA-14 拆 `-keys`） |
| 4 | 解读：服务端上下文 `result` 与样例 JSON 逐键、逐值相等；上下文顶层键集合严格等于 `scope`、`teaching`、`language`、`inputs`、`result`；请求夹带 `result`、多余或缺少字段、0 行或 6 行、未知 `status`、`units` 为 `1.5` 均 400 且适配器未被调用 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-ma-s48.test.ts` |
| 5 | 演示回答引用“30.0000”“61500.00”“2000.00”“102000.00”（中英各一）；用例 1 说明多分配冲减销售成本；用例 2 写“实际制造费用与已分配数相等，销售成本不调整”；教学模式关闭时无“会计原理”；D990 长度表含 `jobCosting` 的样例、用例 1、2、4 与最坏上下文（5 行、金额取上限）× 中英 × 教学开 / 关，≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查（E2E）：管理会计用例在 MA-14 之后用鼠标从公司页清单打开 MA-15，页面显示 30.0000、61,500.00、2,000.00 与 102,000.00；✦ 解读引用“102000.00”并满足 PANEL-01 统一判据；真实 Chrome 390 px：页面无横溢，订单表在自身框内横向滚动、首列固定；管理会计用例 ≤ 90 s；慢测文件与新支持文件各 ≤ 250 行 | 走查慢测 | Linux CI | 现有管理会计走查慢测 |
| 8 | 教材契约：新路由被接受、枚举外路由被拒绝；`GET /api/v1/demo/textbook` 经严格 schema 解析通过，`samples` 共 26 项，最后一项为 MA-15 | 契约测试 + HTTP 测试 | Linux CI | 既有契约与目录测试追加 |
| 9 | **写死的样例数与侧栏序列**（D1022 ④）：<br>• 现状表每一处按“改为”更新；<br>• 反向：PR 正文贴出命令 A 在 head 上的输出，应为空；<br>• 正向：贴出命令 B 的输出，现状表的每个测试文件至少命中一行：目录总数 26（`demo-textbook`、`companies-textbook-gui.slow`、`ledger-ratio-analysis-page`）、末项 MA-15 的准确跳转 `#/management/job-costing?…sample=MA-15`（`companies-textbook-gui.slow`、`ledger-ratio-analysis-page`）、标题 “MA-1 to MA-15”（走查慢测）、`shell.jobCosting`（`App.test`、`app-route-table-baseline`）；<br>• verify 不跑慢测，因此合并前在 head 上本地跑并贴结果：`companies-textbook-gui.slow`、`textbook-walkthrough-ma-gui.slow`、`ledger-ratio-analysis-page`、`demo-textbook`、`App.test` | 测试输出 | Linux CI + 本地 | PR |
| 10 | 打包：<br>• 第一次 bundle-measure 实测 base 首屏，按“基线”条款处置；<br>• 单项按本 PR 实际 base → head，按下表；<br>• PR 正文列出首屏新增的全部源码行；<br>• **每个**合并候选 head（含每次 rebase）首屏绝对值 ≤ 154,114 B（D1031） | bundle-measure | Linux CI | PR |
| 11 | 独立 QA（D989）：在合并候选 head 上复跑验收 3、7 与 R3；回执写明 40 位 head、命令或场景原文与原始产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

AC9 的命令（FAMA-28 合并后在 rebase 后的 head 上运行；可直接复制；固定字符串，不用正则交替）：

```sh
# A：旧计数应全部消失
git grep -n -F -e "twenty-five" -e "toHaveLength(25)" -e "1 + 25" -e "9 + 16" -e "MA-1 to MA-14" -e "FAMA-11..28" -- packages
# B：新计数、末项准确跳转、标题与侧栏
git grep -n -F -e "twenty-six" -e "toHaveLength(26)" -e "1 + 26" -e "9 + 17" -e "MA-1 to MA-15" -e "job-costing?" -e "shell.jobCosting" -- packages/infra/test packages/web/test
```

- 命令 A 若命中与样例数无关的既有行（例如其他测试恰好断言 25 个元素），PR 正文逐行说明为何保留，并由评审确认；不得为让命令 A 为空而改动无关断言。
- `docs/user` 不进命令 A：其中按版本保留的历史计数（现状表标“不改”的行）是有意保留的。

## 性能考虑

纯计算，至多 5 张订单，常数次 BigInt 运算；无数据库读取。解读沿用通用 Bench，不另设。走查多一步；管理会计用例 MA-1..13 在 FAMA-27 的 QA 实测约 7.8 s，离 90 s 上限远。若超过 90 s，停下报 PO，不拆用例、不放宽（D11）。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏（推算 base 见“基线”） | ≤ +150 B（按本 PR 实际 base）；绝对值 ≤ 154,114 B（D1031） |
| 受影响路由 | • 新路由 `src/management/JobCosting.tsx` 合计 ≤ 20,480 B；<br>• 公司页 ≤ +128 B（教材契约一个新路由）；<br>• 其余路由 ±0 |
| 共用解读面板与 `_interpret-button.js` | 共用解读面板 ≤ +400 B（本 PR 单项额度，只追加文案）；`_interpret-button.js` ±0 |

- S48 首屏绝对上限 154,114 B 自 #770（本任务书与 AI-20 任务书）合并起生效，不等 AI-20 实现合并：= D1027 的 153,954 B + AI-20 的 D454 余量 10 B + 本项单项 150 B（D1031）。本项与 AI-20 按任意顺序合并都不超过上限。
- 首屏只新增四样：懒加载注册一项、导航数据一项、路由表一项、`ui/labels.ts` 中英各一条导航文案。首屏不得新增其他 import，不得引用 `core` 契约的值。
- 其他路由或共享块出现非零时，按 D1000 先例停下报 TL。
- 不得为凑预算缩短可见文案或删除无障碍属性；超出即停下报 TL。

## 可读性

- 页面上方一句话（见“设计”）；输入分两块：“预定分配率”（预计制造费用、预计工时，旁边即时显示分配率与“按精确值计算，此处显示 4 位小数”）与“订单”（表格，每行一张订单），其下单列“本期实际制造费用”。
- 订单表下方合计行；其下“成本去向”三行：在产品、产成品、销售成本（调整前），并写“三项之和 = 订单成本合计 182,500.00”。
- 差额块：“实际 63,500.00 − 已分配 61,500.00 = 少分配 2,000.00 → 转入销售成本 → 调整后销售成本 102,000.00”；多分配写“冲减”。
- 与分步法对照表放在页面底部（三行三列，静态）。
- 教学模式开启时，“会计原理”说明预定分配率为什么用年初预计数（及时定价、平滑季节波动）、分批成本单、多分配 / 少分配的结转方法，并与 MA-8 分步法对照。
- 数字右对齐、千分位；390 px 下订单表横向滚动、首列固定。
- 代码：计算拆成具名函数（分配率、逐单分配与成本、合计、成本去向、差额与调整、展示舍入），每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出改动文件中最长的三个文件与三个函数（D940）。

## R3 与迁移

**R3**：需要（界面）。证据：中、英各一张样例结果；用例 1 多分配一张；用例 3 全部在产一张；用例 4 精确分配率一张；字段错误一张；AI 解读面板一张；红绿主题各一张；390 px 一张。

**迁移**：不加。

## 不在范围

- 多分配 / 少分配按在产品、产成品、销售成本比例分摊；期初在产品与产成品；多个分配率（按部门或多种分配基础）：后续练习，另立候选。
- 从总账或生产台账自动取数、生成并过账凭证、分批成本单持久化：本页是计算器。
- 分步法、作业成本法的账簿接入（FAMA §1 “以后再做”不变）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1031 | FAMA-29 MA-15 分批法设计：新页面 `/management/job-costing`（“管理会计”组、分步法之后插入）与 ✦ 范围 `jobCosting`（服务端重算，上下文顶层严格为 `scope`/`teaching`/`language`/`inputs`/`result`，不发公司、科目与台账）；单一预定分配率 = 预计制造费用 / 预计直接人工工时，精确保留、显示 4 位小数；1–5 张订单按位置标 J1..J5，状态为已售 / 完工未售 / 在产；每张订单已分配制造费用 = 工时 × 精确分配率舍入到分（半分远离零），合计用各单分值之和；在产品、产成品、调整前销售成本之和恒等于订单成本合计；差额 = 实际 − 已分配，全部转入销售成本（简化法，不按比例分摊）；没有整组规则，字段不合规为 400；样例与对照用例 1–5 为手算常数；目录追加在最后（MA-15 在 FA-11 之后），全仓写死的样例数 25 → 26 逐处列出，合并前本地跑慢测；依赖 FAMA-28 合并，之后教材契约、`web/src/app/` 数据模块与管理会计走查慢测归本项独占；首屏单项 ≤ +150 B；S48 首屏绝对上限由 D1027 的 153,954 B 更新为 154,114 B（+ AI-20 的 D454 余量 10 B + 本项 150 B），每个合并候选 head 都核；需要独立 QA | 设计 | 本文；S48 D1024、D1027；FAMA-27 D1017、FAMA-28 D1025 先例 |
