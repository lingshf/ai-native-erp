# FAMA-60 信用政策决策（MA-25）

- S70 第 2 个开发位（[S70](S70.md)，D1227 ②）。设计决定 D1232（PO 提议，TL 授权决定号）。
- 基线：main `96da2b2`。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）。开工与 rebase 时都要重核，不符时停下报 PO。
- 只计算，不过账，不加迁移（D685）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 DoD 项与 D1230（合并前更新 PR 正文）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-60-credit-policy.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮用统一措辞“载入教学样例 MA-25” / “Load teaching sample MA-25”。
- **结构照 [FAMA-57](FAMA-57-economic-value-added.md)**（MA-24，D1213），下文只写本项不同之处；未写的做法（字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式）一律照 FAMA-57 对应小节。

## 来由

信用政策决策是中级《财务管理》与 CPA《财务成本管理》营运资金章“应收账款管理”的核心题型：比较现行与拟改两套信用条件，逐项算出边际贡献、应收账款占用资金的应计利息、坏账损失、现金折扣成本与收账费用，以税前损益的差额决定是否改变信用政策。

**学员的难点**：
- **应计利息是机会成本**：应收账款占用资金的应计利息 = 日销售额 × 平均收现期 × 变动成本率 × 资本成本率，不是实际支付的利息；乘变动成本率，是因为占用的只是垫付的变动成本。
- **销售增加不等于应当放宽**：放宽条件带来的边际贡献增加，可能被坏账、折扣与收账费用的增加抵消（用例 v100：销售由 24,000,000 增至 30,000,000，结论却是维持现行）。
- **一年按 360 天**：教材口径，日销售额 = 年赊销额 / 360。
- **平均收现期直接输入**：教材常由“享受折扣的客户比例 × 折扣期 + 其余 × 信用期”推算；本页由用户直接输入，推算方法写在教学文字中。

**现状缺口**：

- 检索表 P1 在 `96da2b2` 上为 **0 行**：`信用政策`、`credit policy`、`creditPolicy`、`credit-policy` 都没有出现在 `packages`、`scripts`、`docs` 中。
- 管理会计组“预算与规划”子组（`shell.nav.budgeting`）现有预算、弹性预算、现金预算、资本预算、资本成本与经济订货量（`packages/web/src/app/navigation.ts:134–142`，末项经济订货量在 `:141`）。营运资金中只有存货（经济订货量），没有应收账款。

**先例**：FAMA-57（MA-24，管理会计组的上一个计算器）。子路径的三处登记在基线上的末项都是 FAMA-59：
- `core/package.json:144–146`；
- `scripts/check-boundaries-data.mjs:188–190` 与 `:318–320`；
- `core/test/package-exports.test.ts:147–149`。

## 设计

### 口径（页面固定说明）

- **范围**：两个方案，**现行**与**拟改**，各一套信用条件；结论只比较二者的税前损益。
- **一年 360 天**；平均收现期 D 以天为单位直接输入。
- **应计利息** = 年赊销额 S × D / 360 × 变动成本率 v × 资本成本率 k（机会成本，不是实际支付的利息）。
- **现金折扣成本** = S × 折扣率 d × 享受折扣的销售额比例 p。
- 固定说明写明：不含增值税、所得税；不考虑存货与应付账款的变化；只计算。

### 输入

所有百分比字段输入百分数本身（`2.50` 表示 2.50%）。金额以元输入，最多两位小数；内部按分（整数）计算。

| 组 | 字段 | 键 | 范围 | 错误码 |
| --- | --- | --- | --- | --- |
| 共用 | 变动成本率 v（%） | `variableCostRate` | 0.00–100.00 | `required`、`invalid`、`out_of_range` |
| 共用 | 资本成本率 k（%） | `capitalCostRate` | 0.00–50.00 | 同上 |
| 每方案 | 年赊销额 S | `sales` | 0.01–99,999,999,999.99 | 同上 |
| 每方案 | 平均收现期 D（天） | `collectionDays` | 1–360（整数） | 同上 |
| 每方案 | 坏账损失率 b（%） | `badDebtRate` | 0.00–100.00 | 同上 |
| 每方案 | 现金折扣率 d（%） | `discountRate` | 0.00–10.00 | 同上 |
| 每方案 | 享受折扣的销售额比例 p（%） | `discountShare` | 0.00–100.00 | 同上，另有 `share_without_discount` |
| 每方案 | 收账费用 C | `collectionCost` | 0.00–99,999,999,999.99 | 同上 |

- 每方案 6 个字段，现行 `current`、拟改 `proposed` 各一组；全部必填。
- **必填、规范化与 20 字符**：照 FAMA-57（去首尾空白后为空 → `required`；超过 20 字符 → `invalid`；页面与 schema 同一函数）。D 带小数 → `invalid`。
- **唯一的跨字段错误**（只在 d、p 都单独合法时判定；改 d 或 p 都重判）：

  | 错误码 | 条件 | 挂在 | 中文 |
  | --- | --- | --- | --- |
  | `share_without_discount` | 同一方案 d = 0 且 p > 0 | p | “没有现金折扣时，享受折扣的比例应为 0” |

  d > 0 且 p = 0 合法（提供折扣但无人享受）。例如现行 d 0 时把 p 改为 50 → p 挂错误；再把 d 改为 1 → 错误消失。

### 计算（整数，BigInt 精确有理数；D11）

金额换成分，百分比换成以 0.01 为单位的整数。S × D × v × k 以分计可达约 10²⁴，超过 2⁵³，**必须用 BigInt**。每项**舍入一次**，四舍五入，远离零，到 0.01。

| 步 | 项 | 公式 | 舍入 |
| --- | --- | --- | --- |
| 1 | 边际贡献 | S × (1 − v) | 舍入一次 |
| 2 | 应收账款应计利息 | S × D / 360 × v × k | 舍入一次 |
| 3 | 坏账损失 | S × b | 舍入一次 |
| 4 | 现金折扣成本 | S × d × p | 舍入一次 |
| 5 | 收账费用 | C | 精确 |
| 6 | 税前损益 | 1 − 2 − 3 − 4 − 5 | 精确 |
| 7 | 差额 Δ | 拟改税前损益 − 现行税前损益 | 精确 |

- 两方案逐项分别计算；差额列对每项也显示（拟改 − 现行，精确）。
- **宽度**（规则 35 的事实输入，开发者须按渲染器重算）：
  - 单方案各项金额非负，最宽 17 字符（如 99,999,999,999.99；应计利息最大 50,000,000,000.00）；
  - **分项差额**带符号（拟改 − 现行），范围 ±99,999,999,999.99，负值最宽 **18 字符**（−99,999,999,999.99）。用例 w1 即见证：坏账损失与收账费用的差额都是 −99,999,999,999.99，且是增减最大的两项（绝对值相等，按计算表顺序坏账在前），会进入回答第 3 段；
  - 税前损益与 Δ 最宽 19 字符（−259,999,999,999.98，用例 w1 的现行方案与用例 w2 的 Δ）；正数 Δ 最宽 18 字符（用例 w1 的 259,999,999,999.98）；
  - 页面表格与回答都按带符号金额渲染（负数带 “−”，不另写方向词），所以表格列宽与 D990 结构上界都取上面三档的带符号宽度。

### 样例 MA-25（PO 自编，按中级《财务管理》简化口径）

甲公司变动成本率 60%，资本成本率 12%。现行信用条件“n/30”：年赊销额 24,000,000 元，平均收现期 30 天，坏账损失率 2%，收账费用 200,000 元。拟改为“2/10，n/60”：预计年赊销额 30,000,000 元，50% 的销售额享受折扣，平均收现期 35 天（= 50% × 10 + 50% × 60），坏账损失率 2.5%，收账费用 300,000 元。

| 项 | 现行 | 拟改 | 差额 |
| --- | --- | --- | --- |
| 输入 S / D / b / d / p / C | 24,000,000 / 30 / 2% / 0 / 0 / 200,000 | 30,000,000 / 35 / 2.5% / 2% / 50% / 300,000 | |
| 边际贡献 | 9,600,000.00 | 12,000,000.00 | 2,400,000.00 |
| 应收账款应计利息 | 144,000.00 | 210,000.00 | 66,000.00 |
| 坏账损失 | 480,000.00 | 750,000.00 | 270,000.00 |
| 现金折扣成本 | 0.00 | 300,000.00 | 300,000.00 |
| 收账费用 | 200,000.00 | 300,000.00 | 100,000.00 |
| 税前损益 | 8,776,000.00 | 10,440,000.00 | **1,664,000.00** |
| 论断 | | | `adopt` |

### 对照用例

未写的字段同样例。

| 用例 | 改动 | 结果 | 论断 |
| --- | --- | --- | --- |
| a | 拟改 C 1,964,000.00 | 拟改税前损益 8,776,000.00；Δ **0.00** | `indifferent`（显式见证） |
| b | 拟改 C 1,964,000.01 | 拟改 8,775,999.99；Δ **−0.01** | `keep`（一分之差） |
| c | k 0 | 应计利息两方案都为 0；8,920,000.00 / 10,650,000.00；Δ 1,730,000.00 | `adopt` |
| v100 | v 100 | 边际贡献都为 0；应计利息 240,000.00 / 350,000.00；−920,000.00 / −1,700,000.00；Δ **−780,000.00** | `keep`（**核心教学点：销售增加却应维持**） |
| h | v 50，k 0；现行 S 0.01、D 1、b 0、C 0；拟改 S 0.05、D 1、b 10、d 0、p 0、C 0 | 边际贡献 0.005 → **0.01**、0.025 → **0.03**；拟改坏账 0.005 → **0.01**；0.01 / 0.02；Δ 0.01 | `adopt`（锁定远离零的半分舍入） |
| w1 | v 100，k 50；现行 S 99,999,999,999.99、D 360、b 100、d 10、p 100、C 99,999,999,999.99；拟改 S 0.01、D 1、b 0、d 0、p 0、C 0 | 现行应计利息 50,000,000,000.00、坏账 99,999,999,999.99、折扣 10,000,000,000.00；现行 **−259,999,999,999.98**、拟改 0.00；Δ **259,999,999,999.98** | `adopt`（最宽；BigInt） |
| w2 | w1 的两方案对调 | Δ **−259,999,999,999.98** | `keep`（最宽负 Δ） |
| n1 | 字段错误：现行 S 留空；现行 D 30.5；拟改 b 100.01；k 50.01；v `60.005` | S `required`；D `invalid`；b、k `out_of_range`；v `invalid` | — |
| n2 | 跨字段：现行 d 0、p 50 | 现行 p `share_without_discount` | — |
| n3 | 字段错误：拟改 D 0；现行 D 361；拟改 C 留空 | 两个 D `out_of_range`；C `required` | — |

- **可达取值**：`adopt`、`indifferent`、`keep` 三个都可达；见证依次为样例、a、b（另有 c、h、w1 / v100、w2）。PO 用 20,000 组随机输入（seed 60）复算，`indifferent` 一次也没出现（见“复算”），所以测试必须用显式见证，不依赖随机。

### 论断清单（规则 19、23、27、31）

| 论断 | 取值 | 由精确事实判定 | 正例 / 反例 |
| --- | --- | --- | --- |
| 结论 `decision` | `adopt` / `indifferent` / `keep` | Δ 的符号（精确到分）：> 0 / = 0 / < 0 | 样例 / a / b、v100 |

三端措辞（中文；英文同义，演示与出站同取）：

| 取值 | 说 | 不说 |
| --- | --- | --- |
| `adopt` | “拟改方案的税前损益比现行方案多 {amount}，应采用拟改的信用政策” | “销售增加就应放宽信用” |
| `keep` | “拟改方案的税前损益比现行方案少 {amount}，应维持现行信用政策” | “销售增加就应放宽信用”“应采用拟改” |
| `indifferent` | “两个方案的税前损益相等，仅凭本页的计算无法区分” | 任何关于应采用或应维持的说法 |

- **不允许的论断**（样例与用例 a、b、v100 的完整回答中都不得出现）：
  - “销售增加就应放宽信用”或其同义说法；
  - “应计利息是实际支付的利息”或其同义说法；
  - 任何法定利率、法定坏账计提比例的说法；
  - 任何关于存货、应付账款、增值税或所得税的结论。
- **单一判定**：`creditPolicyClaims` 放在 contracts 层新子路径 `core/src/contracts/credit-policy-claims.ts`。计算函数返回前**调用一次**，把 `{ decision }` 放进 `result.claims`。页面、服务端、演示回答与 Copilot `claims?(context)` 都只读 `result.claims`（照 FAMA-57）。
- **子路径登记**：`credit-policy`、`credit-policy-calc`、`credit-policy-claims`、`credit-policy-schema`，以实际拆分为准；三处各在合并时末项之后（基线末项见“先例”）。
- **回答顺序**：金额只出现一次，英文从简，做法照 D1219。
  1. 共用输入 v、k；
  2. 两方案的 S、D 与税前损益；
  3. 增减最大的两项（按差额绝对值选取，相等时按计算表顺序；输出带符号差额，最宽 18 字符）；
  4. Δ 与结论论断；
  5. 教学原则段（教学开关打开时）：应计利息是机会成本、乘变动成本率的原因；一年 360 天；平均收现期的推算方法。英文原则段约 200 字符。

### 结果 JSON 与 ✦ `creditPolicy`

- **新范围** `creditPolicy`：追加在 `core/src/contracts/ai-interpret.ts` 末项 `debtRestructuring`（基线 `:324`）之后。基线 `kind: z.literal(` 共 79 项，合并后 80。请求 `{ kind, input }`，服务端用同一个纯函数重算。
- **线上 `input`**：`core/src/contracts/credit-policy-schema.ts`，严格对象，恰好 4 个顶层键 `variableCostRate`、`capitalCostRate`、`current`、`proposed`；`current` 与 `proposed` 各恰好 6 键 `sales`、`collectionDays`、`badDebtRate`、`discountRate`、`discountShare`、`collectionCost`（共 14 个叶子）。多键、少键或附带 `result` → 400。20/21 字符与首尾空白三例以现行 S 字段做。
- **AI 上下文** = `{ scope, teaching, language, input, result }`；`result` 白名单恰好 4 键 `current`、`proposed`、`delta`、`claims`：
  - `current`、`proposed` 各恰好 6 键：`contribution`、`interest`、`badDebts`、`discountCost`、`collectionCost`、`result`；
  - `delta` 恰好 6 键，同上；
  - `claims` 恰好 1 键：`decision`。
- **隐私断言**照 FAMA-57。
- **D990（规则 33、35、36）**：
  - **登记**：照 `debtRestructuring` 在 AUDIT-13 搜索框架登记（基线 `demo-answer-search-scopes.ts:89–91`、`:170–171`、`:287–292`；进慢测清单时在 `:326` 一并登记，按规则 37 决定）。
  - **搜索起点**：样例、合法对照用例 a、b、c、v100、h、w1、w2；对实际起点集合断言覆盖 3 种取值。
  - **长度守护**：同一批用例进入 `demo-answer-cases.ts`（基线导入 `:48`、展开 `:108` 之后），用例文件照 `demo-answer-cases-economic-value-added.ts`。错误用例 n1–n3 只走契约测试。
  - **结构上界**：3 个取值分支，各金额取上文“宽度”的带符号宽度（单方案分项 17、分项差额 18、税前损益与 Δ 19），中英 × 教学开关各取最大；开发按实际模板计算。合法实测最大长度须包含用例 w1（两项 −99,999,999,999.99 进入第 3 段）。
  - **长度上限**：四种模式都 ≤ 1200（全局 `aiInterpretLimits.answer` 不变）。PR 分列结构上界与合法实测最大长度。
- **登记**（各在合并时末项之后；基线行号是 FAMA-59 所在行）：

  | 文件 | 位置 |
  | --- | --- |
  | `ai-interpret-request.ts` | `:58` 导入、`:181` 注释、`:305` |
  | `calculator-instructions.ts` | `:41` 导入、`:91` 映射 |
  | `registry.ts` | `:109`、`:305` |
  | `request-scope.ts` | `:125` |
  | `contexts.ts` | `:90` |
  | `ai-interpret-scopes/index.ts` | `:90`、`:208` |
  | `infra/src/demo-ai-interpret.ts` | `:70` 导入、`:184` 分派 |
  | `web/src/ai-interpret/interpret-labels-calculators.ts` | `:45`、`:100`、`:154` |
  | `docs/user/ai.md` | `:91` 之后加一行；范围总数按合并时实测（基线 79，预期 80） |

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面**：输入区先是“共用”组（v、k），再是一张两列表“现行 / 拟改”，每行一个字段。结果区一张表“方案比较”：行为计算表 1–6 项，列为现行、拟改、差额；表下是结论论断与固定说明。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题“信用政策决策”旁；`aria-label` “解读信用政策决策” / “Interpret the credit policy decision”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`；字段有错时为 `blocked`（D1110）。状态与 FAMA-57 相同。
- **让回答过时的入口（逐个列出）**：
  - 14 个输入键中任一值的规范值变化或有效性变化；
  - 切换公司；
  - 按“载入教学样例 MA-25”或从目录 `?sample=MA-25` 进入；
  - 切换语言或教学开关：按 S59 共用表的既有行为。

  除这几项外，不得有别的入口让回答过时。
- **异步事件表**：按 S59 共用表 a–i 逐行验收。业务键 = 公司 + 14 个字段的有效性 + 有效字段的规范值。
  - **a′ 行**：现行 S 由 `24000000` 改为 `24000000.000` → 过时；改为 `24000000.00` 或 `024000000` → 不过时。
  - **合法修改**：拟改 C 改为 1,964,000.01 → 结论由 `adopt` 变为 `keep`。
  - **不合法修改**：现行 p 改为 50 → `share_without_discount`。
  - **第 i 行**：有回答且面板打开时清空现行 S（`required`）：✦ 仍可关闭，点击与 Esc 各一个测试；关闭后焦点回到 ✦，且为 `blocked`。
- **规则 24、26**：本页没有改变字段集合的操作；不新增状态切换。
- **Tab 顺序**：v、k、现行 6 个字段（按上表顺序）、拟改 6 个字段、“载入教学样例 MA-25”，由组件测试断言。
- **规则 28 布局**：照 FAMA-57（`infra/test/support/ai-interpret-layout.ts`）。390 px 面板关闭用 `expectNoOverflow`，面板打开用 `expectOverlay`；1180 px（`YIELD_FROM`）面板打开时结果表需横滚则用 `expectFrameClear`。
- **红绿主题**：负的税前损益、负的 Δ、`keep` 论断与字段错误用强调色，同时有文字（“少”“维持现行”），不只靠颜色。
- **菜单搜索别名**：可在 `nav-aliases.ts` 为新路由加 `["信用条件", "应收账款机会成本", "现金折扣"]` 中的 ≤ 3 个，以实测 nav-search 增量为准（验收 #10）。

### 端到端场景

- **GUI 走查慢测**（`infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`，`AI_PROVIDER=demo`）：
  - 新增 `infra/test/support/textbook-walkthrough-ma25.ts`，照 `textbook-walkthrough-ma24.ts`；在 `textbook-walkthrough-samples.ts:48`（`walkMa24`）之后导出 `walkMa25`；在用例 “MA-13 to MA-24”（基线 `:175`）中 `walkMa24`（`:188`）之后调用，标题改为 “MA-13 to MA-25”；文件头（`:8`）之后加一行 FAMA-60 说明。单个用例超过 60 s 时按 D1134 拆分。
  - **步骤**（只用键盘）：
    1. 在公司页样例目录按“打开 MA-25”；页面已填好，地址里已没有 `sample`。
    2. 核对 8,776,000.00、10,440,000.00 与 1,664,000.00。
    3. Enter 打开 ✦：演示回答引用 1,664,000.00，并说“应采用拟改的信用政策”。Esc 关闭，焦点回到 ✦。
    4. 把 v 改为 100（用例 v100）：Δ −780,000.00，论断改为“应维持现行信用政策”。
  - **390 px 运行矩阵**（真实 Chrome，每格一次）：w1 中文 / 红、w1 英文 / 绿、w2 中文 / 红、w2 英文 / 绿；面板关闭 `expectNoOverflow`（极值可见、不跨行、表内横滚），打开 ✦ `expectOverlay`。另在 1180 px 用 w2 打开 ✦ 一次：`expectFrameClear`。
  - 全程沿用走查的写入监视，不写库。
  - **金额比较**：若支撑文件调用共享 `money()`（`textbook-walkthrough.ts:22`），注意 S70 ⑤（D1228）会把它改为十进制字符串比较；见“冲突域”。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s70-credit-policy.test.ts`，照 FAMA-57 的 HTTP 测试）：样例与用例 a、b、v100 得到完整回答，且只含对应取值的说法；隐私与 400 断言放在同一文件。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `96da2b2` 计数 |
| --- | --- | --- | --- |
| P1 | `git grep -n -I -i -e "信用政策" -e "credit policy" -e "creditPolicy" -e "credit-policy" <rev> -- packages scripts docs` | 没有已有实现；新标识符未被占用 | 0 |
| P2 | `git grep -n -I -i -e "应计利息" -e "机会成本" -e "现金折扣" <rev> -- packages docs/user` | 已有说法，确认措辞不冲突 | 开工时实测，逐条分类 |
| P3 | `git grep -n -e "samples).toHaveLength(54)" -e "样例共 54" -e "目录 54 行" <rev> -- packages docs/user scripts` | 样例数 54 → 55，逐条分类 | 开工时实测（已知 `demo-textbook.test.ts:164`、`teaching-samples.md:80`、`ui-guide.md:199`） |
| P4 | `git grep -n -e "economic-value-added" -e "economic-order-quantity" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录 MA 末项与导航位置 | 开工时实测 |
| P5 | `git grep -n -e "MA-24" <rev> -- packages/infra/test` | 教材契约顺序串与 MA 走查标题 | 开工时实测 |

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateCreditPolicy(" -e "creditPolicyClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`packages/web/src` 中 `creditPolicyClaims(` 为 0 处。

## 冲突域

- **专属文件**：`web/src/credit-policy/`（或照 FAMA-57 放 `web/src/management/` 下的新文件，二选一，PR 写明）；`core/src/contracts/credit-policy*.ts`；`core/src/application/credit-policy.ts`；`ai-interpret-scopes/credit-policy.ts`；`infra/src/demo-ai-credit-policy.ts`；样例 `ma25-credit-policy.ts`、对照与 `figures-ma25.ts`；D990 用例文件；`textbook-walkthrough-ma25.ts`；HTTP 测试。
- **教材共享面**（S70 中 FAMA-60 先改样例计数 54 → 55，FAMA-61 在本项合并后开工）：
  - `catalogue-ma.ts:19`（`ma24Figures` 导入）与 `:54`（MA-24 导入）之后、`:157–162`（MA-24 条目）之后；`catalogue.ts:96`（路由联合中 MA-24）之后、`:176`（ID 顺序中 MA-24）之后；`demo-textbook.ts:102–103`（MA-24）之后；`textbook/index.ts` MA-24 导出块（`:358–367`）之后；
  - `routes.ts:79`、`lazy-pages.ts:156` 末项之后；`navigation.ts:141` 之后加 `{ to: "/management/credit-policy" }`；
  - `ui/labels.ts:107`、`:246` 之后各一键：“信用政策决策” / “Credit policy decision”；
  - `demo-textbook.test.ts:69`（顺序串）、`:150` 附近的路由表、`:164`（`toHaveLength(55)`）、`:291` 附近的来源表；
  - `docs/user/teaching-samples.md:80`、`:142` 附近；`ui-guide.md:199`；`management-accounting.md` 经济订货量节（`:181–189`）的营运资金位置附近加 MA-25 节，标题 `## 信用政策决策 \`#/management/credit-policy\``。
- **共用文件**（只追加）：`ai-interpret.ts`、`ai-interpret-request.ts`、`registry.ts`、`request-scope.ts`、`contexts.ts`、`calculator-instructions.ts`、`ai-interpret-scopes/index.ts`、`demo-ai-interpret.ts`、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`web/src/ai-interpret/interpret-labels-calculators.ts`（只追加本页的登记）、`textbook-walkthrough-samples.ts`、MA 走查慢测、`scripts/test-shard-weights.json`（新文件的键；MA 走查键 `:288` 按新实测更新）、`docs/user/ai.md`；contracts 子路径三处登记；`web/test/App.test.tsx:493` 之后、`nav-search.test.tsx` 与 `app-route-table-baseline.ts`（路由表 `:337` 附近、导航表 `:653–659` 之后）的基线。
- **与 S70 ① FLAKY-08 / ⑤ D1228**：
  - FLAKY-08 只改 costing GUI 测试与 `costing-run-gui.ts`（见[任务书](FLAKY-08-costing-post-redirect.md#冲突域)），不重叠；两者都可能改 `scripts/test-shard-weights.json`，各改自己的键，后合并者 rebase。
  - ⑤ 改共享 `textbook-walkthrough.ts` 的 `money()`。本项**不改**该文件；若 `textbook-walkthrough-ma25.ts` 调用 `money()`，⑤ 与本项中后合并者在实际 base 上 rebase 并让 CI 重跑 MA 走查。
- **与 S70 ④ UI-18 第 2 步**：UI-18 不得与本项并行修改 `navigation.ts`（D1227 人员约束）。本项合并前 `navigation.ts` 归本项。
- **与 S70 ③ FAMA-61**：在本项合并后开工，共用上面全部共享面。
- **不改**：`web/src/ai-interpret/` 的共用代码（唯一例外是追加本页登记）；已有页面（包括经济订货量与现金预算）；仓储、SQL、迁移；`infra/http/errors.ts`；`textbook-walkthrough.ts`。越界时停下，报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例、用例 a、b、c、v100、h、w1、w2 逐分相等；h 锁定远离零的半分舍入；BigInt：w1、w2；随机输入下 Δ = 各项差额按计算表合成 | 纯函数单测 + 性质测试 |
| 2 | **论断**：按 Δ 的精确符号判定；3 个取值各一个显式见证（样例、a、b），不依赖随机 | 纯函数单测 |
| 3 | **字段规则**：n1–n3 各一例；`share_without_discount` 只在 d、p 都单独合法时出现，改 d 也重判；d > 0、p = 0 合法；有错误时结果区不显示旧结果 | 契约单测 + 组件测试 |
| 4 | **服务端重算与隐私**：14 个叶子的严格 schema；多键、少键或附带 `result` → 400，模型调用 0 次；页面接受的等价写法出站也被接受；20/21 字符与首尾空白三例 | HTTP 测试 |
| 5 | **D990**：已登记；3 个取值 × 中英 × 教学开关都 ≤ 1200；对实际起点集合断言覆盖 3 种取值；样本先过域校验；PR 分列结构上界与合法实测最大长度 | 长度测试 + PR 正文 |
| 6 | **三端措辞**：取值只在 `creditPolicyClaims` 一处判定；每个取值的反例下三端（完整教学回答中英、Copilot 外发指令、页面文案）只出现该取值的说法，不出现“不说”列与不允许的论断。用例 v100 出现“应维持现行信用政策”，不出现“销售增加就应放宽信用”；用例 a 不出现“应采用”“应维持”；教学段不出现“实际支付的利息” | 演示测试 + 适配器测试 + 组件测试 |
| 7 | **组件测试**：异步事件表 a–i 每行一个（第 i 行点击与 Esc 各一个）；a′ 两种情形；“让回答过时的入口”逐项一个断言；Tab 顺序一次 | 组件测试 |
| 8 | **端到端场景**：GUI 走查按上节；HTTP 端到端按上节；全仓样例数 55；PR 附 P3 分类 | 慢测 + HTTP 测试 + 教材契约测试 |
| 9 | **界面通用要求**：中英双语；红绿主题（强调色同时有文字）；键盘（Enter 打开 ✦、Esc 回焦）；390 px 矩阵四格；1180 px `expectFrameClear` | 真实浏览器慢测 |
| 10 | **bundle**：首屏 ≤ +130 B；新路由 ≤ 20,480 B；公司页 ≤ +128 B；面板 ≤ +450 B；`src/app/nav-search.tsx` 路由 / chunk 不加别名时 ±0，加别名时 ≤ +40 B 且绝对值 ≤ 3,072 B；其余 ±0。base 为 PR 实际 base；PR 附最终 head 的 Linux bundle 原始数据（规则 8）。超出时停下按规则 17 报 TL | bundle-measure + PR 正文 |
| 11 | **CI 与 Full**：请求评审前最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| 12 | **PR 正文**：P1–P5 逐行回应；调用点清单；本文用例的复算命令原样重跑（规则 34）；合并前按 D1230 更新正文 | PR 正文 |
| 13 | **测试耗时**：新增测试文件设计目标 ≤ 10 s，按 D1179 有效样本判定 ≤ 15 s（规则 37） | PR 正文 |
| 14 | **独立 QA**：Demo 窗口外、真实 Windows Chrome 上：(1) 走查样例与用例 a、b、v100，读中英回答，确认通顺、同义，确认应计利息被说成机会成本；(2) 另验非法输入 n2：p 显示 `share_without_discount`，结果区不显示旧结果，✦ 不发送解读请求 | QA 回执 |
| 15 | **DoD**：逐条勾选 | PR 正文 |

## 性能、可读性、R3

- **性能**：纯计算，同步重算；解读请求服务端 < 50 ms（不含 AI）。
- **预算组成（规则 9）**：首屏为导航一项 + 路由登记 + 标签键约 110 B，余量 20 B；新路由约 13 KB（计算 1 KB、固定说明与教学文字中英 5 KB、14 个输入 3 KB、比较表 2 KB、过时提示与隐私 1 KB），余量约 7 KB；公司页目录一行约 64 B；面板约 390 B。
- **可读性**（[roadmap §5](../roadmap.md) ①–⑥、D940）：
  - 具名函数各 ≤ 80 行，嵌套 ≤ 3 层；新文件各 ≤ 250 行；PR 列出最长的三个文件与三个函数。
  - 计算与论断分文件：`-calc.ts` 只算数，`-claims.ts` 只判符号，页面结果组件只读 `result`，不在 JSX 里算钱。两个方案用同一个 `planResult(shared, plan)` 函数，不复制两套。
  - **热点**：`web/test/App.test.tsx`（870 行，> 800）净增 ≤ 5 行（只追加导航基线）。其余共用文件都 < 400 行（`textbook/index.ts` 392、`ai-interpret.ts` 349、`demo-answer-search-scopes.ts` 344、`labels.ts` 310）。
  - 命名：键名与页面文字一一对应（`collectionDays` = 平均收现期，`discountShare` = 享受折扣的销售额比例），不用 `x1`、`amt2` 之类的缩写。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction` 独立复算样例、用例 a、b、c、v100、h、w1、w2，宽度的顶点搜索（模型对各输入是多线性的，v、k 两方案共用），以及 20,000 组随机输入（seed 60，d = 0 与 d > 0 各约一半）。结果：
- 所有用例与上表逐分相等。
- 宽度：单方案各项最宽 17 字符；分项差额最宽 −99,999,999,999.99（18 字符，w1 的坏账与收账费用）；税前损益最宽 −259,999,999,999.98（19 字符）；|Δ| 最大 259,999,999,999.98，出现在 v 100、k 50。
- 随机输入：`adopt` 9,931、`keep` 10,069、`indifferent` 0。
- 脚本与原始输出贴在本任务书的 PR 正文。开发者的单测须独立实现，不复制脚本。

## 不在范围

- 三个及以上方案；由折扣期、信用期与享受比例推算平均收现期（只写在教学文字中）。
- 存货、应付账款的变化；增值税与所得税；税后口径。
- 应收账款保理、催收策略的最优化。
- 分录的生成与过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1232 | FAMA-60 设计：新增 MA-25 信用政策决策计算器 `/management/credit-policy`（导航管理会计组“预算与规划”子组、经济订货量之后；目录 MA 段追加在 MA-24 之后；样例数 54 → 55）。<br>① 范围：现行与拟改两个方案；共用 v、k，每方案 S、D、b、d、p、C 六个字段；一年 360 天；D 以天直接输入；唯一跨字段错误 `share_without_discount`（d = 0 且 p > 0）；<br>② 计算：边际贡献 S(1 − v)、应计利息 S·D/360·v·k、坏账 S·b、折扣成本 S·d·p 各舍入一次（远离零，到分），收账费用 C，税前损益与 Δ 精确；BigInt；<br>③ 单一论断 `decision`：Δ > 0 / = 0 / < 0 为 `adopt` / `indifferent` / `keep`，在 contracts 子路径 `credit-policy-claims.ts` 唯一判定；`indifferent` 用显式见证（随机输入不出现）；<br>④ 新 ✦ 范围 `creditPolicy`：14 个叶子的严格 schema，服务端重算，白名单出站；英文原则段约 200 字符（吸取 D1219）；不说“销售增加就应放宽信用”“应计利息是实际支付的利息”；<br>⑤ 样例按钮“载入教学样例 MA-25”；<br>⑥ 端到端：MA 走查打开 MA-25，用 ✦，再改 v 看到维持现行；HTTP 覆盖样例与 a、b、v100；<br>⑦ 预算：首屏 ≤ +130 B，新路由 ≤ 20,480 B，公司页 ≤ +128 B，面板 ≤ +450 B，nav-search 不加别名 ±0、加别名 ≤ +40 B 且 ≤ 3,072 B；不加迁移；<br>⑧ 三个以上方案、推算收现期、存货与应付账款、税、过账不在本项 | 设计（PO 提议，TL 授权决定号） | 本文；中级《财务管理》与 CPA《财务成本管理》应收账款管理；D990；D1213（FAMA-57）；D1219；D1227 |
