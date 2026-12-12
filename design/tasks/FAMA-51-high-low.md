# FAMA-51 高低点法成本分解计算器（MA-21）

- S63 第 ② 项（[S63](S63.md#有序-backlogd1163)），设计决定 D1166（PO 提议，待评审）。
- 基线：main `9be9f4f`。S63 内只有本项碰教材共享面；与 [AUDIT-13](AUDIT-13-d990-claim-preserving-search.md)、[AI-31](AI-31-trade-master-interpret.md) 无合并顺序，合并前 rebase 到最新 main（共用文件见“冲突域”）。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）；开工与 rebase 时都重核，不符时停下报 PO。
- 只计算，不过账，不加迁移（D685）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-51-high-low.md` @ `<main 上的提交>`”（规则 22）。

## 来由

混合成本分解是 CMA / CPA《财务成本管理》“成本性态分析”的第一个计算：把一项既有固定部分、又随业务量变动的成本（如设备维修费、电费）拆成 y = a + b·x。高低点法是教材首先讲、也最常考的方法。学员的难点有四个：

- **按业务量选高低点，不按成本**：成本最高的一期不一定是业务量最高的一期；
- **单位变动成本 b 与固定成本 a** 都从同一对点算出，b 的舍入会传到 a 和预测值；
- **预测只在相关范围内可靠**：预测业务量超出观测范围时，公式仍能算，但教材要求指出外推风险；
- **结果可能不合常理**：b ≤ 0 或 a < 0 说明这两期不能代表成本性态（异常点、结构变化），而不是“没有固定成本”。

仓内没有这一页：检索表 B1（`高低点` / `high-low` / `high low`）在 `9be9f4f` 上 `packages` 内 0 行。最小二乘回归不在本项（见“不在范围”）。

先例：

- 页面结构与行编辑：FAMA-50（`web/src/borrowing-costs/BorrowingCosts.tsx` 与 `borrowing-costs-*`，结果行增删）；
- 严格 schema：`core/src/contracts/borrowing-costs-schema.ts`；
- contracts 层判定函数与子路径：`core/src/contracts/borrowing-costs-claims.ts`，三处登记为 `core/package.json:96`、`scripts/check-boundaries-data.mjs:150` 与 `:243`、`core/test/package-exports.test.ts:99`。

## 设计

### 口径（页面固定说明）

- 每行是**一期**的业务量 x（整数，例如机器工时）与该期的混合成本总额 y（元，两位小数）。各期属于同一相关范围、同一成本结构，由学员保证。
- 只取**业务量最高与最低的两期**；其余各期不参与计算，只用于判断“高低点是否也是成本最高、最低的两期”和预测的相关范围。
- b = (y高 − y低) / (x高 − x低)，a = y高 − b·x高（= y低 − b·x低，两式精确相等）。
- 预测 y0 = a + b·x0，用精确的 a、b 计算，**只舍入一次**；不由展示的 a、b 再算。

### 输入

| 组 | 字段 | 范围 | 错误码 |
| --- | --- | --- | --- |
| 观测期 | 2–12 行，每行业务量 x 与成本总额 y | x 整数 0–999,999,999；y 0.00–999,999,999.99，最多两位小数 | `required`、`invalid`、`out_of_range` |
| 整体 | — | 业务量最高的一期与最低的一期都**唯一** | 最高或最低业务量并列 → `tie`（结果区说明并列的行号，不出结果） |
| 预测 | 业务量 x0（可选） | 留空表示不预测；整数 0–999,999,999 | `invalid`、`out_of_range` |

- 没有名称或备注字段，行以序号（第 1 期…）表示。
- 各行都只有字段错误时只报字段错误，不报 `tie`；所有行字段合法后才判断 `tie`。
- 只有两行且业务量相同，属于 `tie`（最高与最低都并列）。

### 计算（整数分，BigInt；D11）

| 项目 | 精确值 | 展示 |
| --- | --- | --- |
| 高点、低点 | 业务量最大、最小的行 | 行号、x、y |
| 单位变动成本 b | (y高 − y低) / (x高 − x低)，有理数（分 / 单位） | 元，四位小数，四舍五入（远离零） |
| 固定成本 a | y高 − b·x高，有理数（分） | 元，两位小数，四舍五入（远离零） |
| 预测成本 y0 | a + b·x0，有理数 | 元，两位小数，只舍入一次 |

### 样例 MA-21

某车间设备维修费与机器工时（6 期）：

| 期 | 机器工时 x | 维修费 y |
| --- | --- | --- |
| 1 | 4,000 | 15,000.00 |
| 2 | 5,500 | 17,800.00 |
| 3 | 3,000 | 12,600.00 |
| 4 | 7,000 | 21,000.00 |
| 5 | 6,000 | 19,700.00 |
| 6 | 4,500 | 16,300.00 |

预测业务量 x0 = 6,500。

结果：高点第 4 期（7,000，21,000.00），低点第 3 期（3,000，12,600.00）；b = 8,400 / 4,000 = **2.1000** 元 / 工时；a = 21,000 − 14,700 = **6,300.00**；y0 = 6,300 + 13,650 = **19,950.00**（在相关范围内）。高低点也是成本最高、最低的两期。

### 对照用例（每例只改所写字段，其余同样例；PO 在本文 PR 描述中贴出精确分数复算脚本与输出，规则 34）

| # | 改动 | 结果 | 体现的论断 |
| --- | --- | --- | --- |
| 1 | 样例 | b 2.1000，a 6,300.00，y0 19,950.00 | 变动 `positive`、固定 `positive`、高低点 `same`、预测 `withinRange` |
| 2 | 第 5 期成本 21,500.00 | b、a、y0 同样例 | 高低点 `different`（成本最高是第 5 期，不是业务量最高的第 4 期） |
| 3 | x0 = 8,000 | y0 23,100.00 | 预测 `outsideRange` |
| 4 | x0 留空 | 不显示预测 | 预测 `notEntered` |
| 5 | 第 3 期成本 21,000.00 | b 0.0000，a 21,000.00 | 变动 `zero`；高低点 `different`（成本最低是第 1 期） |
| 6 | 第 3 期成本 22,000.00 | b −0.2500，a 22,750.00 | 变动 `negative` |
| 7 | 第 3 期成本 3,000.00 | b 4.5000，a −10,500.00 | 固定 `negative` |
| 8 | 第 3 期成本 9,000.00 | b 3.0000，a 0.00 | 固定 `zero` |
| 9 | 第 3 期业务量 3,001 | b 2.1005，a 6,296.32；y0 **19,949.74**（由展示的 a、b 再算会得 19,949.57） | 预测只舍入一次 |
| 10 | 只两期：(1, 1.00)、(1,000, 999.99)；x0 留空 | b 显示 1.0000，a 显示 0.00，但精确 a = 0.00001001… > 0 | 固定 `positive`（按精确值，不按展示值） |
| 11 | 第 1 期业务量 7,000 | 错误 `tie`：第 1、4 期业务量并列最高 | — |
| 12 | x0 = 3,000 | y0 12,600.00 | 预测 `withinRange`（等于最低业务量也在范围内） |
| 13 | 最宽：两期 (0, 0.00)、(999,999,999, 999,999,999.99)；x0 = 999,999,999 | b 显示 1.0000，a 0.00；y0 **999,999,999.99**（由展示值再算为 999,999,999.00） | D990 最宽输入；预测只舍入一次 |
| 14 | 最宽结果（负）：只两期 (999,999,998, 0.00)、(999,999,999, 999,999,999.99)；x0 = 0 | b **999,999,999.9900**；a **−999,999,997,990,000,000.02**；y0 同 a（18 位整数，含符号与千分位 27 字符） | 变动 `positive`、固定 `negative`、预测 `outsideRange`；D990 与 390 px 的最宽结果 |
| 15 | 最宽结果（正）：只两期 (999,999,998, 999,999,999.99)、(999,999,999, 0.00)；x0 = 0 | b **−999,999,999.9900**；a **999,999,998,990,000,000.01**；y0 同 a | 变动 `negative`、固定 `positive`、预测 `outsideRange` |
| 16 | 全零：只两期 (0, 0.00)、(1, 0.00)；x0 留空 | b 0.0000，a 0.00（精确都为 0） | 变动 `zero` 且固定 `zero`：用“两期成本都为 0”组合措辞，不说“纯变动成本” |
| 17 | 显示为零的正 b：只两期 (0, 0.00)、(1,000, 0.01)；x0 留空 | b 显示 0.0000，精确 b = 0.00001 > 0；a 0.00（精确 0） | 变动 `positiveRoundsToZero`、固定 `zero`；不得说“增加 0.0000” |
| 18 | 显示为零的负 b：只两期 (0, 0.01)、(1,000, 0.00)；x0 留空 | b 显示 0.0000（不带负号），精确 b = −0.00001；a 0.01 | 变动 `negativeRoundsToZero`、固定 `positive` |
| 19 | 显示为零的负 a：只两期 (1,000, 0.01)、(1,999, 0.02)；x0 留空 | b 显示 0.0000，精确 b = 1/99,900 元 ≈ 0.0000100；a 显示 0.00（不带负号），精确 a = −1/99,900 元 | 变动 `positiveRoundsToZero`、固定 `negativeRoundsToZero` |

- 用例 14、15 是结果位数的上界：|b| ≤ 99,999,999,999 分 / 1 单位，|a|、|y0| < 10¹⁸ 元（业务量差至少 1，成本与业务量都不超过上限），故 b 显示至多 17 字符（含符号），a 与 y0 至多 27 字符（含符号与千分位）。负数显示用 `−`；绝对值舍入后为零的值不带负号。

### 论断清单（规则 23、27、31）

| 论断 | 取值 | 由精确事实判定 | 页面文案位置 | 正例 / 反例 |
| --- | --- | --- | --- | --- |
| 单位变动成本 | `positive` / `positiveRoundsToZero` / `zero` / `negativeRoundsToZero` / `negative` | 符号按 b 的精确值；带 `RoundsToZero` 的取值表示精确值非零但四位小数显示为 0.0000 | 结果表下说明 | 用例 1、17、5、18、6 各只出现自己的说法 |
| 固定成本 | `positive` / `positiveRoundsToZero` / `zero` / `negativeRoundsToZero` / `negative` | 符号按 a 的精确值；`RoundsToZero` 同上（两位小数显示为 0.00） | 同上 | 用例 1、10、8、19、7 各只出现自己的说法（用例 10 为 `positiveRoundsToZero`，用例 19 为 `negativeRoundsToZero`） |
| 高低点与成本极值 | `same` / `different` | 高点的 y ≥ 所有其他 y，且低点的 y ≤ 所有其他 y 时为 `same` | 高低点表下说明 | 用例 1 与 2、5 |
| 预测 | `notEntered` / `withinRange` / `outsideRange` | x0 是否填写；x低 ≤ x0 ≤ x高 | 预测行下说明 | 用例 4、1 与 12、3 |

三端措辞（中文；英文同义，演示与出站同取）：

| 取值 | 说 | 不说 |
| --- | --- | --- |
| 变动 `positive` | “业务量每增加一单位，成本增加 {b}” | — |
| 变动 `positiveRoundsToZero` | “业务量每增加一单位，成本略有增加，不足 0.00005 元，按四位小数显示为 0.0000” | “增加 0.0000”“不随业务量变动” |
| 变动 `zero` | “高低两期成本相同，按这两期看成本不随业务量变动；这与混合成本的假定不符，应检查数据” | “这是固定成本” |
| 变动 `negativeRoundsToZero` | “业务量高的一期成本略低，b 为负但绝对值不足 0.00005，显示为 0.0000；这两期不能代表成本性态，应检查异常期” | “减少 0.0000”“不随业务量变动” |
| 变动 `negative` | “业务量高的一期成本反而低，b 为负，这两期不能代表成本性态，应检查异常期” | “业务量增加会节约成本” |
| 固定 `positive` | “固定部分为 {a}” | “没有固定成本” |
| 固定 `positiveRoundsToZero` | “固定部分为正但不足 0.005 元，显示为 0.00” | “固定部分为 0.00”“没有固定成本”“纯变动成本” |
| 固定 `zero`（变动为 `positive` 或 `positiveRoundsToZero`） | “固定部分恰好为 0，按这两期看是纯变动成本” | — |
| 固定 `zero` 且变动 `zero`（全零，用例 16） | 两行合并为一句：“两期成本都为 0，没有可分解的固定或变动成本，应检查数据” | “纯变动成本”“这是固定成本” |
| 固定 `negativeRoundsToZero` | “固定部分为负但绝对值不足 0.005 元，显示为 0.00；它只说明这条直线在相关范围内的位置” | “固定部分为 0.00”“纯变动成本” |
| 固定 `negative` | “固定部分为负，在业务量为 0 附近没有经济含义，只说明这条直线在相关范围内的位置” | “企业有负的固定成本” |

- 由于成本不小于 0 且 x高 > 0，b 为负时 a 必为正，故固定 `zero` 只会与变动 `positive`、`positiveRoundsToZero`、`zero` 同现；判定函数对其余组合不需要措辞，单测断言其不可达。
- 组合用例：用例 16、17、18、19、10、14、15 在**页面文案、演示回答（中英 × 教学开关）与 Copilot 外发指令**三端各有断言，只出现上表对应措辞，且不出现“不说”列。
| 高低点 `same` | “业务量最高、最低的两期也是成本最高、最低的两期” | — |
| 高低点 `different` | “高低点按业务量选取；成本最高或最低的一期不是业务量最高或最低的一期，不用它” | “按成本选高低点” |
| 预测 `notEntered` | 不提预测 | 任何预测数字 |
| 预测 `withinRange` | “预测业务量在观测范围 [x低, x高] 内” | “超出范围” |
| 预测 `outsideRange` | “预测业务量超出观测范围 [x低, x高]，属外推，结果仅供参考” | “在相关范围内” |

- **不允许的论断**：“高低点法用了全部数据”“b 为负说明规模经济”“a 为负说明亏损”“预测成本由展示的 a、b 计算”“高低点法比回归更准确”。用例 1、2、6、7、9 的完整回答都不出现。
- **单一判定**：`highLowClaims` 放在 contracts 层新子路径 `core/src/contracts/high-low-claims.ts`（页面只能导入 `@erp/core/contracts/*`）。演示回答主文、教学原则段、Copilot 范围提示（`claims?`）与页面文案都从这一处取。
- **唯一计算点与流向**（照 FAMA-50）：计算函数（`high-low-calc.ts`）内部持有精确事实 `HighLowExact`（b、a 的分子分母，各行 y，x0），返回前**调用一次** `highLowClaims(exact)`，把 `{ variable, fixed, extremes, prediction }` 放进结果的 `claims`。`HighLowExact` 不导出到结果、不外发 BigInt、不进入任何上下文。页面、服务端、演示回答与 Copilot `claims?(context)` 都只读 `result.claims`，不再调用判定、不重算。
- 新子路径同时登记 `core/package.json` 导出（`:96` 之后）、`scripts/check-boundaries-data.mjs` 的 `:150` 之后与 `applicationContracts`（`:243` 之后）、`core/test/package-exports.test.ts`（`:99` 之后）。
- **反例测试**：每个取值的反例输入下，断言完整的教学模式回答（中英）、记录下来的 Copilot 外发指令与页面文案三端都只出现该取值的说法（规则 31）。
- 回答顺序：高低点的选取 → b → a → 预测（若有）→ 方法局限（教学原则段一句：只用两期，受异常期影响大）。

### 结果 JSON 与 ✦ `highLow`

- 新范围 `highLow`（`core/src/contracts/ai-interpret.ts` 在 `:222–224` `borrowingCosts` 条目之后追加），请求 `{ kind, input }`，服务端用同一纯函数重算，不信任客户端结果。
- **线上 `input`**：`core/src/contracts/high-low-schema.ts`（页面不打包），`z.strictObject`：`rows`：2–12 个 `{ activity, cost }`；`forecast`：**必有键**，整数文本，留空时为 `null`（`input` 恰为 `rows`、`forecast` 两键）。金额为十进制文本（≤ 20 字符），业务量为整数文本。schema 内再跑页面同一套字段规则与 `tie`；任何错误、多键、少键（含缺少 `forecast`）、行数越界或附带 `result` → 400，不调用模型。
- AI 上下文 = `{ scope, teaching, language, input, result }`；`result` 去掉页面判别字段 `status`。
- `result` 白名单：`high`（`{ row, activity, cost }`）、`low`（同）、`variableRate`（四位小数文本）、`fixedCost`、`forecastCost`（无预测时 `null`）、`claims`（恰为四键，值属于各自枚举；取值由精确值判定，`RoundsToZero` 只在显示为零时出现）。
- **隐私断言覆盖整个出站上下文**（照 FAMA-50 的 HTTP 测试）：两个适配器的记录端口，顶层五键、`input` 键集合（有 / 无预测、2 行与 12 行各一次）、`result` 白名单、序列化串与 Copilot payload 不含 `"status"`、`exact` 或任何未舍入的中间值；用例 1 与 10 之外再验：用例 9 的出站只有舍入后的 y0。附带 `result` 或多余键返回 400，模型调用 0 次。
- **D990 最宽输入**：在 `infra/test/demo-ai-answer-limit.test.ts` 的 `:39` 导入与 `:85` 用例表之后追加样例、全部对照用例与用例 13（最宽）；另构造 12 行、每行 x、y 都取最大位数且高低点 `different`、预测 `outsideRange` 的上下文（最长句型组合）；再构造与用例 14、15 同一高低点（业务量相差 1，使 b、a、y0 达到上节的**结果**位数上界）的上下文，因中间不能再有其他业务量，用两行并逐一配上 `withinRange` / `outsideRange` 的预测；这些上下文中英 × 教学开 / 关都 ≤ `aiInterpretLimits.answer`（1200），并保留论断清单的全部区分。PR 正文附每条句型的**结构上界**：固定文字 + 每个数字位置的最大**渲染**长度（b 17、a 与 y0 27、业务量 11、成本 14 字符，取自用例 14 / 15 的实际渲染输出，不由输入位数推算）。若 [AUDIT-13](AUDIT-13-d990-claim-preserving-search.md) 已合并，`highLow` 须在其搜索框架中登记（规则 33）；若本项先合并，由 AUDIT-13 登记。
- `calculator-instructions.ts` 只追加本条目（`ai-interpret-scopes/calculator-instructions.ts:32` 导入、`:73` 映射之后）；注册在 `registry.ts:91`、`:274` 之后；演示分派在 `infra/src/demo-ai-interpret.ts:153` 之后；`docs/user/ai.md` 在 `:71` 之后加一行，范围总数按合并时 `grep -c 'kind: z.literal('` 的实际值（与 AI-31 谁后合并谁 +1，见 S63 共用文件规则）。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- 页面只有一个 `InterpretButton`，在结果区标题“高低点法”旁，`aria-label`“解读高低点法”（英文 “Interpret the high-low method”），`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。
- 状态（有字段错误 / `tie` / 已算出 / 解读中 / 输入已更改 / 载入样例）与 FAMA-50 相同；面板**关闭**时，有字段错误或 `tie` 则 ✦ 处于 `blocked`（按下不打开面板）；面板**已打开**时出现这两类错误，✦ 仍可用于收起面板（S59 行为，点击 ✦ 或 Esc 均可），收起后才变为 `blocked`（见第 i 行）。
- **异步事件表**按 [S59 共用表](S59.md#计算器--共用状态与异步事件表fama-43fama-44) a–i 逐行验收：
  - **业务键** = 公司 + 规范化输入（业务量为整数、成本为分、预测为整数或 `null`、行按序号）；
  - **合法修改**：x0 由 6,500 改为 8,000（`withinRange` → `outsideRange`）；
  - **不合法修改**：第 1 期业务量改为 7,000（`tie`）；另测第 2 期成本改为 `1.234`（`invalid`）；
  - **第 i 行**：有回答且面板打开时，把第 1 期业务量改为 7,000（产生 `tie`）：面板显示“输入已更改”，✦ 此时**仍可用于关闭面板**（S59 行为，不因 `tie` 立即禁用）。分两个测试：(a) 点击 ✦ 关闭；(b) 面板内按 Esc 关闭。两者关闭后焦点回到 ✦，✦ 变为 `blocked`，再按 ✦ 不打开面板；改回 4,000 后 ✦ 可用。
- **规则 24、26 的状态改变操作**（PR 正文逐项写“操作 → 提交的测试 `path:line`”，独立 QA 不能代替）：
  1. 增加一期：第 12 行出现后“增加”禁用，焦点留在新行业务量框；
  2. 删除一期：只剩 2 行时“删除”禁用，焦点移到上一行（删第 1 行时移到下一行）；
  3. 清空预测：x0 清空后预测行消失、说明改为不提预测，焦点留在 x0 框。
- **规则 28 布局**：390 px 下用用例 14（含 27 字符的负 a 与 y0）与用例 15 的结果实测，若表格需横向滚动，用 `infra/test/support/ai-interpret-layout.ts` 的 `expectFrameClear`。

### 检索表（规则 29）

PR 正文按编号逐行回应，原样贴出带 revision 与 pathspec 的完整命令和原始计数（`| Measure-Object` 或 `wc -l`）；未命中不能当作“不存在”的证据，须配合具体锚点。

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `9be9f4f` 计数 |
| --- | --- | --- | --- |
| B1 | `git grep -n -i -e "高低点" -e "high-low" -e "high low" <rev> -- packages` | 确认没有已有实现 | 0 |
| B2 | `git grep -n -i -e "highLow" -e "high-low" <rev> -- packages scripts docs` | 新标识符未被占用 | 0 |
| B3 | `git grep -n -e "toHaveLength(45)" -e "45 个" -e "45 条" -e "45 行" -e "forty-five" -e "(45)" <rev> -- packages docs scripts` | 样例数 45 → 46（模板自查第 28 条），逐条分类 | 16（`packages` 与 `docs/user` 中 8 条：需改 3——`teaching-samples.md:70`、`:73`，`demo-textbook.test.ts:155`；`ui-guide.md:182` 是 FAMA-50 的历史行，保留并在其后加一行；无关 4——`bench/reports.test.ts:144`、`:223`，`demo-ai-chart-account.test.ts:56`，`demo-ai-dimension-config.test.ts:71`；其余 8 条在 `docs/demo` 发布记录，不改） |
| B4 | `git grep -n -e "borrowing-costs" <rev> -- packages/core/src/textbook/catalogue.ts packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 末项锚点：新路由接在其后 | 5 |
| B5 | `git grep -n -e '"FA-25"' -e "\.last()" -e "\.at(-1)" <rev> -- packages/infra/test/http packages/web/test` | 依赖“最后一个样例”的测试，逐条判断是否需改 | 189 |
| B6 | `git grep -n -e "MA-1 to MA-20" <rev> -- packages/infra/test` | MA 走查标题 | 1（`textbook-walkthrough-ma-gui.slow.test.ts:140`） |

### 调用点（规则 30）

PR 正文附 `git grep -n -e "highLow(" -e "highLowClaims(" <head> -- packages/web/src` 的命令与输出，说明每次结果渲染只算一次：页面结果所有者调用一次计算函数，把结果（含 `claims`）传给结果区；`packages/web/src` 中 `highLowClaims(` 应为 0 处。

## 冲突域

- **专属**：新页面 `web/src/high-low/HighLow.tsx` 与 `high-low-*`；`core/src/contracts/high-low.ts`、`high-low-calc.ts`、`high-low-schema.ts`、`high-low-claims.ts`；`core/src/application/high-low.ts`；`ai-interpret-scopes/high-low.ts`；演示回答 `infra/src/demo-ai-high-low.ts` 与披露文件；样例文件 `ma21-high-low.ts`、`ma21-high-low-contrasts.ts`、`figures-ma21.ts`；D990 用例文件 `demo-answer-cases-high-low.ts`。
- **教材共享面**（S63 内只有本项碰）：
  - 目录顺序：MA-21 排在 FA-25 之后（`catalogue.ts:151`）；路由联合类型在 `:82` 之后追加，加 FAMA-51 注释；`catalogue-ma.ts` 在 MA-20 条目（`:136–139`）之后加 MA-21；
  - 教材契约路由枚举在 `demo-textbook.ts:89` 之后追加 `/management/high-low`；
  - `web/src/app/routes.ts:70` 之后加路由、`lazy-pages.ts:141` 之后加懒加载；导航 MA 组在经济订货量（`navigation.ts:110`）之后加一项；`ui/labels.ts`；
  - MA 走查 `textbook-walkthrough-ma-gui.slow.test.ts:140` 在 MA-20 之后打开 MA-21 并更新标题为 “MA-1 to MA-21”；该用例超过 60 s 时按 D1134 拆分；
  - `demo-textbook.test.ts:155` 的样例数 45 → 46；`docs/user/teaching-samples.md:70`、`:73` 与样例表；`docs/user/ui-guide.md:182` 之后加一行。
- **共用（只追加）**：`ai-interpret.ts`、`registry.ts`、`calculator-instructions.ts`、`demo-ai-interpret.ts`、`demo-ai-answer-limit.test.ts`、`scripts/test-shard-weights.json`、`docs/user/ai.md`、contracts 子路径三处登记。与 AI-31 都追加 `ai-interpret.ts` 与 `registry.ts`：后合并者 rebase 并更新 `ai.md` 范围总数。
- **不改**：`web/src/ai-interpret/` 共用代码；MA-20 等已有页面；仓储、SQL、迁移。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 样例与用例 2–19 逐分（b 逐万分之一）相等；随机输入下：精确 a + b·x高 = y高 且 a + b·x低 = y低；y0 由精确值只舍入一次（用例 9、13 的两种算法差额被测试锁定） | 纯函数单测 + 性质测试 |
| 2 | 论断四行按精确符号判定，并区分显示为零：用例 10 为固定 `positiveRoundsToZero`，用例 17 / 18 为变动 `positiveRoundsToZero` / `negativeRoundsToZero`，用例 19 为固定 `negativeRoundsToZero`，用例 16 两者皆 `zero`；用例 12 边界为 `withinRange` | 纯函数单测 |
| 3 | 字段规则与 `tie`：用例 11、两行同业务量、x 非整数、y 三位小数、行数 1 与 13、x0 越界各一例；有错误时结果区不显示旧结果 | 契约单测 + 组件测试 |
| 4 | 服务端重算与隐私：两个适配器的出站上下文满足上节，`input` 恰为 `rows` 与 `forecast` 两键，无预测时 `forecast: null`；缺少 `forecast`、附带 `result`、多余键或行数越界 → 400、模型调用 0 次 | HTTP 测试 |
| 5 | D990：样例、全部对照用例（含最宽结果用例 14、15）与 12 行最长组合在中英 × 教学开关都 ≤ 1200，论断区分齐全；PR 正文附由渲染输出得出的结构上界；按 AUDIT-13 的合并先后在搜索框架登记 | 长度测试 + PR 正文 |
| 6 | 每个论断取值只在 `highLowClaims` 一处判定；每个取值的反例输入下，完整教学回答（中英）、Copilot 外发指令与页面文案都只出现该取值的说法；组合用例 16、17、18、19、10、14、15 三端各有断言 | 演示测试 + 适配器测试 + 组件测试 |
| 7 | 异步事件表 a–i 每行一个组件测试，第 i 行点击 ✦ 与 Esc 两种关闭各一个；页面隐私文字与面板披露一致 | 组件测试 |
| 8 | 规则 24、26：上节三项操作各有提交的键盘测试，PR 正文逐项列 `path:line` | 组件测试或慢测 |
| 9 | MA-21 登记到教材目录（FA-25 之后），MA 走查打开 MA-21 并核对 b 2.1000、a 6,300.00、y0 19,950.00；全仓样例数为 46；检索表 B3、B5 逐条分类附在 PR | 慢测 + 教材契约测试 |
| 10 | 中英双语、红绿主题（`negative`、`outsideRange` 与 `different` 的说明用强调色，字段错误为红色）、键盘（Tab 遍历全部输入，Enter 打开 ✦、Esc 关闭后焦点回到 ✦）；390 px 真实 Chrome 实测 12 行最宽输入与用例 14、15 的最宽结果：页面无横向溢出，金额不跨行 | 真实浏览器慢测 |
| 11 | bundle：首屏 ≤ +130 B；新路由 ≤ 20,480 B；公司页 ≤ +128 B；面板 ≤ +450 B；其余 ±0；请求评审时 PR 正文附最终 head 的 Linux bundle 原始数据（规则 8），超出时停下按规则 17 报 TL | bundle-measure + PR 正文 |
| 12 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 13 | 检索表 B1–B6 逐行回应（规则 29）；调用点清单（规则 30）；规则 32：新增出站指令后在 `packages/infra/test/http` 检索 `highLow` 的精确期望并本地跑 `npx vitest run packages/infra/test/http`，贴命令、计数与运行摘要 | PR 正文 |
| 14 | 独立 QA 在 Demo 窗口外、真实 Windows Chrome 走查样例与用例 2、3、6、7、11，键盘走查第 i 行与三项状态改变操作；读中英回答确认通顺、同义 | QA 回执 |
| 15 | [S63 DoD](S63.md#dod开发任务书共用逐条勾选后才能请求合并) 逐条勾选；规则 14 不适用（无虚拟列表），PR 写明 | PR 正文 |

## 性能、可读性、R3

- 纯计算：至多 12 行，同步重算；解读请求服务端 < 50 ms（不含 AI）。
- **预算组成（规则 9）**：首屏 = 导航一项（中英文案）+ 路由登记 ≈ 110 B + 余量 20 B；新路由 = 计算 ≈ 1.5 KB、准则说明与教学文字（中英）≈ 5 KB、一个行编辑器与两张结果小表 ≈ 6 KB、过时提示与隐私文字 ≈ 1 KB，余量约 6 KB（FAMA-48 实测 19,901 B，本页更简单）；公司页 = 教材目录一行 ≈ 64 B + 余量 64 B；面板 = 懒加载披露 ≈ 390 B + 余量 60 B。
- **可读性**：具名函数各 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出最长的三个文件与三个函数（D940）。
- R3：需要。迁移：无。

## 不在范围

最小二乘回归与散点图法；多个成本动因；剔除异常期的自动建议；与总账、成本对象联动或过账。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1166 | FAMA-51 设计：新增 MA-21 高低点法计算器 `/management/high-low`（导航 MA 组经济订货量之后，目录 FA-25 之后，样例 45 → 46）。<br>① 输入 2–12 期业务量（整数）与成本（分），可选预测业务量；最高或最低业务量并列为 `tie`；<br>② b、a、y0 用 BigInt 精确有理数计算，b 显示四位小数，a、y0 显示到分，y0 只舍入一次（不由展示值再算）；<br>③ 论断四行（变动成本符号、固定成本符号、高低点是否也是成本极值、预测是否在观测范围内）按精确符号在 contracts 子路径 `high-low-claims.ts` 唯一判定，b、a 精确非零而显示为零时另有 `RoundsToZero` 取值与措辞，全零用组合措辞，三端只读 `result.claims`；<br>④ 新 ✦ 范围 `highLow`，严格 schema（`input` 恰为 `rows` 与必有的 `forecast`，留空为 `null`）、服务端重算、白名单出站；输入改出 `tie` 时 ✦ 仍可关闭已开面板，关闭后 `blocked`；<br>⑤ D990 最宽输入（12 行最大位数、用例 13）与最宽结果（用例 14、15：18 位整数的 a、y0）附由渲染输出得出的结构上界，390 px 实测最宽结果，并按合并先后在 AUDIT-13 搜索框架登记；<br>⑥ 预算：首屏 ≤ +130 B，新路由 ≤ 20,480 B，公司页 ≤ +128 B，面板 ≤ +450 B；<br>⑦ 回归分析不在本项 | 设计（PO 提议） | 本文；D990；D1164；FAMA-50（D1149） |
