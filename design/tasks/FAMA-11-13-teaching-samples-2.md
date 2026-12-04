# FAMA-11..13 第二批教学样例：现金流量表间接法、弹性预算与制造费用差异、资本预算（S39）

- Sprint：[S39](S39.md) 第 1、2、3 项（D901）。依据：[FAMA 教学场景](FAMA-teaching-scenarios.md) §1 的“以后再做”清单，从中挑出不需要用户决定、不加迁移、能用现有数据或纯计算跑通的三项。
- 基线：main `99e0fdd`（S38 全部合并）。本地 Windows 构建的 bundle 数字见各节“预期 bundle 增长”；Linux bundle-measure 结果为准，派发时由开发者在 PR 中给出同一 base 的 Linux 数字（base 采集 run [47413618593](https://github.com/lingshf/ai-native-erp/actions/runs/47413618593)）。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名，不复制教材文字与数字。
- 三项都**不加迁移**；任何一项实现中发现需要迁移或索引，停下报 PO，不擅自加（D685）。

## 共同规则（D905）

- **样例登记**（每项只追加，后合并者 rebase）：
  - `packages/core/src/textbook/` 新增各自的样例文件（`fa4-indirect-cash-flow.ts`、`ma5-flexible-budget.ts`、`ma6-capital-budgeting.ts`），在 `catalogue.ts`、`figures.ts`、`index.ts` 各追加一项；手算预期是常量，不由被测代码算出（D841）。
  - 样例清单（`web/src/companies/textbook-samples.tsx`）按服务端目录（`GET /api/v1/demo/textbook`）显示，标题与链接都来自目录，web 不加每个样例的文案键；行内链接由 `textbook-sample-row.tsx` 按 `route` 与 `kind` 通用拼出，不改。
- **教材契约：单一变更点，归 FAMA-12**：按 D905 ⑥，目录 GET 的响应由严格 schema 解析，服务端（`infra/src/http/demo.ts`）与公司页（`use-companies.ts`）都会拒绝枚举外的路由。路由枚举有两处：`core/src/textbook/catalogue.ts` 的 `TextbookRoute` 与 `core/src/contracts/demo-textbook.ts` 的 `textbookSampleSchema.route`（OpenAPI `contracts/openapi/demo-textbook.ts` 由该 schema 生成）。
  - **FAMA-12 一次加入两个值** `/management/flexible-budget` 与 `/management/capital-budgeting`，两处枚举同改；契约测试断言两个值都被接受、枚举外的值仍被拒绝。目录项只追加 MA-5 自己的一项。
  - **FAMA-13 不改契约**，只追加 MA-6 的目录项；须在 FAMA-12 合并后 rebase 再合并（串行合并，见 [S39 并行与派发](S39.md#并行与派发)）。FAMA-13 先合并会使目录 GET 失败，所以 FAMA-13 的 PR 若在 FAMA-12 之前就绪，等待而不自行加枚举值。
  - FAMA-11 的 FA-4 用已有路由 `/reports`，不改契约。
  - 现有断言目录条目数（7）的测试由各项按追加后的数目更新（FA-4、MA-5、MA-6 各 +1，三项全部合并后为 10）；后合并者以 rebase 后的实际数目为准。
- **整合验收（三项中最后合并者负责，按建议顺序为 FAMA-13）**：① HTTP 测试：生成后 `GET /api/v1/demo/textbook` 经严格 schema 解析通过，`samples` 共 10 项、按 FAMA §2.1 顺序，FA-4 由承载 FA-1 的公司列出；② 走查慢测：管理会计用例从公司页清单依次打开 MA-5、MA-6 两条深链，两页都已预填并显示手算结果；财务会计用例从清单打开 FA-4；③ 公司页打包按下面“公司页”一行核对累计增量。
  - `scenario` 解读范围随目录自动覆盖新样例；每个样例的 `steps` ≤ 30、`figures` ≤ 20（现有上限，`contracts/demo-textbook.ts`、§2.1 `scenario` 行），超出属实现错误，测试按现有上限断言。
- **承载**：FA-4 用 FA-1 的数据，由 FA-1 样例公司承载（与 FA-3 相同，生成器不加步骤）；MA-5、MA-6 是计算器，清单给 `?sample=MA-5` / `?sample=MA-6` 预填深链（同 D880 的 MA-1、MA-2）。
- **走查慢测**：在 FAMA-10 的 `textbook-walkthrough-gui.slow.test.ts` 中追加断言，不新开慢测文件：FA-4 追加到财务会计用例（中文、红色、只用键盘），MA-5、MA-6 追加到管理会计用例（英文、绿色）。每个用例仍 ≤ 90 s（D891 ②）；PR 附追加前后本机耗时。超出时停下报 PO，不拆用例、不放宽。
- **AI 触点（D848）界面可见**：FA-4 用已有的报表页 ✦ 解读（`statements` 范围扩键）；MA-5、MA-6 各加一个只读 ✦ 解读范围，按钮放在结果区标题旁，与本量利页相同。演示回答从上下文取数（D892 的做法），中英两份，带演示声明，教学模式关闭时没有“会计原理”一节。
- **管理会计页面**：新路由懒加载，导航链接沿 D857 ③ 放在“只读报表”组、标准成本差异之后；计算在浏览器内完成，**不加计算端点**（与本量利不同：本量利走 `POST /api/v1/ma/cvp`）。web 只能导入 `@erp/core/contracts/*`，所以纯计算函数与输入 schema 放在 `core/src/contracts/flexible-budget.ts`、`core/src/contracts/capital-budgeting.ts`，`application/management-accounting/` 下同名文件只做再导出；`core/package.json` 追加对应的 `./contracts/...` 子路径，`scripts/check-boundaries.mjs` 追加映射（TL 批准，D905 ⑦）。解读时服务端用同一函数重算后发送，不接受页面送来的结果。

## FAMA-11 现金流量表间接法（FA-4）

**来由**：FAMA-04 交付了直接法（D843）；现行会计准则要求在附注中“将净利润调节为经营活动现金流量”，教材（OpenStax V1 第 16 章；初级 第八章；CPA《会计》财务报告章）也以间接法为重点。FA-1 已有全部数据，缺的只是计算与展示。

**设计**，见 D902：
- **不加迁移，不加“非现金”科目标记**。用科目已有的现金流量类别（`cashFlowClass ?? defaultCashFlowClass(reportGroup)`，`domain/cash-flow.ts:35-40`）推出，规则唯一、无模式开关：
  - 把非现金科目分为**经营类**（类别为 `operating`）与**非经营类**（`investing`、`financing`）；
  - 经营活动现金流量净额（间接法）=
    1. 净利润（同一阶段、同一月份的利润表利润）；
    2. 减：类别为投资或筹资的**损益**科目在本月的净贷方发生额（如归入投资活动的处置利得）；
    3. 加：**不含现金行**的凭证中，非经营类科目行的净贷方发生额合计（如折旧：贷记累计折旧，属于 `fixedAssets` → 投资类；赊购设备时固定资产与应付款相互抵消，合计为 0）；
    4. 加：每个经营类**资产负债**科目的本月净贷方发生额（贷 − 借：应收、预付增加为负，应付增加为正），页面与解读按报表分组汇总成行。
  - 这四项之和与直接法经营活动净额在“没有未分类凭证”时恒等（对每张凭证借贷相等即可推出）。页面同时列出两者与差额；差额只在有未分类凭证时可能非 0，此时提示“有 N 张未分类凭证，拆分后差额应为 0”，链接到现有未分类列表。
- **阶段**：未调整、调整后两个阶段按本阶段的凭证计算；结账后阶段的间接法与调整后阶段相同（结账凭证不计入：结账后利润为 0，若计入会把利润搬到留存收益一行，教学上误导），页面在结账后阶段注明“按结账前口径”。
- **不加入报表核对**：`reconciliation.checks` 与 `allPass` 不变（不改变现有报表、首页与结账清单的判定）；间接法与直接法的比较只在本节显示。
- **契约**：`ReportDto.cashFlow` 只追加响应字段 `indirect`：`{ basisStage, netIncome, nonOperatingPnl, nonCashAdjustments, workingCapital: [{ reportGroup, change }], operating, directOperating, difference }`（整数 minor）。请求 schema 不变。
- **存储**：`infra/src/storage/report-cash-flow.ts` 只追加一个聚合查询：本月、本阶段、不含现金行的已过账凭证，按科目求借贷合计（`GROUP BY account`），只取非经营类科目由领域层过滤；与凭证数无关，一次查询。经营类资产负债科目的变化取现有报表行的借、贷发生额，不另查。
- **页面**：`web/src/ledger-reports/cash-flow-report.tsx` 直接法表下方加“补充资料：将净利润调节为经营活动现金流量”一节（新组件 `cash-flow-indirect.tsx`，同一路由 chunk，不懒加载），四类行、合计、与直接法比较一行；正负号用文字“增加 / 减少”与正负数，不只靠颜色。
- **解读**：`statements` 范围追加键 `cashFlow.indirect`：`netIncome`、`nonOperatingPnl`、`nonCashAdjustments`、按报表分组的营运资本变化、`operating`、`directOperating`、`difference`（白名单见 [AI 史诗 §2.1](AI-NATIVE-epic.md#21-发出载荷白名单d832) `statements` 行的 S39 追加）；不发科目明细与凭证。演示模板（D892 的 `statements` 文件）追加一句引用净利润、折旧类调整与经营活动净额。

**FA-4 样例与手算预期**（FA-1 一月，调整后阶段）：

| 行 | 金额 |
| --- | --- |
| 净利润 | 4,300 |
| 减：归入投资 / 筹资的损益 | 0 |
| 加：非现金凭证中的投资 / 筹资项目（A2 折旧，贷 1610 累计折旧） | 200 |
| 1220 其他应收款 增加 | −2,000 |
| 1200 预付账款 增加（0 → 4,000） | −4,000 |
| 2000 应付职工薪酬 增加 | +1,000 |
| 2210 其他应付款（+1,500 − 1,500） | 0 |
| **经营活动现金流量净额（间接法）** | **−500** |
| 直接法经营活动净额（FA-3） | −500 |
| 差额 | 0 |

营运资本行在页面上按报表分组合计；测试先按科目断言上表，再按各科目在内置科目表中的报表分组求和断言分组行（分组由科目表决定，不在任务书写死）。未调整阶段：净利润 7,500（13,000 − 5,500），无非现金调整中的投资类项目，营运资本 −2,000（1220）− 6,000（1200）+ 0（2210）= −8,000，经营活动 −500，与直接法相同。

**工具输入边界**（D900）：
- 报表端点的请求不变（不加参数），不适用新的参数边界；现有月份、阶段、公司的错误路径不变，用现有测试覆盖。
- `statements` 解读：请求 schema 不变（严格）；新增的营运资本行按报表分组汇总，条目数受报表分组枚举限制（现有上限“报表分组 ≤ 30”，超出 `invalid`，不截断）；测试：一家有 60 个经营类资产负债科目、分属 6 个分组的公司，载荷的营运资本行恰为 6 行、不含任何科目代码（逐键比较）。不发送：科目代码与名称、凭证、往来单位。

**冲突域**：
- core：`domain/cash-flow.ts`（追加间接法函数，或新文件 `domain/cash-flow-indirect.ts`）、`contracts/reports.ts`（只追加响应字段）、`application/ai-interpret-scopes/statements.ts`（追加键）、`textbook/`（追加 FA-4）；
- infra：`storage/report-cash-flow.ts`、`storage/reports.ts`（接线）、D892 的 `statements` 演示模板文件、`bench/cash-flow.ts`（追加断言）、FA-4 场景测试、走查慢测（追加）；
- web：`ledger-reports/cash-flow-report.tsx`、新 `cash-flow-indirect.tsx`、报表与解读文案（只追加）；
- 不碰：直接法分类规则（D843）、报表核对、结账、迁移。与 FAMA-12/13 只共用 `textbook/` 目录登记与走查慢测（只追加；不改教材契约）；与 AI-13、FOCUS-03 不相交（解读面板文件由 FOCUS-03 改，本项只追加 `interpret-labels.ts` 的范围披露文字，后合并者 rebase）。

**验收标准**

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-4 手算常数：调整后与未调整两个阶段，上表每一行（按科目，再按分组）、间接法合计、直接法合计与差额 0 | 集成测试（HTTP，临时 SQLite，经公开 API） | Linux CI | 新增 `infra/test/scenarios/textbook/fa4-indirect-cash-flow.test.ts` |
| 2 | 恒等：随机生成 200 组平衡凭证（含现金单边、现金双边、无现金、单类别轧差、多类别轧差、投资类损益科目），未分类为 0 时差额恒为 0；有未分类时差额等于未分类凭证中经营类行与非经营类行之间的重分类额（测试按凭证手算） | 单元测试（固定种子） | Linux CI | 新增 `core/test/domain/cash-flow-indirect.test.ts` |
| 3 | 结账后阶段的间接法各行等于调整后阶段，页面显示“按结账前口径”；报表 `reconciliation.checks` 与 `allPass` 与 base 逐项相同（同一夹具） | 集成测试 | Linux CI | 追加到 `infra/test/application/cash-flow-report.test.ts` |
| 4 | 赊购设备（借 固定资产、贷 其他应付款，非现金）与非现金处置损失（损益科目类别改为投资）各一例：经营活动净额不受影响 | 单元测试 | Linux CI | 同 2 |
| 5 | 解读载荷：`statements` 追加键与 §2.1 逐键相等；60 个科目 6 个分组的公司只发 6 行营运资本、无科目代码 | HTTP 测试（`aiHttpFixture`） | Linux CI | 追加到现有 `statements` 解读测试 |
| 6 | 演示回答含“4,300.00”“200.00”“−500.00”（中英格式各一），教学模式关闭时无“会计原理” | 单元测试 | Linux CI | D892 `statements` 模板测试追加 |
| 7 | 页面：中、英、红、绿下补充资料一节显示上表数字；有未分类凭证时显示提示与链接；Tab 可达；缺键测试 | 组件测试 + 走查慢测（FA 用例） | Linux CI | `web/test/cash-flow-report.test.tsx` 追加；走查慢测追加 |
| 8 | 性能：`bench/cash-flow.ts` 在 D797 规模上 p95 ≤ 1,000 ms（FAMA-04 预算不变），并按 D873 相对门槛对比 base（读场景 +20 ms；6 对中至少 5 对通过且比值中位数 ≤ 1） | 基准 | Linux（bench 工作流） | `bench/cash-flow.ts` |
| 9 | 零写入：读报表与解读各一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 追加 |

**测试**：如上表；新测试文件在 `scripts/test-shard-weights.json` 只叠加新键（D821）。

**性能考虑**：规模取 D797 账套（`bench/cash-flow.ts` 现有夹具）；新增一次 `GROUP BY account` 聚合（只扫本月凭证行，走现有凭证日期与公司索引，PR 中附查询计划）；每次请求查询次数 +1，与凭证数无关；无分页；只读，无事务变化。

**预期 bundle 增长**（base `99e0fdd`，本地 masked gzip-9；Linux 为准）：

| 项 | 预算 |
| --- | --- |
| 首屏 | ±0 |
| 受影响路由 | `src/LedgerReports.tsx` ≤ +1,536 B（base 22,489 B；新组件与文案，估算按 `cash-flow-report.tsx` 现有规模的一半）；公司页 ±0（FA-4 只是服务端目录多一项，不改契约与 web）（Linux run 47413618593：`src/companies/Companies.tsx` 路由合计 14,465 B，其中路由块 5,565 B，含 `contracts/demo-textbook.ts` 的 schema；该 schema 只有公司页加载，不在共享块中） |
| 共用解读面板与 `InterpretButton` | `LedgerReports` 已静态引入 `InterpretButton`，按钮块 0；共用面板块（`interpret-panel.tsx`，base 14,130 B）只追加 `statements` 披露文字 ≤ +150 B |
| 共享契约块 | `contracts/reports.ts` 只加类型时应为 0。若改动出现在共享块 `_reports-data.js`（base 1,567 B），它被 10 个路由加载（BusinessEvents、Inventory、Journals、LedgerReports、PeriodClose、Reports、TaxSettlement、TradeInvoices、counts-view、fx-entry），每个 ≤ +80 B（D899 口径），超出停下报 TL |
| 自动加载的闭包 | 不适用：新组件随报表页静态加载，没有新的懒加载块 |

**R3**：需要（界面）：中、英各一张补充资料；有未分类凭证时的提示一张；红绿主题各一张。**迁移**：不加。

## FAMA-12 弹性预算与制造费用差异（MA-5）

**来由**：MA-2 只做了直接材料与直接人工差异；教材（OpenStax V2 第 7 章 7.2、第 8 章 8.4–8.5；人大 第 8 章；CPA《财务成本管理》第十三章 标准成本法）在其后讲弹性预算与制造费用差异，MA-4 的预算与实际是静态预算。

**设计**，见 D903：
- 新页面 `/management/flexible-budget`（`web/src/management/FlexibleBudget.tsx`），一个表单、两张结果表：
  1. **弹性预算对比**：行 = 收入、直接材料、直接人工、变动制造费用、边际贡献、固定制造费用、营业利润；列 = 实际、弹性预算（实际产量）、静态预算（预算产量）、弹性预算差异（实际 − 弹性）、销量差异（弹性 − 静态）。
  2. **制造费用差异**：变动制造费用耗费差异、效率差异；固定制造费用耗费（预算）差异、产量差异；合计等于实际制造费用 − 已分配制造费用。
- **符号与判定**（与 MA-2、MA-4 一致，规则唯一）：差异 = 实际 − 基准（或弹性 − 静态）；成本行正数为“不利”、负数为“有利”；收入、边际贡献、利润行负数为“不利”；0 为“无差异”。判定用文字，不只靠颜色。
- **计算**：纯函数与 schema 在 `core/src/contracts/flexible-budget.ts`（application 层再导出，见共同规则），输入输出为十进制字符串，内部用 BigInt（同 `cvp.ts` 的 micros 做法），金额结果按 2 位小数四舍五入。为保证恒等，两处用倒挤（与 MA-2 尾差规则相同）：
  - 变动制造费用效率差异 = round((实际工时 − 标准工时) × 变动费用率)；耗费差异 = 实际变动制造费用 − round(实际产量标准工时 × 费用率) − 效率差异。
  - 固定制造费用已分配额 = round(标准工时 × 固定预算 ÷ 预算工时)；产量差异 = 固定预算 − 已分配额；耗费差异 = 实际固定制造费用 − 固定预算。
  - 尾差例：固定预算 10,000、预算工时 3、标准工时 1 → 已分配 3,333.33、产量差异 6,666.67，两者之和恰为 10,000.00。
- **输入**（14 项，与请求 schema 的字段一一对应，以 schema 为准）：
  - 数量类（5 项，最多 6 位小数）：预算产量 `budgetUnits`、实际产量 `actualUnits`、单位标准工时 `standardHoursPerUnit`、变动制造费用率（每工时）`variableOverheadRate`、实际工时 `actualHours`；
  - 金额类（9 项，最多 2 位小数）：单位标准售价 `standardPrice`、实际售价 `actualPrice`、单位标准材料成本 `standardMaterialPerUnit`、单位标准人工成本 `standardLaborPerUnit`、固定制造费用预算 `fixedOverheadBudget`、实际材料成本 `actualMaterial`、实际人工成本 `actualLabor`、实际变动制造费用 `actualVariableOverhead`、实际固定制造费用 `actualFixedOverhead`。
  - 预算工时 = 预算产量 × 单位标准工时（派生，不输入）。
- **解读范围 `flexibleBudget`**：发送全部输入与服务端重算的两张表；不发公司数据与科目。1 行。
- 不做差异分录（制造费用的分配与结转涉及成本核算流程，不在本项）；页面文字注明“本页只计算，不生成凭证”。

**MA-5 样例与手算预期**（“木制收纳盒”二月，自编，接 MA-2 的标准）：预算产量 1,200、实际产量 1,000；标准售价 90、实际售价 88；单位标准材料 30、人工 20；单位标准工时 0.5、变动制造费用率 8、固定制造费用预算 12,000；实际材料 30,450、人工 21,320、工时 520、变动制造费用 4,420、固定制造费用 12,500。

| 行 | 实际 | 弹性预算 | 静态预算 | 弹性预算差异 | 销量差异 |
| --- | --- | --- | --- | --- | --- |
| 收入 | 88,000 | 90,000 | 108,000 | −2,000 不利 | −18,000 不利 |
| 直接材料 | 30,450 | 30,000 | 36,000 | +450 不利 | −6,000 有利 |
| 直接人工 | 21,320 | 20,000 | 24,000 | +1,320 不利 | −4,000 有利 |
| 变动制造费用 | 4,420 | 4,000 | 4,800 | +420 不利 | −800 有利 |
| 边际贡献 | 31,810 | 36,000 | 43,200 | −4,190 不利 | −7,200 不利 |
| 固定制造费用 | 12,500 | 12,000 | 12,000 | +500 不利 | 0 无差异 |
| 营业利润 | 19,310 | 24,000 | 31,200 | −4,690 不利 | −7,200 不利 |

制造费用差异：标准工时 500、预算工时 600、固定费用率 20；已分配 14,000（变动 4,000 + 固定 10,000），实际 16,920，差异合计 +2,920：变动耗费 +260 不利、变动效率 +160 不利、固定耗费 +500 不利、固定产量 +2,000 不利。材料 +450 = MA-2 的 −1,050 + 1,500，人工 +1,320 = 520 + 800（与 MA-2 对得上，测试断言）。

**工具输入边界**（D900）：
- 页面字段与请求 schema 共用一个 core schema（`flexibleBudgetInputSchema`，14 个字段，全部必填，十进制字符串）：
  - 金额类 9 项：0 ≤ x ≤ 1,000,000,000,000，最多 2 位小数；
  - 数量类 5 项：0 ≤ x ≤ 1,000,000,000,000，最多 6 位小数（同 `cvp.ts`）；其中预算产量 > 0、单位标准工时 > 0（作除数）；
  - 越界时字段下显示错误、结果区清空。N/N+1 组件测试：金额 2 / 3 位小数、数量 6 / 7 位小数、1,000,000,000,000 / 1,000,000,000,000.01、0 / −0.01，预算产量与单位标准工时 0.000001 / 0。
- `flexibleBudget` 解读：请求只含 `inputs`（上面的 14 个字段），schema 严格，**不接受结果字段**；结果一律由服务端用同一核心函数重算。条目上限 1 组（`maxRows: 1`），不存在截断。发送：14 项输入与服务端重算的两张结果表。不发送：公司名称、科目、凭证、往来单位。负向测试（各返回 400，假适配器调用 0 次）：注入结果字段（如 `inputs` 旁加 `result`、或 `inputs` 内加 `operatingProfit`）、缺一项输入、预算产量 0、单位标准工时 0、金额 3 位小数。

**冲突域**：
- core：新 `contracts/flexible-budget.ts`（纯函数与 schema）、新 `application/management-accounting/flexible-budget.ts`（只再导出）、`core/package.json` 子路径（只追加）、`scripts/check-boundaries.mjs` 映射（只追加）、新 `ai-interpret-scopes/flexible-budget.ts`、解读登记与契约的范围枚举（只追加）、OpenAPI `contracts/openapi/ai-assistant.ts`（只追加）、`textbook/`（追加 MA-5）；
- infra：新演示模板 `demo-ai-flexible-budget.ts`，`demo-ai-scripts.ts` 只追加一环；`aiHttpFixture` 测试新文件；走查慢测（追加）；
- web：新 `management/FlexibleBudget.tsx`、`flexible-budget-labels.ts`、`use-flexible-budget.ts`；`App.tsx` 路由与导航（只追加一项）；`ai-interpret/interpret-labels.ts`（只追加）；公司页不改（目录由服务端提供）；
- core 另含**教材契约**：`textbook/catalogue.ts` 的 `TextbookRoute` 与 `contracts/demo-textbook.ts` 的路由枚举，一次加入 MA-5、MA-6 两个路由（D905 ⑥，唯一修改者）；
- 不碰：MA-2 的差异端点与凭证候选、预算表（033）、迁移。与 FAMA-13 共用 `App.tsx`、解读登记、`interpret-labels.ts`、`textbook/` 登记与走查慢测，**都只追加，可并行，后合并者 rebase**。

**验收标准**

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | MA-5 手算常数：两张表每格与判定、尾差例、与 MA-2 的对照 | 单元测试 | Linux CI | 新增 `core/test/application/flexible-budget.test.ts`、`infra/test/scenarios/textbook/ma5-flexible-budget.test.ts` |
| 2 | 恒等：随机 200 组输入，弹性预算差异 + 销量差异 = 实际 − 静态（每行）；四项制造费用差异之和 = 实际制造费用 − 已分配额 | 单元测试（固定种子） | Linux CI | 同上 |
| 3 | 页面：深链 `?sample=MA-5` 预填并显示上表；中英、红绿；只用键盘可完成输入与打开解读；缺键测试 | 组件测试 + 走查慢测（MA 用例） | Linux CI | 新增 `web/test/flexible-budget.test.tsx`；走查慢测追加 |
| 4 | ① 合法的仅输入请求（MA-5 的 14 项）：交给假适配器的上下文与 §2.1 逐键相等，结果表等于手算常数（服务端重算）；② 注入结果字段的请求返回 400，假适配器调用 0 次；③ 工具输入边界的其余负向测试 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `infra/test/http/ai-interpret-ma-s39.test.ts`（与 FAMA-13 共用，后合并者追加用例） |
| 5 | 演示回答引用“−4,690.00”“2,000.00”等数字（中英各一）；教学模式关闭无“会计原理” | 单元测试 | Linux CI | 新增 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |

**性能考虑**：纯计算，14 个输入，浏览器内（与服务端重算同一函数）< 1 ms，不测；解读上下文构造无数据库读取，沿用 AI-04 的通用解读 Bench，不加场景（理由：不读库）。

**预期 bundle 增长**：

| 项 | 预算 |
| --- | --- |
| 首屏 | ≤ +120 B（一个路由 + 一个导航链接，D857 先例） |
| 受影响路由 | 新路由 `src/management/FlexibleBudget.tsx` 合计 ≤ 20,480 B（参照 base：`Cvp.tsx` 18,115 B、`Variance.tsx` 19,739 B，均含 `_interpret-button.js`；计算函数与 schema 从 `@erp/core/contracts/flexible-budget` 导入，只进本路由块）；**公司页 ≤ +64 B**：教材契约的路由枚举加两个值（D905 ⑥，MA-5 与 MA-6 一次加入）（Linux run 47413618593：`src/companies/Companies.tsx` 路由合计 14,465 B，其中路由块 5,565 B，含 `contracts/demo-textbook.ts` 的 schema；该 schema 只有公司页加载，不在共享块中）；其余路由 ±0 |
| 共用解读面板与 `InterpretButton` | 新路由首次静态引入 `InterpretButton`，`_interpret-button.js`（583 B）计入上面的路由合计；共用面板块只追加一个范围的文案 ≤ +400 B（D898：两个范围 +727 B） |
| 共享契约块 | 预期无：`contracts/flexible-budget.ts` 只被新路由与服务端导入；`contracts/demo-textbook.ts` 只在公司页路由块内（见上行）；若改动出现在 `_interpret-button.js`（11 个路由加载），每个 ≤ +80 B 并在 PR 列出，超出停下报 TL |
| 自动加载的闭包 | 不适用：页面不自动加载懒块；解读面板仍在点击按钮后加载 |

**R3**：需要（界面）：中、英各一张两张结果表；AI 解读面板一张；红绿主题各一张。**迁移**：不加。

## FAMA-13 资本预算（MA-6）

**来由**：教材（OpenStax V2 第 11 章；人大《管理会计学》长期投资决策章；CPA《财务成本管理》投资项目资本预算章）的回收期、净现值、现值指数与内含报酬率，系统中没有。

**设计**，见 D904：
- 新页面 `/management/capital-budgeting`（`web/src/management/CapitalBudgeting.tsx`）：输入初始投资、折现率与 1–30 年的年末净现金流量（表格，可加减行，到 30 行时“加一年”禁用）；结果：静态回收期、折现回收期、净现值、现值指数、内含报酬率，以及逐年表（现金流量、折现系数、现值、累计现金流量、累计现值）。
- **计算**（纯函数与 schema 在 `core/src/contracts/capital-budgeting.ts`，application 层再导出，见共同规则）。两层口径，规则唯一（D904 ①）：
  - **精确层**：用 BigInt 精确有理数。折现率 r = R ÷ 1,000,000（输入为百分数，最多 4 位小数），第 t 年现值 = CFₜ × 1,000,000ᵗ ÷ (1,000,000 + R)ᵗ。累计现金流量、累计现值、现值合计、净现值、现值指数、回收期与内含报酬率的判定，**一律用精确值累计**，中间不舍入。核心函数另导出精确层的 `npvExact(rate)`（返回分子、分母），供测试断言符号。
  - **展示层**：只在输出时对每个值各舍入一次（金额 2 位，现值指数 4 位，折现系数 6 位，回收期 2 位，内含报酬率百分数 2 位）。逐年表每行的现值与累计现值都是对各自精确值的舍入，所以“各行现值之和”可能与“现值合计”差几分，而累计现值末行恒等于净现值的展示值；页面注明“各行四舍五入，合计与累计按未舍入值计算”。
  - 回收期：精确累计首次 ≥ 0 的那一年 t 之前的年数 + 剩余未回收额 ÷ 当年金额；始终未回收时为 `null`（显示“期内未回收”）。折现回收期同理，用精确现值。
  - **内含报酬率**：结果是三态之一：`{ status: "value", rate }`、`{ status: "notApplicable", reason }`，不返回 0 冒充、不抛错。现金流量序列为 −初始投资, CF₁..CFₙ，按符号变化次数（忽略 0）判定：
    - 0 次变号（如各年全为 0 或负数）→ `notApplicable`，`reason: "noSignChange"`（“现金流量没有由负转正，内含报酬率不适用”）；
    - 多于 1 次变号 → `notApplicable`，`reason: "multipleSignChanges"`（“现金流量多次变号，内含报酬率可能不唯一”），即使实际存在根也不求；
    - 恰 1 次变号 → 在 (−100%, ∞) 内恰有一个根，**接受负的内含报酬率**。在 [−99%, 1,000%] 内二分，用精确净现值的符号判定；任一求值点精确净现值为 0 即返回该点（如合计恰等于初始投资时返回 0.00%）；区间宽度 < 10⁻⁸ 时停止；两端点同号（根在区间外）→ `notApplicable`，`reason: "outOfRange"`（“内含报酬率超出 −99%～1,000%”）。
    - 页面在“不适用”时显示原因文字，不显示数字。
- **解读范围 `capitalBudget`**：发送输入与服务端重算的结果与逐年表；不发公司数据。
- 不做项目保存与凭证（只计算）。

**MA-6 样例与手算预期**（“包装机更新”，自编）：初始投资 100,000；折现率 10%；第 1–4 年各 30,000，第 5 年 40,000（含残值 10,000）。

| 年 | 现金流量 | 现值（各行四舍五入） | 累计现值 |
| --- | --- | --- | --- |
| 1 | 30,000 | 27,272.73 | −72,727.27 |
| 2 | 30,000 | 24,793.39 | −47,933.88 |
| 3 | 30,000 | 22,539.44 | −25,394.44 |
| 4 | 30,000 | 20,490.40 | −4,904.04 |
| 5 | 40,000 | 24,836.85 | 19,932.82 |

累计现值各行是精确累计的展示值，第 5 年 19,932.82 = 净现值（逐行舍入后再累加会得 19,932.81，属错误口径，测试断言不等于它）。现值合计 119,932.82（展示层，精确值舍入一次；“各行现值展示值之和”119,932.81，差 0.01，测试同时断言两者并注明比较层）；净现值 19,932.82；现值指数 1.1993；静态回收期 3.33 年；折现回收期 4.20 年；内含报酬率 17.23%（`status: "value"`；测试在精确层断言 `npvExact(17.225%) > 0`、`npvExact(17.235%) < 0`，证明舍入正确）；折现率 20% 时净现值 −6,262.86。

**工具输入边界**（D900）：
- 页面字段：初始投资 0 < x ≤ 1,000,000,000,000、最多 2 位小数；各年金额 −1,000,000,000,000 ≤ x ≤ 1,000,000,000,000、最多 2 位小数（允许负数，用于非常规现金流量）；折现率 0 ≤ x ≤ 100（百分数）、最多 4 位小数；年数 1–30。每个边界一条组件测试（0、负数、5 位小数、101%、第 31 年）。
- `capitalBudget` 解读：请求 schema 严格；年数上限 30（`maxRows: 30`），31 年返回 `invalid`（“范围过大”），**拒绝不截断**（截断会改变净现值）；边界值 30 与 31 各一条测试。发送：输入、五个结果与逐年表。不发送：公司名称、科目、凭证、往来单位。

**冲突域**：
- core：新 `contracts/capital-budgeting.ts`（纯函数与 schema）、新 `application/management-accounting/capital-budgeting.ts`（只再导出）、`core/package.json` 子路径（只追加）、`scripts/check-boundaries.mjs` 映射（只追加）、新 `ai-interpret-scopes/capital-budget.ts`、解读登记与契约的范围枚举（只追加）、OpenAPI（只追加）、`textbook/`（追加 MA-6）；
- infra：新演示模板 `demo-ai-capital-budget.ts`，`demo-ai-scripts.ts` 只追加一环；`ai-interpret-ma-s39.test.ts`（与 FAMA-12 共用，先合并者建文件）；走查慢测（追加）；
- web：新 `management/CapitalBudgeting.tsx`、`capital-budgeting-labels.ts`、`use-capital-budgeting.ts`；`App.tsx`（只追加一项）；`interpret-labels.ts`（只追加）；公司页不改；
- 不碰：教材契约（由 FAMA-12 一并加入 `/management/capital-budgeting`，本项在 FAMA-12 合并后 rebase 再合并）、其他管理会计页面与端点、迁移。与 FAMA-12 的其余共用文件都只追加，可并行开发。

**验收标准**

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | MA-6 手算常数：上表每格与五个结果（展示层字符串）；17.225% / 17.235% 的符号、20% 的净现值符号（精确层 `npvExact`）；“各行现值展示值之和”119,932.81 ≠ 现值合计 119,932.82（两层对照，断言注明层） | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/capital-budgeting.test.ts`、`infra/test/scenarios/textbook/ma6-capital-budgeting.test.ts` |
| 2 | 边界：始终未回收 → 回收期 `null`；折现率 0 时净现值 = 合计 − 投资；30 年各 1,000,000,000,000 不溢出、不丢精度。内含报酬率：① 零根口径（负向）：投资 100，两年各 0 → `notApplicable`/`noSignChange`，不是 0、不抛错；② 多根口径（负向）：投资 100，第 1 年 230、第 2 年 −132（精确根为 10% 与 20%）→ `notApplicable`/`multipleSignChanges`；③ 根为 0：投资 100，两年各 50 → `value` 0.00%；④ 负根：投资 100，一年 90 → `value` −10.00%；⑤ 区间外：投资 100，一年 0.50 → `notApplicable`/`outOfRange` | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：深链 `?sample=MA-6` 预填并显示上表；第 30 行时“加一年”禁用；中英、红绿；只用键盘可完成；缺键测试 | 组件测试 + 走查慢测（MA 用例） | Linux CI | 新增 `web/test/capital-budgeting.test.tsx`；走查慢测追加 |
| 4 | 解读载荷与 §2.1 逐键相等；服务端重算；30 年通过、31 年 `invalid`；多余字段 400 | HTTP 测试（`aiHttpFixture`） | Linux CI | `ai-interpret-ma-s39.test.ts` |
| 5 | 演示回答引用“19,932.82”“17.23%”“3.33”（中英各一）；教学模式关闭无“会计原理” | 单元测试 | Linux CI | 新增 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 性能：30 年、折现率 4 位小数的 IRR 计算在 Node 上 p95 ≤ 50 ms（单元测试中计时 100 次，只记录，超出报 PO） | 单元测试计时 | Linux CI | 同 1 |

**性能考虑**：纯计算；最坏 30 年 × 约 40 次二分的 BigInt 幂运算，验收 7 记录；无数据库读取，解读沿用通用 Bench。

**预期 bundle 增长**：

| 项 | 预算 |
| --- | --- |
| 首屏 | ≤ +120 B（D857 先例） |
| 受影响路由 | 新路由 `src/management/CapitalBudgeting.tsx` 合计 ≤ 20,480 B（参照同上；计算函数从 `@erp/core/contracts/capital-budgeting` 导入，只进本路由块）；公司页 ±0（不改契约；三项合并后公司页累计 ≤ +64 B，由整合验收核对）；其余路由 ±0 |
| 共用解读面板与 `InterpretButton` | `_interpret-button.js`（583 B）计入新路由合计；共用面板块 ≤ +400 B（一个范围的文案） |
| 共享契约块 | 预期无；若出现在 `_interpret-button.js`，按 FAMA-12 同一规则 |
| 自动加载的闭包 | 不适用 |

**R3**：需要（界面）：中、英各一张结果与逐年表；内含报酬率“不适用”的提示一张；AI 解读面板一张；红绿主题各一张。**迁移**：不加。

## 不在范围

- 现金流量表的“非现金投资与筹资活动”披露、所得税与递延所得税；合并现金流量表。
- 制造费用的实际分配与结转凭证；分步法、分批法、作业成本法（仍在 FAMA §1 “以后再做”）。
- 资本预算的项目保存、敏感性与情景分析、税后现金流量的推算。

## 设计自查

- 简单：每个样例一份数据、一条场景测试、一个 AI 触点；三项都不加迁移、不加写路径。
- 一致：间接法与直接法由同一类别规则推出并在页面并列对照；管理会计的符号与判定沿用 MA-2、MA-4。
- 性能先于实现：FAMA-11 只加一次聚合查询并沿用 FAMA-04 的预算与 D873 相对门槛；FAMA-12/13 纯计算。
- 独立对照：所有预期是手算常量，未舍入与各行舍入的差异写明并断言。
- 未决问题：无。
