# FAMA-98 合同中存在的重大融资成分：交易价格与实际利率法（FA-48）

- 来源：S88 槽位 ①，题目由 **D1363** 定（[S88](S88.md)，与本书同一 PR 入库；选题取 S87 候选“重大融资成分（FA，高）”，`design/tasks/S87.md:76`）。设计决定 **D1364**（TL 分配编号；设计由 PO 决定，随本书 PR 评审）。样例号 FA-48；任务书号 FAMA-98。题目：CPA《会计》“收入”章的**合同中存在的重大融资成分**：客户付款与商品转让相隔超过一年时，交易价格按现销价格（合同对价按折现率折现或计息）确定，交易价格与合同对价的差额在合同期间内按实际利率法确认为利息收入或利息费用；间隔不超过一年的可以不考虑。
- **排期**：S88 槽位 ①，与 ②（FAMA-99，MA-46 资本结构决策，D1365）、③（Backlog 49，`design/tasks/BL-49-s87-nit-sweep.md`）**并行**。
- 基线：main `a4c10d45`（#1248 合并后，含 S87 的 FA-47 #1247、MA-45 #1248）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）；`design/tasks/S88.md` 与本书同一 PR 入库，引用的是该 PR 中的行号。**开工与 rebase 时在实际 base 上重核全部行号**；不符时停下报 PO。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest，别的会话持有本地窗口时不起任何 node 进程（规则 16）。
- PR 正文第一行写“任务书：`design/tasks/FAMA-98-significant-financing.md` @ `<main 上的提交>`”（规则 22）。**PR 首次推送时正文就带“## AC / DoD”与“rebase 自查”两节**，逐条列出验收 #1–#18，每条写证据或“待窗口”。
- 样例按钮统一措辞：“载入教学样例 FA-48” / “Load teaching sample FA-48”。
- **结构照 FA-47**（[FAMA-96](FAMA-96-contract-costs.md)，`packages/web/src/contract-costs/`、`packages/core/src/contracts/contract-costs-*.ts`、`packages/infra/src/demo-ai-contract-costs.ts`）：不带符号的两位小数字段与整数字段、两张结果表、两个精确论断、舍入脚注。**凡本文没写的做法，一律照 FAMA-96 的对应小节与 FA-47 的实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与 FA 走查写法。**与 FA-47 不同的三处**：多一个二选一字段（照 FA-43，见“输入”）；**没有整组规则**（见“计算”）；表 2 是逐年明细（行数随年数变化，见“宽度”）。
- **先例只说明做法，不代替批准**（S85 回顾行动项 2，`design/tasks/S85.md:103`）：FA-45 的 D1350、FA-46 的 D1359 都是 TL 对个案的批准；本项照做任何放宽（内边距、预算、措辞、上限）前都须先报 TL/PO，未经批准的放宽评审判阻塞。
- **页面骨架只用共享骨架**（Backlog 45，D1349）：`packages/web/src/management/calculator-results.tsx` 的 `CalculatorResults`（组件 `:91` 起）、`calculatorBlockedReason`（`:41` 起）与 `answeredKey`（`:57` 起）；换公司重置由骨架内的 `useResetOnCompanyChange`（`:103`）完成，✦ 为骨架内的 `InterpretButton`（`:115` 起）。用法照 FA-47：`packages/web/src/contract-costs/ContractCosts.tsx:7` 导入，`:58`–`:72` 以 `scope={{ kind: "contractCosts", input: { ...state.form } }}`（`:63`）调用。样例深链用 `packages/web/src/management/calculator-page.ts:35` 的 `useSampleDeepLink`。本页目录中不得出现自写的 `blockedReason`、`answeredKey`；**不改** `calculator-results.tsx` 与 `calculator-page.ts`，接口不够用时停下报 PO。若实现中有名为 `XxxWorkspace` 的薄包装组件，PR 须说明它**只渲染 `CalculatorResults`**，不含状态与判断（Backlog 49-3，`design/tasks/S88.md:65`；#1248 评审 N1）。
- **登记顺序**：`unequalLifeProjects`（S87 ②）是 `a4c10d45` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:507`–`:511`）。本项 `significantFinancing` 追加在它之后，② 的 `capitalStructure` 再排在本项之后。② 先合并时，本项 rebase 插到 `unequalLifeProjects` 与 ② 之间。
- FA-48 加入 FA 节已有的“收入”组（FA-47 之后），**FA 组数不变，仍为 29**。

## PO 已定

以下 8 条由 PO 在本书中定下（D1364），开发中不改；评审若改，须同步改本书与复算脚本并重跑：

1. **单项履约义务、某一时点转让、一次收款**：付款方式为二选一字段 `timing`：`deferred` 延期收款（先转让商品，n 年后一次收款）/ `advance` 预收款（先一次收款，n 年后转让商品）。
2. **四个输入**：付款方式；合同对价 K（0.01–9,999,999.99，两位小数，不带符号）；间隔年数 n（整数 1–10）；年折现率 r（百分数 0.00–30.00，至多 2 位小数）。折现率由用户给出（“与客户单独融资交易的折现率”），页面不判断。
3. **简化处理固定采用**：n = 1（间隔不超过一年）时不考虑融资成分，交易价格 = K，不列逐年明细，论断写明；不设开关。
4. **计算**：延期收款 P = K ÷ (1 + r)ⁿ，融资成分 F = K − P（未实现融资收益，在 n 年内按实际利率法确认为利息收入）；逐年期初摊余成本、利息 = 期初 × r、期末 = 期初 + 利息，末年期末恰为 K。预收款 P = K × (1 + r)ⁿ，F = P − K（利息费用，计入合同负债）；期初 K，末年期末恰为 P。r = 0 时 F = 0。
5. **结果**：表 1 交易价格（合同对价、交易价格、融资成分）；表 2 逐年实际利率法明细（n 行 + 利息合计行，合计 = F）。显示值由精确值舍入；舍入脚注中英逐字照 `swr.rounding`，口径第 7 条逐字照 `swr.scope.rounding`（“累计”，TL 已定）。
6. **两个论断**：`expedient`（`applied` / `notApplied`）与 `price`（`below` / `equal` / `above`：交易价格与合同对价的精确比较）。
7. **只计算，不过账，不加迁移；金额不含增值税**。分期收款、可变对价、折现率的确定与变更、过账不在本页（见“不在范围”）。
8. **样例数字**：下文“样例 FA-48”的数字由 PO 定下（延期收款，K 1,210,000，n 2，r 10%；结果都是整数）。

## 来由

- **难点**：学生常错在四处：
  1. 延期收款时按合同对价全额确认收入（样例：应按现值 1,000,000 确认，差额 210,000 是未实现融资收益，不是收入）；
  2. 预收款时只确认收到的款项，忘了合同负债要计息（对照 a：收款 1,000,000，交付时合同负债已增至 1,210,000，收入按 1,210,000 确认）；
  3. 逐年利息按直线法平均分摊（样例：两年利息是 100,000 与 110,000，不是各 105,000）；
  4. 间隔恰为一年仍去折现（对照 b：采用简化处理，交易价格即合同对价）。
- **选题检索**（S81 行动项 5），`a4c10d45` 上实跑：
  - T1：`git grep -n -I -e 重大融资成分 -e 融资成分 -e significantFinancing -e SignificantFinancing -e significant-financing -e "significant financing" -e "financing component" a4c10d45 -- packages/core/src packages/web/src design/tasks` 命中 5 行，都在 `design/tasks`：FA-21 的“不在范围”（`design/tasks/FAMA-41-revenue-recognition.md:156`）、FA-44 的“不在范围”与决定行（`design/tasks/FAMA-90-variable-consideration.md:451`、`:460`）、FA-45 的“不在范围”（`design/tasks/FAMA-92-customer-loyalty-points.md:474`）与 S87 候选行（`design/tasks/S87.md:76`）；`packages/` 下 0 行，没有已有实现。开工时在实际 base 上重跑，结果写进 PR。
  - T2：`git grep -n -I -e '"sfc\.' -e "sfc-" -e "significant-financing" -e "significantFinancing" a4c10d45 -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "FA-48" -e "fa48" -e "FAMA-98" -e "D1364" a4c10d45 -- packages scripts docs/user` 为 0 行。路由、✦ 范围名、文案键前缀 `sfc.` 与 id `sfc-` 都未被占用。
- **与已有页面的区别**：都不改。
  - **FA-21 收入确认五步法**（`#/revenue-recognition`，`design/tasks/FAMA-41-revenue-recognition.md`）、**FA-44 可变对价**（FAMA-90）、**FA-45 奖励积分**（FAMA-92）、**FA-46 附退货条款的销售**（FAMA-94）、**FA-47 合同成本**（FAMA-96）：同章的其他交易价格调整或合同成本；本页只处理**融资成分**一项调整。答案不出现“可变对价”“退货”“积分”“合同取得成本”（见“三端措辞”）。
  - **FA-38 出租人租赁**（`design/tasks/FAMA-75-lessor-lease.md`，`#/lessor-lease`）：租赁准则下的融资租赁，同样出现“未实现融资收益”（`packages/web/src/lessor-lease/lessor-lease-labels.ts:26`、`:62`），但对象是租赁收款额与租赁投资净额；本页是收入准则下的客户合同。答案不出现“租赁”。
  - **FA-15 债权投资摊余成本**（`design/tasks/FAMA-33-debt-investment-amortised-cost.md`，`#/debt-investment`，`packages/core/src/textbook/catalogue-fa.ts:194`）：金融工具准则下的债权投资，实际利率由现金流反推；本页的折现率由用户给出，表 2 只是把融资成分逐年摊开。答案不出现“债权投资”。

## 设计

### 口径（页面固定说明）

- 本页对单项履约义务、一次收款的合同，按付款与转让商品的间隔与年折现率确定交易价格，并把交易价格与合同对价的差额按实际利率法逐年确认为利息收入或利息费用。
- **教学简化**：固定说明逐条写出。
  1. 合同只有一项履约义务，商品在某一时点转让；合同对价一次收取：延期收款为转让商品后 n 年收款，预收款为收款后 n 年转让商品；
  2. 年折现率由用户输入（与客户单独进行融资交易时的折现率），本页不判断其合理性；
  3. 间隔不超过一年（本页为 1 年）时采用简化处理，不考虑重大融资成分；
  4. 延期收款时，差额为未实现融资收益，按实际利率法确认为利息收入；预收款时，差额按实际利率法确认为利息费用，计入合同负债；
  5. 分期收款、可变对价、折现率的确定与变更不在本页；
  6. 金额不含增值税；本页不生成凭证；
  7. 每个值由精确值各自舍入一次：同一列相加可能与小计或累计相差 0.01；论断按精确值判定。
- 第 7 条中英逐字照 `swr.scope.rounding`（`packages/web/src/sales-with-right-of-return/sales-with-right-of-return-labels.ts:63`–`:64`、`-labels-en.ts:63`–`:64`），键为 `sfc.scope.rounding`。FA-47 的 `ccs.scope.rounding` 仍写“合计”，由 Backlog 49-2 修正，本项不照它。

### 输入（4 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| T | `timing` | 付款方式 | Payment timing | `deferred` / `advance`，默认 `deferred` |
| K | `consideration` | 合同对价 | Contract consideration | 0.01–9,999,999.99 |
| n | `years` | 间隔年数 | Interval (years) | 整数 1–10 |
| r | `discountRate` | 折现率（%） | Discount rate (%) | 0.00–30.00 |

- 页面分两组：“收款” / “Payment”（T）与“对价与融资” / “Consideration and financing”（K、n、r）。
- **付款方式**：单选组，图例“付款方式” / “Payment timing”，两项“延期收款：先转让商品，后一次收款” / “Deferred: goods first, one payment later”与“预收款：先一次收款，后转让商品” / “Advance: one payment first, goods later”。控件与校验**照 FA-43 售后租回的“转让是否属于销售”**：
  - 单选组 `packages/web/src/sale-leaseback/sale-leaseback-inputs.tsx:62`–`:81`，所在 FieldGroup `:84`–`:96`；
  - 标签键 `packages/web/src/sale-leaseback/sale-leaseback-labels.ts:20`–`:22`；
  - 字段规则逐字匹配两值之一（`packages/core/src/contracts/sale-leaseback-fields.ts:78`–`:80`），schema 为 `z.enum`（`packages/core/src/contracts/sale-leaseback-schema.ts:19`）。
  - 页面上始终有选中项（默认 `deferred`），所以 `required` 与 `invalid` 只从线上请求出现（n13、n14）。
  - 键盘照原生单选：整组一个 Tab 停点，方向键切换并立即生效。
- **折现率**：照 FA-43 的百分数输入（标签 `slb.discountRate`“折现率（%）”，`sale-leaseback-labels.ts:28`）：填百分数本身（`10` 即 10%），至多 2 位小数，内部以万分之一计；上限取 30.00（FA-43 为 0.01–99.99，`packages/core/src/contracts/sale-leaseback-fields.ts:15`、`:32`；本页教材题型折现率都在 30% 以内，并使最宽值保持在 14 字符；下限取 0 以给出 r = 0 的见证）。0 合法（对照 c）。
- **范围的取法**：K 上限 9,999,999.99（12 字符）；预收款时交易价格最宽 137,858,491.71（14 字符，对照 w）。n 上限 10 年覆盖教材题型。
- 金额与折现率至多 2 位小数、不带符号；年数只接受数字（`/^\d+$/u`），带小数点即 `invalid`。先 trim 再查长度（20 字符）、`required` → `invalid` → `out_of_range` 的顺序，**都照 FA-47** `packages/core/src/contracts/contract-costs-fields.ts`（`hundredths` 导入 `:2`，`MAX_TEXT` `:51`，trim `:53`，整数字段判定 `:56`，两个正则 `:59`–`:60`，判定 `:73`–`:74`）。`-0`、`1e3`、`10%`、`1,000`、`1.234` 为 `invalid`；`" 01210000 "` 合法，规范值 1,210,000.00；年数 `02` 合法。
- 整数字段提示 `sfc.issue.whole`，中英逐字照 `swr.issue.whole`（`sales-with-right-of-return-labels.ts:38`，`-labels-en.ts:33`）；`inputMode` 照 `packages/web/src/contract-costs/contract-costs-inputs.tsx:45`（年数 `numeric`，其余 `decimal`）。
- **字段错误用例**：

| # | 改动（其余同样例） | 结果 |
| --- | --- | --- |
| n1 | 合同对价清空 | `required`（✦ 点名“合同对价”） |
| n2 | 间隔年数填三个空格 | `required` |
| n3 | 间隔年数 = `2.5` | `invalid`（整数字段带小数点；提示 `sfc.issue.whole`） |
| n4 | 合同对价 = `0` | `out_of_range`（下限 0.01） |
| n5 | 折现率 = `30.01` | `out_of_range` |
| n6 | 折现率 = `-0` | `invalid` |
| n7 | 合同对价 = `1e3` | `invalid` |
| n8 | 折现率 = `10%` | `invalid` |
| n9 | 间隔年数 = `11` | `out_of_range` |
| n10 | 间隔年数 = `0` | `out_of_range`（下限 1） |
| n11 | 合同对价 = 21 个 `1` | `invalid`（超过 20 字符） |
| n12 | 合同对价 = `1.234` | `invalid`（3 位小数） |
| n13 | 付款方式 = `other`（只经 HTTP） | `invalid` |
| n14 | 付款方式 = 空串（只经 HTTP） | `required` |

- 合法边界：K = 0.01 与 9,999,999.99、n = 1 与 10、r = 0、30、`30.00`、`0.5` 都合法；K = `10000000` 为 `out_of_range`，K = `1,000` 与付款方式 `" deferred "`（不 trim，逐字匹配）为 `invalid`（复算脚本逐条断言）。

### 计算

金额以分的 bigint 计算，折现率以万分之一的 bigint 计，年数为 bigint；交易价格、融资成分与逐年期初、期末余额保持精确分数；每个显示值只在显示时舍入一次（半分远离零，复用 `packages/core/src/contracts/exact-decimal.ts:5` 的 `roundedUnits` 与 `:14` 的 `fixed`）。

1. 简化处理：n ≤ 1 为 `applied`，否则 `notApplied`（界限 1 年只在 `-calc.ts` 定义一次）。
2. 交易价格：`applied` 时 P = K；否则延期收款 P = K ÷ (1 + r)ⁿ，预收款 P = K × (1 + r)ⁿ（精确分数）。
3. 融资成分 F = |K − P|（延期收款为 K − P，预收款为 P − K）。
4. 逐年明细（只在 `notApplied` 时有，n 行）：第 1 年期初 B₀ = P（延期）或 K（预收）；B_t = B₀ × (1 + r)ᵗ；第 t 年利息（精确）= B_{t−1} × r。末年期末 B_n 恰为 K（延期）或 P（预收），利息合计（精确）= F。
5. **表 2 的显示**：每个期初、期末余额由精确值舍入一次，**显示的利息 = 显示的期末 − 显示的期初**。这照 FA-14 / FA-15 / FA-38 的写法：`packages/core/src/contracts/lease-liability-calc.ts:76`、`debt-investment-calc.ts:62`、`lessor-lease-calc.ts:73`，说明文字照 `packages/web/src/lease/lease-liability-labels.ts:54`–`:55`。这样做的结果：
   - 每行“期初 + 利息 = 期末”对显示值恒成立；
   - 利息列相加 = 末年期末 − 首年期初，误差不逐年累积，末年不倒挤；
   - 显示的利息与“精确利息单独舍入”至多差 0.01，且恒 ≥ 0，因为余额递增而舍入单调（见 r1、e）；
   - 利息列相加与合计（F 舍入）只在延期收款且 P 恰含半分时差 0.01（见 r2），表 1“交易价格 + 融资成分”与合同对价也只在这时差 0.01。预收款时两处恒相等。
6. 论断 `price`：P < K 为 `below`，P = K 为 `equal`，P > K 为 `above`（精确比较）。

- **为什么不按“精确利息单独舍入”显示**：那样每行“期初 + 利息 = 期末”与利息列相加都会出现误差。复算第一稿按此写法，随机段利息列与合计相差 ±0.02、±0.03，舍入脚注的“相差 0.01”就不成立。
- **表 2 下的说明** `sfc.scheduleNote`（只在表 2 显示时出现）：“每年期初、期末余额由精确值舍入到分，利息 = 期末 − 期初；误差不逐年累积，最后一年不倒挤。” / “Each opening and closing balance is rounded from its exact value and interest = closing − opening, so rounding does not build up and the last year needs no adjustment.”
- **整组规则：无**。4 个字段各自有效即可计算：n ≥ 1、r ≥ 0、K > 0 已由字段范围保证，没有跨字段的约束。所以 ✦ **从不返回 `invalid`**，本页没有 `sfc.rule.*` 文案，也没有 `-rules` 测试文件。
  - 注册项写 `refusal: () => undefined`，照 FA-25 借款费用的“there is no refusal, only field problems”（`packages/core/src/application/ai-interpret-scopes/borrowing-costs.ts:90`、`:96`）。
  - `sfc.outOfScope` 仍须定义：共享骨架的 `BlockedKey` 类型要求它（`packages/web/src/management/calculator-results.tsx:18`–`:21`），但只在 `rules` 有值时显示（`:49`），本页 `rules` 恒为 undefined，所以它不会出现。中英逐字照 `swr.outOfScope`（`sales-with-right-of-return-labels.ts:32`、`-labels-en.ts:27`）。
  - 这是 `CalculatorResults` 页面中第一个没有整组规则的：`a4c10d45` 上用骨架的 21 个页面都有 `.rule.` 文案。
- **负数**：没有。

### 样例 FA-48

题面（`core/src/textbook/fa48-significant-financing.ts` 的 `story`）：甲公司 20×1 年 1 月 1 日向乙公司销售一台大型设备，当日交付，乙公司取得设备控制权；合同约定乙公司于 20×2 年 12 月 31 日一次支付价款 1,210,000 元。该合同只有交付设备一项履约义务。甲公司与乙公司在合同开始日单独进行融资交易时适用的年折现率为 10%。（金额均不含增值税；自编，仿教材例题风格。）

输入：T 延期收款；K 1,210,000；n 2；r 10。

**表 1**（标题“交易价格” / “Transaction price”；列头 项目 / 金额；英文 Item / Amount）：

| 项目 | 金额 |
| --- | --- |
| 合同对价 | 1,210,000.00 |
| **交易价格** | **1,000,000.00** |
| 融资成分 | 210,000.00 |

- 英文行名依次为 Contract consideration；Transaction price；Financing component。第 2 行加粗。

**表 2**（标题“实际利率法逐年明细” / “Effective interest by year”；只在 `notApplied` 时显示）：

| 年度 | 期初摊余成本 | 利息收入 | 期末摊余成本 |
| --- | --- | --- | --- |
| 第 1 年 | 1,000,000.00 | 100,000.00 | 1,100,000.00 |
| 第 2 年 | 1,100,000.00 | 110,000.00 | 1,210,000.00 |
| **合计** | | **210,000.00** | |

- 列头：延期收款为 年度 / 期初摊余成本 / 利息收入 / 期末摊余成本（Year / Opening amortised cost / Interest income / Closing amortised cost）；预收款为 年度 / 期初合同负债 / 利息费用 / 期末合同负债（Year / Opening contract liability / Interest expense / Closing contract liability）。行名“第 t 年” / “Year t”；合计行“合计” / “Total”，只显示利息列。
- 论断：`expedient = notApplied`（n 2 > 1）；`price = below`（P 1,000,000 < K 1,210,000）。

### 对照用例

只改所列字段，其余同样例；**每个用例由复算脚本逐值断言所列显示值与两个论断，并断言精确恒等式**：融资成分 = |合同对价 − 交易价格|；利息合计 = 融资成分；末年期末 = K（延期）或 P（预收）；首年期初 = P 或 K；每年利息 = 期初 × r，期末 = 期初 + 利息，下年期初 = 上年期末；显示利息非负。全部逐年明细见复算输出。下表列表 1、首末年与论断：

| # | 改动 | 交易价格 | 融资成分 | 第 1 年利息 | 末年期末 | 论断 |
| --- | --- | --- | --- | --- | --- | --- |
| 样例 | — | 1,000,000.00 | 210,000.00 | 100,000.00 | 1,210,000.00 | `notApplied` / `below` |
| a | 预收款，K 1,000,000 | 1,210,000.00 | 210,000.00 | 100,000.00 | 1,210,000.00 | `notApplied` / `above` |
| b | n 1 | 1,210,000.00 | 0.00 | — | — | `applied` / `equal` |
| b′ | 预收款，K 1,000,000，n 1 | 1,000,000.00 | 0.00 | — | — | `applied` / `equal` |
| c | r 0 | 1,210,000.00 | 0.00 | 0.00 | 1,210,000.00 | `notApplied` / `equal` |
| c′ | 预收款，K 1,000,000，r 0 | 1,000,000.00 | 0.00 | 0.00 | 1,000,000.00 | `notApplied` / `equal` |
| d | K 1,000,000，n 3，r 6 | 839,619.28 | 160,380.72 | 50,377.16 | 1,000,000.00 | `notApplied` / `below` |
| d′ | 预收款，K 1,000,000，n 3，r 6 | 1,191,016.00 | 191,016.00 | 60,000.00 | 1,191,016.00 | `notApplied` / `above` |
| e | K 1,000,000，n 10 | 385,543.29 | 614,456.71 | 38,554.33 | 1,000,000.00 | `notApplied` / `below` |
| r1 | K 1,000,000，r 12 | 797,193.88 | 202,806.12 | 95,663.26 | 1,000,000.00 | `notApplied` / `below` |
| r2 | K 81.92，r 2.4 | 78.13 | 3.80 | 1.87 | 81.92 | `notApplied` / `below` |
| r3 | K 0.01，n 10，r 30 | 0.00 | 0.01 | 0.00 | 0.01 | `notApplied` / `below` |
| w | 预收款，K 9,999,999.99，n 10，r 30 | 137,858,491.71 | 127,858,491.72 | 3,000,000.00 | 137,858,491.71 | `notApplied` / `above` |
| w′ | K 9,999,999.99，n 10，r 30 | 725,381.50 | 9,274,618.49 | 217,614.45 | 9,999,999.99 | `notApplied` / `below` |

- **样例、a、b、b′、c、c′** 是 6 个可达组合（付款方式 × `expedient` × `price`）的见证；`applied` 时只有 `equal`，延期收款不会 `above`，预收款不会 `below`。
- **a**：与样例同一组数字反过来：收款 1,000,000，两年后合同负债 1,210,000，表 2 与样例逐行相同，列头换为合同负债与利息费用。
- **b**：表 2 不显示，`sfc.scheduleNote` 也不显示；**c**：r = 0 时仍列明细（利息都为 0.00），`price = equal`。
- **d**（不能整除）：P 精确 839,619.2830…，表 2 为 839,619.28 / 50,377.16 / 889,996.44；889,996.44 / 53,399.79 / 943,396.23；943,396.23 / 56,603.77 / 1,000,000.00，利息合计 160,380.72，与逐行相加一致。**d′**：利息 60,000.00、63,600.00、67,416.00。
- **e**（n = 10）：第 6 年显示利息 62,092.14（精确 62,092.132… 单独舍入为 62,092.13），第 7 年 68,301.34（精确 68,301.345… 单独舍入为 68,301.35）：显示利息由余额之差得出，与单独舍入各差 0.01，相加仍等于合计 614,456.71。
- **舍入见证**：
  - **r1**：第 1 年精确利息 95,663.265… 单独舍入为 95,663.27，但期末精确 892,857.142… 显示 892,857.14、期初显示 797,193.88，显示利息取二者之差 95,663.26；两行 95,663.26 + 107,142.86 = 202,806.12 = 合计。
  - **r2**：交易价格精确 78.125 显示 78.13，融资成分精确 3.795 显示 3.80。表 1 相加 81.93，与合同对价 81.92 相差 0.01；表 2 利息 1.87 + 1.92 = 3.79，与合计 3.80 相差 0.01。两处都由舍入脚注说明。
  - **r3**：交易价格精确 0.0026… 显示 0.00，`price` 仍按精确值为 `below`；第 8 年显示利息 0.01，其余各年 0.00，相加 0.01 = 合计。
- **w / w′**：最宽值，见“宽度”。

### 宽度（390 px 通用规则，D1343 / D1344）

- **通用规则**（`design/tasks/S84.md:113`–`:114`）：390 px 下，**样例在中文与英文下，两张表都不得横向滚动**；**只有极值输入 w 允许表格在 `scroll-hint` 容器内横向滚动，页面本身不得溢出**；列头可在词间换行，值单元格 `nowrap`。写法照 FA-47 的 `packages/web/src/contract-costs/contract-costs.css`（值单元格 `nowrap` `:62`，项目列 8rem `:70`），每张表各在自己的 `.card.grid-wrap.scroll-hint` 中。
- 表 1 为 2 列，项目列 8rem。**表 2 为 4 列**（年度 + 3 个金额列），年度列**不设 8rem**，按内容取宽（“第 10 年” / “Year 10”），否则样例必然横向滚动；这是本项对 FA-47 写法的唯一改动，PR 中写明。
- 样例最宽值 12 字符（`1,000,000.00`、`1,210,000.00`）；w 最宽 14 字符（`137,858,491.71`、`106,044,993.62`）。最长英文列头 “Closing contract liability”，最长英文行名 “Contract consideration”。
- **风险**：表 2 样例行 3 个 12 字符金额加年度列，按 D1344 的估算基础（约 6.8 px / 字符加 16 px 内边距）约 353 px，390 px 视口下卡片内宽约 356 px，**余量很小**。
  - **首次推送前在 TL 授予的窗口内按 CI 字体量测**（S85 回顾行动项 3，`design/tasks/S85.md:104`）：临时把 `"Noto Sans SC"` 加到 `packages/web/src/theme/tokens.css:8` 的 `--font-sans` 最前，并以 `ERP_E2E_BROWSER_CHANNEL=chrome` 跑；量完即还原，**不提交**。
  - PR 写出量测的提交号、本地量得的两张表宽度（样例中英、a 中英、w 中英）与 CI 结果。
- **样例或 a 在任一字体下有表格横向滚动，即停下报 TL/PO**。不得预先压缩内边距、缩短列头或去掉期初列（D1350、D1359 都是个案批准，见头部“先例只说明做法”）。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/significant-financing-claims.ts`） |
| --- | --- | --- |
| `expedient` | `applied` / `notApplied` | n ≤ 1 为 `applied`，否则 `notApplied` |
| `price` | `below` / `equal` / `above` | 交易价格 P 与合同对价 K 精确比较 |

随机段计数（4,000 组，种子 98）：
- 延期收款 × `applied` × `equal` 394；× `notApplied` × `below` 1,442；× `notApplied` × `equal` 149。
- 预收款 × `applied` × `equal` 361；× `notApplied` × `above` 1,505；× `notApplied` × `equal` 149。
- 显示差：表 1“交易价格 + 融资成分 − 合同对价”（预收款为“合同对价 + 融资成分 − 交易价格”）4,000 组都为 0；有明细的 3,245 组“利息列相加 − 合计”都为 0。
- 显示利息与“精确利息单独舍入”之差：−0.01 有 1,858 行、0 有 15,855 行、+0.01 有 1,828 行。
- 最宽值 13 字符，宽度越界 0 组。
- 随机段只证明可达取值与界值；半分进位的见证由 r2 给出。

### 三端措辞

- **说**：本页实际填入的 4 个值（事实句）；第 1 年与末年的利息和期末余额（方法句，只在 `notApplied` 时）；`expedient` 与 `price` 的 Claim 原文；收尾句；教学开关开时的 3 句原理。
- **不说**：本页 `NEVER` 清单（25 项）：
  - 中文：“分录”；“一定”“保证”；“应当”“建议”（不替用户判断折现率）；“可变对价”“退货”“积分”“合同取得成本”（同章其他页）；“增值税”；“坏账”；“租赁”（FA-38）；“债权投资”（FA-15）。
  - 英文：`journal`、`guarantee`、`should`、`recommend`、`variable consideration`、`refund`、`loyalty`、`costs to obtain`、`vat`、`bad debt`、`lease`、`bond`（不分大小写）。
- **禁词检查覆盖回答全文**（S84 回顾行动项 3）：“回答全文”指 ✦ 回答的完整文字——开头句、事实句、方法句、两句论断、收尾句与教学开关开时的原理段，**不是页面全文**。
  - 页面上的禁词检查只覆盖两句论断（页面口径第 5 条的“可变对价”、第 6 条的“增值税”不在其内），**两者分开断言**。
  - 复算脚本对 6 个组合 × 中英 × 回答全文（教学开），在最宽占位与样例值上检查 25 项清单为 0 处。

### Claim 渲染清单

句子在 `core/src/contracts/significant-financing-claim-text.ts`（照 `contract-costs-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama98.py` 的 `EXPEDIENT_TEXT`、`PRICE_TEXT`），实现须逐字一致。占位都取显示值；`{n}` 为年数，`{r}` 为两位小数的折现率（`10.00`）：

| 句 | 中文 | 英文 |
| --- | --- | --- |
| expedient = applied | 间隔 {n} 年，不超过一年：采用简化处理，不考虑重大融资成分，交易价格即合同对价，不列逐年明细。 | An interval of {n} year is a year or less: the financing component is ignored and the price is the consideration. |
| expedient = notApplied | 间隔 {n} 年，超过一年：按年折现率 {r}% 计算重大融资成分，逐年按实际利率法确认利息。 | An interval of {n} years is over a year: the financing component is measured at {r}% by the effective interest method. |
| price = below | 交易价格 {P} 是合同对价 {K} 按 {r}% 折现 {n} 年的现值，低于合同对价：差额 {F} 为未实现融资收益，在 {n} 年内按实际利率法确认为利息收入。 | The price {P} is {K} discounted at {r}% for {n} years, below the consideration: the difference {F} is interest income over the {n} years. |
| price = equal | 交易价格 {P} 等于合同对价 {K}：不确认融资成分。 | The price {P} equals the consideration {K}: no financing component is recognised. |
| price = above | 交易价格 {P} 是合同对价 {K} 按 {r}% 计息 {n} 年后的金额，高于合同对价：差额 {F} 在 {n} 年内按实际利率法确认为利息费用，计入合同负债。 | The price {P} is {K} grown at {r}% for {n} years, above the consideration: the difference {F} is interest expense over the {n} years, added to the contract liability. |

- `applied` 只在 n = 1 时出现，所以英文写单数 “year”；`notApplied` 时 n ≥ 2，写复数。
- **事实句 FACTS**（回答第一句之后）：
  - 中文：“延期收款（先转让商品，后一次收款）：合同对价 {K}，间隔 {n} 年，年折现率 {r}%。”（预收款为“预收款（先一次收款，后转让商品）：…”）
  - 英文：“Deferred payment (goods first, paid later): consideration {K}, interval (years) {n}, rate {r}% a year.”（预收款为 “Advance payment (paid first, goods later): …”）
- **方法句 METHOD**（只在 `notApplied` 时，事实句之后）：
  - 中文：“第 1 年利息收入 {I1}，期末摊余成本 {C1}；第 {n} 年利息收入 {In}，期末摊余成本 {Cn}。”（预收款为“利息费用”“期末合同负债”）
  - 英文：“Year 1: interest income {I1}, amortised cost {C1}; year {n}: interest income {In}, amortised cost {Cn}.”（预收款为 “interest expense”“contract liability”）
- **收尾句**（回答最后一句）：中文“收入按交易价格 {P} 确认；融资成分 {F}。”；英文“Revenue is recognised at the price {P}; the financing component is {F}.”
- 页面顺序：表 1 → 表 2 与 `sfc.scheduleNote`（`applied` 时都不显示）→ `expedient` 句 → `price` 句 → 舍入脚注 → 固定说明（口径 7 条）。
- **舍入脚注**：键 `sfc.rounding`，始终显示，中英逐字照 `swr.rounding`：“各值由精确值分别舍入，同一列相加可能与小计或累计相差 0.01。” / “Each value is rounded from its exact value, so a column may differ from its subtotal or total by 0.01.”（`sales-with-right-of-return-labels.ts:56`、`-labels-en.ts:51`–`:52`）。

### 中英教学段

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 合同中存在重大融资成分的，按假定客户在取得商品控制权时即以现金支付的应付金额（现销价格）确定交易价格。 | With a significant financing component, the price is the cash selling price when control of the goods passes. |
| 2 | 交易价格与合同对价之间的差额，在合同期间内采用实际利率法摊销，确认为利息收入或利息费用。 | The difference between the price and the consideration is spread over the contract by the effective interest method as interest income or expense. |
| 3 | 合同开始日预计客户付款与商品转让的间隔不超过一年的，可以不考虑合同中存在的重大融资成分。 | If payment and transfer are expected to be a year or less apart, the financing component may be ignored. |

### 结果 JSON 与 ✦ `significantFinancing`

- **新范围** `significantFinancing`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `unequalLifeProjects` 块（注释 `:507`，`kind` `:509`）之后、联合收尾 `:512` 之前，注释 `// FAMA-98 (D1364): FA-48's four significant financing inputs; the server swaps in its schema.`（照 `:507`）。回答上限 1200 字符（`:522`）。
- **线上 `input`**：`core/src/contracts/significant-financing-schema.ts`，恰好 4 键（`timing`、`consideration`、`years`、`discountRate`）的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误（n1–n14）→ 400，模型调用 0 次。**没有 200 + `invalid` 的路径**（无整组规则）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 7 键：
  - `transactionPrice`、`financingComponent`：两位小数字符串；
  - `firstYearInterest`、`firstYearClosing`、`lastYearInterest`、`lastYearClosing`：表 2 第 1 年与末年的显示值，`applied` 时为 `null`；
  - `claims`：恰好 2 键 `expedient`、`price`。
  - 4 个输入只在 `input` 中。**不发逐年数组**：上下文大小与 n 无关。
- **演示回答**：`infra/src/demo-ai-significant-financing.ts`，照 `packages/infra/src/demo-ai-contract-costs.ts`：
  - 开头句逐字相同（`:16`–`:19`）；中文句间不加分隔、英文一个空格（拼接 `:37`）；
  - 正文 = 开头句 + 事实句 + 方法句（只在 `notApplied` 时）+ `expedient` Claim + `price` Claim + 收尾句；
  - 教学开关开时追加 `"\n\n" + 原理段`（`:24`–`:25`：“会计原理：” + 3 句 + “本页只计算，不记账。” / “Accounting principles: ” + 3 句 + “ Nothing is posted.”）。
  - 长度（中文 + 原理 / 英文 + 原理）：样例 **518** / **1,097**；a 516 / 1,135；b 370 / 893；c 438 / 1,016。全文见复算输出。
- **D990 结构上界**：6 个组合 × 中英 × 教学开关，每个占位取最宽：合同对价 `9,999,999.99`（12 字符）、算得金额按 14 字符、年数 `10`（2）、折现率 `30.00`（5）。结果：
  - **中文 391 / 中文 + 原理 547 / 英文 759 / 英文 + 原理 1,164**；上限 1200，**余量 36**。
  - 最宽组合：中文为延期收款 / `notApplied` / `below`，英文为预收款 / `notApplied` / `above`。
  - 英文初稿为 1,227，超过 1200，本书已缩短本书自拟的英文事实句、方法句、`notApplied` 句与原理第 1 句，复算脚本按定稿断言。
  - 四个上界写成精确断言；**合法实测最大长度在最终 head 上产出**（S85 回顾行动项 4），在 PR 中与结构上界分列。
  - 措辞、开头句或原理段任何加长都须先重跑复算脚本；英文 + 原理超过 1200 即**停下报 PO**，不截断、不缩短措辞、不放宽上限。
- **D990 登记**：照 FA-47；新文件 `infra/test/support/demo-answer-cases-significant-financing.ts`（含本页 `NEVER` 清单）。搜索起点：样例、a、b、b′、c、c′、d、d′、e、r1、r2、r3、w、w′；断言覆盖 6 个组合。
- **搜索文件**（`demo-answer-search-scopes.ts` 的 `splitSearchScopes`）：**本书不指定文件**。按 S85 回顾行动项 5（`design/tasks/S85.md:106`）：
  - 加入时取**最近两个** D1179 有效样本（`ci.yml` test shards，每个 shard Duration ≤ 360 s），选两次都耗时最少的文件；两样本结论不一致时取两次耗时之和最少者。
  - ② 也加入时，后加入者在先加入者合并后重看样本。
  - 按 D1356，12 s 是**报告线**，不是硬门槛：所进文件加入前后的有效 CI 耗时（run 链接）都写进 PR，超过 12 s 时报 TL，由 TL 决定，不自行搬测试。
  - 不放入 `slower` 或 `slowest`。
- **登记**（只追加，在 `unequalLifeProjects` 之后）：
  - `core/src/contracts/ai-interpret-request.ts`：导入 `:92`、换 schema 注释 `:255`、严格块 `:452`–`:455` 之后，`] as const;`（`:456`）之前；
  - `core/src/application/ai-interpret-scopes/`：`registry.ts`（`:145`、`:379`）、`request-scope.ts`（`:162`）、`calculator-instructions.ts`（`:77`、`:165`）、`contexts.ts`（`:127`）、`index.ts`（`:127`、`:282`）；
  - `core/src/application/index.ts`（`:175`）；`infra/src/demo-ai-interpret.ts`（`:106`、`:259`）；`infra/test/support/demo-answer-cases.ts`（`:84`、`:182`）；`web/src/ai-interpret/interpret-labels-calculators.ts`（`:82`、`:174`、`:265`）；
  - `infra/test/support/demo-answer-search-scopes.ts`：导入 `:197`–`:202` 所在块之后（`} from` `:203`）；论断函数 `:496`–`:500` 之后；用例列表 `:866`–`:878` 之后、`];`（`:879`）之前。
  - contracts 子路径 `significant-financing`、`-claims`、`-schema` 加在 unequal-life-projects 项之后：`packages/core/package.json:251`–`:252`、`packages/core/test/package-exports.test.ts:254`–`:255`、`scripts/check-boundaries-data.mjs:295`–`:296` 与 `:531`–`:532`。
  - `docs/user/ai.md` 在 MA-45 行（`:130`）之后加一行：4 个 `input` 键、没有整组规则、与 FA-21/44/45/46/47 和 FA-38、FA-15 的区别、范围总数。

### 入口、状态与键盘

- **页面** `web/src/significant-financing/SignificantFinancing.tsx`，拆分照 `web/src/contract-costs/`：页面、`-form`、`-inputs`、`-labels`、`-labels-en`、`-result`、`use-`、`.css`。
  - 页面标题“合同中存在的重大融资成分” / “Significant financing component”。
  - 结果区标题 `sfc.results`“计算结果” / “Results”，`id="sfc-results"`（照 `swr.results`，`sales-with-right-of-return-labels.ts:41`、`-labels-en.ts:36`）。
- **✦ 入口**：共享骨架的 `InterpretButton`，在结果区标题旁；`aria-label` “解读重大融资成分” / “Interpret the significant financing component”。
  - 阻断原因顺序 `sfc.pending` → 有结果无原因 → 点名第一个字段（`sfc.fixField` / `sfc.missingField`），由共享 `calculatorBlockedReason` 给出，**不手写 `disabled`**；`sfc.outOfScope` 永不出现（见“计算”）。
  - `sfc.pending`、`outOfScope`、`fixField`、`missingField`、`stale`、`issue.*` 中英逐字照 `swr.*`（`sales-with-right-of-return-labels.ts:31`–`:39`，`-labels-en.ts:26`–`:34`）。
- **让回答过时的入口**：4 个字段任一规范值或有效性变化（含切换付款方式）；切换公司；载入样例或 `?sample=FA-48`；切换语言或教学开关（S59 共用表）。
- **异步事件表**：S59 共用表 a–i 逐行验收。
  - a′ 行：K `1210000` 改为 `1210000.00` 或 `01210000` → 不过时；n `2` 改为 `02` → 不过时；r `10` 改为 `10.00` → 不过时；K 改为 `1,210,000` → 过时（`invalid`）。
  - 合法修改：方向键切到预收款并把 K 改为 1,000,000（a）→ `price` 变 `above`；n 改为 1（b）→ `expedient` 变 `applied`，表 2 消失；r 改为 0（c）→ `price` 变 `equal`。
  - 第 i 行：有回答且面板打开时清空 K：✦ 仍可关闭（点击与 Esc 各一测试），焦点回 ✦，原因点名“合同对价”。
- **Tab 顺序**：付款方式（一个停点）、K、n、r、“载入教学样例 FA-48”、✦。
- **红绿主题**：本页没有负数；颜色只取主题变量；CSS 无字面色值。
- **菜单搜索别名**：不加（nav-search ±0）。
- **导航**：`packages/web/src/app/navigation.ts` 子组 `shell.nav.revenueTax`（`:119`–`:130`）中，`{ to: "/contract-costs" }`（`:126`）之后、`"/deferred-tax"`（`:127`）之前加 `{ to: "/significant-financing" }`。侧栏名 `shell.significantFinancing`：“重大融资成分” / “Significant financing”（`packages/web/src/ui/labels.ts` 中文 `:94`、英文 `:270` 的 `shell.contractCosts` 之后）。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/contract-costs"`（`:123`–`:124`）之后、`:125` 之前加 `"/significant-financing"`；含义“钱币与向右的时间箭头 = 收款与交付相隔、按时间计息”。
  - 路径由实现者设计，**PR 中核对 `icons.tsx` 与 `design/tasks/UI-23-evidence/nav-icons.json` 无相同路径、无相同含义**（钱币、时钟类图标须形状可辨）。
  - `nav-icons.json` 在 contract-costs 项（`:288`–`:291`）之后、deferred-tax（`:292`）之前同步加键。
  - UI-23 映射表在末行（`design/tasks/UI-23-site-and-nav-icons.md:178`，序号 129）之后加序号 130；计数行 `:180` 改为菜单项 113、共 130 项（② 也合并后按实际值）。
  - 16 px 下难辨即停下报 PO。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-96；清空的字段改为 K；另做一次付款方式往返（切到预收款再切回，结果与样例逐值相同）。
- **窄屏**：390 px，中、英各一次，用样例、a、w 与 n3。量测：
  - 表 1 项目列 ≥ 8rem；英文每个单词恰 1 个矩形（最长字段标签 “Contract consideration”，最长列头 “Closing contract liability”）；值单元格 1 个矩形；
  - **样例与 a 中英两张表都无横向滚动；w 只在 `scroll-hint` 容器内横向滚动**；`document.documentElement.scrollWidth ≤ 390`；
  - 单选组两项标签不截断；n3 的阻断原因在 ✦ `title` 与页面说明一致；两句论断、`sfc.scheduleNote` 与舍入脚注不横向溢出。
  - 先在窗口内本地按 Noto Sans SC 量一次，再以 CI 为准；PR 附量测值与提交号。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-fa48-gui.slow.test.ts`（照 `textbook-sample-fa47-gui.slow.test.ts`），**中文 / 红与英文 / 绿各一个用例**：
  1. 生成教学公司，公司页样例目录 FA 节“收入”组的 FA-48 行（FA-47 之后）“打开”；落在 `#/significant-financing`，付款方式为延期收款、3 个数字字段已填，地址里没有 `sample`。
  2. 表 1 三行、表 2 两行与合计行与样例逐值相符；`notApplied`、`below` 的本语言句子；`sfc.scheduleNote` 与舍入脚注可见。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开：面板依次有隐私摘要、“演示 AI”徽标与回答；回答以本语言引用 **1,000,000.00、210,000.00、100,000.00、110,000.00**，含方法句、两句 Claim 原文与收尾句；教学开时有原理段，关时没有；Esc 关闭，焦点回 ✦。
  4. **改变论断**：
     - 付款方式方向键切到预收款、K 改为 `1000000`（a）→ 交易价格 1,210,000.00，`price` 变 `above`，表 2 列头变为合同负债与利息费用；再开 ✦，回答引用 **1,210,000.00** 与“利息费用” / “interest expense”。
     - 再载入样例后 n 改为 `1`（b）→ 表 2 消失，`expedient` 变 `applied`；再开 ✦，回答引用“简化处理” / “a year or less”。
     - 再载入样例后 r 改为 `0`（c）→ `price` 变 `equal`。
  5. **点名字段**：再载入样例后清空 K → 两张表消失，原因点名“合同对价”；补回后 n 改为 `2.5`（n3）→ 原因“先修正“间隔年数”。”，字段下方为整数提示。✦ 在 Tab 序列中，`aria-disabled="true"`，点击与 Enter 都不发 `/ai/interpret`。
  6. 每步 `expectInView` 与 `expectNoOverflow`。
- **FA 走查 GUI 用例**：`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`（`a4c10d45` 上 206 行）。
  - 新增 `infra/test/support/textbook-walkthrough-fa48.ts`（照 `textbook-walkthrough-fa47.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkFa47` 导出（`:57`）之后导出 `walkFa48`。
  - 新建用例 **`walkthrough-fa-13`**，标题 “FA-48, FA-2”，放在 `walkthrough-fa-12`（`:201`–`:206`）之后；把 `fillFa2`（`:205`）移入新用例，`walkthrough-fa-12` 标题改为 “FA-47”（D1134，每个用例远低于 60 s）。
  - 文件头 FAMA-96 说明（`:34`）之后加一行 `// FAMA-98 (D1364): FA-48 opens a thirteenth case before FA-2 (D1134), so FA-47 now ends the twelfth.`；改后约 214 行。文件超过 250 行时照 Backlog 43 的做法拆出第二个文件，停下先报 TL。
  - 步骤（只用键盘）：打开 FA-48 → 核对两张表 → ✦ 回答 → 切预收款、K 改 1,000,000（a）→ 再载入并改 n 1（b）→ 再载入并改 r 0（c）→ 再载入并清空 K。
  - 390 px 矩阵：w 中文 / 绿、w 英文 / 红、样例与 n3 中英各一次。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**：`ai-interpret-fa-s88-significant-financing.test.ts` 与 `-fields.test.ts`（照 FA-47 的 `ai-interpret-fa-s87-contract-costs.test.ts` 与 `-rules.test.ts`，本页没有整组规则，第二个文件只放字段错误与严格 schema）：
  - 样例、a、b、b′、c、c′、d、d′、e、r1、r2、r3、w、w′ 得到完整回答，且只含对应取值的说法；
  - n1–n14 → 400，模型调用 0 次；多键、少键、附带 `result` → 400；
  - 断言任何合法输入都不返回 `invalid`；隐私断言。
- **场景测试**：`infra/test/scenarios/textbook/fa48-significant-financing.test.ts`（照 `fa47-contract-costs.test.ts`）：样例两张表与全部对照用例。

### 检索表与计数（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `a4c10d45` |
| --- | --- | --- | --- |
| T1 / T2 | 见“选题检索” | 没有已有实现 | 5 / 0 / 0；head 上只多出本项文件与文档新行 |
| P3 | `git grep -n -I -e "toHaveLength(92)" -e "样例共 92" -e "92 行" <rev> -- packages docs/user scripts` | 样例数 +1 | PR 逐条回应 |
| P3′ | `git grep -n -I -e "toHaveLength(116)" <rev> -- packages/infra/test` | 范围数 +1 | **19 行**（见 rebase 自查） |
| P4 | `git grep -n -I -e "contract-costs" -e "deferred-tax" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录、导航、图标位置 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "FA-47" -e "FA-37" <rev> -- packages/infra/test` | 顺序串、路由表、分组表、来源表、FA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -E -e "function \w*([Bb]lockedReason\|[Aa]nsweredKey\|Workspace)\b" <rev> -- packages/core/src/contracts/significant-financing* packages/web/src/significant-financing` | 不新增骨架函数 | head 上 0 行，或只命中已在 PR 中逐个说明的 `XxxWorkspace`（只渲染 `CalculatorResults`） |

- **P6 用加宽的正则**（照 `design/tasks/FAMA-97-unequal-life-projects.md:262`）：同时抓 `calculatorBlockedReason` 式的前缀命名与 `XxxWorkspace`。
  - head 上应为 0 行，或只命中已在 PR 中逐个说明的 `XxxWorkspace`。若实现确需一个名为 `XxxWorkspace` 的薄包装，PR 须逐个说明它只渲染 `CalculatorResults`、不含阻断或答案判定（Backlog 49-3，`design/tasks/S88.md:65`）；否则评审判阻塞。

| 计数 | `a4c10d45` | 只有本项合并 | ①② 都合并 | 位置 / 命令 |
| --- | --- | --- | --- | --- |
| 样例 | 92（FA 47） | 93（FA 48） | **94** | `packages/infra/test/http/demo-textbook.test.ts:209` |
| FA 分组数 | 29 | **29** | 29 | `demo-textbook.test.ts:288` `["FA", 47, 29]` → `["FA", 48, 29]` |
| ✦ 范围 | 116 | 117 | **118** | `git --no-pager grep -c "kind: z.literal(" <rev> -- packages/core/src/contracts/ai-interpret.ts` |
| 导航 | 112 | 113 | **114** | `git --no-pager grep -c "{ to: " <rev> -- packages/web/src/app/navigation.ts` |
| 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"FA-48"` 加在 `"MA-45"`（`:289`）之后、`"FA-37"`（`:290`）之前；② 的 MA-46 排在 FA-48 之后。顺序串 `demo-textbook.test.ts:75` 由 “… FA-47 MA-45 FA-37” 改为 “… FA-47 MA-45 FA-48 FA-37”（② 也合并后 “… FA-47 MA-45 FA-48 MA-46 FA-37”）。
  - `references` 写 `{ book: "cpa-kuaiji", chapters: ["收入"] }`（同 FA-47），加入已有组“收入”，排在 FA-47 之后：分组表 `demo-textbook.test.ts:239` 改为 `["FA", "收入", ["FA-21", "FA-44", "FA-45", "FA-46", "FA-47", "FA-48"]]`；组名与位置以 `textbookSampleGroups` 实际输出为准，不符停下报 PO。
  - 路由表（`demo-textbook.test.ts:192`–`:193`，`];` `:194`）末行之后加 `["FA-48", "/significant-financing"]`；来源表（`:527`–`:529`）末行之后加 `["FA-48", "/significant-financing", "/significant", "FAMA-98"]`（第三列取路由首段，照 FA-47 行）。
  - 路由联合 `catalogue.ts` 在联合末项（`:174`，注释 `:173`）之后加 `"/significant-financing"`（分号移到新末项），注释 `// FAMA-98 (D1364): FA-48 joins group 收入 after FA-47.`；`packages/core/src/contracts/demo-textbook.ts` 的路由枚举在 FA-47 项（注释 `:174`、`"/contract-costs"` `:175`）之后、MA-34 注释（`:176`）之前插入，注释同上。
  - **`catalogue-fa.ts` 只本项改**：样例导入在 fa47（`:50`）之后、fa37（`:51`）之前，figures 导入在 fa47（`:89`）之后，条目在 FA-47 条目（`:330`–`:335`）之后、FA-37 条目（`:336` 起）之前；`textbook/index.ts` 在 FA-47 块（`:936`–`:955`）之后、`:956` 之前。
  - `packages/web/src/app/routes.ts`（`/contract-costs` `:69` 之后）、`lazy-pages.ts`（ContractCosts `:213` 所在块之后）、`packages/web/test/App.test.tsx`（导航序列 `:524`–`:525` 之后）、`packages/web/test/app-route-table-baseline.ts`（路由块 `:258`–`:265` 之后，注释 `// FAMA-98 (D1364): appended after unequal-life-projects.`；导航块 `:961`–`:962` 之后）。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateSignificantFinancing(" -e "significantFinancingClaims(" <head> -- packages/web/src packages/core/src/contracts/significant-financing*` 及输出：页面结果所有者只调用一次计算函数；`significantFinancingClaims(` 在 `packages/web/src` 中 0 处。

## AI 能力在界面上的体现

逐项为验收标准（S88 “✦ AI 在界面上的体现”，`design/tasks/S88.md:26`–`:38`）：

1. **入口**：侧栏“财务会计专题” → “收入、所得税与坏账” → “重大融资成分”（合同成本之后、递延所得税之前），结果区标题“计算结果”旁的“✦ 解读重大融资成分”。公司页样例目录 FA-48 行可直达（`?sample=FA-48`）。（验收 #9）
2. **阻断时可聚焦、可读原因**：4 个字段都有效时可按；本页没有整组规则，所以阻断原因只有字段问题，点名第一个出问题的字段（D1280 ②）。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面说明（E2E 步骤 5；验收 #7）。
3. **隐私摘要**：面板顶部“发送给 AI：… / 不发送：…”，与 ✦ 披露的 `summary` 中英逐字同步（D1358 的写法）。
   - 本页 `summary`：“发送给 AI：发送所选付款方式、合同对价、间隔年数与折现率，以及本页计算结果” / “Sent to AI: the payment timing, contract consideration, interval in years and discount rate, and this page's results”。
   - “不发送”照 FA-47：公司名称、科目余额、凭证、台账数据与样例编号。（验收 #5、#9）
4. **演示 AI 标记与回答**：“演示 AI”徽标；回答先念实际填的 4 个值，再给方法句（有明细时）、简化处理句、交易价格句与收尾句（样例全文见复算输出）；教学开关开时追加 3 句原理，关时不显示。
5. **服务端**：按输入重算，只回白名单 7 键；字段错误 400，模型调用 0 次；任何合法输入都不返回 `invalid`；回答中的数值与页面逐项一致，禁词检查覆盖回答全文。（验收 #4、#5、#6）
6. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `significant-financing-claim-text.ts` 的同一组句子（规则 31），判定只在 `-claims.ts`。

## 可读性

**可读性是评审项**（S87 起的规则；D1343 / D1346 的写法）：评审者逐字对照本书检查以下各项（中英各一遍），**并查看最终 head 上的截图（中文 / 红、英文 / 绿）**；不一致即为评审意见，不是 nit：字段标签、组名与单选项、两张表的标题、行名与列头（两种付款方式各一遍）、论断句、`sfc.scheduleNote`、舍入脚注与口径 7 条。

### 界面可读性（验收 #16）

1. **不截断**：以下各项都满足 `scrollWidth ≤ clientWidth + 1`：页面标题、两个字段组标题、单选组图例与两项、3 个字段标签、两张表的标题、列头与行名、论断句、`sfc.scheduleNote`、脚注、阻断说明、样例按钮、✦。390 px 下页面不溢出；**样例与 a 中英两张表无横向滚动，只有 w 在 `scroll-hint` 容器内滚动**。
2. **在视口内**：1440 × 900 下，面板标题、✦、表 2 合计行用 `expectInView` 断言；样例与 a 各一次。
3. **中英、红绿**：四种组合各一张截图（样例，面板打开），另附 a、b、n3 各一张；**全部在最终 head 上拍**；PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/significant-financing` 为 0 行。
4. **答案长度**：结构上界英文 + 原理 1,164 ≤ 1200（余量 36）；合法实测最大值在最终 head 上产出。
5. **键盘**：Tab 依次到达付款方式、3 个字段、样例按钮、✦；方向键切换付款方式；Esc 后焦点回 ✦。
6. **行名逐字一致**：两张表中英行名与列头与“样例 FA-48”逐字一致，预收款列头写“期初合同负债 / 利息费用 / 期末合同负债”；组件测试逐行断言。
7. **文案出处**：PR 列出每个中英标签所在 `-labels.ts` / `-labels-en.ts` 的 `path:line`（`sfc.*` 与 `shell.significantFinancing`）。

### 代码可读性（验收 #17）

照 FAMA-96“代码可读性”：
- 函数 ≤ 80 行、嵌套 ≤ 3 层；新文件 ≤ 250 行（figures 另立 `figures-fa48.ts`）；计算、论断、句子、字段、schema 分文件。
- **测试文件 ≤ 250 行**，按 FA-47 实测预计超 200 行的开工即拆；注释行 ≤ 100 列。
- 共享骨架只导入（P6 为 0 行，或只命中已在 PR 中逐个说明的 `XxxWorkspace`）；舍入与格式化复用 `roundedUnits`、`fixed`、`hundredths`（`packages/core/src/contracts/job-costing-field-rule.ts:6`）。
- 命名前缀 `significantFinancing` / `SignificantFinancing`，文件 `significant-financing*`，键 `sfc.`，id `sfc-`。
- 常量只定义一次（1 年的简化处理界限与 30.00% 的折现率上限只在本页契约中定义）。
- 论断只用 bigint / 精确分数：PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round|Math\.pow|\*\*|Number\(" <head> -- packages/core/src/contracts/significant-financing*` 为 0 行（幂用 bigint 逐次相乘）。
- 热点文件只追加。

## 冲突域

- **专属文件**：
  - 页面 `web/src/significant-financing/`；
  - 契约 `core/src/contracts/significant-financing*.ts`（主文件、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；
  - 应用层 `core/src/application/significant-financing.ts` 与 `ai-interpret-scopes/significant-financing.ts`；
  - 演示 `infra/src/demo-ai-significant-financing.ts`；标签 `web/src/ai-interpret/interpret-labels-significant-financing.ts`；
  - 样例 `core/src/textbook/fa48-significant-financing.ts`、`-contrasts.ts`、`figures-fa48.ts`；
  - 各测试与支持文件（`*significant-financing*`、`*fa48*`）。
- **共用文件**（只追加，与 ② 同一批）：
  - 上文“登记”“目录位置与分组”“导航”“菜单图标”各条；
  - `scripts/test-shard-weights.json` 末尾（`a4c10d45` 上最后一键 `packages/web/test/unequal-life-projects-inputs.test.tsx` `:1521` 之后；D821）。
  - 用户文档：`docs/user/teaching-samples.md` 计数行（`:119`–`:120` 之后加 FA-48 行）、目录行数说明（`:148`–`:149`）、表格末行（`:246`–`:247`）之后；`docs/user/ui-guide.md:252`–`:253` 之后；`docs/user/ai.md:130` 之后。
  - `docs/user/ledger.md` 在“合同取得成本与合同履约成本（FA-47，S87）”节（`:441`–`:451`）之后、`## 成本结转过账`（`:452`）之前加 `## 合同中存在的重大融资成分（FA-48，S88）`，写入口、输入、简化处理、教学样例与对照（a、b、c、d），并写与 FA-21/44/45/46/47、FA-38 出租人租赁、FA-15 债权投资（`:126` 节）的区别。逐行检查句末不被截断。
- **与 S88 ② 并行**：两项导航不在同一子组、图标插入点不同、走查文件不同；`catalogue-fa.ts` 只本项改、`catalogue-ma.ts` 只 ② 改；都不加迁移。共用文件只有追加冲突，**后合并者 rebase**：保持登记顺序 `unequalLifeProjects` → `significantFinancing` → `capitalStructure`，目录顺序 “… FA-47 MA-45 FA-48 MA-46 FA-37”。
- **与 S88 ③ 并行**：Backlog 49 修 FA-47 的 `ccs.scope.rounding` 等注释、文案与证据，不碰本项目录；本项不照 FA-47 的旧措辞（见“口径”）。`test-shard-weights.json` 各自追加，后合并者 rebase。
- **rebase 自查清单**（S84 回顾行动项 1、6，`design/tasks/S84.md:180`）：PR 正文“rebase 自查”一节逐条写结果。
  1. **接缝逐文件对比**：解决冲突后，对每个共用文件跑 `git diff <新 base> -- <文件>`，检查本项与对方追加块相接处没有丢行（`}`、`],`、`];`、`},`、注释行）、没有重复行。高危接缝：`demo-answer-search-scopes.ts` 的导入、论断函数、用例列表与 `splitSearchScopes`，`ai-interpret.ts` 与 `ai-interpret-request.ts` 的 schema 块，`check-boundaries-data.mjs` 两处，`test-shard-weights.json` 末尾的逗号。
  2. **计数不信 git 的静默合并**：①② 都会把 116 改为 117，git 会静默合并成 117。**后合并者**在 rebase 后跑 `git grep -n -e "toHaveLength(" -e "th interpret scope" -e "样例共" -e "行样例目录" -e "菜单项" <head> -- packages docs/user design/tasks/UI-23-site-and-nav-icons.md`，逐条按实际值改写（①② 都合并后范围 118、样例 94、导航 114）。
  3. **`toHaveLength(116)` 19 处**（都在 `packages/infra/test/http/`，文件名前缀 `ai-interpret-`）：
     - FA：`fa-s77-lessor-lease.test.ts:114`、`fa-s79-business-combination.test.ts:118`、`fa-s80-fair-value-measurement.test.ts:123`、`fa-s81-defined-benefit-plan.test.ts:128`、`fa-s82-equity-method-transition.test.ts:115`、`fa-s83-sale-leaseback.test.ts:44`、`fa-s84-variable-consideration.test.ts:47`、`fa-s85-customer-loyalty-points.test.ts:50`、`fa-s86-sales-with-right-of-return.test.ts:51`、`fa-s87-contract-costs.test.ts:52`；
     - MA：`ma-s78-lease-or-buy.test.ts:106`、`ma-s78-option-valuation.test.ts:116`、`ma-s79-short-term-financing.test.ts:108`、`ma-s79-sustainable-growth.test.ts:101`、`ma-s80-portfolio-risk.test.ts:100`、`ma-s81-convertible-bond.test.ts:112`、`ma-s82-project-sensitivity.test.ts:128`、`ma-s83-managerial-statement-analysis.test.ts:123`、`ma-s87-unequal-life-projects.test.ts:51`。
     - 改为实际值：只有本项为 117，①② 都合并为 118。
  4. **带序号或 “right after” 的已有标题与注释**：开工时 `git grep -n -e "th interpret scope" -e "right after contractCosts" -e "right after FA-47" <rev> -- packages` 逐条核对仍成立，不改（如 `ai-interpret-ma-s87-unequal-life-projects.test.ts:49` “unequalLifeProjects is the 116th … right after contractCosts”）。
  5. **本项新写**：
     - HTTP 标题 “significantFinancing is the 117th interpret scope, right after unequalLifeProjects”，断言 `kinds[116]`、`kinds[115]`。② 排在本项之后：② 先合并时本项序号不变，② 的测试写 “right after significantFinancing”。
     - core 测试 `significant-financing-interpret.test.ts` 标题写 “right after unequalLifeProjects”（照 `packages/core/test/application/unequal-life-projects-interpret.test.ts:188`）。
     - E2E 文件头写 “in FA's group 收入 right after FA-47”；FA 走查的 fa-12 标题与文件头一行按“FA 走查 GUI 用例”同步。
  6. **计数行**：`demo-textbook.test.ts:209`、`:239`、`:288`；`teaching-samples.md` 新计数行；UI-23 计数行 `:180`。
- **不改**：FA-21、FA-44、FA-45、FA-46、FA-47、FA-38、FA-15 页面与契约；`web/src/ai-interpret/` 共用代码（除追加登记）；`management/calculator-results.tsx` 与 `calculator-page.ts`；`theme/tokens.css`（量测改动不提交）；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例两张表与全部对照用例逐值相符；随机性质测试（固定种子）断言精确恒等式、显示行“期初 + 利息 = 期末”、利息非负、显示差至多 0.01、宽度在界内 | 契约单测 |
| 2 | **字段**：n1–n14 与合法、越界边界；先 trim 再查长度；付款方式逐字匹配；整数字段提示 `sfc.issue.whole`；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `-claims.ts`，精确值；6 个可达组合各有见证；n = 1 / 2（b 与样例）、r = 0（c）、r3（显示 0.00 仍为 `below`）边界正确；任何合法输入都不产生 `invalid` | 契约单测 |
| 4 | **三端措辞**：只含“说”；**禁词检查覆盖回答全文，页面论断检查只覆盖论断句，两者分开断言**；Claim 清单、方法句、事实句、收尾句、`sfc.scheduleNote` 与脚注中英逐字同本书与复算脚本 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后 117 项（①② 都合并后 118），P3′ 19 行同步；严格 4 键；字段错误 → 400，模型调用 0 次；`result` 白名单 7 键（`applied` 时 4 个年度键为 `null`）；隐私断言；隐私摘要与 `summary` 逐字同步 | HTTP 测试、组件测试 |
| 6 | **D990**：6 个组合；四个上界精确断言（391 / 547 / 759 / 1,164）；合法实测最大长度在最终 head 上产出并分列；搜索文件按最近两个 D1179 有效样本选，PR 写出加入前后 CI 耗时，超 12 s 报 TL | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序与单选组方向键；2 个 `decimal`、1 个 `numeric`；✦ 阻断顺序由共享骨架给出，无手写 `disabled`；P6（加宽正则）为 0 行，或只命中已在 PR 中逐个说明的 `XxxWorkspace` | 组件测试、PR 正文 |
| 8 | **换公司重置**：共享骨架内的 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ 入口与 AI 解读**（“AI 能力在界面上的体现”1–6）：<br>• 可见 ✦（Tab 可达、Enter 打开）；隐私摘要、演示 AI 徽标、回答、教学原理段随开关出现与消失；<br>• 样例回答引用 1,000,000.00、210,000.00、100,000.00、110,000.00；<br>• 步骤 4 改输入后论断与回答随之变化；步骤 5 阻断可见；<br>• 中文 / 红、英文 / 绿两个教学样例 E2E 用例全部通过 | CI 链接 |
| 10 | **教材共享面**：样例、分组、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；T1/T2、P3–P6 逐条回应；rebase 自查清单 6 条逐条核对 | 契约测试、PR 正文 |
| 11 | **导航、图标**：子组新增一项；图标在 `icons.tsx` 与 `nav-icons.json` 一致且不重复（UI-23 t1）；nav-search ±0 | App 测试、UI-23 测试 |
| 12 | **FA 走查 GUI 用例**：`walkthrough-fa-13` 步骤与 390 px 矩阵在 CI 通过；单个用例 < 60 s；文件 ≤ 250 行 | CI 链接 |
| 13 | **390 px 通用规则**（D1343 / D1344）与 D1253 自查：样例与 a 中英两张表无横向滚动，w 只在 `scroll-hint` 内滚动、页面不溢出；首次推送前在窗口内按 Noto Sans SC 量测，附量测提交号与 CI 量测值；未经 TL 批准不改内边距 | PR 正文、CI 链接 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算）；FA-21、FA-44、FA-45、FA-46、FA-47 路由 ±0 | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、d、e、r1、r2、r3、w、n3；“重大融资成分”“交易价格”“未实现融资收益”“摊余成本”“合同负债”说法与教材一致；与同章收入页、FA-38 出租人租赁、FA-15 债权投资不混淆；舍入差能从口径第 7 条、`sfc.scheduleNote` 与脚注理解；侧栏新图标浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 7 条**；评审者逐字对照本书并查看最终 head 上的中文 / 红、英文 / 绿截图（评审项） | 慢测、组件测试、PR 截图、评审 |
| 17 | **代码可读性**；测试文件 ≤ 250 行；注释行 ≤ 100 列 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②）；PR 首次推送即带“## AC / DoD”与“rebase 自查” | PR 正文 |

## 性能·预算

- **性能**：纯计算，至多 10 次 bigint 乘法；解读请求服务端 < 50 ms（不含 AI）。
- **预算**（D1324，`design/tasks/S88.md:42`）：首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变。其余额度同 FA-47（FAMA-96“性能·预算”）；共享骨架按 `copyPerImporter` 复制进本页 route，已含在 route 额度内。

  | 项 | 预算 |
  | --- | --- |
  | 首屏 gzip / 原始 | ≤ +200 B / ≤ +600 B |
  | route `SignificantFinancing.tsx` | ≤ +49,152 B |
  | chunk | ≤ +10,240 B |
  | `assets/SignificantFinancing.css` | ≤ +700 B |
  | `Companies.tsx`（route、chunk） | ≤ +32 B |
  | `interpret-panel.tsx`（route、chunk） | ≤ +450 B（超出报 TL） |
  | FA-21、FA-44、FA-45、FA-46、FA-47 路由、nav-search、其余 | ±0 |

- **预算串**：

  ```text
  --first-screen +200 --first-screen-raw +600 --route src/significant-financing/SignificantFinancing.tsx=+49152 --chunk src/significant-financing/SignificantFinancing.tsx=+10240 --chunk assets/SignificantFinancing.css=+700 --route src/companies/Companies.tsx=+32 --chunk src/companies/Companies.tsx=+32 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  先不带预算跑一次读出准确键，再带预算跑；两次 run 链接贴进 PR。后合并者 rebase 后重跑。**实测超过任一项、已有路由非零或出现未列出的新 chunk，即停下报 PO**（interpret-panel 报 TL）；不缩短文字、不压缩图标来凑预算。
- **基线命令**（开工与提交前；须在 TL 授予的窗口内，Demo 窗口内只跑非 Vitest 项）：`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`；测试用 `npm run test:changed`；新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

- 脚本与输出：[`FAMA-98-evidence/recompute-fama98.py`](FAMA-98-evidence/recompute-fama98.py) 与 `recompute-fama98.out.txt`，与本书同一 PR 入库。
  - 复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，运行 `python recompute-fama98.py > recompute-fama98.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异。
  - 种子 `random.Random(98)`；末行 `ALL MATCH`；只用标准库与 `fractions`。
- 输出覆盖：
  - 样例两张表；见证 a、b、b′、c、c′、d、d′、e、r1、r2、r3、w、w′ 的论断与所列值（有明细的列出全部逐年行），每个用例断言精确恒等式；6 个组合各有见证；
  - 舍入见证的三种显示差与说明；字段错误 n1–n14 与 14 条边界；样例、a 与 w 的宽度；
  - 随机段 4,000 组的 6 个组合计数、3 种显示差分布、最宽值、宽度越界 0；
  - D990 四格上界、`NEVER` 对回答全文的检查、样例与 a、b、c 的回答长度与全文。
  - 显示值、计数、上界都由 `check()` 锁定。
- 开发者的单测须独立实现，不复制脚本；措辞若改，同步改脚本并重跑。

## 不在范围

- 分期收款或多次付款；多项履约义务；在某一时段内履行的履约义务；
- 可变对价、非现金对价、应付客户对价；
- 折现率的确定（由用户给出）与变更；“重大”与否的判断（用户已判断存在重大融资成分）；简化处理的开关（固定采用）；
- 增值税；生成凭证、过账；
- 租赁准则下的融资租赁（FA-38）；金融工具准则下的债权投资摊余成本（FA-15）；
- FA-21、FA-44、FA-45、FA-46、FA-47、FA-38、FA-15 页面与契约；共享骨架（只导入）；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1364 | FAMA-98 FA-48 合同中存在的重大融资成分：交易价格与实际利率法（S88 ①）（TL 分配编号；题目由 D1363 定，设计由 PO 决定，随本书 PR 评审）：<br>① **范围**：单项履约义务、某一时点转让、一次收款的合同；用户选择延期收款或预收款，填合同对价、间隔年数与年折现率；页面算交易价格、融资成分与逐年实际利率法明细；只计算，不过账；不含增值税；折现率由用户给出；与同章收入页（FA-21/44/45/46/47）、FA-38 出租人租赁、FA-15 债权投资划清界线；路由 `/significant-financing`，✦ 范围 `significantFinancing`，键前缀 `sfc.`，id 前缀 `sfc-`，导航在“收入、所得税与坏账”子组合同成本之后，侧栏名“重大融资成分” / “Significant financing”，图标“钱币与向右的时间箭头”（D1292 ③，路径由实现者设计并核对不重复）；样例 FA-48（延期收款，K 1,210,000、n 2、r 10%；交易价格 1,000,000，融资成分 210,000，第 1 年利息 100,000、期末 1,100,000，第 2 年利息 110,000、期末 1,210,000，`notApplied` / `below`），加入 FA 节已有组“收入”（FA-47 之后），FA 组数仍为 29；只有本项合并时样例 93、范围 117、导航 113，与 S88 ② 都合并后 94 / 118 / 114；不加迁移；<br>② **字段**：4 个，均必填；付款方式二选一（照 FA-43 单选组，默认延期收款，逐字匹配）；合同对价 0.01–9,999,999.99 为不带符号的两位小数；间隔年数 1–10 为整数；折现率 0.00–30.00 为百分数（照 FA-43）；写法照 FA-47；<br>③ **计算**：n ≤ 1 时简化处理（固定采用）；延期收款 P = K ÷ (1 + r)ⁿ、预收款 P = K × (1 + r)ⁿ，F = \|K − P\|；bigint / 精确分数；表 2 每个余额由精确值舍入一次，显示利息 = 期末 − 期初（照 FA-14/15/38，末年不倒挤）；同列显示差至多 0.01（见证 r2），固定脚注逐字照 `swr.rounding`，口径第 7 条逐字照 `swr.scope.rounding`；没有负数；<br>④ **整组规则**：无；✦ 从不返回 `invalid`；`sfc.outOfScope` 只为满足骨架类型而定义；<br>⑤ **论断**：`expedient`（`applied` / `notApplied`）与 `price`（`below` / `equal` / `above`，精确值判定），6 个可达组合各有见证；<br>⑥ **登记顺序** `unequalLifeProjects` → `significantFinancing` → S88 ②；目录顺序 “… FA-47 MA-45 FA-48 MA-46 FA-37”；`catalogue-fa.ts` 只本项改；后合并者 rebase 后逐文件对比接缝、`git grep` 全部计数（含 19 处 `toHaveLength(116)`）按实际值改写；搜索文件按 S85 行动项 5 取最近两个 D1179 有效样本选，12 s 为报告线（D1356），PR 写出加入前后耗时；<br>⑦ **页面**：只用共享骨架（D1349），P6 用加宽正则，`XxxWorkspace` 薄包装须在 PR 中说明只渲染 `CalculatorResults`（Backlog 49-3）；表 1 两列三行、表 2 四列 n 行加合计行（`applied` 时不显示），年度列不设 8rem；390 px 通用规则（D1343 / D1344），首次推送前在窗口内按 Noto Sans SC 量测；样例或 a 滚动即停下报 TL/PO，先例（D1350、D1359）只说明做法，不代替批准；<br>⑧ **D990**：结构上界 中 391 / 中 + 原理 547 / 英 759 / 英 + 原理 1,164，余量 36；禁词 25 项覆盖回答全文，页面论断检查只覆盖论断句；合法实测最大值在最终 head 上产出；超过即停下报 PO；<br>⑨ **✦ 在界面上的体现**逐项写入验收（入口、可聚焦的阻断原因、隐私摘要与 `summary` 同步、演示 AI 徽标、教学原理段、服务端白名单 7 键、不发逐年数组）；<br>⑩ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B；route ≤ +49,152 B、chunk ≤ +10,240 B、CSS ≤ +700 B、Companies ≤ +32 B、interpret-panel ≤ +450 B（超出报 TL），其余 ±0；<br>⑪ 独立 QA 需要；D1253 ①② 都适用；可读性为评审项（逐字对照本书，最终 head 上的截图中文 / 红、英文 / 绿）；教学样例 E2E 中文 / 红、英文 / 绿各一；FA 走查新建 `walkthrough-fa-13`（D1134），FA-2 移入其中；权重新键按 D821 追加；测试文件 ≤ 250 行，注释行 ≤ 100 列；PR 首次推送即带“## AC / DoD”与“rebase 自查” | 场景 | 本书；`FAMA-98-evidence/`；D1363（S88）；TL 分配；D1349（BL-45）；FAMA-96（D1361，FA-47）；FAMA-88（FA-43）；FAMA-41（D1103，FA-21）；FAMA-75（D1309，FA-38）；FAMA-33（D1055，FA-15）；D1343；D1344；D1356；D1358；D1179；D1324；D1292 ③；D990；D1253；D1134；D821；D685 |
