# FAMA-87 投资项目敏感分析：最大最小法的临界值与敏感系数（MA-40）

- 来源：[S82](S82.md) 有序 Backlog ②；设计决定 **D1332**（TL 分配编号；题目与设计由 PO 决定，随本书 PR 评审）。样例号 MA-40；任务书号 FAMA-87。题目：CPA《财务成本管理》“投资项目资本预算”章的**投资项目敏感分析**，即最大最小法（各变量使净现值为 0 的临界值）与敏感系数。MA-6 资本预算当时明确把它排除在外（`design/tasks/FAMA-11-13-teaching-samples-2.md:245`“资本预算的项目保存、敏感性与情景分析、税后现金流量的推算。”）。
- **排期**：一个开发位（[S82](S82.md) 位 C），与 S82 ①（FAMA-86，FA-42 权益法转换，D1331，位 B）**并行**；两项可同时开发，后合并者 rebase 并按实际值改写计数（见“冲突域”）。位 A 的 ③（Backlog 38 本地日期）与 ④（B36/B37 结果表可读性）文件与本项不相交。
- 基线：main `c287ae1e`（`c287ae1e442b19d0011577325320a2ad518d8b8f`）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏按 D1324 判定（gzip Δ ≤ +200 B 且原始 Δ ≤ +600 B，见“性能·预算”）。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-87-project-sensitivity.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 MA-40” / “Load teaching sample MA-40”。
- **结构照 [FAMA-85](FAMA-85-convertible-bond.md)**（MA-39 可转换债券筹资，`packages/web/src/convertible-bond/`）：它同时有整数字段与整组规则（200 + `invalid`，`packages/infra/test/http/ai-interpret-ma-s81-convertible-bond.test.ts:193`–`:198`），本页两者都有。**凡本文没写的做法，一律照 FAMA-85 的对应小节与实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason`（`:20`）与 `useSampleDeepLink`（`:35`）（D1298）。`thisMonth` 与 `closedPanel` **只导入，不复制**：`packages/web/src/ui/this-month.ts:5`、`packages/web/src/ai-interpret/closed-panel.ts:7`（MA-39 的写法见 `packages/web/src/convertible-bond/ConvertibleBond.tsx:4`、`:18`）。
- **登记顺序**：`convertibleBond` 是 `c287ae1e` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:447`–`:451`）。S82 ① 的 `equityMethodTransition` 排在它之后，本项 `projectSensitivity` 排在 ① 之后：`convertibleBond` → `equityMethodTransition` → `projectSensitivity`（[S82](S82.md) D1330）。① 未合并时本项直接追加在 `convertibleBond` 之后，① rebase 时插到两者之间。
- **与 FAMA-85、MA-6、MA-1 的主要不同**：
  - **8 个字段**：6 个两位小数（金额 4 个、百分比 2 个），2 个整数（寿命、年销量）；都不带符号。
  - **结果有三张表**：净现值表（7 行）、最大最小法表（5 个变量 × 临界值与变动率）、敏感系数表（5 个变量 × +10% 后净现值与敏感系数）。
  - **2 条整组规则**，依次判定（见“计算”）；命中即 200 + `invalid`，模型调用 0 次。
  - **两个论断**：`runnerUp`（`volume` / `unitVariableCost` / `tie`）与 `adverseTen`（`fragile` + 变量清单 / `robust`），6 个组合都有固定见证；都按**精确值**判定，不比较显示值。
  - **年金现值系数在本页契约里用闭式精确计算，不导入 MA-6 的 `capital-budgeting-exact.ts` 与 `capital-budgeting-irr.ts`**：MA-39 复用 MA-6 的模块后 Vite 拆出共享 chunk，预算须放宽（D1328）；本页只需要等额年金的一个系数，闭式更短，并且不改变共享 chunk 图（见“计算”“性能·预算”）。
  - 与 MA-1 本量利的敏感系数不同：MA-1 的对象是**当期利润**（`packages/core/src/application/management-accounting/cvp.ts:38`、`:157`），本页的对象是**投资项目的净现值**，含折旧抵税与折现，并多了最大最小法临界值与“初始投资”这个变量（见“与已有页面的区别”）。
  - MA-40 加入 MA 节已有的“投资项目资本预算”组（与 MA-6 同组），**MA 组数不变，仍为 21**。

## PO 已定

以下 3 条由 PO 在 S82 计划 PR 中按本书取法定下（D1332），开发中不改；评审若改，须同步改本书与复算脚本并重跑：

1. 整组规则 2 `sensitivity_out_of_range`（任一敏感系数绝对值 > 10,000 或 < 0.1）是为显示宽度与可读性设的教学边界；等价于任一变量的临界值变动率绝对值 < 0.01% 或 > 1,000%。若评审认为过严，可只保留上界，但须重算宽度与 D990 上界。
2. “净现值为正时单价总是最敏感”写成教学句与固定 `TOP` 句，不作为论断取值（复算证明它恒成立，见“论断”）。
3. 临界销量显示两位小数（9,275.95），不取整：最大最小法的临界值是连续量，取整会让“临界值处净现值为 0”不成立。

## 来由

- **难点**：CPA《财务成本管理》“投资项目资本预算”章“投资项目的敏感分析”。学生常错在五处：
  1. 临界值求错对象：最大最小法求的是**使净现值为 0** 的变量取值，不是使利润为 0 的保本点（样例单价临界值 97.10，不是本量利的保本单价 80.00）；
  2. 忽略税与折现：营业现金流量 = (销量 × (单价 − 单位变动成本) − 固定付现成本) × (1 − 税率) + 折旧 × 税率，再乘年金现值系数（样例 180,000.00 × 3.7908 = 682,341.62）；
  3. 初始投资的临界值漏掉折旧抵税：投资增加时折旧与折旧抵税同时增加，临界值不是“现值合计”（样例 701,598.54，不是 682,341.62）；
  4. 敏感系数符号与排序：成本类变量的敏感系数为负，比较的是**绝对值**（样例单位变动成本 −20.72 排在销量 13.81 之前）；
  5. 不知道临界值与敏感系数是同一件事的两面：在本页口径下净现值对每个变量都是线性的，所以临界值变动率 = −1 ÷ 敏感系数（样例单价 −1 ÷ 34.53 = −2.90%）。
- **现状缺口**（`c287ae1e` 上实跑）：
  - P1：`git grep -n -I -e "project-sensitivity" -e "projectSensitivity" -e "ProjectSensitivity" -e '"pjs\.' -e "pjs-" c287ae1e -- packages scripts docs/user` 为 **0 行**；路由、✦ 范围名、文案键前缀 `pjs.` 与 id `pjs-` 都未被占用。`git grep -n -I -w -e "MA-40" -e "ma40" -e "FAMA-87" -e "D1332" c287ae1e -- packages scripts docs/user` 为 0 行。
  - P1′：`git grep -n -I -e "最大最小" -e "临界值" -e "敏感系数" -e "敏感分析" -e "break-even value" c287ae1e -- packages docs/user` 为 **3 行**，都不是投资项目敏感分析：`docs/user/management-accounting.md:392`（MA-1 本量利“各因素单独 +10% 的利润与敏感系数”）、`packages/web/src/management/cvp-labels.ts:116`（`cvp.coefficient`“敏感系数”）、`packages/core/test/application/sales-mix-claims.test.ts:13`（多品种保本点注释）。
  - P1″：`git grep -n -I -e "使净现值为 0" c287ae1e -- packages docs/user` 为 2 行，都是 MA-6 对**内含报酬率**的定义（`packages/infra/src/demo-ai-capital-budget.ts:56`、`packages/web/src/management/capital-budgeting-labels.ts:66`），不是变量的临界值。
  - P2：✦ 范围 104 个（`git --no-pager grep -c "kind: z.literal(" c287ae1e -- packages/core/src/contracts/ai-interpret.ts`）、导航 100 个入口（`git --no-pager grep -c "{ to: " c287ae1e -- packages/web/src/app/navigation.ts`）、样例 80 个（`packages/infra/test/http/demo-textbook.test.ts:197`）；迁移末号 039（`packages/infra/migrations/sqlite/039-accruals.sql`）。
- **与已有页面的区别**（都不改）：
  - MA-6 资本预算（`/management/capital-budgeting`，`docs/user/management-accounting.md:24`–`:35`；✦ 范围 `capitalBudget`）由用户逐年填现金流量，求净现值、内含报酬率与回收期；不推算税后营业现金流量，也不做敏感分析。本页由单价、销量、成本与税率推算等额的税后营业现金流量，再求每个变量的临界值与敏感系数；同一个净现值概念，**不调用、不改 MA-6 的代码**。
  - MA-1 本量利（`docs/user/management-accounting.md:388`、`:392`）的敏感系数是“各因素单独 +10% 的**利润**”（`packages/core/src/application/management-accounting/cvp.ts:89`、`:108`；`packages/web/src/management/cvp-labels.ts:50`、`:53`、`:113`、`:116`），没有税、折旧、折现与初始投资，也没有最大最小法。本页沿用同一“+10%”口径，所以两页的表头可以对读；文案键与计算各自独立。
  - MA-39 可转换债券筹资（`docs/user/management-accounting.md:328`）是本书的结构样板，题目无关。

## 设计

### 口径（页面固定说明）

- 本页由一个投资项目的初始投资、寿命、年销量、单价、单位变动成本、年固定付现成本、所得税税率与折现率，计算年税后营业现金流量与净现值；再用最大最小法求单价、销量、单位变动成本、年固定付现成本与初始投资各自使净现值为 0 的临界值，并求每个变量单独 +10% 时的敏感系数，说明净现值对哪些变量最敏感。
- **教学简化**（固定说明逐条写出）：
  1. 初始投资在第 0 年一次投入，按寿命直线折旧，无残值；不考虑营运资本垫支与回收；
  2. 寿命期内每年销量、单价、成本都相同，营业现金流量在每年年末发生；
  3. 年税后营业现金流量 = (销量 × (单价 − 单位变动成本) − 年固定付现成本) × (1 − 税率) + 年折旧 × 税率；税前营业利润为负时视为可以抵减其他所得；
  4. 每次只让一个变量变动，其余保持基准值；临界值是使净现值恰为 0 的该变量取值（销量可为小数）；
  5. 敏感系数 = 净现值变动百分比 ÷ 变量变动百分比，变量单独 +10%；本页口径下净现值对每个变量都是线性的，所以临界值的变动率 = −1 ÷ 敏感系数；
  6. 论断按精确值判定：敏感系数绝对值恰为 10 时，10% 的不利变动正好使净现值为 0，计入“不利 10% 即不为正”；
  7. 不做情景分析、概率分析与模拟，不考虑风险调整折现率。
- 只计算，不读账，不生成凭证。

### 输入（8 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 | 类型 |
| --- | --- | --- | --- | --- | --- |
| I | `investment` | 初始投资 | Initial investment | 0.01–9,999,999.99 | `decimal`，至多 2 位小数 |
| n | `life` | 寿命（年） | Life (years) | 1–10 | 整数 |
| Q | `volume` | 年销量 | Annual volume | 1–99,999 | 整数 |
| p | `price` | 单价 | Unit price | 0.01–9,999.99 | `decimal`，至多 2 位小数 |
| v | `unitVariableCost` | 单位变动成本 | Unit variable cost | 0.01–9,999.99 | `decimal`，至多 2 位小数 |
| F | `fixedCost` | 年固定付现成本 | Annual fixed cash cost | 0.01–9,999,999.99 | `decimal`，至多 2 位小数 |
| T | `taxRate` | 所得税税率（%） | Income tax rate (%) | 0.00–99.99 | `decimal`，至多 2 位小数 |
| r | `discountRate` | 折现率（%） | Discount rate (%) | 0.01–99.99 | `decimal`，至多 2 位小数 |

- 先 trim 再查长度（20 字符规则），两位小数与整数的正则、`required` → `invalid` → `whole` → `out_of_range` 的判定顺序，**都照 MA-39** `packages/core/src/contracts/convertible-bond-fields.ts`（导入 `fixed` 与 `hundredths`，`:1`–`:2`；整数字段判定 `:11`、`:13`；字段表 `:17`–`:30`；判定函数 `:53`–`:85`）。都不带符号，`-0`、`25%`、`1e3` 为 `invalid`；整数字段 `100.5`、`5.0` 为 `invalid`。新函数 `projectSensitivityFieldWhole` 判定 `life`、`volume`。
- 下限：金额 0.01（为 0 时变动率无定义）；折现率 0.01%（为 0 时“折现”无意义）；税率可为 0。税率上限 99.99%（T = 100% 时临界值公式分母为 0）；折现率同一上限，只为一致。寿命上限 10 年与 MA-39 一致。年固定付现成本下限 0.01：为 0 时它的敏感系数为 0，必然命中整组规则 2，直接不允许更清楚。
- **字段错误用例**：

| # | 改动（其余同样例） | 结果 |
| --- | --- | --- |
| n1 | n = `11` | `life` 超出范围 |
| n2 | Q = `100.5` | `volume` 格式错误（整数字段） |
| n3 | T = `25%` | `taxRate` 格式错误（✦ 点名“所得税税率（%）”） |
| n4 | p 清空 | `price` 的 `required`（✦ 点名“单价”） |
| n5 | r = `0` | `discountRate` 超出范围（下限 0.01） |
| n6 | I = `-0` | `investment` 格式错误（不带符号） |
| n7 | T = `100` | `taxRate` 超出范围 |
| n8 | F = `0` | `fixedCost` 超出范围（下限 0.01） |

### 计算

金额以分、百分比以万分之一（25.00% = 2500，照 `hundredths`，`packages/core/src/contracts/job-costing-field-rule.ts:6`）、寿命与销量以整数表示；精确计算（bigint 与分数），**舍入一律半分远离零**（`roundedUnits`，`packages/core/src/contracts/exact-decimal.ts:5`；本页负数也按绝对值舍入后加负号），每个显示值只舍入一次；两位小数文本用 `fixed`（`:14`）。

| 符号 | 项目 | 公式（精确） | 显示 |
| --- | --- | --- | --- |
| m | 单位边际贡献 | p − v | 2 位 |
| D | 年折旧额 | I ÷ n | 2 位 |
| OCF | 年税后营业现金流量 | (Q × m − F) × (1 − T) + D × T | 2 位 |
| A | 年金现值系数 | Σ_{t=1}^{n} 1 ÷ (1 + r)^t | **4 位** |
| PV | 营业现金流量现值 | OCF × A | 2 位 |
| NPV | 净现值 | PV − I | 2 位 |
| K | 辅助量 | (I ÷ A − D × T) ÷ (1 − T) | 不显示 |
| p* | 单价临界值 | v + (F + K) ÷ Q | 2 位 |
| Q* | 销量临界值 | (F + K) ÷ m | 2 位 |
| v* | 单位变动成本临界值 | p − (F + K) ÷ Q | 2 位 |
| F* | 年固定付现成本临界值 | Q × m − K | 2 位 |
| I* | 初始投资临界值 | (Q × m − F) × (1 − T) × A ÷ (1 − T × A ÷ n) | 2 位 |
| g_x | 变量 x 的变动率（%） | (x* − x) ÷ x × 100 | 2 位，不分组 |
| NPV′_x | 变量 x 单独 +10% 后的净现值 | 用 1.1x 重算 NPV | 2 位 |
| e_x | 变量 x 的敏感系数 | ((NPV′_x − NPV) ÷ NPV) ÷ 10% | 2 位，不分组 |

- **年金现值系数用闭式**：r = num ÷ 10^4，令 g = 10^4 + num，则 A = 10^4 × (g^n − 10^{4n}) ÷ (num × g^n)（精确分数；样例 A = 610510 ÷ 161051）。新函数写在本页契约中（如 `projectSensitivityAnnuity`），**不导入** `packages/core/src/contracts/capital-budgeting-exact.ts` 的 `discounted`（`:36`）、`npvNumerator`（`:52`）、`ExactRate`（`:7`），也不导入 `capital-budgeting-irr.ts`。原因：MA-39 的 `convertible-bond-claims.ts:1` 与 `convertible-bond-calc.ts:1` 导入了这两个模块，第二个路由复用后 Vite 拆出共享 chunk `_capital-budgeting-irr.js`，预算须放宽（D1328）；本页只需一个系数，闭式 6 行以内，不改变共享 chunk 图。复算脚本核对闭式与逐年折现系数之和精确相等。
- **I\* 的推导**：I 同时出现在投资与折旧抵税中：NPV(I) = (Q × m − F)(1 − T)A + (I ÷ n) × T × A − I = 0，解得上式。因为 r > 0 时 A < n，T < 1，分母 1 − T × A ÷ n > 0。
- **恒等式**（复算逐用例核对）：每个临界值代回后精确净现值为 0；g_x × e_x = −1（以小数计，即 g_x% × e_x = −100%）。
- **整组规则**（8 个字段都有效后依次判定，第一条命中即阻断，不再计算后面的值）：
  1. `npv_not_positive`：NPV ≤ 0（净现值不为正，敏感分析没有意义；p ≤ v 时 NPV 必为负，也由本条阻断）；
  2. `sensitivity_out_of_range`：5 个敏感系数中任一个的绝对值 > 10,000 或 < 0.1（等价于任一变动率绝对值 < 0.01% 或 > 1,000%）。
  - 规则 2 不命中时：显示的变动率至少 0.01%、至多 1,000.00%，敏感系数至少 0.10，临界值不超过基准值的 11 倍，表格宽度有界（见“宽度”）。
- **论断**（唯一判定在 `core/src/contracts/project-sensitivity-claims.ts`，都用精确敏感系数）：
  - **单价恒为第一**（不作论断，写入教学句与固定 `TOP` 句）：NPV > 0 时 Q × p × (1 − T) × A = NPV + I × (1 − T × A ÷ n) + Q × v × (1 − T) × A + F × (1 − T) × A，右边每项都为正，所以 |e_p| 严格大于其余四个；复算随机段逐组核对。
  - `runnerUp`（第二敏感）：|e_Q| 与 |e_v| 之比等于 m ÷ v，且销量恒比初始投资、年固定付现成本更敏感（复算核对）。所以 m > v 为 `volume`，m < v 为 `unitVariableCost`，m = v（即 p = 2v）为 `tie`。实现按精确 |e| 排序取第二位，不用显示值。
  - `adverseTen`：|e_x| ≥ 10 的变量按固定顺序（单价、销量、单位变动成本、年固定付现成本、初始投资）列成清单；清单非空为 `fragile`（这些变量单独不利变动 10%，净现值就不为正），为空为 `robust`。
- 最大整数：A 的分母 num × g^n 约 10^4 × (2 × 10^4)^10 ≈ 10^47，**远超 2^53**；计算与比较**必须用 bigint**。

### 样例 MA-40

某项目初始投资 600,000 元，寿命 5 年，直线折旧，无残值；每年销售 10,000 件，单价 100 元，单位变动成本 60 元，年固定付现成本 200,000 元；所得税税率 25%，折现率 10%。输入：I 600000；n 5；Q 10000；p 100；v 60；F 200000；T 25；r 10。

| 项目 | 值 |
| --- | --- |
| 单位边际贡献 | 40.00 |
| 年折旧额 | 120,000.00 |
| 年税后营业现金流量 | 180,000.00 |
| 年金现值系数 | 3.7908 |
| 营业现金流量现值 | 682,341.62 |
| 减：初始投资 | 600,000.00 |
| **净现值** | **82,341.62** |

| 变量 | 临界值 | 变动率（%） |
| --- | --- | --- |
| 单价 | 97.10 | -2.90 |
| 销量 | 9,275.95 | -7.24 |
| 单位变动成本 | 62.90 | 4.83 |
| 年固定付现成本 | 228,962.02 | 14.48 |
| 初始投资 | 701,598.54 | 16.93 |

| 变量 | +10% 后净现值 | 敏感系数 |
| --- | --- | --- |
| 单价 | 366,650.63 | 34.53 |
| 销量 | 196,065.22 | 13.81 |
| 单位变动成本 | -88,243.79 | -20.72 |
| 年固定付现成本 | 25,479.82 | -6.91 |
| 初始投资 | 33,713.98 | -5.91 |

精确值：A = 610510 ÷ 161051，NPV = 13261200000 ÷ 161051。论断：`runnerUp = unitVariableCost`（m 40 < v 60）；`adverseTen = fragile`，清单 [单价、销量、单位变动成本]（|e| 34.53、13.81、20.72 都 ≥ 10）。

- 三张表的**行名与本节逐字一致**（S81 回顾：结果表行名与样例表逐字相同；扣减行带“减：”/“Less:”）。英文行名：Unit contribution margin；Annual depreciation；After-tax operating cash flow；Annuity factor；PV of operating cash flows；Less: initial investment；NPV。变量名中文：单价、销量、单位变动成本、年固定付现成本、初始投资；英文：Price、Volume、Unit variable cost、Fixed cash cost、Investment。

### 对照用例

除注明外同样例。数字全部来自复算输出。

| # | 改动 | 结果 | 论断 |
| --- | --- | --- | --- |
| b | v 40，F 400,000 | NPV 不变 82,341.62；e 34.53 / 20.72 / −13.81 / −13.81 / −5.91 | `volume` / `fragile` [单价、销量、单位变动成本、年固定付现成本] |
| c | v 50，F 300,000 | NPV 不变；e_Q 17.26 与 e_v −17.26 **精确相等**（p = 2v） | `tie` / `fragile` [单价、销量、单位变动成本、年固定付现成本] |
| d | p 150，v 80 | NPV 935,268.64；e 4.56 / 2.13 / −2.43 / −0.61 / −0.52 | `unitVariableCost` / `robust` |
| e | p 150，v 70 | NPV 1,219,577.65；e 3.50 / 1.86 / −1.63 / −0.47 / −0.40 | `volume` / `robust` |
| f | p 150，v 75 | NPV 1,077,423.15；e_Q 1.98 = e_v −1.98 精确相等 | `tie` / `robust` |
| s1 | 只改 v 45 | NPV 508,805.13；e_Q 3.07 | `volume` / `robust`（两个论断都翻转） |
| s2 | 只改 F 100,000 | NPV 366,650.63；e_p 7.75 | `unitVariableCost` / `robust`（只翻 `adverseTen`） |
| t | T 0 | OCF 200,000.00；NPV 158,157.35；e 23.97 / 9.59 / −14.38 / −4.79 / −3.79 | `unitVariableCost` / `fragile` [单价、单位变动成本] |
| n10 | n 10，I 1,000,000 | A 6.1446；NPV 75,299.24；e 61.20 / 24.48 / −36.72 / −12.24 / −11.24 | `unitVariableCost` / `fragile`（五个全列） |
| g | I 7,170、n 1、Q 100、p 100、v 10、F 113、T 0、r 10 | NPV 909.09；e_p **恰为 10** | `volume` / `fragile` [单价] |
| g′ | 同 g，I 7,169.99 | NPV 909.10；e_p 略低于 10，**显示仍为 10.00** | `volume` / `robust` |
| h | I 800、n 1、Q 1,000、p 1,000、v 999、F 20、T 0、r 10 | NPV 90.91；e_p **恰为 10,000**（允许），e_Q 恰为 10 | `unitVariableCost` / `fragile` [单价、销量、单位变动成本] |
| h′ | 同 h，I 800.01 | 阻断 `sensitivity_out_of_range`（e_p > 10,000） | — |
| k | I 8,000、n 1、Q 110、p 100、v 10、F 100、T 0、r 10 | NPV 909.09；e_F **恰为 −0.1**（允许），F 变动率 1000.00% | `volume` / `fragile` [单价] |
| k′ | 同 k，F 99.99 | 阻断 `sensitivity_out_of_range`（|e_F| < 0.1） | — |
| z | 同 k，F 1,100 | NPV **恰为 0** → 阻断 `npv_not_positive` | — |
| z′ | 同 z，I 7,999.99 | NPV 0.01 → 阻断 `sensitivity_out_of_range`（规则 1 不命中，规则 2 命中） | — |
| y | p 60（= v） | NPV −1,054,894.41 → 阻断 `npv_not_positive` | — |
| x | r 20 | NPV −61,689.81 → 阻断 `npv_not_positive` | — |

- **6 个组合见证**：样例（`unitVariableCost` / `fragile`）、d（`unitVariableCost` / `robust`）、b（`volume` / `fragile`）、e（`volume` / `robust`）、c（`tie` / `fragile`）、f（`tie` / `robust`）。
- **改变论断**：由样例只改一个字段即可翻转：v 改为 45（s1，两个论断都翻）、F 改为 100,000（s2，只翻 `adverseTen`）。s2 的净现值恰等于样例单价 +10% 后的净现值（收入增加 100,000 与固定成本减少 100,000 的税后效果相同），可作教学提示，不写进回答。
- **边界**：g / g′（|e| 恰为 10 与略低于 10，显示同为 10.00，论断不同，读者凭口径第 6 条理解）、h / h′（10,000 上界）、k / k′（0.1 下界）、z / z′（净现值恰为 0 与 0.01，规则顺序）、y（p = v）各有固定用例。

### 宽度

- 合法上界（复算“宽度”段，由规则 2 推出）：净现值 ≤ 99,999,999.90（13 字符，因 |e_I| ≥ 0.1 ⇒ NPV ≤ 10 × I）；营业现金流量现值 ≤ 109,999,999.89（14）；年税后营业现金流量 ≤ 219,988,999.78（14）；+10% 后净现值带负号至多 17 字符；临界值金额 ≤ 109,999,999.89（14）、销量 ≤ 1,099,989.00（12）、单价类 ≤ 109,999.89（10）；变动率最宽 `-1000.00`（8）；敏感系数最宽 `-10000.00`（9）；年金现值系数 0.5000–9.9945（6）。
- **宽度见证 w**：I 9,999,999.99、n 10、Q 99,999、p 9,999.99、v 9,790、F 9,999,999.99、T 0、r 0.01（可计算，`unitVariableCost` / `fragile`）：表格值最宽 16 字符（单价 +10% 后净现值 `1,099,366,657.04`；单位变动成本 +10% 后净现值 `-878,524,549.64`）。样例与全部对照用例的表格值最宽 12 字符。复算随机段 4,000 组（种子 87）：宽于上界 0 组。
- 金额按语言分组千位（页面用 `decimalText`，`packages/web/src/management/page-text.ts:24`；演示回答用 `demoAmount`，`packages/infra/src/demo-ai-variance.ts:29`）；年金现值系数、变动率与敏感系数不分组，值列不带 `%`，单位写在列头里。负数用 ASCII `-`。这一点与 MA-1 不同：MA-1 敏感系数列经 `decimalText` 输出 U+2212“−”（`packages/web/src/management/page-text.ts:29`）；本任务接受 ASCII 负号（D1334）。
- **390 px 不横向滚动**（S81 QA：MA-39 逐年表 “Floor value” 一列在 390 px 下需要横向滚动，[S81 评审 Backlog 36](S81.md#sprint-评审与回顾s81)；表头文案 `packages/web/src/convertible-bond/convertible-bond-labels-en.ts:54`）：本页每张表至多 3 列，英文列头只用短词——净现值表 “Item / Value”；最大最小法表 “Variable / Break-even / Change %”；敏感系数表 “Variable / NPV at +10% / Coefficient”；变量名最长 “Unit variable cost”。在 w 与样例上，中英各量一次：三张表 `scrollWidth ≤ clientWidth`、`document.documentElement.scrollWidth ≤ 390`。**若按规则 28 布局在 w 上仍须横向滚动，停下报 PO**（备选：把 +10% 后净现值移入第三张表的下一行，或收窄金额上限，须重跑复算），不自行截断或改范围。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/project-sensitivity-claims.ts`） |
| --- | --- | --- |
| `runnerUp` | `volume` / `unitVariableCost` / `tie` | 精确 |e| 第二大者；并列时为 `tie`（只可能是销量与单位变动成本） |
| `adverseTen` | `fragile`（带清单）/ `robust` | 精确 |e_x| ≥ 10 的变量，按固定顺序 |

随机段计数（4,000 组，种子 87；其中约 5% 取 p = 2v 以覆盖并列）：`volume`/`fragile` 10、`volume`/`robust` 42、`unitVariableCost`/`fragile` 75、`unitVariableCost`/`robust` 28、`tie`/`fragile` 3、`tie`/`robust` 7；整组规则 `npv_not_positive` 2,170、`sensitivity_out_of_range` 1,665；单价恒为第一、临界值代回净现值为 0、g × e = −1 都 0 例外。

### 三端措辞

- **说**：本页实际填入的 8 个值；年折旧、年税后营业现金流量、年金现值系数与净现值的方法句；单价最敏感的固定句（含其敏感系数、临界值与变动率）；`runnerUp` 与 `adverseTen` 的 Claim 原文；教学开关开时的 3 句原理。
- **不说**（演示回答、AI 指令都禁止；本页 `NEVER` 清单）：情景分析、概率、蒙特卡洛、期望值、标准差、实物期权、风险调整；分录；“一定”“保证”；“应当”“建议”（不建议是否投资）。复算脚本对 6 个组合 × 中英全文（教学开）检查清单词 0 处：`情景分析`、`概率`、`蒙特卡洛`、`期望值`、`标准差`、`实物期权`、`风险调整`、`分录`、`一定`、`保证`、`应当`、`建议`、`scenario`、`probabilit`、`monte carlo`、`expected value`、`standard deviation`、`real option`、`risk-adjusted`、`journal`、`guarantee`、`should`、`recommend`。

### Claim 渲染清单

句子在 `core/src/contracts/project-sensitivity-claim-text.ts`（照 `core/src/contracts/convertible-bond-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama87.py` 的 `TOP`、`RUN`、`ADV`），实现须逐字一致：

| 句 | 中文 | 英文 |
| --- | --- | --- |
| 固定句 TOP | 单价的敏感系数 {cp} 绝对值最大，临界值 {pc}，变动率 {pg}%。 | Price is the most sensitive (coefficient {cp}; break-even {pc}, change {pg}%). |
| runnerUp = volume | 其次是销量（敏感系数 {cq}）：单位边际贡献 {m} 高于单位变动成本 {v}。 | Next is volume ({cq}): the unit contribution margin {m} exceeds the unit variable cost {v}. |
| runnerUp = unitVariableCost | 其次是单位变动成本（敏感系数 {cv}）：单位变动成本 {v} 高于单位边际贡献 {m}。 | Next is unit variable cost ({cv}): {v} exceeds the unit contribution margin {m}. |
| runnerUp = tie | 销量与单位变动成本并列其次（敏感系数 {cq} 与 {cv}）：单位边际贡献 {m} 等于单位变动成本。 | Volume and unit variable cost tie next ({cq}, {cv}): the unit contribution margin {m} equals the unit variable cost. |
| adverseTen = fragile | 按本页口径，{list}单独不利变动 10% 就会使净现值不为正。 | On this page's basis, a 10% adverse change in {list} alone leaves NPV not positive. |
| adverseTen = robust | 按本页口径，各变量单独不利变动 10%，净现值仍为正。 | On this page's basis, NPV stays positive after any single 10% adverse change. |

- {list}：中文用“、”连接变量名；英文用 “, ” 连接，最后两项之间用 “ or ”（一项时只写该项）。变量名取“样例 MA-40”节的中英文名，英文在句中小写首字母（price、volume、unit variable cost、fixed cash cost、investment）。
- **方法句**（页面在三张表下、论断句之前显示；回答中在事实句之后）：中文“年折旧 {D}，年税后营业现金流量 {ocf}，年金现值系数 {A}，净现值 {npv}；敏感系数 = 净现值变动百分比 ÷ 变量变动百分比（各变量单独 +10%）。”；英文“Depreciation {D}, after-tax operating cash flow {ocf} a year, annuity factor {A}, NPV {npv}; coefficient = % change in NPV ÷ % change in the variable (each +10% alone).”
- 顺序：方法句 → TOP 句 → `runnerUp` 句 → `adverseTen` 句。金额分组千位；{A} 4 位小数；{cp}、{cq}、{cv}、{pg} 2 位小数不分组，负号 ASCII `-`。
- g′ 的 `robust` 句与表中“10.00”并存：精确值略低于 10，读者凭口径第 6 条理解；`fragile` 只在精确 |e| ≥ 10 时出现。

### 中英教学段

教学开关开时追加，3 句，逐句同义：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 临界值是使净现值为 0 的变量取值，变动率 = −1 ÷ 敏感系数。 | A break-even value makes NPV 0; its change = −1 ÷ the coefficient. |
| 2 | 敏感系数绝对值越大，净现值对该变量越敏感。 | The larger the coefficient's size, the more sensitive NPV is. |
| 3 | 净现值为正时，单价总是最敏感。 | With a positive NPV, price always ranks first. |

### 结果 JSON 与 ✦ `projectSensitivity`

- **新范围** `projectSensitivity`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `convertibleBond`（`:447`–`:451`，数组结尾 `:452`）之后，注释照写为 `// FAMA-87 (D1332): MA-40's eight project sensitivity inputs; the server swaps in its schema.`；① 已合并时在 `equityMethodTransition` 之后。本项合并后 `kind: z.literal(` 比合并时 base 多 1（只有本项时 **105**，①② 都合并后 **106**）。回答上限 1200 字符（`:462`）。
- **线上 `input`**：`core/src/contracts/project-sensitivity-schema.ts`，恰好 8 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次。**整组规则命中 → 200 与 `invalid`（带规则码），模型调用 0 次**，照 MA-39（`ai-interpret-ma-s81-convertible-bond.test.ts:193`–`:198`）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 7 键：`contributionMargin`、`depreciation`、`operatingCashFlow`、`netPresentValue`（两位小数金额字符串）；`annuityFactor`（4 位小数字符串）；`variables`（恰好 5 键 `price`、`volume`、`unitVariableCost`、`fixedCost`、`investment`，每个恰好 4 键 `breakEven`、`change`、`npvAtTenPercent`、`coefficient`，都为字符串）；`claims`（恰好 2 键：`runnerUp` 字符串，`adverseTen` 为 `{ kind, variables }`）。营业现金流量现值不进上下文（= 净现值 + 初始投资）；8 个输入只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-project-sensitivity.ts`，照 `packages/infra/src/demo-ai-convertible-bond.ts`）：开头句与 MA-39 逐字相同（`:14`–`:17`）；正文 = 事实句 + 方法句 + TOP 句 + `runnerUp` Claim + `adverseTen` Claim；教学开关开时追加 `"\n\n" + 原理段`。中文句间不加空格，英文句间一个空格（`:25`）。
  - 事实句：中文“初始投资 {I}，寿命 {n} 年（直线折旧、无残值）；年销量 {Q}，单价 {p}，单位变动成本 {v}，年固定付现成本 {F}；所得税税率 {T}%，折现率 {r}%。”；英文“Investment {I}, {n} years, straight-line, no salvage; volume {Q} a year, price {p}, unit variable cost {v}, fixed cash cost {F} a year; tax {T}%, discount rate {r}%.”（金额与 Q 分组千位。）
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”（照 `demo-ai-convertible-bond.ts:29`–`:32`）。
  - 样例（教学开）中文 **464** 字符；英文 + 原理 **972** 字符；b（467 / 999）；c（478 / 1,024）；d（453 / 938）。全文见复算输出末尾。样例中文回答（教学开）：“演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。初始投资 600,000.00，寿命 5 年（直线折旧、无残值）；年销量 10,000，单价 100.00，单位变动成本 60.00，年固定付现成本 200,000.00；所得税税率 25.00%，折现率 10.00%。年折旧 120,000.00，年税后营业现金流量 180,000.00，年金现值系数 3.7908，净现值 82,341.62；敏感系数 = 净现值变动百分比 ÷ 变量变动百分比（各变量单独 +10%）。单价的敏感系数 34.53 绝对值最大，临界值 97.10，变动率 -2.90%。其次是单位变动成本（敏感系数 -20.72）：单位变动成本 60.00 高于单位边际贡献 40.00。按本页口径，单价、销量、单位变动成本单独不利变动 10% 就会使净现值不为正。”+ 原理段。
- **D990**：
  - 登记照 MA-39（同一批文件，按“登记顺序”追加）；新文件 `demo-answer-cases-project-sensitivity.ts`（照 `demo-answer-cases-convertible-bond.ts`，含本页 `NEVER` 清单）。搜索起点：样例、b–f、s1、s2、t、n10、g、g′、h、k、w；断言覆盖 6 个组合。
  - **结构上界**：6 个组合 × 中英 × 教学开关，每个占位取最宽：I 与 F `9,999,999.99`（12 字符）、p 与 v `9,999.99`（8）、Q `99,999`（6）、百分比 `99.99`、n `10`、D 12、年税后营业现金流量 14、净现值 13、A 6、敏感系数 9、单价临界值 10、变动率 8，不利清单取全部 5 个变量：中文 434 / 中文 + 原理 523 / 英文 846 / **英文 + 原理 1,076**；四格最宽组合都是 `tie` / `fragile`；上限 1200，**余量 124**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 余量 124：措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即停下报 PO，不得截断回答或放宽上限。
- **登记**：与 FAMA-85 同一批文件，按“登记顺序”追加在 `convertibleBond` 之后：`core/src/contracts/ai-interpret-request.ts`（`:82`、`:231`、`:389` 之后）、`core/src/application/ai-interpret-scopes/registry.ts`（`:133`、`:355`）、`request-scope.ts`（`:150`）、`calculator-instructions.ts`（`:65`、`:141`）、`contexts.ts`（`:115`）、`core/src/application/index.ts`（`:163`）、`infra/src/demo-ai-interpret.ts`（`:94`、`:234`）、`infra/test/support/demo-answer-cases.ts`（`:72`、`:158`）、`demo-answer-search-scopes.ts`（`:164`–`:166`、`:388`–`:390`、`:676`–`:681`、`:707`、`:740`）、`web/src/ai-interpret/interpret-labels-calculators.ts`（`:70`、`:150`、`:229`）。`ai-interpret-scopes/index.ts` 在 `c287ae1e` 上没有 `convertibleBond` 行，本项照 MA-39 不加。contracts 子路径三处同 FAMA-85（`packages/core/package.json:219`–`:221`、`packages/core/test/package-exports.test.ts:222`–`:224`、`scripts/check-boundaries-data.mjs:263`–`:265` 与 `:468`–`:470`），新子路径为 `project-sensitivity`、`project-sensitivity-claims`、`project-sensitivity-schema`。`docs/user/ai.md` 在 MA-39 行（`:118`）之后加一行（写明 8 个 `input` 键、2 条整组规则返回 200 与 `invalid`、与 MA-1 本量利敏感系数的区别、范围总数）。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/project-sensitivity/ProjectSensitivity.tsx`（文件拆分照 `web/src/convertible-bond/`：页面、`-form`、`-inputs`、`-labels`、`-labels-en`、`-result`、`use-`、`.css`）。结果区标题用 `pjs.results`“计算结果” / “Results”，`id="pjs-results"`（D1313 ②；照 `ConvertibleBond.tsx:90`–`:92`）。结果区：
  1. 两列表“净现值” / “Net present value”（项目 / 值，Item / Value），7 行，行名见“样例 MA-40”。
  2. 三列表“最大最小法” / “Break-even analysis”：变量 / 临界值 / 变动率（%）；Variable / Break-even / Change %；5 行。
  3. 三列表“敏感系数（各变量单独 +10%）” / “Sensitivity (each +10% alone)”：变量 / +10% 后净现值 / 敏感系数；Variable / NPV at +10% / Coefficient；5 行。
  4. 表下方法句，再是 TOP 句、`runnerUp` 与 `adverseTen` 论断句，再是固定说明（口径 7 条）。
  - 整组规则命中时不显示三张表，只显示 `pjs.rule.<code>` 的说明；字段有问题时照 MA-39 只报字段。
- **整组规则文案**（新键，句式照 `cvb.rule.*`，`packages/web/src/convertible-bond/convertible-bond-labels.ts:45`–`:48`，`-labels-en.ts:42`–`:48`）：
  - `pjs.rule.npv_not_positive`：“净现值不为正，敏感分析没有意义，先修改输入” / “NPV is not positive, so the sensitivity analysis does not apply; change the inputs”
  - `pjs.rule.sensitivity_out_of_range`：“有敏感系数的绝对值高于 10,000 或低于 0.1，超出本页范围，先修改输入” / “A coefficient is above 10,000 or below 0.1 in size, outside this page; change the inputs”
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读投资项目敏感分析” / “Interpret the project sensitivity analysis”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。阻断用共享 `blocked=` 传原因，**不手写 `disabled`**。原因顺序照 MA-39（`ConvertibleBond.tsx:56`–`:61`）：

  ```text
  pjs.pending（解读中） → 有结果则无原因 → 整组规则命中则 pjs.outOfScope → firstFieldReason(state, t, "pjs")（pjs.fixField / pjs.missingField）
  ```

  `pjs.pending`、`pjs.outOfScope`、`pjs.fixField`、`pjs.missingField`、`pjs.stale`、`pjs.issue.required`、`pjs.issue.invalid`、`pjs.issue.whole`、`pjs.issue.range` 的中英文逐字照 MA-39 的 `cvb.*` 同名键（`convertible-bond-labels.ts:36`–`:44`，`-labels-en.ts:33`–`:41`）。
- **换公司重置**：共享 `useResetOnCompanyChange`；自有延迟加载往返用例 `packages/web/test/project-sensitivity-loading.test.tsx`（照 `convertible-bond-loading.test.tsx`）。
- **让回答过时的入口**：8 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-40`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 8 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：p 由 `100` 改为 `100.00` 或 `0100` → 不过时；Q 由 `10000` 改为 `010000` → 不过时；T 由 `25` 改为 `25%` → 过时（`invalid`）；n 由 `5` 改为 `5.0` → 过时（整数字段 `invalid`）。
  - **合法修改**：v 改为 45（s1）→ `runnerUp` 变为 `volume`、`adverseTen` 变为 `robust`；F 改为 100,000（s2）→ 只有 `adverseTen` 变为 `robust`；r 改为 20（x）→ 整组规则，✦ 原因 `pjs.outOfScope`。
  - **第 i 行**：有回答且面板打开时清空 p：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“单价”。
- **Tab 顺序**：I、n、Q、p、v、F、T、r、“载入教学样例 MA-40”、✦，由组件测试断言。
- **输入方式**：n、Q 为 `inputMode="numeric"`，其余 6 个为 `inputMode="decimal"`，写法照 `packages/web/src/convertible-bond/convertible-bond-inputs.tsx:40`，由组件测试逐字段断言。
- **规则 28 布局**：照 MA-39；三张表按 w 验证（见“宽度”的停下条件）。
- **红绿主题**：负数（变动率、敏感系数、+10% 后净现值）只用 `-` 号表示，不用颜色区分正负与论断取值；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **导航**：`packages/web/src/app/navigation.ts` “预算与规划”子组（`shell.nav.budgeting`，`:144`）在 `"/management/capital-budgeting"`（`:149`）之后、`"/management/cost-of-capital"`（`:150`）之前加 `{ to: "/management/project-sensitivity" }`：紧跟同章的资本预算。侧栏名 `shell.projectSensitivity`：“投资项目敏感分析” / “Project sensitivity analysis”（`packages/web/src/ui/labels.ts` 中文 `:61`、英文 `:225` 的 `shell.capitalBudgeting` 之后）。S82 ① 的导航在 FA 侧，与本项不在同一子组。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/management/capital-budgeting"`（`:146`–`:147`，幼苗）之后、`"/management/cost-of-capital"`（`:148`）之前加 `"/management/project-sensitivity"`，路径（“龙卷风图”：一根竖轴，五根自上而下逐渐变短的横条，即敏感分析常用的按敏感程度排序的条形图）：

  ```text
  M12 3v18M5 6h14M7 10h10M8.5 14h7M10 18h4
  ```

  40 字符（复算脚本核对）。已核对 `icons.tsx` 现有图标（`c287ae1e`）中没有这条路径；资本预算是幼苗（`:147`），资本成本是砝码（`:148`），形状不同。`design/tasks/UI-23-evidence/nav-icons.json` 在 capital-budgeting 项（`:332`–`:335`）之后、cost-of-capital 项（`:336`）之前同步加该键（`meaning`：“龙卷风图 = 各变量按敏感程度排序的投资项目敏感分析”）；[UI-23](UI-23-site-and-nav-icons.md) 映射表末行（`:166` 附近，以实际 base 为准）之后追加一行并注明“FAMA-87 追加”，计数行同步改写（与 ① 都合并时按实际行号与计数）。**若实现者或 QA 认为它在 16 px 下与其他条形类图标不易区分，停下报 PO 换图，不自行改。**

### D1253 自查（两项都适用）

- **往返**：照 FAMA-85“D1253 自查”的冷路径与已加载路径；清空的字段改为 p。
- **窄屏**：390 px，中、英各一次，用 w（表格值 16 字符）、样例与 n3（T = `25%`）。量测项照 FAMA-85：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长字段标签 “Annual fixed cash cost”，最长行名 “After-tax operating cash flow”，最长列头 “Coefficient”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、**三张表都不出现横向滚动**、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“所得税税率（%）”。”在 ✦ `title` 与页面说明中一致；x 量整组规则说明与 ✦ 原因“不在本页范围，先修改输入”一致；方法句与 `adverseTen` 句（n10 英文五个变量最长）不横向溢出。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-ma40-gui.slow.test.ts`（照 `textbook-sample-ma39-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，样例目录 MA 节“投资项目资本预算”组的 MA-40 行（MA-6 之后）“打开”；落在 `#/management/project-sensitivity`，8 个字段已填好，地址里已没有 `sample`。
  2. 净现值表 7 行与样例逐值相符（含“减：初始投资”600,000.00 与净现值 82,341.62）；最大最小法表单价一行 97.10 / -2.90；敏感系数表单价一行 366,650.63 / 34.53；方法句、TOP 句、`unitVariableCost` 与 `fragile` 的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **82,341.62、34.53、97.10、-20.72**，含方法句、TOP 句与两句 Claim 原文；Esc 关闭，焦点回 ✦。
  4. **改变论断**：v 改为 `45`（s1）：净现值 508,805.13，论断变为 `volume` 与 `robust` 的本语言句子；再开 ✦，回答引用 **508,805.13** 与 **3.07**。v 改回 `60` 后 F 改为 `100000`（s2）：净现值 366,650.63，`runnerUp` 仍为单位变动成本，`adverseTen` 变为 `robust`；再开 ✦，回答引用 **7.75**。
  5. **整组规则阻断**：再载入样例后 r 改为 `20`（x）：三张表消失，显示“净现值不为正，敏感分析没有意义，先修改输入”；✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。
  6. **点名字段**：r 改回 `10` 后清空 p：原因变为“还缺“单价”……”；p 补回后 T 改为 `25%`（n3）：原因变为“先修正“所得税税率（%）”。”。
  7. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts`）与 `expectNoOverflow`。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-ma40.ts`（照 `textbook-walkthrough-ma39.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkMa39` 导出（`:73`）之后导出 `walkMa40`；按 D1134 新建用例 `walkthrough-ma-11`，标题 “MA-40”，放在 `walkthrough-ma-10`（`:245`）用例之后；文件头 FAMA-85 说明（`:23`）之后加一行 FAMA-87 说明。步骤（只用键盘）：打开 MA-40 → 核对三张表的单价一行与净现值 → ✦ 回答 → v 45（s1）→ 再载入样例并改 F 100000（s2）→ 再载入样例并改 r 20（x）→ 再载入样例并清空 p。390 px 矩阵：w 中文 / 绿、w 英文 / 红、n3 中英各一次。金额与百分数比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s82-project-sensitivity.test.ts`，照 `ai-interpret-ma-s81-convertible-bond.test.ts`）：样例、b–f、s1、s2、t、n10、g、g′、h、k 得到完整回答且只含对应取值的说法；h′、k′、z、z′、y、x → 200 与 `invalid`、规则码与“计算”节一致，模型调用 0 次；n1–n8 → 400，模型调用 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma40-project-sensitivity.test.ts`，照 `ma39-convertible-bond.test.ts`：样例（三张表全部 17 个值）、b–f、s1、s2、g、g′、h、k 的完整计算与论断。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `c287ae1e` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0；head 上只出现本项文件 |
| P1′ | 见“现状缺口”P1′ 的命令 | 没有已有最大最小法与项目敏感系数文案 | 3（都属 MA-1 与多品种保本点）；PR 在 head 上重跑并逐条分类 |
| P3 | `git grep -n -I -e "toHaveLength(80)" -e "样例共 80" -e "80 行" -e "目录 80" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | 4（`docs/user/teaching-samples.md:108`、`:125`，`docs/user/ui-guide.md:240`，`demo-textbook.test.ts:197`）；PR 在实际 base 上重跑，逐条回应（历史行不改，另加本项新行） |
| P4 | `git grep -n -I -e "capital-budgeting" -e "cost-of-capital" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-39" -e "FA-37" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -e "capital-budgeting-exact" -e "capital-budgeting-irr" <rev> -- packages/core/src/contracts/project-sensitivity* packages/web/src/project-sensitivity` | 本页不导入 MA-6 的精确与内含报酬率模块 | head 上 0 行 |

- **计数**（在实际 base 上重跑；只有本项时 +1，①② 都合并后以实际值为准）：

  | 计数 | `c287ae1e` | 只有本项合并 | ①② 都合并 | 位置 / 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 80（MA 39） | 81（MA 40） | **82** | `demo-textbook.test.ts:197` |
  | MA 分组数 | 21 | **21**（加入已有组） | 21 | `demo-textbook.test.ts:277` `["MA", 39, 21]` → `["MA", 40, 21]` |
  | ✦ 范围 | 104 | 105 | **106** | P2 命令 |
  | 导航 | 100 | 101 | **102** | P2 命令 |
  | 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"MA-40"` 加在 `"MA-39"`（`:253`）之后、`"FA-37"`（`:254`）之前；① 的 `"FA-42"` 排在 MA-39 与 MA-40 之间（[S82](S82.md)“… FA-41 MA-39 FA-42 MA-40 FA-37”）。契约顺序串（`demo-textbook.test.ts:75`）末尾为 “… MA-38 FA-41 MA-39 FA-42 MA-40 FA-37”（① 未合并时为 “… FA-41 MA-39 MA-40 FA-37”）。
  - `references` 写 `{ book: "cpa-caiwu-chengben", chapters: ["投资项目资本预算"] }`（与 MA-6 相同，`packages/core/src/textbook/ma6-capital-budgeting.ts:49`）。`textbookSampleSections`（`packages/core/src/contracts/demo-textbook.ts:244`）按章名归组，所以 MA-40 **加入已有组“投资项目资本预算”**，排在 MA-6 之后：分组表 `demo-textbook.test.ts:249` 改为 `["MA", "投资项目资本预算", ["MA-6", "MA-40"]]`；分节计数 `:277` 改为 `["MA", 40, 21]`。组名与位置**以 `textbookSampleGroups`（`demo-textbook.ts:266`）实际输出为准，不符时停下报 PO**。
  - 路由表在 MA-39 行（`demo-textbook.test.ts:181`）之后加 `["MA-40", "/management/project-sensitivity"]`；来源表在 MA-39 行（`:505`）之后加 `["MA-40", "/management/project-sensitivity", "/management/project", "FAMA-87"]`（第三列照相邻行写法，以实际 base 为准）；① 的 FA-42 行按目录顺序排在两者之间。
  - 路由联合 `catalogue.ts` 在 `"/management/capital-budgeting"`（`:18`）之后加 `"/management/project-sensitivity"`，注释 `// FAMA-87 (D1332): MA-40 joins MA-6's capital budgeting group; after MA-6.`；`contracts/demo-textbook.ts` 在 capital-budgeting（`:25`）之后同样追加（注释同上）；`catalogue-ma.ts`：figures 导入在 ma39（`:34`）之后，样例导入在 ma39（`:84`）之后，条目在 MA-39 条目（`:277`–`:282`）之后、数组结尾（`:283`）之前；`textbook/index.ts`：在 MA-39 块（`:558`–`:571`）之后。
  - `routes.ts`（`:40` capital-budgeting 之后、`:41` 之前）、`lazy-pages.ts`（`:190` ConvertibleBond 之后，默认导出写法照 `:190`）、`packages/web/test/App.test.tsx`（导航序列 `:543` capitalBudgeting 之后、`:544` costOfCapital 之前）、`packages/web/test/app-route-table-baseline.ts`（路由块在 capital-budgeting 块 `:38`–`:44` 之后、`:45` 之前，注释 `// FAMA-87 (D1332): appended after capital-budgeting.`；导航行在 capital-budgeting 行 `:897`–`:903` 之后）；以实际 base 为准。
  - 菜单搜索别名 `packages/web/src/app/nav-aliases.ts`（`:56` 附近）不加。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateProjectSensitivity(" -e "projectSensitivityClaims(" -e "projectSensitivityAnnuity(" <head> -- packages/web/src packages/core/src/contracts/project-sensitivity*` 及输出。预期：页面的结果所有者只调用一次计算函数；`projectSensitivityClaims(` 在 `packages/web/src` 中为 0 处；年金现值系数函数在本页契约中只定义一次、只由计算函数调用。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “预算与规划”子组 → “投资项目敏感分析”页（资本预算之后、资本成本之前），结果区标题“计算结果”旁一个 ✦“解读投资项目敏感分析”。8 个字段都有效且不触发整组规则时可按；按下后面板先念页面上实际填的 8 个值，再给方法句（样例“年折旧 120,000.00，年税后营业现金流量 180,000.00，年金现值系数 3.7908，净现值 82,341.62；……”）、TOP 句（“单价的敏感系数 34.53 绝对值最大，临界值 97.10，变动率 -2.90%。”）与两个论断（“其次是单位变动成本（敏感系数 -20.72）：单位变动成本 60.00 高于单位边际贡献 40.00。按本页口径，单价、销量、单位变动成本单独不利变动 10% 就会使净现值不为正。”）；教学开关开时追加 3 句原理。公司页样例目录的 MA-40 行可直达本页（`?sample=MA-40`）。
2. **阻断时可聚焦、可读原因**：整组规则命中时原因为“不在本页范围，先修改输入”，页面同时显示是哪条规则；字段为空或有误时点名**第一个出问题的字段**（D1280 ②）。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5、6 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `project-sensitivity-claim-text.ts` 的同一组句子（规则 31），判定只在 `project-sensitivity-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断来自字段与 2 条整组规则。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、字段组标题、8 个字段标签、三张表的列头与行标签、方法句、TOP 句、论断句、整组规则说明、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），三张表在 w 英文上**不出现横向滚动**。
2. **在视口内**：1440 × 900 下，面板标题、✦、净现值表首行用 `expectInView` 断言；样例与 s1 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 s1、s2 与 x 各一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/project-sensitivity` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,076 ≤ 1200（余量 124）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 8 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。
6. **结果表行名逐字一致**（S81 回顾）：三张表的中英行名、列头与本书“样例 MA-40”“入口、状态与键盘”两节逐字一致，扣减行写“减：初始投资” / “Less: initial investment”；组件测试逐行断言中英行名。
7. **文案出处**（回顾行动项）：PR 正文列出本页每个中英标签所在的 `-labels.ts` / `-labels-en.ts` 的 `path:line`（`pjs.*` 与 `shell.projectSensitivity`），评审逐条对照本书；写死的计数（样例数、目录行数）按 P3 逐条回应，不留旧值。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-ma40.ts`）；计算、论断、句子、字段、schema 分文件。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化复用 `roundedUnits` 与 `fixed`，百分之一解析导入 `hundredths`；整数字段判定照 `convertibleBondFieldWhole` 写法；✦ 原因与深链只用 `management/calculator-page.ts`；`thisMonth` 与 `closedPanel` 只从 `ui/this-month.ts`、`ai-interpret/closed-panel.ts` 导入；五个变量的 +10% 重算走同一个函数，不写五遍 | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" -e "export function firstFieldReason(" -e "export function thisMonth(" -e "export const closedPanel" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" -e "function thisMonth" <head> -- packages/web/src/project-sensitivity` 为 0 行 |
| 共享常量 | 若须新增被多个路由导入的共享常量或小模块，加入 `copyPerImporter`（`packages/web/vite.config.ts:14`–`:19`，CHUNK-01，D974），并先在 bundle 报告确认 | PR 附 bundle 报告 |
| 命名 | 函数与常量前缀 `projectSensitivity`（如 `calculateProjectSensitivity`、`projectSensitivityClaims`），类型前缀 `ProjectSensitivity`，文件与目录 `project-sensitivity*`，✦ 范围 `projectSensitivity`；页面文案键前缀 `pjs.`，导航键 `shell.projectSensitivity`；字段键用上表英文业务名，不用 `I`、`Q`、`p`、`v` 缩写 | 组件测试断言 `pjs.*` 中英键集合相同；PR 附 P1 第一条命令在 head 上的输出 |
| 常量 | 常量只定义一次，calc 与 claims 共用时从一处导出（如变量顺序、10% 的万分之一数 1000、规则 2 的上下界、寿命上限 10） | 评审在 `core/src/contracts/project-sensitivity*.ts` 中检索同名 `const`，不得在两个文件中都有定义 |
| 精确比较 | 论断与整组规则只用 bigint / 精确分数；不比较显示文本、不用浮点 | PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round|Math\.pow|Number\(" <head> -- packages/core/src/contracts/project-sensitivity*` 为 0 行；c、f、g、g′、h、k、z 用例断言 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/project-sensitivity/`；契约 `core/src/contracts/project-sensitivity*.ts`（主文件、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/project-sensitivity.ts` 与 `ai-interpret-scopes/project-sensitivity.ts`；演示 `infra/src/demo-ai-project-sensitivity.ts`；标签 `web/src/ai-interpret/interpret-labels-project-sensitivity.ts`；样例 `core/src/textbook/ma40-project-sensitivity.ts`、`ma40-project-sensitivity-contrasts.ts`、`project-sensitivity-types.ts`、`figures-ma40.ts`；D990 用例文件 `infra/test/support/demo-answer-cases-project-sensitivity.ts`、E2E `textbook-sample-ma40-gui.slow.test.ts`、走查支持文件 `textbook-walkthrough-ma40.ts`、HTTP `ai-interpret-ma-s82-project-sensitivity.test.ts`、场景 `ma40-project-sensitivity.test.ts` 与页面测试 `packages/web/test/project-sensitivity*.test.tsx`。
- **教材共享面、共用文件**（都只追加，与 FAMA-85 同一批）：见“目录位置与分组”“登记”与“导航”“菜单图标”各条；`packages/web/src/ui/labels.ts`；`packages/web/src/app/icons.tsx`；`design/tasks/UI-23-evidence/nav-icons.json` 与 UI-23 计数行；contracts 子路径三处、`demo-answer-*` 两个支持文件、`textbook-walkthrough-samples.ts` 与 MA 走查慢测、`scripts/test-shard-weights.json` 末尾（`:1287` 之后、`:1288` 的 `}` 之前；D821：新键追加在末尾，不改已有键）。
  - 用户文档：`docs/user/teaching-samples.md` 在 FAMA-84 行（`:108`）之后加“FAMA-87 / MA-40 起样例共 N 个”，在 `:125` 之后加“MA-40 起公司页有 N 行样例目录”一行（MA-40 行在“投资项目资本预算”组 MA-6 之后；N 为合并时实际值），表格在 MA-39 行（`:211`）之后加 MA-40 行；`docs/user/ui-guide.md` 在 `:241` 之后加一行；`docs/user/ai.md` 在 `:118` 之后加一行；`docs/user/management-accounting.md` 在 `## 资本预算` 节（`:24`–`:35`）之后、`## 作业成本法`（`:37`）之前加 `## 投资项目敏感分析 \`#/management/project-sensitivity\``，写入口、输入、2 条整组规则、教学样例与对照（b、c、d、s1、s2、x），并写一句与 MA-6（逐年现金流量与内含报酬率）、MA-1（利润的敏感系数）的区别。**逐行检查句末不被截断**（S76+S77 回顾行动项）。
- **与 S82 ①（FAMA-86，FA-42，位 B）并行**：允许（[S82](S82.md)“① ∥ ②”）。两项导航不在同一子组，图标插入点不同，走查文件不同（① 改 FA 走查，本项改 MA 走查），`catalogue-fa.ts` 只 ① 改、`catalogue-ma.ts` 只本项改，都不加迁移。共用文件只有追加冲突：`ai-interpret.ts` 等登记处、目录 ID 顺序表与契约顺序串、`textbook/index.ts`、`contracts/demo-textbook.ts`、`demo-textbook.test.ts` 的计数、路由表与来源表、`routes.ts`、`lazy-pages.ts`、`App.test.tsx`、`app-route-table-baseline.ts`、`labels.ts`、`icons.tsx`、`nav-icons.json` 与 UI-23 计数行、用户文档计数行（`teaching-samples.md`、`ui-guide.md`、`ai.md`、`management-accounting.md`）、`scripts/test-shard-weights.json` 末尾。**后合并者 rebase**：保持“登记顺序”与目录顺序 “… FA-41 MA-39 FA-42 MA-40 FA-37”，并把样例、范围、导航与用户文档中的 N 改为实际值（①② 都合并后 82 / 106 / 102）。
- **与位 A（S82 ③ Backlog 38 本地日期；④ B36/B37 在 FA-41、MA-39 页面上的结果表可读性）**：文件不相交。**位 B、位 C 都不得修改 `packages/web/src/ui/this-month.ts`**（③ 独占，[S82](S82.md) D1330）；本页只导入 `thisMonth`。④ 改 MA-39 页面文件时，本项照抄的是“写法”而不是文件，不受影响；④ 若改变了表头或行名约定，后合并者按合并时的约定对齐，由 PO 在评审中定。
- **不改**：MA-6、MA-1、MA-39 页面与契约（包括 `capital-budgeting-exact.ts`、`capital-budgeting-irr.ts`，本页不导入）；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；`ui/this-month.ts`、`ai-interpret/closed-panel.ts`；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例三张表 17 个值与 b–f、s1、s2、t、n10、g、g′、h、k、w 的结果与论断逐值相符；年金现值系数闭式与逐年折现之和精确相等；随机性质测试（固定种子）断言每个临界值代回净现值精确为 0、g × e = −1、单价恒为第一、宽度在界内 | 契约单测 |
| 2 | **字段**：n1–n8 照上表；先 trim 再查长度；`-0` 与 `25%` 为 `invalid`；整数字段 `100.5`、`5.0` 为 `invalid`；上下界合法、越界 `out_of_range`；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **整组规则与论断**：2 条规则顺序 npv_not_positive → sensitivity_out_of_range（h′、k′、z、z′、y、x）；唯一判定在 `project-sensitivity-claims.ts`，用精确值；6 个组合各有固定见证；c、f 精确并列，g / g′、h、k 边界判定正确 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 渲染清单、方法句、TOP 句与事实句中英逐行对应，与复算脚本逐字一致 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 105 项（①② 都合并后 106）；严格 8 键；字段错误 → 400，整组规则 → 200 与 `invalid`，模型调用都 0 次；白名单 7 键（`variables` 5 × 4 键，`claims` 2 键）；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 6 个组合；结构上界精确断言（中 434 / 中 + 原理 523 / 英 846 / 英 + 原理 1,076）；合法实测最大长度在 PR 分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；2 个 `numeric`、6 个 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → 整组规则 → 点名第一个字段，无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 82,341.62、34.53、97.10、-20.72，含方法句、TOP 句与两句 Claim 原文；步骤 4 改变输入后论断与回答随之变化（引用 508,805.13、3.07、7.75）；步骤 5 整组规则阻断、步骤 6 点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录条数、MA-40 在 MA 节“投资项目资本预算”组 MA-6 之后、分节计数 `["MA", 40, 21]`、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；P3–P6 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“预算与规划”子组在资本预算之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-ma-11` 步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s（D1134） | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文，含三张表在 w 英文下无横向滚动 | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算）；`_capital-budgeting-irr.js` 与 MA-6、MA-39 路由都 ±0 | bundle 报告、PR 正文 |
| 15 | **独立 QA**：走查样例与 b、c、d、s1、s2、g、g′、h、k、w、x、n3、n4，确认“临界值”“变动率”“敏感系数”“年税后营业现金流量”说法正确，6 种论断组合与教材结论一致；g′“显示 10.00 仍判 robust”读者能从口径第 6 条理解；与 MA-1 本量利（利润的敏感系数）、MA-6（逐年现金流量与内含报酬率）不混淆；三张表的行名与本书样例表逐字一致；侧栏新图标在浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 7 条** | 慢测、组件测试、PR 截图与正文 |
| 17 | **代码可读性**：FAMA-71 表 + 本书五条补充 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；一次闭式年金现值系数（分母约 10^47 量级的 bigint），5 个临界值各一次有理数运算，5 次 +10% 重算各一次；解读请求服务端 < 50 ms（不含 AI）。
- **预算**（D1324，TL 2026-12-22 批准：每个页面项首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变；原始一项由 `--first-screen-raw` 自动判定）。其余各项以 MA-39 实测为基础（读键 run 51226837890、带预算 run 51228392145：首屏 +117 / 原始 +422；route `src/convertible-bond/ConvertibleBond.tsx` +46,926、chunk +7,937、CSS +467、interpret-panel +216、`_capital-budgeting-irr.js` +727）：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 gzip | ≤ +200 B | D1324。导航一项 + 路由登记 + 标签键 + 图标路径（40 字符，MA-39 为 87 字符）；**预测约 +110** |
  | 首屏原始 | ≤ +600 B | D1324，`--first-screen-raw +600`；**预测约 +400** |
  | 新路由 `ProjectSensitivity.tsx`（route） | ≤ +50,000 B | MA-39 +46,926；本页字段少 4 个、无逐年表、不导入 MA-6 模块，但多两张表与两组变量名；预测 +40,000 至 +46,000 |
  | 新路由 chunk | ≤ +8,800 B | MA-39 +7,937 × 约 1.1 |
  | 页面 CSS `assets/ProjectSensitivity.css` | ≤ +520 B | MA-39 +467 × 约 1.1 |
  | 公司页 `Companies.tsx`（route、chunk 各一） | ≤ +16 B | 目录一行；MA-39 同 |
  | 面板 `interpret-panel.tsx`（route、chunk 各一） | ≤ +245 B | 标签登记一行；MA-39 实测 +216（D1328）；MA-40 实测 +245，按 D1334 放宽 |
  | 共享 chunk `_capital-budgeting-irr.js` | **±0** | 本页不导入 MA-6 模块（P6） |
  | MA-6 `CapitalBudgeting.tsx`、MA-39 `ConvertibleBond.tsx` | **±0** | 同上 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的 route 与 chunk 一律 ±0（`scripts/measure/README.md:87`） |

- **预算串**：

  ```text
  --first-screen +200 --first-screen-raw +600 --route src/project-sensitivity/ProjectSensitivity.tsx=+50000 --chunk src/project-sensitivity/ProjectSensitivity.tsx=+8800 --chunk assets/ProjectSensitivity.css=+520 --route src/companies/Companies.tsx=+16 --chunk src/companies/Companies.tsx=+16 --route src/ai-interpret/interpret-panel.tsx=+245 --chunk src/ai-interpret/interpret-panel.tsx=+245
  ```

  键以读键 run 报告为准；额度不变。先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。①② 并行时各自对自己的 base 取证，后合并者 rebase 后重跑。
- **风险与停下条件**：本页导入的 `exact-decimal.ts`（`:1`–`:2` 说明它单独成文件，就是为了不把 MA-6 其余代码拉进别的路由）与 `job-costing-field-rule.ts` 已被 MA-37、MA-39 等多个路由导入（如 `packages/core/src/contracts/convertible-bond-calc.ts:8`、`convertible-bond-fields.ts:1`–`:2`），预测不产生新的共享 chunk。**实测超过任一项、`_capital-budgeting-irr.js` / MA-6 / MA-39 路由非零、或出现任何未列出的新 chunk，即停下报 PO**，由 PO 按实测改预算（同 D1324、D1328 的做法），不压缩路径、不删图标、不复制 MA-6 代码来绕开。
- **基线命令**（本地，开工与提交前；Demo 窗口内只跑非 Vitest 项）：`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`；测试用 `npm run test:changed`；新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`，Demo 窗口内改由 CI 取证）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction`（金额为分、百分比为万分之一的整数）独立复算，只用标准库：

- 脚本与输出：[`FAMA-87-evidence/recompute-fama87.py`](FAMA-87-evidence/recompute-fama87.py) 与 `recompute-fama87.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-87-evidence/` 下运行 `python recompute-fama87.py > recompute-fama87.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(87)`；末行 `ALL MATCH`。
- 输出覆盖：样例三张表与精确 A、NPV；对照用例 b–f、s1、s2、t、n10、g、g′、h、h′、k、k′、z、z′、y、x 的结果、规则与论断；每个临界值代回净现值为 0、g × e = −1、年金闭式 = 逐年折现之和、单价恒为第一、其次者由 m 与 v 比较决定；宽度上界与见证 w；随机段 4,000 组的 6 个组合与 2 条规则计数、宽度越界 0 组；D990 结构上界、`NEVER` 清单检查与样例、b、c、d 的回答长度及全文；图标路径与长度（40 字符）。显示值、计数、上界都由 `check()` 锁定，漂移即 `MISMATCH`。
- 随机段只证明可达取值与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 情景分析、概率分析、蒙特卡洛模拟；风险调整折现率与确定当量法；实物期权；
- 多个变量同时变动；营运资本垫支与回收；残值与加速折旧；各年不同的销量、价格或成本；
- 寿命超过 10 年；
- MA-1、MA-6、MA-39 页面与契约（都不改，MA-6 模块也不导入）；
- 读账取数；生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1332 | FAMA-87 MA-40 投资项目敏感分析：最大最小法的临界值与敏感系数（S82 ②）（TL 分配编号；题目与设计由 PO 决定，随本书 PR 评审）：<br>① **范围**：由初始投资、寿命、年销量、单价、单位变动成本、年固定付现成本、税率、折现率推算年税后营业现金流量与净现值；用最大最小法求单价、销量、单位变动成本、年固定付现成本、初始投资各自使净现值为 0 的临界值与变动率（初始投资含折旧抵税）；求各变量单独 +10% 的敏感系数；MA-6 当时排除的“敏感性分析”由本页补上，情景分析仍不在范围；路由 `/management/project-sensitivity`，文案键前缀 `pjs.`，导航在“预算与规划”子组资本预算之后，侧栏名“投资项目敏感分析”，图标“龙卷风图”（40 字符，D1292 ③）；样例 MA-40（I 600,000、n 5、Q 10,000、p 100、v 60、F 200,000、T 25%、r 10%；NPV 82,341.62，单价临界值 97.10 / 敏感系数 34.53，`unitVariableCost` / `fragile` [单价、销量、单位变动成本]），加入 MA 节已有组“投资项目资本预算”，MA 组数仍为 21；只有本项合并时样例 81、范围 105、导航 101，与 S82 ① 都合并后 82 / 106 / 102；不加迁移；<br>② **字段**：8 个，均必填，都不带符号；金额 4 个（I、F 0.01–9,999,999.99，p、v 0.01–9,999.99）；百分比 2 个（T 0.00–99.99，r 0.01–99.99）；整数 2 个（n 1–10，Q 1–99,999）；<br>③ **计算**：金额以分、百分比以万分之一的 bigint / 精确分数计算，每个显示值只舍入一次（半分远离零）；年金现值系数用本页闭式，**不导入** MA-6 的 `capital-budgeting-exact.ts` 与 `capital-budgeting-irr.ts`（避免共享 chunk 变化）；敏感系数按单独 +10% 计算，变动率 = −1 ÷ 敏感系数；<br>④ **整组规则**：npv_not_positive → sensitivity_out_of_range（|e| > 10,000 或 < 0.1），命中即 200 与 `invalid`，模型调用 0 次；✦ 原因 `pjs.outOfScope`；<br>⑤ **论断**：`runnerUp`（`volume` / `unitVariableCost` / `tie`）与 `adverseTen`（`fragile` + 清单 / `robust`，|e| ≥ 10 计入），按精确值判定，6 个组合各有见证；单价恒为第一写成教学句与固定句，不作论断；<br>⑥ **登记顺序** `convertibleBond` → `equityMethodTransition`（S82 ①）→ `projectSensitivity`；目录顺序 “… FA-41 MA-39 FA-42 MA-40 FA-37”；后合并者 rebase 并改写计数；<br>⑦ **✦ 阻断顺序** pending → 有结果无原因 → 整组规则 → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298）；`thisMonth` 与 `closedPanel` 只导入；结果区标题用 `pjs.results`，`id="pjs-results"`（D1313 ②）；三张表至多 3 列、英文短列头，390 px 下不横向滚动；结果表行名与样例表逐字一致，扣减行带“减：”/“Less:”（S81 回顾）；<br>⑧ **D990**：结构上界 中 434 / 中 + 原理 523 / 英 846 / 英 + 原理 1,076，余量 124；开头句同 MA-39；<br>⑨ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B；route ≤ +50,000 B、chunk ≤ +8,800 B、`assets/ProjectSensitivity.css` ≤ +520 B、Companies ≤ +16 B、interpret-panel ≤ +230 B，`_capital-budgeting-irr.js` 与 MA-6、MA-39 路由 ±0，其余 ±0；超出或出现新 chunk 即停下报 PO；<br>⑩ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中英各一；走查新建 `walkthrough-ma-11`（D1134）；权重新键按 D821 追加在末尾；位 B、C 不改 `ui/this-month.ts`；不做情景分析、概率分析与多变量同时变动；不改 MA-1、MA-6、MA-39 | 场景 | 本书；`FAMA-87-evidence/`；[S82](S82.md) ②、D1330；D1324；D1328；FAMA-85（D1327）；FAMA-13（D904，MA-6）；`FAMA-11-13-teaching-samples-2.md:245`；D1280 ①②③；D1298；D1292 ③；D1313；D990；D1253；D1134；D821；D974 |
