# FAMA-54 投资性房地产：成本模式与公允价值模式（FA-27）

- S65 第 ③ 项（[S65](S65.md)，线丙），设计决定 D1183（PO 提议，TL 授权决定号）。
- 基线：main `eb3c7f5`。与 FG26-A（线甲）同碰导航、路由、懒加载与标签文件，与 FG26-C 同碰解读注册文件，都只追加；后合并者 rebase（见“冲突域”）。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）；开工与 rebase 时都重核，不符时停下报 PO。
- 只计算，不过账，不加迁移（D685、D1178）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–37 适用（规则 35–37 自 S65 起，D1180）；DoD 见 [S65](S65.md) 的“DoD”节。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-54-investment-property.md` @ `<main 上的提交>`”（规则 22）。

## 来由

《企业会计准则第3号——投资性房地产》（CPA《会计》“投资性房地产”章）规定后续计量的两种模式（IAS 40 同样有这两种计量方法，本页只把它作为计量方法的参照）：

- **成本模式**：按固定资产或无形资产的方法计提折旧（摊销），账面价值 = 成本 − 累计折旧；
- **公允价值模式**：不计提折旧，每年末按公允价值调整账面价值，公允价值变动计入当期损益。

学员的难点：两种模式各年计入损益的金额一般不同（也可能恰好相等，如用例 2），而**到任一年末的累计差额恰好等于“公允价值 − 成本模式账面价值”**；公允价值下降额计入当年损益，但公允价值模式当年损益是否低于成本模式，取决于下降额与成本模式当年折旧的比较（用例 6 两年都下降，当年差额仍为 +400,000.00、+50,000.00）；按中国准则，同一企业只能采用一种模式，**满足准则规定的采用条件时，成本模式可以转为公允价值模式（会计政策变更），已采用公允价值模式的不得转为成本模式**（《企业会计准则第3号》第十条、第十一条、第十二条）。IAS 40 §31 对模式变更另有规定（以更恰当列报为条件），不是无条件禁止，页面不引用 IAS 40 作为禁止依据。

仓内没有这一页：检索表 P1（`投资性房地产` / `investment property`）在 `eb3c7f5` 上 `packages scripts docs` 内 0 行。

先例：页面结构、严格 schema、contracts 层判定函数与子路径全部照 [FAMA-52](FAMA-52-government-grants.md)（`core/src/contracts/government-grant*.ts`；三处登记为 `core/package.json:104–106`、`scripts/check-boundaries-data.mjs:158–160` 与 `:260–262`、`core/test/package-exports.test.ts:107–109`）。

## 设计

### 口径（页面固定说明）

- 一项投资性房地产，取得当年年初即开始计量，按年；取得成本 C 同时是公允价值模式的起点（FV_0 = C）。
- **成本模式**：年折旧按（C − 预计净残值 R）在使用年限 n 内直线平摊，用**累计舍入**：第 k 年 = round(k·(C−R)/n) − round((k−1)·(C−R)/n)（四舍五入远离零）；第 k 年末账面价值 CA_k = C − 前 k 年折旧之和。
- **公允价值模式**：不计提折旧；第 k 年计入损益的公允价值变动 = FV_k − FV_{k−1}；年末账面价值 = FV_k。
- 只比较这两项对损益的影响；租金收入两种模式相同，不列。不处理递延所得税、减值、转换与处置。
- 页面固定说明（不是论断，三端相同，明确依据中国《企业会计准则第3号》）：同一企业只能采用一种模式；满足准则规定的采用条件（有确凿证据表明公允价值能够持续可靠取得）时，成本模式可转为公允价值模式，按会计政策变更处理；已采用公允价值模式的不得转为成本模式。固定说明不把这一禁止归给 IAS 40。

### 输入

| 字段 | 范围 | 错误码 |
| --- | --- | --- |
| 取得成本 C | 0.01–999,999,999.99，最多两位小数 | `required`、`invalid`、`out_of_range` |
| 预计净残值 R | 0.00 ≤ R < C | `required`、`invalid`、`out_of_range`（R ≥ C 为 `out_of_range`） |
| 使用年限 n | 整数 1–50 | `required`、`invalid`、`out_of_range` |
| 比较年数 m | 整数 1–10，且 m ≤ n | `required`、`invalid`、`out_of_range`；m > n 为 `years_exceed_life`（字段错误，挂在 m 上） |
| 第 k 年末公允价值 FV_k（k = 1..m） | 0.00–999,999,999.99，最多两位小数 | `required`、`invalid`、`out_of_range`（每格各自挂错） |

- 字段各自合法后才判断 `years_exceed_life`；n 有错时 m 不报 `years_exceed_life`。
- 改 m 时：保留前 min(旧 m, 新 m) 格已填的值；增加的格为空（`required`）；减少的格丢弃。m 不合法时公允价值格保持上一次合法 m 的格数。

### 计算（整数分，BigInt；D11）

| 项目 | 公式 | 展示 |
| --- | --- | --- |
| 成本模式第 k 年折旧 D_k | 累计舍入平摊 C − R | 元，到分 |
| 成本模式第 k 年末账面价值 CA_k | C − ΣD_1..k | 同上 |
| 公允价值模式第 k 年变动 ΔFV_k | FV_k − FV_{k−1}，FV_0 = C | 同上；可为负 |
| 第 k 年损益差额（公允价值模式 − 成本模式） | ΔFV_k + D_k | 同上；可为负 |
| 累计差额（到第 k 年末） | Σ 差额 = FV_k − CA_k（恒等，整数分无误差） | 同上 |
| 合计行 | 折旧、变动、差额之和 | 差额合计 = FV_m − CA_m |

- **恒等式**：Σ(ΔFV_j + D_j) = (FV_k − C) + (C − CA_k) = FV_k − CA_k，逐年成立，单测与性质测试断言。
- 逐年表最多 10 行，全部渲染（不虚拟化）；列：年度、成本模式折旧、成本模式账面价值、公允价值、公允价值变动、损益差额、累计差额。

### 样例 FA-27

某企业年初购入一栋写字楼用于出租，取得成本 10,000,000.00，预计净残值 0，使用 20 年；第 1–3 年末公允价值依次为 10,600,000.00、10,300,000.00、11,200,000.00（自编，仿教材例题；参考 CPA《会计》投资性房地产章、IAS 40）。

结果：成本模式每年折旧 **500,000.00**，第 3 年末账面价值 **8,500,000.00**；公允价值模式三年变动 +600,000.00、−300,000.00、+900,000.00；损益差额 1,100,000.00、200,000.00、1,400,000.00；累计差额 **2,700,000.00** = 11,200,000.00 − 8,500,000.00。

### 对照用例（每例只改所写字段，其余同样例；PO 复算命令与原始输出见本文 PR 描述，规则 34）

| # | 改动 | 结果 | 体现的论断 |
| --- | --- | --- | --- |
| 1 | 样例 | 见上；累计差额 2,700,000.00 | 累计 `fvHigher`；下降 `some`（第 2 年起 1 年） |
| 2 | FV = 9,500,000.00、9,000,000.00、8,500,000.00 | 每年变动 −500,000.00，差额 0.00；累计 0.00 | `equal`；`some`（第 1 年起 3 年） |
| 3 | FV 三年都是 10,000,000.00 | 每年差额 500,000.00；累计 1,500,000.00 | `fvHigher`；`none` |
| 4 | FV = 9,000,000.00、8,000,000.00、7,000,000.00 | 每年变动 −1,000,000.00、差额 −500,000.00；累计 −1,500,000.00 | `fvLower`；`some`（第 1 年起 3 年） |
| 5 | C = 1,000,000.00，n = 3，FV 三年都是 1,000,000.00 | 折旧 333,333.33、333,333.34、333,333.33；第 3 年末账面价值 0.00；累计 1,000,000.00 | `fvHigher`；`none`；累计舍入 |
| 6 | C = 1,000,000.00，R = 100,000.00，n = 2，m = 2，FV = 950,000.00、550,000.00 | 折旧各 450,000.00；变动 −50,000.00、−400,000.00；差额 400,000.00、50,000.00；累计 450,000.00 = 550,000.00 − 100,000.00 | `fvHigher`；`some`（第 1 年起 2 年）：年年下降，累计仍更高 |
| 7 | m = 21（n = 20）；n = 2、m = 3 | `out_of_range`；`years_exceed_life` | — |
| 8 | R = 10,000,000.00；FV_2 留空；FV_1 = `1.234` | `out_of_range`；`required`；`invalid` | — |
| 9 | n = 0；n = 51；m = 0；m = 11；m = 2.5 | `out_of_range` ×4；`invalid` | — |
| 10 | C = 999,999,999.99，n = 50，m = 10，FV 全为 0.00 | 折旧各 20,000,000.00；第 1 年变动 −999,999,999.99、差额 −979,999,999.99，之后各年差额 20,000,000.00；累计 −799,999,999.99 | `fvLower`；`some`（第 1 年起 1 年）；D990 宽输入 |
| 11 | 同 10，FV 依次 0.00、999,999,999.99 交替 5 次 | 差额 −979,999,999.99 与 1,019,999,999.99 交替；累计 200,000,000.00 | `fvHigher`；`some`（第 1 年起 5 年）；D990 宽输入 |
| 12 | C = 0.02，R = 0.01，n = 50，m = 1，FV_1 = 0.02 | 折旧 0.00（累计舍入）；累计 0.00 | `equal`；`none`（唯一的 `equal` + `none` 情形：前 m 年折旧合计为 0 且公允价值不变） |
| 13 | C = 999,999,999.99，n = 2，m = 2，FV = 0.00、999,999,999.99 | 折旧 500,000,000.00、499,999,999.99；差额 −499,999,999.99、**1,499,999,999.98**；累计 999,999,999.99 | `fvHigher`；`some`；单年差额最宽 |

- **不可达组合**：`fvLower` + `none` 不可达。若各年变动都 ≥ 0，则 FV_m ≥ C ≥ CA_m，累计差额 ≥ 0。单测断言。PO 以 20,000 组种子随机输入（seed 54）复算，出现的组合为 `fvHigher`+`none`、`fvHigher`+`some`、`fvLower`+`some`；`equal` 两种组合由用例 2、12 锁定。
- **金额宽度（规则 35 的事实输入，开发者须按渲染器重算）**：单年差额的合法范围为 −999,999,999.99 至 1,499,999,999.98（用例 13；k ≥ 2 时 D_k ≤ 499,999,999.99）；累计差额绝对值 ≤ 999,999,999.99；其余金额 0.00–999,999,999.99，变动 ±999,999,999.99。

### 论断清单（规则 19、23、27、31）

| 论断 | 取值 | 由精确事实判定 | 页面文案位置 | 正例 / 反例 |
| --- | --- | --- | --- | --- |
| 累计比较 | `fvHigher` / `fvLower` / `equal` | FV_m − CA_m 的符号 | 逐年表下说明 | 用例 1、4、2 |
| 公允价值下降 | `none` / `some` | 有某年 ΔFV_k < 0 → `some`，并给出首个下降年度与下降年数 | 同上；下降格用强调色 | 用例 3 与 1、6 |

三端措辞（中文；英文同义，演示与出站同取）：

| 取值 | 说 | 不说 |
| --- | --- | --- |
| `fvHigher` | “到第 {m} 年末，公允价值模式累计计入损益的金额比成本模式多 {差额}，正好是公允价值 {FV_m} 与成本模式账面价值 {CA_m} 之差” | “公允价值模式每年利润都更高”“公允价值模式利润更高”（不加“到第 m 年末累计”） |
| `fvLower` | “……累计计入损益的金额比成本模式少 {|差额|}，正好是成本模式账面价值 {CA_m} 与公允价值 {FV_m} 之差” | “成本模式每年利润都更高” |
| `equal` | “到第 {m} 年末，两种模式累计计入损益的金额相同，公允价值等于成本模式账面价值 {CA_m}” | “两种模式每年相同” |
| `some` | “公允价值模式下第 {k} 年起有 {c} 年公允价值下降，下降额直接计入当年损益；成本模式只计提折旧” | “成本模式也确认这部分损失”“需要计提减值”“下降的年度公允价值模式损益一定低于成本模式” |
| `none` | 不提 | “公允价值下降” |

- **不允许的论断**：“可以从公允价值模式转回成本模式”；“公允价值模式下也计提折旧”；任何关于所得税、减值或比率的比较。样例与用例 2、4、6 的完整回答都不出现。
- **单一判定**：`investmentPropertyClaims` 放在 contracts 层新子路径 `core/src/contracts/investment-property-claims.ts`；计算函数（`investment-property-calc.ts`）返回前**调用一次**，把 `{ cumulative, fvLoss, firstLossYear, lossYears }` 放进结果的 `claims`；页面、服务端、演示回答与 Copilot `claims?(context)` 都只读 `result.claims`（照 FAMA-52）。
- 新子路径三处登记：`core/package.json` 在 `:106` 之后、`scripts/check-boundaries-data.mjs` 在 `:160` 与 `:262` 之后、`core/test/package-exports.test.ts` 在 `:109` 之后（按合并时的末尾）。
- 回答顺序：两种模式口径 → 第 m 年末两种账面价值 → 合计（折旧、变动）→ 累计比较 → 公允价值下降（`some` 时）→ 教学原则段（两种模式的计量；累计差额 = 公允价值 − 成本模式账面价值；按中国准则，满足条件时可由成本模式转为公允价值模式，不能反向）。
- 重放识别分支时用完整的分支句（例如“正好是公允价值”“比成本模式少”），不用可能同时出现在教学段的短词（#947 评审提示）。

### 结果 JSON 与 ✦ `investmentProperty`

- 新范围 `investmentProperty`（`core/src/contracts/ai-interpret.ts` 在合并时最后一个 `kind: z.literal(` 条目之后追加；基线上为 `:239` `governmentGrant` 之后的末项），请求 `{ kind, input }`，服务端用同一纯函数重算。
- **线上 `input`**：`core/src/contracts/investment-property-schema.ts`，`z.strictObject`：`cost`、`residual`、`life`、`fairValues` 四键；金额为十进制文本（≤ 20 字符），年限为整数文本，`fairValues` 为 1–10 个十进制文本的数组，m 取其长度。schema 内跑页面同一套字段规则与 `years_exceed_life`。页面接受的每个输入，schema 也接受（规则 35；页面先规范化再发送亦可），含前导零与 `1.5`/`1.50` 等价写法的回归。任何错误、多键、少键或附带 `result` → 400，不调用模型。
- AI 上下文 = `{ scope, teaching, language, input, result }`；`result` 白名单：`years`（m）、`totals`（`{ costDepreciation, fairValueChange, difference }`）、`end`（`{ costCarrying, fairValue }`）、`claims`（恰为四键）。**不发送逐年表**（论断已带首个下降年度与年数）。
- 隐私断言照 FAMA-52：两个适配器的记录端口，顶层五键、`input` 四键、`result` 白名单、序列化串不含 `"status"`；附带 `result` 或多余键返回 400，模型调用 0 次。
- **D990（规则 33、35、36）**：在 AUDIT-13 搜索框架登记 `investmentProperty`（由输入重算的计算器范围，照 `demo-answer-search-scopes.ts:114`、`:188` 的 `governmentGrant`）；放进哪个搜索文件由规则 37 决定（各文件 ≤ 10 s 设计目标）。论断保留为五种可达组合（`fvHigher`/`equal` × `none`/`some`，加 `fvLower`+`some`）；搜索起点复用样例与合法对照用例（1–6、10–13），不另建一份相同数据；这些用例同时进入 `demo-answer-cases.ts`（基线 `:42` 导入、`:93` 展开之后追加），错误用例 7–9 只走契约测试，不进长度守护。最宽与随机样本在测长度前逐条通过与保存路径相同的域校验（规则 36）。结构上界按渲染器实际引用的原文宽度计算（规则 35，金额宽度见上），与合法实测样本分列；中英 × 教学开关四种组合都 ≤ 1200，PR 贴最大长度与结构上界。
- 登记：`calculator-instructions.ts`（`:35` 导入、`:79` 映射之后）；`registry.ts`（`:94`、`:281` 之后）；演示分派 `infra/src/demo-ai-interpret.ts`（`:55`、`:160` 之后）；`docs/user/ai.md` 在末行之后加一行，范围总数按合并时 `git grep -c "kind: z.literal(" -- packages/core/src/contracts/ai-interpret.ts` 实测（基线 70；FG26-C 先合并则为 71）。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- 一个 `InterpretButton`，在结果区标题“投资性房地产”旁，`aria-label`“解读投资性房地产”（英文 “Interpret the investment property”），`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。
- 状态与 FAMA-52 相同：面板关闭时有字段错误（含 `years_exceed_life`）则 ✦ `blocked`；面板已打开时出现错误，✦ 仍可收起（点击或 Esc），收起后 `blocked`。
- **异步事件表**按 [S59 共用表](S59.md#计算器--共用状态与异步事件表fama-43fama-44) a–i 逐行验收：业务键 = 公司 + 各字段有效性 + 有效字段的规范值（金额为整数分、年限与年数为整数、公允价值为整数分数组），照 #938/#940 已确认的行为：字段有效性或规范值改变才使回答过时；在已有 a′ 行的测试中同时锁定：同值但变无效（n 由 `20` 改为 `20.00`：回答过时、旧结果隐藏，打开的面板仍可用 ✦ 收起，收起后才 `blocked`）与合法同值不变（FV_1 由 `1.5` 改为 `1.50`，或 C 加前导零，回答不过时），不另建测试文件；合法修改：FV_3 由 11,200,000.00 改为 7,000,000.00（累计比较变为 `fvLower`）；不合法修改：m 改为 21（`out_of_range`），另测 FV_1 改为 `1.234`（`invalid`）；第 i 行：有回答且面板打开时把 n 改为 2（`years_exceed_life`），✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回到 ✦ 且 `blocked`，改回后可用。
- **规则 24、26（状态改变操作）**：改 m 会增删公允价值格。用键盘实际执行并断言：①把 m 由 3 改为 5，新增两格为空且显示 `required`，前三格值不变，焦点仍在 m；②把 m 由 5 改为 2，第 3–5 格消失，前两格值不变；③Tab 顺序为 C、R、n、m、FV_1..FV_m。PR 正文逐项写“操作 → `path:line`”。
- **规则 28 布局**：390 px 下用用例 11（10 行、16 字符金额）实测；逐年表需横向滚动时用 `infra/test/support/ai-interpret-layout.ts` 的 `expectFrameClear`，并断言 `expectNoOverflow` 与金额不跨行。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `eb3c7f5` 计数 |
| --- | --- | --- | --- |
| P1 | `git grep -n -i -e "投资性房地产" -e "investment property" -e "investment-property" -e "investmentProperty" <rev> -- packages scripts docs` | 没有已有实现；新标识符未被占用 | 0 |
| P2 | `git grep -n -e "公允价值模式" -e "成本模式" <rev> -- packages docs/user` | 已有用法逐条分类（避免与 FA-15 等公允价值页混淆） | 开工时实测 |
| P3 | `git grep -n -e "toHaveLength(48)" -e "48 个" -e "48 条" -e "48 行" <rev> -- packages docs/user scripts` | 样例数 48 → 49，逐条分类 | 4（`demo-textbook.test.ts:158`、`teaching-samples.md:74`、`:76`、`ui-guide.md:185`） |
| P4 | `git grep -n -e "government-grant" <rev> -- packages/core/src/textbook/catalogue.ts packages/core/src/textbook/catalogue-fa.ts packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 末项锚点（基线：`catalogue.ts:88`、`catalogue-fa.ts:30`、`:199`、`demo-textbook.ts:95`、`routes.ts:73`、`lazy-pages.ts:144`、`navigation.ts:81`） | 7 |
| P5 | `git grep -n -e "FA-1 to FA-" -e "FA-26" <rev> -- packages/infra/test` | FA 走查标题与 FA-26 所在用例（基线 `textbook-walkthrough-fa-gui.slow.test.ts:95`） | 开工时实测 |

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateInvestmentProperty(" -e "investmentPropertyClaims(" <head> -- packages/web/src` 的命令与输出：页面结果所有者调用一次计算函数，`packages/web/src` 中 `investmentPropertyClaims(` 为 0 处。

## 冲突域

- **专属**：新页面 `web/src/investment-property/InvestmentProperty.tsx` 与 `investment-property-*`；`core/src/contracts/investment-property.ts`、`-calc.ts`、`-schema.ts`、`-claims.ts`；`core/src/application/investment-property.ts`；`ai-interpret-scopes/investment-property.ts`；演示 `infra/src/demo-ai-investment-property.ts`；样例 `fa27-investment-property.ts`、`fa27-investment-property-contrasts.ts`、`figures-fa27.ts`；D990 用例文件 `demo-answer-cases-investment-property.ts`。
- **教材共享面**（只本项改样例计数）：
  - 目录：`catalogue-fa.ts` 在 FA-26（`:199`）之后加 FA-27，导入在 `:30` 之后；路由联合类型在 `catalogue.ts:88` 之后追加；
  - 教材契约路由枚举在 `demo-textbook.ts:95` 之后追加 `/investment-property`；
  - `routes.ts:73`、`lazy-pages.ts:144` 之后各加一行；导航“总账与结账”组在政府补助（`navigation.ts:81`）之后加“投资性房地产”；`ui/labels.ts`（`:83`、`:197` 之后各加一键 `shell.investmentProperty`：“投资性房地产” / “Investment property”）；
  - FG26-A 在同一导航组 `/bank-reconciliation`（`navigation.ts:63`）之后加一项，标签与路由文件同样只追加：两者不改对方的行，后合并者 rebase；
  - FA 走查在 FA-26 之后打开 FA-27 并更新标题；单个慢测用例超过 60 s 按 D1134 拆分；
  - 样例数 48 → 49（`demo-textbook.test.ts:158`；`docs/user/teaching-samples.md:74` 之后加一条，`:76` 行数与 `:130` 之后的样例表各加一行；`docs/user/ui-guide.md:185` 之后加一行；`docs/user/ledger.md` 在 FA-26 节（`:234`）之后加 FA-27 节）。
- **共用（只追加）**：`ai-interpret.ts`、`registry.ts`、`calculator-instructions.ts`、`demo-ai-interpret.ts`、`demo-answer-cases.ts`、AUDIT-13 搜索登记、`scripts/test-shard-weights.json`、`docs/user/ai.md`、contracts 子路径三处登记（FG26-C 也追加 `bankStatement`）。
- **不改**：`web/src/ai-interpret/` 共用代码；已有页面；仓储、SQL、迁移。越界停下报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 样例与用例 2–6、10–13 逐分相等；随机输入下折旧合计 = 累计舍入平摊额、每年末累计差额 = FV_k − CA_k、单年差额在 −999,999,999.99 至 1,499,999,999.98 之间 | 纯函数单测 + 性质测试 |
| 2 | 论断两行按精确值判定；用例 1、2、4、6、10、11 的首个下降年度与下降年数正确；`fvLower` + `none` 不可达有断言 | 纯函数单测 |
| 3 | 字段规则与 `years_exceed_life`：用例 7–9 各一例；n 有错时 m 不报 `years_exceed_life`；有错误时结果区不显示旧结果 | 契约单测 + 组件测试 |
| 4 | 服务端重算与隐私：出站满足上节，`input` 恰为四键，不含逐年表；多键、少键、附带 `result` → 400、模型调用 0 次；页面接受的等价写法（前导零、`1.5`）出站也被接受 | HTTP 测试 |
| 5 | D990：搜索框架登记，五种可达论断组合 × 中英 × 教学开关都 ≤ 1200，对实际起点集合断言覆盖五种组合；样本先过域校验；PR 分列结构上界与合法实测最大长度 | 长度测试 + PR 正文 |
| 6 | 每个论断取值只在 `investmentPropertyClaims` 一处判定；每个取值的反例下，完整教学回答（中英）、Copilot 外发指令与页面文案三端只出现该取值的说法，不出现“不说”列与不允许的论断；三端都有标明中国《企业会计准则第3号》的模式转换固定说明（不归给 IAS 40）；`some` 文案不断言下降年度损益必低于成本模式（用例 6） | 演示测试 + 适配器测试 + 组件测试 |
| 7 | 异步事件表 a–i 每行一个组件测试，第 i 行点击与 Esc 各一个；a′ 行同时锁定 `20`→`20.00`（变无效即过时）与 `1.5`→`1.50`（合法同值不过时）；改 m 的三项键盘操作各一个测试；页面隐私文字与面板披露一致 | 组件测试 |
| 8 | FA-27 登记到教材目录，FA 走查打开 FA-27 并核对 500,000.00、8,500,000.00、2,700,000.00；全仓样例数 49；检索表 P3 分类附 PR | 慢测 + 教材契约测试 |
| 9 | 中英双语、红绿主题（下降格与负差额用强调色，字段错误为红色）、键盘（Tab 顺序见上，Enter 打开 ✦、Esc 关闭后焦点回到 ✦）；390 px 真实 Chrome 实测用例 11：无横向溢出，金额不跨行 | 真实浏览器慢测 |
| 10 | bundle：首屏 ≤ +130 B；新路由 ≤ 20,480 B；公司页 ≤ +128 B；面板 ≤ +450 B；其余 ±0；PR 附最终 head 的 Linux bundle 原始数据（规则 8），超出停下按规则 17 报 TL | bundle-measure + PR 正文 |
| 11 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 12 | 检索表 P1–P5 逐行回应；调用点清单；规则 32 的 HTTP 检索与本地运行摘要；本文用例的复算命令原样重跑（规则 34） | PR 正文 |
| 13 | 新增或拆分的测试文件设计目标 ≤ 10 s，按 D1179 有效样本判定 ≤ 15 s；PR 贴总耗时、各文件耗时与基线比值（规则 37） | PR 正文 |
| 14 | 独立 QA 在 Demo 窗口外、真实 Windows Chrome 走查样例与用例 4、6、7，读中英回答确认通顺、同义 | QA 回执 |
| 15 | [S65 DoD](S65.md) 逐条勾选；规则 14 不适用（10 行全部渲染），写明 | PR 正文 |

## 性能、可读性、R3

- 纯计算：至多 10 年，同步重算；解读请求服务端 < 50 ms（不含 AI）。
- **预算组成（规则 9）**：首屏 = 导航一项 + 路由登记 ≈ 110 B + 余量 20 B（S64 两个计算器实测 +87 B、+66 B）；新路由 = 计算 ≈ 1.2 KB、准则说明与教学文字（中英）≈ 5 KB、输入与可变公允价值格 ≈ 6 KB、逐年表 ≈ 2 KB、过时提示与隐私文字 ≈ 1 KB，余量约 5 KB；公司页 = 目录一行 ≈ 64 B + 余量 64 B；面板 ≈ 390 B + 余量 60 B。
- **可读性**：具名函数各 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出最长的三个文件与三个函数（D940）。
- R3：需要。迁移：无。

## 不在范围

模式转换的追溯调整与分录；自用房地产与投资性房地产之间的转换；减值；递延所得税；处置；按月计量；过账。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1183 | FAMA-54 设计：新增 FA-27 投资性房地产计算器 `/investment-property`（导航“总账与结账”组政府补助之后，目录追加在 FA-26 之后）。<br>① 输入成本、残值、年限（1–50）、比较年数（1–10，≤ 年限，超出为 `years_exceed_life`）与各年末公允价值；<br>② 成本模式按累计舍入直线折旧，公允价值模式不折旧、变动计入损益（FV_0 = 成本）；逐年列损益差额与累计差额，累计差额恒等于公允价值 − 成本模式账面价值；<br>③ 论断两行（累计比较 `fvHigher` / `fvLower` / `equal`，公允价值下降 `none` / `some`）在 contracts 子路径 `investment-property-claims.ts` 唯一判定，三端只读 `result.claims`；`fvLower` + `none` 不可达；按中国《企业会计准则第3号》的模式转换说明（满足条件可由成本转公允价值，不得反向；不归给 IAS 40）为三端固定说明；下降年度不断言损益必低于成本模式；业务键含字段有效性与规范值；<br>④ 新 ✦ 范围 `investmentProperty`，严格 schema 四键（公允价值为 1–10 项数组）、服务端重算、白名单出站不含逐年表；在 AUDIT-13 搜索框架登记，适用规则 35–37；<br>⑤ 预算：首屏 ≤ +130 B，新路由 ≤ 20,480 B，公司页 ≤ +128 B，面板 ≤ +450 B；<br>⑥ 模式转换分录、减值、所得税、处置不在本项 | 设计（PO 提议，TL 授权决定号） | 本文；D990；D1180；D1181；FAMA-52（D1173） |