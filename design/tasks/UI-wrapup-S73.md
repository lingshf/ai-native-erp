# S73 ④ UI 收尾（弹性）

- 来源：[S73](S73.md) 有序 Backlog ④（选题表 `S73.md:33`、Backlog `:46`、串行与接口约束 `:52–53`、首屏表 `:70`、Backlog 来源第 2、3、4、6 项 `:109–113`）；另收 #1102（FAMA-69）评审与 QA 的 N4、N6，#1104（UI-18 第 7 步）评审的 N1。设计决定 D1273（**TL 已裁定，照提议通过**）。
- 基线：main `6761c79`（`6761c79db3db727d16e030d6596fd667c4c46dbe`，S73 ①②③ 全部合并后：#1101 UI-22、#1102 FAMA-69、#1104 UI-18 第 7 步）。凡描述现有代码的句子都附 `6761c79` 上核对过的 `path:line`（规则 18）；下文路径省略前缀 `packages/web/src/`（测试与其他包写全）。**开工与 rebase 时在实际 base 上重核**；不符时停下报 PO。
- 开工前 PR 正文第一行写“任务书：`design/tasks/UI-wrapup-S73.md` @ `<main 上的提交>`”（规则 22）。本项拆成 5 个子 PR（见“拆分”），每个子 PR 都写这一行，并在第二行写子项编号（④a、④b、④c、④d1、④d2）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1230、D1231（重复选择器按完整选择器统计）与 D1253 ①（适用项见“真实 Chrome 自查”）。
- 本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。**Demo 窗口内不在本地跑任何 Vitest，也不跑 `node scripts/ci.ts`**（规则 16）。推送前本地只跑 `node scripts/slot/preflight.mjs --root .`、`npm run typecheck` 与 Biome 格式化（`npx biome check --write <改动的文件>`）。
- 不加迁移，不改契约、计算、解读范围与 prompt；只有 ④d1 新增 1 个面板文案键（中英各 1 条）。
- **调用接口不变**：`blocked=` 的写法与含义不变（D1268 ②）。④d2 改的是 29 个页面**计算** `blocked` 的一行条件（28 页去掉 `|| opened`，收入确认去掉 `|| panel.open`），不改 `<InterpretButton … blocked={blocked}>` 调用处；这是 F 的需要，不是 D 的抽取；TL 已在 D1273 中批准，**覆盖 D1120 的 `|| opened` 写法，并超出 D1268 ② 的范围**。
- **弹性**（S73 `:46`）：①②③ 已合并，本项可开工；Sprint 时间不够时按“拆分”的顺序做到哪里算哪里，没做的子 PR 整体退回 Backlog，不做半个子 PR。

## 范围

| 项 | 内容 | 来源 | 子 PR |
| --- | --- | --- | --- |
| A | 公司页主表在 1440 px、AI 面板收起时末列“打开 / 已选”被裁 | S73 Backlog 2（`S73.md:110`） | ④a |
| B | 390 px 中文下顶栏复选框“显示教学说明”使页面横向溢出 2 px | S73 Backlog 3（`:111`） | ④a |
| C | UI-21 遗留：`companies.css` 注释口径、经典滚动条下英文余量只剩 5 / 3 px | S73 Backlog 4 前半（`:112`） | ④a |
| D | 抽取 BlockedAwareInterpret | S73 Backlog 4 后半（`:112`）、`:53` | **关闭，不做**（见 D 节，TL 已批准） |
| E | FA-26 政府补助英文结果表超出外框 | S73 Backlog 6（`:113`） | ④b |
| F | #1102 N6：FA-35 / FA-36 输入失效后面板“生成演示解读”仍可点，400 后提示“请检查本地服务” | #1102 QA | ④d1（共用：阻断且不在等待即关闭面板 + F1 兜底文案）、④d2（29 页：28 页去掉 `\|\| opened)`、收入确认去掉 `\|\| panel.open)`） |
| G | #1102 N4：`expectInViewport` 用 `top >= 0`，未扣 48 px 顶栏 | #1102 评审 | ④c |
| H | #1104 N1：`explainDescribedBy` 两处重复定义 | #1104 评审 | ④c |
| I | 投资中心 1440 × 900 可用态首行结果底边 918 px，越过视口 | #1104 评审 | ④b |

### 不在本项

按 S73 `:115–120` 的顺序，下列各项排在本项之后，并排在 S74 第一项“首屏余量回收调查”之后：

- #1102 N1：带符号金额输入用 `inputMode="decimal"`，部分手机键盘没有负号（`accounting-policy-change/accounting-policy-change-inputs.tsx:91`；外币报表折算同样写法，`fx-statement-translation/fx-statement-translation-inputs.tsx:71`）。
- #1102 N2：阻断理由应指出第一个出错的字段（`accounting-policy-change/AccountingPolicyChange.tsx:61–70`），需新增中英带插值的文案。
- #1102 N3：`businessKey` 每次渲染计算两遍字段问题。
- #1102 N5：FA 教材走查在 Full [49966766556](https://github.com/lingshf/ai-native-erp/actions/runs/49966766556) 用时 119,237 ms，而 `scripts/test-shard-weights.json` 中权重仍是 94,957，需重新校准。
- #1102 N7：n1 状态下 A0 失焦后也不出现字段级“请填写”，只有通用阻断说明（与 N2 同一处）。
- D：BlockedAwareInterpret 抽取——已关闭，不再排期（见 D 节，D1273 ③）。

## 现状（`6761c79`，复算脚本）

复算脚本：`design/tasks/UI-wrapup-S73-evidence/count-uiwrapup.py`，输出 `count-uiwrapup.out.txt`。用法：

```text
python design/tasks/UI-wrapup-S73-evidence/count-uiwrapup.py <commit>
```

| 项 | `6761c79` | 说明 |
| --- | --- | --- |
| `blocked=` | **58 个文件 / 59 行**（`git --no-pager grep -l -e "blocked=" 6761c79 -- packages/web/src`） | S73 写于 `6c55a3c` 时为 55 个文件；FAMA-69（#1102）+1、UI-18 第 7 步（#1104，投资中心、转移定价）+2 |
| 手写 `disabled` | 4 行：`bank/BankReconciliation.tsx:92`、`companies/textbook-sample-row.tsx:166`（✦，S74 UI-18 第 8 步）；`dimensions/dimension-table.tsx:44`、`trade-orders/order-view-actions.tsx:49`（不是 ✦） | 本项不动 |
| 面板打开时 ✦ 保持可用（FAMA-42 / D1120 写法 `\|\| opened)`） | **29 个页面**：28 个 `\|\| opened)`，含 FA-35 `error-correction/ErrorCorrection.tsx`、FA-36 `accounting-policy-change/AccountingPolicyChange.tsx`；另有收入确认 `revenue/RevenueRecognition.tsx:66` 的 `\|\| panel.open)`（作用相同） | F 的影响面 |
| 解读范围 | 契约 `core/src/contracts/ai-interpret.ts` 中 `kind: z.literal(` 89 行；贸易范围 10 个，**都不带 `inputs`** | F1 的判定依据 |
| 锁定 400 文字的测试 | `web/test/action-interpret.test.tsx:98`、`:149`，`web/test/settlement-interpret.test.tsx:104` | F1 后须不改且通过 |
| `explainDescribedBy` | 2 处：`web/test/investment-center-support.ts:21`、`web/test/transfer-pricing-support.ts:19` | H |
| `top >= 0` | `infra/test/support/textbook-walkthrough-fa36-view.ts:32` | G |
| 重复选择器（D1231） | `companies.css` 3、`theme/shell.css` 4、`government-grant.css` 0、`investment-center.css` 0 | 都早于本项；**本项不得让任一文件增加**（脚本 F 节，增加时退出码 1） |

开发者在每个子 PR 开工前和开 PR 前，用实际 main 重跑脚本，把输出贴进 PR 正文；与上表不同时以实际基线为准并在正文说明。

## A 公司主表末列被裁（④a）

**事实**（`6761c79`）：

- 主表是 `CompanyTable`：`<div className="card grid-wrap"><table className="grid">`，7 列：代码、名称、币种·规模、年度、结账方式、类型徽标、打开 / 已选（`companies/Companies.tsx:66–129`）。
- `.grid td { white-space: nowrap }`（`theme/components.css:538–545`）；`.grid-wrap { overflow: auto }`（`:522–528`）；`.card { overflow: hidden; min-width: 0 }`（`:489–495`）。
- 教材样例公司的名称很长：“教学样例公司：晨光设计工作室” / “Textbook sample company: Morning Light Design Studio”，另有青禾文具商行 / Qinghe Stationery、青石设计公司 / Bluestone Design Co.（`core/src/application/textbook-generator.ts:16`、`:62–63`）。
- 末列文字：`co.open` “打开” / “Open”，`co.selected` “已选” / “Selected”（`ui/company-labels.ts:25–26`、`:90–91`）。

**根因（推断，开工第一步须量测确认）**：名称列不换行，生成教材样例公司后表的自然宽度超过 1440 px 面板收起时的内容宽度（约 1128 px；经典滚动条下约 1113 px），`.grid-wrap` 出现横向滚动，末列落在可见区外，看上去“被裁”。

**量测（开工第一步）**：真实 Chrome、1440 × 900、面板收起、经典滚动条（Windows 默认，或 `--hide-scrollbars` 关闭），用临时账簿（不得用真实旧账簿、4173 账簿或 `.bak`）生成 3 家教材样例公司，中英各量：主表 `.grid-wrap` 的 `scrollWidth`、`clientWidth`，各列 `th` 的宽度。若 `scrollWidth ≤ clientWidth`，根因不成立，停下报 PO。

**方案**：只改 `companies/companies.css`。让主表名称列在词间换行：

```css
.companies > .grid-wrap td:nth-child(2) { white-space: normal; overflow-wrap: normal; }
```

- 主表的外层是 `section.companies` 的直接子元素，教材样例表在 `.textbook-samples` 里，所以 `>` 只命中主表（以开工时的 DOM 为准；不成立时给 `<table>` 加类名，此时 `Companies.tsx` 进入改动，路由与 chunk 预算同步改为 `+0` 以外的数，须先报 TL）。
- `overflow-wrap: normal` 是因为 `main` 继承了 `overflow-wrap: anywhere`，不写会在词中断开。
- 如名称列被压得过窄（英文一个词一行），再加 `min-width`（取值由量测定，写进 PR 正文）。

**验收**：

| # | 标准 | 证据 |
| --- | --- | --- |
| a1 | 1440 × 900、面板收起、生成 3 家教材样例公司后，中英两种语言下主表 `.grid-wrap` `scrollWidth ≤ clientWidth + 1`，末列“打开 / 已选”的按钮或文字 `getBoundingClientRect().right ≤ .grid-wrap` 的 `right`；经典滚动条与覆盖滚动条各量一次 | GUI 测试（扩展 `infra/test/http/companies-textbook-gui.slow.test.ts`，只能断言覆盖滚动条）+ PR 正文真实 Chrome 量测（经典滚动条） |
| a2 | 名称在词间换行，不在词中断开；中文名称完整显示，不出现省略号 | 截图 |
| a3 | 1440 面板打开、1180、390 下主表的表现不比改前差（改前能整行看到的，改后仍能；390 允许 `.grid-wrap` 内横向滚动，页面不溢出） | 截图 + `expectNoOverflow` 口径（`infra/test/support/ai-interpret-layout.ts:77`） |

## B 390 px 顶栏复选框溢出（④a）

**事实**（`6761c79`）：

- #1091 的 QA 在 390 px 中文、经典滚动条下量得 `document.documentElement.scrollWidth` 377 > `clientWidth` 375（375 = 390 − 15），来源是顶栏的 `label.checkbox-label`；英文没有溢出。
- 标记：`app/AppBar.tsx:88–98`，`<label className="checkbox-label">` 内含 `input#workspace-teaching` 与文字 `<span>`。
- 样式（都在 `theme/shell.css`，经 `main.tsx:4` 进入首屏 `assets/index.css`）：
  - `.checkbox-label`，`min-height` 44 px（`:19–25`）；
  - `.appbar-prefs .checkbox-label`（`:140–146`）；
  - ≤ 760 px 或粗指针：label `min-width` 44 px、`justify-content: center`，复选框 20 px（`:156–175`）；
  - ≤ 1023 px：`.appbar-prefs` `flex-shrink: 1`、`gap: var(--space-2)`，`.appbar-pref` 与下拉框 `min-width: 0`，h1、✦ 文字、各 label 文字与 `.checkbox-label > span` 视觉隐藏（`position: absolute`、1 px、`clip-path`）（`:178–203`）；
  - `.appbar` sticky，`padding: 0 var(--space-4)`，`gap: var(--space-4)`（`:28–39`）。
- 现有 390 px 顶栏测试（`infra/test/http/appbar-layout-gui.slow.test.ts:223–249`）不检查页面横向溢出；无头 Chromium 用覆盖滚动条，`clientWidth` 为 390，**可能复现不了**。

**根因：未确定**。只读代码找不到超出 2 px 的那一项。假设（按可能性）：① 视觉隐藏的 `span` 在 `position: absolute` 下仍以 label 为定位参照，宽度被计入（中文文字比英文宽）；② 44 px 的 `min-width` 加两侧 `gap` 与 `padding` 在 375 px 下多出 2 px，中英差别来自左侧公司下拉框的最小内容宽度。

**量测（开工第一步）**：真实 Chrome、390 px、中文、经典滚动条，列出 `.appbar` 所有后代中 `getBoundingClientRect().right > document.documentElement.clientWidth` 的元素（选择器、`right`、`width`），写进 PR 正文。

**方案**：按量测结果，只在 `theme/shell.css` 的复选框相关规则内修正（例如给视觉隐藏的 `span` 加 `left: 0` / `inset: 0` 之类的定位、或在 ≤ 760 px 下让 label `min-width` 不再叠加 gap）。**首屏优先 ±0，最多 +32 B**（D1268 ④）；改动必须做到不改 `AppBar.tsx`；超过 +32 B 或必须改 `AppBar.tsx` 时停下报 TL。

**验收**：

| # | 标准 | 证据 |
| --- | --- | --- |
| b1 | 真实 Chrome、经典滚动条、390 px，中英两种语言、教学说明开与关：`scrollWidth ≤ clientWidth` | PR 正文量测（改前改后各一组数字） |
| b2 | 390 px 下顶栏各控件仍可 Tab 到达，复选框点击区不小于 44 × 44 px（现有测试 `appbar-layout-gui.slow.test.ts:223–249` 不改且通过）；读屏名称仍为“显示教学说明” / 英文对应文字 | GUI 测试 |
| b3 | 在 `appbar-layout-gui.slow.test.ts` 的 390 px 用例里加一句页面不溢出断言（`expectNoOverflow` 口径）；它在覆盖滚动条下可能改前也通过，所以 b1 的真实 Chrome 量测是验收主证据 | GUI 测试 |
| b4 | 761–1179 px 与 ≥ 1180 px 顶栏外观不变（1180、768 宽截图与改前一致） | 截图 |
| b5 | 首屏 ≤ +32 B（优先 ±0） | Bundle measure |

## C UI-21 遗留（④a）

**事实**（`6761c79`）：

- `companies/companies.css:65–67` 注释写“≈ 191 and 203 px of the 1128 px table”，没说这是什么宽度；规则在 `:68–73`，徽标列 17.5%、✦ 列 18.5%（教材样例表）。
- 这两个数是**英文徽标与英文 ✦ 一行放下所需的宽度**。经典滚动条下表宽约 1113 px，两列约 195 / 206 px，英文只剩 5 / 3 px 余量。
- A 不会顺带修好 C：C 是教材样例表（`.textbook-table`），A 改的是主表；`.card` 有 `min-width: 0`，两表互不撑宽。

**方案**：

1. 改注释，说明 191 / 203 px 是英文一行所需宽度，并注明以 1440 px、面板收起、覆盖滚动条量得；经典滚动条下余量 5 / 3 px。注释在 CSS 中，构建后去掉，不影响 bundle。
2. 真实 Chrome、经典滚动条、1440、面板收起、英文重新量两列：徽标与 ✦ 各只有一个 `getClientRects()`（一行）。量得已经换行时，把 17.5% / 18.5% 提到 18% / 19%（**产品决定，PR 正文写明，评审确认**）；没换行时不改百分比。

**验收**：

| # | 标准 | 证据 |
| --- | --- | --- |
| c1 | 注释写明“英文一行所需宽度”与量测条件 | diff |
| c2 | 1440、面板收起，经典与覆盖滚动条、中英两种语言下，教材样例表的徽标与 ✦ 各占一行（`getClientRects().length === 1`），按钮不截断 | PR 正文量测 + 截图 |
| c3 | `companies.css` 重复选择器仍为 3（复算脚本 F 节） | 脚本输出 |

## D BlockedAwareInterpret 抽取（关闭，不做）

S73 Backlog 4 后半要求“抽取 BlockedAwareInterpret”，同时硬约束“保留现有 `blocked=` 调用接口，只改共用组件，不改各页调用”（D1268 ②，`S73.md:53`）。

**事实**：

- 被阻断的 ✦ 分支已经在共用组件里：`ai-interpret/interpret-button.tsx:35`（`blocked?: string`）、`:49–52`（`aria-disabled`、`title`、点击忽略），`close()` 在 `:65–68`；文件 76 行。
- 各页重复的是**计算阻断理由**的那部分：29 个页面各自写 `blockedReason(...)`，并在面板打开时返回 `undefined`（`|| opened)`，见复算 B 节；例：`AccountingPolicyChange.tsx:61–70`、`ErrorCorrection.tsx:56–65`）。各页的理由取决于本页的输入与文案，属于页面自己的逻辑。

**结论（PO）**：可共用的部分已经共用；剩下的理由计算按页不同，强行合并只会多一层参数。共用组件内部再拆一个 `BlockedAwareInterpret` 只是把 76 行分成两个文件，没有可测的收益。因此 **D 关闭，不做，也不退回 Backlog**。F 中“面板打开后输入失效”的共同行为放进共用组件（④d1），这是 #1091 评审想要的“被阻断分支只写一处”的实际收益。

## E FA-26 英文结果表（④b）

**事实**（`6761c79`）：

- 结果表已在自身的滚动容器里：`div.card.grid-wrap.scroll-hint`（`government-grant/government-grant-result.tsx:49–80`，结果区 `:100`）；外框 `.gg-results-body` 用 `minmax(0, 1fr)`（`government-grant/government-grant.css:4–13`）；`.gg-table th, .gg-table td { white-space: nowrap }`（`:41–44`）。
- 所以 S73 Backlog 6 的字面验收“表格留在外框内或在自己的 `.grid-wrap` 内滚动”在 `6761c79` 上**已经成立**（截至 #1099 合并时）。
- 实际缺陷（#1099 评审）：1440 px、面板打开（主区约 708 px）时，英文表头很长，只看得到 Year、Gross-method depreciation、Deferred income released、Gross-method net effect 四列，Net-method depreciation 与 Difference 要横向滚动；中文表头短，放得下。
- 表头文字：

| 键 | 英文 | 中文 |
| --- | --- | --- |
| `gg.year` | Year | 年度 |
| `gg.grossDepreciation` | Gross-method depreciation | 总额法折旧 |
| `gg.release` | Deferred income released | 递延收益摊销 |
| `gg.grossNet` | Gross-method net effect | 总额法净影响 |
| `gg.netDepreciation` | Net-method depreciation | 净额法折旧 |
| `gg.difference` | Difference | 差额 |

（英文 `government-grant/government-grant-labels-en.ts:37–44`，中文 `government-grant-labels.ts:40–47`。）

**根因**：表头与数字共用 `white-space: nowrap`，英文表头按一行计宽，决定了列宽。

**方案**：只改 `government-grant.css`：`.gg-table thead th { white-space: normal; overflow-wrap: normal; }`，数字单元格保持 `nowrap`。不改文案（缩短英文表头是文案决定，不在本项）。

**验收**：

| # | 标准 | 证据 |
| --- | --- | --- |
| e1 | 中英 × 1440（面板收起、打开）/ 390：表在 `.gg-results-body` 外框内，或只在自己的 `.grid-wrap` 内横向滚动；页面与 `main` 不横向溢出 | GUI 测试 + 截图 |
| e2 | 表头文字完整：每个 `th` 的 `scrollWidth ≤ clientWidth + 1`，不出现省略号；表头在词间换行，不在词中断开 | GUI 测试 |
| e3 | 英文、1440、面板打开、教材样例数据：6 列都在 `.grid-wrap` 可见区内（`expectInView` 口径，`infra/test/support/ai-interpret-layout.ts:58`）。若用输入上界（999,999,999.99）仍放不下，允许在 `.grid-wrap` 内横向滚动，但须满足 e2 | GUI 测试；上界情形截图 |
| e4 | `government-grant.css` 重复选择器仍为 0 | 脚本 F 节 |

**Demo 影响（报发布管理）**：截图脚本只在表溢出时补拍 74c / 74d（`scripts/capture/fa-assets-and-revenue.mjs:531`；假浏览器开关 `ERP_FAKE_GGOVERFLOW`）。修好后下一次 Demo 的截图数会从 360 变为 358；④b 的 PR 正文写明，由 TL 转发布管理确认是否改脚本里的预期数。

## F #1102 N6：输入失效后仍可请求解读（④d1、④d2）

**页面**：FA-35 会计差错更正 `/error-correction`（`error-correction/ErrorCorrection.tsx`）；FA-36 会计政策变更 `/accounting-policy-change`（`accounting-policy-change/AccountingPolicyChange.tsx`）。

**机制**（`6761c79`，已读代码核实）：

1. 两页都按 FAMA-42 的写法：`blockedReason` 在 `state.result || opened` 时返回 `undefined`（`AccountingPolicyChange.tsx:68`、`ErrorCorrection.tsx:63`）。即**面板打开后，页面不再给 ✦ 传 `blocked`**，面板也不关闭；按钮的 `key` 只含公司（`AccountingPolicyChange.tsx:107–121`、`ErrorCorrection.tsx:101–115`），`onToggle={setOpened}`（`:119`、`:113`）。
2. 这是有意的：D1120（`design/tasks/FAMA-42-support-allocation.md:98`、`:112`）规定面板打开后 ✦ 与发送都保持可用，输入不合法时由服务端拒绝（400）。
3. 面板里的“生成演示解读”是面板自己的发送按钮（`interpret-labels-zh.ts` `demoSend`），与 ✦ 不是同一个按钮；`use-interpret.ts:62–87` 的 `send()` 不做任何校验。
4. 服务端对不合法输入返回 400 `api.error.invalidRequest`（`infra/src/http/ai-assistant.ts:37–38`），不调用模型。
5. 面板对 400 走通用分支 `AiErrorBar`（`ai-interpret/interpret-panel.tsx:89–96`），映射到 `ai.error`：“AI 请求失败，输入已保留。请检查本地服务后重试。”（`ui/ai-labels.ts:67`；`ai-panel/ai-status-bars.tsx:14–25`）。**误导点在这里**：本地服务正常，错在页面输入。
6. 与 UI-18 第 7 步的区别：投资中心等页不用 `|| opened)`，变为阻断时按钮的 `key` 改变，已打开的面板随旧按钮卸载（`management/InvestmentCenter.tsx:55–56`、`:75`）；FA-35 / FA-36 是 28 个 FAMA-42 写法页面中的两个；收入确认（`revenue/RevenueRecognition.tsx:65–66`）用 `|| panel.open)`，作用相同。问题在这 29 页都存在（复算 B 节）。
7. **`blocked` 非空不等于输入失效**：这 29 页的 `blockedReason` 先返回“等待回答”的文字（`if (panel.pending) return …`，如 `AccountingPolicyChange.tsx:67`、`RevenueRecognition.tsx:65`），`pending` 由面板经 `onPanel` 报给页面。所以用户在面板里点发送后，页面立即给 ✦ 传一个非空 `blocked`（S57 规则 12：等待时 ✦ 不能收起面板）。行级 ✦（`ai-interpret/use-row-panel.ts:29–30` 的 `waiting`、`fx/use-rate-interpret.ts:54–58`）与变动成本法（`management/VariableCosting.tsx:117–118`）也只在自己的面板等待时阻断自己。规则若只看 `blocked`，每次发送都会关闭面板。

**做法：一条共用规则 + 去掉页面里的例外**（PO 决定，按 TL 要求“输入失效不发请求、提示指向输入”；覆盖 D1120 中“面板打开后 ✦ 与发送保持可用、由服务端拒绝”的部分）

D1120 留 `|| opened)` 的原因是：`blocked` 一旦非空，✦ 的点击被忽略（`interpret-button.tsx:50–52`），用户就无法用 ✦ 收起面板。所以修法分两步：

- **④d1（共用，只改 `ai-interpret/`）**
  1. `InterpretButton`：面板打开、`blocked` 非空、**且面板自己不在等待回答**时，按钮关闭面板，并调用 `onToggle(false)`；**不移焦点**（用户正在输入框里）。
     - **区分方法**（PO 选定，按 TL 裁定“只在输入失效时关闭，不因请求等待而关闭”）：按钮包一层传给面板的 `onPanel`，记下面板最近一次报告的 `pending`，再转给页面的 `onPanel`（页面没传时也包这一层）。面板的 `pending` 先于页面据此算出的 `blocked` 到达按钮，所以等待期间的“等待”文字一律不触发关闭。调用接口不变：不加新 prop，页面不改。
     - **不中止请求**：规则在等待期间不触发，所以按钮不中止请求；等待中输入失效的情形，等回答返回、`pending` 变为 `false` 后，页面给出输入失效的理由，规则再触发、关闭面板（用 `useLayoutEffect`，旧回答不会先画出来）。中止仍只走面板的“取消”与 `abortKey`。
     - 按状态判定（每次提交都检查“打开 + 非空 + 不在等待”），不按 `blocked` 的变化沿判定；具名函数，例如 `closesOnBlocked(open, blocked, pending)`。这与 UI-18 第 7 步投资中心“输入失效即关闭面板”的结果一致（那一页靠 `key` 换掉按钮实现，`management/InvestmentCenter.tsx:55–56`、`:75`；本项不改它）。
  2. F1 兜底：面板收到 400 且错误码为请求无效、**且** `"inputs" in target.scope` 时，不显示 `AiErrorBar`，改显示新文案（具名判定函数如 `invalidPageInputs(target, error)`，照 `staleTradePreview` 写法，`interpret-panel.tsx:112–123`；`MessageBar tone="danger" role="alert"`）：
     - 中文：“页面上的输入有误或未填完，本次没有发给 AI。请先在页面上改正输入，再生成解读。”
     - 英文：“Some inputs on this page are invalid or incomplete, so nothing was sent to the AI. Correct the inputs on the page, then try again.”
     
     兜底只在页面的前端校验与服务端校验不一致时出现（如数值上界）；按范围结构判定，贸易范围 10 个都不带 `inputs`（复算 C 节），其 400 文字不变。
  3. ④d1 单独合并也安全（`6761c79` 上逐个核对了全部 58 个 `blocked=` 文件）。在面板已打开、且面板不在等待回答时，没有一个页面会传非空的 `blocked`：
     - 29 页（28 个 `|| opened`、收入确认 `|| panel.open`）：打开后只在等待时返回“等待”文字；
     - 4 个行级 ✦（科目、维度、贸易主数据、汇率）与变动成本法：只在自己的面板等待时阻断自己；
     - 其余 23 页（投资中心、转移定价、各计算器等）：一旦阻断，按钮的 `key` 就换掉，面板随旧按钮卸载；
     - `companies/textbook-samples.tsx`：`blocked` 不传给 `InterpretButton`。

     所以第 1 点在 ④d2 之前不会触发，第 2 点立即修正误导文字。开 PR 前在实际 main 上重新核对一遍，名单写进 PR 正文；发现例外就停下报 PO。
- **④d2（页面，29 个文件）**：28 个页面的 `blockedReason` 去掉 `|| opened`（复算 B 节逐个列出），收入确认去掉 `|| panel.open`（`RevenueRecognition.tsx:66`，它没有 `opened` 状态可删）；`if (panel.pending) return` 这一行保留；`blocked=` 调用处不改；因此变为不可用的 `opened` 状态、`onToggle={setOpened}` 与相关 `useResetOnCompanyChange` 一并删除（只删因此失效的代码，没有失效的保留）。锁定 D1120 行为的测试按新规则改写（见“拆分”④d2 的测试清单）。
- **④d2 的例外：现金预测（`cash-forecast/CashForecast.tsx:64–73`，TL 裁定，D1273 ⑨）**：它的 `blockedReason` 除了 pending 与输入有误（`state.issues.length > 0` → `cf.fixFields`），还在读取进行中返回 `cf.calculating`、读取失败或无结果时返回 `cf.noResult`。如果照其他 28 页只去掉 `|| opened`，这两种**不是输入问题**的理由也会让 ④d1 关闭面板。规则：面板只因输入问题（`issues.length > 0`）关闭；读取进行中或失败时面板保持打开，与 B1“等待不关闭”一致。写法由开发定，例如先判 `issues` 再判 `state.current || opened`；这样 `opened` 仍然有用，应保留（u7 的“不留失效 `opened`”对本页不适用）。面板未打开时三种理由的判定与改前相同。预算：本页路由与 chunk 各 ≤ +16 B，其余 28 页仍 `=+0`。**已知限制（TL 已接受，D1273 ⑨）**：首次按 ✦ 时面板模块仍在懒加载；若这段时间里发生一次有效的输入修改（触发读取），面板不会出现，也不发请求；读取返回后再按 ✦，面板正常打开（成因：只在 ④d2 用面板回报的 `panel.open` 一类状态判“已打开”时出现——懒加载完成前面板尚未回报，读取中的 `cf.calculating` 会让 ✦ 被阻断；按 F 节示例沿用 `onToggle={setOpened}`（`CashForecast.tsx:125`），点击时 `opened` 即为 true，不出现此限制。PR 正文须写明采用哪种写法）。预算不因此改变。

改后行为（29 页一致，与投资中心一致）：输入失效 → ✦ 立即变为被阻断、面板关闭、不发请求；页面上的阻断说明（如 `AccountingPolicyChange.tsx:123`）与 ✦ 的 `title` 指向输入；改正后 ✦ 恢复可用，再按 ✦ 重新打开。代价：用户为了改写而清空某个输入时，已有的演示解读会收起，需要重新生成——与 D1272 已接受的投资中心行为相同，且旧解读对应的是旧输入，保留反而误导。

**改前 / 改后**（D1273 ②，覆盖 D1120 的 `|| opened`，超出 D1268 ②“不改调用方”的范围，TL 已批准）：

| 情形 | 改前（`6761c79`，29 页：28 个 `\|\| opened`、收入确认 `\|\| panel.open`） | 改后（④d1 + ④d2） |
| --- | --- | --- |
| 面板未打开，输入失效 | ✦ 被阻断（`aria-disabled`、`title` 为理由），点击无效 | 不变 |
| 面板已打开、输入有效，点击发送 | 等待期间 ✦ 被阻断（等待文字），面板保持打开，回答正常显示 | 不变：等待文字不触发关闭，请求不中止，回答显示后面板仍打开、✦ 恢复可用 |
| 面板已打开，输入失效 | 页面不传 `blocked`，✦ 与面板都保持可用；面板内“生成演示解读”可点 | 页面照常传 `blocked`；按钮随即关闭面板，焦点留在输入框 |
| 面板已打开、输入失效后点击发送 | POST `/ai/interpret` → 400，面板显示“AI 请求失败……请检查本地服务” | 面板已关闭，发不出请求；✦ 被阻断，页面阻断说明指向输入 |
| 面板等待回答时输入失效 | 请求继续，返回旧输入的解读；面板保持打开 | 请求继续（不中止）；回答返回、等待结束后面板随即关闭，旧回答不显示，不出现错误条 |
| 现金预测：面板已打开、输入无误，读取进行中或读取失败（`cf.calculating` / `cf.noResult`） | 页面不传 `blocked`，面板保持打开 | 不变：这两种理由不关闭面板；只有输入有误（`cf.fixFields`）才关闭（TL 裁定，D1273 ⑨） |
| 前后端校验不一致，仍收到 400（带 `inputs` 的范围） | “AI 请求失败……请检查本地服务” | “页面上的输入有误或未填完，本次没有发给 AI……”（F1 兜底） |
| 贸易范围 400、其他状态码、网络错误 | 原文字 | 不变 |
| 用 ✦ 收起已打开的面板（输入有效） | 可以 | 不变 |
| 投资中心、转移定价（D1272，`key` 换按钮） | 输入失效即关闭 | 不变（两种实现结果一致，本项不改这两页） |

**验收（F）**：

| # | 标准 | 证据 |
| --- | --- | --- |
| f1 | FA-35、FA-36 及抽 2 个其他 `\|\| opened` 页面（政府补助、借款费用），中英：填好 → ✦ 打开面板 → 清空一个必填输入：面板关闭，✦ `aria-disabled="true"`、`title` 等于页面上的阻断说明；随后点击 ✦ 或按 Enter，Network 中**没有** `/api/v1/ai/interpret` 请求 | 真实 Chrome HAR / 截图；组件测试（`interpret-button` 测试：打开后 `blocked` 变非空 → 面板卸载、`onToggle(false)` 被调用、焦点仍在原输入框、`fetch` 未被调用） |
| f2 | **等待回答不关闭面板**：打开面板 → 发送；等待期间页面按 pending 优先传入“等待”文字作 `blocked`：面板不关闭、请求不中止、`onToggle` 未被以 `false` 调用；回答返回后显示在面板里，面板仍打开。29 页中抽 FA-35、FA-36、收入确认在真实 Chrome 各发送一次，结果相同 | 组件测试（模拟 pending 优先的 `blocked`）+ 真实 Chrome |
| f8 | 等待回答时输入失效：请求只发一次、不中止；回答返回后面板关闭、旧回答不显示，不出现错误条；改正后 ✦ 恢复可用 | 组件测试 |
| f3 | 改正输入后 ✦ 恢复可用，打开面板、发送，正常出演示解读 | 组件测试 + 真实 Chrome |
| f4 | F1 兜底：带 `inputs` 的范围遇 400 请求无效时显示新文案（逐字等于文案键），**不出现**“请检查本地服务”/“check the local service”；输入保留；焦点按现行 FOCUS-03（`interpret-panel.tsx` 的 `useSendFocus`：出错后移到问题输入框）回到**问题输入框**，不是发送按钮（TL 裁定，D1273 ⑧） | 扩展 `web/test/ai-interpret-panel.test.tsx`：一个带 `inputs` 的范围 + 400，一个贸易范围 + 400 仍是 `ai.error` |
| f5 | 贸易范围 400 及其他状态码（409、500、网络错误）的文字不变：`action-interpret.test.tsx`、`settlement-interpret.test.tsx` 不改且通过 | CI |
| f6 | ④d2 后 `git grep -n "|| opened" -- packages/web/src` 只剩 `period-close/close-commands.ts:138`（与 ✦ 无关），以及现金预测按例外写法保留的那一处（若有）；`blocked=` 文件数不变 | 复算脚本 |
| f7 | 键盘：Tab 到 ✦、Enter 打开、Tab 回输入框清空，焦点不被抢走；Tab 回 ✦，Enter 不打开 | 真实 Chrome |
| f9 | 现金预测（④d2 例外，D1273 ⑨）：面板打开后，使读取进行中、使读取失败或无结果，面板都不关闭；把输入改为有误，面板关闭，✦ 的 `title` 为 `cf.fixFields` 的文字；面板未打开时三种理由与改前相同 | 现金预测组件测试（三种情形各一）+ 真实 Chrome 中英各一次 |
| f10 | F1（#1114，D1273 ⑩）：面板等待回答时输入失效，点面板“取消”→ 面板关闭、请求中止，`document.activeElement` 为该面板的 ✦；f1 的情形（焦点在页面字段）焦点仍留在字段 | `web/test/ai-interpret-on-panel.test.tsx` |

## G #1102 N4：`expectInViewport` 扣除顶栏（④c）

**事实**：`infra/test/support/textbook-walkthrough-fa36-view.ts:26–34` 的 `expectInViewport` 判定 `box.top >= 0`（`:32`），在 `:45–47` 被 `expectOpenInView` / `expectFa36InView` 使用。顶栏 sticky、高 `--appbar-h: 48px`（`theme/tokens.css:49`、`theme/shell.css:29`），被顶栏盖住的元素也会通过；仓库内没有 `scroll-padding-top`，Tab 聚焦滚动时元素可能停在顶栏下。

**方案**：在浏览器里读 `getComputedStyle(document.documentElement).getPropertyValue("--appbar-h")`，改为 `top >= appBar`。先例：`infra/test/support/ai-interpret-layout.ts:106`、`:184`。不写死 48。

**验收**：

| # | 标准 | 证据 |
| --- | --- | --- |
| g1 | `expectInViewport` 用 `--appbar-h` 取值判定 `top`，没有字面量 48 | diff |
| g2 | FA 教材走查（`textbook-walkthrough-fa36.ts`）在 CI 的 Full 中通过。若因此失败，说明 ✦ 或面板确实停在顶栏下，停下报 TL，不放宽判定 | Full run 链接 |

## H #1104 N1：合并 `explainDescribedBy`（④c）

**事实**：`web/test/investment-center-support.ts:20–22` 与 `web/test/transfer-pricing-support.ts:18–20` 各定义一个 `explainDescribedBy(t, reason)`，只差文案键；`web/test/asset-interpret-blocked-support.ts`（56 行）的 `expectBlockedAndDescribed`（`:25`）在 `:30` 已有同样的 `getByRole("button", { name, description })` 判定。

**方案**：在 `asset-interpret-blocked-support.ts` 导出 `explainDescribedBy(label, reason)`（参数为 ✦ 的 label 文字，不再传 `t`），`expectBlockedAndDescribed` 内部复用它；删除两处旧定义，改 4 个调用点：`investment-center.test.tsx:26`、`:231`，`transfer-pricing.test.tsx:17`、`:155`。

**验收**：

| # | 标准 | 证据 |
| --- | --- | --- |
| h1 | `git grep -n "explainDescribedBy ="` 在 `packages/web/test` 下只剩 1 处定义（复算脚本 E 节只列 1 行） | 脚本输出 |
| h2 | 两个测试文件的用例数与断言文字不变，CI 通过 | CI |

## I 投资中心 1440 × 900 首行结果（④b）

**事实**（`6761c79`）：

- #1104 量得：1440 × 900 可用态 Tab 到 ✦ 后，结果表首行位于 874–918 px，底边越过 900 px 视口；在 base `7ba7918` 上相同，与 UI-18 第 7 步无关。
- 页面自上而下（`management/InvestmentCenter.tsx:27–38`、`:100–120`）：PageHeader → MessageBar `center.noJournal` → TeachingTip → 输入卡 → 结果区。
- 输入卡（`management/investment-center-inputs.tsx`）是左右两个 `fieldset`（`.investment-blocks` 两列，`management/investment-center.css`）：中心块 4 个字段竖排（每个字段 = label + 输入框 + 提示），项目块 2 个。**中心块决定了输入卡的高度**。

**根因（推断）**：中心块 4 个字段单列竖排，比项目块高约两行字段；页面头部与提示条再占去约 200 px，结果首行因此差约 18 px 落出视口。

**方案（最小改动，产品决定，须 PO 确认）**：只改 `investment-center.css`，让 `.investment-block` 内的字段按自动列排布，例如 `grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr))`；1440 下中心块变成两列两行，预计省下约一行字段（约 80 px），远多于需要的 18 px。390 px 下仍为单列。开工先在真实 Chrome 量改前的输入卡高度与各块高度，写进 PR 正文；若量测显示主因在头部（例如提示条），停下报 PO，不改头部。

**验收**：

| # | 标准 | 证据 |
| --- | --- | --- |
| i1 | 1440 × 900 与 1440 × 1000，中英两种语言，教学说明开启，载入教材样例 → Tab 到 ✦：结果表首行 `top ≥ 48`（`--appbar-h`）且 `bottom ≤ innerHeight` | GUI 测试（扩展现有投资中心 GUI 测试；无则在 PR 正文真实 Chrome 量测）+ 数字写进 PR 正文 |
| i2 | 390 px：输入单列，页面不横向溢出；字段的 label、输入框、提示对应关系不变（`aria-describedby` 不变） | 截图 + 现有组件测试不改且通过 |
| i3 | 1180 px 与 768 高：输入卡不出现单个字段被挤到不足 11rem 的情况；截图 | 截图 |
| i4 | `investment-center.css` 重复选择器仍为 0 | 脚本 F 节 |

## 拆分

文件集合互不相交，每个子 PR 都不超过一次可评审的量（④d2 文件多，但每页只删一行条件与随之失效的状态，评审按同一模式逐页核对）。

| 子 PR | 项 | 冲突域（改动文件） | 独立 QA |
| --- | --- | --- | --- |
| ④a | A、C、B | `companies/companies.css`；`theme/shell.css`；测试 `infra/test/http/companies-textbook-gui.slow.test.ts`、`infra/test/http/appbar-layout-gui.slow.test.ts`（必要时 `infra/test/support/appbar-fit.ts`） | 需要 |
| ④b | E、I | `government-grant/government-grant.css`；`management/investment-center.css`；测试只扩展两页现有的 infra GUI 测试（如 `infra/test/support/textbook-walkthrough-fa26.ts`、`textbook-walkthrough-ma13.ts`，以 PR 正文列出为准）；**不得**改 `web/test/investment-center*`（④c）或 ④d2 列出的文件 | 需要 |
| ④c | G、H | `infra/test/support/textbook-walkthrough-fa36-view.ts`；`web/test/asset-interpret-blocked-support.ts`、`web/test/investment-center-support.ts`、`web/test/transfer-pricing-support.ts`、`web/test/investment-center.test.tsx`、`web/test/transfer-pricing.test.tsx` | 不需要 |
| ④d1 | F（共用：阻断且不在等待即关闭 + F1 兜底） | `ai-interpret/interpret-button.tsx`、`ai-interpret/interpret-panel.tsx`、`ai-interpret/interpret-labels-zh.ts`、`ai-interpret/interpret-labels-en.ts`；测试 `web/test/ai-interpret-panel.test.tsx` 与现有 `interpret-button` 测试文件（以 `git grep -l InterpretButton -- packages/web/test` 中直接测按钮的那个为准） | 需要 |
| ④d2 | F（29 页：28 页去掉 `\|\| opened`、收入确认去掉 `\|\| panel.open`） | 复算 B 节列出的 28 个页面 `.tsx`（不含 `period-close/close-commands.ts`）与 `revenue/RevenueRecognition.tsx`；测试：锁定 D1120 行为的现有测试，`6761c79` 上用 `git grep -l -i -E "D1120\|while the panel is open\|stays (usable\|enabled)"` 找到的 web / infra 测试，**另加** grep 不命中的 `high-low-keys.test.tsx`、`sales-mix-keys.test.tsx` 与收入确认测试中锁定“面板打开后 ✦ 可用”的用例（如 `support-allocation*.test.tsx`、`high-low-keys.test.tsx`、`sales-mix-keys.test.tsx`、`share-based-payment.test.tsx`、`infra/test/support/textbook-walkthrough-fa36.ts`、`textbook-walkthrough-ma17.ts`），以 PR 正文逐个列出为准；**不得**改 ④c 的文件（`textbook-walkthrough-fa36-view.ts`、`asset-interpret-blocked-support.ts`、`investment-center-support.ts`、`transfer-pricing-support.ts`） | 需要（与 ④d1 一起验） |

- 核对相交：I 只改 `investment-center.css`，H 只改投资中心的**测试支撑**文件，两者不相交；E 改 `government-grant.css`，④d2 改 `GovernmentGrant.tsx`，不是同一文件；④d2 的 29 页不含投资中心与转移定价。④d2 若发现必须改 ④a–④c 的文件，停下报 TL。`AppBar.tsx`、`Companies.tsx` 只在量测否定 CSS 方案时才进入 ④a，进入前报 TL。
- 不新增测试文件；若必须新增，`scripts/test-shard-weights.json` 加键（该文件即成为共享冲突文件，须与其他子 PR 错开合并）。
- **顺序：两条线并行，同时最多 2 个开发**：TL 已按 D1273 ④ 裁定。
  - **线 1**：④d1 → ④d2。④d2 必须在 ④d1 合并后开工：去掉 `|| opened` / `|| panel.open` 后，若按钮还不会“阻断且不在等待即关闭”，✦ 被阻断时就无法用 ✦ 收起面板。
  - **线 2**：④c → ④a → ④b（线内串行，只是一个开发的先后；三者互不依赖，TL 可调换）。
  - **可并行的依据**：① 文件：线 2 三个子 PR 的文件与 ④d1、④d2 都不相交（见上表与“核对相交”）；② 预算：Bundle measure 按每个 PR 自己的 base 计差，各子 PR 预算的键互不重叠——首屏 +32 只属 ④a，`interpret-panel` 与 `_interpret-button.js` 只属 ④d1，`Companies.css` / `index.css` 只属 ④a，`GovernmentGrant.css` / `InvestmentCenter.css` 只属 ④b，④d2 只会缩小 29 个页面路由，④c 不进 bundle；所以可分别计算。D1273 ⑤ 改定后，④d1 的 87 个 ✦ 页面路由键与 ④b 的政府补助、投资中心路由键（及 ④a 的公司页路由键，它也在 87 个之内）重叠，但每个 PR 只对自己的 base 计差：先合并的一方的变化已在后合并一方的 base 里，各自的预算互不叠加，仍可分别计算。后合并的 PR rebase 后在实际 base 上重跑 Bundle measure 与复算脚本（开工顺序第 4 步）。
  - **必须改为串行的情形**：任一子 PR 需要新增测试文件（`scripts/test-shard-weights.json` 是共享文件），或需要改另一线已列出的文件——停下报 TL，改为等对方合并后再开工。

## 测试

- 优先扩展现有测试文件（见各节）；不在本地跑 Vitest（规则 16），GUI / slow 只在 CI 跑。
- 经典滚动条只能在真实 Chrome 中量（A、B、C），GUI 测试只能锁覆盖滚动条情形，所以真实 Chrome 量测是这三项的主证据。
- ④c 改的是测试本身：须在 PR 正文贴出 Full run 中 FA 教材走查、投资中心、转移定价相关用例通过的链接。
- 推送前：`node scripts/slot/preflight.mjs --root .`、`npm run typecheck`、Biome 格式化。

## 真实 Chrome 自查（D1253 ①）

- **窄屏：适用**（④a、④b）。390 px 中英各量页面横向溢出（B、E、I）与主表、结果表（A、E）；经典滚动条（Windows 默认）下量 A、B、C。
- **往返：适用**（④d2）。FA-35、FA-36 各一次：新页面文档 → 填好输入 → 按 ✦ 打开面板 → 清空一个必填输入 → 确认面板关闭、✦ 被阻断、Network 无请求 → 改正输入后再打开、发送。
- **④c 不适用**：只改测试代码，没有界面变化。

结果写进 PR 正文（截图或录屏链接 + 一句结论）。

## 独立 QA

- **④a（需要）**：真实 Chrome，经典滚动条与覆盖滚动条；A、C：1440 × 900 面板收起与打开、1180，中英，生成 3 家教材样例公司（临时账簿）；B：390 px 中英、教学说明开关、Tab 走一遍顶栏；红绿主题各一次。
- **④b（需要）**：E：中英 × 1440（面板收起、打开）/ 390，教材样例与输入上界；I：1440 × 900、1440 × 1000、390、1440 × 768（可选），中英，Tab 到 ✦ 后量首行位置；红绿主题各一次。
- **④d1 + ④d2（需要，在 ④d2 合并前对 ④d2 head 做一次，覆盖两者）**：FA-35、FA-36、收入确认及政府补助、借款费用、一个管理会计页（如分步法支持部门分配）、现金预测（f9；另按已知限制核对：首次按 ✦ 后、面板出现前修改一个输入，按 PR 正文写明的写法核对：沿用 `opened` 时面板应正常出现；用 `panel.open` 一类写法时面板不出现、Network 无请求，读取返回后再按 ✦ 面板正常打开，记为已知限制而非缺陷），中英：f1–f3、f7、f8（f2 的“发送 → 正常回答、面板保持打开”每页都做）；Network 面板核对输入失效后无 `/ai/interpret` 请求；抽 1 个贸易页面确认 400 文字不变（f5）；红绿主题各一次。④d1 单独合并时只做组件测试与评审，不单独排 QA。
- **④c（不需要）**：只改测试支撑代码，不改产品代码与界面；正确性由 CI 与 Full 中相关用例通过证明，评审逐行核对即可。

QA 不读真实旧账簿、4173 账簿或 `.bak`，只用临时账簿。

## 首屏与 bundle

首屏基线：v0.47.0 为 153,467 B（`S73.md:19`）；FAMA-69（#1102）实测 +83 B（run 49976683182）→ **`6761c79` 为 153,550 B**；UI-18 第 7 步（#1104）±0（run 49979847377）。硬上限 154,700 B，当前余量 1,150 B；D1076 ④ 要求余量 ≥ 1,024 B。S73 合计 ≤ +209 B，④ **首屏 ≤ +32 B**（D1268 ④）；全部做完后余量不少于 1,118 B。

| 子 PR | 首屏 | 路由 / chunk | 说明 |
| --- | --- | --- | --- |
| ④a | ≤ +32（优先 ±0） | `assets/index.css` ≤ +32；`assets/Companies.css` ≤ +48；`src/companies/Companies.tsx` 路由与 chunk ±0 | `shell.css` 在首屏 `assets/index.css`（`main.tsx:4`）；公司页懒加载（`app/lazy-pages.ts:65`） |
| ④b | ±0 | `assets/GovernmentGrant.css` ≤ +48；`assets/InvestmentCenter.css` ≤ +64；两页 tsx 路由与 chunk ±0 | — |
| ④c | 不测 | — | 只改测试，不进 bundle；PR 正文写明不跑 Bundle measure 的理由 |
| ④d1 | +0 | `src/ai-interpret/interpret-panel.tsx` 路由与 chunk ≤ +200；`_interpret-button.js` ≤ +74；共用按钮 chunk 的 87 个 ✦ 页面路由各 ≤ +74（TL 按 #1108 实测改定，D1273 ⑤） | 中英文案打包在面板 chunk 内；按钮多一个“阻断且不在等待即关闭”的 layout effect 与包一层 `onPanel` |
| ④d2 | +0 | 28 个页面 chunk 各 `=+0`（只会缩小）；路由各 `=+0`；现金预测（例外，F 节）路由与 chunk 各 ≤ +16（TL 裁定，D1273 ⑨）（28 页 `=+0` 的理由：④d2 在 ④d1 合并后开工，base 已含 ④d1 的 +74，TL 所说“+74 减去本页缩小量”即对 base 只缩小；写 `+74` 会让每页再长 74 B 而门禁不报） | 每页删除代码；按 README 规则逐页写 `--route k=+0 --chunk k=+0` |

`budgets` 语法（`scripts/measure/README.md:75–85`）：`+N` 表示最多增加 N、减少不限；`N` 或 `±N` 为绝对界；**没有列出的项一律须 ±0，减少也算失败**；写了不存在的键以退出码 2 失败（`:65–73`）。所以允许缩小的路由要同时写 `--route <key>=+0 --chunk <key>=+0`（例 `:24–27`）。各子 PR 的整串：

```text
④a: --first-screen +32 --chunk assets/index.css=+32 --chunk assets/Companies.css=+48 --route src/companies/Companies.tsx=+0 --chunk src/companies/Companies.tsx=+0
④b: --first-screen 0 --chunk assets/GovernmentGrant.css=+48 --chunk assets/InvestmentCenter.css=+64 --route src/government-grant/GovernmentGrant.tsx=+0 --chunk src/government-grant/GovernmentGrant.tsx=+0 --route src/management/InvestmentCenter.tsx=+0 --chunk src/management/InvestmentCenter.tsx=+0
④d1: --first-screen 0 --route src/ai-interpret/interpret-panel.tsx=+200 --chunk src/ai-interpret/interpret-panel.tsx=+200 --chunk _interpret-button.js=+74 加 87 个 ✦ 页面各 --route src/<页面>.tsx=+74（PR 正文贴整串）
④d2: --first-screen 0 加 28 个页面各 --route src/<页面>.tsx=+0 --chunk src/<页面>.tsx=+0，加 --route src/cash-forecast/CashForecast.tsx=+16 --chunk src/cash-forecast/CashForecast.tsx=+16（键名以 Bundle measure 预算表为准，PR 正文贴整串）
```

- 键名已在 `Bundle measure` run [49979847377](https://github.com/lingshf/ai-native-erp/actions/runs/49979847377)（#1104）的预算表中核对：`assets/index.css`、`assets/Companies.css`、`assets/GovernmentGrant.css`、`assets/InvestmentCenter.css`、`assets/interpret-panel.css`，以及 `src/companies/Companies.tsx`、`src/government-grant/GovernmentGrant.tsx`、`src/management/InvestmentCenter.tsx`、`src/ai-interpret/interpret-panel.tsx` 的 `route` 与 `chunk` 行。
- CSS 预算按方案的规则数估算（一条规则约 +20–40 B gzip），是上限不是目标；实测超出时停下报 PO 与 TL，不自行放宽。
- ④d1 原估计面板 +160、`_interpret-button.js` +48，且漏列了共用按钮 chunk 的 87 个 ✦ 页面路由；#1108 实测为 +199 与 +74，TL 改定为面板 ≤ +200、按钮 ≤ +74、87 个页面路由各 ≤ +74、首屏 +0（D1273 ⑤）。今后改共用 chunk 的预算须列出所有引用它的路由。实测超出时停下报 PO 与 TL。
- PR 正文附 run 链接、作业摘要中的 `budgets:` 行与 `RESULT` 行，并写开 PR 时实际 main 的首屏数字。

## 开工顺序

1. D1273 已裁定（范围、F 的做法与对 D1120 的覆盖、D 的关闭、预算、QA 范围），可开工。
2. 每个子 PR 开工前：在实际 main 上重跑复算脚本，**重算全站 `blocked=` 文件数**与首屏数字（以最新 main 的 Bundle measure 报告为准），写进 PR 正文；与本书（58 个文件 / 153,550 B）不同时以实际为准并说明来源。
3. 按“拆分”的两条线（线 1 ④d1 → ④d2，线 2 ④c → ④a → ④b，同时最多 2 个开发）；④a、④b 先做量测（A、B、C、I 的“量测”段），量测否定本书的根因推断时停下报 PO。
4. 开 PR 前再重算一次（步骤 2），推送前跑 preflight、typecheck、Biome。

## 验收（各子 PR 共用）

| # | 标准 | 证据 |
| --- | --- | --- |
| u1 | 各节验收表（a、b、c、e、f、g、h、i）全部成立，或写明“不适用”的理由 | PR 正文 |
| u2 | 复算脚本在最终 head 上：F 节 `files above 6761c79: 0`；④c 的 E 节 `explainDescribedBy` 只剩 1 处、`top >= 0` 为 0 处；`blocked=` 数与开工时相同（本项不加不减）；④d2 后 f6 成立 | 脚本输出 |
| u3 | bundle 按“首屏与 bundle”的整串，`RESULT: PASS`（④c 免） | run 链接 |
| u4 | 中英 × 红绿四种组合各至少一张截图，覆盖本子 PR 改动的页面 | PR 截图 |
| u5 | 请求评审前，最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或写明仍在跑的项（D1223 ④） | run 链接 |
| u6 | 可读性（下节）5 条的量测结果写进 PR 正文 | PR 正文 |
| u7 | 代码可读性：新增或改动的函数 ≤ 30 行且具名（F1 的判定函数照 `staleTradePreview` 写成具名函数）；`interpret-panel.tsx` 改后 ≤ 282 行（现 260 行）、`interpret-button.tsx` ≤ 100 行（现 76 行）；④d2 不留失效的 `opened` 状态与回调（现金预测按例外写法仍需要 `opened` 时保留）；测试辅助无重复定义（h1）；不新增重复选择器（u2）；注释只写在需要解释“为什么”的地方（C 的宽度口径、A 的 `overflow-wrap: normal`、F1 的“带 `inputs` 的范围”） | 评审 |
| u8 | DoD 逐条勾选，不适用的写明理由；PR 正文的勾选与评审状态与实际一致（D1230） | PR 正文 |

## AI 能力在界面上的体现

（S73 “每个任务书必须写的两节”，逐条作答。）

1. **✦ 的状态如实反映 AI 能否解读**：58 个文件里 `blocked=` 的调用不改；④d2 之后，面板打开与否不再影响阻断——输入失效时 ✦ 一律被阻断、可聚焦、`aria-disabled="true"`、`title` 等于可见理由（`interpret-button.tsx:49–52`），全站一种规则。
2. **不把输入问题说成 AI 故障（F）**：改前，输入失效后在面板里请求解读，服务端拒绝（400、未调用模型），面板却说“AI 请求失败……请检查本地服务”。改后，输入失效时根本不发请求，面板收起，页面上的说明指向要改的输入；万一前后端校验不一致仍收到 400，面板显示“页面上的输入有误或未填完，本次没有发给 AI”。贸易页的文字不变。
3. **面板行为可预期**：面板只对应当前有效的输入——输入失效即收起（29 页与投资中心一致），等待回答时不收起，不会留下与页面数字对不上的旧解读。测试辅助改为扣除 48 px 顶栏（G），今后“✦ / 面板在视口内”的断言不会把被顶栏盖住的按钮算作可见。
4. **AI 解读的入口与结果看得全**：I 让投资中心在 1440 × 900 下 Tab 到 ✦ 时，✦ 所解读的结果首行同时在视口内；E 让政府补助英文结果表的 6 列表头完整可读，AI 解读引用的“差额”列不再藏在横向滚动后面；A 让公司页末列“打开 / 已选”可见。这些不改 AI 的内容，只让用户能对照 AI 说的数字看到原表。

## 可读性

（S73 “每个任务书必须写的两节”的 5 条可测条目；结果写进 PR 正文，见 u6。）

1. **不截断**：A 主表末列、E 的 6 个表头、C 的徽标与 ✦、B 的顶栏复选框、F1 的新文案，在中英两种语言、1440 与 390 下 `scrollWidth ≤ clientWidth + 1`，无省略号；表头与名称在词间换行，不在词中断开（`overflow-wrap: normal`）。
2. **在视口内（扣除顶栏）**：I 的结果首行、F 的面板文字、G 改后的走查断言，在 1440 × 900 与 1440 × 1000 下满足 `top ≥ 48`（`--appbar-h`，`theme/tokens.css:49`；顶栏 sticky，`theme/shell.css:29`）且 `bottom ≤ innerHeight`，横向落在 `main` 内（`expectInView` 口径，`infra/test/support/ai-interpret-layout.ts:58`）。
3. **390 与 1440 不横向溢出**：390 px 下 B、E、I 与公司页 `document.documentElement.scrollWidth ≤ clientWidth`（经典滚动条下量，B 的主证据）；1440 下 A、E 的表格只在自己的 `.grid-wrap` 内滚动（`expectNoOverflow` 口径，`ai-interpret-layout.ts:77`）。
4. **768 高**：投资中心与政府补助在 1440 × 768 下截图，确认输入卡与结果区布局无重叠（I 的输入排布改动在低视口下不出现字段挤压）；1440 × 768 首行是否在视口内只记录、不作验收。
5. **中英、红绿**：所有截图覆盖 zh-red、zh-green、en-red、en-green 四种组合各至少一次；F1 兜底文案中英逐字等于文案键，用 `danger` 色调（主题变量），不写颜色值。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1273 | S73 ④ UI 收尾（TL 已裁定，照提议通过；每个子 PR 开工与开 PR 前按实际 main 重算全站 `blocked=` 文件数与首屏）：<br>① **范围**：A 公司主表末列、B 390 px 顶栏复选框溢出、C UI-21 注释口径与经典滚动条复量、E FA-26 英文结果表头换行、F 输入失效不发解读请求、G 走查视口断言扣除 `--appbar-h`、H 合并 `explainDescribedBy`、I 投资中心 1440 × 900 首行结果进视口；<br>② **F 的做法**：共用 `InterpretButton` 在面板打开、`blocked` 非空且面板不在等待回答时关闭面板（按钮包一层 `onPanel` 记下面板的 `pending`，等待中的“等待”理由不触发，不中止请求）、不移焦点；29 个页面的 `blockedReason` 去掉 `\|\| opened`（28 页）或 `\|\| panel.open`（收入确认），`blocked=` 调用处不改；覆盖 D1120 的 `\|\| opened` 写法，超出 D1268 ②“不改调用方”的范围，改前 / 改后见 F 节表；另加兜底：带 `inputs` 的范围遇 400 请求无效时面板说“输入有误、未发给 AI”，贸易范围文字不变；<br>③ **D 关闭**：被阻断分支已在共用组件，各页理由计算按页不同，不抽取、不退回 Backlog；<br>④ **拆分与顺序**：④d1（共用 ✦ 与面板）、④d2（29 页）、④c（G、H，只改测试）、④a（A、C、B）、④b（E、I）五个文件不相交的子 PR；两条线并行、同时最多 2 个开发：线 1 ④d1 → ④d2，线 2 ④c → ④a → ④b；需新增测试文件或改另一线文件时改为串行<br>⑤ **预算**：首屏合计 ≤ +32 B（`6761c79` 为 153,550 B），④d1 面板路由与 chunk ≤ +200 B、`_interpret-button.js` ≤ +74 B、87 个 ✦ 页面路由各 ≤ +74 B、首屏 +0（TL 按 #1108 实测改定，原 +160 / +48 偏低且漏列页面路由）；④d2 的 28 个页面路由与 chunk 各 `=+0`（base 已含 ④d1 的 +74，对 base 只缩小），现金预测路由与 chunk 各 ≤ +16 B（⑨）；CSS 预算为上限；<br>⑥ **QA**：④a、④b 与 ④d1 + ④d2（合做一次）需要独立 QA，④c 不需要；<br>⑦ **后续**：#1102 N1、N2、N3、N5、N7 排在 ④ 与 S74 第一项之后；`6761c79` 上 `blocked=` 为 58 个文件 / 59 行；<br>⑧ **f4 焦点**：带 `inputs` 的范围遇 400 后，焦点按现行 FOCUS-03 移到问题输入框，不是发送按钮（TL 裁定）；<br>⑨ **④d2 现金预测例外**（TL 裁定）：`CashForecast.tsx` 的 `blockedReason` 另有 `cf.calculating` / `cf.noResult`；面板只因输入问题（`issues.length > 0`）关闭，读取进行中或失败时保持打开（与 B1 一致）；该页路由与 chunk ≤ +16 B，其余 28 页 `=+0`；已知限制（TL 已接受）：首次按 ✦ 时面板模块仍在懒加载；若这段时间里发生一次有效的输入修改（触发读取），面板不会出现，也不发请求；读取返回后再按 ✦，面板正常打开（成因：只在 ④d2 用面板回报的 `panel.open` 一类状态判“已打开”时出现——懒加载完成前面板尚未回报，读取中的 `cf.calculating` 会让 ✦ 被阻断；按 F 节示例沿用 `onToggle={setOpened}`（`CashForecast.tsx:125`），点击时 `opened` 即为 true，不出现此限制。PR 正文须写明采用哪种写法），预算仍 ≤ +16 B；教训：任务书要求去掉 `\|\| opened` 时，须逐页列出每页的全部阻断理由；<br>⑩ **F1 焦点**（TL 裁定，#1114）：输入失效使面板关闭时，只有焦点原本在 `.ai-interpret` 面板内（如等待中点“取消”），才把焦点交还 ✦；焦点在页面字段上时不动，f1 不变；预算：`_interpret-button.js` 与 87 个 ✦ 页面路由各 ≤ +28 B gzip，首屏 0 | 范围 | `count-uiwrapup.out.txt`；S73 ④；#1091、#1099、#1102、#1104 评审与 QA；D1076、D1120、D1231、D1253、D1268 |
