# FAMA-76 产品定价：成本加成与目标成本（MA-33）

- 来源：[S77](S77.md) 有序 Backlog ②；设计决定 **D1310**（TL 分配编号；本书设计由 PO 决定）。样例号 MA-33；任务书号 FAMA-76（FAMA-75 为 S77 ① FA-38）。MA-33 原是 S76 对“期权价值评估”的暂定号（[S76](S76.md):57，未选）；期权价值评估以后入选时另定样例号。
- **排期**：一个开发位，与 ① [FAMA-75 出租人租赁](FAMA-75-lessor-lease.md)（FA-38）并行，冲突域见下。
- 基线：main `05bca2d`。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏余量充足（本项 ≤ 150 B），不设余量门槛。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-76-product-pricing.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 MA-33” / “Load teaching sample MA-33”。
- **结构照 [FAMA-73](FAMA-73-enterprise-valuation.md)**（MA-32 企业价值评估，`packages/web/src/enterprise-valuation/`）。**凡本文没写的做法，一律照 FAMA-73 的对应小节与实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason` 与 `useSampleDeepLink`（D1298）。登记顺序：`enterpriseValuation` 是 `05bca2d` 上各登记处的末项，本项一律追加在它之后；若 ① FA-38 先合并，则追加在 `lessorLease` 之后。
- **与 FAMA-73 的主要不同**：
  - **9 个字段**，全部非负；产量为整数（`inputMode="numeric"`），其余 `decimal`。
  - **没有整组规则**：任何合法输入都有结果（目标成本可为 0，成本差距可为负）。
  - 并入已有的 MA“短期经营决策”组（与 MA-12 同引用），MA 组数不变。
  - 两个论断 `gap`（高于目标成本 / 不高于）× `fullPrice`（完全成本加成价格高于目标价格 / 不高于），**4 格全部可达**。

## 来由

- **难点**：CPA《财务成本管理》“短期经营决策”章的产品定价部分。学生常错在五处：
  1. 完全成本加成的基数用单位**变动**成本，或把销售和管理费用算进单位制造成本；
  2. 变动成本加成率与完全成本加成率混用：前者要弥补**全部固定成本**并提供利润，所以通常更高；
  3. 单位固定制造费用不随产量变：产量下降时单位成本上升、完全成本加成价格随之上升（用例 d）；
  4. 目标成本法倒过来算：目标成本 = 目标价格 − 目标利润，而不是成本 + 利润；
  5. 把“成本高于目标成本”读成“应当停产”：它只说明要降低多少成本。
- **现状缺口**（`05bca2d` 上实跑）：
  - P1：`git grep -n -I -e "product-pricing" -e "productPricing" -e "ProductPricing" -e '"pp\.' -e "/management/product-p" 05bca2d -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "MA-33" -e "ma33" -e "FAMA-76" 05bca2d -- packages scripts docs/user` 为 0 行。没有已有实现，新标识符、路由、文案键前缀与样例号未被占用。
  - P1′：`git grep -n -I -e "成本加成" -e "目标成本" -e "目标价格" -e "target cost" -e "target price" 05bca2d -- packages scripts docs/user` 有 26 行（9 个文件），全部属于 MA-14 转移定价（成本加成的**内部**转移价格）：`docs/user/management-accounting.md`、`docs/user/teaching-samples.md`、`packages/infra/src/demo-ai-transfer-pricing.ts`、`packages/infra/test/demo-ai-transfer-pricing.test.ts`、`packages/web/src/ai-interpret/interpret-labels-transfer-pricing.ts`、`packages/web/src/management/transfer-pricing-labels.ts`、`packages/web/test/transfer-pricing-keys.test.tsx`、`transfer-pricing-ties.test.tsx`、`transfer-pricing.test.tsx`。本项**不改**这些文件：它们只检查转移定价页。
  - P2：✦ 范围 93 个（`git --no-pager grep -c "kind: z.literal(" 05bca2d -- packages/core/src/contracts/ai-interpret.ts`），导航 89 个入口（`git --no-pager grep -c "{ to: " 05bca2d -- packages/web/src/app/navigation.ts`），样例 69 个（`packages/infra/test/http/demo-textbook.test.ts:186`）。
- **与已有页面的区别**：
  - MA-14 转移定价（`/management/transfer-pricing`）定**分部之间**的内部价格；本页定**对外**售价。两页不共用计算代码，P1′ 的命中不改。
  - MA-12 限制资源下的产品组合（`/management/product-mix`，`packages/web/src/app/navigation.ts:166`）在已定价格下选产品；本页定价格。本页排在它之后。
  - MA-10 特殊订单（`/management/special-order`）判断一笔订单能否接受；本页是常规定价。

## 设计

### 口径（页面固定说明）

- 本页为一种产品计算三种定价参考：**完全成本加成**、**变动成本加成**与**目标成本**。只用单位制造成本；**销售和管理费用不计入单位成本**，由完全成本加成率弥补。这是**教学简化**：变动成本加成的基数也只用单位变动制造成本，不含变动销售和管理费用（教材中变动成本加成的基数有时包含它们）。
- **单位变动成本** VMC = 单位直接材料 + 单位直接人工 + 单位变动制造费用。
- **单位固定制造费用** = 固定制造费用总额 ÷ 产量；**单位制造成本** UMC = VMC + 单位固定制造费用（完全成本法）。
- **完全成本加成价格** P1 = UMC × (1 + 完全成本加成率)；**变动成本加成价格** P2 = VMC × (1 + 变动成本加成率)。
- **目标成本** TC = 目标价格 − 单位目标利润，单位目标利润 = 目标价格 × 目标利润率（利润率按售价计）；**成本差距** = UMC − TC，为正时表示要降低的成本。
- 本页不判断哪种定价“正确”，也不给出售价建议。

### 输入

| 键 | 中文标签 | 英文标签 | 缩写 | 取值 | `inputMode` |
| --- | --- | --- | --- | --- | --- |
| `directMaterials` | 单位直接材料 | Unit direct materials | DM | 0.01–999,999.99 | `decimal` |
| `directLabour` | 单位直接人工 | Unit direct labour | DL | 0–999,999.99 | `decimal` |
| `variableOverhead` | 单位变动制造费用 | Unit variable overhead | VOH | 0–999,999.99 | `decimal` |
| `fixedOverhead` | 固定制造费用总额 | Total fixed overhead | FOH | 0–999,999,999.99 | `decimal` |
| `quantity` | 产量（件） | Units produced | Q | 1–9,999,999 的整数 | `numeric` |
| `fullCostMarkup` | 完全成本加成率（%） | Full-cost markup (%) | m1 | 0–500.00 | `decimal` |
| `variableCostMarkup` | 变动成本加成率（%） | Variable-cost markup (%) | m2 | 0–1,000.00 | `decimal` |
| `targetPrice` | 目标价格 | Target price | TP | 0.01–9,999,999.99 | `decimal` |
| `targetMargin` | 目标利润率（%） | Target profit margin (%) | tm | 0–99.99 | `decimal` |

- 输入区三组：“单位成本”（“Unit cost”：DM、DL、VOH、FOH、Q）、“成本加成”（“Cost-plus”：m1、m2）、“目标成本”（“Target costing”：TP、tm）。Tab 顺序即上表顺序。
- 字段规则照 MA-32 `packages/core/src/contracts/enterprise-valuation-fields.ts`：20 字符上限，先 `trim` 再查长度；本页无负数，正则不接受 `-`（`-0` 为 `invalid`，同已有非负字段）；百分之一解析导入 `hundredths`；错误顺序 `required` → `invalid` → `out_of_range`；`30%` 为 `invalid`；产量照 FA-14 期数的整数规则（`packages/core/src/contracts/lease-liability.ts:41`–`:56`、`:78`），`10000.0` 为 `invalid`。
- **9 个字段始终必填**（空白与 0 含义不同）。
- **DM 下界 0.01**：单位变动成本至少一分，变动成本加成价格才有意义。**TP 下界 0.01**；**tm 上界 99.99%**：目标成本不为负（tm = 99.99% 时 TC 仍 ≥ 0，用例 w3）。
- **无整组规则**；`ai-interpret` 的 `invalid` 只来自字段（HTTP 400）。

### 计算

以分为单位（整数分），百分比以万分之一为单位（R = 10,000），全部用 bigint：

```text
VMC  = DM + DL + VOH                     单位变动成本
FOHu = round(FOH / Q)                    单位固定制造费用
UMC  = VMC + FOHu                        单位制造成本
P1   = round(UMC × (R + m1) / R)         完全成本加成价格（以表中 UMC 为基数）
P2   = round(VMC × (R + m2) / R)         变动成本加成价格
TPr  = round(TP × tm / R)                单位目标利润
TC   = TP − TPr                          目标成本
gap  = UMC − TC                          成本差距（带号）
round = 半分远离零（packages/core/src/contracts/exact-decimal.ts:5 的 roundedUnits；格式化用 :14 的 fixed）
```

- **加成以表中已舍入的 UMC 为基数**：与教材“先算单位成本、再加成”的步骤一致，读者可以用表中两个数核对 P1。只有 FOHu、P1、P2、TPr 四处舍入，其余为已舍入项的和差，表内恒等式 UMC = VMC + FOHu、TC = TP − TPr、gap = UMC − TC 逐分成立。
- t1、t2、t3 各验证一处半分远离零。

### 样例 MA-33

甲公司生产 A 产品，预计年产量 10,000 件：单位直接材料 60 元、直接人工 30 元、变动制造费用 10 元；全年固定制造费用 400,000 元。按完全成本加成 30%、变动成本加成 70% 测算售价；市场调研的目标价格为 175 元，公司要求的目标利润率为售价的 25%（自编，仿教材例题风格；参考 CPA《财务成本管理》“短期经营决策”章）。

| 项目 | 值 |
| --- | --- |
| DM / DL / VOH / FOH / Q | 60.00 / 30.00 / 10.00 / 400,000.00 / 10,000 |
| m1 / m2 / TP / tm | 30.00% / 70.00% / 175.00 / 25.00% |
| VMC 单位变动成本 | 100.00 |
| FOHu 单位固定制造费用 | 40.00 |
| UMC 单位制造成本 | 140.00 |
| P1 完全成本加成价格 | 182.00 |
| P2 变动成本加成价格 | 170.00 |
| TPr 单位目标利润 | 43.75 |
| TC 目标成本 | 131.25 |
| gap 成本差距 | 8.75 |
| 论断 | 高于目标成本（要降低 8.75）；完全成本加成价格高于目标价格 |

### 对照用例

结果列依次为 VMC / FOHu / UMC / P1 / P2 / TP / TPr / TC / gap。

| 用例 | 改动（其余同样例） | 结果 | 论断 gap；fullPrice |
| --- | --- | --- | --- |
| a | m1 = 20 | 100.00 / 40.00 / 140.00 / 168.00 / 170.00 / 175.00 / 43.75 / 131.25 / 8.75 | 高于；不高于 |
| b | tm = 20（差距恰为 0） | 100.00 / 40.00 / 140.00 / 182.00 / 170.00 / 175.00 / 35.00 / 140.00 / 0.00 | 不高于；高于 |
| c | tm = 20、m1 = 25（P1 恰等于 TP） | 100.00 / 40.00 / 140.00 / 175.00 / 170.00 / 175.00 / 35.00 / 140.00 / 0.00 | 不高于；不高于 |
| d | Q = 8000 | 100.00 / 50.00 / 150.00 / 195.00 / 170.00 / 175.00 / 43.75 / 131.25 / 18.75 | 高于；高于 |
| e | FOH = 0 | 100.00 / 0.00 / 100.00 / 130.00 / 170.00 / 175.00 / 43.75 / 131.25 / −31.25 | 不高于；不高于 |
| t1 | FOH = 0.01、Q = 2（0.005 → 0.01） | 100.00 / 0.01 / 100.01 / 130.01 / 170.00 / 175.00 / 43.75 / 131.25 / −31.24 | 不高于；不高于 |
| t2 | DM = 0.10、DL = VOH = FOH = 0、m1 = m2 = 5（0.105 → 0.11） | 0.10 / 0.00 / 0.10 / 0.11 / 0.11 / 175.00 / 43.75 / 131.25 / −131.15 | 不高于；不高于 |
| t3 | TP = 0.10、tm = 5（0.005 → 0.01） | 100.00 / 40.00 / 140.00 / 182.00 / 170.00 / 0.10 / 0.01 / 0.09 / 139.91 | 高于；高于 |
| w1 | DM = DL = VOH = 999999.99、FOH = 999999999.99、Q = 1、m1 = 500、m2 = 1000、TP = 9999999.99、tm = 0 | 2,999,999.97 / 999,999,999.99 / 1,002,999,999.96 / 6,017,999,999.76 / 32,999,999.67 / 9,999,999.99 / 0.00 / 9,999,999.99 / 992,999,999.97 | 高于；高于 |
| w2 | DM = 0.01、其余成本 0、m1 = m2 = 0、TP = 9999999.99、tm = 0 | 0.01 / 0.00 / 0.01 / 0.01 / 0.01 / 9,999,999.99 / 0.00 / 9,999,999.99 / −9,999,999.98 | 不高于；不高于 |
| w3 | tm = 99.99 | 100.00 / 40.00 / 140.00 / 182.00 / 170.00 / 175.00 / 174.98 / 0.02 / 139.98 | 高于；高于 |
| n1 | 任一字段清空 | `required`，无结果 | — |
| n2 | DM = 0；DL = 1000000；FOH = 1000000000；Q = 0 或 10000000；m1 = 500.01；m2 = 1000.01；TP = 0；tm = 100 | `out_of_range`，无结果 | — |
| n3 | DM = 60.001；m1 = `30%`；Q = `10000.0`；DL = `-0`；21 字符 | `invalid`，无结果 | — |
| n3′ | 线上多一个键、少一个键或附带 `result` | 400，模型调用 0 次 | — |
| n4 | tm = 0、m1 = 0、m2 = 0、FOH = 0 | 合法：UMC = P1 = P2 = VMC = 100.00，TC = TP，gap −75.00 | 不高于；不高于 |

表中值（n2–n4 除外）逐字取自 [`recompute-fama76.out.txt`](FAMA-76-evidence/recompute-fama76.out.txt)；n4 是零加成的可读性用例，值由公式直接得出。

### 宽度

- 字段界 ⇒ 0.01 ≤ VMC ≤ 2,999,999.97；0 ≤ FOHu ≤ 999,999,999.99；UMC ≤ 1,002,999,999.96；P1 ≤ 6,017,999,999.76（6 倍 UMC，**16 字符**）；P2 ≤ 32,999,999.67；0 ≤ TPr ≤ TP（tm < 100% 但 TPr 可舍入到 TP，此时 TC = 0.00）；0 ≤ TC ≤ 9,999,999.99；gap ∈ [−9,999,999.98, 1,002,999,999.96]（UMC 取上界且 TC = 0.00 时达到）。
- 结构上界的最宽值 `6,017,999,999.76` 为 **16 字符**（w1）；结果表金额列按 17 字符设计（同 MA-29 至 MA-32），不另设宽度。
- 复算随机段（种子 75，100,000 组，含边界值）：“rows out of bounds: 0”、“rows wider than 16 characters: 0”；TC = 0.00 出现 4,004 组（tm 接近 100% 且 TP 很小）。

### 论断清单（规则 19、23、27、31）

- `gap`：`aboveTarget`（UMC > TC，即 gap > 0）/ `withinTarget`（gap ≤ 0）。
- `fullPrice`：`aboveMarket`（P1 > TP）/ `notAboveMarket`（P1 ≤ TP）。
- 分支格（复算随机段种子 75 见证 **4 / 4**：59,555 / 5,317 / 4,407 / 30,721；且每格都有固定用例）：

  | gap \ fullPrice | aboveMarket | notAboveMarket |
  | --- | --- | --- |
  | aboveTarget | 样例、d、t3、w1、w3 | a |
  | withinTarget | b | c、e、t1、t2、w2、n4 |

  b（gap = 0）归 `withinTarget`、c（P1 = TP）归 `notAboveMarket`，各为边界用例。
- **三端措辞**（页面 Claim、演示回答、AI 指令同义）：
  - 说：各项单位成本与产量；两种加成率与两种加成价格；目标价格、目标利润率、单位目标利润与目标成本；单位制造成本是否高于目标成本、要降低多少；完全成本加成价格是否高于目标价格。
  - 不说：内部转移价格（MA-14）；“应当定价为 X”“应当降价 / 停产 / 接受订单”这类建议；需求弹性、竞争对手、价格歧视等本页未计算的因素；销售和管理费用的金额；企业的经营好坏（本页不读账）；把“高于目标价格”说成“卖不出去”。
- **单一判定**：两个论断只在 contracts 子路径 `product-pricing-claims.ts` 判定；页面、演示、应用层都调用它（规则 31）。`packages/web/src` 中不出现 `productPricingClaims(`。
- **Claim 渲染清单**（D1253 ②；句子在 `product-pricing-claim-text.ts`，照 `enterprise-valuation-claim-text.ts`）。下表即复算 D990 段计长度的原文：

  | 分支 | 中文 | 英文 |
  | --- | --- | --- |
  | gap = aboveTarget | 单位制造成本 {UMC} 高于目标成本 {TC}，要降低 {gap} 才能达到目标利润。 | The unit manufacturing cost of {UMC} is above the target cost of {TC}, so it must fall by {gap} to reach the target profit. |
  | gap = withinTarget | 单位制造成本 {UMC} 不高于目标成本 {TC}，按目标价格能达到目标利润。 | The unit manufacturing cost of {UMC} is not above the target cost of {TC}, so the target price earns the target profit. |
  | fullPrice = aboveMarket | 完全成本加成价格 {P1} 高于目标价格 {TP}。 | The full-cost-plus price of {P1} is above the target price of {TP}. |
  | fullPrice = notAboveMarket | 完全成本加成价格 {P1} 不高于目标价格 {TP}。 | The full-cost-plus price of {P1} is not above the target price of {TP}. |

  明细句（总是追加）：中文“单位变动成本 {VMC}，变动成本加成价格 {P2}。”；英文“Unit variable cost {VMC}; variable-cost-plus price {P2}.”
- **中英教学段**（教学开关开时追加，3 句，逐句同义）：

  | # | 中文 | 英文 |
  | --- | --- | --- |
  | 1 | 完全成本加成法以单位制造成本为基数加成定价，加成要弥补销售和管理费用并提供利润。 | Full-cost-plus pricing adds a markup to unit manufacturing cost; the markup must cover selling and administrative costs and give a profit. |
  | 2 | 变动成本加成法以单位变动成本为基数加成定价，加成要弥补全部固定成本并提供利润。 | Variable-cost-plus pricing adds a markup to unit variable cost; the markup must cover all fixed costs and give a profit. |
  | 3 | 目标成本法从市场可接受的目标价格出发，减去目标利润得到目标成本，单位成本高于目标成本的部分就是要降低的成本。 | Target costing starts from the price the market will accept and deducts the target profit to get the target cost; any unit cost above it must be cut. |

### 结果 JSON 与 ✦ `productPricing`

- **新范围** `productPricing`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的末项 `enterpriseValuation`（`:392`–`:396`）之后（① 先合并则在 `lessorLease` 之后）。本项单独合并后 `kind: z.literal(` **94** 项，两项都合并后 95。回答上限 `:407` 为 1200 字符。
- **线上 `input`**：`core/src/contracts/product-pricing-schema.ts`，恰好 9 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 9 键：`unitVariableCost`（VMC）、`unitFixedOverhead`（FOHu）、`unitManufacturingCost`（UMC）、`fullCostPlusPrice`（P1）、`variableCostPlusPrice`（P2）、`unitTargetProfit`（TPr）、`targetCost`（TC）、`costGap`（gap），都为 `fixed(cents, 2)` 字符串；`claims`（恰好 2 键）。九个输入只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-product-pricing.ts`，照 `demo-ai-enterprise-valuation.ts`）：开头句同 MA-32；正文 = 事实句 + 两条 Claim（先 `gap` 后 `fullPrice`）+ 明细句；教学开关开时由 `demo-ai-interpret.ts` 追加 `"\n\n" + 原理段`。金额用 `demoAmount`；产量用千分位整数；百分比规范到 2 位小数（不加千分位）。
  - 事实句：中文“单位直接材料 {DM}、直接人工 {DL}、变动制造费用 {VOH}，固定制造费用 {FOH}，产量 {Q} 件；完全成本加成率 {m1}%，变动成本加成率 {m2}%；目标价格 {TP}，目标利润率 {tm}%。”；英文“Unit direct materials {DM}, direct labour {DL}, variable overhead {VOH}; fixed overhead {FOH} for {Q} units; full-cost markup {m1}%, variable-cost markup {m2}%; target price {TP}, target margin {tm}%.”
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”
  - 样例（教学开 · 中文，**412** 字符；英文 + 原理 **1,020** 字符）：全文见复算输出末尾。
- **D990**：
  - 登记照 MA-32：`packages/infra/test/support/demo-answer-search-scopes.ts` 的导入（`:131`–`:133`）、论断函数（`:283` 起）、条目（`:496`–`:501`）各自末项之后追加；拆分 `slow` 清单（`:549`）按规则 37 实测决定是否加入。长度守护进入 `packages/infra/test/support/demo-answer-cases.ts`（导入 `:61`、展开 `:136`），新文件 `demo-answer-cases-product-pricing.ts`（照 `demo-answer-cases-enterprise-valuation.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a–e、t1–t3、w1–w3；断言覆盖 4 个分支。
  - **结构上界**：4 个分支 × 中英 × 教学开关，每个占位取最宽合法值（DM、DL、VOH `999,999.99`；FOH `999,999,999.99`；Q `9,999,999`；m1 `500.00`；m2 `1000.00`；TP `9,999,999.99`；tm `99.99`；VMC 12 字符；FOHu 14 字符；UMC、gap 16 字符；P1 16 字符；P2 13 字符；TPr、TC 12 字符）：中文 349 / 中文 + 原理 501 / 英文 648 / **英文 + 原理 1,112**；最宽分支中英都是 `aboveTarget × notAboveMarket`；上限 1200，**余量 88**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即停下报 PO，不得截断回答或放宽上限。
- **登记**（都在 `enterpriseValuation` 的对应行之后追加；① 先合并则在 `lessorLease` 之后；开工时在实际 base 上重验）：

  | 文件 | `05bca2d` 上 MA-32 末项所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | `:71`、`:209`、`:353` |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:54`、`:119` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:122`、`:333` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:139`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:104` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:104`、`:236`（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:152` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:83`、分派 `:212` |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:59`、`:128`、`:196` |
  | `docs/user/ai.md` | MA-32 行 `:107` 之后加一行（写明本页无整组规则）；范围总数写合并时实测值 |

  contracts 子路径三处登记，各在 enterprise-valuation 之后：`packages/core/package.json`（`:186`–`:188`）、`scripts/check-boundaries-data.mjs`（`:230`–`:232` 与 `:402`–`:404`）、`packages/core/test/package-exports.test.ts`（`:189`–`:191`）；新子路径为 `product-pricing`、`product-pricing-claims`、`product-pricing-schema`。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/product-pricing/ProductPricing.tsx`（文件拆分照 `web/src/enterprise-valuation/`：`-form`、`-inputs`、`-result`、`-labels`、`-labels-en`、`use-product-pricing`、`.css`）。结果区两张两列表（项目 / 金额）：
  1. “成本加成定价” / “Cost-plus pricing”，5 行：单位变动成本 / Unit variable cost（VMC）；单位固定制造费用 / Unit fixed overhead（FOHu）；单位制造成本 / Unit manufacturing cost（UMC）；完全成本加成价格 / Full-cost-plus price（P1）；变动成本加成价格 / Variable-cost-plus price（P2）。
  2. “目标成本” / “Target costing”，4 行：目标价格 / Target price（TP）；减：单位目标利润 / Less: unit target profit（TPr）；目标成本 / Target cost（TC）；成本差距（单位制造成本 − 目标成本） / Cost gap (unit manufacturing cost − target cost)（gap），表头注明“负数带负号”。
  3. 表下论断句（先 `gap` 后 `fullPrice`，再明细句），再是固定说明。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读产品定价” / “Interpret the product pricing”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。输入不完整或有误时用共享 `blocked=` 传原因，**不手写 `disabled`**。原因顺序（无整组规则）：

  ```text
  pp.pending（解读中） → 有结果则无原因 → firstFieldReason(state, t, "pp")（pp.fixField / pp.missingField）
  ```

  | 键 | 中文 | 英文 |
  | --- | --- | --- |
  | `pp.pending` | `正在解读。` | `Interpreting.` |
  | `pp.fixField` | `先修正“{field}”。` | `Fix “{field}” first.` |
  | `pp.missingField` | `还缺“{field}”，填完全部输入即显示结果。` | `“{field}” is missing; fill in every input to see the result.` |

  逐字照 MA-32 的 `ev.*` 同名键。本页没有 `pp.outOfScope`（无整组规则）。
- **换公司重置**：共享 `useResetOnCompanyChange`；自有延迟加载往返用例 `packages/web/test/product-pricing-loading.test.tsx`，照 `enterprise-valuation-loading.test.tsx`。
- **让回答过时的入口**：9 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-33`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 9 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：m1 由 `30` 改为 `30.001` → 过时（`invalid`）；改为 `30.0` 或 `030` → 不过时；Q 由 `10000` 改为 `010000` → 不过时。
  - **合法修改**：m1 改为 20（a）→ `fullPrice` 变为 `notAboveMarket`；再把 tm 改为 20、m1 改为 25（c）→ `gap` 变为 `withinTarget`。
  - **第 i 行**：有回答且面板打开时清空 TP：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“目标价格”。
- **Tab 顺序**：DM、DL、VOH、FOH、Q、m1、m2、TP、tm、“载入教学样例 MA-33”、✦，由组件测试断言。
- **输入方式**：`quantity` 为 `inputMode="numeric"`，其余 8 个为 `decimal`，由组件测试逐字段断言。
- **规则 28 布局**：照 MA-32；金额列按 17 字符验证。
- **红绿主题**：负的成本差距用强调色，同时有负号；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/management/product-mix"`（`:168`）之后加 `"/management/product-pricing"`，路径（“价签加加号”：成本加成定价）：

  ```text
  M3 10.5V4A1 1 0 0 1 4 3h6.5l6 6-7.5 7.5zM6.5 6.5h.01M18 14L18 21M14.5 17.5L21.5 17.5
  ```

  84 字符。`design/tasks/UI-23-evidence/nav-icons.json` 在 `"/management/product-mix"`（`:384`）项之后同步加该键（`meaning`：“价签加加号 = 在成本上加成定价”），否则 UI-23 的 t1 失败；[UI-23](UI-23-site-and-nav-icons.md) 映射表在末行之后追加一行并注明“FAMA-76 追加”，`:157` 的计数同步改写，不重排编号（与 ① 都追加时后合并者 rebase）。与 `/trade-quotes`（`icons.tsx:21`，整枚价签）区别在缩小的价签与右下加号；若实现者或 QA 认为不易区分，停下报 PO 换图，不自行改。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-73“D1253 自查”的冷路径与已加载路径；清空的字段改为 TP。
- **窄屏**：390 px，中、英各一次，用 w1、w2、n3（m1 = `30%`）。最宽合法值 16 字符。量测项照 FAMA-73：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长行标签 “Cost gap (unit manufacturing cost − target cost)”，最长字段标签 “Target profit margin (%)”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“完全成本加成率（%）”。”在 ✦ `title` 与页面说明中一致。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-ma33-gui.slow.test.ts`（照 `textbook-sample-ma32-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，样例目录 MA 节“短期经营决策”组的 MA-33 行（排在 MA-12 之后）“打开”；落在 `#/management/product-pricing`，9 个字段已填好，地址里已没有 `sample`。
  2. 两张结果表 9 行与样例逐值相符，论断句为 `aboveTarget` 与 `aboveMarket` 的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **140.00、131.25、8.75、182.00、175.00**，含两句 Claim 原文与明细句（170.00）；Esc 关闭，焦点回 ✦。
  4. **改变论断**：tm 改为 20、m1 改为 25（c）：成本差距 0.00，两条论断都变为“不高于”的本语言句子。
  5. **可见的阻断**：清空 TP：结果区无结果；✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“还缺“目标价格”……”；点击与 Enter 都不发 `/ai/interpret` 请求。TP 改为 `175%`：原因变为“先修正“目标价格”。”。
  6. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts:58`）与 `expectNoOverflow`（`:77`）。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-ma33.ts`（照 `textbook-walkthrough-ma32.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkMa32` 导出（`:62`）之后导出 `walkMa33`；在用例 `walkthrough-ma-4`（`:205`）中 `walkMa32` 调用（`:214`）之后调用，标题 “MA-25 to MA-32” 改为 “MA-25 to MA-33”；文件头 FAMA-73 说明行（`:16`）之后加一行 FAMA-76 说明。该用例超过 60 s 时按 D1134 拆分（另起 `walkthrough-ma-5` 并补一行拆分说明）。步骤（只用键盘）：打开 MA-33 → 核对 9 个结果 → ✦ 回答 → m1 改为 20（a）→ tm 改为 20、m1 改为 25（c）→ Q 改为 8000（d，单位成本上升）→ 清空 TP。390 px 矩阵：w1 中文 / 绿、w2 英文 / 红、n3 中英各一次。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s77-product-pricing.test.ts`，照 `ai-interpret-ma-s76-enterprise-valuation.test.ts`）：样例、a–e、t1–t3 得到完整回答且只含对应取值的说法；n1–n3′ → 400，模型调用 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma33-product-pricing.test.ts`，照 `ma32-enterprise-valuation.test.ts`。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `05bca2d` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0 |
| P1′ | 见“现状缺口”P1′ | 已有命中都属 MA-14 转移定价；本项加入实现后逐条分类 | 26 行 / 9 文件（PR 在 head 上重跑并分类） |
| P3 | `git grep -n -I -e "toHaveLength(69)" -e "样例共 69" -e "69 行" -e "目录 69" <rev> -- packages docs/user scripts` | 样例数 69 → 70，逐条分类 | PR 在实际 base 上重跑，逐条回应（`demo-textbook.test.ts:186` 改；历史行不改，另加本项新行） |
| P4 | `git grep -n -I -e "product-mix" -e "enterprise-valuation" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录 MA 末项、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-32" -e "MA-12" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查标题 | PR 逐文件回应 |

- **计数**（在实际 base 上重跑）：

  | 计数 | `05bca2d` | 本项单独合并后 | 位置 / 命令 |
  | --- | --- | --- | --- |
  | 样例 | 69（MA 32） | **70**（MA 33） | `demo-textbook.test.ts:186`；契约上限 `.max(100)` 不触及 |
  | MA 分组数 | 18 | 18（并入“短期经营决策”组） | `demo-textbook.test.ts:261` `["MA", 32, 18]` → `["MA", 33, 18]`；分组表 `:238` 改为 `["MA", "短期经营决策", ["MA-9", "MA-10", "MA-11", "MA-12", "MA-33"]]` |
  | ✦ 范围 | 93 | **94** | 见 P2 命令 |
  | 导航 | 89 | **90** | 见 P2 命令 |
  | 迁移 | 039 | 039 | — |

  ① FA-38 也合并后：样例 71、范围 95、导航 91；后合并者 rebase 后按实际值改。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateProductPricing(" -e "productPricingClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`productPricingClaims(` 为 0 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “经营决策”子组 → “产品定价”页（限制资源下的产品组合之后），结果区标题旁一个 ✦“解读产品定价”。9 个字段都有效时可按；按下后面板先念页面上实际填的 9 个数，再给两条论断：目标成本差距（样例“单位制造成本 140.00 高于目标成本 131.25，要降低 8.75 才能达到目标利润。”）与价格比较（“完全成本加成价格 182.00 高于目标价格 175.00。”），再念单位变动成本与变动成本加成价格；教学开关开时追加 3 句原理。公司页样例目录的 MA-33 行可直达本页（`?sample=MA-33`）。
2. **阻断时可聚焦、可读原因**：字段为空或有误时，✦ 用共享 `blocked=` 传原因，**点名第一个出问题的字段**（D1280 ②）。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `product-pricing-claim-text.ts` 的同一组句子（规则 31），判定只在 `product-pricing-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；无整组规则，阻断只来自字段。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、三个组标题、9 个字段标签、两张结果表的列头与 9 个行标签、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），在 w1 英文（16 字符）上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦、结果表首行用 `expectInView` 断言；样例与 w1 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附负差距 e 一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/product-pricing` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,112 ≤ 1200（余量 88）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 9 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-ma33.ts`）；计算、论断、句子、字段、schema 分文件。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化用 `roundedUnits` / `fixed`；百分之一解析导入 `hundredths`，不另写；✦ 原因与深链只用 `management/calculator-page.ts`，页面内不出现 `useSearchParams` 与本地 `firstFieldReason` | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" -e "export function firstFieldReason(" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" <head> -- packages/web/src/product-pricing` 为 0 行 |
| 命名 | 标识符前缀 `productPricing`（类型 `ProductPricing*`），文件与目录 `product-pricing*`；页面文案键前缀 `pp.`，导航键 `shell.productPricing`（由路径推出，`navigation.ts:5`）；字段键用上表英文业务名，不用 `dm`、`m1`、`tm` 缩写 | 组件测试断言 `pp.*` 中英键集合相同 |
| 精确计算 | 计算只在 calc 文件一处，用 bigint，不出现 `Math.pow`、`toFixed` | PR 附 `git grep -n -E "Math\.pow|toFixed" <head> -- packages/core/src/contracts/product-pricing*` 为 0 行 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/product-pricing/`；契约 `core/src/contracts/product-pricing*.ts`（`product-pricing`、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/product-pricing.ts` 与 `ai-interpret-scopes/product-pricing.ts`；演示 `infra/src/demo-ai-product-pricing.ts`；标签 `web/src/ai-interpret/interpret-labels-product-pricing.ts`；样例 `core/src/textbook/ma33-product-pricing.ts`、`ma33-product-pricing-contrasts.ts`、`product-pricing-types.ts`、`figures-ma33.ts`；D990 用例文件、E2E、走查、HTTP、场景与页面测试。
- **教材共享面**：
  - `packages/core/src/textbook/catalogue.ts`：路由联合中 `| "/management/enterprise-valuation"`（`:111`–`:112`）之后加 `// FAMA-76 (D1310): MA-33 joins the short-term decisions group; appended after MA-32.` 与新路由；ID 顺序表 `"MA-32"`（`:212`）之后加 `"MA-33"`。
  - `packages/core/src/textbook/catalogue-ma.ts`：figures 导入（`:27`）、ma32 导入（`:70`）、条目（`:221`–`:226`，数组在 `:227` 结束）——各在其后追加。`references` 与 MA-12 相同（`ma12-product-mix.ts:51`–`:54`），按首选书首章（`packages/core/src/contracts/demo-textbook.ts:200`–`:208`）并入“短期经营决策”组，MA 组数不变；以 `textbookSampleGroups` 实际输出为准。
  - `packages/core/src/textbook/index.ts`：MA-32 导出块之后加 MA-33 块（开工时核对行号）。
  - `packages/core/src/contracts/demo-textbook.ts`：FAMA-73 注释与路由（`:118`–`:119`）之后加 FAMA-76 注释与 `"/management/product-pricing"`。
  - `packages/web/src/app/routes.ts`：`:87`（enterprise-valuation）之后；`packages/web/src/app/lazy-pages.ts`：EnterpriseValuation（`:168`–`:170`）之后加 `ProductPricing` 一行。
  - `packages/web/src/app/navigation.ts`：**只加一行** `{ to: "/management/product-pricing" }`，在“经营决策”子组（`shell.nav.decisions`，`:159`）的 `/management/product-mix`（`:166`）之后、子组链接表结束（`:167`）之前。
  - `packages/web/src/ui/labels.ts`：`shell.productPricing` 加在中文 `shell.productMix`（`:71`）与英文（`:224`）之后，值为“产品定价” / “Product pricing”。
  - `packages/web/src/app/icons.tsx` 与 `UI-23-evidence/nav-icons.json`：见“菜单图标”。
  - `packages/infra/test/http/demo-textbook.test.ts`：顺序串 `:75` 中 “MA-32” 之后加 “MA-33”；路由表 `:162` 之后加 `["MA-33", "/management/product-pricing"]`；样例数 `:186` 改为 70；分组表 `:238` 追加 `"MA-33"`；分节计数 `:261` 改为 `["MA", 33, 18]`；来源表 `:470` 之后加 `["MA-33", "/management/product-pricing", "/management/product", "FAMA-76"]`（第 3 列是必须被拒的近似路由，照相邻行取路由前缀；它不是已登记路由，与 MA-12 的 `/management/product-mix` 也不同）。
  - 用户文档：`docs/user/teaching-samples.md` 在 `:97` 之后加“FAMA-76 / MA-33 起样例共 70 个”行（写明并入“短期经营决策”组），在 `:103` 之后加“MA-33 起公司页有 70 行样例目录”行，表格在 MA-32 行（`:172`）之后加 MA-33 行；`docs/user/ui-guide.md` 在 `:231` 之后加一行；`docs/user/management-accounting.md` 在产品组合节（`:107`–`:115`）之后、`## 投资中心业绩评价`（`:117`）之前加 `## 产品定价 \`#/management/product-pricing\``，照产品组合节写输入、教学样例与对照（a、b、c、d、e），并写一句与转移定价（`:131`）的区别。
- **共用文件**（只追加）：“登记”表各文件、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`textbook-walkthrough-samples.ts`、MA 走查慢测、`docs/user/ai.md`；contracts 子路径三处（见“登记”）。
  - 导航与路由基线：`packages/web/test/App.test.tsx` “经营决策”子组列表中 `shell.productMix`（`:560`）之后加一行；`packages/web/test/app-route-table-baseline.ts` 路由表在 FAMA-73 项（`:396`–`:403`）之后加一项（注释 `// FAMA-76 (D1310): appended after enterprise-valuation.`），导航表在 productMix 项（`:887`–`:893`）之后加一项。
  - `scripts/test-shard-weights.json`：按 **D821**，只在文件末尾另起本项新测试文件的键；MA 走查键只由本项按实测更新。⑦ B29（#1165）只改 5 个已有键的值、不动末尾，不冲突；与 ① FA-38 都在末尾追加，后合并者 rebase。权重取值按 D1282 v6 的口径。
- **与 S77 ① FA-38**：唯一共用的是“登记”表各文件、contracts 子路径三处、`demo-answer-*` 两个支持文件、`demo-textbook.test.ts`（不同行）、`catalogue.ts` / `demo-textbook.ts` 路由联合（不同位置）、`ai.md`、`teaching-samples.md`、`ui-guide.md`、`icons.tsx`、`nav-icons.json`、UI-23 映射表末尾与 `scripts/test-shard-weights.json` 末尾；都是追加，后合并者 rebase 并把计数改为实际值。
- **不改**：MA-14 转移定价页与 P1′ 列出的全部文件；MA-12 产品组合页；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与 a–e、t1–t3、w1–w3、n4 的 9 个结果与 2 个论断逐值相符；表内恒等式 UMC = VMC + FOHu、TC = TP − TPr、gap = UMC − TC 逐分成立；P1 以已舍入 UMC 为基数；t1–t3 各一处半分远离零；各值在“宽度”的界内（性质测试，固定种子） | 契约单测 |
| 2 | **字段**：n1–n3 照上表；先 trim 再查长度；`-0` 为 `invalid`；产量不接受小数点；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `product-pricing-claims.ts`；4 个格各有固定见证；b（gap = 0）归 `withinTarget`、c（P1 = TP）归 `notAboveMarket` 各有边界用例 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 与明细句渲染清单中英逐行对应 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 94 项（① 先合并则 95）；严格 9 键；字段错误 → 400，模型调用 0 次；白名单 9 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 4 个分支；结构上界精确断言（中 349 / 中 + 原理 501 / 英 648 / 英 + 原理 1,112）；合法实测最大长度在 PR 分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；产量 `numeric`、其余 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → 点名第一个字段（D1280 ②），无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 140.00、131.25、8.75、182.00、175.00，含两句 Claim 原文与明细句；步骤 4 论断随输入变化；步骤 5 点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录 70 条、MA-33 并入“短期经营决策”组、`["MA", 33, 18]`、顺序串、来源表、路由表、导航 90、用户文档同步；P1′、P3–P5 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“经营决策”子组在产品组合之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：MA 走查步骤与 390 px 矩阵在 CI 通过；用例超过 60 s 时已按 D1134 拆分 | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算） | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、d、e、t1、w1、w2、n3，确认“完全成本加成”“变动成本加成”“目标成本”“单位目标利润”“成本差距”说法正确；d 中产量下降使单位成本与完全成本加成价格上升，读者能从表中看出；e 中负的成本差距读作“不高于目标成本”；“销售和管理费用不计入单位成本”的固定说明可读；侧栏新图标在浅色与深色下可辨、且与“报价单”的价签可区分 | QA 回执 |
| 16 | **界面可读性 5 条** | 慢测、组件测试、PR 截图 |
| 17 | **代码可读性**：FAMA-71 表 + 本书三条补充 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；常数次 bigint 乘除；解读请求服务端 < 50 ms（不含 AI）。
- **预算**：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 | ≤ +150 B | 导航一项 + 路由登记 + 标签键 + 图标路径（84 字符），同 FAMA-73 的推导 |
  | 新路由 `ProductPricing.tsx`（route） | ≤ +45,056 B | 共享入口 + 本页（D1287 通则），含 `calculator-page.ts` 副本 |
  | 新路由 chunk 与页面 CSS chunk | 各 ≤ +20,480 B | 只计本页自身 |
  | 公司页 `Companies.tsx` | ≤ +128 B | 目录一行 |
  | 面板 `interpret-panel.tsx` | ≤ +450 B | 标签登记一行 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的一律 ±0 |

- **预算串**：

  ```text
  --first-screen +150 --route src/product-pricing/ProductPricing.tsx=+45056 --chunk src/product-pricing/ProductPricing.tsx=+20480 --chunk assets/ProductPricing.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  先不带预算跑一次读出准确键（那次即实测），CSS 键不符时以实际键为准并在 PR 写明，再带预算跑；两次 run 链接贴进 PR。实测超过任一项即停下报 PO，不压缩路径、不删图标、不调预算。① 先合并时首屏基线随之变化，仍按 +150 计本项增量。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（金额为分、百分比为万分之一）独立复算，只用标准库：

- 脚本与输出：[`FAMA-76-evidence/recompute-fama76.py`](FAMA-76-evidence/recompute-fama76.py) 与 `recompute-fama76.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-76-evidence/` 下运行 `python recompute-fama76.py > recompute-fama76.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(75)`；末行 `ALL MATCH`。
- 输出覆盖：样例与对照用例 a–e、t1–t3、w1–w3；随机段 100,000 组的恒等式、界值、4 格见证与 TC = 0 计数；D990 结构上界与样例回答长度（中 + 原理 412、英 + 原理 1,020）及全文。
- 随机段只证明可达格与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 销售和管理费用的分摊与全部成本加成；投资报酬率定价法；需求曲线、价格弹性与利润最大化定价；
- 多产品、多批量的定价；撇脂定价、渗透定价等策略；生命周期成本；
- 内部转移价格（MA-14，不改）；租赁或购买决策（S77 Backlog）；期权价值评估（以后另定样例号）；
- 读账、生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1310 | FAMA-76 MA-33 产品定价（S77 ②）（PO 提议，待评审）：<br>① **范围**：一种产品的完全成本加成、变动成本加成与目标成本三种定价参考；路由 `/management/product-pricing`，导航在“经营决策”子组产品组合之后，侧栏名“产品定价”，图标“价签加加号”（D1292 ③）；样例 MA-33（DM 60、DL 30、VOH 10、FOH 400,000、Q 10,000、m1 30%、m2 70%、TP 175、tm 25%；VMC 100、UMC 140、P1 182、P2 170、TC 131.25、差距 8.75），并入 MA“短期经营决策”组（与 MA-12 同引用），MA 组数不变；样例 69 → 70、范围 93 → 94、导航 89 → 90；MA-33 不再留给期权价值评估（以后另定号）；不加迁移；<br>② **字段**：9 个，均必填，全部非负；DM 0.01–999,999.99；DL、VOH 0–999,999.99；FOH 0–999,999,999.99；Q 1–9,999,999 整数；m1 0–500.00%；m2 0–1,000.00%；TP 0.01–9,999,999.99；tm 0–99.99%；<br>③ **无整组规则**，阻断只来自字段；<br>④ **计算**：bigint；只在 FOHu、P1、P2、TPr 四处舍入；P1 以表中已舍入的 UMC 为基数（与教材步骤一致、可从表核对）；其余为和差，表内恒等式逐分成立；半分远离零；销售和管理费用不计入单位成本；<br>⑤ **论断**：`gap`（UMC > TC 为 aboveTarget）× `fullPrice`（P1 > TP 为 aboveMarket），4 格全部可达且各有固定用例；相等归“不高于”；<br>⑥ **✦ 阻断顺序** pending → 有结果无原因 → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298）；<br>⑦ **D990**：结构上界 中 349 / 中 + 原理 501 / 英 648 / 英 + 原理 1,112，余量 88；<br>⑧ **预算**：首屏 ≤ +150 B；新路由 route ≤ +45,056 B，route chunk 与 `assets/ProductPricing.css` 各 ≤ +20,480 B；Companies ≤ +128 B；interpret-panel ≤ +450 B；其余 ±0；首次不带预算的 run 即实测，超出即停；<br>⑨ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；权重新键按 D821 追加在末尾；<br>⑩ 不改 MA-14 转移定价及其 26 行既有命中；不做全部成本加成、投资报酬率定价、需求弹性定价与多产品定价 | 场景 | 本书；`FAMA-76-evidence/`；[S77](S77.md) ②；FAMA-73（D1299）；D1298；D1280 ②；D1292 ③；D990；D1253；D821 |
