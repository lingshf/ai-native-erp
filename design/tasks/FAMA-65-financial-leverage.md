# FAMA-65 财务杠杆、总杠杆与每股收益无差别点（MA-27）

- 来源：[S71](S71.md) 有序 Backlog ④（D1254 ①）；设计决定 D1258（PO 提议，TL 已裁定，照提议通过）。
- 基线：main `ef0b9b3`（UI-19、FAMA-64 任务书 #1071 已合并；与 `58b6e4a` 相比只改了 `design/`，代码行号相同）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。FAMA-64 合并后，本项在共享面上的插入点会下移；开工与 rebase 时都要重核，不符时停下报 PO。
- **开工条件**：② [FAMA-64](FAMA-64-held-for-sale.md)（D1256）合并后才开工，因为两项共用教材共享面、解读登记与导航基线（`S71.md:66`）。**合并条件**：③ [UI-20](UI-20-textbook-grouping.md)（D1257）与 ① [UI-19](UI-19-company-round-trip-reset.md)（D1255）都合并后才可合并；UI-19 的原因见“换公司重置”（UI-19 已于 `384589b` 合并，这一条已满足）。按 D1254 ② 位 1 先做 UI-19 再做 UI-20，所以加上 UI-19 这一条不会让本项多等。本项是第 60 个样例，上限在它之前重新评估（D1254 ④，`S71.md:65–66`）。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 DoD 项 ②③④、D1228、D1230、D1231 与 D1253 ①②。两项真实 Chrome 自查**都适用**，见“D1253 自查”。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-65-financial-leverage.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮用统一措辞：“载入教学样例 MA-27” / “Load teaching sample MA-27”。
- **结构照 FAMA-64**：见 [FAMA-64 任务书](FAMA-64-held-for-sale.md)，下文只写本项与它的不同之处。下面这些做法本文没写，一律照 FAMA-64 的对应小节：
  - 20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式；
  - 三端措辞的验收方式、Claim 渲染清单与中英对照、复算脚本的入库方式、bundle 取证方式；
  - 整组规则的处理（`status: "invalid"`、HTTP 200、不调用 AI、✦ 以“不在本页范围”阻断）；
  - 换公司重置与延迟加载往返测试。
- **字段规则照 FAMA-61**：MA-26 的金额与百分比字段都用一张范围表，按百分之一解析（`packages/core/src/contracts/optimal-cash-balance.ts:31–36`；20 字符上限 `:40`；正则 `:42`；`trim` `:45`；判定 `:48–58`）。本项沿用这套写法，但各字段的范围按本文“输入”表，不照 MA-26 的数值（MA-26 金额上限为 `:29` 的 99,999,999,999.99，且不允许 0）。论断与宽度的写法也照 [FAMA-61](FAMA-61-optimal-cash.md)：取值须随输入变化，宽度用可达上界。
- **与 FAMA-64 的主要不同**：
  - 管理会计页，路由在 `/management/` 下；
  - 有整数股数字段；
  - 要做有理数除法与舍入：比率保留 2 位，每股收益保留 4 位；
  - 有两个方案列；
  - 1 条整组规则；
  - 三个论断，12 个可达分支。

## 来由

资本结构是 CPA《财务成本管理》的核心章节。杠杆系数与每股收益无差别点是该章的固定题型，常与资本成本、本量利一起出题。

**学员的难点**：
- **三个杠杆系数的分子与分母**：
  - 经营杠杆 DOL = 边际贡献 ÷ 息税前利润；
  - 财务杠杆 DFL = 息税前利润 ÷（息税前利润 − 利息 − 优先股股利 ÷（1 − 税率））；
  - 总杠杆 DTL = DOL × DFL = 边际贡献 ÷（息税前利润 − 利息 − 优先股股利 ÷（1 − 税率））。
- **优先股股利要换算成税前**：学员常把优先股股利直接与利息相加。
- **无差别点**：令两方案的每股收益相等，解出息税前利润 EBIT\*。预计 EBIT 高于 EBIT\* 时，债务方案的每股收益更高；低于时，股权方案更高。
- 学员常犯的错：
  - 认为税率会改变无差别点。没有优先股股利时，税率并不影响 EBIT\*；有优先股股利时，税率只通过“优先股股利 ÷（1 − 税率）”影响它。
  - 把“每股收益更高”说成“企业价值更高”或“资本结构最优”。
  - EBIT 不足以支付利息时，仍然算出财务杠杆系数。

**现状缺口**（检索命令见“检索表”）：
- P1 在 `ef0b9b3` 上为 **0 行**：`总杠杆`、`联合杠杆`、`financialLeverage`、`totalLeverage`、`financial-leverage`、`FinancialLeverage`、`financial leverage`、`无差别点`、`indifference` 都没有出现在 `packages`、`scripts`、`docs/user` 中。按词边界（`-w`）查 `MA-27`、`ma27` 也是 0 行；不加 `-w` 时 `MA-27` 会命中 “FAMA-27”。
- P2 是已有说法，用来确认措辞不冲突：
  - `财务杠杆` 命中 2 行，都是资本成本测试中“不说”列的正则：`packages/core/test/application/cost-of-capital-interpret.test.ts:88` 与 `packages/infra/test/support/demo-answer-cases-cost-of-capital.ts:22`，内容是“财务杠杆风险”。资本成本范围禁止讨论杠杆风险（`packages/core/src/application/ai-interpret-scopes/cost-of-capital.ts:74`）。本项**不改**该范围及其测试；新范围也不说“财务杠杆风险”（见“不允许的论断”）。
  - `息税前` 命中 1 行（`packages/web/src/management/investment-center-labels.ts:26`）。
  - `operatingLeverage` 是本量利的经营杠杆（`packages/core/src/application/management-accounting/cvp.ts:36`、`:156`）。本项的 DOL 与它定义相同，但输入不同（本页直接输入边际贡献）。本项不改本量利，也不复用它的结果。
- **命名冲突**：
  - 仓库中按词边界查 `DTL` 有 17 行，都是“递延所得税负债”（deferred tax liability）。代码中**不得**用裸 `DTL` 作标识符，总杠杆用 `totalLeverage`。
  - 按词边界查 `EPS` 有 412 行，FA-23 的每股收益页已经在用。新标识符一律带 `financialLeverage` 前缀或用全称。
- **导航位置**：管理会计“预算与规划”子组（`shell.nav.budgeting`，标题 `packages/web/src/app/navigation.ts:136`，链接 `:138–145`，列表在 `:146` 结束）现有 8 页，末项是最佳现金持有量 `/management/optimal-cash-balance`（`:145`）。
  - 本项接在它之后：杠杆与无差别点属于筹资与资本结构，同组已有资本成本（`:142`）；接在末尾也符合 FAMA-60、61 的做法。
  - 曾考虑“决策”子组（首项是 `/management/cvp`）。没有选它：那里是短期经营决策，而本项是筹资决策。

**先例**：
- **MA-26 最佳现金持有量**（FAMA-61，D1233）：
  - 管理会计页的目录位置：目录中 MA 段在 FA-29 之前，`packages/core/src/textbook/catalogue.ts:183–187`；
  - 字段规则见上文；
  - 页面目录 `packages/web/src/optimal-cash-balance/`，路由 `/management/optimal-cash-balance`（`packages/web/src/app/routes.ts:81`）。
- **FA-23 每股收益**（FAMA-32 系列）的股数规则：整数、1 至 9,999,999,999（`packages/core/src/contracts/earnings-per-share.ts:65–67`、`:86–93`）。本项沿用这个范围，但错误码只用 `required` / `invalid` / `out_of_range`（MA-26 的三码，`optimal-cash-balance.ts:23`），不引入 FA-23 的 `too_large`。超过上限读作 `out_of_range`。
- **舍入**：
  - contracts 层的 `roundedUnits`（`packages/core/src/contracts/exact-decimal.ts:5–11`，四舍五入时远离零）与 `fixed`（`:14–20`）。
  - 本量利的 `decimalRatio`（`cvp.ts:59–69`）语义相同，但它在 application 层，contracts 不能导入；本项用 `roundedUnits(n × 100, d)` 再 `fixed(…, 2)`，结果与 `decimalRatio` 一致。

## 设计

### 口径（页面固定说明）

- 一家公司在两种筹资方案间选择：
  - **方案甲**：增发普通股，利息不变；
  - **方案乙**：增加债务，股数不变。
- 只比较每股收益；预计的边际贡献与固定经营成本对两方案相同。
- 优先股股利按“优先股股利 ÷（1 − 税率）”换算为税前，与利息一起从息税前利润中扣除。
- 只计算，不读账，不生成凭证。
- 固定说明写明：“本页只按每股收益比较两种筹资方案，不考虑风险、企业价值与资本成本；总杠杆系数按精确值计算后舍入，可能与显示的两个系数之积不同；方案比较按未舍入的值判定。”

### 输入

8 个字段，严格对象，键名如下（页面文字与键名一一对应）：

| 键 | 页面标签（中 / 英） | 简写 | 类型与范围 |
| --- | --- | --- | --- |
| `contributionMargin` | 预计边际贡献 / Expected contribution margin | M | 金额 0.01–999,999,999.99 |
| `fixedOperatingCost` | 固定经营成本 / Fixed operating costs | F | 金额 0–999,999,999.99 |
| `existingInterest` | 现有债务年利息 / Interest on existing debt | I | 金额 0–999,999,999.99 |
| `preferredDividend` | 优先股股利 / Preferred dividends | PD | 金额 0–999,999,999.99 |
| `taxRate` | 所得税税率（%）/ Income tax rate (%) | T | 百分比 0–99.99 |
| `existingShares` | 现有普通股股数 / Ordinary shares outstanding | N | 整数 1–9,999,999,999 |
| `newShares` | 方案甲增发股数 / New shares under plan A | ΔN | 整数 1–9,999,999,999 |
| `newInterest` | 方案乙新增年利息 / Additional interest under plan B | ΔI | 金额 0.01–999,999,999.99 |

- **金额与百分比**的解析照 MA-26，范围按上表：先 `trim`，20 字符上限，正则 `^-?\d+(?:\.\d{1,2})?$`，按百分之一解析，错误顺序 `required` → `invalid` → `out_of_range`。`-0` 读作 0：在允许 0 的字段合法，在 M、ΔI 为 `out_of_range`。
- **税率上限 99.99**：T = 100% 时 1 − T = 0，换算优先股股利要除以零。
- **股数**：先 `trim`，20 字符上限，正则 `^\d+$`（不接受负号与小数），0 或大于 9,999,999,999 为 `out_of_range`。
- ΔN、ΔI 都必须为正：否则两方案没有区别，无差别点也没有定义。
- 简写只用于本文说明，代码中不用。

### 整组规则（照 FAMA-62 与 FAMA-64）

| 码 | 条件 | 页面文案（中 / 英） |
| --- | --- | --- |
| `ebit_not_positive` | M ≤ F | “边际贡献不高于固定经营成本，息税前利润不为正” / “Contribution margin does not exceed fixed operating costs; EBIT is not positive” |

- 有字段错误时不判整组规则。违反时返回 `{ status: "invalid", issues: [{ path: [], code: "ebit_not_positive" }] }`。
- 结果区只显示规则文案，不显示旧结果。✦ 为 `blocked`，原因照 `ne.outOfScope`。HTTP 解读请求返回 200 与 `invalid`，不调用 AI。
- EBIT > 0 保证 DOL 有定义。EBIT 为正但不足以支付利息与税前优先股股利时**不是**整组规则：这是“财务杠杆系数不适用”，由论断 `leverageDefined` 表达。

### 计算

全部用 BigInt 精确有理数；只在显示前舍入一次。记 u = 1 − T（T 按百分之一解析）。

```text
EBIT   = M − F
DOL    = M / EBIT
方案 p ∈ {甲, 乙}：利息 I_甲 = I，I_乙 = I + ΔI；股数 N_甲 = N + ΔN，N_乙 = N
a_p    = I_p + PD / u                            利息与税前优先股股利之和
EPS_p  = ((EBIT − I_p) × u − PD) / N_p           元 / 股，可为负
DFL_p  = EBIT / (EBIT − a_p)                     EBIT > a_p 时；否则不适用（null）
TL_p   = M / (EBIT − a_p)                        同上；TL 即总杠杆系数
EBIT*  = I + PD / u + ΔI × (N + ΔN) / ΔN         = a_乙 + ΔI × N / ΔN > a_乙
EPS*   = ΔI × u / ΔN                             EBIT = EBIT* 时两方案的每股收益
```

- **舍入**：
  - DOL、DFL、TL 保留 2 位；
  - EPS_p 与 EPS\* 保留 **4 位**；
  - EBIT 与 EBIT\* 保留到分。
  - 都从精确值四舍五入（远离零）一次。
- **每股收益为何保留 4 位**：
  - FA-23 每股收益页保留 2 位（`packages/core/src/contracts/earnings-per-share-calc.ts:132–133`），那是对外报告的数字。
  - 本页要比较两方案，2 位会掩盖差异（样例 0.8125 与 0.8250 只差 1.25 分），4 位能让样例与对照用例都精确显示。
- **TL 不由显示值相乘得到**：用例 h 中，TL_甲 显示 2.14，而显示的 DOL 1.76 × DFL_甲 1.21 = 2.13。差距**不限于 0.01**：用例 h2 中 DOL 100.00 × DFL_甲 1.49 = 149.00，而 TL_甲 为 149.25（见“复算”）。页面固定说明不写差距大小（见“口径”）。
- **判定只用精确值**：`choice` 只按未舍入的 EBIT 与 EBIT\* 判定，不因显示值相同而改为 `indifferent`。
  - 显示值可能相同，分两种（论断 `shownTie`，见“论断清单”）：
    - **按分显示的 EBIT 与 EBIT\* 相同**（`ebit`）：用例 z 中 EBIT 1.00，EBIT\* = 301/300 = 1.00333…，显示为 1.00，`choice = equity`；z+ 中 EBIT\* = 0.997，显示为 1.00，`choice = debt`。这时不得写“1.00 低于 1.00”这类数字比较。
    - **只有两方案的每股收益按 4 位显示相同**（`eps`）：用例 c+ 与 c− 的 EBIT 与 EBIT\* 只差 0.01，两方案 EPS 显示都是 0.7500，论断仍分别为 `debt` 与 `equity`。
  - 两种情形下，页面结论句、演示回答与 Copilot 外发指令都写明“差异来自未舍入的值”（措辞见“三端措辞”）。
- **恒等式**（由单测与性质测试断言，不是论断）：
  - EBIT\* > a_乙 ≥ a_甲；
  - 两方案都有定义时 DFL_乙 > DFL_甲；
  - EBIT > EBIT\* ⇔ EPS_乙 > EPS_甲，EBIT = EBIT\* ⇔ 两者相等；
  - EBIT = EBIT\* 时 EPS_甲 = EPS_乙 = EPS\*；
  - PD = 0 时 EBIT\* 与 T 无关（用例 p0 与 p0t）。

### 样例 MA-27

自编，仿教材例题风格（参考 CPA《财务成本管理》资本结构章）：

> 丙公司预计边际贡献 3,000,000.00，固定经营成本 1,400,000.00。现有债务年利息 200,000.00，优先股股利 75,000.00，所得税税率 25%，普通股 1,000,000 股。公司拟筹资 2,000,000.00：
> - 方案甲：按每股 10 元增发 200,000 股；
> - 方案乙：按 10% 的利率借款，年利息增加 200,000.00。

| 项目 | 方案甲（增发股票） | 方案乙（增加债务） |
| --- | --- | --- |
| 息税前利润 EBIT | 1,600,000.00 | 1,600,000.00 |
| 经营杠杆系数 DOL | 1.88 | 1.88 |
| 年利息 | 200,000.00 | 400,000.00 |
| 普通股股数 | 1,200,000 | 1,000,000 |
| 每股收益 | 0.8125 | 0.8250 |
| 财务杠杆系数 | 1.23 | 1.45 |
| 总杠杆系数 | 2.31 | 2.73 |

- **无差别点**：EBIT\* = 200,000 + 75,000 ÷ 75% + 200,000 × 1,200,000 ÷ 200,000 = **1,500,000.00**；EPS\* = **0.7500**。
- **论断**：`choice = debt`，`leverageDefined = both`。

### 对照用例

除列出的字段外都取样例输入。各行的原始输出见“复算”。“论断”列写 `choice` / `leverageDefined`；第三项 `shownTie` 只在 h2、z、z+、q1–q3 写出，其余行为 `none`，c+ 与 c− 为 `eps`。

| 用例 | 改动 | 结果 | 论断 |
| --- | --- | --- | --- |
| b | F 1,500,000 | EBIT = EBIT\* = 1,500,000.00；两方案 EPS 都是 0.7500 | indifferent / both |
| c | F 1,700,000 | EBIT 1,300,000.00；EPS 甲 0.6250、乙 0.6000；DFL 1.30 / 1.63 | equity / both |
| c+ | F 1,499,999.99 | EBIT = EBIT\* + 0.01；两方案 EPS 显示都是 0.7500 | debt / both |
| c− | F 1,500,000.01 | EBIT = EBIT\* − 0.01；两方案 EPS 显示都是 0.7500 | equity / both |
| d | F 2,600,000 | EBIT 400,000.00；乙 不适用、EPS −0.0750；甲 DFL 4.00、TL 30.00 | equity / equityOnly |
| e | F 2,500,000 | EBIT = a_乙 = 500,000.00；乙 不适用、EPS 0.0000 | equity / equityOnly |
| e+ | F 2,499,999.99 | EBIT = a_乙 + 0.01；DFL_乙 50,000,001.00、TL_乙 300,000,000.00 | equity / both |
| f | F 2,700,000 | EBIT = a_甲 = 300,000.00；两方案都不适用；EPS 甲 0.0000 | equity / neither |
| f+ | F 2,699,999.99 | EBIT = a_甲 + 0.01；DFL_甲 30,000,001.00 | equity / equityOnly |
| g | F 2,900,000 | EBIT 100,000.00；EPS 甲 −0.1250、乙 −0.3000 | equity / neither |
| p0 | PD 0 | EBIT\* 1,400,000.00、EPS\* 0.7500 | debt / both |
| p0t | PD 0、T 0 | EBIT\* 仍为 1,400,000.00、EPS\* 1.0000 | debt / both |
| t0 | T 0 | EBIT\* 1,475,000.00（PD 不再放大） | debt / both |
| x0 | F、I、PD 都为 0 | DOL 1.00；DFL 甲 1.00、乙 1.07 | debt / both |
| h | F 1,300,000 | DOL 1.76、DFL_甲 1.21、TL_甲 2.14（≠ 2.13） | debt / both |
| h2 | M 10,000、F 9,900、I 33、PD 0 | DOL 100.00、DFL_甲 1.49、TL_甲 149.25（≠ 149.00）；乙 不适用 | equity / equityOnly / none |
| z | M 1.00、F、I、PD、T 都为 0；N 298、ΔN 3、ΔI 0.01 | EBIT 与 EBIT\* 都显示 1.00（EBIT\* 精确值 1.00333…）；EPS 都显示 0.0033 | equity / both / ebit |
| z+ | 同 z，但 N 987、ΔN 10 | EBIT\* 精确值 0.997，显示 1.00；EPS 都显示 0.0010 | debt / both / ebit |
| q1 | 同 z，但 N 1,000,000、ΔN 1,000,000、ΔI 1.00 | EBIT = a_乙 = 1.00；EBIT\* 2.00；EPS 都显示 0.0000 | equity / equityOnly / eps |
| q2 | 同 z，但 N 1、ΔN 1,000、ΔI 1.00 | EBIT = a_乙 = 1.00；EBIT\* 精确值 1.001，显示 1.00；EPS 0.0010 / 0.0000 | equity / equityOnly / ebit |
| q3 | 同 z，但 I 101.00、N 10,000、ΔN 1 | EBIT 1.00 < a_甲；EBIT\* 201.01；EPS 都显示 −0.0100 | equity / neither / eps |
| ri | F 3,000,000 | `ebit_not_positive` | — |
| ri+ | F 3,000,000.01 | `ebit_not_positive` | — |

- **边界**：
  - c+ / c− 钉住 `choice` 的边界；z / z+ 钉住按分显示相同而方向相反的两侧；
  - e / e+ 钉住方案乙是否适用的边界（EBIT = a_乙 时不适用）；
  - f / f+ 钉住方案甲是否适用的边界；
  - ri 钉住整组规则的等号（M = F 也违反）。
- **p0、p0t 与 t0** 是教学点：没有优先股股利时税率不影响无差别点；有优先股股利时只通过它影响。
- **字段错误**：
  - n1：M 空 → `required`；T `abc` → `invalid`；N `0` → `out_of_range`；
  - n2：M `-0` → `out_of_range`；T `100.00` → `out_of_range`；ΔI `0` → `out_of_range`；同时 F `-0` 与 PD `-0` 合法；
  - n3：M `000000000003000000.00`（21 字符）→ `invalid`；ΔN `1.5` → `invalid`；N `-1` → `invalid`；T `25.001` → `invalid`；N `10000000000` → `out_of_range`；
  - n3′：M `00000000003000000.00`（20 字符）合法，结果同样例。

### 宽度

都由复算脚本构造并验证可达（见“复算”的 width 段）：

| 显示值 | 上界 | 字符数 | 见证 |
| --- | --- | --- | --- |
| EBIT | 999,999,999.99 | 14 | M 最大、F 0 |
| DOL | 99,999,999,999.00 | 17 | wDOL：M 最大、F = M − 0.01 |
| DFL、TL | 999,899,999,990,001.00 | 22 | wA（方案甲）、wB（方案乙）：T 0.01、PD 99.98，EBIT − I = 99.99 |
| EBIT\* | 10,000,010,000,899,999,899.99 | 29 | wS：I、PD、ΔI 取最大，T 99.99，N 最大，ΔN 1 |
| EPS（正） | 999,999,999.9800 | 16 | wE |
| EPS（负） | −2,999,999,999.9600 | 19 | wN（方案乙） |
| EPS\* | 999,999,999.9900 | 16 | ΔI 最大、ΔN 1、T 0 |

- **DFL、TL 的上界推导**：
  - 以分计，分母 EBIT − a_p = (u′(EBIT − I_p) − 10000·PD) / u′，其中 u′ = 10000 − T（以百分之一计）。
  - 分子是正整数，所以分母 ≥ 1 / u′，比率 ≤ M × u′ ≤ 99,999,999,999 × 9,999。
  - 等号要求 u′ 与 10000 互素，且 u′(EBIT − I_p) − 10000·PD = 1。9999 满足：取 EBIT − I_p = 9999 分、PD = 9998 分即可。
- 页面按上表排版。390 px 下结果表在自身的滚动容器中横滚，页面不溢出（见“D1253 自查”）。

### 论断清单（规则 19、23、27、31）

| 论断 | 取值 | 由精确事实判定 | 见证（各取值） |
| --- | --- | --- | --- |
| `choice` | `debt` / `equity` / `indifferent` | EBIT 与 EBIT\* 比较：大于为 `debt`，小于为 `equity`，等于为 `indifferent` | 样例 / c / b |
| `leverageDefined` | `both` / `equityOnly` / `neither` | EBIT > a_乙 为 `both`；a_甲 < EBIT ≤ a_乙 为 `equityOnly`；EBIT ≤ a_甲 为 `neither` | 样例 / d / g |
| `shownTie` | `none` / `eps` / `ebit` | `choice = indifferent` 时为 `none`；否则按分舍入的 EBIT\* 等于 EBIT 为 `ebit`；不然两方案 EPS 按 4 位舍入相等为 `eps`；其余为 `none` | 样例 / c+ / z |

- 三个论断在合法输入上都取多个值，所以都是论断（照 FAMA-61 的标准）。`shownTie` 是通用的单一规则，只看显示精度，不设开关。“DFL_乙 > DFL_甲”“EBIT = EBIT\* 时两方案每股收益相等”对一切结果都成立，**不是论断**，只作事实句。
- **分支**：共 3 × 3 × 3 = 27 个组合，其中 15 个**不可达**：
  - (`debt` 或 `indifferent`) × (`equityOnly` 或 `neither`) × 任一 `shownTie`，共 12 个。理由：EBIT\* > a_乙。方案乙不适用时 EBIT ≤ a_乙 < EBIT\*，`choice` 必为 `equity`。
  - `indifferent` × `both` × (`eps` 或 `ebit`)，共 2 个：按定义 `indifferent` 时为 `none`。
  - `equity` × `neither` × `ebit`，1 个：EBIT\* − a_甲 = ΔI ×（N + ΔN）÷ ΔN > ΔI ≥ 0.01，而 EBIT ≤ a_甲，所以 EBIT\* − EBIT > 0.01，按分显示不可能相同。
  - 其余 **12 个分支全部可达**，各有不依赖随机的固定见证：

  | `choice` × `leverageDefined` | `none` | `eps` | `ebit` |
  | --- | --- | --- | --- |
  | `debt` × `both` | 样例 | c+ | z+ |
  | `indifferent` × `both` | b | 不可达 | 不可达 |
  | `equity` × `both` | c | c− | z |
  | `equity` × `equityOnly` | d | q1 | q2 |
  | `equity` × `neither` | g | q3 | 不可达 |

  - 复算脚本另用两组随机输入验证（见“复算”）：
    - seed 65 的 20,000 组（其中四分之一构造 EBIT = EBIT\*）：前两个论断的 5 个组合都出现，最少的 (`equity`, `equityOnly`) 有 1,287 组；不可达组合 0 组；DFL 的大小关系与 EPS 的大小关系都恒成立。
    - seed 651 的 200,000 组小数值输入（显示值相同在小数值下常见）：12 个可达分支都出现，最少的 (`debt`, `both`, `ebit`) 有 21 组；15 个不可达组合都是 0 组。
  - D990 的搜索起点与长度守护按这 12 个分支设计。
- **三端措辞**（中文；英文同义，演示与出站同取）：

  | 论断 = 取值 | 说 | 不说 |
  | --- | --- | --- |
  | `choice` = `debt` | “预计息税前利润 {EBIT} 高于每股收益无差别点 {EBIT\*}，增加债务（方案乙）的每股收益更高” | “增发股票的每股收益更高”“两方案每股收益相等” |
  | `choice` = `equity` | “预计息税前利润 {EBIT} 低于每股收益无差别点 {EBIT\*}，增发股票（方案甲）的每股收益更高” | “增加债务的每股收益更高”“两方案每股收益相等” |
  | `choice` = `indifferent` | “预计息税前利润等于每股收益无差别点 {EBIT\*}，两方案的每股收益相等，都是 {EPS\*}” | “更高”（任一方案） |
  | `shownTie` = `none` | 按上面 `choice` 的句子，不加句 | “差异来自未舍入的值” |
  | `shownTie` = `eps` | 在 `choice` 句后加“；两方案每股收益按四位小数显示都是 {EPS_甲}，差异来自未舍入的值” | “两方案每股收益相等” |
  | `shownTie` = `ebit` | **替换** `choice` 句为“预计息税前利润与每股收益无差别点按分显示都是 {EBIT\*}；按未舍入的值，息税前利润略高于（`equity` 时为“略低于”）无差别点，增加债务（方案乙）（`equity` 时为“增发股票（方案甲）”）的每股收益更高，差异来自未舍入的值” | “{EBIT} 高于 {EBIT\*}”“{EBIT} 低于 {EBIT\*}”这类两个数字的比较；“等于无差别点”“两方案每股收益相等” |
  | `leverageDefined` = `both` | “财务杠杆系数：方案甲 {DFL_甲}，方案乙 {DFL_乙}；总杠杆系数：方案甲 {TL_甲}，方案乙 {TL_乙}” | “不适用” |
  | `leverageDefined` = `equityOnly` | “方案乙的息税前利润不高于利息与税前优先股股利之和，财务杠杆系数不适用；方案甲为 {DFL_甲}” | 方案乙的任何杠杆系数 |
  | `leverageDefined` = `neither` | “两方案的息税前利润都不高于利息与税前优先股股利之和，财务杠杆系数都不适用” | 任何财务杠杆或总杠杆系数 |

- **不允许的论断**（样例与用例 b–g 的完整回答中都不得出现）：
  - 最优资本结构、企业价值最大或加权平均资本成本最低；
  - 推荐方案时引入风险偏好，或说“每股收益最高即股价最高”；
  - 财务杠杆风险、破产或财务困境成本；MM 理论、权衡理论、优序融资理论；
  - 显示的 DOL × DFL 恰好等于显示的总杠杆系数，或两者“相差 0.01”；
  - 两个显示相同的数字之间说“高于”“低于”；
  - 税率改变无差别点（PD = 0 时）。
- **单一判定**：`financialLeverageClaims` 放在 contracts 层新子路径 `core/src/contracts/financial-leverage-claims.ts`，照 FAMA-64 的 `held-for-sale-claims.ts`。计算函数返回前**调用一次**，把 `{ choice, leverageDefined, shownTie }` 放进 `result.claims`；页面、服务端、演示回答与 Copilot `claims?(context)` 都只读 `result.claims`。
- **回答顺序**（每个数字只出现一次，英文从简）：
  1. 事实：EBIT 与 DOL；两方案的利息、股数与每股收益；
  2. `leverageDefined` 的说法；
  3. 无差别点 EBIT\* 与 EPS\*，以及 `choice` 的说法（按 `shownTie` 加句或替换）；
  4. 教学原则段（教学开关打开时），见下表。

### Claim 渲染清单（D1253 ②）

| 论断 = 取值 | 页面渲染位置 | 组件测试断言 |
| --- | --- | --- |
| `choice` = `debt` | 无差别点表下的结论句 | 样例：含“1,500,000.00”与“增加债务” |
| `choice` = `equity` | 同上 | c：含“增发股票”，不含“增加债务” |
| `choice` = `indifferent` | 同上 | b：含“每股收益相等”与“0.7500” |
| `shownTie` = `none` | 结论句 | 样例：不含“未舍入” |
| `shownTie` = `eps` | 结论句 | c+：含“显示都是 0.7500”与“未舍入” |
| `shownTie` = `ebit` | 结论句 | z：含“按分显示都是 1.00”与“略低于”，不含“1.00 低于 1.00”；z+：含“略高于”与“增加债务” |
| `leverageDefined` = `both` | 两方案表的财务杠杆、总杠杆行 | 样例：四个单元格分别为 1.23、1.45、2.31、2.73 |
| `leverageDefined` = `equityOnly` | 同上 + 表下说明句 | d：方案乙两格为“不适用” / “n/a”，说明句含“方案乙” |
| `leverageDefined` = `neither` | 同上 | g：四格都为“不适用”，说明句含“都不适用” |

演示回答与 Copilot 外发指令中的同一论断用同一措辞，由演示测试与适配器测试断言（验收 #6）。

### 中英教学段对照（D1253 ②）

教学开关打开时，在回答末尾按此顺序逐句输出；评审按表核对：

| 序 | 中文 | English |
| --- | --- | --- |
| 1 | 经营杠杆系数等于边际贡献除以息税前利润；财务杠杆系数等于息税前利润除以扣除利息与税前优先股股利后的余额；总杠杆系数是两者之积。 | DOL is contribution margin over EBIT; DFL is EBIT over what remains after interest and pre-tax preferred dividends; DTL is their product. |
| 2 | 每股收益无差别点是两种筹资方式每股收益相等时的息税前利润。 | The EPS indifference point is the EBIT at which both financing plans give the same EPS. |
| 3 | 预计息税前利润高于无差别点时债务筹资的每股收益更高，低于时股权筹资更高；这只比较每股收益，不考虑风险。 | Above the point debt financing gives the higher EPS, below it equity does; this compares EPS only, not risk. |

### 结果 JSON 与 ✦ `financialLeverage`

- **新范围** `financialLeverage`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的末项之后。基线末项是 `fxStatementTranslation`（注释 `:342`，严格对象 `:343–346`，数组在 `:347` 结束）；FAMA-64 合并后末项为 `heldForSale`，本项接在它后面。
- **线上 `input`**：`core/src/contracts/financial-leverage-schema.ts`，恰好 8 键的严格对象，值都是字符串（键名见“输入”）。
  - 多键、少键 → 400；字段错误 → 400，模型调用 0 次；整组规则 → 200 与 `invalid`，模型调用 0 次。
  - 页面与 schema 互相接受；20/21 字符与首尾空白三例用 M 字段做。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 7 键：
  - `ebit`、`operatingLeverage`、`indifferenceEbit`、`indifferenceEps`；
  - `equityPlan`、`debtPlan`：各恰好 5 键：`interest`、`shares`、`eps`、`financialLeverage`、`totalLeverage`。后两个在不适用时为 `null`。
  - `claims`：恰好 3 键。
  - 金额为 `fixed(cents, 2)`，比率为 2 位字符串，每股收益为 4 位字符串，股数为整数字符串。
  - a_p 不进入上下文。
  - 隐私断言照 FAMA-64。
- **D990（规则 33、35、36）**：
  - **登记**：照 MA-26 `optimalCashBalance` 登记在 `packages/infra/test/support/demo-answer-search-scopes.ts`（导入 `:95–97`、论断函数 `:192`、条目 `:332–337`）。位置都在当前末项之后；FAMA-64 合并后，在 `heldForSale` 之后。
  - **拆分清单**：进哪个拆分清单按规则 37 实测决定。进 `slow` 时在该清单前的注释里补本项（`optimalCashBalance` 在 `:391`）。该文件因此超过 10 s 时报 TL。
  - **搜索起点**：样例、合法用例 b–x0、h、h2、z、z+、q1–q3，以及 wDOL、wA、wB、wS、wE、wN。对实际起点集合断言覆盖 12 个分支。
  - **长度守护**：同一批用例进入 `packages/infra/test/support/demo-answer-cases.ts`（照 `:50` 的导入与 `:114` 的展开，接在末项之后），新文件为 `demo-answer-cases-financial-leverage.ts`。n1–n3 与 ri 只走契约测试和 HTTP 测试。
  - **结构上界**：12 个分支（`ebit` 替换句比原句长，须单独计）；各数字按“宽度”取最宽；中英 × 教学开关各取最大。
    - 本项数字多：两方案各 5 个值，加 EBIT\*（29 字符）与 TL（22 字符）。余量可能**小于** FAMA-64，本文不给 PO 估算。
    - 四种模式都须 ≤ 1200（全局 `aiInterpretLimits.answer` 不变）。超过时按顺序：先删教学段从句；再把事实段中两方案的利息与股数改为只说“见表”。不改上限，并报 PO。
    - PR 分列结构上界与合法实测最大长度。
- **登记**：其余登记照 FAMA-64“登记”表中的同一批文件（`ai-interpret-request.ts`、`calculator-instructions.ts`、`registry.ts`、`request-scope.ts`、`contexts.ts`、`ai-interpret-scopes/index.ts`、`application/index.ts`、`infra/src/demo-ai-interpret.ts`、`interpret-labels-calculators.ts`、`docs/user/ai.md`）。
  - 在 `ef0b9b3` 上行号与 FAMA-64 任务书所列相同（代码未变）。都在 FAMA-64 的 `heldForSale` 之后追加。
  - `docs/user/ai.md` 的范围总数写合并时的实测值（预期 85）。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/financial-leverage/FinancialLeverage.tsx`（照 `packages/web/src/optimal-cash-balance/`）：
  - 输入区分三组：
    - “经营”：M、F；
    - “现有资本结构”：I、PD、T、N；
    - “筹资方案”：ΔN（方案甲）、ΔI（方案乙）。
  - 结果区：
    - 先是两行事实“息税前利润 / 经营杠杆系数”；
    - 再是三列表“两种筹资方案”（项目 / 方案甲 / 方案乙），行为年利息、普通股股数、每股收益、财务杠杆系数、总杠杆系数；
    - 再是两行“每股收益无差别点”（息税前利润 EBIT\* / 每股收益 EPS\*）与结论句；
    - 最后是固定说明。
  - 不适用的单元格显示“不适用” / “n/a”，表下说明句按 `leverageDefined`。
  - 整组规则违反时，结果区只显示规则文案。
- **✦ 入口**：一个 `InterpretButton`，放在结果区标题“财务杠杆与每股收益无差别点”旁。
  - `aria-label` 为“解读财务杠杆与无差别点” / “Interpret the leverage and EPS indifference point”；`key = 公司`。
  - 只用 D1106 `onPanel` 与 D1115 `onToggle`。
  - 字段有错或输入不完整时为 `blocked`（D1110）；整组规则违反时以 `outOfScope` 原因阻断。
- **换公司重置**（责任在本项）：
  - 开工时 UI-19 未合并：可先照 `packages/web/src/fx-statement-translation/FxStatementTranslation.tsx:84–89` 用页面内带重置的本地 hook，收敛规则照 FAMA-64“换公司重置”。
  - **合并前**（最后一次 rebase 到含 UI-19 的 main 之后、请求合并之前）由本项开发者完成：改为导入共享 hook `src/ui/use-reset-on-company-change.ts`，删除本地副本，重跑下面的延迟加载往返测试（含变异检验：去掉 hook 调用时该测试须失败），结果贴进 PR 正文。
  - 本项**不能**在 UI-19 之前合并（见“合并条件”），所以不需要 UI-19 合并后再迁移本页，也不把本页加入 UI-19 的共享矩阵；往返只由本项自有用例覆盖。
  - 任何时候都**不用**旧 `usePerCompany`。
  - 照 FAMA-64 加一条延迟加载往返测试：按 ✦ 后扣住面板模块、**不收起** ✦，清空 M → 换 B → 回 A → 放开模块。回到 A 时与放开后，✦ 都为 `blocked`、`aria-expanded="false"`；点击与 Enter 都不打开面板，也不发送请求。
- **让回答过时的入口**（逐个列出；除这几项外，不得有别的入口让回答过时）：
  - 8 个字段中任一值的规范值变化或有效性变化；
  - 切换公司；
  - 按“载入教学样例 MA-27”，或从目录 `?sample=MA-27` 进入（读取一次后从地址里去掉）；
  - 切换语言或教学开关：按 S59 共用表的既有行为。
- **异步事件表**：按 S59 共用表 a–i 逐行验收。业务键 = 公司 + 8 个字段的有效性 + 有效字段的规范值。
  - **a′ 行**：F 由 `1400000` 改为 `1400000.001` → 过时（`invalid`）；改为 `1400000.0` 或 `01400000` → 不过时。N 由 `1000000` 改为 `01000000` → 不过时。
  - **合法修改**：F 改为 1,700,000（用例 c）→ `choice` 由 `debt` 变为 `equity`。
  - **整组规则**：有回答时把 F 改为 3,000,000（ri）→ 过时；✦ 以 `outOfScope` 阻断。
  - **第 i 行**：有回答且面板打开时清空 M（`required`）：✦ 仍可关闭，点击与 Esc 各一个测试；关闭后焦点回到 ✦，且为 `blocked`。
- **规则 24、26**：本页没有单选，也没有改变字段集合的状态切换。
- **Tab 顺序**：M、F、I、PD、T、N、ΔN、ΔI、“载入教学样例 MA-27”，由组件测试断言。
- **规则 28 布局**：照 FAMA-64。
  - 390 px：面板关闭时用 `expectNoOverflow`，打开时用 `expectOverlay`。
  - 1180 px：打开面板时若表格需要横滚，用 `expectFrameClear`。
  - 项目列标签不得在词中断开（D1253 ①）：
    - 数值与表头单元格 `white-space: nowrap`；
    - 项目列（`tbody th`）`min-inline-size: 8rem`、`white-space: normal`、`overflow-wrap: normal`；
    - 表格在自身的滚动容器里横滚，页面本身不溢出。
- **红绿主题**：负的每股收益、“不适用”与字段错误、整组规则文案用强调色，同时有文字（负号、“不适用”、错误说明），不只靠颜色。
- **菜单搜索别名**：本项**不加别名**。标签“财务杠杆与无差别点”已能被“杠杆”“无差别”命中；nav-search 须 ±0（验收 #10）。

### D1253 自查（两项都适用）

请求评审前，开发在真实 Chrome 做，并在 PR 正文附结果（截图或录屏链接 + 一句结论）：
- **往返**：适用（本页涉及公司切换与懒加载 ✦）。按 D1253 ① 原样做 A→B→A，冷路径与已加载路径的各步前置照 FAMA-64“D1253 自查”，字段换成 M。任一步前置未达到时记“未测”并重做，不得记为通过。
- **窄屏**：适用（本页有三列结果表与标签列）。视口 390 px，中、英各一次，用 wA、wS、wN：
  - wA 给出 22 字符的 DFL / TL；
  - wS 给出 29 字符的 EBIT\*；
  - wN 给出 19 字符的负 EPS。
  - 量测（DevTools 或慢测中读取）：
    - **项目列最小宽度**：每个项目列单元格的渲染宽度 ≥ 8rem（根字号 16 px 时 ≥ 128 px），计算样式 `overflow-wrap` 为 `normal`；
    - **不在词中断开**：英文标签的每个单词，以及字母数字记号（如 EBIT\*、EPS\*），用 `Range.getClientRects()` 量得恰为 1 个矩形；中文标签只允许在字之间换行；
    - **数值完整**：上述最宽值所在单元格的文本为 1 个矩形，`scrollWidth ≤ clientWidth`；
    - **页面不溢出**：`document.documentElement.scrollWidth ≤ 390`（表格只在自身滚动容器内横滚）。
  - PR 正文附每个见证 × 语言的量测值（项目列最窄宽度、最宽值单元格的矩形数）。

QA 抽查这两项（验收 #14）。

### 端到端场景

- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`，`AI_PROVIDER=demo`）：
  - 新增 `infra/test/support/textbook-walkthrough-ma27.ts`，照 `packages/infra/test/support/textbook-walkthrough-ma26.ts`（`walkMa26` 定义在 `:141`）。
  - 在 `packages/infra/test/support/textbook-walkthrough-samples.ts:52`（`walkMa26`）之后导出 `walkMa27`。
  - 用例 “walkthrough-ma-2” 在 `:177–193`，标题 “MA-13 to MA-26”。在 `walkMa26`（`:192`）之后调用 `walkMa27`，标题改为 “MA-13 to MA-27”。
  - 在文件头 FAMA-61 说明（`:10`）之后加一行 FAMA-65 说明。
  - 单个用例超过 60 s 时按 D1134 拆分。
  - **步骤**（只用键盘）：
    1. 在公司页样例目录按“打开 MA-27”：页面已填好，地址里已没有 `sample`。
    2. 核对 1,600,000.00、1.88、0.8125、0.8250、1.23、1.45、2.31、2.73、1,500,000.00 与 0.7500。
    3. Enter 打开 ✦：演示回答引用 1,500,000.00 与 0.8250，并说“增加债务”。Esc 关闭，焦点回到 ✦。
    4. 把 F 改为 1,500,000（用例 b）：结论句为“每股收益相等”。
    5. 把 F 改为 2,600,000（用例 d）：方案乙两格为“不适用”。
    6. 把 F 改为 3,000,000（ri）：结果区只显示规则文案，✦ 为 `blocked`。
    7. 清空 M（n1 的一项）：结果区不显示旧结果，✦ 为 `blocked`。
  - **390 px 运行矩阵**（真实 Chrome，每格一次）：wA 中文 / 红、wS 英文 / 绿、wN 中文 / 绿。
  - 全程沿用走查的写入监视，不写库。
  - **数值比较**：按 D1228 调用共享 `money()`（`packages/infra/test/support/textbook-walkthrough.ts:25`），以字符串传入。比率与每股收益按显示字符串精确比较。本项不改 `textbook-walkthrough.ts`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s71-financial-leverage.test.ts`）：
  - 样例与用例 b、c、d、e、f、g 得到完整回答，且只含对应取值的说法；
  - n1–n3 的请求 → 400，模型调用 0 次；ri、ri+ → 200 与 `invalid`，模型调用 0 次；
  - 隐私与 400 断言放在同一文件。
- **场景测试**：`infra/test/scenarios/textbook/ma27-financial-leverage.test.ts`，照 `packages/infra/test/scenarios/textbook/ma26-optimal-cash-balance.test.ts`。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `ef0b9b3` 计数 |
| --- | --- | --- | --- |
| P1 | `git grep -n -I -i -F -e "总杠杆" -e "联合杠杆" -e "financialLeverage" -e "totalLeverage" -e "financial-leverage" -e "FinancialLeverage" -e "financial leverage" -e "无差别点" -e "indifference" <rev> -- packages scripts docs/user` | 没有已有实现；新标识符未被占用 | 0（另查 `-i -w -e MA-27 -e ma27` 为 0） |
| P2 | `git grep -n -I -F -e "财务杠杆" -e "息税前" <rev> -- packages docs/user` | 已有说法，确认措辞不冲突 | 3 行（见“现状缺口”） |
| P3 | `git grep -n -e "toHaveLength(59)" -e "样例共 59" -e "59 行" -e "目录 59" <rev> -- packages docs/user scripts` | 样例数 59 → 60，逐条分类 | 在 FAMA-64 合并后的实际 base 上统计；`ef0b9b3` 上 59 尚未出现，为 0 |
| P4 | `git grep -c -e "optimal-cash-balance" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录 MA 末项（MA-26）与导航位置（预算与规划子组末项） | PR 在实际 base 上重跑，逐文件回应 |
| P5 | `git grep -c -e "MA-26" <rev> -- packages/infra/test` | 教材契约顺序串与 MA 走查标题 | PR 在实际 base 上重跑，逐文件回应 |

- **计数命令**（在实际 base 上重跑）：
  - ✦ 范围：`git --no-pager grep -c "kind: z.literal(" <rev> -- packages/core/src/contracts/ai-interpret.ts`，`ef0b9b3` 上为 83；
  - 导航：`git --no-pager grep -c "{ to: " <rev> -- packages/web/src/app/navigation.ts`，`ef0b9b3` 上为 79。

  | 计数 | `ef0b9b3` | FAMA-64 合并后 | 本项合并后 |
  | --- | --- | --- | --- |
  | 样例 | 58（MA 26 个） | 59 | 60（MA 27 个） |
  | ✦ 范围 | 83 | 84 | 85 |
  | 导航 | 79 | 80 | 81 |
  | 迁移 | 039 | 039 | 039 |

- **样例上限**：第 60 个样例在 `.max(60)` 之内（`packages/core/src/contracts/demo-textbook.ts:134`），但按 D1254 ④ 本项须在 UI-20 把上限改为 100 之后合并。合并时上限应为 100。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateFinancialLeverage(" -e "financialLeverageClaims(" <head> -- packages/web/src` 及输出。预期：
- 页面的结果所有者只调用一次计算函数；
- `packages/web/src` 中 `financialLeverageClaims(` 为 0 处。

## 冲突域

- **专属文件**：
  - 页面 `web/src/financial-leverage/`；
  - 契约 `core/src/contracts/financial-leverage*.ts`（含 `-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；
  - 应用层 `core/src/application/financial-leverage.ts` 与 `ai-interpret-scopes/financial-leverage.ts`；
  - 演示 `infra/src/demo-ai-financial-leverage.ts`；
  - 标签 `web/src/ai-interpret/interpret-labels-financial-leverage.ts`；
  - 样例 `core/src/textbook/ma27-financial-leverage.ts`、`ma27-financial-leverage-contrasts.ts`、`financial-leverage-types.ts` 与 `figures-ma27.ts`；
  - D990 用例文件、`textbook-walkthrough-ma27.ts`、HTTP 测试、场景测试与页面测试（含延迟加载往返测试）。
- **教材共享面**：样例 59 → 60。MA 段在 MA-26 之后、FA-29 之前，照 MA-26 的做法。
  - `packages/core/src/textbook/catalogue.ts`：
    - 路由联合：`:99–100`（MA-26）之后、`:101`（FAMA-58 注释）之前，加注释 `// FAMA-65 (D1258): MA-27 alone; appended after MA-26.` 与新路由；
    - ID 顺序表：`"MA-26"`（`:186`）之后、`"FA-29"`（`:187`）之前加 `"MA-27"`。
  - `packages/core/src/textbook/catalogue-ma.ts`：
    - `:21`（`ma26Figures` 导入）与 `:58`（ma26 导入）之后各加一行；
    - 条目 `:173–178` 之后加一项（数组在 `:179` 结束）。
  - `packages/core/src/textbook/index.ts`：MA-26 导出块 `:378–387` 之后、`:388`（share-based-payment）之前。
  - `packages/core/src/contracts/demo-textbook.ts`：`:106–107`（MA-26）之后、`:108`（FAMA-58 注释）之前。
  - `packages/web/src/app/routes.ts`：`:81`（optimal-cash-balance）之后、`:82`（nonmonetary-exchange）之前。
  - `packages/web/src/app/lazy-pages.ts`：`:158–160`（OptimalCashBalance）之后。
  - `packages/web/src/app/navigation.ts`：**只加一行** `{ to: "/management/financial-leverage" }`，加在“预算与规划”子组末项（`:145`）之后、链接表结束（`:146`）之前。标签键由路径推出为 `shell.financialLeverage`。
  - `packages/web/src/ui/labels.ts`：`shell.financialLeverage` 加在中文 `:109`、英文 `:252`（`shell.optimalCashBalance`）之后，值为“财务杠杆与无差别点” / “Leverage and EPS indifference”。
  - `packages/infra/test/http/demo-textbook.test.ts`：
    - 顺序串 `:69` 中在 “MA-26” 之后、“FA-29” 之前加 “MA-27”；
    - 路由表 MA-26（`:150`）之后加 `["MA-27", "/management/financial-leverage"]`；
    - 样例数 `:168` 改为 60（FAMA-64 合并后应为 59）；
    - 来源表 MA-26（`:295`）之后加 `["MA-27", "/management/financial-leverage", "/management/financial", "FAMA-65"]`。第三列是必须被拒绝的路由前缀，`/management/financial` 在 `ef0b9b3` 上 0 行。
  - **UI-20 分组钉住表（t1）**：
    - MA-27 的引用为 `{ book: "cpa-caiwu-chengben", chapters: ["资本结构"] }`。
    - 按 D1257 ① 的规则，它是 MA 段的**新组**“资本结构”，MA 组数 13 → 14（`ef0b9b3` 上 `packages/core/src/textbook` 中 `资本结构` 为 0 行）。
    - 本项在 rebase 后把它加入 t1（UI-20 任务书“冲突域”）。PR 附在实际 base 上重跑 `design/tasks/UI-20-evidence/measure-ui20.ts` 的分组输出。
  - **用户文档**：
    - `docs/user/teaching-samples.md`：
      - 在 FAMA-64 加的“FAMA-64 起样例共 59 个”之后加“FAMA-65 起样例共 60 个”，写明 MA-27 排在 MA-26 之后、FA-29 之前；
      - `:86` 的目录行数改为 60 并补历史；
      - 表格在 MA-26 行（`:148`）之后加 MA-27 行，入口写“侧栏‘管理会计’ → ‘预算与规划’ → ‘财务杠杆与无差别点’，排在最佳现金持有量之后”。
    - `docs/user/ui-guide.md`：照 FAMA-64 在其所加行之后再加一行。
    - `docs/user/management-accounting.md`：在最佳现金持有量节（`:201`）之后、`## 高低点法`（`:211`）之前加 `## 财务杠杆与每股收益无差别点 \`#/management/financial-leverage\``。
    - `docs/user/README.md`：按 FAMA-61 写入管理会计行的方式补一句，版本标注按合并时的发布计划写。
- **共用文件**（只追加）：
  - 上节“登记”中各文件、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`textbook-walkthrough-samples.ts`、MA 走查慢测、`docs/user/ai.md`。
  - **contracts 子路径**：三处登记照 FAMA-64“共用文件”所列位置，接在 FAMA-64 的三项之后。新子路径为 `financial-leverage`、`financial-leverage-claims`、`financial-leverage-schema`。
  - **导航与路由基线**：
    - `packages/web/test/App.test.tsx`：“预算与规划”子组列表中，在 `shell.optimalCashBalance`（`:497`）之后加一行（列表在 `:498` 结束）；
    - `packages/web/test/app-route-table-baseline.ts`：
      - 路由表在 FAMA-61 项（`:348–355`）之后、FAMA-62 注释（`:356`）之前加一项，注释 `// FAMA-65 (D1258): appended after optimal-cash-balance.`；
      - 导航表在 optimalCashBalance 项（`:713–719`）之后、cvp 项（`:720`）之前加一项。
  - **权重**：`scripts/test-shard-weights.json` 只加本项新文件的键，在文件末尾另起。MA 走查键（`:288`）只由本项按新的实测更新。
- **与 FAMA-64**：本项在它合并后开工，所以不并行。凡写“在 FAMA-64 的项之后”的位置，都以实际 base 为准。
- **与 UI-20**：
  - UI-20 不改样例内容与顺序；本项不碰 `packages/web/src/companies/textbook-*.tsx`、契约上限及其注释。
  - 共用 `demo-textbook.test.ts` 与 `teaching-samples.md`，按 UI-20 任务书“冲突域”的分工按行合并。
- **与 UI-19**：本项在 UI-19 合并后才可合并，合并前切到共享 hook、删本地副本并重跑自有往返测试（见“换公司重置”）；另共用权重文件。本项只导入 UI-19 的 hook，不改它，也不碰 UI-19 的页面与测试。
- **与 ⑤ UI-18 第 4 步**：不相交（它只改 `DeferredTax`、`BadDebtAllowance` 及其 CSS 与测试）。
- **不改**：
  - `web/src/ai-interpret/` 的共用代码（唯一的例外是追加本页登记）；
  - 已有页面，包括本量利、资本成本与最佳现金持有量；
  - `cvp.ts`、`cost-of-capital*.ts`、`earnings-per-share*.ts`、`optimal-cash-balance*.ts`、`exact-decimal.ts`（只导入）；`nav-aliases.ts`；
  - 仓储、SQL、迁移、`infra/http/errors.ts`、任何 CSS 的已有选择器。新增 CSS 按 D1231 以完整选择器统计，不得新增重复的完整选择器。

  越界时停下，报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与“对照用例”表各行逐位相等，宽度见证 wDOL、wA、wB、wS、wE、wN 逐位相等；“计算”一节的恒等式恒成立（性质测试）；h、h2 的 TL 与显示值之积不同（h2 差 0.25） | 纯函数单测 + 性质测试 |
| 2 | **字段规则**：n1–n3、n3′ 各一例；20 / 21 字符；`-0` 在 F、PD 合法、在 M 为 `out_of_range`；股数不接受小数与负号；有字段错误时结果区不显示旧结果 | 契约单测 + 组件测试 |
| 3 | **整组规则**：ri、ri+ 各一例；有字段错误时不判整组规则；页面只显示规则文案，✦ 以 `outOfScope` 阻断 | 契约单测 + 组件测试 |
| 4 | **论断**：只在 `financialLeverageClaims` 一处判定；9 个取值各有显式见证，12 个可达分支各有固定见证（见“论断清单”），不依赖随机；15 个不可达组合由性质测试断言；c+ / c−、z / z+、e / e+、f / f+ 钉住四个边界 | 纯函数单测 + 性质测试 |
| 5 | **服务端重算与隐私**：8 键严格对象；多键、少键或附带 `result` → 400，模型调用 0 次；字段错误 → 400，模型调用 0 次；整组规则 → 200 与 `invalid`，模型调用 0 次；页面接受的等价写法出站也被接受；20/21 字符与首尾空白三例；`result` 白名单恰好 7 键、两个方案各 5 键 | HTTP 测试 |
| 6 | **D990 与三端措辞**：已登记；12 个分支 × 中英 × 教学开关都 ≤ 1200；对实际起点集合断言覆盖 12 个分支；z 与 z+ 的三端都不出现两个显示相同数字之间的“高于”“低于”；PR 分列结构上界与合法实测最大长度。每个取值的反例下，三端（完整教学回答中英、Copilot 外发指令、页面文案）只出现该取值的说法，不出现“不说”列与不允许的论断 | 长度测试 + 演示测试 + 适配器测试 + 组件测试 + PR 正文 |
| 7 | **Claim 渲染清单与中英对照**（D1253 ②）：渲染清单每行一条组件断言；教学段三句中英按表输出，演示测试逐句断言；PR 正文附两表的逐行勾选 | 组件测试 + 演示测试 + PR 正文 |
| 8 | **组件测试**：异步事件表 a–i 每行一个（第 i 行点击与 Esc 各一个）；a′ 两种情形；整组规则让回答过时一例；“让回答过时的入口”逐项一个断言；Tab 顺序一次；延迟加载往返测试（同 FAMA-64），最终 head 上用共享 hook 并附变异检验 | 组件测试 |
| 9 | **宽度与布局**：wA、wS、wN 在 390 px 与 1180 px 下按“宽度”表排版，不溢出；390 px 下项目列每格 ≥ 8rem，单词与记号各 1 个矩形，最宽值单元格 1 个矩形 | 组件测试 + 慢测 |
| 10 | **bundle**：首屏 ≤ +130 B；新路由 ≤ 20,480 B；公司页 ≤ +128 B；面板 ≤ +450 B；`src/app/nav-search.tsx` ±0（不加别名）；其余 ±0。按 FAMA-64 的方式取证（预算串见“性能”）；base 为 PR 的实际 base；PR 附最终 head 的 Linux bundle 原始数据与 `RESULT` 行（规则 8）。超出或有未列项变化时停下，按规则 17 报 TL，不得为了通过而在预算串里加项 | bundle-measure + PR 正文 |
| 11 | **端到端与计数**：GUI 走查与 HTTP 端到端按上节；全仓样例数 60（MA 27 个）、✦ 范围 85、导航 81、迁移 039；UI-20 的 t1 含 MA-27 的“资本结构”组；PR 附 P1–P5 逐行回应与 P3 分类 | 慢测 + HTTP 测试 + 教材契约测试 |
| 12 | **D1253 自查与 CI**：往返与窄屏两项按“D1253 自查”在真实 Chrome 做完，结果附在 PR 正文；请求评审前最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | PR 正文 + run 链接 |
| 13 | **PR 正文与耗时**：第一行任务书行（规则 22）；调用点清单；本文用例的复算命令原样重跑（规则 34）；新增测试文件设计目标 ≤ 10 s，按 D1179 有效样本判定 ≤ 15 s（规则 37）；合并前按 D1230 更新正文；合并时 UI-20 与 UI-19 都已合并，且本页已改用共享 hook、无本地副本 | PR 正文 |
| 14 | **独立 QA**：在 Demo 窗口外、真实 Windows Chrome 上：<br>(1) 走查样例与用例 b、c、d、g，读中英回答，确认通顺、同义；确认“优先股股利换算为税前”“只比较每股收益，不考虑风险”“不适用”说法正确；<br>(2) ✦ 入口可见，Tab 顺序按上节；<br>(3) 抽查 D1253 两项自查：往返做冷路径；390 px 与红 / 绿主题下用 wA、wS、wN，按“D1253 自查”的阈值量测；<br>(4) 教学开关开、关各读一次回答；<br>(5) 另验 n1 与 ri：结果区不显示旧结果，✦ 不发送解读请求 | QA 回执 |
| 15 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能、可读性、R3

- **性能**：纯计算，同步重算，只有 BigInt 乘除与比较；解读请求在服务端 < 50 ms（不含 AI）。
- **预算组成**（规则 9）：同 FAMA-64：首屏约 100 B，余量约 30 B；新路由约 10 KB；公司页目录一行约 64 B；面板约 400 B。
- **预算串**（OPS-03 `budgets` 输入，语法见 `scripts/measure/README.md`；未列出的项一律须 ±0）：

  ```text
  --first-screen +130 --route src/financial-leverage/FinancialLeverage.tsx=+20480 --chunk src/financial-leverage/FinancialLeverage.tsx=+20480 --chunk assets/<页面 CSS>.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  - `<页面 CSS>` 是构建产出的 CSS 键，预期为 `FinancialLeverage`，这是**假设**。开发者先不带预算跑一次，从报告读出新键的准确写法，再带预算跑；两次的 run 链接都贴进 PR。
  - UI-20 合并后，公司页的基线已含其改动；本项的 +128 B 只针对一行目录。
- **可读性**：按 [roadmap §5](../roadmap.md) ①–⑥ 与 D940。
  - 具名函数各 ≤ 80 行，嵌套 ≤ 3 层；新文件各 ≤ 250 行；PR 列出最长的三个文件与三个函数。
  - 计算与论断分文件：`-fields.ts` 只判字段；`-calc.ts` 只算数并判整组规则；`-claims.ts` 只判三个论断。页面结果组件只读 `result`，不在 JSX 里算数。
  - **热点**：
    - `packages/web/test/App.test.tsx` 净增 ≤ 5 行，只追加导航基线；
    - `packages/core/src/textbook/index.ts`（> 400 行）只追加，PR 写明，不在本项拆分。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数与 `fractions.Fraction` 独立复算（金额为分，税率为百分之一，不用浮点）。脚本与输出已入库，只用标准库：
- 脚本：[`FAMA-65-evidence/recompute-fama65.py`](FAMA-65-evidence/recompute-fama65.py)；
- 输出：[`FAMA-65-evidence/recompute-fama65.out.txt`](FAMA-65-evidence/recompute-fama65.out.txt)（Python 3.14.4 生成，189 行，LF 行尾，只含 ASCII）。
- 复跑命令（仓库根目录）：`python design/tasks/FAMA-65-evidence/recompute-fama65.py > out.txt`。
  - 再与入库输出逐行比较，例如 `git diff --no-index --ignore-cr-at-eol design/tasks/FAMA-65-evidence/recompute-fama65.out.txt out.txt`，应无差异。
  - 随机段用固定种子 `random.Random(65)` 与 `random.Random(651)`。
- 开发者在 PR 正文贴同一命令的输出与比较结果（验收 13）。随机段只证明分支可达与不可达，不作测试依据；测试只用上文固定用例。

要点（输出文件中的原行，略去部分行）：

```text
sample: in M 3000000.00 F 1400000.00 I 200000.00 PD 75000.00 T 25.00 N 1000000 dN 200000 dI 200000.00
    EBIT 1,600,000.00
    DOL 1.88
    A: DFL 1.23 DTL 2.31 EPS 0.8125
    B: DFL 1.45 DTL 2.73 EPS 0.8250
    EBIT* 1,500,000.00 EPS* 0.7500
    debt / both
h plan A: DTL 2.14 shown DOL x shown DFL 2.13 equal False
    EPS_A = EPS_B at EBIT*: True
    PD 0: EBIT* same for T 25 and T 0: True
    wA F 0 I 999999900.00 PD 99.98 T 0.01: DFL_A = DTL_A 999,899,999,990,001.00 (22 chars) exact True
    wS EBIT* max (I, PD, dI max, T 99.99, N max, dN 1): 10,000,010,000,899,999,899.99 (29 chars)
    wN EPS_B min (F = M - 0.01, I, PD, dI max, T 0, N 1): -2,999,999,999.9600 (19 chars)
random seed 65 ('equity', 'equityOnly') 1287
unreachable ('debt', 'equityOnly') seen: False
DFL_B > DFL_A whenever both defined: True
EPS order matches choice: True
    h2 M 10000.00 F 9900.00 I 33.00 PD 0: DOL 100.00 DFL_A 1.49 DTL_A 149.25 shown product 149.00 equity / equityOnly
    z M 1.00 F 0.00 I 0.00 PD 0.00 T 0.00 N 298 dN 3 dI 0.01: EBIT 1.00 EBIT* 1.00 exact EBIT* 301/3 EPS 0.0033 / 0.0033 equity / both / ebit
    z+ M 1.00 F 0.00 I 0.00 PD 0.00 T 0.00 N 987 dN 10 dI 0.01: EBIT 1.00 EBIT* 1.00 exact EBIT* 997/10 EPS 0.0010 / 0.0010 debt / both / ebit
    tie c+: eps
    seed 651 ('debt', 'both', 'ebit') 21 first M 0.02 F 0.00 I 0.00 PD 0.00 T 0.00 N 23157898 dN 45404533 dI 0.01
    seed 651 ('indifferent', 'both', 'eps') 0
    seed 651 ('equity', 'neither', 'ebit') 0
```

- 脚本输出的 exact EBIT\* 以分为单位（301/3 分 = 1.00333…）。
- 脚本输出中的 `DTL` 只是总杠杆的简写；代码中用 `totalLeverage`（见“现状缺口”）。
- 开发者的单测须独立实现，不复制脚本。

## 不在范围

- 最优资本结构、企业价值比较法、资本成本比较法；MM 理论与权衡理论。
- 多于两个方案的比较；同时增发股票与借款的混合方案。
- 由销量、单价与单位变动成本推出边际贡献（本量利页已有）；杠杆系数随销量变化的敏感性分析。
- 分录预览；读账、生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1258 | FAMA-65 设计：新增 MA-27 财务杠杆、总杠杆与每股收益无差别点计算器 `/management/financial-leverage`（导航“管理会计”组“预算与规划”子组、最佳现金持有量之后；目录 MA 段紧接 MA-26、在 FA-29 之前；样例数 59 → 60；✦ 范围 84 → 85；导航 80 → 81；迁移 039 不变）。<br>① **口径**：两种筹资方案（甲增发普通股、乙增加债务）只按每股收益比较；优先股股利按 ÷（1 − 税率）换算为税前；不含最优资本结构、企业价值、风险与资本成本；<br>② **输入**：8 个字段（金额与百分比照 MA-26，税率 0–99.99；股数为整数 1–9,999,999,999；M、ΔI 须为正）；1 条整组规则 `ebit_not_positive`（M ≤ F）照 FAMA-62 返回 200 与 `invalid`、不调用 AI；8 键严格对象，服务端重算，白名单出站 7 键、两个方案各 5 键；<br>③ **计算**：精确有理数，显示前舍入一次（比率 2 位、每股收益 4 位、金额到分，远离零）；总杠杆由精确值舍入，不由显示值相乘，差距不限于 0.01（h2）；EBIT\* = I + PD ÷（1 − T）+ ΔI ×（N + ΔN）÷ ΔN；<br>④ **论断**：`choice`（debt / equity / indifferent，按精确 EBIT 与 EBIT\*）、`leverageDefined`（both / equityOnly / neither）与 `shownTie`（none / eps / ebit，显示值相同时三端写明差异来自未舍入的值，`ebit` 时不写两个相同数字的高低比较），在 contracts 子路径 `financial-leverage-claims.ts` 唯一判定；12 个可达分支各有固定见证，15 个不可达；不说最优资本结构、企业价值、财务杠杆风险、资本结构理论，也不说显示值之积等于总杠杆；<br>⑤ **宽度**：DOL 17、DFL 与总杠杆 22、EBIT\* 29、EPS 19 字符，上界可达；<br>⑥ **顺序与门槛**：FAMA-64 合并后开工，UI-20 与 UI-19 都合并后才可合并，并把 MA-27 的“资本结构”组加入 UI-20 的 t1；换公司重置照 FAMA-64，合并前由本项切到共享 hook、删本地副本并重跑自有往返测试（含变异检验），不加入 UI-19 共享矩阵；D1253 两项真实 Chrome 自查都适用；预算首屏 ≤ +130 B、新路由 ≤ 20,480 B、公司页 ≤ +128 B、面板 ≤ +450 B、nav-search ±0，其余 ±0；代码不用裸 `DTL` 标识符；需要独立 QA | 设计（PO 提议，TL 已裁定，照提议通过） | 本文；CPA《财务成本管理》资本结构章；D990；D1134；D1228；D1233；D1253；D1254；D1256；D1257 |
