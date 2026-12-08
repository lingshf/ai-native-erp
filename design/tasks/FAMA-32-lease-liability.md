# FAMA-32 第十五批教学样例：承租人租赁负债与使用权资产（FA-14，S49）

- Sprint：[S49](S49.md) 第 ③ 项（D1040）。设计见本文 D1047，并行规则见 S49 D1041，首屏上限见 D1048。依据：[FAMA 教学场景](FAMA-teaching-scenarios.md) §1 的范围与 §2.1 的样例表。
- 基线：main `85c1529`。本文“现状”表的计数（28 → 29）以 **FAMA-31 已合并** 为前提，是预计值：开工时在当时的 main 上重新 grep，与本表不符时以实际为准并在 PR 正文写明。
- 并行（D1041 丙线）：FAMA-31 合并前，本项只做专属文件（`contracts/lease-liability*`、`application/lease-liability.ts`、`textbook/fa14-*` 与 `figures-fa14.ts`、`web/src/lease/`、`infra/src/demo-ai-lease-liability.ts` 与这些文件的单元、组件测试）；FA 共享面（目录、教材契约、解读登记与范围枚举、导航与路由表、写死计数、走查慢测、`docs/user`）在 FAMA-31 合并后 rebase 再改。
- 打包基线：在 FAMA-31 合并后的实际 base 上实测首屏；推算值 = FAMA-31 合并 head 的实测首屏。
- **OQ-08 无关**：本项只做租赁负债的初始计量与按期摊销表，不定默认值、不判断短期与低价值豁免、不计提使用权资产折旧、不记账、不建固定资产卡片；这些都等 OQ-08（租赁的处理方式）答复后另立任务。
- 不加迁移；实现中发现需要迁移或索引，停下报 PO 与 TL（D685）。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名。
- 独立 QA：**需要**（新增界面，D1010 ②）。

## 来由

租赁准则要求承租人把大多数租赁“上表”：按尚未支付租赁付款额的现值确认租赁负债，再加上已付款与初始直接费用确认使用权资产，之后每期按实际利率法确认利息、减少负债。学员最常错在：期初付款时现值少算一期、利息的计算基数、各期利息怎样舍入。S49 D1040 把它排为第 ③ 项，并要求先做不依赖 OQ-08 的部分。

所依教材（只记来源与章名）：
- OpenStax《Principles of Accounting, Volume 1》长期负债章（现值与实际利率法摊销）；
- CPA《会计》租赁章（承租人的会计处理：租赁负债、使用权资产的初始计量与后续计量）；
- 中级《中级会计实务》租赁章。

## 现状（预计：FAMA-31 合并后）

- 教学样例 28 个，目录 `order` 末项 `"FA-13"`，FA-13 路由 `/consolidation-elimination`；侧栏“总账与结账”组末项 `/consolidation-elimination`（`shell.consolidationElimination`）。
- 解读范围 40 个，最后追加 `consolidationElimination`。
- 财务会计走查慢测：`walkFa13` 在 `walkFa12` 之后、`fillFa2` 之前；上限 90 s。
- 先例：FA-12 / FA-13（两层输出、拆分方式）；FA-3 / 现值相关样例的折现写法以开工时代码为准，复用 `core/src/contracts/exact-decimal.ts` 的 `roundedUnits` 与 `fixed`。
- 全仓写死的样例数与侧栏序列（D1022 ④；FAMA-31 合并后的预计值）：

  | 位置 | 预计现值 | 改为 |
  | --- | --- | --- |
  | `infra/test/http/demo-textbook.test.ts` 固定顺序 `later` | `… MA-15 FA-12 FA-13";` | 末尾追加 ` FA-14`（`… FA-12 FA-13 FA-14";`） |
  | 同文件 `tail` 末项 `["FA-13", "/consolidation-elimination"],` | 17 项 | 其后追加 `["FA-14", "/lease-liability"],`，18 项 |
  | 同文件标题 “twenty-eight”、`toHaveLength(28)` | 28 | 29（“twenty-nine”） |
  | `infra/test/http/companies-textbook-gui.slow.test.ts` 标题、`1 + 28`、末行 FA-13、`"#/consolidation-elimination?sample=FA-13"` | 28 / FA-13 | 29（标题追加 “, FA-14”，“FAMA-11..32”）/ 末行 FA-14，`"#/lease-liability?sample=FA-14"` |
  | `web/test/ledger-ratio-analysis-page.test.tsx` 注释 “9 + 19 = 28”、映射末项 FA-13、`toHaveLength(28)` | 28 | 29（“9 + 20 = 29”，追加 `"FA-14": "#/lease-liability?company=TB01&sample=FA-14",`） |
  | `infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts` 标题 “… FA-12, FA-13, FA-2” | FA-13 | “… FA-12, FA-13, FA-14, FA-2”；`walkFa13` 之后加 `walkFa14` |
  | `web/test/App.test.tsx` 两处侧栏序列 `shell.consolidationElimination` 之后 | — | 追加 `shell.leaseLiability` |
  | `web/test/app-route-table-baseline.ts` 路由表与导航行 | — | 各在 consolidation-elimination 之后追加 `/lease-liability` 一项 |
  | `docs/user/teaching-samples.md` | 28 | 新增“FAMA-32 起样例共 29 个”一条，目录行数改 29（括号追加“FAMA-31 时是 28 行”），样例表追加 FA-14 |
  | `docs/user/ui-guide.md` | 28 | 追加一行：“FAMA-32 起目录 29 行，新增 FA-14；‘总账与结账’组在合并抵销之后新增‘租赁负债’” |
  | `docs/user/ledger.md` | — | FA-13 一节之后新增 FA-14 一节 |
  | `docs/user/ai.md` 范围表 | 40 | 追加 `leaseLiability`，“范围总数 41” |

## 设计（D1047）

- 新页面 `/lease-liability`（`web/src/lease/LeaseLiability.tsx`）。
  - 名称：“租赁负债（承租人）”（en “Lease liability (lessee)”）。
  - 导航短键 `shell.leaseLiability`，“总账与结账”组、合并抵销之后（追加在组末）。
  - `?sample=FA-14` 预填深链，读取一次后从地址去掉。
  - 边输入边算；页面顶部写明“只在浏览器里计算，不读公司账簿，不生成凭证”。
- **页面一句话**：“承租人按尚未支付的租赁付款额的现值确认租赁负债，再加上已付款和初始直接费用确认使用权资产；之后每期按期初负债乘以利率确认利息，付款先冲利息再减本金。”
- **假设**（页面注明）：
  - 每期固定付款，期数与每期利率由用户给出（利率是**每期**利率，不做年 / 月换算）；
  - 付款时点由用户选择“期末”或“期初”，**没有默认值**；
  - 没有可变付款、续租或购买选择权、余值担保、租赁激励与复原成本；
  - 本页不判断是否属于短期或低价值租赁，不计提使用权资产折旧，不记账。
- **输入**：

  | 键 | 中文 | 规则 |
  | --- | --- | --- |
  | `payment` | 每期付款额 | 0.01 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `periods` | 期数 | 整数，1 ≤ n ≤ 60 |
  | `ratePercent` | 每期利率（%） | 0.00 ≤ x ≤ 20.00，最多 2 位小数 |
  | `timing` | 付款时点 | `"end"` 或 `"start"`，**必填**；缺少或其他值为字段错误 |
  | `initialDirectCosts` | 初始直接费用 | 0 ≤ x ≤ 999,999,999.99，最多 2 位小数 |

  **没有整组规则**：任何字段都合规的输入都返回 `ok`；本范围没有 HTTP 200 `invalid`。
- **计算**（纯函数 `calculateLeaseLiability`，契约 `core/src/contracts/lease-liability.ts`）：全部按**精确有理数**运算（BigInt）。记 r = 利率 / 100，P = 每期付款。
  1. 期初支付 `paidAtCommencement`：`"start"` 时 = P，`"end"` 时 = 0。尚未支付的期数 m：`"end"` 时 = n，`"start"` 时 = n − 1。
  2. 租赁负债 `leaseLiability` = 精确 Σ_{k=1..m} P / (1 + r)^k，最后一次**舍入到分**（半分远离零）；r = 0 时即 P × m。m = 0 时为 0.00。
  3. 使用权资产 `rightOfUseAsset` = `leaseLiability` + `paidAtCommencement` + `initialDirectCosts`。
  4. 摊销表 `schedule`（m 行，第 i 行对应尚未支付的第 i 次付款）：每行期末 `closing` = 剩余 m − i 次付款的**精确现值**，各自**舍入到分**（半分远离零；最后一行剩余 0 次，期末为 0.00）；期初 `opening`（第 1 行 = `leaseLiability`，之后 = 上一行期末）；付款 `payment` = P；利息 `interest` = 期末 − 期初 + 付款。
     - 这样每行余额都锚定在精确现值上，舍入误差不逐期累积，**没有最后一期的倒挤与尾差**：每行利息与 round(期初 × r) 最多差 0.01；利息 ≥ 0（r = 0 时恰为 0）；0 ≤ 期末 ≤ 期初。
     - 不采用“每期利息 = round(期初 × r)、最后一期倒挤”的写法：误差按 (1 + r) 逐期放大，小额付款会出现负的“利息”和负的中间余额（见对照用例 6），全上限时尾差达 −81.73。
     - m = 0 时摊销表为空。
  5. 合计利息 `totalInterest` = 各行利息之和（恒等于 P × m − `leaseLiability`）。
  6. **分录预览**（只预览，不记账），按下列顺序，金额为 0 的行不出现，整笔为 0 的分录不出现：
     - `initialRecognition`：借 使用权资产（`rightOfUseAsset`） / 贷 租赁负债（`leaseLiability`）、贷 银行存款（`paidAtCommencement` + `initialDirectCosts`）；
     - `firstInterest`：借 财务费用 / 贷 租赁负债（摊销表第 1 行利息）；
     - `firstPayment`：借 租赁负债 / 贷 银行存款（摊销表第 1 行付款）。
     - m = 0 时后两笔不出现。
  - **两层输出**：精确层 `leaseLiabilityExact(inputs)`（现值的精确分数）只供单元测试；公开层 `calculateLeaseLiability(inputs)` 是页面、HTTP 与解读上下文唯一使用的结果。
- **样例 FA-14**（自编）：每期付款 100,000.00，5 期，每期利率 5.00 %，期末付款，初始直接费用 10,000.00。
  - 年金现值系数 4.329476670630…；租赁负债 432,947.67；使用权资产 442,947.67；
  - 摊销表：

    | 期 | 期初 | 利息 | 付款 | 期末 |
    | --- | --- | --- | --- | --- |
    | 1 | 432,947.67 | 21,647.38 | 100,000.00 | 354,595.05 |
    | 2 | 354,595.05 | 17,729.75 | 100,000.00 | 272,324.80 |
    | 3 | 272,324.80 | 13,616.24 | 100,000.00 | 185,941.04 |
    | 4 | 185,941.04 | 9,297.06 | 100,000.00 | 95,238.10 |
    | 5 | 95,238.10 | 4,761.90 | 100,000.00 | 0.00 |

    第 4 期期末 95,238.10 = 最后一次付款的精确现值 95,238.095… 舍入；因此第 4 期利息为 9,297.06（期初 × 利率为 9,297.052，差 0.01 属每行舍入），第 5 期利息 4,761.90，没有尾差。
  - 合计利息 67,052.33；
  - 分录三笔：
    1. 借 使用权资产 442,947.67 / 贷 租赁负债 432,947.67、银行存款 10,000.00；
    2. 借 财务费用 21,647.38 / 贷 租赁负债 21,647.38；
    3. 借 租赁负债 100,000.00 / 贷 银行存款 100,000.00。
- **对照用例**（除注明外与样例相同）：
  1. **期初付款**：`timing` `"start"`。租赁负债 354,595.05；使用权资产 464,595.05；摊销表 4 行，与样例第 2–5 行相同；合计利息 45,404.95；第 1 笔贷 银行存款 110,000.00。
  2. **零利率**：利率 0.00。租赁负债 500,000.00；使用权资产 510,000.00；每行利息 0.00，合计利息 0.00；分录两笔（无 `firstInterest`）。
  3. **一期、期末**：期数 1。租赁负债 95,238.10；使用权资产 105,238.10；利息 4,761.90（期初 × 利率为 4,761.905，舍入为 4,761.91；按本规则取 95,238.10 的倒推值 4,761.90）；合计利息 4,761.90。
  4. **一期、期初**：期数 1，`timing` `"start"`。租赁负债 0.00；摊销表为空；使用权资产 110,000.00；分录一笔：借 使用权资产 110,000.00 / 贷 银行存款 110,000.00（无租赁负债行）。
  5. **半分舍入**：每期付款 0.03，1 期，利率 20.00，期末，初始直接费用 0.00。精确现值 1/40 → 租赁负债 0.03；利息 0.00（期初 × 利率为 0.006，舍入为 0.01；按本规则为 0.00 − 0.03 + 0.03）；使用权资产 0.03；合计利息 0.00；分录两笔（无 `firstInterest`）。
  6. **小额长期**（审查给出的合法输入）：每期付款 0.01，60 期，利率 20.00，期末，初始直接费用 0.00。租赁负债 0.05；使用权资产 0.05；60 行，每行利息只有 0.00 或 0.01，没有负数（第 1 行期初 0.05、利息 0.01、期末 0.05；第 60 行期初 0.01、利息 0.00、期末 0.00）；每行 0 ≤ 期末 ≤ 期初；合计利息 0.55 = 0.60 − 0.05；分录三笔（借 使用权资产 0.05 / 贷 租赁负债 0.05；借 财务费用 0.01 / 贷 租赁负债 0.01；借 租赁负债 0.01 / 贷 银行存款 0.01）。按旧写法（逐期 round(期初 × r)、最后一期倒挤）会得到最后一期“利息” −0.04。
- **结果 JSON**（解读上下文 `result`；金额为 2 位小数字符串）。上下文只发摊销表**摘录**：第 1、2 行与最后一行（m ≤ 3 时即全部行，不重复），另附 `scheduleRows`（= m）。样例：

  ```json
  {
    "status": "ok",
    "paidAtCommencement": "0.00", "leaseLiability": "432947.67", "rightOfUseAsset": "442947.67",
    "totalInterest": "67052.33", "scheduleRows": 5,
    "scheduleExcerpt": [
      { "period": 1, "opening": "432947.67", "interest": "21647.38", "payment": "100000.00", "closing": "354595.05" },
      { "period": 2, "opening": "354595.05", "interest": "17729.75", "payment": "100000.00", "closing": "272324.80" },
      { "period": 5, "opening": "95238.10", "interest": "4761.90", "payment": "100000.00", "closing": "0.00" }
    ],
    "entries": [
      { "step": "initialRecognition", "lines": [
        { "side": "debit", "account": "rightOfUseAsset", "amount": "442947.67" },
        { "side": "credit", "account": "leaseLiability", "amount": "432947.67" },
        { "side": "credit", "account": "bank", "amount": "10000.00" } ] },
      { "step": "firstInterest", "lines": [
        { "side": "debit", "account": "financeCost", "amount": "21647.38" },
        { "side": "credit", "account": "leaseLiability", "amount": "21647.38" } ] },
      { "step": "firstPayment", "lines": [
        { "side": "debit", "account": "leaseLiability", "amount": "100000.00" },
        { "side": "credit", "account": "bank", "amount": "100000.00" } ] }
    ]
  }
  ```

  - 页面显示完整摊销表；`period` 为尚未支付付款的序号（期初付款时第 1 行对应合同第 2 期，页面表头写明）。
  - 科目键只有 `rightOfUseAsset`、`leaseLiability`、`bank`、`financeCost` 四个；结果没有尾差键。
  - 键名与顺序以此为准。
- **演示回答**（`infra/src/demo-ai-lease-liability.ts`）：
  - 样例：引用“432947.67”“442947.67”“67052.33”，说明负债为什么是现值、使用权资产为什么要加初始直接费用、利息为什么逐期减少。
  - 用例 1 说明期初付款时现值少一期；用例 2 不出现“利息费用”的计算说明（只说利率为 0 时负债等于付款合计）；用例 4 说明没有租赁负债。
  - 教学模式开启时说明“租赁上表”“现值与实际利率法”“每期余额按剩余付款的现值舍入、利息由余额变动推出”，并写明“短期 / 低价值豁免与折旧不在本页”。
  - 中英各一。
- **解读范围** `leaseLiability`：
  - 请求 `{ kind: "leaseLiability", inputs }`，服务端用同一纯函数重算；请求夹带 `result`、缺键（含缺 `timing`）或多余键、任一字段不合规 → 400。
  - 上下文顶层键严格为 `scope` / `teaching` / `language` / `inputs`（原样）/ `result`（上面的 JSON）。
  - 不发送：公司名称与编号、科目余额、凭证、任何台账数据、样例编号、完整摊销表。`rows` 恒为 1。

**工具输入边界**（D900）：
- 字段规则 `leaseLiabilityFieldIssue` 在页面、核心 schema、HTTP 三层共用。
- 每个边界三层各测 N 与 N+1：付款 0.01 与 0.00、上限与上限加 0.01；期数 1 与 0、60 与 61、1.5；利率 0.00 与 −0.01、20.00 与 20.01；`timing` 缺少、`""`、`"middle"`；初始直接费用 0 与 −0.01、上限与上限加 0.01；2 与 3 位小数。
- 全上限（D990 最长上下文，三笔分录都出现、初始分录三行）：付款 999,999,999.99，60 期，利率 20.00，期初付款，初始直接费用 999,999,999.99。手算常数：未付 59 期，租赁负债 4,999,893,517.88，使用权资产 6,999,893,517.86，合计利息 54,000,106,481.53，最后一行期初 833,333,333.33、利息 166,666,666.66；单元测试断言这些值、不溢出与 AC2 的不变式。

## 冲突域

- **丙线（FAMA-31 合并前即可做）**：新 `contracts/lease-liability.ts`（超 250 行时拆 `-calc`、`-figures`、`-schema`）、`application/lease-liability.ts`、`textbook/fa14-lease-liability.ts`（对照用例另拆）、`figures-fa14.ts`、`web/src/lease/`、`infra/src/demo-ai-lease-liability.ts` 及其单元与组件测试；新测试文件在 `scripts/test-shard-weights.json` 追加权重（D821）。
- **FAMA-31 合并后 rebase 再改**：`core/package.json` 子路径与边界数据、`package-exports.test.ts`；解读登记、范围枚举、`ai-interpret*.ts`、`calculator-instructions.ts`、`contexts.ts`、OpenAPI；`catalogue-fa.ts` / `catalogue.ts` `order` / `index.ts` / 教材契约路由；`demo-ai-interpret.ts` 分派一行、D990 长度表；解读 HTTP 测试（`ai-interpret-fa-s49*.test.ts`）、新场景测试 `infra/test/scenarios/textbook/fa14-lease-liability.test.ts`、走查支持 `textbook-walkthrough-fa14.ts` 与 `textbook-walkthrough-samples.ts`、财务会计走查慢测；`web/src/app/` 三个数据模块与 `ui/labels.ts`；`App.test.tsx`、`app-route-table-baseline.ts`；解读文案与 `interpret-labels-calculators.ts`；现状表所列 `docs/user/` 文件与 [FAMA 教学场景](FAMA-teaching-scenarios.md) §2.1 的 FA-14 行。
- **不碰**：迁移；`App.tsx`；其他计算器页面与契约；固定资产与折旧模块；`ai-interpret.css` 与面板组件；GL-COST-01 的专属文件。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-14 手算常数（公开层）：样例的每个键、完整摊销表每格与三笔分录每行等于“设计”；对照用例 1–6 每个键、每行与分录（用例 6 逐行断言 60 行） | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/lease-liability.test.ts`、`infra/test/scenarios/textbook/fa14-lease-liability.test.ts` |
| 2 | 精度与不变式（精确层断言分数，公开层断言字符串，分别写）：<br>• 样例精确现值与用例 5 精确现值 1/40；<br>• 对全部用例、边界组合与“全上限”：`rightOfUseAsset` = `leaseLiability` + `paidAtCommencement` + `initialDirectCosts`；每笔分录借贷相等、每行金额 > 0；<br>• 仅当 m > 0：第 i 行期末 = round(剩余 m − i 次付款的精确现值)，最后一行期末 = 0.00；每行期末 = 期初 + 利息 − 付款；下一行期初 = 上一行期末；每行 0 ≤ 期末 ≤ 期初；每行利息 ≥ 0，且 \|利息 − round(期初 × r)\| ≤ 0.01；r = 0 时每行利息 = 0.00；`totalInterest` = 利息之和 = P × m − `leaseLiability`；<br>• 仅当 m = 0（用例 4 与边界组合中的一期期初付款）：`schedule` 为空数组、`scheduleRows` 0、`scheduleExcerpt` 为空、`totalInterest` 0.00、`leaseLiability` 0.00；分录只有 `initialRecognition`，没有 `firstInterest`、`firstPayment`，也没有租赁负债行；<br>• 固定种子的随机输入（小额付款与大额付款各半，m ≥ 1）同样满足上面 m > 0 的各条；<br>• 字段边界 N / N+1 三层 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=FA-14` 预填，显示负债、使用权资产、完整摊销表、合计利息与三笔分录；<br>• 样例与用例 1–6 每格等于 AC1 手算值（组件测试逐格断言）；用例 4 显示“没有尚未支付的付款”且无摊销表；<br>• 付款时点为两个单选项，初始都未选；未选时字段错误显示在该组并由 `role="alert"` 朗读，不显示结果；<br>• 只用键盘可完成全部输入；中英、红绿；缺键测试 | 组件测试 | Linux CI | 新增 `web/test/lease-liability.test.tsx`（超 250 行时拆 `-keys`） |
| 4 | 解读：服务端上下文 `result` 与样例 JSON 逐键、逐值相等（含摘录只有三行、`scheduleRows` 5）；用例 3 摘录只有一行、用例 4 摘录为空；顶层键集合严格等于 `scope`、`teaching`、`language`、`inputs`、`result`；请求夹带 `result`、缺 `timing`、多余或缺少字段、任一字段越界均 400 且 `adapter.calls` 为空 | HTTP 测试（`aiHttpFixture`） | Linux CI | `ai-interpret-fa-s49*.test.ts` |
| 5 | 演示回答引用“432947.67”“442947.67”“67052.33”（中英各一）；用例 4 不出现“利息”（en “interest”）；教学模式关闭时无“会计原理”；D990 长度表含 `leaseLiability` 的样例、用例 1、4 与“全上限” × 中英 × 教学开 / 关，≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查（E2E）：财务会计用例在 FA-13 之后只用键盘从公司页清单打开 FA-14，页面显示 432,947.67、442,947.67、67,052.33 与 5 行摊销表；✦ 解读引用“432947.67”并满足 PANEL-01 统一判据；真实 Chrome 390 px：页面无横溢，摊销表与分录表在自身框内横向滚动；财务会计用例 ≤ 90 s；慢测文件与新支持文件各 ≤ 250 行 | 走查慢测 | Linux CI | 现有财务会计走查慢测 |
| 8 | 教材契约：新路由被接受、枚举外路由被拒绝；`GET /api/v1/demo/textbook` 经严格 schema 解析通过，`samples` 共 29 项，最后一项为 FA-14 | 契约测试 + HTTP 测试 | Linux CI | 既有契约与目录测试追加 |
| 9 | **写死的样例数与侧栏序列**（D1022 ④）：现状表每一处按“改为”更新（开工时先在 base 上跑命令 A 的旧值版本确认现值）；PR 正文贴出命令 A（应为空）与命令 B（每个测试文件至少命中一行）在 head 上的输出；合并前在 head 上本地跑并贴结果：`companies-textbook-gui.slow`、`textbook-walkthrough-fa-gui.slow`、`ledger-ratio-analysis-page`、`demo-textbook`、`App.test` | 测试输出 | Linux CI + 本地 | PR |
| 10 | 打包：第一次 bundle-measure 在实际 base（FAMA-31 已合并）实测首屏；单项按本 PR 实际 base → head，按下表；PR 正文列出首屏新增的全部源码行；**每个**合并候选 head 首屏绝对值 ≤ 154,346 B（D1048） | bundle-measure | Linux CI | PR |
| 11 | 独立 QA（D989）：在合并候选 head 上复跑验收 3、7 与 R3；回执写明 40 位 head、命令或场景原文与原始产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

AC9 的命令（FAMA-31 合并后的预计值；开工时据实修正，PR 正文写明修正处）：

```sh
# A：旧计数与旧末项应全部消失
git grep -n -F -e "twenty-eight" -e "toHaveLength(28)" -e "1 + 28" -e "9 + 19" -e "FA-12, FA-13, FA-2" -e "FAMA-11..31" -e 'FA-12 FA-13";' -e '"#/consolidation-elimination?sample=FA-13"' -- packages
# B：新计数、末项准确跳转、固定顺序、tail 末项、标题与侧栏
git grep -n -F -e "twenty-nine" -e "toHaveLength(29)" -e "1 + 29" -e "9 + 20" -e "FA-12, FA-13, FA-14, FA-2" -e '"#/lease-liability?sample=FA-14"' -e '"#/lease-liability?company=TB01&sample=FA-14"' -e 'FA-13 FA-14";' -e '["FA-14", "/lease-liability"]' -e "shell.leaseLiability" -- packages/infra/test packages/web/test
```

- 命令 A 若命中与样例数无关的既有行，PR 正文逐行说明为何保留并由评审确认；不得为让命令 A 为空而改动无关断言。
- `docs/user` 不进命令 A。

## 性能考虑

纯计算；最多 60 行摊销表，每行常数次 BigInt 运算；精确现值求和最多 60 项，分母为 (1 + r)^60，BigInt 无溢出问题。组件测试在“全上限”输入下断言一次计算 ≤ 50 ms（Linux CI）；超出时停下报 PO，不放宽（D11）。走查多一步；财务会计用例超过 90 s 时停下报 PO。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | ≤ +150 B（按本 PR 实际 base）；绝对值 ≤ 154,346 B（D1048） |
| 受影响路由 | • 新路由 `src/lease/LeaseLiability.tsx` 合计 ≤ 20,480 B；<br>• 公司页 ≤ +128 B；<br>• 其余路由 ±0 |
| 共用解读面板与 `_interpret-button.js` | 共用解读面板 ≤ +400 B（只追加文案）；`_interpret-button.js` ±0 |

- 首屏只新增四样：懒加载注册一项、导航数据一项、路由表一项、`ui/labels.ts` 中英各一条导航文案。
- 其他路由或共享块出现非零时，按 D1000 先例停下报 TL；只来自静态共享 chunk 的增量按 D1036 ④ 举证。

## 可读性

- 输入一块：付款、期数、利率、付款时点（单选）、初始直接费用；旁边即时显示“尚未支付的期数”。
- 结果顺序：初始计量（负债 = 现值，使用权资产 = 负债 + 已付 + 初始直接费用，逐项列出）→ 摊销表（表下注明“每期余额按剩余付款的现值舍入到分，利息 = 期末 − 期初 + 付款”）→ 合计利息 → 分录预览（“仅预览，不记账”）。
- 教学模式开启时，“会计原理”说明租赁上表、现值与实际利率法、期初与期末付款的差别、为什么余额按剩余付款的现值舍入而不在最后一期倒挤，并写明“短期 / 低价值豁免、折旧与记账不在本页”。
- 数字右对齐、千分位；390 px 下表格横向滚动、首列固定。
- 代码：计算拆成具名函数（期初付款与期数、现值、摊销表、分录、展示舍入），每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出改动文件中最长的三个文件与三个函数（D940）。

## R3 与迁移

**R3**：需要（界面）。证据：中、英各一张样例结果；用例 1 期初付款一张；用例 4 一张；付款时点未选的字段错误一张；AI 解读面板一张；红绿主题各一张；390 px 一张。

**迁移**：不加。

## 不在范围

- 短期与低价值豁免、使用权资产折旧、记账与固定资产卡片、租赁变更与重估、可变付款、余值担保、出租人会计：等 OQ-08 答复后另立任务。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1047 | FAMA-32 FA-14 承租人租赁负债设计：新页面 `/lease-liability`（“总账与结账”组、合并抵销之后）与 ✦ 范围 `leaseLiability`（服务端重算，上下文顶层严格为 `scope`/`teaching`/`language`/`inputs`/`result`，摊销表只发第 1、2 行与最后一行的摘录与行数）；不依赖 OQ-08：付款时点 `end`/`start` 必填、无默认值，不判断豁免、不折旧、不记账；五个输入（每期利率 0.00–20.00，期数 1–60）；负债为未付付款的精确现值舍入到分，使用权资产 = 负债 + 期初已付 + 初始直接费用，摊销表每行期末为剩余付款的精确现值舍入到分、利息 = 期末 − 期初 + 付款（不逐期累积误差、不在最后一期倒挤、利息不为负，无尾差键）；无整组规则，没有 HTTP 200 `invalid`；三笔分录预览（初始确认、第 1 期利息、第 1 期付款），零行与零笔不出现；样例与对照用例 1–6 为手算常数，D990 最长上下文用“全上限”；FAMA-31 合并前只做专属文件（D1041 丙线），之后 rebase 改共享面，写死的样例数 28 → 29 为预计值、开工时重新 grep；首屏单项 ≤ +150 B、绝对值 ≤ 154,346 B（D1048）；需要独立 QA | 设计 | 本文；S49 D1040、D1041、D1048；FAMA-31 D1046 先例 |
