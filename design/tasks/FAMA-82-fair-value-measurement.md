# FAMA-82 公允价值计量：主要市场与最有利市场（FA-40）

- 来源：[S80](S80.md) 有序 Backlog ①；设计决定 **D1321**（TL 分配编号；本书设计由 PO 决定，随本书 PR 评审）。样例号 FA-40；任务书号 FAMA-82（FAMA-81 为 S79 ⑤ MA-37）。
- **排期**：一个开发位，与 ② [FAMA-83 两种证券投资组合的风险与报酬](FAMA-83-portfolio-risk.md)（MA-38）、③ Backlog 33（见 [S80](S80.md)）并行，冲突域见下。
- 基线：main `87af2e4e`。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏余量充足（本项 ≤ 150 B），不设余量门槛。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-82-fair-value-measurement.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 FA-40” / “Load teaching sample FA-40”。
- **结构照 [FAMA-79](FAMA-79-business-combination.md)**（FA-39 企业合并，`packages/web/src/business-combination/`，已合并 #1181）；**整组规则照 [FAMA-81](FAMA-81-short-term-financing.md)**（MA-37 的 `credit_not_after_discount`，已合并 #1187）。**凡本文没写的做法，一律照 FAMA-79 的对应小节与实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason` 与 `useSampleDeepLink`（D1298）。下拉框照 FA-36（`packages/web/src/accounting-policy-change/accounting-policy-change-inputs.tsx:66`）与 FA-39。
- **登记顺序**：`shortTermFinancing` 是 `87af2e4e` 上各登记处的末项；本项一律追加在它之后。② MA-38 追加在本项之后（本项未合并时在 `shortTermFinancing` 之后）；② 先合并时，本项 rebase 后插在 `shortTermFinancing` 与 `portfolioRisk` 之间，使最终顺序固定为 `shortTermFinancing`、`fairValueMeasurement`、`portfolioRisk`。
- **与已有计算器的主要不同**：
  - **7 个字段**：1 个下拉框“主要市场”（没有 / 市场 A / 市场 B），加两个市场各 3 个金额（价格、交易费用、运输费用）。
  - 结果区第一张表是**两列市场并排**（项目 / 市场 A / 市场 B），第二张表给出所用市场、依据与公允价值。
  - **两条整组规则**：`net_not_positive`（任一市场净额不为正）与 `markets_tied`（没有主要市场且两市场净额相等）。
  - 一个论断 `basis`，**4 个取值全部可达**，其中 `mostAdvantageousNotHighest` 正是教材要学生看出的反直觉结果。
  - 新开 FA 组“公允价值计量”，FA 组数 +1。

## 来由

- **难点**：CPA《会计》“公允价值计量”章的市场选择。学生常错在五处：
  1. 有主要市场时仍去比较哪个市场更有利：有主要市场就用主要市场，即使别的市场净额更高；
  2. 选最有利市场时只看价格：应比较扣除**交易费用和运输费用**后的净额；
  3. 把交易费用从公允价值中扣除：交易费用只用于选市场，**不调整**公允价值；
  4. 忘记扣运输费用：运输费用是资产的特征，要从价格中扣除；
  5. 以为最有利市场的公允价值一定最高：扣交易费用前后排序可能反转（样例即此情形）。
- **现状缺口**（`87af2e4e` 上实跑）：
  - P1：`git grep -n -I -e "fair-value-measurement" -e "fairValueMeasurement" -e "FairValueMeasurement" -e '"fvm\.' 87af2e4e -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "FA-40" -e "fa40" -e "FAMA-82" 87af2e4e -- packages scripts docs/user` 为 0 行。没有已有实现，新标识符、路由、文案键前缀与样例号未被占用。
  - **前缀用 `fvm.` 而不用 `fv.`**：`git grep -c -e '"fv\.' 87af2e4e -- packages` 有命中（FA-17 交易性金融资产页等），`"fvm\.` 为 0 行。
  - P1′：`git grep -n -I -e "最有利市场" -e "主要市场" -e "principal market" -e "most advantageous" 87af2e4e -- packages scripts docs/user` 为 **0 行**。“公允价值”与“交易费用”有命中，都属别的功能：FA-15 债权投资的交易费用计入初始入账金额（`docs/user/ledger.md:131`–`:132`）；FA-17 交易性金融资产以期末公允价值为**输入**（`docs/user/ledger.md:146`、`:151`）。没有计算市场选择与公允价值的页面。
  - P2：✦ 范围 100 个（`git --no-pager grep -c "kind: z.literal(" 87af2e4e -- packages/core/src/contracts/ai-interpret.ts`），导航 96 个入口（`git --no-pager grep -c "{ to: " 87af2e4e -- packages/web/src/app/navigation.ts`），样例 76 个（`packages/infra/test/http/demo-textbook.test.ts:193`）。
- **与已有页面的区别**：FA-17（`/fair-value-investment`）与 FA-16（`/fvoci-debt`）把期末公允价值当作已知数，算后续计量与损益去向；本页算**公允价值本身如何取得**——选哪个市场、扣哪些费用。两页不共用页面代码，本项不改 FA-16、FA-17。

## 设计

### 口径（页面固定说明）

1. 本页计量一项资产在计量日的公允价值，只比较两个可进入的市场 A、B；金额都按**每单位资产**填写。
2. 是否存在主要市场（交易量和交易活跃程度最高的市场）由用户选择，本页不按交易量判断。
3. 交易费用指在该市场出售资产时直接发生的增量费用；运输费用指把资产运到该市场的费用。
4. 公允价值 = 所用市场的价格 − 运输费用；交易费用不调整公允价值，只在没有主要市场时用于比较哪个市场最有利。
5. 不涉及公允价值层次、估值技术、非金融资产的最佳用途和其他市场参与者调整。
6. 两个市场都要填全，便于切换主要市场对照。

- 只计算，不读账，不生成凭证。

### 输入（7 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| pm | `principalMarket` | 主要市场 | Principal market | 下拉框：“没有主要市场” `none`（默认）/ “市场 A” `A` / “市场 B” `B`；英文 “No principal market” / “Market A” / “Market B” |
| PA | `priceA` | 市场 A 的价格 | Price in market A | 0.01–999,999,999.99 |
| TA | `transactionCostA` | 市场 A 的交易费用 | Transaction costs in market A | 0–999,999,999.99 |
| CA | `transportCostA` | 运到市场 A 的运输费用 | Transport costs to market A | 0–999,999,999.99 |
| PB | `priceB` | 市场 B 的价格 | Price in market B | 0.01–999,999,999.99 |
| TB | `transactionCostB` | 市场 B 的交易费用 | Transaction costs in market B | 0–999,999,999.99 |
| CB | `transportCostB` | 运到市场 B 的运输费用 | Transport costs to market B | 0–999,999,999.99 |

- 下拉框照 FA-36 与 FA-39，在 6 个数字字段之前；默认 `none`，不会为空，但线上 `input` 中缺失或取其他值 → 400。
- 6 个数字字段最多 2 位小数；先 trim 再查长度（20 字符规则）；`-0` 为 `invalid`；字段规范化照 FAMA-79。数字字段按“市场 A 三项、市场 B 三项”两个字段组排列，组标题“市场 A” / “Market A”、“市场 B” / “Market B”。
- **整组规则**（处理照 MA-37 的 `credit_not_after_discount`；**只在 7 个字段都有效时判定**，有字段问题时只报字段问题；按下列顺序取第一条）：
  1. `net_not_positive`：任一市场 P − T − C ≤ 0（两个市场都检查，因为另一市场的数字也进入论断）；规则文案“每个市场的价格都须高于交易费用与运输费用之和，先修改输入” / “Each market's price must exceed its transaction and transport costs; change the inputs”。
  2. `markets_tied`：没有主要市场且两市场净额相等（无法选出最有利市场）；规则文案“没有主要市场时两个市场的净额相同，无法选出最有利市场，先修改输入” / “With no principal market, both markets net the same, so no market is most advantageous; change the inputs”。
  - 违反时 `{ status: "invalid", issues: [{ path: [], code: <规则> }] }`；页面结果区只显示规则文案。有主要市场时净额相等不违反（见对照 d′）。

### 计算

金额以分表示，整数运算；**没有任何舍入**。

| 符号 | 项目 | 公式 |
| --- | --- | --- |
| NA、NB | 净额 | P − T − C（各市场） |
| FA、FB | 价格减运输费用 | P − C（各市场） |
| M | 计量所用市场 | 有主要市场取 pm；否则取 N 较大者（相等为整组规则） |
| O | 另一市场 | — |
| FV | 公允价值 | F_M |

- **表内成立的关系**（契约单测与性质测试断言）：N ≤ F（交易费用非负）；0 < FV ≤ P_M ≤ 999,999,999.99；没有主要市场时 N_M > N_O。

### 样例 FA-40

输入：没有主要市场；市场 A 价格 26、交易费用 3、运输费用 2；市场 B 价格 25、交易费用 1、运输费用 2。

| 项目 | 市场 A | 市场 B |
| --- | --- | --- |
| 价格 | 26.00 | 25.00 |
| 交易费用 | 3.00 | 1.00 |
| 运输费用 | 2.00 | 2.00 |
| 净额 | 21.00 | **22.00** |
| 价格减运输费用 | 24.00 | 23.00 |

计量所用市场 B，依据“最有利市场”，**公允价值 23.00**。论断 `basis = mostAdvantageousNotHighest`：市场 B 净额较高所以最有利，但它的公允价值 23.00 低于市场 A 的 24.00——交易费用只用来选市场。

### 对照用例

除注明外同样例。数字全部来自复算输出。

| # | 改动 | 结果 | 论断 / 规则 |
| --- | --- | --- | --- |
| a | 主要市场 = 市场 A | 市场 A，公允价值 **24.00**（市场 B 净额 22.00 虽高于 21.00） | `principalOverAdvantageous` |
| b | 主要市场 = 市场 B | 市场 B，公允价值 23.00 | `principal` |
| c | TA 1 | NA 23.00 > NB 22.00；市场 A，公允价值 24.00 | `mostAdvantageous` |
| d | TA 2 | NA = NB = 22.00 | 整组规则 `markets_tied` |
| d′ | TA 2，主要市场 = 市场 A | 市场 A，公允价值 24.00（净额相等归 `principal`） | `principal` |
| e | CA 23 | NA = 0.00 | 整组规则 `net_not_positive` |
| e′ | CA 22.99 | NA 0.01、FA 3.01；市场 B，公允价值 23.00 | `mostAdvantageous` |
| f | 市场 A 价格 25、交易费用 2 | FA = FB = 23.00；市场 B（NB 22.00 > NA 21.00），公允价值 23.00（相等归 `mostAdvantageous`） | `mostAdvantageous` |
| g | TA 1，主要市场 = 市场 B | 市场 B，公允价值 23.00（市场 A 净额 23.00 更高） | `principalOverAdvantageous` |
| w1 | PA = PB = 999,999,999.99，TB 0.01，其余 0 | NA 999,999,999.99；市场 A，公允价值 999,999,999.99 | `mostAdvantageous` |
| w2 | PA 999,999,999.99、PB 999,999,999.98，其余 0，主要市场 = 市场 B | 市场 B，公允价值 999,999,999.98 | `principalOverAdvantageous` |
| n1 | PA = `0` | `priceA` 超出范围 | — |
| n2 | TB = `1.005` | `transactionCostB` 格式错误 | — |
| n3 | CB = `2元` | `transportCostB` 格式错误（✦ 点名“运到市场 B 的运输费用”） | — |
| n4 | PB 清空 | `priceB` 的 `required`（✦ 点名“市场 B 的价格”） | — |

- **4 个取值的见证**：b（`principal`）、a（`principalOverAdvantageous`）、c（`mostAdvantageous`）、样例（`mostAdvantageousNotHighest`）。
- **边界**：d 与 d′（净额相等，有无主要市场两侧）、e 与 e′（净额为 0 与 0.01）、f（公允价值相等归 `mostAdvantageous`）各有固定用例。

### 宽度

- 合法值最宽 **14 字符**（`999,999,999.99`）：w1、w2。复算随机段 20,000 组（种子 82）：越界 0 行，公允价值低于所用市场净额 0 行，没有主要市场时所选市场净额不最高 0 行。
- 规则 28 布局与窄屏量测按 14 字符验证；比较表 3 列（项目、市场 A、市场 B）在 390 px 下按 14 字符验证。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `fair-value-measurement-claims.ts`） |
| --- | --- | --- |
| `basis` | `principal` | 有主要市场，且 N_M ≥ N_O |
| | `principalOverAdvantageous` | 有主要市场，且 N_M < N_O |
| | `mostAdvantageous` | 没有主要市场，且 F_M ≥ F_O |
| | `mostAdvantageousNotHighest` | 没有主要市场，且 F_M < F_O |

随机段计数：`principal` 6,282；`principalOverAdvantageous` 5,704；`mostAdvantageous` 4,640；`mostAdvantageousNotHighest` 983；整组规则 `net_not_positive` 2,180、`markets_tied` 211（不计算）。

### 三端措辞

- **说**：本页实际填入的 6 个金额与主要市场的选择；`basis` 论断（Claim 原文）；教学开关开时的 3 句原理。
- **不说**（演示回答、AI 指令都禁止；本页 `NEVER` 清单）：公允价值层次（第一、二、三层次）；估值技术（市场法、收益法、成本法）；非金融资产的最佳用途；负债与自身权益工具的公允价值；初始确认时的利得或损失；“应当在哪个市场出售”的建议；判断某个具体市场是不是主要市场（由用户选择）。

### Claim 渲染清单

句子在 `fair-value-measurement-claim-text.ts`（照 `business-combination-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama82.py` 的 `CLAIM`），实现须逐字一致。`{M}` 与 `{O}` 为 `A` 或 `B`；金额都用 `demoAmount` 同款格式。

| 取值 | 中文 | 英文 |
| --- | --- | --- |
| principal | 市场 {M} 是主要市场，按其价格 {P} 减运输费用 {C} 计量，公允价值 {FV}；本市场的净额 {N} 也不低于市场 {O} 的 {NO}。 | Market {M} is the principal market, so fair value is its {P} price less {C} transport, {FV}; its {N} net is also not below market {O}'s {NO}. |
| principalOverAdvantageous | 市场 {M} 是主要市场，按其价格 {P} 减运输费用 {C} 计量，公允价值 {FV}；市场 {O} 的净额 {NO} 虽高于本市场的 {N}，有主要市场时仍用主要市场。 | Market {M} is the principal market, so fair value is its {P} price less {C} transport, {FV}; market {O}'s {NO} net beats its {N}, but the principal market still applies. |
| mostAdvantageous | 没有主要市场，市场 {M} 扣除交易费用和运输费用后的净额 {N} 高于市场 {O} 的 {NO}，是最有利市场；公允价值为其价格 {P} 减运输费用 {C}，即 {FV}，不低于市场 {O} 的 {FO}。 | With no principal market, market {M} is the most advantageous: its {N} net after transaction and transport costs beats market {O}'s {NO}. Fair value is its {P} price less {C} transport, {FV}, not below market {O}'s {FO}. |
| mostAdvantageousNotHighest | 没有主要市场，市场 {M} 扣除交易费用和运输费用后的净额 {N} 高于市场 {O} 的 {NO}，是最有利市场；公允价值为其价格 {P} 减运输费用 {C}，即 {FV}，低于市场 {O} 的 {FO}：交易费用只用来选市场，不计入公允价值。 | With no principal market, market {M} is the most advantageous: its {N} net after transaction and transport costs beats market {O}'s {NO}. Fair value is its {P} price less {C} transport, {FV}, below market {O}'s {FO}: transaction costs only pick the market and are not part of fair value. |

占位：P、C 为所用市场的价格与运输费用；N、NO 为两市场净额；FV、FO 为两市场的价格减运输费用。

### 中英教学段

教学开关开时追加，3 句，逐句同义：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 公允价值是市场参与者在计量日发生的有序交易中，出售一项资产所能收到的价格。 | Fair value is the price received to sell an asset in an orderly transaction between market participants at the measurement date. |
| 2 | 有主要市场（交易量和交易活跃程度最高的市场）时按主要市场的价格计量；没有主要市场时，按扣除交易费用和运输费用后能以最高金额出售资产的最有利市场的价格计量。 | It uses the principal market (the greatest volume and level of activity) or, without one, the most advantageous market: the one that nets the most after transaction and transport costs. |
| 3 | 交易费用只用来比较市场，不调整公允价值；运输费用要从价格中扣除。 | Transaction costs only compare markets and do not adjust fair value; transport costs are deducted from the price. |

### 结果 JSON 与 ✦ `fairValueMeasurement`

- **新范围** `fairValueMeasurement`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的末项 `shortTermFinancing`（`:427`–`:431`）之后，注释 `// FAMA-82 (D1321): FA-40's seven fair value inputs; the server swaps in its schema.`。本项单独合并后 `kind: z.literal(` **101** 项，①② 都合并后 102。回答上限 1200 字符。
- **线上 `input`**：`core/src/contracts/fair-value-measurement-schema.ts`，恰好 7 键的严格对象，值都是字符串（`principalMarket` 只能是 `none`、`A`、`B`）。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次；整组规则 → 200 与 `invalid`，模型调用 0 次。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 7 键：`netA`、`netB`、`priceLessTransportA`、`priceLessTransportB`、`fairValue`（都为 `fixed(cents, 2)` 字符串）、`market`（`"A"` 或 `"B"`）、`claims`（恰好 1 键 `basis`）。7 个输入只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-fair-value-measurement.ts`，照 `demo-ai-business-combination.ts`）：开头句同 FA-39（`packages/infra/src/demo-ai-business-combination.ts:16`–`:19`）；正文 = 事实句 + `basis` 的 Claim；中文直接相接、英文以空格相接（照同文件 `separator`）；教学开关开时追加 `"\n\n" + 原理段`。金额用 `demoAmount`。
  - 事实句：中文“市场 A：价格 {PA}，交易费用 {TA}，运输费用 {CA}；市场 B：价格 {PB}，交易费用 {TB}，运输费用 {CB}；主要市场：{PM}。”（{PM} 为“无” / “市场 A” / “市场 B”）；英文“Market A: price {PA}, transaction costs {TA}, transport costs {CA}; market B: price {PB}, transaction costs {TB}, transport costs {CB}; principal market: {PM}.”（{PM} 为 none / market A / market B）。
  - 原理段：“会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Accounting principles: ” + 3 句（空格相接）+ “ Nothing is posted.”（照 FA-39，同文件 `:49`–`:50`）。
  - 样例（教学开 · 中文 **394** 字符；英文 + 原理 **1,006** 字符）；a（中文 + 原理 362；英文 + 原理 893）。全文见复算输出末尾。
- **D990**：
  - 登记照 FA-39；新文件 `demo-answer-cases-fair-value-measurement.ts`（照 `demo-answer-cases-business-combination.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a、b、c、d′、e′、f、g、w1、w2；断言覆盖 4 个取值。
  - **结构上界**：4 个取值 × 中英 × 教学开关，每个金额占位取 `999,999,999.99`、{PM} 取最宽（“市场 A” / “market A”）：中文 347 / 中文 + 原理 510 / 英文 651 / **英文 + 原理 1,123**；中英最宽取值都是 `mostAdvantageousNotHighest`；上限 1200，**余量 77**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 余量只有 77：措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即停下报 PO，不得截断回答或放宽上限。
- **登记**（都在 `shortTermFinancing` 的对应行之后追加；开工时在实际 base 上重验）：

  | 文件 | `87af2e4e` 上 `shortTermFinancing` 末项所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | 导入 `:78`、swap 注释 `:223`、联合 `:374` |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:61`、`:133` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:129`、`:347` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:146`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:111` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:111`、`:250`（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:159` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:90`、分派 `:226` |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:66`、`:142`、`:217` |
  | `packages/infra/test/support/demo-answer-cases.ts` | 导入 `:68`、展开 `:150` |
  | `packages/infra/test/support/demo-answer-search-scopes.ts` | 导入 `:152`–`:154`、论断函数 `:346` 起、条目 `:602`–`:607`；`slow` 清单 `:662` 按规则 37 实测决定 |
  | `docs/user/ai.md` | 短期筹资决策行 `:114` 之后加一行（写明整组规则的 200 与 `invalid`；7 个 `input` 键）；范围总数写合并时实测值 |

  contracts 子路径三处登记，各在 short-term-financing 之后：`packages/core/package.json`（`:207`–`:209`）、`scripts/check-boundaries-data.mjs`（`:251`–`:253` 与 `:444`–`:446`）、`packages/core/test/package-exports.test.ts`（`:210`–`:212`）；新子路径为 `fair-value-measurement`、`fair-value-measurement-claims`、`fair-value-measurement-schema`。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/fair-value-measurement/FairValueMeasurement.tsx`（文件拆分照 `web/src/business-combination/`：`-form`、`-inputs`、`-result`、`-labels`、`-labels-en`、`use-fair-value-measurement`、`.css`）。结果区标题用 `fvm.results`“计算结果” / “Results”，`id="fvm-results"`（D1313 ②：`fvm` 是单个词、不含连字符，`packages/web/test/results-heading.test.ts` 的守护测试才会检查其键与文字）。结果区：
  1. 表“两个市场的比较” / “The two markets”，3 列：项目 / Item、市场 A / Market A、市场 B / Market B；5 行：价格 / Price；交易费用 / Transaction costs；运输费用 / Transport costs；净额（价格 − 交易费用 − 运输费用） / Net (price − transaction − transport costs)；价格减运输费用 / Price less transport costs。
  2. 表“计量结果” / “Measurement”（项目 / 值），3 行：计量所用市场 / Market used（“市场 A” / “Market A”）；依据 / Basis（“主要市场” / “Principal market” 或 “最有利市场” / “Most advantageous market”）；公允价值 / Fair value（FV）。
  3. 表下 `basis` 论断句，再是固定说明（口径 6 条）。整组规则违反时结果区只显示规则文案。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读公允价值计量” / “Interpret the fair value measurement”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。阻断用共享 `blocked=` 传原因，**不手写 `disabled`**。原因顺序：

  ```text
  fvm.pending（解读中） → 有结果则无原因 → 整组规则违反则 fvm.outOfScope → firstFieldReason(state, t, "fvm")（fvm.fixField / fvm.missingField）
  ```

  `fvm.pending`、`fvm.outOfScope`、`fvm.fixField`、`fvm.missingField` 的中英文逐字照 MA-37 的 `stf.*` 同名键（`packages/web/src/short-term-financing/short-term-financing-labels.ts:31`–`:34`、`-labels-en.ts:26`–`:29`）。
- **换公司重置**：共享 `useResetOnCompanyChange`；自有延迟加载往返用例 `packages/web/test/fair-value-measurement-loading.test.tsx`（照 `business-combination-loading.test.tsx`）。
- **让回答过时的入口**：主要市场改变；6 个数字字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=FA-40`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 主要市场 + 6 个数字字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：PA 由 `26` 改为 `26.001` → 过时（`invalid`）；改为 `26.0` 或 `026` → 不过时。
  - **合法修改**：主要市场改为市场 A（a）→ 计量结果换成市场 A、24.00，`basis` 句换成 `principalOverAdvantageous` 的本语言句子；改回没有主要市场、TA 改为 1（c）→ `mostAdvantageous`。
  - **整组规则**：载入样例后 TA 改为 2（d）→ 结果区只显示 `markets_tied` 文案，✦ `blocked`、原因 `fvm.outOfScope`；再把主要市场改为市场 A（d′）→ 恢复计算。面板打开时发生则面板随即关闭（D1273 ②），焦点回 ✦。
  - **第 i 行**：有回答且面板打开时清空 PB：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“市场 B 的价格”。
- **Tab 顺序**：主要市场、PA、TA、CA、PB、TB、CB、“载入教学样例 FA-40”、✦，由组件测试断言；下拉框用方向键切换。
- **输入方式**：6 个数字字段都为 `inputMode="decimal"`，由组件测试逐字段断言。
- **规则 28 布局**：照 FA-39；值列按 14 字符验证。
- **红绿主题**：本页金额都为正；所用市场不靠颜色标示，只用“计量结果”表的文字；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/fair-value-investment"`（`:81`）之后加 `"/fair-value-measurement"`，路径（“两个货摊，一个打勾”：两个带遮檐的摊位，右侧摊位里一个勾）：

  ```text
  M3 11h7v8H3ZM14 11h7v8h-7ZM2 11l2-5h5l2 5M13 11l2-5h5l2 5M15.5 15l1.5 1.5l2.5-2.5
  ```

  81 字符。`design/tasks/UI-23-evidence/nav-icons.json` 在 `"/fair-value-investment"`（`:184`–`:187`）之后同步加该键（`meaning`：“两个货摊，一个打勾 = 在主要市场或最有利市场计量公允价值”），否则 UI-23 的 t1 失败；[UI-23](UI-23-site-and-nav-icons.md) 映射表末行（`:162`）之后追加一行并注明“FAMA-82 追加”，计数行（`:164`）同步改写（与 ② 都追加时后合并者 rebase）。与“价签”“购物车”“银行大楼”不同在两个并排的遮檐摊位；若实现者或 QA 认为不易辨认，停下报 PO 换图，不自行改。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-79“D1253 自查”的冷路径与已加载路径；清空的字段改为 PB。
- **窄屏**：390 px，中、英各一次，用 w1、w2 与 n3（CB = `2元`）。量测项照 FAMA-79：比较表项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长行标签 “Net (price − transaction − transport costs)”，最长字段标签 “Transaction costs in market A”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“运到市场 B 的运输费用”。”在 ✦ `title` 与页面说明中一致。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-fa40-gui.slow.test.ts`（照 `textbook-sample-fa39-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，样例目录 FA 节新组“公允价值计量”的 FA-40 行“打开”；落在 `#/fair-value-measurement`，7 个字段已填好（主要市场为“没有主要市场”），地址里已没有 `sample`。
  2. 比较表与样例逐值相符；计量结果为市场 B、最有利市场、23.00；论断句为 `mostAdvantageousNotHighest` 的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **22.00、21.00、23.00、24.00**，含 Claim 原文；Esc 关闭，焦点回 ✦。
  4. **改变论断**：主要市场改为市场 A（a）：计量结果为市场 A、主要市场、24.00，论断句换成 `principalOverAdvantageous`；再开 ✦，回答引用 **26.00、24.00、22.00、21.00**。改回没有主要市场、TA 改为 1（c）：`mostAdvantageous` 的本语言句子。
  5. **可见的阻断**：TA 改为 2（d）：结果区只显示 `markets_tied` 文案，✦ `aria-disabled="true"`，`title` 为本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。再清空 PB：原因变为“还缺“市场 B 的价格”……”。
  6. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts:58`）与 `expectNoOverflow`（`:77`）。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-fa40.ts`（照 `textbook-walkthrough-fa39.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkFa39` 导出（`:49`）之后导出 `walkFa40`；按文件头规则（`:5`–`:6`），在用例 `walkthrough-fa-6`（`:137`）中 `walkFa39` 调用（`:151`）之后、FA-2 之前调用，并把用例标题串（`:138`）改为 “… FA-39, FA-40, FA-2”；文件头 FAMA-79 说明（`:25`）之后加一行 FAMA-82 说明。**该用例超过 60 s**（看最近一次 Full 的实测；`walkthrough-fa-6` 已含 9 个样例）时按 D1134 在 FA-36 / FA-38 处拆出第七个用例并补一行拆分说明。步骤（只用键盘）：打开 FA-40 → 核对两张表 → ✦ 回答 → 主要市场改为市场 A（a）→ 改回没有主要市场并把 TA 改为 1（c）→ TA 改为 2（d，整组规则）→ 清空 PB。390 px 矩阵：w1 中文 / 绿、w2 英文 / 红、n3 中英各一次。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-fa-s80-fair-value-measurement.test.ts`，照 `ai-interpret-fa-s79-business-combination.test.ts`）：样例、a、b、c、d′、e′、f、g 得到完整回答且只含对应取值的说法；d 与 e → 200 与 `invalid`，模型调用 0 次；n1–n4 与 `principalMarket` 取其他值 → 400，模型调用均 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/fa40-fair-value-measurement.test.ts`，照 `fa39-business-combination.test.ts`：样例、a、c 的完整计算与论断。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `87af2e4e` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0 |
| P1′ | 见“现状缺口”P1′ | 相近功能（FA-15、FA-16、FA-17）；本项加入实现后逐条分类 | 0（PR 在 head 上重跑并分类） |
| P3 | `git grep -n -I -e "toHaveLength(76)" -e "样例共 76" -e "76 行" -e "目录 76" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | PR 在实际 base 上重跑，逐条回应（历史行不改，另加本项新行） |
| P4 | `git grep -n -I -e "fair-value-investment" -e "short-term-financing" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "FA-39" -e "MA-37" -e "FA-37" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 FA 走查 | PR 逐文件回应 |

- **计数**（在实际 base 上重跑）：

  | 计数 | `87af2e4e` | 本项单独合并后 | ①② 都合并后 | 位置 / 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 76（FA 39） | 77（FA 40） | **78** | `demo-textbook.test.ts:193`；契约上限 `.max(100)` 不触及 |
  | FA 分组数 | 28 | **29** | 29 | `demo-textbook.test.ts:270` `["FA", 39, 28]` → `["FA", 40, 29]` |
  | ✦ 范围 | 100 | 101 | **102** | 见 P2 命令 |
  | 导航 | 96 | 97 | **98** | 见 P2 命令 |
  | 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"FA-40"` 加在 `"MA-37"`（`:241`）之后、`"FA-37"`（`:242`）之前；② 的 `"MA-38"` 在 `"FA-40"` 之后。契约顺序串（`demo-textbook.test.ts:75`）末尾因此为 “… FA-39 MA-36 MA-37 FA-40 MA-38 FA-37”。路由联合在 `| "/business-combination"`（`:142`）之后追加（`;` 移到新行），注释 `// FAMA-82 (D1321): FA-40 opens the fair value measurement group.`。
  - `references` 写 `{ book: "cpa-kuaiji", chapters: ["公允价值计量"] }`（写法照 `packages/core/src/textbook/fa39-business-combination.ts:118`）。FA 节分组取 CPA《会计》章名，得新组“公允价值计量”；组按目录中首次出现排序，故位于“企业合并”（`demo-textbook.test.ts:238`）之后、“职工薪酬”（`:239`）之前，分组表在两行之间加 `["FA", "公允价值计量", ["FA-40"]]`。组名以 `textbookSampleGroups` 实际输出为准；不符时停下报 PO。
  - 路由表在 MA-37 行（`demo-textbook.test.ts:177`）之后加 `["FA-40", "/fair-value-measurement"]`；来源表在 MA-37 行（`:495`）之后加 `["FA-40", "/fair-value-measurement", "/fair", "FAMA-82"]`（第三列照相邻行的前缀写法，以实际 base 为准）。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateFairValueMeasurement(" -e "fairValueMeasurementClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`fairValueMeasurementClaims(` 为 0 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“财务会计专题” → “金融工具与长期投资”子组 → “公允价值计量”页（交易性金融资产与 FVOCI 权益之后、债权投资减值之前），结果区标题“计算结果”旁一个 ✦“解读公允价值计量”。7 个字段都有效且不违反整组规则时可按；按下后面板先念页面上实际填的 6 个金额与主要市场，再给 `basis` 论断（样例“没有主要市场，市场 B 扣除交易费用和运输费用后的净额 22.00 高于市场 A 的 21.00，是最有利市场；公允价值为其价格 25.00 减运输费用 2.00，即 23.00，低于市场 A 的 24.00：交易费用只用来选市场，不计入公允价值。”）；教学开关开时追加 3 句原理。公司页样例目录的 FA-40 行可直达本页（`?sample=FA-40`）。
2. **阻断时可聚焦、可读原因**：字段为空或有误时点名**第一个出问题的字段**（D1280 ②）；违反整组规则时说明“不在本页范围，先修改输入”。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `fair-value-measurement-claim-text.ts` 的同一组句子（规则 31），判定只在 `fair-value-measurement-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断来自字段与两条整组规则。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、两个字段组标题、7 个字段标签与下拉选项、两张结果表的列头与行标签、规则文案、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），在 w1 与 w2 英文（14 字符）上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦、比较表首行用 `expectInView` 断言；样例与 a 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 d（整组规则）一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/fair-value-measurement` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,123 ≤ 1200（余量 77）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达主要市场、6 个数字字段、样例按钮、✦；Esc 收起后焦点回到 ✦。
6. **标签出处**：PR 列出本页每个中英标签在 `-labels.ts` / `-labels-en.ts` 中的 `path:line`，与上文“输入”“入口”两节逐字核对（S79 回顾行动项）。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-fa40.ts`）；计算、论断、句子、字段、schema 分文件。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 格式化用 `fixed`；✦ 原因与深链只用 `management/calculator-page.ts`；下拉框写法照 FA-36 / FA-39，不另造组件；常量只定义一次，calc 与 claims 共用时从一处导出（Backlog 33 的教训） | PR 附 `git grep -c -e "export function firstFieldReason(" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" <head> -- packages/web/src/fair-value-measurement` 为 0 行 |
| 命名 | 标识符前缀 `fairValueMeasurement`（类型 `FairValueMeasurement*`），文件与目录 `fair-value-measurement*`；页面文案键前缀 `fvm.`，导航键 `shell.fairValueMeasurement`；字段键用上表英文业务名，不用 `PA`、`TB` 缩写 | 组件测试断言 `fvm.*` 中英键集合相同 |
| 整数计算 | 计算只在 calc 文件一处，金额为分的整数运算，不出现 `toFixed`、浮点乘除 | PR 附 `git grep -n -E "toFixed|parseFloat" <head> -- packages/core/src/contracts/fair-value-measurement*` 为 0 行 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/fair-value-measurement/`；契约 `core/src/contracts/fair-value-measurement*.ts`（`fair-value-measurement`、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/fair-value-measurement.ts` 与 `ai-interpret-scopes/fair-value-measurement.ts`；演示 `infra/src/demo-ai-fair-value-measurement.ts`；标签 `web/src/ai-interpret/interpret-labels-fair-value-measurement.ts`；样例 `core/src/textbook/fa40-fair-value-measurement.ts`、`fa40-fair-value-measurement-contrasts.ts`、`figures-fa40.ts`；D990 用例文件、E2E、走查支持文件、HTTP、场景与页面测试。
- **教材共享面、共用文件**（都只追加）：`catalogue.ts` 路由联合与 ID 顺序表、`catalogue-fa.ts`（FA-39 导入 `:42`、figures `:73`、条目 `:266`–`:271` 之后）、`textbook/index.ts`（FA-39 块 `:665`–`:676` 之后）、`contracts/demo-textbook.ts`（路由表 `"/fair-value-investment"`（`:65`）之后，注释照相邻行）、`routes.ts`（`:56` 之后）、`lazy-pages.ts`（`ShortTermFinancing` `:186` 块之后）、`navigation.ts`（“金融工具与长期投资”子组 `{ to: "/fair-value-investment" }`（`:92`）之后、`/expected-credit-loss`（`:93`）之前）、`packages/web/src/ui/labels.ts`（`shell.fairValueMeasurement`：“公允价值计量” / “Fair value measurement”，中文 `:81`、英文 `:241` 之后）、`icons.tsx`、`nav-icons.json`、UI-23 映射表、`demo-textbook.test.ts`（顺序串 `:75`、路由表 `:177` 之后、样例数 `:193`、分组表 `:238` 之后、分节计数 `:270`、来源表 `:495` 之后）、`packages/web/test/app-route-table-baseline.ts`（路由块在 fair-value-investment 块 `:155`–`:161` 之后，注释 `// FAMA-82 (D1321): appended after fair-value-investment.`；导航块在 fair-value-investment 块（`:695`–`:701`）之后）、“登记”表各文件、contracts 子路径三处、`demo-answer-*` 两个支持文件、走查支持文件与 FA 走查慢测、`scripts/test-shard-weights.json` 末尾（D821）。
  - 用户文档：`docs/user/teaching-samples.md` 在 FAMA-81 样例数行（`:104`）之后加“FAMA-82 / FA-40 起样例共 N 个”，在 MA-37 目录行（`:117`）之后加“FA-40 起公司页有 N 行样例目录”，表格在 MA-37 行（`:199`）之后加 FA-40 行（N 为合并时实际值）；`docs/user/ui-guide.md` 在 FAMA-81 行（`:237`）之前加一行（新行在上，照该节现有顺序）；`docs/user/ledger.md` 在企业合并节（`:355`–`:363`）之后、`## 成本结转过账`（`:365`）之前加 `## 公允价值计量（FA-40，S80）`，写入口、输入、两条整组规则、教学样例与对照（a、b、c、d），并写一句与 FA-17 的区别。**逐行检查句末不被截断**（S76/S77 MA-33 文档截断的教训）。
- **与 ② MA-38**：同一批共享文件**都是追加**；登记处顺序固定为 `shortTermFinancing`、`fairValueMeasurement`、`portfolioRisk`，目录顺序 FA-40 在 MA-38 之前。导航（本项在“金融工具与长期投资”，② 在“预算与规划”）、图标位置与走查文件（本项 FA 走查，② MA 走查）都不相邻。后合并者 rebase，把计数改为实际值。
- **与 ③ Backlog 33**：只改 `short-term-financing-calc.ts` 与 `-claims.ts`；本项不碰。
- **权重**：本项新键按 D821 追加在 `scripts/test-shard-weights.json` 末尾；与 ② 同时追加时后合并者 rebase。
- **不改**：FA-15、FA-16、FA-17 页面与契约；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与 a–g、w1、w2 的结果与论断逐值相符；N ≤ F、0 < FV ≤ P_M、没有主要市场时 N_M > N_O（性质测试，固定种子）；没有任何舍入 | 契约单测 |
| 2 | **字段**：n1–n4 照上表；先 trim 再查长度；`-0` 为 `invalid`；价格下限 0.01、费用可为 0；下拉框默认“没有主要市场”；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **整组规则与论断**：唯一判定在 `fair-value-measurement-claims.ts`；4 个取值各有固定见证；d / d′、e / e′、f 边界各有用例；整组规则只在字段都有效时判定，按 `net_not_positive`、`markets_tied` 顺序 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 渲染清单中英逐行对应，与复算脚本逐字一致 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 101 项（② 先合并则 102）；严格 7 键；字段错误与 `principalMarket` 非法 → 400，整组规则 → 200 与 `invalid`，模型调用都 0 次；白名单 7 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 4 个取值；结构上界精确断言（中 347 / 中 + 原理 510 / 英 651 / 英 + 原理 1,123）；合法实测最大长度在 PR 分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、整组规则、第 i 行；Tab 顺序；6 个数字字段 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → outOfScope → 点名第一个字段（D1280 ②），无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 22.00、21.00、23.00、24.00，含 Claim 原文；步骤 4 改主要市场后回答引用 26.00、24.00、22.00、21.00，论断随输入变化；步骤 5 整组规则与点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录条数、FA-40 为新组“公允价值计量”唯一一行且位于“企业合并”组之后、“职工薪酬”组之前、分节计数、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；P1′、P3–P5 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“金融工具与长期投资”子组在交易性金融资产与 FVOCI 权益之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-fa-6`（或按 D1134 拆出的新用例）步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算） | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、d、d′、e、e′、f、g、w1、w2、n3，确认“主要市场”“最有利市场”“交易费用”“运输费用”“公允价值”说法正确；样例中读者能看懂“最有利市场的公允价值反而较低”的原因；口径第 2、4 条读者能理解；侧栏新图标在浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 6 条** | 慢测、组件测试、PR 截图 |
| 17 | **代码可读性**：FAMA-71 表 + 本书三条补充 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；常数次整数运算；解读请求服务端 < 50 ms（不含 AI）。
- **预算**：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 | ≤ +150 B | 导航一项 + 路由登记 + 标签键 + 图标路径（81 字符）。FA-39 的 61 字符路径实测 +114 B（#1181 无预算 run 50882564488），本项路径长 20 字符，仍在 +150 内 |
  | 新路由 `FairValueMeasurement.tsx`（route） | ≤ +48,128 B | 共享入口 + 本页（D1287 通则）。FA-39 实测 +45,697；本页多一个字段与一张 3 列比较表、少一张分录表，取 FA-39 同额 |
  | 新路由 chunk 与页面 CSS chunk | 各 ≤ +20,480 B | 只计本页自身（FA-39 实测 chunk +7,435、CSS +453） |
  | 公司页 `Companies.tsx` | ≤ +128 B | 目录一行（新组标题由数据生成；FA-39 实测 +11） |
  | 面板 `interpret-panel.tsx` | ≤ +450 B | 标签登记一行（FA-39 实测 +358） |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的一律 ±0 |

- **预算串**：

  ```text
  --first-screen +150 --route src/fair-value-measurement/FairValueMeasurement.tsx=+48128 --chunk src/fair-value-measurement/FairValueMeasurement.tsx=+20480 --chunk assets/FairValueMeasurement.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。实测超过任一项即停下报 PO，不压缩路径、不删图标、不调预算。② 或 ③ 先合并时首屏基线随之变化，仍按 +150 计本项增量。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（金额为分）独立复算，只用标准库：

- 脚本与输出：[`FAMA-82-evidence/recompute-fama82.py`](FAMA-82-evidence/recompute-fama82.py) 与 `recompute-fama82.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-82-evidence/` 下运行 `python recompute-fama82.py > recompute-fama82.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(82)`；末行 `ALL MATCH`。
- 输出覆盖：样例与对照用例 a–g、w1、w2 的结果与论断；随机段 20,000 组的 4 个取值与两条整组规则计数、越界与关系检查、宽度；D990 结构上界与样例、a 的回答长度及全文；图标路径与长度。
- 随机段只证明可达值与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 公允价值层次（第一、二、三层次输入）与估值技术；
- 非金融资产的最佳用途；负债与自身权益工具的公允价值；
- 多于两个市场；按交易量自动判断主要市场；
- 初始确认的利得或损失；FA-16、FA-17 的后续计量（不改）；
- 读账、生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1321 | FAMA-82 FA-40 公允价值计量：主要市场与最有利市场（S80 ①）（待评审）：<br>① **范围**：一项资产在两个市场之间的公允价值计量；路由 `/fair-value-measurement`，文案键前缀 `fvm.`，导航在“金融工具与长期投资”子组交易性金融资产与 FVOCI 权益之后，侧栏名“公允价值计量”，图标“两个货摊，一个打勾”（81 字符，D1292 ③）；样例 FA-40（没有主要市场，A 26/3/2，B 25/1/2；净额 21 / 22，公允价值取 B 的 23，低于 A 的 24），新开 FA 组“公允价值计量”（在“企业合并”组之后、“职工薪酬”组之前；组名以 `textbookSampleGroups` 为准）；①② 都合并后样例 78、范围 102、导航 98、FA 组 29；不加迁移；<br>② **字段**：7 个，均必填；主要市场下拉框（默认没有）；价格 0.01–999,999,999.99；交易费用、运输费用 0–999,999,999.99；<br>③ **整组规则**：`net_not_positive`（任一市场净额 ≤ 0）先于 `markets_tied`（没有主要市场且净额相等），只在字段都有效时判定，200 与 `invalid`；<br>④ **计算**：分的整数运算，没有舍入；公允价值 = 所用市场价格 − 运输费用；<br>⑤ **论断**：`basis` 4 个取值（`principal` / `principalOverAdvantageous` / `mostAdvantageous` / `mostAdvantageousNotHighest`），净额或公允价值相等分别归前者，全部可达且各有固定用例；<br>⑥ **✦ 阻断顺序** pending → 有结果无原因 → outOfScope → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298）；结果区标题用 `fvm.results`，`id="fvm-results"`（D1313 ②）；<br>⑦ **D990**：结构上界 中 347 / 中 + 原理 510 / 英 651 / 英 + 原理 1,123，余量 77；<br>⑧ **预算**：首屏 ≤ +150 B；新路由 route ≤ +48,128 B，route chunk 与 `assets/FairValueMeasurement.css` 各 ≤ +20,480 B；Companies ≤ +128 B；interpret-panel ≤ +450 B；其余 ±0；<br>⑨ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中英各一；走查进 `walkthrough-fa-6`，超 60 s 按 D1134 拆分；权重新键按 D821 追加在末尾；与 ② 同批文件都追加，登记顺序 `shortTermFinancing`、`fairValueMeasurement`、`portfolioRisk`，后合并者 rebase；<br>⑩ 不做公允价值层次、估值技术、最佳用途、负债公允价值与多于两个市场；不改 FA-15、FA-16、FA-17 | 场景 | 本书；`FAMA-82-evidence/`；[S80](S80.md) ①；D1320；FAMA-79（D1315）；FAMA-81（D1319）；D1298；D1280 ②；D1292 ③；D1313；D990；D1253；D1134；D821 |
