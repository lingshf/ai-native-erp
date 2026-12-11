# FAMA-49 经济订货量与再订货点计算器（MA-20）

- S61 第 ② 项（[S61](S61.md#有序-backlogd1139)），设计决定 D1142（PO 提议，待评审）。
- 基线：main `5361ef3`。教材共享面在 [FAMA-48](FAMA-48-provisions.md) **之后**合并：可同时开发，FAMA-48 合并后 rebase 一次再合并。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）；开工与 rebase 时都重核，不符时停下报 PO。
- 只计算，不过账，不加迁移（D685）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-49-economic-order-quantity.md` @ `<main 上的提交>`”（规则 22）。

## 来由

存货管理是营运资本管理的经典题型（CPA《财务成本管理》营运资本管理一章、OpenStax《管理会计》）：每次订多少（经济订货量），何时订（再订货点），安全库存要多花多少。学员的难点有四个：

- 公式给出的 Q* = √(2DK/H) 通常不是整数，实际批量要比较相邻整数的总成本；
- 只有在 Q* 恰为整数时，订货成本才等于储存成本；
- 安全库存增加储存成本、提高再订货点，但不改变经济订货量；
- 偏离经济订货量多花的成本，往往比学员预想的小，且多订与少订都多花。

仓内没有这一章：`git grep -n -i -e "economic order" -e "经济订货" -e "reorder" -e "再订货" -e "safety stock" -e "安全库存" -e "\beoq\b" -- packages/core/src packages/web/src` 在 `5361ef3` 上只命中 3 行 `biome-ignore` 注释中的 “reorder”（`web/src/Migration.tsx:81`、`web/src/ai-command/candidate-rows.tsx:34`、`web/src/management/allocation-answer.tsx:69`）。

先例：

- 页面结构：FAMA-47（`web/src/management/CashBudget.tsx` 与 `cash-budget-*.tsx|ts`）；
- 严格 schema：`core/src/contracts/cash-budget-schema.ts`；
- 论断单点判定：`core/src/application/cash-budget.ts:40` 的 `cashBudgetClaims` 与 Copilot 侧钩子 `claims?(context)`（`core/src/application/ai-interpret-scopes/registry.ts:109`）。注意：FAMA-47 页面的年末文案在组件内判定（`web/src/management/cash-budget-result.tsx:29`），**不要照抄**；本页按规则 27 从 contracts 层的同一判定函数取。

## 设计

### 输入（没有增删行）

| 组 | 字段 | 范围 | 错误码 |
| --- | --- | --- | --- |
| 需求与成本 | 年需求量 D；每次订货成本 K；单位年储存成本 H | D 为整数 1–999,999,999；K、H 为 0.01–999,999,999.99 | `required`、`too_large`、`invalid`、`out_of_range` |
| 交货与安全库存 | 年工作日 W；交货期 L（天）；安全库存 SS | W 为整数 1–366；L 为整数 0–W；SS 为整数 0–999,999,999 | 同上；L > W → `out_of_range` |
| 自定批量（可空） | Qu | 整数 1–999,999,999 | 同上 |

- 没有名称或备注字段。数量单位为“件”，金额单位为元。
- 页面说明写明假定：需求均匀、瞬时到货、不允许缺货、没有数量折扣；安全库存全年平均持有。

### 计算（整数与整数分，BigInt；D11）

- **经济订货量 Q**：
  - Q*² = 2DK/H（有理数）。用 BigInt 整数平方根求 lo = ⌊Q*⌋，候选为 lo 与 lo + 1（都不小于 1）；
  - 按精确总成本 tc(Q) = DK/Q + QH/2 比较（BigInt 交叉相乘，单位为分），取小者；**相等时取较小的 Q**；
  - Q* < 1 时 Q = 1。
  - 页面同时显示 Q* 的近似值（两位小数，只作说明）与年订货次数 D/Q（两位小数）。
- **成本**（四舍五入远离零，与 `bad-debt-allowance-shown.ts:31` 的口径一致）：
  - 订货成本 = round(DK/Q)，储存成本 = round(QH/2)，**各自舍入**，只作分项展示；
  - 安全库存成本 = SS × H（精确，不需舍入）；
  - **合计 = round(DK/Q + QH/2) + SS × H**，即周转部分按精确值只舍入一次；
  - 因舍入单调，自定批量多花的成本 = 合计(Qu) − 合计(Q) **恒 ≥ 0**。若用分项之和作合计，多花可为 −0.01（如 D 1、K 0.13、H 0.01：Q 5 分项之和 0.06，Qu 4 分项之和 0.05），所以不采用。
  - 页面在年成本表下写明：“订货与储存成本分别舍入，合计按精确值舍入，可能相差 0.01。”
- **再订货点** ROP = ⌈D × L / W⌉ + SS（交货期内需求向上取整）。页面显示交货期需求的近似值（两位小数）与取整结果。

### 样例 MA-20（手算，已用精确分数脚本核对）

输入：D 3,600 件；K 200 元 / 次；H 4 元 / 件·年；W 360 天；L 5 天；SS 30 件；Qu 400 件。

| 项目 | 计算 | 结果 |
| --- | --- | ---: |
| Q* | √(2 × 3,600 × 200 / 4) | 600（恰为整数） |
| 年订货次数 | 3,600 / 600 | 6.00 |
| 订货成本 | 3,600 × 200 / 600 | 1,200.00 |
| 储存成本 | 600 × 4 / 2 | 1,200.00 |
| 安全库存成本 | 30 × 4 | 120.00 |
| 合计 | | **2,520.00** |
| 再订货点 | ⌈3,600 × 5 / 360⌉ + 30 = 50 + 30 | **80** |
| 自定批量 400 | 订货 1,800.00 + 储存 800.00 + 安全库存 120.00 = 2,720.00 | 多花 **200.00** |

### 对照用例（已用精确分数脚本核对，金额单位元）

| # | 输入（未写的同样例） | 关键结果 | 用途 |
| --- | --- | --- | --- |
| 1 | 样例 | Q 600；订货 = 储存 = 1,200；合计 2,520；ROP 80；Qu 400 多花 200 | 主例 |
| 2 | D 1,101，K 0.10，H 2 | Q* ≈ 10.49，四舍五入为 10，但精确比较 tc(10) = 21.01 > tc(11) ≈ 21.0091，取 Q 11；订货 10.01，储存 11.00；安全库存 60；合计 81.01；交货期需求 15.29 → ROP 46 | Q* 非整数，取相邻整数中较优者；**能区分**直接四舍五入 Q*（会得 10） |
| 3 | D 1，K 0.01，H 999，L 0，SS 0 | Q 1；订货 0.01，储存 499.50，合计 499.51；ROP 0 | Q* < 1 取 1 |
| 4 | L 0，SS 0 | 合计 2,400；ROP 0 | 无交货期与安全库存 |
| 5 | D 1,000，K 200，H 4，W 365，L 7，SS 0 | Q 316；订货 632.91，储存 632.00，合计 1,264.91；交货期需求 19.18 → ROP 20 | 再订货点向上取整 |
| 6 | D 110，K 1，H 2，SS 0 | Q* ≈ 10.49，10 与 11 精确相等，取 Q 10；订货 11.00，储存 10.00，合计 21.00 | 并列取较小 |
| 7 | Qu 600 | 多花 0.00（Qu = Q） | 自定批量等于 EOQ |
| 8 | D 999,999,999；K 999,999,999.99；H 0.01；W 366；L 365；SS 999,999,999 | Q 14,142,135,617；订货 70,710,678.08；储存 70,710,678.09；安全库存 9,999,999.99；合计 151,421,356.16；ROP 1,997,267,758 | 上限与 BigInt 精度；390 px 下最长数字 |
| 8b | D 999,999,999；K 0.01；H 999,999,999.99；W 366；L 0；SS 0 | Q 1；订货 9,999,999.99；储存 500,000,000.00；合计 509,999,999.99 | 另一端上限 |
| 9 | D 1，K 0.13，H 0.01，L 0，SS 0，Qu 4 | Q 5；订货 0.03、储存 0.03（显示相等，精确值不等）；合计 0.05，分项之和 0.06；Qu 4 合计 0.05，多花 0.00（精确值大于 EOQ） | 合计舍入规则；脚注成立 |
| 9b | 同 9，Qu 6 | 多花 0.00 | 同上，另一侧 |
| 10 | 同 6，Qu 11 | 多花 0.00（精确相等） | 并列时的另一候选 |
| 11 | Qu 900 | 合计 2,720（订货 800、储存 1,800、安全库存 120），多花 200，与 Qu 400 相同 | 多订、少订都多花 |
| 12 | D 0；K 0；Qu 0；H 为空 | `out_of_range`（D、K、Qu）、`required`（H）；结果区不显示旧结果 | 字段规则 |
| 12′ | W 5；L 6 | `out_of_range`（L > W）；结果区不显示旧结果 | 字段规则 |

### 论断清单（规则 7、19、23、27）

| 论断 | 成立条件（由内部事实判定，见下） | 页面文案 | 反例（测试输入，中英各一） |
| --- | --- | --- | --- |
| “在经济订货量处，订货成本恰好等于储存成本” | `facts.costsBalanced` | 年成本表下说明 | 用例 2、5、6、9 不出现 |
| “Q* 不是整数，比较相邻两个整数批量的总成本后取 Q” | `facts.starFractional` | 经济订货量表下说明 | 用例 1、3 不出现 |
| “两个相邻批量总成本相等，取较小的 Q” | `facts.candidateTie` | 同上 | 用例 1、2 不出现 |
| “按公式不足 1 件，按 1 件订货” | `facts.belowOne` | 同上 | 用例 1 不出现 |
| “安全库存每年增加储存成本 X，但不改变经济订货量” | `facts.hasSafetyStock` | 年成本表下说明 | 用例 4、6 不出现 |
| “交货期需求不是整数，再订货点向上取整” | `facts.leadDemandRoundedUp` | 再订货点一行 | 用例 1 不出现 |
| “自定批量 Qu 每年多花 X” | `facts.customComparison = more` | 自定批量一栏下说明 | 用例 7、9、10 不出现 |
| “自定批量与经济订货量的年成本相同（到分）” | `facts.customComparison = same` | 同上 | 用例 1、7 不出现 |
| “安全库存会改变经济订货量”“批量越大越省”“自定批量比经济订货量更省”“订货成本总是等于储存成本” | 不允许 | — | 用例 1、2、11 |

- **单一判定**：判定函数放在 contracts 层（建议 `core/src/contracts/economic-order-quantity-claims.ts`，导出 `economicOrderQuantityClaims(result)`），页面只能导入 `@erp/core/contracts/*`。演示回答主文、教学原则段、Copilot 范围提示与页面文案都从这一处取（规则 23、27）。新子路径须同时登记 `core/package.json` 导出、`scripts/check-boundaries-data.mjs` 的 `applicationContracts` 与 `core/test/package-exports.test.ts`。
- **内部事实契约**：出站 `result` 只有舍入后的数字文本，无法精确判定上表各条，因此纯计算函数同时返回结果与内部事实：`calculateEconomicOrderQuantity(input) → { result, facts }`。`facts` 的类型 `EconomicOrderQuantityFacts` 与 `result` 同在 `core/src/contracts/economic-order-quantity.ts`，字段与精确定义如下（D、Qu、SS、L、W 为整数，K、H 为整数分，全部 BigInt 交叉相乘，不经过浮点或显示文本）：

  | 字段 | 类型 | 精确定义 |
  | --- | --- | --- |
  | `belowOne` | boolean | 2DK < H（即 Q*² < 1） |
  | `starFractional` | boolean | 非 `belowOne`，且 2DK / H 不是完全平方有理数（lo² × H ≠ 2DK） |
  | `candidateTie` | boolean | `starFractional`，且 tc(lo) = tc(lo + 1)，化简后即 2DK = lo × (lo + 1) × H（用例 6：22,000 = 10 × 11 × 200） |
  | `costsBalanced` | boolean | 2DK = Q² × H |
  | `hasSafetyStock` | boolean | SS > 0 |
  | `leadDemandRoundedUp` | boolean | D × L mod W ≠ 0 |
  | `customComparison` | `"none"` / `"same"` / `"more"` / `"equal"` | 无 Qu → `none`；Qu = Q → `equal`；Qu ≠ Q 且舍入后合计之差 = 0 → `same`；> 0 → `more`（不会 < 0，见计算节） |

- **判定只用事实**：`economicOrderQuantityClaims(facts)` 只读 `facts`，不读 `result` 的数字文本，也不读页面状态；页面、演示回答与 Copilot 范围提示都调用它。服务端从校验后的 `input` 重新调用纯函数得到 `facts`，不接收客户端事实。
- **`facts` 不出站**：AI 上下文的 `result` 仍只用下节白名单，**不增加**任何事实字段；隐私测试断言序列化上下文与 Copilot payload 不含 `facts` 及上表任一键名。
- 不得用分项的显示值比较（用例 9 的订货、储存显示相等但精确不等）。纯函数单测对上表每个字段至少各有一真一假的用例（用例 1、2、3、5、6、7、9 已覆盖；`customComparison = none` 另加清空 Qu 的一例），并有性质测试：随机输入下 `customComparison ≠ "none"` 时舍入后多花 ≥ 0。
- **反例测试**：断言完整的教学模式回答（中英）、记录下来的 Copilot 外发指令中都不出现对应论断；页面文案列的反例由组件测试断言页面不显示该句。
- 回答顺序：经济订货量与为什么取这个整数 → 订货、储存、安全库存成本与合计 → 再订货点 → （有 Qu 时）多花多少。

### 结果 JSON 与 ✦ `economicOrderQuantity`

- 新范围 `economicOrderQuantity`，请求 `{ kind, input }`，服务端用同一纯函数重算，不信任客户端结果。
- **线上 `input` 与页面状态分开定义**：放在单独的 `core/src/contracts/economic-order-quantity-schema.ts`（页面不打包它），用 `z.strictObject`，键集合恰好是 `demand`、`orderCost`、`holdingCost`、`workingDays`、`leadDays`、`safetyStock` 与可选的 `customQuantity`（都是十进制文本，≤ 20 字符）。schema 内再跑页面同一套字段规则；任何字段错误、多键、少键或附带 `result` → 400，不调用模型。
- AI 上下文 = `{ scope, teaching, language, input, result }`；`result` 去掉页面判别字段 `status`。
- `result` 白名单（只有数字文本）：`quantity`、`orders`、`orderingCost`、`holdingCost`、`safetyStockCost`、`total`、`leadDemand`、`reorderPoint`，有 Qu 时另有 `custom`（`orderingCost`、`holdingCost`、`total`、`extra`）。
- **隐私断言覆盖整个出站上下文**（照 `infra/test/http/ai-interpret-ma-s60-cash-budget.test.ts`）：演示与 Copilot 两个适配器的记录端口，顶层五键、`input` 键集合（有、无 Qu 各一次）、`result` 白名单、序列化串与 Copilot payload 不含 `"status"`；附带 `result` 或多余键返回 400，模型调用 0 次。
- **D990 长度护栏**：在 `infra/test/demo-ai-answer-limit.test.ts`（第 97 行“covers every interpret scope”）登记样例与最宽上下文用例 8（加 Qu 1）；中英 × 教学开 / 关，回答都不超过 `aiInterpretLimits.answer`，且保留论断清单要求的全部区分。
- `calculator-instructions.ts` 只加本条目；`docs/user/ai.md` 加一行，范围总数 65（规则 21）。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- 页面只有一个 `InterpretButton`，在结果区标题“经济订货量”旁，`aria-label`“解读经济订货量”（英文 “Interpret economic order quantity”），`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。
- 状态（有字段错误 / 已算出 / 解读中 / 输入已更改 / 载入样例）与 FAMA-43 相同（[FAMA-43 状态表](FAMA-43-intangible-assets.md#入口与提示的状态转换规则-5)）。
- **异步事件表**按 [S59 共用表](S59.md#计算器--共用状态与异步事件表fama-43fama-44) a–i 逐行验收：
  - **业务键** = 公司 + 规范化输入（数量为整数，金额为分，Qu 为空时记为空）；
  - **合法修改**：SS 30 → 0；
  - **不合法修改**：L 改为 400（`out_of_range`）；
  - **第 i 行**：有回答时把 L 改为 400，然后在面板内按 Esc（另测“收起”按钮）→ ✦ 恢复 `blocked`、按 ✦ 不打开面板；改回 5 后 ✦ 可用。
- **规则 24、26 的状态改变操作**：清空与填写 Qu 会显示或隐藏年成本表的“自定批量”一栏与差额行。PR 正文写“操作 → 提交的测试 `path:line`”：
  1. 清空 Qu：自定批量一栏消失，Tab 顺序不变、✦ 状态正确；
  2. 重新填写 Qu：该栏出现。
  每项由键盘实际执行并断言。没有其他禁用、启用控件的操作。
- **规则 28 布局**：年成本表在 390 px 下有自定批量一栏时若需横向滚动，遮挡与溢出断言用 `packages/infra/test/support/ai-interpret-layout.ts` 的 `expectFrameClear`（先例 `costing-posting-gui.slow.test.ts:124`）；Tab 顺序断言沿用 `infra/test/support/textbook-walkthrough-ma19.ts` 的写法。另写同类断言须在 PR 写明理由。

## 冲突域

- **专属**：
  - 新页面 `web/src/management/EconomicOrderQuantity.tsx` 与 `economic-order-quantity*`；
  - `core/src/contracts/economic-order-quantity.ts`、`-calc.ts`、`-schema.ts`、`-claims.ts`；`core/src/application/economic-order-quantity.ts`；`ai-interpret-scopes/economic-order-quantity.ts`；
  - 演示回答 `infra/src/demo-ai-economic-order-quantity.ts` 与披露文件；
  - 样例文件 `ma20-economic-order-quantity.ts`、`ma20-economic-order-quantity-contrasts.ts`、`figures-ma20.ts`、`economic-order-quantity-types.ts`；
  - 走查辅助 `infra/test/support/textbook-walkthrough-ma20.ts`；D990 用例文件 `demo-answer-cases-economic-order-quantity.ts`。
- **教材共享面（FAMA-48 之后合并）**：
  - 目录顺序：MA-20 排在 FA-24 之后；`catalogue.ts` 注释与路由联合类型；
  - 教材契约路由枚举追加 `/management/economic-order-quantity`（接在 FAMA-48 的 `/provisions` 之后）；
  - `web/src/app/` 路由与导航（MA 组 `/management/cash-budget` 之后，`navigation.ts:107`）、`ui/labels.ts`；
  - MA 走查在 MA-19 之后打开 MA-20（同一条用例，`textbook-walkthrough-ma-gui.slow.test.ts:140`；若超过 60 s 按 D1134 另拆）；
  - `demo-textbook.test.ts` 的样例数 43 → 44；`docs/user/teaching-samples.md` 的样例数行与样例表。
- **共用（只追加）**：解读注册文件、`calculator-instructions.ts`、`demo-ai-answer-limit.test.ts`、`scripts/test-shard-weights.json`（每个新测试文件一个键，`node scripts/ci.ts weights-check`）、`docs/user/ai.md`；contracts 子路径的三处登记。
- **不改**：`web/src/ai-interpret/` 共用代码；`web/src/management/` 已有页面；仓储、SQL、迁移。
- **模板自查第 28 条**：本项改样例数与 MA 末项，PR 正文附三段全仓发现（`git grep -n -w -e 43 -e forty-three`、同义命中逐条分类、`.last()` / `.at(-1)` / `toHaveLength` / `nth(` / `MA-19` 符号检索）。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 用例 1–11 各项逐分相等；随机输入下（含用例 8 量级）：Q 使精确 tc 最小且并列取较小、多花 ≥ 0、合计与分项之和至多差 0.01、ROP = ⌈DL/W⌉ + SS | 纯函数单测 + 性质测试 |
| 2 | Q* 非整数取相邻较优且结果不同于直接四舍五入 Q*（用例 2：Q 11，不是 10）、Q* < 1（用例 3）、并列（用例 6、10）、合计舍入规则（用例 9、9b） | 纯函数单测 |
| 3 | 字段规则：用例 12、12′ 的错误码与 `invalid`、`too_large` 各一例 | 契约单测 + 组件测试 |
| 4 | 服务端重算与隐私：两个适配器的出站上下文满足上节；附带 `result` 或多余键 → 400、模型调用 0 次 | HTTP 测试 |
| 4′ | D990：本范围登记样例与用例 8，中英 × 教学开关都不超过上限，论断区分齐全 | 长度测试 |
| 5 | 论断清单逐条由数据判定，只在 `economicOrderQuantityClaims` 一处判定（规则 23、27）；每个反例输入下，完整教学模式回答（中英）、Copilot 外发指令与页面文案都不出现对应论断 | 演示测试 + 适配器测试 + 组件测试 |
| 6 | 异步事件表 a、a′、b、b2、c–i 每行一个组件测试；页面隐私文字与面板披露一致 | 组件测试 |
| 7 | 规则 24、26：清空、填写 Qu 两项操作各有提交的键盘测试，PR 正文逐项列 `path:line` | 组件测试或慢测 |
| 8 | MA-20 登记到教材目录（FA-24 之后），MA 走查打开 MA-20 并核对 Q 600、合计 2,520.00 与 ROP 80；全仓样例数为 44；自查第 28 条三段发现附在 PR | 慢测 + 教材契约测试 |
| 9 | 中英双语、红绿主题（多花 > 0 用提示色）、键盘（Tab 遍历全部输入，Enter 打开 ✦、Esc 关闭后焦点回到 ✦）；390 px 真实 Chrome 实测用例 8 加 Qu 1：页面本身无横向溢出，数字不跨行，布局断言按规则 28 | 真实浏览器慢测 |
| 10 | 首屏 ≤ +130 B；新路由 ≤ 20,480 B；公司页 ≤ +128 B；面板 ≤ +450 B；其余 ±0 | bundle-measure |
| 11 | 请求评审时 PR 正文已附最终 head 的 Linux bundle 原始数据（规则 8）；需要放宽时按规则 17 报 TL | PR 正文 |
| 12 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 13 | 独立 QA 在 Demo 窗口外、真实 Windows Chrome 走查样例与用例 2、5、6、11，键盘走查第 i 行与两项状态改变操作 | QA 回执 |
| 14 | [S61 DoD](S61.md#dod三份任务书共用逐条勾选后才能请求合并) 逐条勾选；规则 14 不适用（无虚拟列表），PR 写明 | PR 正文 |

## 性能、可读性、R3

- 纯计算：一次 BigInt 整数平方根与两次候选比较；输入变化后同步重算；解读请求服务端 < 50 ms（不含 AI）。
- **预算组成（规则 9）**：首屏 = 导航一项（中英文案）+ 路由登记 ≈ 110 B + 余量 20 B；新路由 = 计算 ≈ 1.5 KB、准则说明与教学文字（中英）≈ 6 KB、输入与三张结果小表 ≈ 6.5 KB、过时提示与隐私文字 ≈ 1 KB，余量约 5 KB；公司页 = 教材目录一行 ≈ 64 B + 余量 64 B；面板 = 懒加载披露 ≈ 390 B + 余量 60 B。
- 可读性：见 [S61 可读性](S61.md#可读性三份任务书共同要求)。
- R3：需要。迁移：无。

## 不在范围

数量折扣、允许缺货、陆续到货（生产批量）模型；按服务水平与需求分布计算安全库存；多品种联合订货；与库存模块或采购单联动；过账。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1142 | FAMA-49 / MA-20 设计：<br>① 新页面 `/management/economic-order-quantity`、样例 MA-20（FA-24 之后）、范围 `economicOrderQuantity`，只计算；<br>② 输入 D、K、H、W、L、SS 与可选 Qu，没有名称字段与增删行；<br>③ Q 取 ⌊Q*⌋ 与 ⌊Q*⌋ + 1 中精确总成本较小者，并列取较小，Q* < 1 取 1；订货、储存成本各自舍入只作分项；合计 = round(精确 DK/Q + QH/2) + SS × H，保证自定批量多花 ≥ 0，页面注明分项与合计可能差 0.01；ROP = ⌈DL/W⌉ + SS；<br>④ 线上 `input` 用单独的严格 schema，与页面状态分开；上下文 `{ scope, teaching, language, input, result }`，`result` 白名单见正文；服务端重算；隐私断言覆盖整个出站上下文与 Copilot payload；纳入 D990；<br>⑤ 论断与页面文案只在 contracts 层 `economicOrderQuantityClaims(facts)` 一处判定；纯函数另返回内部事实 `EconomicOrderQuantityFacts`（`belowOne`、`starFractional`、`candidateTie`、`costsBalanced`、`hasSafetyStock`、`leadDemandRoundedUp`、`customComparison`），按整数与整数分精确计算，服务端由 `input` 重算，不出站、不进入 `result` 白名单（规则 23、27）；S59 共用异步事件表 a–i；清空、填写 Qu 两项操作各有提交的键盘测试（规则 24、26）；布局断言用 `expectFrameClear`（规则 28）；<br>⑥ 预算首屏 ≤ +130 B、新路由 ≤ 20,480 B、公司页 ≤ +128 B、面板 ≤ +450 B，其余 ±0 | 设计（PO 提议） | 本文；S61 D1139、D1140；D1136；D1106；D1110；D1115；D990 |
