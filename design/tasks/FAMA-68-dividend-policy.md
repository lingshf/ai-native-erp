# FAMA-68 股利政策：剩余股利与固定股利支付率（MA-28）

- 来源：[S72](S72.md) 有序 Backlog ⑤（D1260 ①，弹性）；设计决定 D1265（PO 提议，TL 已裁定，照提议通过，维持条件开工）。与 UI-18 第 6 步（D1264）可并行，冲突域见下文。
- 基线：main `42aad48`。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。本项排在 FAMA-66（FA-34）与 FAMA-67（FA-35）之后，二者都会先在教材共享面与 ✦ 登记处追加，所以**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**（两条同时满足才开工）：
  1. ③ FAMA-67（FA-35，D1263）已合并；
  2. 在当时 main 的 bundle 报告上，首屏距上限 154,700 B 的余量 ≥ 1,154 B（D1076 ④ 的 1,024 B + 本项 130 B）。

  任一条不满足：本项移到 S73，由 PO 报 TL，不在 S72 内开工。现值：首屏 153,271 B（MA-27 head `d4f8fe9`，run 49817442122），余量 1,429 B；FAMA-66、FAMA-67 各预算 +130 B，若都用满，余量约 1,169 B，仍过门槛，但须以实测为准。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 DoD 项 ②③④、D1228、D1230、D1231 与 D1253 ①②（本页改动 UI，两项真实 Chrome 自查**都适用**，见“D1253 自查”）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-68-dividend-policy.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮用统一措辞：“载入教学样例 MA-28” / “Load teaching sample MA-28”。
- **结构照 FAMA-65 与 FAMA-66**：管理会计侧的落点（导航子组、`catalogue-ma.ts`、MA 走查、`docs/user/management-accounting.md`）照 [FAMA-65 任务书](FAMA-65-financial-leverage.md)；小节结构、D1253 自查、Claim 渲染与验收写法照 [FAMA-66 任务书](FAMA-66-subsequent-events.md)。凡本文没写的做法，一律照它们的对应小节（字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞的验收方式、复算脚本的入库方式、bundle 取证方式、验收 #13–#15 的写法）。
- **与 FAMA-66 的主要不同**：
  - 管理会计页，路由在 `/management/` 下，导航在“管理会计”组的“预算与规划”子组（`shell.nav.budgeting`）；目录在 MA 段，接在 MA-27 之后、FA-29 之前。
  - 四个字段都是非负数（两个金额、两个百分比），**没有选择字段**；没有整组规则，所以没有 `invalid` 状态，✦ 没有 `outOfScope` 阻断。
  - 只有差额 Δ 可为负；被舍入的量（E、Dp）都是非负数之积，所以**不存在负半分舍入用例**（见“对照用例”d 组说明）。
  - 两个论断，5 个可达分支、1 个不可达分支。

## 来由

- **难点**：股利分配章的计算题常把两种政策放在同一组数据上比较，学生常错在三处：一是剩余股利政策先按**目标资本结构**算投资所需的**权益**资金，而不是用全部投资额去抵净利润；二是净利润不足时误写出负股利，实际应为不发股利、差额外部筹资；三是把固定股利支付率与“固定股利”混为一谈。
- **现状缺口**：
  - P1：`git grep -n -I -e "股利政策" -e "dividendPolicy" 42aad48 -- packages` 为 0 行。另 `-i` 检索 `dividend-policy`、`DividendPolicy`、`dividend policy`、`剩余股利`、`股利支付率`、`payoutRatio`、`payout ratio`、`residual dividend`（`packages scripts docs/user`）为 0 行，`-i -w` 检索 `MA-28`、`ma28` 为 0 行。没有已有实现，新标识符未被占用。
  - P2：`股利分配` 在 `packages` 与 `docs/user` 中为 0 行；`/management/dividend` 在 `packages` 中为 0 行。`股利` 本身在资本成本、利润分配、权益法、合并报表与财务杠杆（优先股股利）各页已有用法，只涉措辞，不冲突。
  - [S72](S72.md) 有序 Backlog ⑤ 写明本项为弹性项。
- **先例**：MA-27 财务杠杆（`/management/financial-leverage`，FAMA-65，D1258）讲资本结构；本项讲同一资本结构下的利润分配，两页互不依赖，不改 MA-27。MA-6 资本预算（`capitalBudget` 范围）讲投资项目评价，本项只把“下年投资所需资金”当输入，不评价项目。

## 设计

### 口径（页面固定说明）

- 企业本年实现净利润 NI，下年有一项投资计划需资金 I，目标资本结构中权益资金占 e。比较两种股利政策下本年的股利与留存。
- **剩余股利政策**：先按目标资本结构确定投资所需的权益资金 E = I × e，以净利润优先满足；有剩余才作为股利发放，没有剩余就不发股利，不足部分外部权益筹资。
- **固定股利支付率政策**：每年按净利润的固定比例 p 发放股利，股利随净利润变动；本页只算本年，不涉及跨年波动。
- 两种政策下都有“股利 + 留存 = 本年净利润”。本页假定净利润非负、无以前年度未分配利润可动用、不考虑法定公积金的提取限制。

### 输入

| 键 | 中文标签 | 英文标签 | 缩写 | 取值 |
| --- | --- | --- | --- | --- |
| `netIncome` | 本年净利润 | Net income for the year | NI | 0–999,999,999.99，至多两位小数 |
| `investmentRequirement` | 下年投资所需资金 | Capital needed for next year's investment | I | 0–999,999,999.99，至多两位小数 |
| `targetEquityRatio` | 目标资本结构中权益资金比例（%） | Equity share of the target capital structure (%) | e | 0–100.00，至多两位小数 |
| `payoutRatio` | 固定股利支付率（%） | Fixed payout ratio (%) | p | 0–100.00，至多两位小数 |

- 字段规则照 FA-33（`packages/core/src/contracts/held-for-sale-fields.ts:29–49`：20 字符、`/^-?\d+(?:\.\d{1,2})?$/u`、首尾空白去掉、先 `required` 后 `invalid` 再 `out_of_range`）。`-0` 规范为 0，合法；`-0.01` 为 `out_of_range`。百分比字段同一写法，上界 100.00（以万分之一为单位即 10000）。
- **命名说明**：字段键用 `investmentRequirement`，不用 `capitalBudget`——后者在 `42aad48` 上已是 MA-6 的 ✦ 范围名（`packages/core/src/contracts/ai-interpret.ts`、`ai-interpret-request.ts`、`application/ai-interpret-scopes/registry.ts`、`request-scope.ts`、`application/capital-budget.ts` 等），同名易混。所有导出名都以 `dividendPolicy` / `DividendPolicy` 开头。`netIncome` 在其他契约中也有同名字段键，只作字段键，不另起类型。
- **没有整组规则**：四个字段在界内任意组合都能计算。

### 计算

以分为单位（NI、I 为整数分），e、p 以万分之一为单位：

```text
E  = round(I × e / 10000)        投资所需权益资金
Dr = max(0, NI − E)              剩余股利政策：股利
Rr = NI − Dr                     剩余股利政策：留存收益（= min(NI, E)）
Xr = max(0, E − NI)              剩余股利政策：需外部权益筹资
Dp = round(NI × p / 10000)       固定股利支付率政策：股利
Rp = NI − Dp                     固定股利支付率政策：留存收益
Δ  = Dr − Dp                     两种政策的股利差额（正数 = 剩余股利政策多）
round = 半分远离零（packages/core/src/contracts/exact-decimal.ts:4–11 的 roundedUnits）
恒有 Dr + Rr = NI、Dp + Rp = NI、Rr = min(NI, E)、Rr + Xr = E
```

只舍入 E 与 Dp 两处，各一次；其余都是整数分的加减。

### 样例 MA-28

丁公司本年净利润 2,000,000.00；下年投资计划需资金 1,800,000.00，目标资本结构中权益资金占 60%；比较方案固定股利支付率 40%（自编，仿教材例题风格；参考 CPA《财务成本管理》股利分配、股票分割与股票回购章）。

| 项目 | 值 |
| --- | --- |
| NI | 2,000,000.00 |
| I | 1,800,000.00 |
| e | 60.00% |
| p | 40.00% |
| E 投资所需权益资金 | 1,080,000.00 |
| Dr 剩余股利 | 920,000.00 |
| Rr 剩余股利政策留存 | 1,080,000.00 |
| Xr 需外部权益筹资 | 0.00 |
| Dp 固定支付率股利 | 800,000.00 |
| Rp 固定支付率政策留存 | 1,200,000.00 |
| Δ 股利差额 | 120,000.00 |
| 论断 | 剩余股利政策发放股利；剩余股利政策的股利多 |

### 对照用例

| 用例 | 改动（其余同样例） | E / Dr / Rr / Xr / Dp / Rp / Δ | 论断 |
| --- | --- | --- | --- |
| a | NI = 1,000,000（NI < E） | 1,080,000.00 / 0.00 / 1,000,000.00 / 80,000.00 / 400,000.00 / 600,000.00 / −400,000.00 | none；fixed_higher |
| b | NI = 1,080,000（NI = E） | 1,080,000.00 / 0.00 / 1,080,000.00 / 0.00 / 432,000.00 / 648,000.00 / −432,000.00 | none；fixed_higher |
| c | p = 0 | 1,080,000.00 / 920,000.00 / 1,080,000.00 / 0.00 / 0.00 / 2,000,000.00 / 920,000.00 | pays；residual_higher |
| d | p = 100 | 1,080,000.00 / 920,000.00 / 1,080,000.00 / 0.00 / 2,000,000.00 / 0.00 / −1,080,000.00 | pays；fixed_higher |
| e | e = 0 | 0.00 / 2,000,000.00 / 0.00 / 0.00 / 800,000.00 / 1,200,000.00 / 1,200,000.00 | pays；residual_higher |
| f | e = 100 | 1,800,000.00 / 200,000.00 / 1,800,000.00 / 0.00 / 800,000.00 / 1,200,000.00 / −600,000.00 | pays；fixed_higher |
| g | p = 46（Dr = Dp） | 1,080,000.00 / 920,000.00 / 1,080,000.00 / 0.00 / 920,000.00 / 1,080,000.00 / 0.00 | pays；equal |
| h | NI = 1,000,000、p = 0 | 1,080,000.00 / 0.00 / 1,000,000.00 / 80,000.00 / 0.00 / 1,000,000.00 / 0.00 | none；equal |
| d1 | NI = 0.01、I = 0、p = 50 | 0.00 / 0.01 / 0.00 / 0.00 / 0.01 / 0.00 / 0.00 | pays；equal（Dp 恰为半分，进位） |
| d2 | NI = 0.02、I = 0.01、e = 50 | 0.01 / 0.01 / 0.01 / 0.00 / 0.01 / 0.01 / 0.00 | pays；equal（E 恰为半分，进位；Dp = 0.008 进为 0.01） |
| d3 | NI = 0.01、I = 0.01、e = 49.99、p = 49.99 | 0.00 / 0.01 / 0.00 / 0.00 / 0.00 / 0.01 / 0.01 | pays；residual_higher（E、Dp 不足半分，舍去） |
| w1 | NI = M、I = 0、e = 0、p = 0 | 0 / M / 0 / 0 / 0 / M / M | pays；residual_higher |
| w2 | NI = M、I = M、e = 100、p = 100 | M / 0 / M / 0 / M / 0 / −M | none；fixed_higher |
| w3 | NI = 0、I = M、e = 100 | M / 0 / 0 / M / 0 / 0 / 0 | none；equal |
| w4 | NI = M、I = M、e = 0、p = 100 | 0 / M / 0 / 0 / M / 0 / 0 | pays；equal |
| n1 | NI 清空 | `required`，无结果 | — |
| n2 | e = 100.01；或 NI = −0.01 | `out_of_range`，无结果 | — |
| n3 | NI = 2000000.001 | `invalid`，无结果 | — |
| n3′ | 线上 `netIncome` 为数字 `2000000`；或多一个键 | 400，模型调用 0 次 | — |

M = 999,999,999.99。

- **d 组说明**：被舍入的只有 E = I × e 与 Dp = NI × p，二者都是非负数之积，所以不存在“负半分远离零”的用例（FAMA-66 的 d2 在本页无对应）；唯一可为负的量 Δ 是整数分之差，从不舍入。单测仍须断言舍入函数用的是 `roundedUnits`，不另写。
- **a 的教学说明**：净利润低于投资所需权益资金时，剩余股利为 0 而不是负数；不足的 80,000.00 由外部权益筹资补足，这正是剩余股利政策“股利不稳定”的来源。
- **b 的教学说明**：净利润恰好等于权益需要时，全部留存、不发股利，也无需外部筹资。

### 宽度

所有显示金额都在 [−M, M] 内：NI、I ≤ M 且 0 ≤ e、p ≤ 1 使 0 ≤ E、Dp ≤ M；Dr、Rr、Rp ≤ NI ≤ M，Xr ≤ E ≤ M；Δ = Dr − Dp ∈ [−M, M]。只有 Δ 可为负。无符号 14 字符，带负号 `-999,999,999.99` 15 字符；上界由 w1–w4 达到（复算输出 `reached:` 行：w1 的 Dr、Rp、Δ = M，w2 的 E、Rr、Dp = M 与 Δ = −M，w3 的 Xr = M，w4 的 Dr、Dp = M）。

### 论断清单（规则 19、23、27、31）

- `residual`：`pays`（NI > E）/ `none`（NI ≤ E；此时报告 Xr ≥ 0）。
- `comparison`：`residual_higher`（Δ > 0）/ `fixed_higher`（Δ < 0）/ `equal`（Δ = 0）。
- 分支格：

  | residual \ comparison | residual_higher | fixed_higher | equal |
  | --- | --- | --- | --- |
  | pays | 样例、c、e、d3、w1 | d、f | g、d1、d2、w4 |
  | none | **不可达**（Dr = 0 ≤ Dp） | a、b、w2 | h、w3（只在 Dp = 0 时） |

  5 个可达分支各有固定见证；复算的随机段（种子 68，20,000 组）`none × residual_higher` 计数为 0，且 `none × equal` 的每一组都有 Dr = Dp = 0。
- **三端措辞**（页面 Claim、演示回答、AI 指令同义）：
  - 说：剩余股利政策先按目标资本结构满足投资所需的权益资金，有剩余才发放股利；净利润不足时不发股利、差额外部权益筹资；固定股利支付率政策下股利是净利润的固定比例，随利润变动；E、Dr、Rr、Xr、Dp、Rp、Δ 的金额；哪种政策本年股利多、多多少。
  - 不说：固定或稳定增长股利政策；低正常股利加额外股利政策（两者不在本页）；股票股利、股票分割与股票回购；税差理论、信号理论、“一鸟在手”等股利理论；每股股利（本页没有股数输入）；“最优股利政策”或哪种政策更好的结论；法定公积金提取限制与现金是否充足。
- **单一判定**：两个论断只在 contracts 子路径 `dividend-policy-claims.ts` 判定；页面、演示、应用层都调用它（规则 31）。
- **Claim 渲染清单**：按 D1253 ②，句子在 `-claim-text.ts`，中英同义：

  | 分支 | 中文 | 英文 |
  | --- | --- | --- |
  | residual = pays | 本年净利润高于投资所需权益资金 {E}，按剩余股利政策先满足投资需要，剩余的 {Dr} 作为股利发放。 | Net income exceeds the equity the investment needs ({E}), so the residual policy funds the investment first and pays the remaining {Dr} as dividends. |
  | residual = none 且 Xr > 0 | 本年净利润低于投资所需权益资金 {E}，按剩余股利政策不发放股利，还需外部权益筹资 {Xr}。 | Net income is below the equity the investment needs ({E}), so the residual policy pays no dividend and {Xr} of new equity must be raised. |
  | residual = none 且 Xr = 0 | 本年净利润恰好等于投资所需权益资金 {E}，按剩余股利政策不发放股利，也无需外部权益筹资。 | Net income exactly equals the equity the investment needs ({E}), so the residual policy pays no dividend and no new equity is needed. |
  | comparison = residual_higher | 按固定股利支付率政策，股利为净利润的 {p}，即 {Dp}；剩余股利政策的股利多 {Δ}。 | Under the fixed payout policy the dividend is {p} of net income, or {Dp}; the residual policy pays {Δ} more. |
  | comparison = fixed_higher | 按固定股利支付率政策，股利为净利润的 {p}，即 {Dp}；固定股利支付率政策的股利多 {−Δ}。 | Under the fixed payout policy the dividend is {p} of net income, or {Dp}; the fixed payout policy pays {−Δ} more. |
  | comparison = equal | 按固定股利支付率政策，股利为净利润的 {p}，即 {Dp}；两种政策的股利相同。 | Under the fixed payout policy the dividend is {p} of net income, or {Dp}; both policies pay the same dividend. |

  {E}、{Dr}、{Xr}、{Dp}、{Δ}、{−Δ} 用页面金额格式（正数）；{p} 用页面百分比格式（如 40.00%）。
- **中英教学段**（教学开关开时追加，各 3 句）：
  1. 剩余股利政策：目标资本结构决定投资所需的权益资金，净利润先满足它，剩余部分才作为股利发放。
  2. 固定股利支付率政策：每年按净利润的固定比例发放股利，股利随利润变动。
  3. 两种政策下，本年股利加留存收益都等于本年净利润。

  两种语言逐句同义，PR 附对照表（照 FAMA-66“中英教学段”）。

### 结果 JSON 与 ✦ `dividendPolicy`

- **新范围** `dividendPolicy`：追加在 `packages/core/src/contracts/ai-interpret.ts` 当时的末项之后。`42aad48` 上末项为 `financialLeverage`（注释 `:352`，`kind` 在 `:354`，数组在 `:357` 结束），`kind: z.literal(` 共 85 项；FAMA-66 的 `subsequentEvents` 与 FAMA-67 的范围会先追加，所以本项接在 FAMA-67 的范围之后，合并后 88。
- **线上 `input`**：`core/src/contracts/dividend-policy-schema.ts`，恰好 4 键的严格对象，值都是字符串。多键、少键、字段错误 → 400，模型调用 0 次（没有 200 + `invalid` 的路径）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 8 键：`equityNeed`（E）、`residualDividend`（Dr）、`residualRetained`（Rr）、`externalEquity`（Xr）、`fixedDividend`（Dp）、`fixedRetained`（Rp）、`difference`（Δ）（都是 `fixed(cents, 2)` 的字符串，只有 `difference` 可带负号）与 `claims`（恰好 2 键）。
- **D990**：登记照 `financialLeverage`，在 `packages/infra/test/support/demo-answer-search-scopes.ts` 导入（`42aad48` 上 `:107–109`）、论断函数（`:217–221`）、条目（`:377–385`，数组在 `:386` 结束）各自之后追加，FAMA-66、FAMA-67 的项会先接在那里；拆分清单（`:413–425`，`financialLeverage` 在 `:424`，说明注释 `:409–412`）按规则 37 实测决定。搜索起点：样例、a–h、d1–d3、w1–w4；断言覆盖 5 个可达分支与 `none` 的两种句子。长度守护进入 `demo-answer-cases.ts`（导入 `:54`、展开 `:120` 之后，排在 FAMA-66/67 之后），新文件 `demo-answer-cases-dividend-policy.ts`。结构上界：5 个分支、金额 15 字符、中英 × 教学开关各取最大，四种模式都须 ≤ 1200；超过时先删教学段从句并报 PO。
- **登记**（`42aad48` 上的末项都是 MA-27 `financialLeverage`；FAMA-66、FAMA-67 会先在其后追加，本项接在 FAMA-67 的项之后，行号在实际 base 上重核）：

  | 文件 | `42aad48` 上末项所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | 导入 `:64`、注释 `:193`、严格范围 `:326` |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:47`、`:103` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:115`、`:317` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:131`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:96` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:96`、`:220`（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:144` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:76`、分派 `:196` |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:51`、`:112`、`:172` |
  | `docs/user/ai.md` | `:97` 之后（FAMA-66/67 的行之后）加一行；范围总数写合并时实测值（预期 88） |

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/dividend-policy/DividendPolicy.tsx`（照 MA-27 的 `web/src/financial-leverage/FinancialLeverage.tsx`：MA 页面不在 `management/` 目录下，目录名取路由末段）。输入区分两组：“利润与投资计划”NI、I、e；“固定股利支付率政策”p。结果区一张两列表“股利政策对比”/ “Dividend policy comparison”（项目 / 金额），7 行按“样例”表 E–Δ 顺序，表头注明“差额为正表示剩余股利政策的股利多”；表下论断句，再是固定说明。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读股利政策” / “Interpret the dividend policies”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`；字段有错或输入不完整时为 `blocked`（D1110）并显示原因。本页没有 `outOfScope`。
- **换公司重置**：`panel` 与 `opened` 用共享 `useResetOnCompanyChange`（`packages/web/src/ui/use-reset-on-company-change.ts`；MA-27 的用法见 `packages/web/src/financial-leverage/FinancialLeverage.tsx:9`、`:90–91`），不写本地副本，不用 `usePerCompany`。自有延迟加载往返用例照 `packages/web/test/financial-leverage-loading.test.tsx`：按 ✦ 后扣住面板模块、**不收起**，清空 NI → 换 B → 回 A → 放开；回 A 与放开后 ✦ 都为 `blocked`、`aria-expanded="false"`，点击与 Enter 都不打开面板、不发请求。不在 `packages/web/test/company-round-trip-reset-ma.test.tsx` 的共享矩阵加行（MA-27 也不在其中；照 FA 矩阵 `company-round-trip-reset-fa.test.tsx:1–2` 的约定，自带往返用例的页面不进矩阵）。
- **让回答过时的入口**：4 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-28`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 4 个字段的有效性 + 有效字段的规范值。
  - **a′ 行**：NI 由 `2000000` 改为 `2000000.001` → 过时（`invalid`）；改为 `2000000.0` 或 `02000000` → 不过时。
  - **合法修改**：NI 改为 1,000,000（用例 a）→ `residual` 由 `pays` 变为 `none`，`comparison` 变为 `fixed_higher`，Xr 为 80,000.00；再把 p 改为 0（用例 h）→ `comparison` 变为 `equal`。
  - **第 i 行**：有回答且面板打开时清空 NI：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`。
- **规则 24、26**：字段集合固定，任何取值都不增减字段。
- **Tab 顺序**：NI、I、e、p、“载入教学样例 MA-28”，由组件测试断言。
- **规则 28 布局**：照 FAMA-65 / FAMA-66（项目列 `tbody th` `min-inline-size: 8rem`、`white-space: normal`、`overflow-wrap: normal`；金额与表头 `white-space: nowrap`；表格在自身容器横滚，页面不溢出）。
- **红绿主题**：负的差额与字段错误用强调色，同时有负号或文字，不只靠颜色。
- **菜单搜索别名**：不加；nav-search ±0。

### D1253 自查（两项都适用）

- **往返**：适用（公司切换 + 懒加载 ✦）。照 FAMA-66“D1253 自查”原样做冷路径（新页面文档、扣住面板 chunk、按 ✦ 不收起、清空 NI → B → A、放开前后记录 `aria-expanded`/`aria-disabled`/`title`、点击与 Enter 无 `/ai/interpret` 请求）与已加载路径。任一步前置未达到时记“未测”并重做。
- **窄屏**：适用。390 px，中、英各一次，用 w1、w2、w3。**最宽合法值**为 −M = `-999,999,999.99`（15 字符，w2 的 Δ）与 M（14 字符，w1 的 Dr、Rp、Δ，w2 的 E、Rr、Dp，w3 的 Xr）。量测：项目列每格渲染宽度 ≥ 8rem（根字号 16 px 时 ≥ 128 px）、`overflow-wrap: normal`；英文每个单词 `Range.getClientRects()` 恰为 1 个矩形；值为 ±M 的单元格 1 个矩形且 `scrollWidth ≤ clientWidth`；`document.documentElement.scrollWidth ≤ 390`。PR 附每个 w × 语言的量测值。

### 端到端场景

- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-ma28.ts`（照 `textbook-walkthrough-ma27.ts`，其 `walkMa27` 在 `:194`，布局辅助在 `textbook-walkthrough-ma27-layout.ts`），在 `textbook-walkthrough-samples.ts:54`（`walkMa27`，现末行）之后导出 `walkMa28`；在用例 `walkthrough-ma-3`（标题 “MA-20 to MA-27” 在 `:190`）中 `walkMa27`（`:199`）之后调用，标题改为 “MA-20 to MA-28”；文件头 `:11`（FAMA-65 说明）之后加一行 FAMA-68 说明。该用例超过 60 s 时按 D1134 拆分（另起 `walkthrough-ma-4`，并改 `:12` 的拆分说明）。步骤（只用键盘）：
  1. 公司页样例目录“打开 MA-28”；页面已填好，地址里已没有 `sample`。
  2. 核对 1,080,000.00、920,000.00、1,080,000.00、0.00、800,000.00、1,200,000.00、120,000.00。
  3. Enter 打开 ✦：演示回答引用 920,000.00 与 800,000.00，并说“剩余股利政策”。Esc 关闭，焦点回 ✦。
  4. NI 改为 1,000,000（用例 a）：剩余股利为 0.00，需外部权益筹资 80,000.00，差额 −400,000.00。
  5. p 改为 0（用例 h）：论断为两种政策的股利相同。
  6. 清空 NI：结果区无旧结果，✦ 为 `blocked`。
  - 390 px 矩阵：w1 中文 / 红、w2 英文 / 绿、w3 中文 / 绿。金额比较按 D1228 调用 `money()`（`packages/infra/test/support/textbook-walkthrough.ts:25`），不改 `textbook-walkthrough.ts`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s72-dividend-policy.test.ts`）：样例、a–h 得到完整回答且只含对应取值的说法；n1–n3′ → 400，模型调用 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma28-dividend-policy.test.ts`，照 MA-27 的场景测试。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `42aad48` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1（含 `-i` 与 `-i -w` 两条补充检索） | 没有已有实现；新标识符未被占用 | 0 |
| P2 | `git grep -n -I -e "股利分配" <rev> -- packages docs/user`；`git grep -n -I -F "/management/dividend" <rev> -- packages` | 分组名与被拒前缀未被占用 | 0；0 |
| P3 | `git grep -n -e "toHaveLength(62)" -e "样例共 62" -e "62 行" -e "目录 62" <rev> -- packages docs/user scripts` | 样例数 62 → 63，逐条分类 | `42aad48` 上 0 行（此时样例为 60）；FAMA-66/67 合并后在实际 base 上重跑，预期命中 `demo-textbook.test.ts`、`teaching-samples.md`、`ui-guide.md` 的计数行，另有与样例数无关的命中须逐条说明 |
| P4 | `git grep -c -e "financial-leverage" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录 MA 末项（MA-27）与导航位置（“预算与规划”子组末项） | 共 20 行；PR 逐文件回应 |
| P5 | `git grep -c -e "MA-27" <rev> -- packages/infra/test` | 教材契约顺序串、分组表、来源表与 MA 走查标题 | 共 38 行；PR 逐文件回应 |

| 计数 | `42aad48` | FAMA-66、FAMA-67 合并后（本项开工基线） | 本项合并后 | 命令 |
| --- | --- | --- | --- | --- |
| 样例 | 60（MA 27） | 62（MA 27） | 63（MA 28） | `demo-textbook.test.ts:176`；契约上限 `demo-textbook.ts:138` `.max(100)` |
| ✦ 范围 | 85 | 87 | 88 | `git --no-pager grep -c "kind: z.literal(" <rev> -- packages/core/src/contracts/ai-interpret.ts` |
| 导航 | 81 | 83 | 84 | `git --no-pager grep -c "{ to: " <rev> -- packages/web/src/app/navigation.ts` |
| MA 分组 | 14 | 14 | 15 | `demo-textbook.test.ts` 分组表 `:219–232` |
| 迁移 | 039 | 039 | 039 | — |

- 若 UI-18 第 6 步（D1264）或其他项先合并改了上述计数或行号，rebase 时按实际 base 重跑并在 PR 写明。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateDividendPolicy(" -e "dividendPolicyClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`packages/web/src` 中 `dividendPolicyClaims(` 为 0 处。

## 冲突域

- **专属文件**：页面 `web/src/dividend-policy/`；契约 `core/src/contracts/dividend-policy*.ts`（`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/dividend-policy.ts` 与 `ai-interpret-scopes/dividend-policy.ts`；演示 `infra/src/demo-ai-dividend-policy.ts`；标签 `web/src/ai-interpret/interpret-labels-dividend-policy.ts`；样例 `core/src/textbook/ma28-dividend-policy.ts`、`ma28-dividend-policy-contrasts.ts`、`dividend-policy-types.ts`、`figures-ma28.ts`；D990 用例文件、`textbook-walkthrough-ma28.ts`、HTTP、场景与页面测试（含 `dividend-policy-loading.test.tsx`）。
- **只属 MA 侧的追加点**（FAMA-66、FAMA-67 都是 FA 项，不改这些位置，冲突少；行号仍在实际 base 上重核）：
  - `packages/core/src/textbook/catalogue-ma.ts`：图表导入 `:22`（`ma27Figures`）与样例导入 `:60`（ma27）之后各加一行；条目 `:181–186` 之后加一项（数组在 `:187` 结束）。样例的 `references` 用 `{ book: "cpa-caiwu-chengben", chapters: ["股利分配、股票分割与股票回购"] }`（照 `ma27-financial-leverage.ts` 的 `{ book: "cpa-caiwu-chengben", chapters: ["资本结构"] }`；按 D1257 的分组规则，章节名用教材章名全称、去掉章号）。
  - `packages/web/src/app/navigation.ts`：**只加一行** `{ to: "/management/dividend-policy" }`，加在“预算与规划”子组（标题 `shell.nav.budgeting` 在 `:137`，链接 `:139–147`）末项 `/management/financial-leverage`（`:147`）之后、链接表结束（`:148`）之前。FAMA-66 在 `:107` 加一行，所以实际 base 上此处约下移 2 行。标签键由路径推出为 `shell.dividendPolicy`。
  - `packages/web/test/App.test.tsx`：“预算与规划”子组列表（`:489–500`）中 `shell.financialLeverage`（`:499`）之后加一行。
  - `packages/web/test/app-route-table-baseline.ts`：路由表在 FAMA-65 项（注释 `:356`、条目 `:357–363`）之后、`// FAMA-62` 注释（`:364`）之前加一项，注释 `// FAMA-68 (D1265): appended after financial-leverage.`；导航表在 financialLeverage 项（`:737–743`）之后、cvp 项（`:744`）之前加一项。
  - MA 走查慢测与 `textbook-walkthrough-samples.ts`：见“端到端场景”。
  - `docs/user/management-accounting.md`：在财务杠杆节（`:211–219`）之后、`## 高低点法`（`:221`）之前加 `## 股利政策 \`#/management/dividend-policy\``。
- **教材共享面**（FAMA-66、FAMA-67 先追加；MA 位置在 FA 插入点之前的，行号多半不变，但仍须重核）：样例 62 → 63。MA 段在 MA-27 之后、FA-29 之前。
  - `packages/core/src/textbook/catalogue.ts`：路由联合 `// FAMA-65` 注释 `:101`、路由 `:102` 之后、FAMA-58 注释 `:103` 之前，加 `// FAMA-68 (D1265): MA-28 alone; appended after MA-27.` 与新路由（FA-34/35 加在 `:111–112` 之后，不影响此处）；ID 顺序表 `"MA-27"`（`:191`）之后、`"FA-29"`（`:192`）之前加 `"MA-28"`（FA-34/35 加在 `:196` 之后）。
  - `packages/core/src/textbook/index.ts`：MA-27 导出块 `:388–401` 之后、`:402`（share-based-payment）之前。
  - `packages/core/src/contracts/demo-textbook.ts`：路由枚举 `:108–109`（MA-27）之后、`:110` 之前（FA-34/35 加在 `:118–119` 之后）。
  - `packages/web/src/app/routes.ts`：`:82`（financial-leverage）之后、`:83`（nonmonetary-exchange）之前；`packages/web/src/app/lazy-pages.ts`：`:161`（FinancialLeverage）之后（FA 项在 `:168` 之后）。
  - `packages/web/src/ui/labels.ts`：`shell.dividendPolicy` 加在中文 `:110`、英文 `:255`（`shell.financialLeverage`）之后，值为“股利政策” / “Dividend policy”。中文位置在 FA 项之前，不变；英文每个 FA 项合并后约下移 1 行。
  - `packages/infra/test/http/demo-textbook.test.ts`：顺序串 `:75` 中 “MA-27” 之后、“FA-29” 之前加 “MA-28”；路由表 MA-27（`:157`）之后加 `["MA-28", "/management/dividend-policy"]`；样例数 `:176`（实际 base 上应为 62）改为 63；分组表 `["MA", "资本结构", ["MA-27"]]`（`:232`，表在 `:233` 结束）之后加 `["MA", "股利分配、股票分割与股票回购", ["MA-28"]]`（MA 组 14 → 15；按 D1257 ⑤，位置以 `textbookSampleGroups` 实际输出为准）；来源表 MA-27（`:448`）之后、FA-29（`:449`）之前加 `["MA-28", "/management/dividend-policy", "/management/dividend", "FAMA-68"]`（第三列为须被拒绝的前缀，`42aad48` 上 0 行）。
  - 用户文档：`docs/user/teaching-samples.md` 在“FAMA-65 起样例共 60 个”（`:86`）及 FAMA-66/67 所加行之后加“FAMA-68 起样例共 63 个”，写明 MA-28 排在 MA-27 之后、FA-29 之前；`:88` 的目录行数改为 63 并补历史；表格在 MA-27 行（`:152`）之后加 MA-28 行，入口写“侧栏‘管理会计’ → ‘预算与规划’ → ‘股利政策’，排在财务杠杆与无差别点之后”。`docs/user/ui-guide.md` 在 `:208`（FAMA-65 行）及 FAMA-66/67 所加行之后加一行。`docs/user/README.md` 在 `42aad48` 上没有 FAMA-65 的管理会计条目，本项不改。
- **共用文件**（只追加，接在 FAMA-66/67 之后）：上节“登记”表各文件、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`docs/user/ai.md`；contracts 子路径三处登记，各在当时末项之后：`packages/core/package.json`（`42aad48` 上末项在 `:162–164`）、`scripts/check-boundaries-data.mjs`（`:206–208` 与 `:354–356`）、`packages/core/test/package-exports.test.ts`（`:165–167`）；新子路径为 `dividend-policy`、`dividend-policy-claims`、`dividend-policy-schema`。
- **与 UI-18 第 6 步**（可并行，D1264）：唯一共用文件是 `scripts/test-shard-weights.json`。两项都只在文件末尾（`42aad48` 上末键在 `:1012`，文件在 `:1013` 结束）另起自己新文件的键，不改已有键；MA 走查键（`:288`）只由本项按实测更新（FA 走查键 `:287` 不归本项）；后合并者 rebase。
- **与 FAMA-66、FAMA-67**：同属教材共享面与 ✦ 登记，**串行**，FAMA-67 合并后才开工（见“开工条件”）。
- **不改**：`web/src/ai-interpret/` 共用代码（除追加本页登记）；已有页面，包括 MA-6 资本预算与 MA-27 财务杠杆；`capital-budget*.ts`、`financial-leverage*.ts`、`exact-decimal.ts`（只导入）；`nav-aliases.ts`；`textbook-walkthrough.ts`；共享 hook 本身；`company-round-trip-reset-ma.test.tsx`；仓储、SQL、迁移、任何 CSS 的已有选择器。越界时停下，报 PO 与 TL。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与对照用例 a–h、d1–d3、w1–w4 的 7 个金额与 2 个论断逐值相符；恒等式 Dr + Rr = NI、Dp + Rp = NI、Rr = min(NI, E)、Rr + Xr = E 由性质测试（固定种子）覆盖 | 契约单测 |
| 2 | **字段**：n1–n3、`-0` 与 `-0.01`、20/21 字符、首尾空白照 FAMA-66；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `dividend-policy-claims.ts`；5 个可达分支各有固定见证；`none × residual_higher` 由性质测试断言不出现，`none × equal` 断言 Dr = Dp = 0 | 契约单测 |
| 4 | **三端措辞**：页面 Claim、演示回答、AI 指令只含“说”的内容，不含“不说”清单中的任一项；Claim 渲染清单中英逐行对应 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围（总数 88）；严格 4 键；字段错误与非字符串值 → 400、模型调用 0 次；白名单 8 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 5 个分支与 `none` 的两种句子；结构上界与合法实测最大长度在 PR 分列，均 ≤ 1200 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；Esc 回焦点 | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例（不收起 ✦）；不进共享矩阵 | 组件测试 |
| 9 | **教材共享面**：目录 63 条、MA 分组 15 组、顺序串、来源表、路由表、导航 84、用户文档同步；P3–P5 逐条回应 | 契约测试、PR 正文 |
| 10 | **导航与搜索**：“预算与规划”子组在财务杠杆与无差别点之后新增一项；nav-search ±0 | App 测试、bundle 报告 |
| 11 | **走查慢测**：步骤 1–6 与 390 px 矩阵在 CI 通过 | CI 链接 |
| 12 | **D1253 自查**：往返（冷路径 + 已加载路径）与窄屏量测结果附在 PR 正文 | PR 正文 |
| 13 | **PR 正文与耗时**：照 FAMA-66 #13；开工条件两条的证据（FAMA-67 合并提交、开工 base 的首屏实测与余量）；复算命令原样重跑 | PR 正文 |
| 14 | **独立 QA**：照 FAMA-66 #14，走查样例与 a、b、g、h、w2，确认“目标资本结构”“投资所需权益资金”“剩余股利政策”“固定股利支付率政策”说法正确，且回答不出现每股股利或“最优股利政策”；另验 n1：结果区无旧结果，✦ 不发请求 | QA 回执 |
| 15 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能、可读性、R3

- **性能**：纯计算，两次整数乘除与舍入；解读请求在服务端 < 50 ms（不含 AI）。
- **预算组成**照 FAMA-65：首屏约 100 B（导航一项 + 路由登记 + 标签键），新路由约 10 KB，公司页目录一行，面板登记一行。
- **首屏门槛**：开工前在当时 main 的 bundle 报告上读首屏值，余量（154,700 − 首屏）须 ≥ 1,154 B；本项合并后余量仍 ≥ D1076 ④ 要求的 1,024 B。不满足时不开工，本项移到 S73（见“开工条件”）。
- **预算串**（未列出的项一律须 ±0）：

  ```text
  --first-screen +130 --route src/dividend-policy/DividendPolicy.tsx=+20480 --chunk src/dividend-policy/DividendPolicy.tsx=+20480 --chunk assets/<页面 CSS>.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  `<页面 CSS>` 先不带预算跑一次读出准确键（预期 `DividendPolicy`），再带预算跑；两次 run 链接贴进 PR。命令照 FAMA-65。
- **可读性**：照 FAMA-66（函数 ≤ 80 行、嵌套 ≤ 3 层、新文件 ≤ 250 行；计算与论断分文件；热点文件只追加并在 PR 写明，包括 `App.test.tsx`、`textbook/index.ts`、`demo-answer-search-scopes.ts`、`ai-interpret.ts`、`ai-interpret-request.ts`、`app-route-table-baseline.ts`）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（金额为分、比例为万分之一）独立复算，只用标准库：

- 脚本：[`FAMA-68-evidence/recompute-fama68.py`](FAMA-68-evidence/recompute-fama68.py)；
- 输出：[`FAMA-68-evidence/recompute-fama68.out.txt`](FAMA-68-evidence/recompute-fama68.out.txt)（Python 3.14.4 生成，61 行，LF 行尾，只含 ASCII）；
- 复跑：在仓库根目录执行 `python design/tasks/FAMA-68-evidence/recompute-fama68.py > out.txt`，再 `git diff --no-index --ignore-cr-at-eol design/tasks/FAMA-68-evidence/recompute-fama68.out.txt out.txt`，应无差异；随机段种子 `random.Random(68)`。末尾的检索计数固定查 `42aad48`，与当前 head 无关。
- 随机段只证明分支可达与不可达，不作测试依据；开发者的单测须独立实现，不复制脚本。

要点（输出原行，略去部分行）：

```text
sample: in NI 2,000,000.00 I 1,800,000.00 e 60.00% p 40.00%
    E 1,080,000.00 Dr 920,000.00 Rr 1,080,000.00 Xr 0.00 Dp 800,000.00 Rp 1,200,000.00 Delta 120,000.00 ('pays', 'residual_higher')
h NI 1,000,000 p 0 (none, equal): in NI 1,000,000.00 I 1,800,000.00 e 60.00% p 0.00%
    E 1,080,000.00 Dr 0.00 Rr 1,000,000.00 Xr 80,000.00 Dp 0.00 Rp 1,000,000.00 Delta 0.00 ('none', 'equal')
    ('none', 'residual_higher') UNREACHABLE (no witness)
cap M 999,999,999.99 -> 14 chars; signed -M -999,999,999.99 -> 15 chars
random seed 68 ('none', 'residual_higher') 0
every amount but Delta >= 0: True ; Delta < 0 seen: True
unreachable ('none', 'residual_higher') seen: False
('none', 'equal') always has Dr = Dp = 0: True
P1 42aad48 packages: 0
```

## 不在范围

- 固定或稳定增长股利政策、低正常股利加额外股利政策；多年度股利序列与股利稳定性比较。
- 股票股利、股票分割、股票回购；每股股利、每股收益与股价影响。
- 股利理论（税差、信号、代理、“一鸟在手”）；股利支付的法律限制（法定公积金、累计亏损弥补）与现金约束。
- 净亏损年度；以前年度未分配利润的动用；债务资金的筹措安排（本页只给权益缺口 Xr）。
- 分录预览、读账、生成凭证、过账；迁移。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1265 | FAMA-68 设计：新增 MA-28 股利政策计算器 `/management/dividend-policy`（导航“管理会计”组“预算与规划”子组、财务杠杆与无差别点之后；目录 MA 段紧接 MA-27、FA-29 之前，分组表新组“股利分配、股票分割与股票回购”；样例 62 → 63；✦ 范围 87 → 88，新范围 `dividendPolicy`；导航 83 → 84；迁移 039 不变）。<br>① 口径：同一组本年净利润与下年投资计划，比较剩余股利政策与固定股利支付率政策下的股利与留存；剩余股利政策先按目标资本结构满足投资所需权益资金，不足时不发股利、外部权益筹资；<br>② 输入：NI `netIncome`、I `investmentRequirement`（0–999,999,999.99）与 e `targetEquityRatio`、p `payoutRatio`（0–100.00），字段规则照 FA-33；没有整组规则；4 键严格对象，服务端重算，白名单出站 8 键；字段键不用 `capitalBudget`（MA-6 范围名）；<br>③ 计算：E、Dp 各舍入一次（半分远离零），Dr = max(0, NI − E)、Xr = max(0, E − NI)、Δ = Dr − Dp；Dr + Rr = NI、Dp + Rp = NI、Rr = min(NI, E) 恒成立；被舍入的量都非负，不存在负半分用例；<br>④ 论断：`residual`（pays / none）与 `comparison`（residual_higher / fixed_higher / equal），在 contracts 子路径 `dividend-policy-claims.ts` 唯一判定；5 个可达分支各有固定见证，`none × residual_higher` 不可达，`none × equal` 只在 Dp = 0 时出现；<br>⑤ 宽度：所有显示金额在 [−M, M] 内，只有 Δ 可为负，最宽 15 字符，上下界可达；<br>⑥ 措辞不涉及其他股利政策、股票股利与分割、股利理论、每股股利与“最优股利政策”；<br>⑦ 换公司重置直接用共享 hook，自有延迟加载往返用例、不进共享矩阵；D1253 两项真实 Chrome 自查都适用；预算首屏 ≤ +130 B、新路由 ≤ 20,480 B、公司页 ≤ +128 B、面板 ≤ +450 B、nav-search ±0，其余 ±0；需要独立 QA；<br>⑧ 排期：S72 弹性项，FAMA-67 合并后且当时 main 首屏余量 ≥ 1,154 B 才开工，否则移到 S73；与 FAMA-66、FAMA-67 串行；与 UI-18 第 6 步（D1264）只共用 `scripts/test-shard-weights.json` 且各加自己的键 | 设计（PO 提议，TL 已裁定，照提议通过，维持条件开工） | 本文；CPA《财务成本管理》股利分配、股票分割与股票回购章；D990；D1076；D1228；D1253；D1257；D1260 |
