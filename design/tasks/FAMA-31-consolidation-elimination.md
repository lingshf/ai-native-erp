# FAMA-31 第十四批教学样例：合并工作底稿与抵销分录（FA-13，S49）

- Sprint：[S49](S49.md) 第 ② 项（D1040）。设计见本文 D1046，并行规则见 S49 D1041，首屏上限见 D1048。依据：[FAMA 教学场景](FAMA-teaching-scenarios.md) §1 的范围（本项把“合并财务报表”以计算器形态从“以后再做”中提出，多法人账簿上的合并仍留在“以后再做”）与 §2.1 的样例表。
- 基线：main `85c1529`（FAMA-30 #788 已合并）。
- 打包基线：首屏 **推算** 154,046 B（#788 正文在 head `0450b07` 上的实测值；合并 head 为 `57f5738`，未再测）。**本项第一次 bundle-measure 须在实际 base 上实测首屏**：
  - 不等于推算值时，在 PR 正文写出差额与来由；
  - 差额不能由已合并的 D454 项解释时，停下报 TL，不按推算计算。
- 依赖：FAMA-30 已合并，本项现在是 FA 共享面的唯一修改者，到合并为止（D1041 甲线）。FAMA-32 只可在丙线做专属文件。
- 不加迁移；实现中发现需要迁移或索引，停下报 PO 与 TL（D685）。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名，不复制教材文字与数字。
- 独立 QA：**需要**（新增界面，D1010 ②）。

## 来由

FA-12 让学员看到权益法下投资怎样随被投资单位净资产变动。对子公司（控制）的投资，母公司个别报表用成本法，编合并报表时要在工作底稿上先把成本法调整为权益法，再把投资与子公司所有者权益、投资收益与子公司利润分配、集团内部交易逐一抵销。这是合并报表章最核心、也最容易出错的一步。S49 D1040 把它排为第 ② 项。

所依教材（只记来源与章名）：
- OpenStax《Principles of Accounting, Volume 1》投资相关节（控制与合并的概念）；
- CPA《会计》财务报告章（合并财务报表：调整分录与抵销分录、少数股东权益、内部存货交易）；
- 中级《中级会计实务》财务报告章（合并财务报表）。

样例与对照用例的数字全部自编。

## 现状（main `85c1529`）

- 教学样例 27 个（FA-1..FA-12、MA-1..MA-15）；目录 `order` 末项 `"FA-12"`（`core/src/textbook/catalogue.ts:97`），`catalogue-fa.ts:117` FA-12 路由 `/equity-method`。教材契约路由枚举在 `core/src/contracts/demo-textbook.ts` 与 `catalogue.ts` 的 `TextbookRoute`。
- 侧栏“总账与结账”组末项 `/equity-method`（`web/src/app/navigation.ts:67`，`shell.equityMethod`）。
- 解读范围 39 个（`grep -c 'kind: z.literal(' packages/core/src/contracts/ai-interpret.ts`），S49 最后追加 `equityMethod`。
- 财务会计走查慢测 `infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`（40 行，上限 90 s；#788 本地两文件 33.6 s），第 37 行 `samples.walkFa12(...)` 之后是 `fillFa2(...)`；`textbook-walkthrough-samples.ts` 21 行。
- 先例：FA-12（同组、同一两层输出与拆分方式）：`contracts/equity-method{,-calc,-figures,-schema}.ts`、`application/equity-method.ts`、`textbook/fa12-*.ts` 与 `figures-fa12.ts`、`web/src/long-term-investment/`、`infra/src/demo-ai-equity-method.ts`、`infra/test/support/textbook-walkthrough-fa12.ts`。整组规则 `invalid` 的形状同 FA-11 / FA-12：`{ status: "invalid", issues: [{ path: [], code }] }`。
- 舍入工具 `core/src/contracts/exact-decimal.ts` 的 `roundedUnits`（半分远离零）与 `fixed`；直接复用。
- 全仓写死的样例数与侧栏序列（行号以开工时 grep 为准；D1022 ④）：

  | 位置 | 现值 | 改为 |
  | --- | --- | --- |
  | `infra/test/http/demo-textbook.test.ts:68` 固定顺序 `later` | `… FA-11 MA-15 FA-12";` | 末尾追加 ` FA-13`（`… MA-15 FA-12 FA-13";`）；`order` 不变 |
  | `infra/test/http/demo-textbook.test.ts:122` `tail` 末项 `["FA-12", "/equity-method"],` | 16 项 | 其后追加 `["FA-13", "/consolidation-elimination"],`，17 项；循环不改 |
  | `infra/test/http/demo-textbook.test.ts:129`（标题 “twenty-seven”）、`:134` `toHaveLength(27)` | 27 | 28（“twenty-eight”） |
  | `infra/test/http/companies-textbook-gui.slow.test.ts:139`（标题 “twenty-seven … FA-12 from FAMA-11..30”）、`:152` `1 + 27`、`:154`/`:156` 末行 FA-12、`:159` `"#/equity-method?sample=FA-12"` | 27 / FA-12 | 28（标题末尾追加 “, FA-13”，“FAMA-11..31”）/ 末行 FA-13，`"#/consolidation-elimination?sample=FA-13"` |
  | `web/test/ledger-ratio-analysis-page.test.tsx:38`（注释 “9 + 18 = 27 links”）、`:58` 映射末项 FA-12、`:88` `toHaveLength(27)` | 27 | 28（注释 “9 + 19 = 28”，映射末尾追加 `"FA-13": "#/consolidation-elimination?company=TB01&sample=FA-13",`） |
  | `infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts:19` 标题 “… FA-11, FA-12, FA-2” | FA-12 | “… FA-11, FA-12, FA-13, FA-2”；第 37 行之后加 `walkFa13` |
  | `web/test/App.test.tsx:400`、`:453` 侧栏序列 `shell.equityMethod` 之后 | — | 追加 `shell.consolidationElimination` |
  | `web/test/app-route-table-baseline.ts:106–111`（路由表 equity-method 一项）、`:249`（导航行） | — | 各在 equity-method 之后追加 `/consolidation-elimination` 一项 |
  | `docs/user/teaching-samples.md`（“FAMA-30 起样例共 27 个”一条） | 27 | 不改（历史口径）；其后新增“FAMA-31 起样例共 28 个”一条 |
  | `docs/user/teaching-samples.md`（“公司页有 27 行样例目录（…）”）与样例表 | 27 | 28（括号内追加“FAMA-30 时是 27 行”）；样例表追加 FA-13 行 |
  | `docs/user/ui-guide.md`（S49 段“教学样例目录 27 行”） | 27 | 追加一行：“FAMA-31 起目录 28 行，新增 FA-13；‘总账与结账’组在长期股权投资之后新增‘合并抵销’” |
  | `docs/user/ledger.md`（“长期股权投资（权益法）（FA-12，S49）”一节） | — | 其后新增 FA-13 一节 |
  | `docs/user/ai.md` 范围表 | 39 | 追加一行 `consolidationElimination`，“范围总数 40” |

## 设计（D1046）

- 新页面 `/consolidation-elimination`（`web/src/consolidation/ConsolidationElimination.tsx`）。
  - 名称：“合并抵销（工作底稿）”（en “Consolidation eliminations”）。
  - 导航短键 `shell.consolidationElimination`，放“总账与结账”组、长期股权投资之后（追加在组末）。
  - `?sample=FA-13` 预填深链，读取一次后从地址去掉（同 FA-12）。
  - 边输入边算；页面顶部写明“只在浏览器里计算，不读公司账簿，不生成凭证”。
- **页面一句话**：“合并报表不是把两张报表简单相加：先在工作底稿上把母公司的成本法调整为权益法，再抵销母公司的投资与子公司的所有者权益、投资收益与子公司的利润分配，以及集团内部的购销。”
- **假设**（页面注明）：
  - 母公司于本年年初以现金取得子公司控制权（非同一控制下企业合并），持股 50.01 %–100.00 %；
  - 购买日子公司可辨认资产、负债的公允价值等于账面价值；少数股东权益按可辨认净资产的份额计量；
  - 母公司个别报表对子公司用成本法，宣告的现金股利计入投资收益；
  - 只有一笔顺流内部存货交易（母公司卖给子公司），期末子公司仍持有一部分；不考虑以前年度的未实现利润与所得税影响；
  - 子公司所有者权益在底稿上作一行（实收资本、资本公积、盈余公积与未分配利润的合计）；本页不判断是否构成控制。
- **输入**：

  | 键 | 中文 | 规则 |
  | --- | --- | --- |
  | `cost` | 母公司长期股权投资成本（合并成本） | 0.01 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `ownershipPercent` | 持股比例（%） | 50.01 ≤ x ≤ 100.00，最多 2 位小数 |
  | `subsidiaryOpeningEquity` | 购买日子公司所有者权益（= 可辨认净资产公允价值） | 0 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `subsidiaryNetIncome` | 子公司本年净利润（亏损为负） | −999,999,999.99 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `subsidiaryDividends` | 子公司本年宣告的现金股利 | 0 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `parentOwnIncome` | 母公司自身净利润（不含来自子公司的投资收益） | 同 `subsidiaryNetIncome` |
  | `intraSales` | 母公司对子公司的内部销售收入 | 0 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `intraCost` | 这批货母公司的销售成本 | 同上 |
  | `unsoldPercent` | 期末子公司仍持有的比例（%） | 0.00 ≤ x ≤ 100.00，最多 2 位小数 |

  **整组规则**（按此顺序逐条检查，全部列出，不在第一条停下）：
  1. `bargain_purchase`：合并成本 < 应享有份额 S（负商誉，不在本页范围；见 FA-12）；
  2. `intra_sale_at_loss`：`intraCost` > `intraSales`（内部亏本销售，不在本页范围）；
  3. `negative_subsidiary_equity`：子公司期末所有者权益 = 购买日权益 + 净利润 − 现金股利 < 0。

  任一条不满足：计算器返回 `{ "status": "invalid", "issues": [{ "path": [], "code": … }, …] }`（按上面顺序，同 FA-11 / FA-12 的形状），页面逐条写明原因、不显示结果与分录；解读返回 HTTP 200 与同一形状，不调用 AI；字段规则不合规才是 400。
- **计算**（纯函数 `calculateConsolidationElimination`，契约 `core/src/contracts/consolidation-elimination.ts`）：全部按**精确有理数**运算（BigInt）。记 p = 持股比例 / 100。母公司份额的舍入分两类：
  - **实际股利收入**：母公司个别账上收到（确认）的股利 D = round(现金股利 × p)，与子公司净利润无关；它是真实的现金与成本法收益，不做任何底稿调整。
  - **底稿上的权益份额**按**累计余额**舍入：A0 = round(购买日权益 × p)、A1 = round((购买日权益 + 净利润) × p)，本年净利润份额取差 A1 − A0（半分远离零）。
  - 少数股东的数一律用“总额 − 母公司份额”求得，不再按 1 − p 另算，保证相加恒等。
  - 理由：若净利润份额逐项舍入，误差会叠加到期末少数股东权益上，精确为 0 时也能算出 −0.01（见对照用例 7）。按上面的规则，期末少数股东权益 = (购买日权益 + 净利润 − A1) − (现金股利 − D)，是“股利分配前权益的少数股东部分”减去“少数股东实际分得的股利”；因 x − round(x × p) 对 x 单调不减、且期末权益 ≥ 0（规则 3），它恒 ≥ 0，期末权益为 0 时恰为 0，持股 100 % 时恒为 0；不需要也不允许把少数股东权益钳为 0。底稿不另设分币调整行，各分录仍逐笔平衡。
  - 代价：净利润份额与“直接 round(净利润 × p)”最多差 0.01，且与净利润同号（净利润为 0 时恒为 0）；股利份额就是实际股利收入，不受净利润影响。
  1. 应享有份额 S = A0；商誉 `goodwill` = 成本 − S（≥ 0，否则规则 1）；购买日少数股东权益 `nciAtAcquisition` = 购买日权益 − S。
  2. 成本法调整为权益法：`incomeShare` = A1 − A0；`dividendShare` = D（实际股利收入）；调整后投资 `adjustedInvestment` = 成本 + `incomeShare` − `dividendShare`。成本法下母公司个别报表确认的投资收益 `costMethodIncome` = `dividendShare`。
  3. 子公司期末所有者权益 `subsidiaryEndingEquity` = 购买日权益 + 净利润 − 现金股利；期末少数股东权益 `nciEnding` = `subsidiaryEndingEquity` − (`adjustedInvestment` − `goodwill`) = `subsidiaryEndingEquity` − (A1 − D)；少数股东损益 `nciIncome` = 净利润 − `incomeShare`。
  4. 未实现内部利润 `unrealizedProfit` = (`intraSales` − `intraCost`) × 期末持有比例 / 100（舍入到分）。
  5. 合并净利润 `consolidatedNetIncome` = 母公司自身净利润 + 子公司净利润 − `unrealizedProfit`；归属于母公司 `attributableToParent` = 母公司自身净利润 + `incomeShare` − `unrealizedProfit`；少数股东损益即 `nciIncome`（顺流交易的未实现利润全部由母公司承担）。
  6. **抵销与调整分录**（只预览，不记账），按下列顺序；每行金额为负时移到另一方，金额为 0 的行不出现，整笔都为 0 的分录不出现：
     - `equityAdjustment`：借 长期股权投资 / 贷 投资收益（`incomeShare`）；
     - `dividendAdjustment`：借 投资收益 / 贷 长期股权投资（`dividendShare`）；
     - `investmentElimination`：借 子公司所有者权益（`subsidiaryEndingEquity`）、借 商誉（`goodwill`） / 贷 长期股权投资（`adjustedInvestment`）、贷 少数股东权益（`nciEnding`）；
     - `incomeElimination`：借 投资收益（`incomeShare`）、借 少数股东损益（`nciIncome`） / 贷 对所有者的分配（现金股利）、贷 未分配利润—本年（净利润 − 现金股利）；
     - `intraSales`：借 营业收入 / 贷 营业成本（`intraSales`）；
     - `unrealizedProfit`：借 营业成本 / 贷 存货（`unrealizedProfit`）。
  - **两层输出**（同 FA-12）：精确层 `consolidationEliminationExact(inputs)` 只供单元测试与格式化；公开层 `calculateConsolidationElimination(inputs)` 是页面、HTTP 与解读上下文唯一使用的结果。
- **样例 FA-13**（自编）：成本 9,000,000.00，持股 80.00 %，购买日权益 10,000,000.00，净利润 1,500,000.00，现金股利 500,000.00，母公司自身净利润 3,000,000.00，内部销售 1,000,000.00，成本 700,000.00，期末持有 40.00 %。
  - S 8,000,000.00，商誉 1,000,000.00，购买日少数股东权益 2,000,000.00；
  - 净利润份额 1,200,000.00，股利份额 400,000.00，调整后投资 9,800,000.00；成本法投资收益 400,000.00；
  - 子公司期末权益 11,000,000.00，期末少数股东权益 2,200,000.00，少数股东损益 300,000.00；
  - 未实现利润 120,000.00；合并净利润 4,380,000.00，归属于母公司 4,080,000.00；
  - 分录六笔：
    1. 借 长期股权投资 1,200,000.00 / 贷 投资收益 1,200,000.00；
    2. 借 投资收益 400,000.00 / 贷 长期股权投资 400,000.00；
    3. 借 子公司所有者权益 11,000,000.00、商誉 1,000,000.00 / 贷 长期股权投资 9,800,000.00、少数股东权益 2,200,000.00；
    4. 借 投资收益 1,200,000.00、少数股东损益 300,000.00 / 贷 对所有者的分配 500,000.00、未分配利润—本年 1,000,000.00；
    5. 借 营业收入 1,000,000.00 / 贷 营业成本 1,000,000.00；
    6. 借 营业成本 120,000.00 / 贷 存货 120,000.00。
- **对照用例**（单元测试与场景测试的常数；除注明外与样例相同）：
  1. **全资**：持股 100.00 %，成本 10,500,000.00。S 10,000,000.00，商誉 500,000.00，购买日与期末少数股东权益、少数股东损益都为 0.00；净利润份额 1,500,000.00，股利份额 500,000.00，调整后投资 11,500,000.00；合并净利润与归属于母公司都为 4,380,000.00；分录六笔，第 3 笔只有借 子公司所有者权益 11,000,000.00、商誉 500,000.00 / 贷 长期股权投资 11,500,000.00，第 4 笔只有借 投资收益 1,500,000.00 / 贷 对所有者的分配 500,000.00、未分配利润—本年 1,000,000.00。
  2. **亏损**：净利润 −1,000,000.00，现金股利 0.00。净利润份额 −800,000.00，股利份额 0.00，调整后投资 8,200,000.00；子公司期末权益 9,000,000.00，期末少数股东权益 1,800,000.00，少数股东损益 −200,000.00；合并净利润 1,880,000.00，归属于母公司 2,080,000.00；分录五笔（无第 2 笔）：
     - 第 1 笔借贷对调：借 投资收益 800,000.00 / 贷 长期股权投资 800,000.00；
     - 第 3 笔：借 子公司所有者权益 9,000,000.00、商誉 1,000,000.00 / 贷 长期股权投资 8,200,000.00、少数股东权益 1,800,000.00；
     - 第 4 笔：借 未分配利润—本年 1,000,000.00 / 贷 投资收益 800,000.00、少数股东损益 200,000.00（无对所有者的分配行）。
  3. **无内部交易**：内部销售、成本都为 0.00。未实现利润 0.00，合并净利润 4,500,000.00，归属于母公司 4,200,000.00；分录四笔（无第 5、6 笔）。
  4. **半分舍入**：成本 0.10，持股 75.00 %，购买日权益 0.10，净利润 0.02，现金股利 0.06，母公司自身净利润 0.00，内部销售 0.05，成本 0.04，期末持有 50.00 %。
     - 精确层：A0 = 3/40，A1 = 9/100，股利 × p = 9/200，未实现利润 1/200；
     - 公开层：A0 0.08、A1 0.09、D 0.05；S 0.08，商誉 0.02，购买日少数股东权益 0.02；净利润份额 0.01，股利份额 0.05，调整后投资 0.06；成本法投资收益 0.05；子公司期末权益 0.06，期末少数股东权益 0.02，少数股东损益 0.01；未实现利润 0.01；合并净利润 0.01，归属于母公司 0.00；
     - 分录六笔：0.01；0.05；借 0.06 + 0.02 / 贷 0.06 + 0.02；借 投资收益 0.01、少数股东损益 0.01、未分配利润—本年 0.04 / 贷 对所有者的分配 0.06；0.05；0.01。
     - 对比：若净利润份额逐项舍入（0.02），少数股东损益为 0.00、归属于母公司 0.01、期末少数股东权益 0.01——差都在 0.01 以内，本页只用上面的口径。
  5. **负商誉**：成本 7,000,000.00 → `issues` 只有 `bargain_purchase`。
  6. **两条同时不满足**：内部销售成本 1,100,000.00，净利润 −12,000,000.00（现金股利仍 500,000.00）→ 子公司期末权益 −2,500,000.00；`issues` 依次为 `intra_sale_at_loss`、`negative_subsidiary_equity`。
  7. **期末权益恰为 0**（审查给出的合法输入）：成本 0.01，持股 60.00 %，购买日权益 0.01，净利润 0.01，现金股利 0.02，母公司自身净利润 0.00，无内部交易（内部销售、成本都为 0.00，期末持有 0.00）。
     - A0 0.01（0.006）、A1 0.01（0.012）、D 0.01（0.012）；S 0.01，商誉 0.00，购买日少数股东权益 0.00；净利润份额 0.00，股利份额 0.01，调整后投资 0.00；成本法投资收益 0.01；子公司期末权益 0.00，**期末少数股东权益 0.00**（不是 −0.01），少数股东损益 0.01；未实现利润 0.00；合并净利润 0.01，归属于母公司 0.00；
     - 分录两笔：第 2 笔 借 投资收益 0.01 / 贷 长期股权投资 0.01；第 4 笔 借 少数股东损益 0.01、未分配利润—本年 0.01 / 贷 对所有者的分配 0.02。第 1、3、5、6 笔金额全为 0，不出现（第 3 笔不再出现借 少数股东权益 0.01）。
- **结果 JSON**（`status: "ok"` 时的解读上下文 `result`；金额为 2 位小数字符串）。样例：

  ```json
  {
    "status": "ok",
    "shareOfNetAssets": "8000000.00", "goodwill": "1000000.00", "nciAtAcquisition": "2000000.00",
    "incomeShare": "1200000.00", "dividendShare": "400000.00",
    "adjustedInvestment": "9800000.00", "costMethodIncome": "400000.00",
    "subsidiaryEndingEquity": "11000000.00", "nciEnding": "2200000.00", "nciIncome": "300000.00",
    "unrealizedProfit": "120000.00",
    "consolidatedNetIncome": "4380000.00", "attributableToParent": "4080000.00",
    "entries": [
      { "step": "equityAdjustment", "lines": [
        { "side": "debit", "account": "investment", "amount": "1200000.00" },
        { "side": "credit", "account": "investmentIncome", "amount": "1200000.00" } ] },
      { "step": "dividendAdjustment", "lines": [
        { "side": "debit", "account": "investmentIncome", "amount": "400000.00" },
        { "side": "credit", "account": "investment", "amount": "400000.00" } ] },
      { "step": "investmentElimination", "lines": [
        { "side": "debit", "account": "subsidiaryEquity", "amount": "11000000.00" },
        { "side": "debit", "account": "goodwill", "amount": "1000000.00" },
        { "side": "credit", "account": "investment", "amount": "9800000.00" },
        { "side": "credit", "account": "nci", "amount": "2200000.00" } ] },
      { "step": "incomeElimination", "lines": [
        { "side": "debit", "account": "investmentIncome", "amount": "1200000.00" },
        { "side": "debit", "account": "nciIncome", "amount": "300000.00" },
        { "side": "credit", "account": "distributions", "amount": "500000.00" },
        { "side": "credit", "account": "retainedEarnings", "amount": "1000000.00" } ] },
      { "step": "intraSales", "lines": [
        { "side": "debit", "account": "revenue", "amount": "1000000.00" },
        { "side": "credit", "account": "costOfSales", "amount": "1000000.00" } ] },
      { "step": "unrealizedProfit", "lines": [
        { "side": "debit", "account": "costOfSales", "amount": "120000.00" },
        { "side": "credit", "account": "inventory", "amount": "120000.00" } ] }
    ]
  }
  ```

  - 每笔分录内借方行在前、贷方行在后，各方内部按上面“计算”第 6 条所列顺序；`amount` 恒为正数；科目键只有上面出现的十一个，中英名称由页面给出。
  - `invalid` 时计算器与 HTTP 都只有 `status` 与 `issues` 两个键。
  - 键名与顺序以此为准。
- **演示回答**（`infra/src/demo-ai-consolidation-elimination.ts`）：
  - 样例：引用“1000000.00”（商誉）“2200000.00”（期末少数股东权益）“4380000.00”“4080000.00”“120000.00”，说明为什么先把成本法调整为权益法、为什么内部销售要整笔抵销、未实现利润为什么全部由母公司承担。
  - 用例 1 不出现“少数股东”字样；用例 2 说明亏损时第 1 笔借贷对调；用例 3 不提内部交易抵销。
  - 教学模式开启时说明“控制”“成本法与权益法在合并中的关系（呼应 FA-12）”“少数股东权益与少数股东损益”“顺流交易与未实现利润”。
  - 中英各一。
- **解读范围** `consolidationElimination`：
  - 请求 `{ kind: "consolidationElimination", inputs }`，服务端用同一纯函数重算；请求夹带 `result`、缺键或多余键、任一字段不合规 → 400；整组规则不满足 → HTTP 200 与上面的 `invalid` 形状，不调用 AI。
  - 上下文顶层键严格为 `scope` / `teaching` / `language` / `inputs`（原样）/ `result`（上面的 JSON）。
  - 不发送：公司名称与编号、科目余额、凭证、任何台账数据、样例编号。`rows` 恒为 1。指令文本只陈述计算所示内容，写明“少数股东的数由总额减母公司份额得到”。

**工具输入边界**（D900）：
- 字段规则 `consolidationEliminationFieldIssue` 在页面、核心 schema、HTTP 三层共用；整组规则由 `calculateConsolidationElimination` 判定。
- 每个边界三层各测 N 与 N+1：成本 0.01 与 0.00；持股 50.01 与 50.00、100.00 与 100.01；期末持有比例 0.00 与 −0.01、100.00 与 100.01；购买日权益、现金股利、内部销售与成本 0 与 −0.01；净利润与母公司自身净利润 −999,999,999.99 与 −1,000,000,000.00；各金额上限与上限加 0.01；2 与 3 位小数。
- 全上限（D990 最长上下文，`ok`，六笔分录、第 3、4 笔各四行都出现）：成本、购买日权益、净利润、母公司自身净利润与内部销售各 999,999,999.99，持股 50.01，现金股利 0.01（使第 4 笔的未分配利润行不为 0），内部销售成本 0.01，期末持有 99.99。单元测试断言不溢出、各分录借贷相等与下面的不变式。

## 冲突域

- core：新 `contracts/consolidation-elimination.ts`（超 250 行时按 FA-12 拆 `-calc`、`-figures`、`-schema`）与 `application/consolidation-elimination.ts`；`core/package.json` 子路径 `@erp/core/contracts/consolidation-elimination`、边界数据模块（只追加 `coreEntries` 与 `applicationContracts`）、`core/test/package-exports.test.ts` 一项；新 `application/ai-interpret-scopes/consolidation-elimination.ts`；解读登记、范围枚举、`contracts/ai-interpret.ts`、`contracts/ai-interpret-request.ts`、`calculator-instructions.ts`、`contexts.ts`、OpenAPI（只追加）；`textbook/`：新 `fa13-consolidation-elimination.ts`（对照用例另拆 `-contrasts.ts`）、`figures-fa13.ts`、类型文件，`catalogue-fa.ts` 末尾与 `catalogue.ts` 的 `order` 末尾追加 FA-13，`index.ts` 追加；教材契约 `demo-textbook.ts` 与 `TextbookRoute` 追加 `/consolidation-elimination`。
- infra：新演示模板与其测试、`demo-ai-interpret.ts` 分派一行、D990 长度表用例文件；`infra/test/http/ai-interpret-fa-s49.test.ts` 追加 FA-13 用例（如超 250 行，另建 `ai-interpret-fa-s49b.test.ts`）；新 `infra/test/scenarios/textbook/fa13-consolidation-elimination.test.ts`；新 `infra/test/support/textbook-walkthrough-fa13.ts`，`textbook-walkthrough-samples.ts` 追加 `walkFa13`；财务会计走查慢测在 `walkFa12` 之后加 `samples.walkFa13(page, writes, { address, host: hosts["FA-2"] })`；现状表列出的写死计数。
- web：新 `web/src/consolidation/` 目录（页面、输入、结果、分录、标签中英、`use-consolidation-elimination.ts`、CSS）；`web/src/app/` 三个数据模块与 `ui/labels.ts`（只按“首屏”条款改）；`web/test/App.test.tsx`、`app-route-table-baseline.ts`；解读文案新文件与 `interpret-labels-calculators.ts` 一行。
- docs：现状表所列 `docs/user/` 文件；[FAMA 教学场景](FAMA-teaching-scenarios.md) §2.1 的 FA-13 行“系统现状”改为已交付（实现 PR 内）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（D821）。
- **不碰**：迁移；`App.tsx`；其他计算器页面与其契约（含 `equity-method*`）；`ai-interpret.css` 与面板组件；GL-COST-01 的专属文件。
- FAMA-32 在本项合并前只做自己的专属文件（D1041 ②）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-13 手算常数（公开层）：样例的每个键与六笔分录的每一行等于“设计”；对照用例 1–4 与 7 每个键与每行；用例 5 严格等于 `{ status: "invalid", issues: [{ path: [], code: "bargain_purchase" }] }`；用例 6 严格等于两条 `issues`（`intra_sale_at_loss`、`negative_subsidiary_equity`，此顺序） | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/consolidation-elimination.test.ts`、`infra/test/scenarios/textbook/fa13-consolidation-elimination.test.ts` |
| 2 | 精度与不变式（精确层断言分数，公开层断言字符串，分别写）：<br>• 用例 4 的精确层与公开层各值；<br>• 对全部 `status: "ok"` 的用例、边界组合与“全上限”：每笔分录借方合计 = 贷方合计；`adjustedInvestment` − `goodwill` + `nciEnding` = `subsidiaryEndingEquity`；`nciEnding` = `nciAtAcquisition` + `nciIncome` − (现金股利 − `dividendShare`)；`attributableToParent` + `nciIncome` = `consolidatedNetIncome`；S = A0、`incomeShare` = A1 − A0、`dividendShare` = `costMethodIncome` = round(现金股利 × p)（只取决于现金股利与持股，改变净利润不改变它）；`nciEnding` = `subsidiaryEndingEquity` − (A1 − D) ≥ 0，期末权益为 0 时 = 0；`nciAtAcquisition` ≥ 0；`incomeShare` 与 `nciIncome` 都与净利润同号或为 0，\|`incomeShare` − round(净利润 × p)\| ≤ 0.01；每行金额 > 0；持股 100.00 时少数股东的三个数都为 0.00 且分录里没有 `nci`、`nciIncome` 行；<br>• 固定种子的随机小额输入（各金额 0.00–4.00、持股 50.01–100.00，过滤为 `ok`）同样满足上面各条；<br>• `invalid` 结果只断言其协议形状；<br>• 字段边界 N / N+1 三层 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=FA-13` 预填，显示初始计量（S、商誉、购买日少数股东权益）、成本法 → 权益法调整、子公司权益与少数股东权益、未实现利润、合并净利润与归属拆分、六笔分录；<br>• 样例与用例 1–7 每格等于 AC1、AC2 公开层的同一组手算值（组件测试逐格断言）；<br>• 用例 5、6 逐条显示原因且不显示结果与分录；借贷方向用文字标明，不只靠颜色或缩进；<br>• 字段错误显示在该格并由 `role="alert"` 朗读；<br>• 只用键盘可完成全部输入；中英、红绿；缺键测试 | 组件测试 | Linux CI | 新增 `web/test/consolidation-elimination.test.tsx`（超 250 行时拆 `-keys`） |
| 4 | 解读：服务端上下文 `result` 与样例 JSON 逐键、逐值相等；顶层键集合严格等于 `scope`、`teaching`、`language`、`inputs`、`result`；用例 6 为 HTTP 200，响应体严格等于两条 `issues` 的协议形状，且 `adapter.calls` 为空；请求夹带 `result`、多余或缺少字段、任一字段越界均 400 且适配器未被调用 | HTTP 测试（`aiHttpFixture`） | Linux CI | `ai-interpret-fa-s49*.test.ts` |
| 5 | 演示回答引用“1000000.00”“2200000.00”“4380000.00”“4080000.00”“120000.00”（中英各一）；用例 1 不出现“少数股东”（en “non-controlling”）；用例 3 不出现“未实现”（en “unrealized”）；教学模式关闭时无“会计原理”；D990 长度表含 `consolidationElimination` 的样例、用例 1、2、3 与“全上限” × 中英 × 教学开 / 关，≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查（E2E）：财务会计用例在 FA-12 之后只用键盘从公司页清单打开 FA-13，页面显示 1,000,000.00、2,200,000.00、4,380,000.00 与六笔分录；✦ 解读引用“4380000.00”并满足 PANEL-01 统一判据；真实 Chrome 390 px：页面无横溢，分录表在自身框内横向滚动；财务会计用例 ≤ 90 s；慢测文件与新支持文件各 ≤ 250 行 | 走查慢测 | Linux CI | 现有财务会计走查慢测 |
| 8 | 教材契约：新路由被接受、枚举外路由被拒绝；`GET /api/v1/demo/textbook` 经严格 schema 解析通过，`samples` 共 28 项，最后一项为 FA-13 | 契约测试 + HTTP 测试 | Linux CI | 既有契约与目录测试追加 |
| 9 | **写死的样例数与侧栏序列**（D1022 ④）：现状表每一处按“改为”更新；PR 正文贴出下面命令 A（应为空）与命令 B（现状表每个测试文件至少命中一行）在 head 上的输出；verify 不跑慢测，合并前在 head 上本地跑并贴结果：`companies-textbook-gui.slow`、`textbook-walkthrough-fa-gui.slow`、`ledger-ratio-analysis-page`、`demo-textbook`、`App.test` | 测试输出 | Linux CI + 本地 | PR |
| 10 | 打包：第一次 bundle-measure 实测 base 首屏，按“基线”条款处置；单项按本 PR 实际 base → head，按下表；PR 正文列出首屏新增的全部源码行；**每个**合并候选 head（含每次 rebase）首屏绝对值 ≤ 154,196 B（D1048） | bundle-measure | Linux CI | PR |
| 11 | 独立 QA（D989）：在合并候选 head 上复跑验收 3、7 与 R3；回执写明 40 位 head、命令或场景原文与原始产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

AC9 的命令（先在开工时的 base 上跑一次确认现值，再在 head 上运行；固定字符串）：

```sh
# A：旧计数与旧末项应全部消失
git grep -n -F -e "twenty-seven" -e "toHaveLength(27)" -e "1 + 27" -e "9 + 18" -e "FA-11, FA-12, FA-2" -e "FAMA-11..30" -e 'MA-15 FA-12";' -e '"#/equity-method?sample=FA-12"' -- packages
# B：新计数、末项准确跳转、固定顺序、tail 末项、标题与侧栏
git grep -n -F -e "twenty-eight" -e "toHaveLength(28)" -e "1 + 28" -e "9 + 19" -e "FA-11, FA-12, FA-13, FA-2" -e '"#/consolidation-elimination?sample=FA-13"' -e '"#/consolidation-elimination?company=TB01&sample=FA-13"' -e 'FA-12 FA-13";' -e '["FA-13", "/consolidation-elimination"]' -e "shell.consolidationElimination" -- packages/infra/test packages/web/test
```

- 命令 A 若命中与样例数无关的既有行，PR 正文逐行说明为何保留并由评审确认；不得为让命令 A 为空而改动无关断言。`ledger-ratio-analysis-page` 映射中 FA-12 的 `"#/equity-method?company=TB01&sample=FA-12"` 保留（它不是末项断言），故不进命令 A。
- `docs/user` 不进命令 A：按版本保留的历史计数是有意保留的。

## 性能考虑

纯计算，9 个字段，常数次 BigInt 运算；无数据库读取。解读沿用通用 Bench。走查多一步；财务会计用例超过 90 s 时停下报 PO，不拆用例、不放宽（D11）。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏（推算 base 见“基线”） | ≤ +150 B（按本 PR 实际 base）；绝对值 ≤ 154,196 B（D1048） |
| 受影响路由 | • 新路由 `src/consolidation/ConsolidationElimination.tsx` 合计 ≤ 20,480 B；<br>• 公司页 ≤ +128 B（教材契约一个新路由）；<br>• 其余路由 ±0 |
| 共用解读面板与 `_interpret-button.js` | 共用解读面板 ≤ +450 B（只追加文案；原为 +400 B，D1052 放宽）；`_interpret-button.js` ±0 |

- 首屏只新增四样：懒加载注册一项、导航数据一项、路由表一项、`ui/labels.ts` 中英各一条导航文案；不得新增其他 import 或引用 `core` 契约的值。
- 其他路由或共享块出现非零时，按 D1000 先例停下报 TL；只来自静态共享 chunk 的增量按 D1036 ④ 举证。
- 不得为凑预算缩短可见文案或删除无障碍属性；超出即停下报 TL。

## 可读性

- 输入分三块：“取得”（成本、持股、购买日权益，旁边即时显示 S、商誉与购买日少数股东权益）、“子公司本年”（净利润、现金股利）与“集团内部”（母公司自身净利润、内部销售、成本、期末持有比例）。
- 结果按工作底稿顺序：初始计量 → 成本法 → 权益法调整（并列显示成本法投资收益与权益法投资收益）→ 投资与权益抵销 → 投资收益与利润分配抵销 → 内部交易抵销 → 合并净利润与归属拆分。分录带“仅预览，不记账”标记，每笔前写一句它抵销的是什么。
- 教学模式开启时，“会计原理”说明控制与合并范围、为什么先调为权益法、少数股东权益与损益、顺流未实现利润，并说明“多法人账簿上的合并不在本页”。
- 数字右对齐、千分位；390 px 下分录表横向滚动、首列固定。
- 代码：计算拆成具名函数（初始计量、权益法调整、子公司权益与少数股东、未实现利润、合并净利润、分录、展示舍入），每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出改动文件中最长的三个文件与三个函数（D940）。

## R3 与迁移

**R3**：需要（界面）。证据：中、英各一张样例结果；用例 1 全资一张；用例 2 亏损一张；用例 6 两条原因一张；字段错误一张；AI 解读面板一张；红绿主题各一张；390 px 一张。

**迁移**：不加。

## 不在范围

- 公允价值与账面价值不等的调整、逆流与固定资产内部交易、以前年度未实现利润的实现、所得税影响、内部债权债务、多层或多家子公司、同一控制下企业合并、购买日之后追加或处置投资、负商誉：后续练习，另立候选。
- 多法人账簿上的合并（FG-37 / 38、OQ-09）与合并报表本身的编制：仍在 FAMA §1“以后再做”。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1046 | FAMA-31 FA-13 合并抵销（工作底稿）设计：新页面 `/consolidation-elimination`（“总账与结账”组、长期股权投资之后）与 ✦ 范围 `consolidationElimination`（服务端重算，上下文顶层严格为 `scope`/`teaching`/`language`/`inputs`/`result`，不发公司、科目与台账）；母公司年初以现金取得一家子公司 50.01 %–100.00 %，公允价值等于账面价值，少数股东权益按份额计量，母公司个别报表用成本法，只有一笔顺流内部存货交易，不计所得税影响；九个输入；母公司个别账的股利收入为实际值 round(现金股利 × p)，底稿净利润份额按累计余额舍入（round((购买日权益 + 净利润) × p) − round(购买日权益 × p)，半分远离零），不设分币调整行，少数股东的数用“总额 − 母公司份额”求得，期末少数股东权益恒 ≥ 0、不钳位；整组规则 `bargain_purchase`、`intra_sale_at_loss`、`negative_subsidiary_equity` 全部列出，计算器与 HTTP 都为 `{ status: "invalid", issues: [{ path: [], code }…] }`（HTTP 200，不调用 AI），结果不变式只对 `ok` 检查；六笔调整与抵销分录（成本法 → 权益法两笔、投资与权益、投资收益与利润分配、内部销售、未实现利润），负数移到另一方、零行与零笔不出现；样例与对照用例 1–7 为手算常数，D990 最长上下文用“全上限”；目录追加在最后（FA-13 在 FA-12 之后），全仓写死的样例数 27 → 28 逐处列出并附 grep，合并前本地跑慢测；本项到合并前独占 FA 共享面；首屏单项 ≤ +150 B、绝对值 ≤ 154,196 B（D1048）；需要独立 QA | 设计 | 本文；S49 D1040、D1041、D1048；FAMA-30 D1042 先例 |
