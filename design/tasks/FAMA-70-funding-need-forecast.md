# FAMA-70 资金需要量预测：销售百分比法（MA-29）

- 来源：[S74](S74.md) 有序 Backlog ⑥（`S74.md:47`，D1274 裁定范围、顺序与“位 3 与 ① 并行”，`S74.md:34`、`:53`、`:62`、`:162`）；设计决定 **D1278**（TL 批准位 3 与编号；本书设计由 PO 决定）。
- **排期**：开发位 3，与 ① 首屏余量回收（D1276）、② UI-18 第 8 步（D1277）**同时开工、并行**，**不等 ①**（`S74.md:62`、`:107`）。
- 基线：main `ed74951`。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。①、② 可能先合并并改动共享面行号，**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件（硬门槛）**：本书 PR 已合并；开工时 main 上实际的 bundle 报告中，首屏距上限 154,700 B 的余量 **≥ 1,124 B**（D1076 ④ 的 1,024 B，`design/tasks/NAV-01s-first-screen-slimming.md:13`，+ 本项 100 B）。现值：首屏 153,550 B（Bundle measure run 50007424336，main `88f717f`，`S74.md:20`），余量 1,150 B，满足。**开工时实测不满足则停下报 TL，改为等 ① 合并**（`S74.md:47`、`:75`）。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围；`S74.md:47`）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（本页改动 UI，两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-70-funding-need-forecast.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 MA-29” / “Load teaching sample MA-29”。
- **结构照 FAMA-68**：见 [FAMA-68 任务书](FAMA-68-dividend-policy.md)（MA-28 股利政策，最近的 MA 计算器，同在“预算与规划”子组）；凡本文没写的做法，一律照 FAMA-68 的对应小节：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法。整组规则（`status: "invalid"`）照 [FAMA-65](FAMA-65-financial-leverage.md)（MA-27）。登记顺序照 [FAMA-69](FAMA-69-accounting-policy-change.md)（`accountingPolicyChange` 是 `ed74951` 上各登记处的末项）。
- **与 FAMA-68 的主要不同**：
  - **7 个字段**（5 个金额、2 个百分比），两个销售收入须为正；有**整组规则** `growth_too_large`（预计销售收入超过基期 2 倍），照 FAMA-65 返回 `invalid`、✦ 以“不在本页范围”阻断。
  - 销售下降（ΔS < 0）合法，ΔS、ΔA、ΔL、融资总需求带号；外部融资额 E 可为负（资金剩余），最宽 **17 字符**（MA-28 为 15）。
  - 两个论断：`sales`（增加 / 减少 / 不变）× `financing`（需外部融资 / 资金剩余 / 恰好为零），9 格中 1 格不可达。

## 来由

- **难点**：销售百分比法是 CPA《财务成本管理》“财务报表分析和财务预测”章（财务预测一节）的核心计算。学生常错在四处：一是把金融资产也按销售百分比外推（只有经营资产、经营负债随销售变动）；二是忘了扣“可动用的金融资产”；三是留存收益增加用基期销售收入而不是预计销售收入计算；四是外部融资额为负时仍说“需要融资”，或把它读成“融资总需求为负”。
- **现状缺口**（`ed74951` 上实跑）：
  - P1：`git grep -n -I -e "销售百分比" -e "资金需要量" -e "fundingNeed" -e "funding-need" -e "外部融资" -e "externalFinancing" -e "融资总需求" ed74951 -- packages scripts docs/user` 为 0 行；`git grep -n -I -i -w -e "MA-29" -e "ma29" -e "FAMA-70" ed74951 -- packages scripts docs/user` 为 0 行。没有已有实现，新标识符、路由与样例号未被占用（`S74.md:34` 引 `6c55a3c` 上同样为 0）。
  - P2：现有 ✦ 范围 89 个（`git --no-pager grep -c "kind: z.literal(" ed74951 -- packages/core/src/contracts/ai-interpret.ts`），导航 85 个入口（`git --no-pager grep -c "{ to: " ed74951 -- packages/web/src/app/navigation.ts`），样例 64 个（`packages/infra/test/http/demo-textbook.test.ts:180`），与 `S74.md:18` 一致。
- **先例**：
  - MA-28 股利政策（FAMA-68，`/management/dividend-policy`，`packages/web/src/app/navigation.ts:151`）：留存收益 = 净利润 − 股利，本页的“留存收益增加 = S1 × P × (1 − d)”是同一关系的预测版；本页不共用其代码（输入与论断不同），只照其字段规则与页面结构。
  - MA-27 财务杠杆（FAMA-65，`navigation.ts:150`）：整组规则的先例——`FinancialLeverageRuleCode`（`packages/core/src/contracts/financial-leverage-calc.ts:13`）、规则函数（`:48–52`）、页面阻断原因 `flv.outOfScope`（`packages/web/src/financial-leverage/FinancialLeverage.tsx:59–64`）、解读拒绝（`packages/core/src/application/ai-interpret-scopes/financial-leverage.ts:60`）。

## 设计

### 口径（页面固定说明）

- **销售百分比法**：假设经营资产、经营负债与销售收入保持基期的百分比不变。预计销售收入变动 ΔS 后，经营资产增加 ΔA = A0 / S0 × ΔS，经营负债（自发性负债，如应付账款、应付职工薪酬）增加 ΔL = L0 / S0 × ΔS。
- **融资总需求** = 净经营资产增加 = ΔA − ΔL。
- 融资总需求先由**可动用的金融资产** F 与**留存收益增加** RE = S1 × P × (1 − d) 满足，其余为**外部融资额** E = 融资总需求 − F − RE。
- E > 0：需要外部融资 E；E < 0：资金剩余 |E|，不需外部融资；E = 0：恰好满足。
- 预计销售收入低于基期时照同一公式计算：ΔA、ΔL 为负（经营资产、经营负债减少，释放资金）。
- 假定预计销售净利率、股利支付率在预测期不变；金融资产与金融负债不随销售变动；不考虑通货膨胀与固定资产的规模经济。

### 输入

| 键 | 中文标签 | 英文标签 | 缩写 | 取值 |
| --- | --- | --- | --- | --- |
| `baseSales` | 基期销售收入 | Base-year sales | S0 | 0.01–999,999,999.99 |
| `forecastSales` | 预计销售收入 | Forecast sales | S1 | 0.01–999,999,999.99 |
| `operatingAssets` | 基期经营资产 | Base-year operating assets | A0 | 0–999,999,999.99 |
| `operatingLiabilities` | 基期经营负债 | Base-year operating liabilities | L0 | 0–999,999,999.99 |
| `netProfitMargin` | 预计销售净利率（%） | Forecast net profit margin (%) | P | 0–100.00 |
| `payoutRatio` | 股利支付率（%） | Dividend payout ratio (%) | d | 0–100.00 |
| `financialAssets` | 可动用的金融资产 | Available financial assets | F | 0–999,999,999.99 |

- 字段规则照 MA-28 `packages/core/src/contracts/dividend-policy-fields.ts`：字段表 `:9–14`、20 字符 `:26`、`trim` `:28`、金额上界 `DIVIDEND_POLICY_MAX_CENTS` `:31`、比例上界 `DIVIDEND_POLICY_MAX_RATIO` `:33`、正则 `NUMBER` `:35`（`/^-?\d+(?:\.\d{1,2})?$/u`，`-0` 读作 0、`-0.01` 读作 `out_of_range`）、单字段判定 `:43–52`；按百分之一解析用 `hundredths`（`packages/core/src/contracts/job-costing-field-rule.ts:6`，`dividend-policy-fields.ts:2` 的导入方式）。错误顺序 `required` → `invalid` → `out_of_range`。
- S0、S1 的下界 0.01 照“正数字段”先例 `packages/core/src/contracts/financial-leverage-fields.ts:17`、`:24`（下界 `1n`）：输入 `0` 为 `out_of_range`。
- **7 个字段始终必填**，包括 F（没有可动用金融资产时填 0）。理由：空白与 0 含义不同，必填使“漏填”与“确为 0”可区分；与 MA-28 全部必填一致（PO 决定，见 D1278 ⑨）。
- **整组规则** `growth_too_large`：S1 > 2 × S0（销售增长超过 100%）。只在 7 个字段都有效时判定。违反时 `{ status: "invalid", issues: [{ path: [], code: "growth_too_large" }] }`；页面结果区只显示规则文案“预计销售收入超过基期的 2 倍，超出本页的销售百分比法假设” / “Forecast sales exceed twice base sales, beyond this page's percentage-of-sales assumption”，不显示旧结果；✦ 为 `blocked`，原因 `fnf.outOfScope`；HTTP 解读请求 200 与 `invalid`，模型调用 0 次（照 FAMA-65，`FAMA-65-financial-leverage.md:102–103`）。理由：①销售百分比法假设资产负债与销售同比例，倍增以上的扩张通常伴随产能、结构变化，教材不在此用该法；②它使 |ΔS| ≤ S0，从而 |ΔA| ≤ A0、|ΔL| ≤ L0，各行宽度有界（见“宽度”）。S1 = 2 × S0 恰好合法（用例 h）。

### 计算

以分为单位（整数分），P、d 以万分之一为单位：

```text
ΔS = S1 − S0                                    销售收入变动（带号）
ΔA = round(A0 × ΔS / S0)                        经营资产增加（带号）
ΔL = round(L0 × ΔS / S0)                        经营负债增加（带号）
N  = ΔA − ΔL                                    融资总需求（净经营资产增加，带号）
RE = round(S1 × P × (10000 − d) / 10000²)       留存收益增加（≥ 0）
E  = N − F − RE                                 外部融资额（> 0 需外部融资，< 0 资金剩余）
round = 半分远离零（packages/core/src/contracts/exact-decimal.ts:5 的 roundedUnits；格式化用 :14 的 fixed）
```

- 每个导出金额只舍入一次：ΔA、ΔL 直接由精确分数 A0 × ΔS / S0 舍入，**不先算出并舍入销售百分比** A0 / S0（教材常先算百分比再乘，两种算法可差 1 分；本页以精确值为准，页面不显示百分比行）。N、E 由已舍入的行加减，所以恒有 N = ΔA − ΔL、E = N − F − RE。
- RE 由 S1 × P × (1 − d) 一次舍入，不先舍入预计净利润。

### 样例 MA-29

甲公司基期（上年）销售收入 10,000,000.00；上年末经营资产 6,000,000.00、经营负债 2,000,000.00。预计本年销售收入 12,000,000.00（增长 20%），预计销售净利率 5%，股利支付率 40%；可动用的金融资产 100,000.00。

| 项目 | 值 |
| --- | --- |
| S0 / S1 | 10,000,000.00 / 12,000,000.00 |
| A0 / L0 | 6,000,000.00 / 2,000,000.00 |
| P / d | 5.00% / 40.00% |
| F | 100,000.00 |
| ΔS 销售收入增加 | 2,000,000.00 |
| ΔA 经营资产增加 | 1,200,000.00（60% × 2,000,000） |
| ΔL 经营负债增加 | 400,000.00（20% × 2,000,000） |
| N 融资总需求 | 800,000.00 |
| F 减：可动用的金融资产 | 100,000.00 |
| RE 减：留存收益增加 | 360,000.00（12,000,000 × 5% × 60%） |
| E 外部融资额 | 340,000.00 |
| 论断 | 销售增加；需要外部融资 |

### 对照用例

| 用例 | 改动（其余同样例） | ΔS / ΔA / ΔL / N / RE / E | 论断 sales；financing |
| --- | --- | --- | --- |
| a | P = 10 | 2,000,000.00 / 1,200,000.00 / 400,000.00 / 800,000.00 / 720,000.00 / −20,000.00 | 增加；资金剩余 |
| a2 | A0 = 2,000,000、L0 = 6,000,000、P = 0、F = 0（D1288） | 2,000,000.00 / 400,000.00 / 1,200,000.00 / −800,000.00 / 0.00 / −800,000.00 | 增加；资金剩余（offsets = absent） |
| b | F = 440,000 | 同样例前 5 项 / 0.00 | 增加；恰好 |
| f | d = 100 | 同样例前 4 项 / 0.00 / 700,000.00 | 增加；需要 |
| h | S1 = 20,000,000（恰为 2 倍，合法） | 10,000,000.00 / 6,000,000.00 / 2,000,000.00 / 4,000,000.00 / 600,000.00 / 3,300,000.00 | 增加；需要 |
| c | S1 = 9,000,000 | −1,000,000.00 / −600,000.00 / −200,000.00 / −400,000.00 / 270,000.00 / −770,000.00 | 减少；资金剩余 |
| c2 | A0 = 2,000,000、L0 = 6,000,000、S1 = 9,000,000、P = 0、F = 0 | −1,000,000.00 / −200,000.00 / −600,000.00 / 400,000.00 / 0.00 / 400,000.00 | 减少；需要（原因句，D1288） |
| c4 | c2 改 P = 5、d = 40（D1288） | −1,000,000.00 / −200,000.00 / −600,000.00 / 400,000.00 / 270,000.00 / 130,000.00 | 减少；需要（原因句；offsets = present） |
| c3 | A0 = L0 = 6,000,000、S1 = 9,000,000、P = 0、F = 0 | −1,000,000.00 / −600,000.00 / −600,000.00 / 0.00 / 0.00 / 0.00 | 减少；恰好 |
| e | S1 = 10,000,000 | 0.00 ×4 / 300,000.00 / −400,000.00 | 不变；资金剩余 |
| e2 | S1 = 10,000,000、F = 0、d = 100 | 全 0.00 | 不变；恰好 |
| d1 | S0 = 0.02、S1 = 0.03、A0 = 0.01，其余 0 | 0.01 / 0.01 / 0.00 / 0.01 / 0.00 / 0.01 | 增加；需要（ΔA 恰为半分，进位） |
| d2 | S0 = 0.02、S1 = 0.01、A0 = 0.01，其余 0 | −0.01 / −0.01 / 0.00 / −0.01 / 0.00 / −0.01 | 减少；资金剩余（负半分远离零） |
| d3 | S0 = 0.03、S1 = 0.04、A0 = 0.01，其余 0 | 0.01 / 0.00 / 0.00 / 0.00 / 0.00 / 0.00 | 增加；恰好（不足半分，舍去） |
| d4 | S0 = S1 = 0.01、P = 50，其余 0 | 0.00 ×4 / 0.01 / −0.01 | 不变；资金剩余（RE 半分进位） |
| d5 | S0 = 0.02、S1 = 0.01、L0 = 0.01，其余 0 | −0.01 / 0.00 / −0.01 / 0.01 / 0.00 / 0.01 | 减少；需要（ΔL 负半分） |
| w1 | S0 = 0.01、S1 = 0.02、A0 = M，其余 0 | 0.01 / M / 0.00 / M / 0.00 / M | 增加；需要 |
| w2 | S0 = 499,999,999.99、S1 = 999,999,999.98、A0 = 0、L0 = M、P = 100、d = 0、F = M | 499,999,999.99 / 0.00 / M / −M / 999,999,999.98 / −2,999,999,999.96 | 增加；资金剩余 |
| w3 | S0 = M、S1 = 0.01、A0 = 0、L0 = M，其余 0 | −999,999,999.98 / 0.00 / −999,999,999.98 / 999,999,999.98 / 0.00 / 999,999,999.98 | 减少；需要 |
| n1 | S0 清空 | `required`，无结果 | — |
| n2 | S0 = 0；或 F = 1000000000；或 P = 100.01；或 F = −0.01 | `out_of_range`，无结果 | — |
| n3 | A0 = 6000000.001；或 21 字符 | `invalid`，无结果 | — |
| n4 | S1 = 20,000,000.01 | 整组规则 `growth_too_large`，无结果；✦ `blocked`（不在本页范围） | — |
| n3′ | 线上多一个键、少一个键或附带 `result` | 400，模型调用 0 次 | — |

M = 999,999,999.99。半分三例照“防止打回”（`S73.md:81`）：d1 半分进位、d2 负半分远离零、d3 不足半分舍去；d4、d5 另证 RE 与 ΔL 的同一规则。c 系列说明销售下降时经营资产、经营负债同比例减少（释放资金），c2 为“经营负债减少多于经营资产减少”时下降也需外部融资的反例。销售减少且需外部融资这一格恒有 N > 0 且 |ΔL| > |ΔA|，Claim 在销售句与融资句之间加原因句“经营负债减少得更多，净经营资产反而增加。”（D1288）。

### 宽度

- 字段界 0 ≤ A0、L0、F ≤ M，0 < S0、S1 ≤ M，整组规则 S1 ≤ 2 × S0 ⇒ −S0 < ΔS ≤ S0 ⇒ |ΔA| ≤ A0、|ΔL| ≤ L0；RE ≤ S1 ≤ M。所以 ΔS、ΔA、ΔL、N ∈ [−M, M]（N = ΔA − ΔL，两者在销售增加时同为非负、减少时同为非正），RE、F ∈ [0, M]：无符号 14 字符，带负号 15 字符。
- E = N − F − RE ∈ [−2,999,999,999.96, M]：下界由 w2 达到（N = −M 须 ΔS = S0，此时 S1 = 2 × S0 为偶数分，RE 至多 999,999,999.98），带负号 `-2,999,999,999.96` **17 字符**；上界由 w1 达到。复算随机段（种子 70，200,000 组，含边界值）所有行都在各自的界内。
- 结果表金额列按 17 字符设计；390 px 量测见“D1253 自查”。

### 论断清单（规则 19、23、27、31）

- `sales`：`increase`（ΔS > 0）/ `decrease`（ΔS < 0）/ `unchanged`（ΔS = 0）。
- `financing`：`need`（E > 0）/ `surplus`（E < 0）/ `none`（E = 0）。
- `offsets`（D1288）：`present`（F + RE > 0）/ `absent`（F = RE = 0），按精确分判定。
- 分支格（3 × 3 × 2 = 18 格，可达 14 格；复算随机段种子 70 见证全部 14 格，D1288）：

  | sales \ financing × offsets | need·present | need·absent | surplus·present | surplus·absent | none·present | none·absent |
  | --- | --- | --- | --- | --- | --- | --- |
  | increase | 样例、f、h | d1、w1 | a、w2 | a2 | b | d3 |
  | decrease | c4 | c2、d5、w3 | c | d2 | 仅复算随机 | c3 |
  | unchanged | **不可达** | **不可达** | e、d4 | **不可达** | **不可达** | e2 |

  不可达：ΔS = 0 ⇒ N = 0 ⇒ E = −F − RE ≤ 0，所以 need 两格不可达；surplus·absent 要求 E < 0 而 F = RE = 0；none·present 要求 F + RE > 0 而 E = 0。测试断言这 4 格不出现。D990 结构上界以 14 个可达组合为分支，搜索起点覆盖固定用例见证的 13 格。
- **三端措辞**（页面 Claim、演示回答、AI 指令同义）：
  - 说：销售收入变动的方向与金额；经营资产、经营负债按销售百分比同比例变动；融资总需求（净经营资产增加）；可动用的金融资产与留存收益增加先满足融资总需求；外部融资额或资金剩余；留存收益增加的算法。
  - 不说：外部融资销售增长比、可持续增长率、内含增长率（不在范围）；融资方式（借款、发股）的选择与资本结构；股利政策的优劣（MA-28）；金融资产、金融负债随销售变动；“融资总需求为负所以需要融资”；资金剩余时的“需要外部融资”；需要外部融资时的“资金剩余”。
- **单一判定**：三个论断（D1288 加 `offsets`）只在 contracts 子路径 `funding-need-forecast-claims.ts` 判定；页面、演示、应用层都调用它（规则 31）。`packages/web/src` 中不出现 `fundingNeedForecastClaims(`（见“调用点”）。
- **Claim 渲染清单**：按 D1253 ②，句子在 `funding-need-forecast-claim-text.ts`（照 `packages/core/src/contracts/dividend-policy-claim-text.ts`：中文 `:36–58`、英文 `:60–82`、教学段导出 `:87`、论断函数 `:129–137`），中英同义。下表即复算 D990 段计长度的原文：

  | 分支 | 中文 | 英文 |
  | --- | --- | --- |
  | sales = increase | 预计销售收入比基期增加 {ΔS}，经营资产与经营负债按销售百分比同比例增加。 | Forecast sales rise by {ΔS}; operating assets and spontaneous liabilities rise in proportion. |
  | sales = decrease | 预计销售收入比基期减少 {ΔS}，经营资产与经营负债按销售百分比同比例减少。 | Forecast sales fall by {ΔS}; operating assets and spontaneous liabilities fall in proportion. |
  | sales = unchanged | 预计销售收入与基期相同，经营资产与经营负债不变。 | Forecast sales equal base sales; operating assets and spontaneous liabilities do not change. |
  | financing = need | 融资总需求 {N} 先由可动用的金融资产 {F} 和留存收益增加 {RE} 满足，还需外部融资 {E}。 | Available financial assets ({F}) and the increase in retained earnings ({RE}) meet part of the total financing need of {N}; {E} must be raised externally. |
  | financing = surplus | 融资总需求 {N} 减去可动用的金融资产 {F} 和留存收益增加 {RE} 后，资金剩余 {E}，无需外部融资。 | The total financing need of {N}, less available financial assets ({F}) and the increase in retained earnings ({RE}), leaves a surplus of {E}; no external financing is needed. |
  | financing = none | 融资总需求 {N} 恰好由可动用的金融资产 {F} 和留存收益增加 {RE} 满足，外部融资额为 0.00。 | Available financial assets ({F}) and the increase in retained earnings ({RE}) exactly cover the total financing need of {N}; external financing is 0.00. |
  | 原因句（sales = decrease ∧ financing = need，插在两句之间，D1288） | 经营负债减少得更多，净经营资产反而增加。 | Spontaneous liabilities fall more, so net operating assets rise. |
  | need ∧ offsets = absent（D1288） | 融资总需求 {N} 全部需外部融资。 | The total financing need of {N} must all be raised externally. |
  | surplus ∧ offsets = absent（D1288） | 融资总需求为 {N}，资金剩余 {E}，无需外部融资。 | The total financing need of {N} leaves a surplus of {E}; no external financing is needed. |
  | none ∧ offsets = absent（D1288） | 融资总需求为 {N}，外部融资额为 0.00。 | The total financing need is {N}; external financing is 0.00. |

  上面 need、surplus、none 三行是 `offsets = present` 的句子。

  {ΔS}、{E} 用页面金额格式的**绝对值**（方向由“增加 / 减少”“需外部融资 / 资金剩余”表达）；{F}、{RE} 恒非负；{N} 在 `need`、`none` 时恒非负（N = E + F + RE），在 `surplus` 时**带号**（N 可为负，如用例 c、w2），这是唯一带号的占位。
- **中英教学段**（教学开关开时追加，3 句，逐句同义；PR 附对照表）：

  | # | 中文 | 英文 |
  | --- | --- | --- |
  | 1 | 销售百分比法假设经营资产和经营负债与销售收入保持稳定的百分比，融资总需求等于净经营资产的增加。 | Percentage of sales: operating assets and spontaneous liabilities keep a stable share of sales, and the total financing need is the rise in net operating assets. |
  | 2 | 融资总需求先由可动用的金融资产和留存收益增加满足，不足部分才需要外部融资。 | Available financial assets and the increase in retained earnings meet it first; only the rest is raised externally. |
  | 3 | 留存收益增加等于预计销售收入乘以预计销售净利率，再乘以（1 − 股利支付率）。 | Retained earnings rise by forecast sales × net profit margin × (1 − payout ratio). |

### 结果 JSON 与 ✦ `fundingNeedForecast`

- **新范围** `fundingNeedForecast`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的末项 `accountingPolicyChange`（`:372–376`，数组在 `:377` 结束）之后；MA-28 `dividendPolicy` 在 `:367–371`。`kind: z.literal(` 在 `ed74951` 共 89 项，本项合并后 **90**。回答上限 `:387` 为 1200 字符。
- **线上 `input`**：`core/src/contracts/funding-need-forecast-schema.ts`，恰好 7 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次；整组规则 → 200 与 `invalid`，模型调用 0 次（照 `packages/core/src/application/ai-interpret-scopes/financial-leverage.ts:41–57` 的上下文读取与 `:60` 的拒绝）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 7 键：`salesChange`（ΔS）、`operatingAssetIncrease`（ΔA）、`operatingLiabilityIncrease`（ΔL）、`totalFinancingNeed`（N）、`retainedEarningsIncrease`（RE）、`externalFinancing`（E），都为 `fixed(cents, 2)` 的带号字符串；`claims`（恰好 2 键）。F 只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-funding-need-forecast.ts`，照 `packages/infra/src/demo-ai-dividend-policy.ts`）：开头句同 MA-28（`:15–18`）；正文 = 事实句 + 两条 Claim（调用 claim-text，同页面）+ 变动句；教学开关开时由 `packages/infra/src/demo-ai-interpret.ts:211–222` 追加 `"\n\n" + 原理段`（`:221`）。金额用 `demoAmount`（`packages/infra/src/demo-ai-variance.ts:29`，带号时用 U+2212）；输入原文照 MA-28 的 `typed`（`demo-ai-dividend-policy.ts:21–24`）。
  - 事实句：中文“基期销售收入 {S0}，预计销售收入 {S1}；经营资产 {A0}，经营负债 {L0}；预计销售净利率 {P}%，股利支付率 {d}%，可动用的金融资产 {F}。”；英文“Base sales {S0}, forecast sales {S1}; operating assets {A0}, spontaneous liabilities {L0}; net profit margin {P}%, payout ratio {d}%, available financial assets {F}.”
  - 变动句：中文“经营资产变动 {ΔA}，经营负债变动 {ΔL}。”；英文“Operating assets change by {ΔA}, spontaneous liabilities by {ΔL}.”（带号）。
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”（照 `demo-ai-dividend-policy.ts:53–56`）。
- **D990**：
  - 登记照 FA-36 `accountingPolicyChange`，在 `packages/infra/test/support/demo-answer-search-scopes.ts` 的导入（`:116–121`）、论断函数（`:244–253`）、条目（`:431–443`，数组在 `:444` 结束）各自末项之后追加；拆分 `slow` 清单（`:471–487`，MA-28 在 `:485`、FA-36 在 `:486`，说明 `:466–470`）按规则 37 实测决定是否加入。长度守护进入 `packages/infra/test/support/demo-answer-cases.ts`（导入 `:57–58`、展开 `:127–128`，数组在 `:138` 结束），新文件 `demo-answer-cases-funding-need-forecast.ts`（照 `demo-answer-cases-dividend-policy.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a、b、c、c2、c3、e、e2、f、h、d1–d5、w1–w3；断言覆盖 8 个分支。
  - **结构上界**：8 个分支 × 中英 × 教学开关，每个占位取最宽合法值（输入金额与 ΔS、F、RE 无符号 14 字符；带号 N、ΔA、ΔL 15 字符；|E| 16 字符 `2,999,999,999.96`；比例 `100.00`）：中文 366 / 中文 + 原理 508 / 英文 718 / **英文 + 原理 1,133**，最宽为 `surplus` 分支（`increase × surplus` 与 `decrease × surplus` 并列；脚本输出只列前者）；上限 1200，余量 67。结构上界测试照 `packages/infra/test/demo-ai-dividend-policy.test.ts:90–99`、`:150–160`，并照 FA-36（`packages/infra/test/demo-ai-accounting-policy-change.test.ts:199`）把四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。实现改动措辞使上界超过 1200 时，先删变动句、再缩短教学段，并报 PO；不得截断回答。
- **登记**（都在 `accountingPolicyChange` 的对应行之后追加；开工时在实际 base 上重验）：

  | 文件 | `ed74951` 末项（MA-28 `dividendPolicy`、FA-36 `accountingPolicyChange`）所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | 导入 `:67–68`、注释 `:200–201`、严格范围 `:337`、`:338–341`（`:342` 结束） |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:50–51`、`:110–111` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:118–119`、`:324–325` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:134–135`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:99–100` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:99–100`、`:227–228`（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:147–148` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:79–80`、分派 `:203–204` |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:54–55`、`:119–120`、`:183–184` |
  | `docs/user/ai.md` | MA-28 行 `:102`、FA-36 行 `:103`；在 `:103` 之后加一行；范围总数写合并时实测值（预期 90） |

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/funding-need-forecast/FundingNeedForecast.tsx`：输入区分两组：“销售与经营资产负债” S0、S1、A0、L0；“利润留存与金融资产” P、d、F。结果区一张两列表“资金需要量预测”（项目 / 金额），7 行，表头注明“负数表示减少”：

  | # | 中文 | 英文 | 值 |
  | --- | --- | --- | --- |
  | 1 | 销售收入增加 | Increase in sales | ΔS |
  | 2 | 经营资产增加 | Increase in operating assets | ΔA |
  | 3 | 经营负债增加 | Increase in operating liabilities | ΔL |
  | 4 | 融资总需求（净经营资产增加） | Total financing need (increase in net operating assets) | N |
  | 5 | 减：可动用的金融资产 | Less: available financial assets | F |
  | 6 | 减：留存收益增加 | Less: increase in retained earnings | RE |
  | 7 | 外部融资额（负数为资金剩余） | External financing (negative: surplus) | E |

  表下论断句，再是固定说明。最长英文行标签为 “Total financing need (increase in net operating assets)”。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读资金需要量预测” / “Interpret the funding need forecast”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`；字段有错、输入不完整或整组规则不满足时用共享 `blocked=` 传原因（照 `packages/web/src/financial-leverage/FinancialLeverage.tsx:106`，原因函数照 `:59–64` 的 `blockedReason`：`fnf.pending` → `fnf.outOfScope` → `fnf.fixFields` / `fnf.incomplete`），**不手写 `disabled`**。若 ③（`S74.md:44`，Backlog 12）先合并并提供“点名第一个字段”的共享做法，本页照用；否则用上述泛化原因，不自写点名逻辑。
- **换公司重置**：`panel` 与 `opened` 用共享 `useResetOnCompanyChange`（`packages/web/src/ui/use-reset-on-company-change.ts:9`；MA-28 的用法 `packages/web/src/dividend-policy/DividendPolicy.tsx:9`、`:80`），不写本地副本，不用 `usePerCompany`。自有延迟加载往返用例 `packages/web/test/funding-need-forecast-loading.test.tsx`，照 `packages/web/test/dividend-policy-loading.test.tsx`；不在 `packages/web/test/company-round-trip-reset-ma.test.tsx` 的共享矩阵加行。
- **让回答过时的入口**：7 个字段中任一值的规范值或有效性变化；整组规则由满足变为不满足或反之；切换公司；载入样例或 `?sample=MA-29`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 7 个字段的有效性 + 有效字段的规范值。
  - **a′ 行**：A0 由 `6000000` 改为 `6000000.001` → 过时（`invalid`）；改为 `6000000.0` 或 `06000000` → 不过时；F 由 `0` 改为 `-0` → 不过时。
  - **合法修改**：P 改为 10（用例 a）→ `financing` 由 `need` 变为 `surplus`；S1 改为 9,000,000（用例 c）→ `sales` 变为 `decrease`；S1 改为 20,000,000.01（n4）→ 结果区只显示规则文案，✦ 为 `blocked`（不在本页范围）。
  - **第 i 行**：有回答且面板打开时清空 S0：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`。
- **规则 24、26**：字段集合固定，不随任何输入变化。
- **Tab 顺序**：S0、S1、A0、L0、P、d、F、“载入教学样例 MA-29”、✦，由组件测试断言。
- **规则 28 布局**：照 FAMA-68（项目列 `tbody th` `min-inline-size: 8rem`、`white-space: normal`、`overflow-wrap: normal`；金额与表头 `white-space: nowrap`；表格在自身容器横滚，页面不溢出）。金额列按 17 字符验证。
- **红绿主题**：负数金额与字段错误用强调色，同时有负号或文字，不只靠颜色。颜色只取主题变量，不写字面色值。
- **菜单搜索别名**：不加；nav-search ±0。

### D1253 自查（两项都适用）

- **往返**：适用（公司切换 + 懒加载 ✦）。照 FAMA-68“D1253 自查”做冷路径（新页面文档、扣住面板 chunk、按 ✦ 不收起、清空 S0 → 换公司 → 回 A、放开前后记录 `aria-expanded`/`aria-disabled`/`title`、点击与 Enter 无 `/ai/interpret` 请求）与已加载路径。任一步前置未达到时记“未测”并重做。
- **窄屏**：适用。390 px，中、英各一次，用 w1、w2、w3 与 n4。**最宽合法值**为 `-2,999,999,999.96`（17 字符，w2 的 E）与 `-999,999,999.99`（15 字符，w2 的 N）；n4 量规则文案。量测：项目列每格渲染宽度 ≥ 8rem、`overflow-wrap: normal`；英文每个单词 `Range.getClientRects()` 恰为 1 个矩形（最长行标签 “Total financing need (increase in net operating assets)”）；最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`；`document.documentElement.scrollWidth ≤ 390`。PR 附每个用例 × 语言的量测值。

### 端到端场景

- **教学样例 E2E（S74 ⑥ 必含，`S74.md:47`）**：新慢测 `packages/infra/test/http/textbook-sample-ma29-gui.slow.test.ts`（真实 Chrome、演示 AI 服务），中文 / 红与英文 / 绿各一个用例，每个用例：
  1. 生成教学公司后进公司页，样例目录 MA 节“财务报表分析和财务预测”组的 MA-29 行“打开”；落在 `#/management/funding-need-forecast`，7 个字段已填好，地址里已没有 `sample`。
  2. 结果表 7 行与样例逐值相符（340,000.00 等），论断句为“销售增加；需要外部融资”的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答**以本语言**引用 800,000.00、360,000.00、340,000.00，含 Claim 渲染清单中 `increase` 与 `need` 两句原文；Esc 关闭，焦点回 ✦。
  4. **可见的阻断**：S1 改为 20,000,000.01（n4）：✦ 仍在页面、仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于“不在本页范围”的本语言文案（共享 `blocked=` 给出）；点击与 Enter 都不发 `/ai/interpret` 请求。再清空 S0：原因变为本语言的“输入不完整”文案。
  5. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts:58`）与 `expectNoOverflow`（`:77`）。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-ma29.ts`（照 `textbook-walkthrough-ma28.ts`），在 `packages/infra/test/support/textbook-walkthrough-samples.ts` 的 `walkMa28` 导出（`:58`）之后导出 `walkMa29`；在用例 `walkthrough-ma-3` 中 `walkMa28` 调用（`:201`）之后调用，标题（`:191`）“MA-20 to MA-28” 改为 “MA-20 to MA-29”；文件头 FAMA-68 说明行（`:12`）之后、`:13` 的拆分说明之前加一行 FAMA-70 说明。单个用例超过 60 s 时按 D1134 拆分（`:6–7`、`:13` 的约定）。步骤（只用键盘）：打开 MA-29 → 核对 6 个结果 → ✦ 回答 → P 改为 10（a，资金剩余 20,000.00）→ S1 改为 9,000,000（c）→ 清空 S0。390 px 矩阵：w2 中文 / 绿、w1 中文 / 红、w3 英文 / 红。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s74-funding-need-forecast.test.ts`，照 `ai-interpret-ma-s72-dividend-policy.test.ts`）：样例、a、b、c、c2、c3、e、e2、f、h 得到完整回答且只含对应取值的说法；n1–n3′ → 400、n4 → 200 与 `invalid`，模型调用 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma29-funding-need-forecast.test.ts`，照 `ma28-dividend-policy.test.ts`。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `ed74951` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现；新标识符、路由与样例号未被占用 | 0 / 0 |
| P3 | `git grep -n -I -e "toHaveLength(64)" -e "样例共 64" -e "64 行" -e "目录 64" <rev> -- packages docs/user scripts` | 样例数 64 → 65，逐条分类 | 4：`packages/infra/test/http/demo-textbook.test.ts:180`、`docs/user/teaching-samples.md:91`、`:93`、`docs/user/ui-guide.md:221`（`:91` 与 `:221` 是 FAMA-69 的历史行，不改，另加本项新行） |
| P4 | `git grep -n -I -e "dividend-policy" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录 MA 末项（MA-28）与导航位置（“预算与规划”子组末项） | PR 在实际 base 上重跑，逐文件回应 |
| P5 | `git grep -n -I -e "MA-28" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查标题 | PR 在实际 base 上重跑，逐文件回应 |

- **计数命令**（在实际 base 上重跑）：

  | 计数 | `ed74951` | 本项合并后 | 命令 |
  | --- | --- | --- | --- |
  | 样例 | 64（MA 28） | **65**（MA 29） | `demo-textbook.test.ts:180`；契约上限 `packages/core/src/contracts/demo-textbook.ts:146` `.max(100)` 不触及 |
  | MA 分组数 | 15 | 16（新组“财务报表分析和财务预测”） | `demo-textbook.test.ts:251` `["MA", 28, 15]` → `["MA", 29, 16]`；FA `:250` 不变 |
  | ✦ 范围 | 89 | **90** | `git --no-pager grep -c "kind: z.literal(" <rev> -- packages/core/src/contracts/ai-interpret.ts` |
  | 导航 | 85 | **86** | `git --no-pager grep -c "{ to: " <rev> -- packages/web/src/app/navigation.ts` |
  | `blocked=` 行 | 59 | +1 | `git --no-pager grep -c -F "blocked=" <rev> -- packages/web/src`（各文件计数之和；② 合并后另 +2） |
  | 迁移 | 039 | 039 | — |

- 若 ① 或 ② 先合并改了上述计数或行号，rebase 时按实际 base 重跑并在 PR 写明。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateFundingNeedForecast(" -e "fundingNeedForecastClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`packages/web/src` 中 `fundingNeedForecastClaims(` 为 0 处。

## AI 能力在界面上的体现

按 `S73.md:87–93`（`S74.md:90` 沿用）逐条回答：

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “预算与规划” → “资金需要量预测”页，结果区标题旁一个 ✦“解读资金需要量预测”。7 个字段有效且满足整组规则时可按；按下后面板先念事实（页面上实际填的 7 个数），再给两条论断：销售变动（如样例“比基期增加 2,000,000.00，经营资产与经营负债同比例增加”）与融资判据（融资总需求 800,000.00 先由金融资产 100,000.00 与留存收益增加 360,000.00 满足，还需外部融资 340,000.00；或资金剩余；或恰好为零），再念经营资产、经营负债的变动；教学开关开时追加 3 句原理。公司页样例目录的 MA-29 行与教材页 MA 组同一行可直达本页（`?sample=MA-29`）。
2. **阻断时可聚焦、可读原因**：字段为空、越界、格式错误或预计销售收入超过基期 2 倍时，✦ 用共享 `blocked=` 传原因（照 `FinancialLeverage.tsx:106`），按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于可见原因；不手写 `disabled`。教学样例 E2E 步骤 4 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `funding-need-forecast-claim-text.ts` 的同一组句子（规则 31），判定只在 `funding-need-forecast-claims.ts`；中英两套逐行对应（见“Claim 渲染清单”）。验收 #4 断言三端同句，教学样例 E2E 步骤 3 在两种语言下各断言一次。
4. **非 ✦ 情形**：本项新增 ✦，不适用“只改布局”的情形。本项使 `blocked=` 页面多 1 个，且是第一个在 S74 起就带 `outOfScope` 阻断进 E2E 的教学样例。

## 可读性

### 界面可读性（`S73.md:95–102`，进入验收 #16）

1. **不截断**：页面标题、两组输入的组标题、7 个字段标签、结果表 2 个列头与 7 个行标签、规则文案、“载入教学样例 MA-29”按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出，用 `expectNoOverflow(page, name)`（`packages/infra/test/support/ai-interpret-layout.ts:77`），在 w2 英文（17 字符）与 n4 英文（规则文案）上各断言一次。
2. **在视口内**：1440 × 900 与 1440 × 1000 下，面板标题、✦、结果表首行用 `expectInView(scope, panel, name, cells)`（`ai-interpret-layout.ts:58`）断言落在视口与滚动容器内；样例与 w2 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），附在 PR；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/funding-need-forecast` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,133 ≤ 1200（余量 67），见“D990”与“复算”；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 7 个字段、样例按钮、✦；面板打开后 Tab 能到面板关闭按钮；Esc 收起后焦点回到 ✦（组件测试与 E2E 步骤 3 各断言一次）。

### 代码可读性（`S74.md:90`，TL 裁定；进入验收 #17）

数字照 FAMA-69 / FAMA-67（`FAMA-69-accounting-policy-change.md` “性能、可读性、R3”），仓库在 `ed74951` 上没有 `max-lines` / `max-depth` 的 lint 规则（`git grep -n -e "max-lines" -e "max-depth" ed74951 -- "*.js" "*.mjs" "*.json" "*.cjs"` 为 0 行），所以由 PR 自报 + 评审复核：

| 要求 | 上限 / 规则 | 验收方式 |
| --- | --- | --- |
| 函数长度 | 每个新增或改动的函数 ≤ 80 行（含 JSX 组件函数）；嵌套 ≤ 3 层 | PR 正文列出新文件中最长的 3 个函数及行数；评审抽查页面组件与 calc 文件 |
| 文件长度 | 每个新文件 ≤ 250 行（照 `packages/core/src/textbook/figures-ma28.ts:1` 的约定，figures 另立 `figures-ma29.ts`）；计算、论断、句子、字段、schema 分文件 | PR 正文附新文件行数表（`(Get-Content <f>).Count`）；超过即拆分，不豁免 |
| 重复 | **不得新增重复**：舍入与格式化用 `roundedUnits` / `fixed`（`exact-decimal.ts:5`、`:14`）；百分之一解析从 `job-costing-field-rule.ts:6` 导入 `hundredths`，不另写（`ed74951` 上 `export function hundredths(` 已有 9 处副本，本项后仍为 9）；换公司重置用 `useResetOnCompanyChange`（`use-reset-on-company-change.ts:9`）；✦ 阻断用 `InterpretButton` 的 `blocked=`；演示金额用 `demoAmount`（`demo-ai-variance.ts:29`）；GUI 布局断言用 `expectInView` / `expectNoOverflow`；页面 CSS 不复制他页完整选择器（D1231） | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" <head> -- packages` 前后对比（不增加）；评审对照本表 |
| 命名 | 标识符前缀 `fundingNeedForecast`（类型 `FundingNeedForecast*`），文件与目录 `funding-need-forecast*`；页面文案键前缀 `fnf.`，导航键 `shell.fundingNeedForecast`（由路径推出）；字段键用上表英文业务名，不用 `s0`、`a0` 这类缩写（缩写只出现在注释与文案）；中英文案键一一对应 | 组件测试断言 `fnf.*` 中英键集合相同；评审检查命名 |

热点文件只追加并在 PR 写明，包括 `App.test.tsx`、`textbook/index.ts`、`demo-answer-search-scopes.ts`、`ai-interpret.ts`、`ai-interpret-request.ts`、`app-route-table-baseline.ts`。

## 冲突域

- **专属文件**：页面 `web/src/funding-need-forecast/`；契约 `core/src/contracts/funding-need-forecast*.ts`（`funding-need-forecast`、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/funding-need-forecast.ts` 与 `ai-interpret-scopes/funding-need-forecast.ts`；演示 `infra/src/demo-ai-funding-need-forecast.ts`；标签 `web/src/ai-interpret/interpret-labels-funding-need-forecast.ts`；样例 `core/src/textbook/ma29-funding-need-forecast.ts`、`ma29-funding-need-forecast-contrasts.ts`、`figures-ma29.ts`；D990 用例文件、E2E、走查、HTTP、场景与页面测试（`funding-need-forecast{,-claims,-loading,-races,-state}.test.tsx`，照 MA-28 同名文件）。
- **与 ① 的共享面（`S74.md:53`）**：只有 `packages/web/src/app/navigation.ts`、`packages/web/src/app/lazy-pages.ts` 与教材目录数据（`packages/core/src/textbook/catalogue*.ts`、`textbook/index.ts`、`contracts/demo-textbook.ts`）。⑥ 在每处**只追加一行 / 一项**，不改结构；①若改了这些文件的数据形态，后合并者照新形态追加。**后合并者 rebase 后，在合并结果上重测首屏**并把 run 链接写进 PR；合并后首屏须仍满足本项 ≤ +100 B 与 ① 的目标。
- **教材共享面**：每处都在 MA-28 之后追加：
  - `packages/core/src/textbook/catalogue.ts`：路由联合中 FAMA-68 注释 `:103` 与 `| "/management/dividend-policy"`（`:104`）之后、FAMA-58 注释（`:105`）之前加 `// FAMA-70 (D1278): MA-29 alone; appended after MA-28.` 与新路由；ID 顺序表 `"MA-28"`（`:200`）之后、`"FA-29"`（`:201`）之前加 `"MA-29"`。
  - `packages/core/src/textbook/catalogue-ma.ts`：`ma28Figures` 导入 `:23`、ma28 导入 `:62`、条目 `:189–194`（数组在 `:195` 结束）——各在其后追加。`references` 用 `{ book: "cpa-caiwu-chengben", chapters: ["财务报表分析和财务预测"] }`（写法同 `packages/core/src/textbook/ma28-dividend-policy.ts:70`），所以落在**新组**，MA 组数 15 → 16，以 `textbookSampleGroups` 实际输出为准（D1257 ⑤）。
  - `packages/core/src/textbook/index.ts`：MA-28 导出块 `:402–413` 之后加 MA-29 块。
  - `packages/core/src/contracts/demo-textbook.ts`：FAMA-68 注释 `:110` 与 `"/management/dividend-policy"`（`:111`）之后、FAMA-58 注释（`:112`）之前加 FAMA-70 注释与 `"/management/funding-need-forecast"`。
  - `packages/web/src/app/routes.ts`：`:83`（dividend-policy）之后；`packages/web/src/app/lazy-pages.ts`：`:162`（DividendPolicy）之后。
  - `packages/web/src/app/navigation.ts`：**只加一行** `{ to: "/management/funding-need-forecast" }`，加在“管理会计”组（`shell.nav.management`，`:124`）“预算与规划”子组（`:140`，链接 `:142–151`）中 `/management/dividend-policy`（`:151`）之后、子组链接表结束（`:152`）之前，紧随财务杠杆（`:150`）、股利政策两项筹资相关页。
  - `packages/web/src/ui/labels.ts`：`shell.fundingNeedForecast` 加在中文 `shell.accountingPolicyChange`（`:116`）之后、英文 `shell.accountingPolicyChange`（`:265`）之后（MA-28 键在 `:115`、`:264`），值为“资金需要量预测” / “Funding need forecast”。
  - `packages/infra/test/http/demo-textbook.test.ts`：顺序串 `:75` 中 “MA-28” 之后加 “MA-29”；路由表 `:158`（MA-28）之后加 `["MA-29", "/management/funding-need-forecast"]`；样例数 `:180` 改为 65；分组表 `:239` 之后加 `["MA", "财务报表分析和财务预测", ["MA-29"]]`（位置以 `textbookSampleGroups` 实际输出为准）；分节计数 `:251` 改为 `["MA", 29, 16]`；来源表 `:456`（MA-28）之后加 `["MA-29", "/management/funding-need-forecast", "/management/funding", "FAMA-70"]`。
  - 用户文档：`docs/user/teaching-samples.md` 在“FAMA-69 起样例共 64 个”（`:91`）之后加“FAMA-70 起样例共 65 个”行，目录行（`:93`）改为 65 行并补“FAMA-69 时是 64 行”，表格在 MA-28 行（`:158`）之后加 MA-29 行（入口“侧栏‘管理会计’ → ‘预算与规划’ → ‘资金需要量预测’，排在股利政策之后”）；`docs/user/ui-guide.md` 在 FAMA-69 的行（`:221`）之后加一行；`docs/user/management-accounting.md` 在 `## 股利政策` 节（`:221–229`）之后、`## 高低点法`（`:231`）之前加 `## 资金需要量预测 \`#/management/funding-need-forecast\``。
- **共用文件**（只追加）：“登记”表各文件、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`textbook-walkthrough-samples.ts`、MA 走查慢测、`docs/user/ai.md`；contracts 子路径三处登记，各在末项 accounting-policy-change 之后：`packages/core/package.json`（`:174–176`，`./textbook` 在 `:177`，之前追加）、`scripts/check-boundaries-data.mjs`（`:218–220` 与 `:378–380` 之后）、`packages/core/test/package-exports.test.ts`（`:177–179` 之后，数组在 `:180` 结束）；新子路径为 `funding-need-forecast`、`funding-need-forecast-claims`、`funding-need-forecast-schema`。
  - 导航与路由基线：`packages/web/test/App.test.tsx` “预算与规划”子组列表中 `shell.dividendPolicy`（`:503`）之后加一行；`packages/web/test/app-route-table-baseline.ts` 路由表在 FAMA-68 项（注释 `:364`、项 `:365–371`）之后、FAMA-62 注释（`:372`）之前加一项，导航表在 dividendPolicy 项（`:797–803`）之后、`shell.cvp` 项（`:804`）之前加一项。
  - `scripts/test-shard-weights.json`：只在文件末尾另起本项新测试文件的键（`ed74951` 上末键在 `:1060`，文件在 `:1061` 结束；MA-28 键 `:1037–1048` 是格式样板）；MA 走查键（`:288`）只由本项按实测更新。⑤（`S74.md:46`）也改此文件，后合并者 rebase。
- **与 ② UI-18 第 8 步**：并行。② 改 `companies/textbook-sample-row.tsx` 的 ✦（`S74.md:43`）；本项只追加目录数据，不改该组件，E2E 只用目录行的“打开”。后合并者重跑 E2E。
- **不改**：`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；已有页面（MA-27、MA-28 等）；`textbook-walkthrough.ts`；共享 hook 本身；`docs/demo/**`（`S74.md:79`）。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与对照用例 a、b、c、c2、c3、e、e2、f、h、d1–d5、w1–w3 的 6 个结果与 2 个论断逐值相符；恒等式 N = ΔA − ΔL、E = N − F − RE、销售增加时 ΔA、ΔL ≥ 0、减少时 ≤ 0、|ΔA| ≤ A0、|ΔL| ≤ L0、E ≥ −2,999,999,999.96 由性质测试（固定种子）覆盖 | 契约单测 |
| 2 | **字段与整组规则**：n1–n4、20/21 字符、首尾空白照 FAMA-68；S0、S1 为 0 时 `out_of_range`；`-0` 规范为 `0`；S1 = 2 × S0 合法、多 0.01 为 `growth_too_large`；有字段错误时不判整组规则；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `funding-need-forecast-claims.ts`；8 个可达格各有固定见证（见“论断清单”）；`unchanged × need` 由测试断言不出现 | 契约单测 |
| 4 | **三端措辞**：页面 Claim、演示回答、AI 指令只含“说”的内容，不含“不说”清单任一项；Claim 渲染清单中英逐行对应 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 90 项；严格 7 键；字段错误 → 400、整组规则 → 200 与 `invalid`，模型调用均 0 次；白名单 7 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 8 个分支；结构上界精确断言（中 366 / 中 + 原理 508 / 英 718 / 英 + 原理 1,133）与合法实测最大长度在 PR 分列，均 ≤ 1200 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改（含 n4）、第 i 行；Tab 顺序；Esc 回焦点；✦ 阻断用共享 `blocked=`（三种原因：不完整、字段有误、不在本页范围），无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例（不收起 ✦）；不进共享矩阵 | 组件测试 |
| 9 | **教学样例 E2E**：中文 / 红、英文 / 绿两个用例，目录行 → 页面 → 计算 → ✦ 回答（本语言，引用样例数字与两条 Claim）→ n4 可见阻断（`aria-disabled`、`title`、不发请求）全部通过 | CI 链接 |
| 10 | **教材共享面**：目录 65 条、新组“财务报表分析和财务预测”、MA 分节 `["MA", 29, 16]`、顺序串、来源表、路由表、导航 86、用户文档同步；P3–P5 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航与搜索**：“预算与规划”子组在股利政策之后新增一项；nav-search ±0 | App 测试、bundle 报告 |
| 12 | **走查慢测**：MA 走查步骤与 390 px 矩阵在 CI 通过 | CI 链接 |
| 13 | **D1253 自查**：往返（冷路径 + 已加载路径）与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算与开工门槛**：开工时首屏余量 ≥ 1,124 B 的 run 链接；预算串通过；若与 ① 先后合并，后合并者在合并结果上重测首屏的 run 链接 | PR 正文、bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、c2、e、w2、n4，确认“销售百分比法”“融资总需求”“可动用的金融资产”“留存收益增加”“外部融资额 / 资金剩余”说法正确；c2 的“销售下降仍需外部融资”有原因句说明；Claim 由 sales、financing、offsets 三个论断选出（D1288）；n4 的阻断原因可读；另验 n1：结果区无旧结果，✦ 不发请求 | QA 回执 |
| 16 | **界面可读性 5 条**：见“可读性 · 界面可读性”1–5 | 慢测、组件测试、PR 截图 |
| 17 | **代码可读性**：见“可读性 · 代码可读性”表（函数 ≤ 80 行、嵌套 ≤ 3、新文件 ≤ 250 行、`hundredths` 副本数不增加、命名与键集合） | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②）；PR 正文与耗时照 FAMA-68 | PR 正文 |

## 性能、可读性、R3

- **性能**：纯计算，至多 3 次整数乘除与舍入；解读请求在服务端 < 50 ms（不含 AI）。
- **预算**（`S74.md:47`、`:75`；首屏组成照 FAMA-69 实测 +83 B，`docs/release/v0.48.0-release-notes.md:32`）：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 | ≤ +100 B | 导航一项 + 路由登记 + 标签键；开工门槛余量 ≥ 1,124 B |
  | 新路由 `FundingNeedForecast.tsx` | ≤ 20,480 B | route 与 chunk 同限；页面 CSS chunk 同限 |
  | 公司页 `Companies.tsx` | ≤ +128 B | 目录一行 |
  | 面板 `interpret-panel.tsx` | ≤ +450 B | 标签登记一行 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的一律 ±0 |

- **预算串**：

  ```text
  --first-screen +100 --route src/funding-need-forecast/FundingNeedForecast.tsx=+20480 --chunk src/funding-need-forecast/FundingNeedForecast.tsx=+20480 --chunk assets/<页面 CSS>.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  `<页面 CSS>` 先不带预算跑一次读出准确键（预期 `FundingNeedForecast`），再带预算跑；两次 run 链接贴进 PR。命令与取证照 `scripts/measure/README.md` 与 FAMA-68。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（金额为分、比例为万分之一）独立复算，只用标准库：

- 脚本与输出：`FAMA-70-evidence/recompute-fama70.py` 与 `recompute-fama70.out.txt`，**与本书同一 PR 入库**；格式、复跑方法照 FAMA-69“复算”（Windows 先设 `PYTHONIOENCODING=utf-8`；`git diff --no-index --ignore-cr-at-eol` 无差异；随机段种子 `random.Random(70)`）。
- 本稿的数字已用同一算法实跑（Python 3）：样例、对照用例 a–w3 的 6 项结果与论断即上文各表；随机段 200,000 组：各行都在界内、E ∈ [−2,999,999,999.96, M]、8 个可达格全部出现、`unchanged × need` 0 次；D990 结构上界中 366 / 中 + 原理 508 / 英 718 / 英 + 原理 1,133（最宽为 `surplus` 分支，增减并列）。
- 随机段只证明可达格与不可达格，不作测试依据；开发者的单测须独立实现，不复制脚本。D990 段的模板即“Claim 渲染清单”“中英教学段”与“演示回答”三处原文；实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- **外部融资销售增长比**、**可持续增长率**、**内含增长率**（同章后续考点，作为后续候选另立任务）。
- 回归分析法、通过编制预计财务报表预测；按资产负债表逐项列示的销售百分比表；金融资产、金融负债的预测。
- 销售百分比的单独显示与先舍入百分比再乘的教材式算法（本页以精确值为准，见“计算”）；通货膨胀与规模经济的调整。
- 融资方式选择与资本结构（MA-27）；股利政策（MA-28，不改）。
- 读账、取公司实际报表数据、生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1278 | FAMA-70 设计：新增 MA-29 资金需要量预测（销售百分比法）计算器 `/management/funding-need-forecast`（导航“管理会计”组“预算与规划”子组、股利政策之后；目录 MA 段紧接 MA-28、在 FA-29 之前，新组“财务报表分析和财务预测”，MA 组数 15 → 16；样例 64 → 65；✦ 范围 89 → 90，新范围 `fundingNeedForecast`；导航 85 → 86；迁移 039 不变）。<br>① 口径：经营资产、经营负债按基期销售百分比随销售变动；融资总需求 = 净经营资产增加；先由可动用的金融资产与留存收益增加满足，余为外部融资额，负数为资金剩余；<br>② 输入：S0、S1（0.01–999,999,999.99）、A0、L0、F（0–999,999,999.99）、P、d（0–100.00）；字段规则照 MA-28；7 键严格对象，始终必填（F 无则填 0）；整组规则 `growth_too_large`（S1 > 2 × S0）照 MA-27 返回 `invalid`、HTTP 200 不调 AI、✦ 以“不在本页范围”阻断；<br>③ 计算：ΔA、ΔL 由精确分数各舍入一次（半分远离零），不先舍入销售百分比；RE = round(S1 × P × (1 − d))；N、E 由已舍入行加减；销售下降照同一公式带号计算；<br>④ 论断：`sales`（increase / decrease / unchanged）× `financing`（need / surplus / none），唯一判定在 `funding-need-forecast-claims.ts`；`unchanged × need` 不可达，其余 8 格各有固定见证；<br>⑤ 宽度：ΔS、ΔA、ΔL、N ∈ [−M, M]，E ∈ [−2,999,999,999.96, M]，最宽 17 字符，上下界可达；<br>⑥ 措辞不涉及外部融资销售增长比、可持续增长率、内含增长率、融资方式与股利政策优劣；<br>⑦ D990 结构上界英文 + 原理 1,133 ≤ 1200；换公司重置用共享 hook，自有往返用例；D1253 两项自查都适用；含教学样例 E2E（目录行 → 页面 → 计算 → ✦ 中英回答 → `blocked=` 可见阻断）；含 S73/S74 必写两节（AI 体现 4 点；界面可读性 5 条 + 代码可读性：函数 ≤ 80 行、嵌套 ≤ 3、新文件 ≤ 250 行、不新增重复、命名）；预算首屏 ≤ +100 B、新路由 ≤ 20,480 B、公司页 ≤ +128 B、面板 ≤ +450 B、nav-search ±0，其余 ±0；需要独立 QA；<br>⑧ 排期：S74 位 3，与 ①、② 并行，不等 ①；开工门槛为当时 main 首屏余量 ≥ 1,124 B，不满足则停下报 TL 并等 ①；与 ① 只共用 `navigation.ts`、`lazy-pages.ts` 与教材目录数据，⑥ 各只追加一行，后合并者 rebase 并在合并结果上重测首屏；<br>⑨ PO 决定：路由放在 `/management/` 下（S74 建议的 `/funding-need-forecast` 改为与其他 MA 页一致）；F 必填而非空白视为 0；以“增长 ≤ 100%”作整组规则以保证宽度有界；不显示销售百分比行；复算脚本与输出随本书入库；样例来源章节按 CPA《财务成本管理》现行教材第二章“财务报表分析和财务预测” | 设计 | 本文；CPA《财务成本管理》财务报表分析和财务预测章；D990；D1076；D1228；D1253；D1257；D1274 |
