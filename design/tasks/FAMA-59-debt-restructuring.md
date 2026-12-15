# FAMA-59 债务重组（FA-30）

- S69 第 2 个开发位（[S69](S69.md)，D1224 ②）。设计决定 D1225（PO 提议，TL 授权决定号）。
- 基线：main `7d7f2ad`。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）。开工与 rebase 时都要重核，不符时停下报 PO。
- 只计算，不过账，不加迁移（D685）。分录只是预览。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 DoD 项。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-59-debt-restructuring.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮用统一措辞“载入教学样例 FA-30” / “Load teaching sample FA-30”。
- **结构照 [FAMA-58](FAMA-58-share-based-payment.md)**（FA-29，D1217/D1219），下文只写本项不同之处；未写的做法（字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式）一律照 FAMA-58 对应小节。

## 来由

债务重组是 CAS 12《债务重组》（2019 年修订）的内容，CPA《会计》与中级《中级会计实务》都单独成章。2019 年修订改变了双方的计量，是考试与教学的重点：

- **债权人**受让资产或权益投资，按**放弃债权的公允价值**加相关税费计量初始成本；放弃债权的公允价值与账面价值的差额计入**投资收益**。
- **债务人**以资产清偿时，债务账面价值与转让资产账面价值的差额计入**其他收益—债务重组收益**；债务转为权益工具时，权益工具按**公允价值**确认，差额计入**投资收益**。

**学员的难点**：
- **双方不对称**：债权人的损失不等于债务人的收益（样例中债权人损失 40,000.00，债务人收益 300,000.00）。
- **坏账准备决定债权人的方向**：放弃债权的账面价值是余额减坏账准备；准备多提时债权人反而确认收益。
- **2019 年前后口径不同**：旧准则下债权人按受让资产的公允价值计量、债务人的利得进营业外收入并拆分资产转让损益，修订后都不再这样处理。
- **转为权益**：股本按面值，溢价是公允价值与面值之差，债务人的损益是债务账面价值与公允价值之差。

**现状缺口**：

- 检索表 P1 在 `7d7f2ad` 上为 **0 行**：`债务重组`、`debt restructuring`、`debtRestructuring`、`debt-restructuring` 都没有出现在 `packages`、`scripts`、`docs` 中。
- “负债与权益”子组现有租赁负债、预计负债、利润分配、每股收益与股份支付（`packages/web/src/app/navigation.ts:97–103`）。
- 坏账准备（FA-7）只计提准备，不处理以资产或股份清偿债权。

**先例**：FAMA-58（FA-29，财务会计组的上一个计算器，D1217/D1219）。实现的文件拆分照它（`git ls-tree -r --name-only 7d7f2ad` 中含 `share-based-payment` 的 39 个文件），子路径的三处登记在基线上的末项都是 FAMA-58：
- `core/package.json:141–143`；
- `scripts/check-boundaries-data.mjs:185–187` 与 `:312–314`；
- `core/test/package-exports.test.ts:144–146`。

## 设计

### 口径（页面固定说明）

- **范围**：一笔应收账款 / 应付账款，以**一种**方式全部清偿：
  - `asset`：债务人以库存商品清偿；
  - `equity`：债务转为债务人的股份，债权人取得的投资作为长期股权投资（对联营企业）核算。
- **同一笔交易的两方**：页面同时显示债权人与债务人的处理。债权的公允价值 F 与债务人股份的公允价值 N × S 分别输入，本页不要求二者相等（固定说明写明“实务中二者通常相等；本页分别输入，便于对比”）。
- **债权人**：
  - 放弃债权的账面价值 = B − A；
  - 受让资产或投资的初始成本 = F + T；
  - 投资收益 = F − (B − A)（正为贷方收益，负为借方损失）。
- **债务人**（债务的账面价值 = B，债务人一方没有坏账准备）：
  - `asset`：其他收益—债务重组收益 = B − K；
  - `equity`：权益工具公允价值 E = N × S；股本 = N × P；资本公积—股本溢价 = N × (S − P)；投资收益 = B − E。
- 固定说明写明：不含增值税；只计算，分录只是预览。

### 输入

金额以元输入，最多两位小数；内部按分（整数）计算。股数是整数。

| 字段 | 键 | 方式 | 范围 | 错误码 |
| --- | --- | --- | --- | --- |
| 清偿方式 | `method` | 两者 | `asset` / `equity`（单选，默认 `asset`） | — |
| 应收账款账面余额 B | `balance` | 两者 | 0.01–999,999,999.99 | `required`、`invalid`、`out_of_range` |
| 已计提坏账准备 A | `allowance` | 两者 | 0.00–999,999,999.99 | 同上，另有 `allowance_over_balance` |
| 放弃债权的公允价值 F | `fairValue` | 两者 | 0.01–999,999,999.99 | 同上，另有 `fair_value_over_balance` |
| 债权人支付的相关税费 T | `fees` | 两者 | 0.00–99,999,999.99 | 同上 |
| 债务人库存商品账面价值 K | `inventoryCarrying` | `asset` | 0.01–999,999,999.99 | 同上 |
| 转股股数 N | `shares` | `equity` | 1–1,000,000,000（整数） | 同上 |
| 每股面值 P | `parValue` | `equity` | 0.01–100.00 | 同上，另有 `premium_negative` |
| 每股公允价值 S | `sharePrice` | `equity` | 0.01–99,999.99 | 同上 |

- **方式切换**：只显示当前方式的字段组；另一方式的字段保留页面内的值，但不判错、不进入计算与出站请求。
- **必填、规范化与 20 字符**：照 FAMA-58（去首尾空白后为空 → `required`；超过 20 字符 → `invalid`；页面与 schema 同一函数）。
- **跨字段错误**（只在涉及的字段都单独合法时判定；改任一涉及字段都重判）：

  | 错误码 | 条件 | 挂在 | 中文 |
  | --- | --- | --- | --- |
  | `allowance_over_balance` | A > B | A | “坏账准备不能超过账面余额” |
  | `fair_value_over_balance` | F > B | F | “债权公允价值不能超过账面余额” |
  | `premium_negative` | `equity` 且 S < P | P | “每股公允价值低于面值，不在本页范围” |

  例如 B 1,000,000、F 860,000 时把 B 改为 800,000 → F 挂 `fair_value_over_balance`；改回 → 错误消失。

### 计算（整数，BigInt；D11）

全部是分的加减与“分 × 整数”，**没有除法，不舍入**。E = N × S 以分计可达约 10¹⁷，超过 2⁵³，**必须用 BigInt**。

| 步 | 公式 |
| --- | --- |
| 1 | 账面价值 = B − A；成本 = F + T；债权人投资收益 = F − (B − A) |
| 2 `asset` | 债务人收益 = B − K |
| 2 `equity` | E = N × S；股本 = N × P；溢价 = E − 股本；债务人收益 = B − E |

- **分录预览**（金额为 0 的行不显示，正负决定借贷方向）：
  - 债权人：借 库存商品 / 长期股权投资（成本），借 坏账准备 A，借或贷 投资收益，贷 应收账款 B，贷 银行存款 T；
  - 债务人 `asset`：借 应付账款 B，贷 库存商品 K，贷或借 其他收益—债务重组收益；
  - 债务人 `equity`：借 应付账款 B，贷 股本，贷 资本公积—股本溢价，贷或借 投资收益。
- **借贷平衡**（性质测试）：债权人 成本 + A + 损失 = B + T + 收益；债务人两方式各自借贷相等。
- **宽度**（规则 35 的事实输入，开发者须按渲染器重算）：金额最宽 22 字符，为用例 w1 的债务人损益 −99,999,989,999,999.99；最宽正数 21 字符，为 w1 的股本溢价 99,999,980,000,000.00；股数最宽 13 字符（1,000,000,000）。

### 样例 FA-30（PO 自编）

甲公司应收乙公司货款 1,000,000 元，已计提坏账准备 100,000 元。双方协议，乙公司以一批库存商品抵偿全部债务。该债权的公允价值为 860,000 元；甲公司为取得存货支付运杂费 10,000 元；乙公司库存商品的账面价值为 700,000 元（未计提跌价准备）。不考虑增值税。

| 字段 | 值 |
| --- | --- |
| 方式 | `asset` |
| B / A / F / T | 1,000,000.00 / 100,000.00 / 860,000.00 / 10,000.00 |
| K | 700,000.00 |

| 方 | 分录 |
| --- | --- |
| 甲（债权人） | 借 库存商品 **870,000.00**；借 坏账准备 100,000.00；借 投资收益 **40,000.00**；贷 应收账款 1,000,000.00；贷 银行存款 10,000.00 |
| 乙（债务人） | 借 应付账款 1,000,000.00；贷 库存商品 700,000.00；贷 其他收益—债务重组收益 **300,000.00** |
| 论断 | `creditor: loss`、`debtor: gain` |

### 对照用例

未写的字段同样例。

| 用例 | 改动 | 结果 | 论断 |
| --- | --- | --- | --- |
| a | 方式 `equity`；N 200,000，P 1.00，S 4.30 | 长期股权投资 870,000.00；债权人损失 40,000.00；E 860,000.00；股本 200,000.00；溢价 660,000.00；债务人投资收益 **140,000.00** | `loss`、`gain`（**核心教学点：转为权益**） |
| b | A 160,000 | 账面价值 840,000.00；债权人**收益** 20,000.00 | `gain`、`gain`（准备多提时债权人确认收益） |
| c | A 140,000 | 债权人投资收益 0，分录无该行 | `none`、`gain` |
| d | K 1,000,000 | 债务人收益 0，分录无该行 | `loss`、`none` |
| e | K 1,050,000 | 债务人**借记**其他收益 50,000.00 | `loss`、`loss` |
| f | 同 a，S 5.30 | E 1,060,000.00；溢价 860,000.00；债务人投资损失 60,000.00 | `loss`、`loss` |
| g | 同 a，S 5.00 | E 1,000,000.00；溢价 800,000.00；债务人损益 0 | `loss`、`none` |
| h | T 0 | 成本 860,000.00；债权人分录无银行存款行 | `loss`、`gain` |
| i | A 0 | 债权人损失 **140,000.00**，分录无坏账准备行 | `loss`、`gain` |
| w1 | `equity`；B 0.01，A 0，F 0.01，T 99,999,999.99，N 1,000,000,000，P 0.01，S 99,999.99 | 成本 100,000,000.00；股本 10,000,000.00；溢价 **99,999,980,000,000.00**；债务人 **−99,999,989,999,999.99** | `none`、`loss`（最宽；BigInt） |
| w2 | `asset`；B = A = F = 999,999,999.99，T 99,999,999.99，K 0.01 | 成本 1,099,999,999.98；债权人收益 999,999,999.99；债务人收益 999,999,999.98 | `gain`、`gain`（`asset` 最宽） |
| n1 | 字段错误：B 留空；A = `1.005`；F 0；T 100,000,000.00；K 1,000,000,000.00 | B `required`；A `invalid`；F、T、K `out_of_range` | — |
| n2 | 跨字段：A = F = 1,000,000.01 | A `allowance_over_balance`；F `fair_value_over_balance` | — |
| n3 | 跨字段：同 a，P 5.00 | P `premium_negative`；切回 `asset` → 错误不再显示 | — |
| n4 | 跨字段：B 800,000 | F `fair_value_over_balance`（860,000 > 800,000） | — |
| n5 | 字段错误：同 a，N = `1.5`；P 100.01；S 留空 | N `invalid`；P `out_of_range`；S `required` | — |

- **可达组合**：债权人 3 种 × 债务人 3 种 × 方式 2 种 = **18 种，全部可达**。显式见证为一张网格：其余字段同样例，A ∈ {100,000, 140,000, 160,000}（债权人 `loss` / `none` / `gain`）× `asset` 的 K ∈ {700,000, 1,000,000, 1,050,000} 或 `equity`（N 200,000，P 1.00）的 S ∈ {4.30, 5.00, 5.30}（债务人 `gain` / `none` / `loss`），共 18 格，每格恰好一种组合。网格进入单测与 D990 搜索起点，测试不依赖随机。
- PO 用 20,000 组随机输入（seed 59）复算，18 种组合都出现（见“复算”）。

### 论断清单（规则 19、23、27、31）

| 论断 | 取值 | 由精确事实判定 | 正例 / 反例 |
| --- | --- | --- | --- |
| 债权人 `creditor` | `loss` / `none` / `gain` | F − (B − A) 的符号（精确到分） | 样例 / c / b |
| 债务人 `debtor` | `gain` / `none` / `loss` | `asset`：B − K；`equity`：B − N × S 的符号 | 样例 / d / e |

三端措辞（中文；英文同义，演示与出站同取）：

| 取值 | 说 | 不说 |
| --- | --- | --- |
| 债权人 `loss` | “放弃债权的公允价值低于账面价值，差额 {amount} 借记投资收益” | “计入营业外支出”“计入信用减值损失” |
| 债权人 `gain` | “放弃债权的公允价值高于账面价值，差额 {amount} 贷记投资收益” | “冲回坏账准备”“冲减信用减值损失” |
| 债权人 `none` | “公允价值等于账面价值，不确认投资收益” | 任何关于债权人损益金额的说法 |
| 债务人 `gain`（`asset`） | “债务账面价值与存货账面价值的差额 {amount} 贷记其他收益—债务重组收益” | “计入营业外收入”“分为资产转让收益与债务重组利得” |
| 债务人 `gain`（`equity`） | “债务账面价值与股份公允价值的差额 {amount} 贷记投资收益” | “计入资本公积”“计入其他收益” |
| 债务人 `loss` | 同上两行，“借记” | 同上 |
| 债务人 `none` | “差额为零，不确认损益” | 任何关于债务人损益金额的说法 |

- **不允许的论断**（样例与用例 a、b、e、f 的完整回答中都不得出现）：
  - “债权人按受让资产的公允价值计量”（2019 年前口径）；
  - “债权人的损失等于债务人的收益”或其同义说法；
  - 任何关于增值税、所得税或递延所得税的结论；
  - “债务重组利得计入营业外收入”。
- **单一判定**：`debtRestructuringClaims` 放在 contracts 层新子路径 `core/src/contracts/debt-restructuring-claims.ts`。计算函数返回前**调用一次**，把 `{ creditor, debtor }` 放进 `result.claims`。页面、服务端、演示回答与 Copilot `claims?(context)` 都只读 `result.claims`（照 FAMA-58）。
- **子路径登记**：`debt-restructuring`、`debt-restructuring-calc`、`debt-restructuring-claims`、`debt-restructuring-schema`，以实际拆分为准；三处各在合并时末项之后（基线末项见“先例”）。
- **回答顺序**：吸取 D1219 的做法，金额只出现一次，英文从简。
  1. 方式与 B、A、F；
  2. 债权人：成本 = F + T，账面价值 B − A；
  3. 债权人论断；
  4. 债务人：`asset` 写 K，`equity` 写 E、股本与溢价；
  5. 债务人论断；
  6. 教学原则段（教学开关打开时）：2019 年修订后的双方口径；双方不对称；不含增值税。英文原则段约 200 字符。
  - ✦ 回答**不复述分录**（页面分录预览完整；金额已在第 2–5 步出现）。

### 结果 JSON 与 ✦ `debtRestructuring`

- **新范围** `debtRestructuring`：追加在 `core/src/contracts/ai-interpret.ts` 末项 `shareBasedPayment`（基线 `:319`）之后。基线 `kind: z.literal(` 共 78 项，合并后 79。请求 `{ kind, input }`，服务端用同一个纯函数重算。
- **线上 `input`**：`core/src/contracts/debt-restructuring-schema.ts`，按 `method` 区分的严格联合：
  - `asset`：恰好 6 键 `method`、`balance`、`allowance`、`fairValue`、`fees`、`inventoryCarrying`；
  - `equity`：恰好 8 键 `method`、`balance`、`allowance`、`fairValue`、`fees`、`shares`、`parValue`、`sharePrice`；
  - 带上另一方式的键 → 400。其余同 FAMA-58（同一字段规则与 3 个跨字段错误；页面与 schema 互相接受；20/21 字符与首尾空白三例以 F 字段做）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`；`result` 白名单恰好 4 键 `method`、`creditor`、`debtor`、`claims`：
  - `creditor` 恰好 3 键：`carrying`、`cost`、`gain`；
  - `debtor`：`asset` 时恰好 1 键 `gain`；`equity` 时恰好 4 键 `fairValue`、`shareCapital`、`premium`、`gain`；
  - `claims` 恰好 2 键：`creditor`、`debtor`；
  - 分录不进入上下文（只在页面显示）。
- **隐私断言**照 FAMA-58。
- **D990（规则 33、35、36）**：
  - **登记**：照 `shareBasedPayment` 在 AUDIT-13 搜索框架登记（基线 `demo-answer-search-scopes.ts:86–88`、`:162–163`、`:270–275`；进慢测清单时在 `:303` 一并登记，按规则 37 决定）。
  - **搜索起点**：样例、合法对照用例 a–i、w1、w2 与 18 格网格；对实际起点集合断言覆盖 18 种组合。
  - **长度守护**：同一批用例进入 `demo-answer-cases.ts`（基线导入 `:47`、展开 `:106` 之后）。错误用例 n1–n5 只走契约测试。
  - **结构上界**：方式 2 × 债权人 3 × 债务人 3 = 18 个分支，各金额取字段允许的最宽值，中英 × 教学开关各取最大。PO 按上面的回答顺序起草的模板估算最大为英文 + 教学 805 字符（`equity`、`loss`、`loss`），中文 + 教学 474；只作设计余量参考，以开发按实际模板的计算为准。
  - **长度上限**：四种模式都 ≤ 1200（全局 `aiInterpretLimits.answer` 不变）。PR 分列结构上界与合法实测最大长度。
- **登记**（各在合并时末项之后；基线行号是 FA-29 所在行）：

  | 文件 | 位置 |
  | --- | --- |
  | `calculator-instructions.ts` | `:40` 导入、`:89` 映射 |
  | `registry.ts` | `:108`、`:303` |
  | `request-scope.ts` | `:124` |
  | `contexts.ts` | `:89` |
  | `ai-interpret-scopes/index.ts` | `:89`、`:206` |
  | `infra/src/demo-ai-interpret.ts` | `:69` 导入、`:182` 分派 |
  | `web/src/ai-interpret/interpret-labels-calculators.ts` | `:44`、`:98`、`:151` |
  | `docs/user/ai.md` | `:90` 之后加一行；范围总数按合并时实测（基线 78，预期 79） |

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面**：输入区为“清偿方式”单选（以资产清偿 / 债务转为权益工具）、“债权”组（B、A、F、T）、当前方式的“债务人”组（K，或 N、P、S）。结果区为两栏：债权人与债务人各一张小表（数额 + 论断），下接两方分录预览，最后是固定说明与“分录只是预览”。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题“债务重组”旁；`aria-label` “解读债务重组” / “Interpret the debt restructuring”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`；字段有错时为 `blocked`（D1110）。状态与 FAMA-58 相同。
- **让回答过时的入口（逐个列出）**：
  - 当前方式 8 个输入键中任一值的规范值变化或有效性变化；
  - 切换方式（即使另一方式的字段已填）；
  - 切换公司；
  - 按“载入教学样例 FA-30”或从目录 `?sample=FA-30` 进入；
  - 切换语言或教学开关：按 S59 共用表的既有行为。

  隐藏方式的字段变化**不**让回答过时。除这几项外，不得有别的入口让回答过时。
- **异步事件表**：按 S59 共用表 a–i 逐行验收。业务键 = 公司 + 方式 + 当前方式各字段有效性 + 有效字段的规范值。
  - **a′ 行**：B 由 `1000000` 改为 `1000000.000` → 过时；由 `1000000` 改为 `1000000.00` 或 `01000000` → 不过时。
  - **合法修改**：K 改为 1,050,000 → 债务人由 `gain` 变为 `loss`。
  - **不合法修改**：A 改为 1,000,000.01 → `allowance_over_balance`。
  - **第 i 行**：有回答且面板打开时清空 B（`required`）：✦ 仍可关闭，点击与 Esc 各一个测试；关闭后焦点回到 ✦，且为 `blocked`。
- **规则 24、26**：切换方式会显示 / 隐藏字段组。断言：切换后焦点留在所选单选项；隐藏组的值不进入出站请求；切回时原值仍在。没有其他改变状态的操作。
- **Tab 顺序**：方式单选组（方向键在两项间移动）、B、A、F、T、K（或 N、P、S）、“载入教学样例 FA-30”，由组件测试断言（两种方式各一次）。
- **规则 28 布局**：照 FAMA-58（`infra/test/support/ai-interpret-layout.ts`）。390 px 面板关闭用 `expectNoOverflow`，面板打开用 `expectOverlay`；1180 px（`YIELD_FROM`）面板打开时结果表需横滚则用 `expectFrameClear`。
- **红绿主题**：损失金额、损失论断与字段错误用强调色，同时有文字（“借记”“损失”），不只靠颜色。
- **菜单搜索别名**：可在 `nav-aliases.ts` 为新路由加 `["债转股", "以资抵债", "CAS 12"]` 中的 ≤ 3 个，以实测 nav-search 增量为准（验收 #10）。

### 端到端场景

- **GUI 走查慢测**（`infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`，`AI_PROVIDER=demo`）：
  - 新增 `infra/test/support/textbook-walkthrough-fa30.ts`，照 `textbook-walkthrough-fa29.ts`；在 `textbook-walkthrough-samples.ts:40`（`walkFa29`）之后导出 `walkFa30`；在用例 “FA-24, …, FA-29, FA-2”（基线 `:111`）中 `walkFa29`（`:121`）之后调用，标题加入 FA-30；文件头（`:13`）加一行 FAMA-59 说明。单个用例超过 60 s 时按 D1134 拆分。
  - **步骤**（只用键盘）：
    1. 在公司页样例目录按“打开 FA-30”；页面已填好，地址里已没有 `sample`。
    2. 核对 870,000.00、40,000.00 与 300,000.00。
    3. Enter 打开 ✦：演示回答引用 870,000.00、40,000.00、300,000.00，并说“其他收益—债务重组收益”。Esc 关闭，焦点回到 ✦。
    4. 方向键切到“债务转为权益工具”，输入 N 200,000、P 1.00、S 4.30（用例 a）：股本 200,000.00、溢价 660,000.00、债务人投资收益 140,000.00；债务人论断改为“贷记投资收益”。
  - **390 px 运行矩阵**（真实 Chrome，每格一次）：w1 中文 / 红、w1 英文 / 绿、w2 中文 / 红、w2 英文 / 绿；面板关闭 `expectNoOverflow`（极值可见、不跨行、表内横滚），打开 ✦ `expectOverlay`。另在 1180 px 用 w1 打开 ✦ 一次：`expectFrameClear`。
  - 全程沿用走查的写入监视，不写库。
- **HTTP 端到端**（`infra/test/http/ai-interpret-fa-s69-debt-restructuring.test.ts`，照 FAMA-58 的 HTTP 测试）：样例与用例 a、b、e、f 得到完整回答，且只含对应取值的说法；隐私与 400 断言放在同一文件。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `7d7f2ad` 计数 |
| --- | --- | --- | --- |
| P1 | `git grep -n -I -i -e "债务重组" -e "debt restructuring" -e "debtRestructuring" -e "debt-restructuring" <rev> -- packages scripts docs` | 没有已有实现；新标识符未被占用 | 0 |
| P2 | `git grep -n -I -e "其他收益" -e "债务重组收益" <rev> -- packages docs/user` | 已有“其他收益”说法，确认措辞不冲突 | 3（`government-grant-claim-text.ts:28`、`demo-ai-government-grant.ts:41`、`demo-ai-make-or-buy.ts:71`，都与本项无关，不改） |
| P3 | `git grep -n -e "samples).toHaveLength(53)" -e "样例共 53" -e "53 行样例" -e "目录 53 行" -e "有 53 行" <rev> -- packages docs/user scripts` | 样例数 53 → 54，逐条分类 | 4（`demo-textbook.test.ts:163`、`teaching-samples.md:79`、`:81`、`ui-guide.md:198`） |
| P4 | `git grep -n -e "share-based-payment" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录末项与导航位置（`catalogue.ts:98`、`catalogue-fa.ts:33`、`:208`、`demo-textbook.ts:105`、`routes.ts:78`、`lazy-pages.ts:155`、`navigation.ts:103`、`textbook/index.ts:368–378`） | 开工时实测 |
| P5 | `git grep -n -e "FA-29" <rev> -- packages/infra/test` | 教材契约顺序串与 FA 走查标题（`demo-textbook.test.ts:69`、`textbook-walkthrough-fa-gui.slow.test.ts:13`、`:111`、`demo-answer-search-scopes.ts:161`） | 开工时实测 |

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateDebtRestructuring(" -e "debtRestructuringClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`packages/web/src` 中 `debtRestructuringClaims(` 为 0 处。

## 冲突域

- **专属文件**：`web/src/debt-restructuring/`；`core/src/contracts/debt-restructuring*.ts`；`core/src/application/debt-restructuring.ts`；`ai-interpret-scopes/debt-restructuring.ts`；`infra/src/demo-ai-debt-restructuring.ts`；样例 `fa30-debt-restructuring.ts`、`fa30-debt-restructuring-contrasts.ts`、`figures-fa30.ts`；D990 用例文件；`textbook-walkthrough-fa30.ts`；HTTP 测试。
- **教材共享面**（S69 只有本项改样例计数，53 → 54；各在 FA-29 所在行之后追加）：
  - `catalogue-fa.ts:33`（导入）、`:54`、`:208`；`catalogue.ts:98`（路由联合）、`:175`（ID 顺序）；`textbook/index.ts:370–379` 之后；`demo-textbook.ts:105`；
  - `routes.ts:78`、`lazy-pages.ts:155`；`navigation.ts:103` 之后加 `{ to: "/debt-restructuring" }`；
  - `ui/labels.ts:106`、`:244` 之后各一键：“债务重组” / “Debt restructuring”；
  - `demo-textbook.test.ts:69`（顺序串）、`:149`、`:163`（`toHaveLength(54)`）、`:289`；
  - `docs/user/teaching-samples.md:79`、`:81`、`:140`；`ui-guide.md:198`；`ledger.md` FA-29 节（`:265–274`）之后加 FA-30 节。
- **共用文件**（只追加）：`ai-interpret.ts`、`registry.ts`、`request-scope.ts`、`contexts.ts`、`calculator-instructions.ts`、`ai-interpret-scopes/index.ts`、`demo-ai-interpret.ts`、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`web/src/ai-interpret/interpret-labels-calculators.ts`（仅追加本页的登记，见下方“不改”的例外）、`textbook-walkthrough-samples.ts`、`scripts/test-shard-weights.json`、`docs/user/ai.md`；contracts 子路径三处登记；`web/test/App.test.tsx:459`、`nav-search.test.tsx` 与 `app-route-table-baseline.ts` 中的导航与路由基线。
- **与 S69 ① FLAKY-07**：不重叠（FLAKY-07 只改 `costing-posting-gl-check.test.ts` 与其支撑文件，见[任务书](FLAKY-07-gl-check-timeout.md#冲突域)）。两者都可能改 `scripts/test-shard-weights.json`，各改自己的键，后合并者 rebase。
- **与 S69 ③ UI-18**：UI-18 只改“资产”子组 8 个页面的文件及其测试（清单见 [S69 UI-18 任务书](S69.md#ui-18-任务书)），不改 `navigation.ts`、`ui/labels.ts`、教材与解读登记；不重叠。
- **不改**：`web/src/ai-interpret/` 的共用代码，唯一例外是在 `interpret-labels-calculators.ts` 追加本页登记，不改已有条目；已有页面（包括坏账准备与股份支付）；仓储、SQL、迁移；`infra/http/errors.ts`。越界时停下，报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例、用例 a–i、w1、w2 逐分相等；BigInt：w1；随机输入下双方分录借贷精确平衡，溢价 + 股本 = E | 纯函数单测 + 性质测试 |
| 2 | **论断**：按精确符号判定；18 格网格各一个显式断言，不依赖随机 | 纯函数单测 |
| 3 | **字段规则**：n1–n5 各一例；跨字段错误只在涉及字段都单独合法时出现；隐藏方式的字段不判错；有错误时结果区不显示旧结果 | 契约单测 + 组件测试 |
| 4 | **服务端重算与隐私**：两种方式的键集合；带另一方式的键、多键、少键或附带 `result` → 400，模型调用 0 次；页面接受的等价写法出站也被接受；20/21 字符与首尾空白三例 | HTTP 测试 |
| 5 | **D990**：已登记；18 种组合 × 中英 × 教学开关都 ≤ 1200；对实际起点集合断言覆盖 18 种组合；样本先过域校验；结构上界按 18 个分支计算，四种模式各取最大都 ≤ 1200；PR 分列结构上界与合法实测最大长度 | 长度测试 + PR 正文 |
| 6 | **三端措辞**：每个取值只在 `debtRestructuringClaims` 一处判定；每个取值的反例下三端（完整教学回答中英、Copilot 外发指令、页面文案）只出现该取值的说法，不出现“不说”列与不允许的论断。用例 a 出现“贷记投资收益”，不出现“计入资本公积”；用例 b 出现“贷记投资收益”，不出现“冲回坏账准备”；样例出现“其他收益—债务重组收益”，不出现“营业外收入” | 演示测试 + 适配器测试 + 组件测试 |
| 7 | **组件测试**：异步事件表 a–i 每行一个（第 i 行点击与 Esc 各一个）；a′ 两种情形；“让回答过时的入口”逐项一个断言，含“隐藏方式的字段变化不过时”；方式切换的规则 24 断言；Tab 顺序两种方式各一次；分录预览金额为 0 的行不显示（c、d、h、i） | 组件测试 |
| 8 | **端到端场景**：GUI 走查按上节；HTTP 端到端按上节；全仓样例数 54；PR 附 P3 分类 | 慢测 + HTTP 测试 + 教材契约测试 |
| 9 | **界面通用要求**：中英双语；红绿主题（强调色同时有文字）；键盘（方向键切换方式、Enter 打开 ✦、Esc 回焦）；390 px 矩阵四格；1180 px `expectFrameClear` | 真实浏览器慢测 |
| 10 | **bundle**：首屏 ≤ +130 B；新路由 ≤ 20,480 B；公司页 ≤ +128 B；面板 ≤ +450 B；`src/app/nav-search.tsx` 路由 / chunk 不加别名时 ±0，加别名时 ≤ +40 B 且绝对值 ≤ 3,072 B；其余 ±0。base 为 PR 实际 base；PR 附最终 head 的 Linux bundle 原始数据（规则 8）。超出时停下按规则 17 报 TL | bundle-measure + PR 正文 |
| 11 | **CI 与 Full**：请求评审前最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| 12 | **PR 正文**：P1–P5 逐行回应；调用点清单；本文用例的复算命令原样重跑（规则 34） | PR 正文 |
| 13 | **测试耗时**：新增测试文件设计目标 ≤ 10 s，按 D1179 有效样本判定 ≤ 15 s（规则 37） | PR 正文 |
| 14 | **独立 QA**：Demo 窗口外、真实 Windows Chrome 上：(1) 走查样例与用例 a、b、e，读中英回答，确认通顺、同义，并确认双方分录方向正确；(2) 另验非法输入 n2：两个字段各显示自己的错误（`allowance_over_balance`、`fair_value_over_balance`），结果区与分录预览不显示旧结果，✦ 不发送解读请求 | QA 回执 |
| 15 | **DoD**：逐条勾选 | PR 正文 |

## 性能、可读性、R3

- **性能**：纯计算，同步重算；解读请求服务端 < 50 ms（不含 AI）。
- **预算组成（规则 9）**：首屏为导航一项 + 路由登记 + 标签键约 110 B，余量 20 B；新路由约 14 KB（计算 1 KB、固定说明与教学文字中英 5 KB、两种方式的输入 3 KB、两栏结果与分录 3 KB、过时提示与隐私 1 KB），余量约 6 KB；公司页目录一行约 64 B；面板约 390 B。
- **可读性**（[roadmap §5](../roadmap.md) ①–⑥、D940）：
  - 具名函数各 ≤ 80 行，嵌套 ≤ 3 层；新文件各 ≤ 250 行；PR 列出最长的三个文件与三个函数。
  - 计算与论断分文件：`-calc.ts` 只算数，`-claims.ts` 只判符号，页面结果组件只读 `result`，不在 JSX 里算钱。两种方式用一个按 `method` 分派的函数，不复制整套页面。
  - **热点**：本项触及的共用文件中只有 `web/test/App.test.tsx`（869 行，> 800）是热点，净增 ≤ 5 行（只追加导航基线）。其余共用文件都 < 400 行（`textbook/index.ts` 379、`ai-interpret.ts` 344、`demo-textbook.test.ts` 330、`demo-answer-search-scopes.ts` 320、`check-boundaries-data.mjs` 320、`labels.ts` 308、`registry.ts` 304）。
  - 命名：键名与页面文字一一对应（`allowance` = 坏账准备，`inventoryCarrying` = 库存商品账面价值），不用 `x1`、`amt2` 之类的缩写。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction` 独立复算样例、用例 a–i、w1、w2、n2–n4、18 格网格，以及 20,000 组随机输入（seed 59）的论断组合。结果：
- 所有用例与上表逐分相等；n2 给出两个越界错误，n3 给出 `premium_negative`，n4 给出 `fair_value_over_balance`。
- 宽度：w1 溢价 21 字符、债务人损益 22 字符；w2 成本 16 字符。
- 随机输入 18 种组合全部出现：

  | 债权人 × 债务人 | `asset` | `equity` |
  | --- | --- | --- |
  | `gain` × `gain` | 1,878 | 2,567 |
  | `gain` × `loss` | 1,823 | 1,018 |
  | `gain` × `none` | 660 | 605 |
  | `loss` × `gain` | 1,734 | 2,607 |
  | `loss` × `loss` | 1,830 | 973 |
  | `loss` × `none` | 657 | 642 |
  | `none` × `gain` | 644 | 910 |
  | `none` × `loss` | 653 | 357 |
  | `none` × `none` | 238 | 204 |

- 脚本与原始输出（以及回答长度估算脚本）贴在本任务书的 PR 正文。开发者的单测须独立实现，不复制脚本。

## 不在范围

- 增值税（含受让存货的进项税）与所得税。
- 修改其他条款、多种方式组合清偿、以金融资产清偿、债权人将投资划为金融资产。
- 权益工具公允价值不能可靠计量的情形；发行股份的相关费用。
- 2019 年前的旧准则口径（只在“不允许的论断”中出现）。
- 分录的生成与过账。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1225 | FAMA-59 设计：新增 FA-30 债务重组计算器 `/debt-restructuring`（导航“财务会计专题”组“负债与权益”子组、股份支付之后；目录追加在 FA-29 之后；样例数 53 → 54）。<br>① 范围：一笔应收 / 应付账款以一种方式全部清偿：`asset`（债务人以库存商品清偿）或 `equity`（债务转为股份，债权人作长期股权投资）；同时显示债权人与债务人；输入 B、A、F、T，`asset` 加 K，`equity` 加 N、P、S；3 个跨字段错误（`allowance_over_balance`、`fair_value_over_balance`、`premium_negative`）；<br>② 计算（CAS 12 2019 年修订）：债权人成本 = F + T，投资收益 = F − (B − A)；债务人 `asset` 其他收益—债务重组收益 = B − K，`equity` 股本 = N × P、溢价 = N × (S − P)、投资收益 = B − N × S；全部精确，不舍入；BigInt；<br>③ 论断两行：债权人 `loss`/`none`/`gain`、债务人 `gain`/`none`/`loss`；在 contracts 子路径 `debt-restructuring-claims.ts` 唯一判定；18 种组合全部可达，一张 18 格网格作显式见证；<br>④ 新 ✦ 范围 `debtRestructuring`：按 `method` 区分的严格 schema（6 键 / 8 键），服务端重算，白名单出站；回答不复述分录，英文原则段约 200 字符（吸取 D1219）；D990 结构上界按 18 个分支计算；<br>⑤ 分录只是预览；样例按钮“载入教学样例 FA-30”；<br>⑥ 端到端：FA 走查打开 FA-30，用 ✦，再切到 `equity` 看到转股；HTTP 覆盖样例与 a、b、e、f；<br>⑦ 预算：首屏 ≤ +130 B，新路由 ≤ 20,480 B，公司页 ≤ +128 B，面板 ≤ +450 B，nav-search 不加别名 ±0、加别名 ≤ +40 B 且 ≤ 3,072 B；不加迁移；<br>⑧ 增值税、修改其他条款、组合方式、金融资产、2019 年前口径与过账不在本项 | 设计（PO 提议，TL 授权决定号） | 本文；CAS 12《债务重组》（2019 年修订）；CPA《会计》与中级《中级会计实务》债务重组章；D990；D1217、D1219（FAMA-58）；D1224 |
