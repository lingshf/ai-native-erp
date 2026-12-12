# FAMA-52 与资产相关的政府补助：总额法与净额法（FA-26）

- S64 第 ② 项（[S64](S64.md#有序-backlogd1171)），设计决定 D1173（PO 提议，待评审）。
- 基线：main `56e9ac8`。与 [FAMA-53](FAMA-53-sales-mix-cvp.md) 同碰教材共享面（都只追加），无合并顺序；后合并者 rebase 并把样例数、范围数各 +1（见“冲突域”）。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）；开工与 rebase 时都重核，不符时停下报 PO。
- 只计算，不过账，不加迁移（D685）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- **AUDIT-13 前置**：`56e9ac8` 上没有 AUDIT-13 的搜索框架（#929 未合并）。本任务可立即开工，但验收 5 的搜索登记只能在 #929 合并、本分支 rebase 后完成；#929 合并前不请求合并（[S64 共用文件规则 3](S64.md#有序-backlogd1171)）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-52-government-grants.md` @ `<main 上的提交>`”（规则 22）。

## 来由

CPA《会计》“政府补助”章与 IAS 20 都允许与资产相关的政府补助用两种方法列报：

- **总额法**：补助先确认为递延收益，在资产使用寿命内按折旧进度分期转入损益（其他收益）；资产按原价折旧；
- **净额法**：补助冲减资产账面价值，按冲减后的金额折旧。

学员的难点：按精确金额，两种方法**每年对利润的影响相同**（折旧 − 摊销 = 净额法折旧），只是利润表与资产负债表的列报不同；补助以“应折旧金额”为上限，补助覆盖全部应折旧金额时净额法下不再计提折旧；按分舍入时两种方法个别年度可差一两分，总额法个别年度的净影响甚至可为 −0.01 元，但合计永远相等。

仓内没有这一页：检索表 G1（`政府补助` / `government grant`）在 `56e9ac8` 上 `packages` 内 0 行。

先例：页面结构、严格 schema、contracts 层判定函数与子路径全部照 [FAMA-51](FAMA-51-high-low.md)（`core/src/contracts/high-low*.ts`，三处登记为 `core/package.json:98–100`、`scripts/check-boundaries-data.mjs:152–154` 与 `:248–250`、`core/test/package-exports.test.ts:101–103`）。

## 设计

### 口径（页面固定说明）

- 一项固定资产、一笔与资产相关的补助，资产取得当年年初即开始折旧、按年直线法；补助在资产取得时一次收到。
- 总额法：年折旧按应折旧金额（原价 − 预计净残值）平摊，递延收益按补助金额以**同一年限、同一进度**平摊。净额法：年折旧按（应折旧金额 − 补助）平摊。
- 每年金额用**累计舍入**：第 k 年 = round(k·X / n) − round((k − 1)·X / n)（X 为要平摊的金额，四舍五入远离零），各年合计恰为 X，不另设“尾差调到最后一年”。
- 补助不超过应折旧金额（教材口径：残值部分不由补助冲减）。

### 输入

| 字段 | 范围 | 错误码 |
| --- | --- | --- |
| 资产原价 C | 0.01–999,999,999.99，最多两位小数 | `required`、`invalid`、`out_of_range` |
| 预计净残值 R | 0.00 ≤ R < C | `required`、`invalid`、`out_of_range`（R ≥ C 为 `out_of_range`） |
| 使用年限 n | 整数 1–50 | `required`、`invalid`、`out_of_range` |
| 补助金额 G | 0.01 ≤ G ≤ C − R | `required`、`invalid`、`out_of_range`；G > C − R 为 `grant_exceeds`（字段错误，挂在 G 上） |

- 字段各自合法后才判断 `grant_exceeds`；R 有错时 G 不报 `grant_exceeds`。

### 计算（整数分，BigInt；D11）

| 项目 | 公式 | 展示 |
| --- | --- | --- |
| 总额法第 k 年折旧 Dg_k | 累计舍入平摊 C − R | 元，到分 |
| 第 k 年递延收益摊销 r_k | 累计舍入平摊 G | 同上 |
| 总额法第 k 年净影响 | Dg_k − r_k | 同上 |
| 净额法第 k 年折旧 Dn_k | 累计舍入平摊 C − R − G | 同上 |
| 第 k 年差额 | (Dg_k − r_k) − Dn_k | 同上；可为负 |
| 合计行 | 各列之和 | 两种方法合计恰好相等，差额合计恒为 0.00 |

- **差额上界**：令 e_k = round(k(C−R)/n) − round(kG/n) − round(k(C−R−G)/n)，则 |e_k| ≤ 1 分，第 k 年差额 = e_k − e_{k−1}，故差额绝对值 ≤ 2 分。PO 以 20,000 组种子随机输入复算，最大为 2 分（本文 PR 描述）。
- **总额法净影响可为 −0.01 元**：累计舍入下每年平摊额为 ⌊x⌋ 或 ⌊x⌋ + 1 分（x 为每年精确额），而 C − R ≥ G，故 Dg_k ≥ ⌊(C−R)/n⌋ ≥ ⌊G/n⌋ ≥ r_k − 1 分，即 Dg_k − r_k ≥ −0.01；净额法折旧 Dn_k ≥ 0 恒成立。负的净影响只来自舍入，不表示补助使利润高于不补助。PO 以两组各 20,000 组种子随机输入复算（本文 PR 描述）：大额输入未出现负值；原价 ≤ 1.00 元的小额输入最小为 −0.01，净额法无负值。大额输入同样可能出现负值：用例 10（最宽输入）第 26 年总额法折旧 19,999,999.99、摊销 20,000,000.00，净影响 −0.01，同年净额法折旧 0.00，是 50 年中唯一的负值年；用例 10 与 12 锁定。
- 逐年表最多 50 行，全部渲染（不虚拟化）；列：年度、总额法折旧、递延收益摊销、总额法净影响、净额法折旧、差额。

### 样例 FA-26

某企业年初购入环保设备，原价 1,200,000.00，预计净残值 0，使用 10 年，直线法；同时收到与该设备相关的政府补助 600,000.00（自编，仿教材例题；参考 CPA《会计》政府补助章、IAS 20）。

结果：总额法每年折旧 **120,000.00**，递延收益摊销 **60,000.00**，净影响 60,000.00；净额法每年折旧 **60,000.00**；两种方法每年计入损益的金额相同，10 年合计都是 600,000.00。

### 对照用例（每例只改所写字段，其余同样例；PO 在本文 PR 描述中贴出精确分数复算脚本与输出，规则 34）

| # | 改动 | 结果（第 1 年：总额法折旧 / 摊销 / 净额法折旧） | 体现的论断 |
| --- | --- | --- | --- |
| 1 | 样例 | 120,000.00 / 60,000.00 / 60,000.00；合计 1,200,000.00 / 600,000.00 / 600,000.00 | 影响 `sameEveryYear`；覆盖 `partial` |
| 2 | R = 200,000.00 | 100,000.00 / 60,000.00 / 40,000.00 | `sameEveryYear`；`partial` |
| 3 | R = 200,000.00，G = 1,000,000.00 | 100,000.00 / 100,000.00 / **0.00**；净额法合计 0.00 | `sameEveryYear`；覆盖 `full` |
| 4 | C = 500,000.00，G = 200,000.00，n = 1 | 500,000.00 / 200,000.00 / 300,000.00 | `sameEveryYear`；`partial` |
| 5 | C = 250,000.00，G = 100,000.00，n = 7 | 35,714.29 / 14,285.71 / 21,428.57；总额法净影响 21,428.58；7 年差额依次 +0.01、−0.01、+0.01、**−0.02**、+0.01、−0.01、+0.01；合计都是 150,000.00 | 影响 `roundingOnly`（第 1 年起 7 年） |
| 6 | C = 1,000,000.00，G = 20,000.00，n = 3 | 333,333.33 / 6,666.67 / 326,666.67；总额法净影响 326,666.66；差额 −0.01、**+0.02**、−0.01 | `roundingOnly`（第 1 年起 3 年） |
| 7 | R = 200,000.00，G = 1,000,000.01 | 错误 `grant_exceeds` | — |
| 8 | R = 1,200,000.00 | 错误 `out_of_range`（R ≥ C）；G 不报 `grant_exceeds` | — |
| 9 | n = 0；n = 51；n = 2.5 | `out_of_range`、`out_of_range`、`invalid` | — |
| 10 | 最宽：C = 999,999,999.99，G = 999,999,999.98，n = 50 | 20,000,000.00 / 20,000,000.00 / 0.00；合计 999,999,999.99 / 999,999,999.98 / 0.01；差额只在第 13、25、26、38 年非零，依次 +0.01、−0.01、−0.01、+0.01；第 26 年总额法折旧 19,999,999.99、摊销 20,000,000.00、总额法净影响 **−0.01**、净额法折旧 0.00（唯一负值年） | `roundingOnly`（第 13 年起 4 年）；总额法负净影响 `rounding`（第 26 年起 1 年）；D990 最宽输入 |
| 11 | C = 999,999,999.99，G = 0.01，n = 3 | 333,333,333.33 / 0.00 / 333,333,333.33 | `sameEveryYear`（补助 1 分也按进度摊） |
| 12 | C = 0.02，G = 0.01，n = 3 | 0.01 / 0.00 / 0.00；三年总额法折旧 0.01、0.00、0.01，摊销 0.00、0.01、0.00，总额法净影响 0.01、**−0.01**、0.01；净额法折旧 0.00、0.01、0.00；差额 +0.01、**−0.02**、+0.01；合计 0.02 / 0.01 / 0.01 | `roundingOnly`（第 1 年起 3 年）；总额法负净影响 `rounding`（第 2 年起 1 年） |

- 用例 11 的摊销逐年为 0.00、0.01、0.00，净额法折旧逐年为 333,333,333.33、333,333,333.32、333,333,333.33，与总额法净影响逐年相等（PO 复算，见本文 PR 描述）。
- `full` 时 G = C − R，递延收益与总额法折旧按同一金额、同一进度平摊，逐年相等，净额法折旧全为 0，故 `full` 必为 `sameEveryYear` 且总额法负净影响为 `none`；`roundingOnly` + `full` 不可达，单测断言。
- 总额法负净影响为 `rounding` 时，当年总额法净影响 −0.01 而净额法折旧 ≥ 0，差额必非零，故 `rounding` 必与 `roundingOnly` 同现；`sameEveryYear` + `rounding` 不可达，单测断言。

### 论断清单（规则 23、27、31）

| 论断 | 取值 | 由精确事实判定 | 页面文案位置 | 正例 / 反例 |
| --- | --- | --- | --- | --- |
| 损益影响 | `sameEveryYear` / `roundingOnly` | 各年差额全为 0 → `sameEveryYear`；否则 `roundingOnly`，并给出首个非零年度与非零年数 | 逐年表下说明 | 用例 1 与 5 |
| 覆盖 | `partial` / `full` | G = C − R → `full` | 同上 | 用例 1 与 3 |
| 总额法负净影响 | `none` / `rounding` | 有某年 Dg_k − r_k < 0 → `rounding`，并给出首个负值年度与负值年数 | 同上；负值格用强调色 | 用例 5 与 10、12 |

三端措辞（中文；英文同义，演示与出站同取）：

| 取值 | 说 | 不说 |
| --- | --- | --- |
| `sameEveryYear` | “两种方法每年计入损益的金额相同，只是列报不同：总额法分列折旧与其他收益，净额法只列较少的折旧” | “净额法利润更高”“总额法利润更低” |
| `roundingOnly` | “两种方法合计相同；按分舍入，第 {k} 年起有 {m} 年相差，每年不超过 0.02 元” | “两种方法每年相同”“净额法利润更高” |
| `partial` | “净额法按扣除补助后的 {C−R−G} 计提折旧” | “不再计提折旧” |
| `full` | “补助覆盖全部应折旧金额，净额法下各年折旧为 0.00，资产只剩残值 {R}” | “资产账面为 0”（R > 0 时） |
| 负净影响 `rounding` | “按分舍入，总额法第 {k} 年起有 {m} 年摊销比折旧多 0.01 元，当年净影响为 −0.01 元；这是舍入造成的，同年净额法折旧不为负，合计仍与净额法相同” | “补助使利润增加”“总额法当年有净收益是因为补助” |
| 负净影响 `none` | 不提 | “净影响为负” |

- **不允许的论断**：“哪种方法利润更高”“补助是收入应一次计入当期”“净额法减少了资产，所以总资产收益率更高”（不比较比率）。用例 1、3、5 的完整回答都不出现。
- **单一判定**：`governmentGrantClaims` 放在 contracts 层新子路径 `core/src/contracts/government-grant-claims.ts`；计算函数（`government-grant-calc.ts`）返回前**调用一次**，把 `{ effect, coverage, firstDifferentYear, differentYears, grossNegative, firstNegativeYear, negativeYears }` 放进结果的 `claims`；页面、服务端、演示回答与 Copilot `claims?(context)` 都只读 `result.claims`（照 FAMA-51 的“唯一计算点与流向”）。
- 新子路径三处登记：`core/package.json` 在 `:100` 之后、`scripts/check-boundaries-data.mjs` 在 `:154` 与 `:250` 之后、`core/test/package-exports.test.ts` 在 `:103` 之后（按合并时的末尾）。
- 回答顺序：样例的方法口径 → 第 1 年两法 → 合计 → 损益影响 → 负净影响（`rounding` 时）→ 覆盖 → 教学原则段（两法列报不同；按精确金额每年对利润的影响相同，按分舍入后个别年度可差几分，合计相同）。

### 结果 JSON 与 ✦ `governmentGrant`

- 新范围 `governmentGrant`（`core/src/contracts/ai-interpret.ts` 在合并时最后一个 `kind: z.literal(` 条目之后追加；基线上为 `:229` `highLow` 之后的末项），请求 `{ kind, input }`，服务端用同一纯函数重算。
- **线上 `input`**：`core/src/contracts/government-grant-schema.ts`，`z.strictObject`：`cost`、`residual`、`life`、`grant` 四键，金额为十进制文本（≤ 20 字符），年限为整数文本；schema 内跑页面同一套字段规则与 `grant_exceeds`；任何错误、多键、少键或附带 `result` → 400，不调用模型。
- AI 上下文 = `{ scope, teaching, language, input, result }`；`result` 白名单：`firstYear`（`{ grossDepreciation, release, grossNet, netDepreciation }`）、`totals`（同四键）、`years`（年数）、`claims`（恰为七键）。**不发送逐年表**（50 行会占满上下文；论断已带首个差异年度与年数）。
- 隐私断言照 FAMA-51：两个适配器的记录端口，顶层五键、`input` 四键、`result` 白名单、序列化串不含 `"status"` 与任何未舍入值；附带 `result` 或多余键返回 400，模型调用 0 次。
- **D990（规则 33）**：在 AUDIT-13 搜索框架登记 `governmentGrant`（由输入重算的计算器范围），论断保留为 `effect` × `coverage` × 负净影响的四种可达组合（`sameEveryYear`+`partial`+`none`、`sameEveryYear`+`full`+`none`、`roundingOnly`+`partial`+`none`、`roundingOnly`+`partial`+`rounding`；其余不可达，见对照用例下的说明）；搜索起点复用样例与合法对照用例（1–6、10–12），不另建一份相同数据；样例与合法对照用例进入 `demo-ai-answer-limit.test.ts`，错误用例 7–9 只走契约测试，不进长度守护（基线 `:40` 导入、`:88` 用例表之后追加）；中英 × 教学开关四种组合都 ≤ 1200，PR 正文贴最大长度与结构上界（金额位置最大渲染 14 字符、年度 2、年数 2）。
- 登记：`calculator-instructions.ts`（`:33` 导入、`:75` 映射之后）；`registry.ts`（`:92`、`:277` 之后）；演示分派 `infra/src/demo-ai-interpret.ts`（`:53`、`:156` 之后）；`docs/user/ai.md` 在末行之后加一行，范围总数按合并时 `grep -c 'kind: z.literal('` 实测（基线 68）。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- 一个 `InterpretButton`，在结果区标题“政府补助”旁，`aria-label`“解读政府补助”（英文 “Interpret the government grant”），`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。
- 状态与 FAMA-51 相同：面板关闭时有字段错误（含 `grant_exceeds`）则 ✦ `blocked`；面板已打开时出现错误，✦ 仍可收起（点击或 Esc），收起后 `blocked`。
- **异步事件表**按 [S59 共用表](S59.md#计算器--共用状态与异步事件表fama-43fama-44) a–i 逐行验收：业务键 = 公司 + 规范化输入（金额为分、年限为整数）；合法修改：n 由 10 改为 7（结果变化）；不合法修改：G 改为 1,200,000.01（`grant_exceeds`），另测 C 改为 `1.234`（`invalid`）；第 i 行：有回答且面板打开时把 G 改为 1,200,000.01，✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回到 ✦ 且 `blocked`，改回后可用。
- **规则 24、26**：本页没有增删行等状态改变操作（四个固定字段）；PR 写明“不适用”。载入 FA-26 按钮按 FAMA-51 同款测试焦点。
- **规则 28 布局**：390 px 下用用例 10（50 行、14 字符金额）实测；逐年表需横向滚动时用 `infra/test/support/ai-interpret-layout.ts` 的 `expectFrameClear`，并断言 `expectNoOverflow` 与金额不跨行。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `56e9ac8` 计数 |
| --- | --- | --- | --- |
| G1 | `git grep -n -i -e "政府补助" -e "government grant" -e "government-grant" <rev> -- packages` | 没有已有实现 | 0 |
| G2 | `git grep -n -i -e "governmentGrant" -e "递延收益" <rev> -- packages scripts docs` | 新标识符未被占用；“递延收益”已有用法逐条分类 | 开工时实测 |
| G3 | `git grep -n -e "toHaveLength(46)" -e "46 个" -e "46 条" -e "46 行" <rev> -- packages docs/user scripts` | 样例数 46 → 47（或 48，见冲突域），逐条分类 | 开工时实测，分类附 PR |
| G4 | `git grep -n -e "high-low" <rev> -- packages/core/src/textbook/catalogue.ts packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 末项锚点（基线：`catalogue.ts:84`、`demo-textbook.ts:91`、`routes.ts:71`、`lazy-pages.ts:142`、`navigation.ts:111`） | 5 |
| G5 | `git grep -n -e "FA-1 to FA-" <rev> -- packages/infra/test` | FA 走查标题 | 开工时实测 |

### 调用点（规则 30）

PR 正文附 `git grep -n -e "governmentGrant(" -e "governmentGrantClaims(" <head> -- packages/web/src` 的命令与输出：页面结果所有者调用一次计算函数，`packages/web/src` 中 `governmentGrantClaims(` 为 0 处。

## 冲突域

- **专属**：新页面 `web/src/government-grant/GovernmentGrant.tsx` 与 `government-grant-*`；`core/src/contracts/government-grant.ts`、`-calc.ts`、`-schema.ts`、`-claims.ts`；`core/src/application/government-grant.ts`；`ai-interpret-scopes/government-grant.ts`；演示 `infra/src/demo-ai-government-grant.ts`；样例 `fa26-government-grant.ts`、`fa26-government-grant-contrasts.ts`、`figures-fa26.ts`；D990 用例文件 `demo-answer-cases-government-grant.ts`。
- **教材共享面**（与 FAMA-53 都只追加，后合并者 rebase）：
  - 目录顺序：按合并先后追加到末尾（基线末项 MA-21，`catalogue.ts:154`）；路由联合类型在末项之后追加（基线 `:84`）；`catalogue-fa.ts` 在 FA-25 条目（`:196`）之后加 FA-26；
  - 教材契约路由枚举在末项之后追加 `/government-grants`（基线 `demo-textbook.ts:91`）；
  - `routes.ts`、`lazy-pages.ts` 末项之后各加一行；导航“总账与结账”组在借款费用（`navigation.ts:80`）之后加“政府补助”；`ui/labels.ts`（`:81`、`:193` 附近各加一键）；
  - FA 走查在 FA-25 之后打开 FA-26 并更新标题；超过 60 s 按 D1134 拆分；
  - 样例数：先合并者 46 → 47，后合并者 47 → 48（`demo-textbook.test.ts:156`、`docs/user/teaching-samples.md:71` 之后加一条与样例表一行、`docs/user/ui-guide.md:183` 之后加一行）。
- **共用（只追加）**：`ai-interpret.ts`、`registry.ts`、`calculator-instructions.ts`、`demo-ai-interpret.ts`、`demo-ai-answer-limit.test.ts`、AUDIT-13 搜索登记、`scripts/test-shard-weights.json`、`docs/user/ai.md`、contracts 子路径三处登记。
- **不改**：`web/src/ai-interpret/` 共用代码；已有页面；仓储、SQL、迁移。越界停下报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 样例与用例 2–12 逐分相等；随机输入（含原价 ≤ 1.00 元的小额输入）下各列合计 = 平摊金额、两法合计相等、每年差额绝对值 ≤ 0.02、总额法净影响 ≥ −0.01、净额法折旧 ≥ 0 | 纯函数单测 + 性质测试 |
| 2 | 论断三行按精确值判定；用例 5、6、10、12 的首个差异年度与年数、用例 10、12 的首个负值年度与年数正确；不可达组合有断言 | 纯函数单测 |
| 3 | 字段规则与 `grant_exceeds`：用例 7–9 与 C 三位小数各一例；有错误时结果区不显示旧结果 | 契约单测 + 组件测试 |
| 4 | 服务端重算与隐私：出站满足上节，`input` 恰为四键，不含逐年表；多键、少键、附带 `result` → 400、模型调用 0 次 | HTTP 测试 |
| 5 | D990（#929 合并并 rebase 后）：搜索框架登记，四种可达论断组合 × 中英 × 教学开关都 ≤ 1200，对实际起点集合断言覆盖四种组合；PR 贴最大长度与结构上界 | 长度测试 + PR 正文 |
| 6 | 每个论断取值只在 `governmentGrantClaims` 一处判定；每个取值的反例下，完整教学回答（中英）、Copilot 外发指令与页面文案三端只出现该取值的说法，不出现“不说”列与不允许的论断 | 演示测试 + 适配器测试 + 组件测试 |
| 7 | 异步事件表 a–i 每行一个组件测试，第 i 行点击与 Esc 各一个；页面隐私文字与面板披露一致 | 组件测试 |
| 8 | FA-26 登记到教材目录（末尾），FA 走查打开 FA-26 并核对 120,000.00、60,000.00、60,000.00；全仓样例数与合并顺序一致；检索表 G3 分类附 PR | 慢测 + 教材契约测试 |
| 9 | 中英双语、红绿主题（`roundingOnly` 的差额列非零格用强调色，字段错误为红色）、键盘（Tab 遍历四个输入，Enter 打开 ✦、Esc 关闭后焦点回到 ✦）；390 px 真实 Chrome 实测用例 10：无横向溢出，金额不跨行 | 真实浏览器慢测 |
| 10 | bundle：首屏 ≤ +130 B；新路由 ≤ 20,480 B；公司页 ≤ +128 B；面板 ≤ +450 B；其余 ±0；PR 附最终 head 的 Linux bundle 原始数据（规则 8），超出停下按规则 17 报 TL | bundle-measure + PR 正文 |
| 11 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 12 | 检索表 G1–G5 逐行回应；调用点清单；规则 32 的 HTTP 检索与本地运行摘要 | PR 正文 |
| 13 | 独立 QA 在 Demo 窗口外、真实 Windows Chrome 走查样例与用例 3、5、7，读中英回答确认通顺、同义 | QA 回执 |
| 14 | [S64 DoD](S64.md#dod开发任务书共用逐条勾选后才能请求合并) 逐条勾选；规则 14、24、26 不适用，写明理由 | PR 正文 |

## 性能、可读性、R3

- 纯计算：至多 50 年 × 3 次平摊，同步重算；解读请求服务端 < 50 ms（不含 AI）。
- **预算组成（规则 9）**：首屏 = 导航一项 + 路由登记 ≈ 110 B + 余量 20 B；新路由 = 计算 ≈ 1.2 KB、准则说明与教学文字（中英）≈ 5 KB、四个输入与逐年表 ≈ 5 KB、过时提示与隐私文字 ≈ 1 KB，余量约 8 KB；公司页 = 目录一行 ≈ 64 B + 余量 64 B；面板 ≈ 390 B + 余量 60 B。
- **可读性**：具名函数各 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出最长的三个文件与三个函数（D940）。
- R3：需要。迁移：无。

## 不在范围

与收益相关的补助；补助退回；资产中途处置；加速折旧与按月折旧；资产负债表列报对比表；过账。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1173 | FAMA-52 设计：新增 FA-26 与资产相关的政府补助计算器 `/government-grants`（导航“总账与结账”组借款费用之后，目录按合并先后追加到末尾）。<br>① 输入原价、残值、年限（1–50）、补助（≤ 原价 − 残值，超出为 `grant_exceeds`）；<br>② 总额法（原价折旧 + 递延收益同进度摊销）与净额法（扣补助后折旧）逐年对照，各列用累计舍入平摊，合计恰好相等，每年差额绝对值 ≤ 0.02 元；舍入可使总额法某年净影响为 −0.01 元，三端说明是舍入；<br>③ 论断三行（损益影响 `sameEveryYear` / `roundingOnly`，覆盖 `partial` / `full`，总额法负净影响 `none` / `rounding`）在 contracts 子路径 `government-grant-claims.ts` 唯一判定，三端只读 `result.claims`；<br>④ 新 ✦ 范围 `governmentGrant`，严格 schema 四键、服务端重算、白名单出站不含逐年表；在 AUDIT-13 搜索框架登记（#929 合并并 rebase 后完成，之前不请求合并）；<br>⑤ 预算：首屏 ≤ +130 B，新路由 ≤ 20,480 B，公司页 ≤ +128 B，面板 ≤ +450 B；<br>⑥ 与收益相关的补助、退回、处置不在本项 | 设计（PO 提议） | 本文；D990；D1171；FAMA-51（D1166） |
