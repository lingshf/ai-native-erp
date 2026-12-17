# UI-18 第 7 步：“业绩评价”子组 ✦ 入口一致化

- 来源：[S73](S73.md) 有序 Backlog ③（D1268 ①）；设计决定 D1272（TL 已裁定，照提议通过）。冲突域见 S73：“业绩评价”子组的页面文件、CSS 与测试；不改 `navigation.ts`、教材共享面、面板。
- 基线：main `cc2de9d`（`cc2de9d87ba70376808207ed43db6184f8acf67f`，UI-22 #1101 合并后）。`6c55a3c..cc2de9d` 之间 `packages` 与 `scripts` 下只改了 UI-22 的 4 个文件（`ai-interpret/ai-interpret.css`、`ai-interpret/interpret-panel.tsx`、`infra/test/http/ai-interpret-layout-gui.slow.test.ts`、`infra/test/support/ai-interpret-layout.ts`；`git --no-pager diff --stat 6c55a3c cc2de9d -- packages scripts`），所以 S73 引用的 `6c55a3c` 行号在本步仍有效。凡描述现有代码的句子都附 `cc2de9d` 上核对过的 `path:line`（规则 18）。**开工与 rebase 时在实际 base 上重核**；不符时停下报 PO。
- 开工前 PR 正文第一行写“任务书：`design/tasks/UI-18-step7-performance-evaluation.md` @ `<main 上的提交>`”（规则 22）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 ②③④、D1230、D1231（重复选择器按完整选择器统计，评审复算）与 D1253 ①（适用项见“真实 Chrome 自查”）。
- 本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 只改界面结构：不加迁移，不改契约、文案键、解读范围与计算。独立 QA：**不需要**（S73 ③ 的结论，本书“验收”后复核并给出理由）。
- **结构照 UI-18 第 6 步**（[任务书](UI-18-step6-costing.md)，D1264）。下文只写本步的页面、行号、数字与不同之处；没有写到的做法、措辞与验收口径一律同第 6 步（第 6 步又照第 5 步，[任务书](UI-18-step5-decisions.md)，D1262；第 4 步，[任务书](UI-18-step4-revenue-tax.md)，D1259，#1077）。
- **开工顺序**：S73 位 1，**① UI-22 合并后开工**（S73 “人员与顺序”：① → ③ → ④）；① 已于 `cc2de9d` 合并（#1101）。④ UI 收尾要等 ①②③ 全部合并，且保留 `blocked=` 调用接口（S73 有序 Backlog ④），所以本步的 2 页必须落到 `blocked=` 上，不另造写法。本步与 ② FAMA-69 文件不相交。
- **开 PR 前重算**（TL 裁定，D1272）：开发者须在**开 PR 前**按实际 main 基线重跑复算脚本，重算全站 `blocked=` 计数并写进 PR 正文；② FAMA-69 可能先合并，全站计数会多 1 个文件，以实际基线为准，不沿用本书的 `cc2de9d` 数字。

## 来由

第 1–6 步把各子组手写的被阻断 ✦ 改为 `InterpretButton blocked=`。S73 “现状”列出全站剩下 6 行手写 `disabled`，其中 ✦ 4 行，“业绩评价”子组占 2 行：`management/InvestmentCenter.tsx:80`、`management/TransferPricing.tsx:80`（`cc2de9d` 上行号不变，见复算 A 节）。

在 `cc2de9d` 上逐页核对后，与第 6 步的不同：

- **子组有 4 页，不是 2 页**：除投资中心、转移定价外，还有分部报告与经济增加值（见“范围”）。前者没有阻断态，后者已用 `blocked=`，都不在要求 ① 内。
- **两页的理由都有两种**：投资中心按“本中心四项是否填完”、转移定价按“七项是否填完”，在 `explainBlocked` 前面多一句 `incomplete`（`InvestmentCenter.tsx:86–87`、`TransferPricing.tsx:86–87`），相当于第 4 步的递延所得税、第 6 步的变动成本法。
- **重复选择器 10 处**：投资中心 3、转移定价 5、经济增加值 2，分部报告 0。S73 写的是“两页 CSS”，PO 定把经济增加值的 2 处一并合并（理由见“范围”，D1272 ②）。
- **UI-22 刚改过面板**：`interpret-panel.tsx` 与 `ai-interpret.css` 在 `cc2de9d` 上已变，但 `ai-interpret/interpret-button.tsx` 自第 6 步的基线以来没有改动（`git --no-pager diff --stat 42aad48 cc2de9d -- packages/web/src/ai-interpret/interpret-button.tsx` 为空；`git log` 上它最后一次改动是 `ade9abf`，#862）。被阻断的 ✦ 不打开面板，所以 UI-22 的改动不影响本步的行为。

### `blocked` 接口（`ai-interpret/interpret-button.tsx`，`cc2de9d`）

- 文档注释 `:13–14`（D1110）：非空的 `blocked` 是“现在不能打开”的理由；按钮保持可聚焦，带 `aria-disabled` 与该 `title`，点击无效。
- 属性 `blocked?: string`（`:25`、`:35`）；`aria-disabled={blocked ? true : undefined}`（`:49`）；`title={blocked || undefined}`（`:50`）；`onClick` 在阻断时直接返回（`:51–52`）。
- 没有 `aria-describedby`：可访问描述由 `title` 给出，因此**理由必须原样传进 `blocked`**，描述才等于可见理由。
- 面板收起时 `close()` 把焦点还给按钮（`:65–68`）；面板中 Esc 调用 `close()`（`interpret-panel.tsx:60`，文档注释 `:30–31`）。

## 范围

### 页面：“业绩评价”子组（`packages/web/src/app/navigation.ts:165–172`）

`navigation.ts:165` 是子组标题 `shell.nav.performance`，`:167–170` 是 4 个链接。本步不改 `navigation.ts`。路径都相对 `packages/web/src/`。

| 路由（`navigation.ts`；`app/routes.ts`） | 页面文件 | CSS（页面导入行） | ✦ 现状（`cc2de9d`） | 要求 ① | 要求 ② |
| --- | --- | --- | --- | --- | --- |
| `/management/segments`（`:167`；`:37`） | `management/Segments.tsx` | `management/segments.css`（`:12`） | 有报表时才渲染（`:87–96`），无阻断态 | 不改 | 无重复，只复核 |
| `/management/investment-center`（`:168`；`:62`） | `management/InvestmentCenter.tsx` | `management/investment-center.css`（`:12`） | 手写：`disabled` `:80`、`aria-describedby` `:81` | **改** | **改**（3 处） |
| `/management/transfer-pricing`（`:169`；`:63`） | `management/TransferPricing.tsx` | `management/transfer-pricing.css`（`:13`） | 手写：`disabled` `:80`、`aria-describedby` `:81` | **改** | **改**（5 处） |
| `/management/economic-value-added`（`:170`；`:77`） | `economic-value-added/EconomicValueAdded.tsx` | `economic-value-added/economic-value-added.css`（`:22`） | 已用 `blocked=`（`:118`） | 不改 | **改**（2 处，提议，D1272 ②） |

页面组件都经 `app/lazy-pages.ts` 懒加载（`:74–75`、`:132`、`:133`、`:152–153`，顺序同上表）。4 个 CSS 文件都只被各自页面导入（`git --no-pager grep -n -E "segments.css|investment-center.css|transfer-pricing.css|economic-value-added.css" cc2de9d -- packages/web/src` 只有上表 4 行），所以 bundle 报告里它们的键是页面组件名：`assets/Segments.css`、`assets/InvestmentCenter.css`、`assets/TransferPricing.css`、`assets/EconomicValueAdded.css`（见“首屏与 bundle”）。

### 范围收窄

- **要求 ①：2 页**（投资中心、转移定价），即 S73 写明的 `InvestmentCenter.tsx:80`、`TransferPricing.tsx:80`。
- **分部报告**：读账簿，只有报表加载成功时才渲染 ✦（`Segments.tsx:87`，`shown && !report.isError`；✦ 在 `:90–96`，`scope.kind` 为 `segment` `:92`），没有阻断态；与第 5 步的本量利、第 6 步的差异分析同属“无结果时隐藏”的做法，**不改**。`segments.css` 没有重复选择器，只复核。
- **经济增加值的 tsx**：已用 `blocked=`（`EconomicValueAdded.tsx:118`），理由写在无 `id` 的 `<p className="eva-note">` 中（`:121`），`blockedReason` 另带 `panel`、`opened` 两个参数（文档注释 `:56–59`、函数 `:60–69`），且传了 `ariaLabel`（`:115`）——这是 FAMA-42 的另一套规则，同第 5 步的销售组合、第 6 步的辅助部门分配，本步不改它的 tsx 与测试。
- **经济增加值的 CSS：并入要求 ②**（PO 定，D1272 ②）。理由：S73 ③ 的冲突域写的是“‘业绩评价’子组的页面文件、CSS 与测试”，`economic-value-added.css` 在其内；第 6 步已有先例（要求 ② 合并的 3 个文件都属于不在要求 ① 内的页面）；该文件不在 ①②④ 任何一项的冲突域内，留到以后只会单独多一个 PR。若 TL 只批 S73 字面的“两页 CSS”，则要求 ② 缩为 2 个文件 8 处，经济增加值的 2 处转入 S74 UI-18 第 8 步，复算 D1 的期望相应改为 `TOTAL duplicate selectors: 2 in 4 files`（退出码 1 属预期），预算去掉 `assets/EconomicValueAdded.css`。
- 子组件中其他按钮的 `disabled`（字段、示例、分部报告的“建议分摊”按钮等，见“测试”中不改的断言）不是 ✦，不改。

### 2 页的阻断理由

改前 2 页的结构相同：`ExplainButton` 在有结果时返回 `InterpretButton`，否则返回手写的 `<button disabled aria-describedby="<页>-blocked">✦ label</button>` 加理由 `<span id="<页>-blocked">`。

| 页面 | `ExplainButton`（文档注释） | 有结果的判断 / `key` / `scope.kind` / `label` | 理由 `<span id>`（`className`） | 可见理由（行；中 / 英键所在行） | 调用点 |
| --- | --- | --- | --- | --- | --- |
| InvestmentCenter | `:48–91`（`:47`） | `if (state.result)` `:60` / `:63` / `investmentCenter` `:67` / `:71` | `investment-blocked` `:85`（`investment-note`） | `:86–87`：`centreEmpty`（`:74`，按 `centreFields` `:45` 四项）时 `incomplete` + 空格，再加 `explainBlocked`；中 `management/investment-center-labels.ts:40`、`:42`，英 `management/investment-center-labels-en.ts:39`、`:41` | `Workspace` `:104`（`.investment-head` `:102–105`） |
| TransferPricing | `:48–91`（`:47`） | `if (state.result)` `:60` / `:63` / `transferPricing` `:67` / `:71` | `transfer-blocked` `:85`（`transfer-note`） | `:86–87`：`empty`（`:74`，七项有空）时 `incomplete` + 空格，再加 `explainBlocked`；中 `management/transfer-pricing-labels.ts:40`、`:42`，英 `management/transfer-pricing-labels-en.ts:37`、`:39` | `Workspace` `:117`（`.transfer-head` `:115–118`） |

- 两页的理由各有两种：“未填完 + 改正输入”与只有“改正输入”。`false && …` 在 React 中不产生文字，所以改前的 `textContent` 正好是“`incomplete` + 空格 + `explainBlocked`”或“`explainBlocked`”（现有断言 `investment-center.test.tsx:232–234`、`:248–250`，`transfer-pricing.test.tsx:155–157`、`:170–172` 锁住了这两种）。
- 两种理由共用同一个阻断态 `key`（同第 4 步递延所得税、第 6 步变动成本法）。

## 复算（D1231）

脚本已放在任务书旁：[`UI-18-step7-evidence/count-ui18s7.py`](UI-18-step7-evidence/count-ui18s7.py)，`cc2de9d` 上的完整输出见 [`count-ui18s7.out.txt`](UI-18-step7-evidence/count-ui18s7.out.txt)。脚本由第 6 步的脚本复制而来，只换了文件清单（A、C 节为本子组 4 页；D1 为本子组 4 个 CSS；D2 扩为第 2–6 步共 34 个文件）与说明；它只用 `git show` / `git grep` 读指定提交，与工作区无关。D1 或 D2 有重复时退出码为 1。

```powershell
$env:PYTHONIOENCODING = 'utf-8'
python design/tasks/UI-18-step7-evidence/count-ui18s7.py cc2de9d
```

`cc2de9d` 上的输出节选（退出码 1）：

```text
A. page files: hand-written disabled / blocked= / aria-describedby=*-blocked
  /management/segments               management/Segments.tsx                      disabled 0 (-)  blocked= 0 (-)  describedby 0 (-)
  /management/investment-center      management/InvestmentCenter.tsx              disabled 1 (:80)  blocked= 0 (-)  describedby 1 (:81)
  /management/transfer-pricing       management/TransferPricing.tsx               disabled 1 (:80)  blocked= 0 (-)  describedby 1 (:81)
  /management/economic-value-added   economic-value-added/EconomicValueAdded.tsx  disabled 0 (-)  blocked= 1 (:118)  describedby 0 (-)
B. packages/web/src
  blocked= 56 lines / 55 files; hand-written disabled 6 lines
D1. this step's four CSS files
  management/segments.css (28 lines, 5 selectors): 0 duplicate(s)
  management/investment-center.css (97 lines, 24 selectors): 3 duplicate(s)
    .investment-decisions  [(top level)]  :8, :13
    .investment-accept  [(top level)]  :72, :76
    .investment-reject  [(top level)]  :73, :79
  management/transfer-pricing.css (116 lines, 28 selectors): 5 duplicate(s)
    .transfer-range  [(top level)]  :8, :14
    .transfer-conflict  [(top level)]  :21, :100
    .transfer-yes  [(top level)]  :85, :90
    .transfer-no  [(top level)]  :86, :93
    .transfer-flag  [(top level)]  :87, :96
  economic-value-added/economic-value-added.css (90 lines, 23 selectors): 2 duplicate(s)
    .eva-note  [(top level)]  :16, :19
    .eva .eva-emphasis  [(top level)]  :75, :78
  TOTAL duplicate selectors: 10 in 4 files
D2. steps 2 to 6's thirty-four CSS files (regression)
  ...
  TOTAL duplicate selectors: 0 in 34 files
```

D2 在 `cc2de9d` 上已是 0（第 6 步已合并）；开工时在实际 base 上先运行一次确认，不是 0 时停下报 PO。

评审在最终 head 上运行同一命令（`<head SHA>` 代替 `cc2de9d`），期望：A 节投资中心、转移定价 2 行都是 `disabled 0`、`blocked= 1`、`describedby 0`；分部报告、经济增加值 2 行与 `cc2de9d` 相同（行号可不同）；D1 为 `TOTAL duplicate selectors: 0 in 4 files`（若 TL 不批经济增加值，见“范围收窄”）；D2 为 `0 in 34 files`；退出码 0。脚本本身是本步的证据，不在 PR 中修改。

## 要求

### ① 被阻断的 ✦ 统一为 `InterpretButton blocked=`（2 个页面）

做法、行为变化与“保持不变”各条同第 5、6 步要求 ①。参照实现仍是 `receivables/BadDebtAllowance.tsx`（`cc2de9d`）：`blockedReason` 文档注释 `:52`、函数 `:53–55`；`ExplainButton` 文档注释 `:57–60`、函数 `:61–95`；`const blocked` `:73`；阻断态 `key` `:77`；`blocked={blocked}` `:86`；理由 `<span>` 只在阻断时渲染 `:88–92`。两种理由的参照是 `income-tax/DeferredTax.tsx`（第 4 步）。`ai-interpret/interpret-button.tsx`、`theme/components.css`、`test/asset-interpret-blocked-support.ts` 与这两个参照文件在 `42aad48..cc2de9d` 之间没有改动（`git --no-pager diff --stat 42aad48 cc2de9d -- <五个文件>` 为空）。

本步的具体要求：

- **不传 `ariaLabel`**，可访问名保持 `✦ ` + 原 label；与第 1–6 步统一。
- 每页一个具名的 `blockedReason`，返回 `string | undefined`：`state.result` 存在时 `undefined`，否则返回与改前逐字相同的理由（中、英各一，含中间的空格）：
  - InvestmentCenter：`` `${centreEmpty ? `${t("center.incomplete")} ` : ""}${t("center.explainBlocked")}` ``，`centreEmpty` 的判断（`:74`，`centreFields` `:45`）原样移入；
  - TransferPricing：`` `${empty ? `${t("transfer.incomplete")} ` : ""}${t("transfer.explainBlocked")}` ``，`empty` 的判断（`:74`）原样移入。
- `ExplainButton` 只剩一个返回：`InterpretButton`（`key` 为 `` `${company} ${blocked ? "blocked" : JSON.stringify(state.inputs)}` ``，有结果时与 `:63` 相同；`target` 同 `:64–68`；`label` 同 `:71`；`blocked={blocked}`）加只在阻断时渲染的理由 `<span>`。
- 理由 `<span>` 的 `id`（`investment-blocked`、`transfer-blocked`）与 `className`（`investment-note`、`transfer-note`）不变；有结果时的 `key`、`target`、`label` 不变；阻断态 `key` 含 `"blocked"`，使阻断时已打开的面板随旧实例卸载。
- 去掉手写 `<button disabled>` 及其 `aria-describedby`；不改 `ai-interpret/**`。
- 两页文件头的导入顺序不动（`InvestmentCenter.tsx:2–3` 的注释说明预加载列表因此与 ProfitAppropriation 一致，首屏预算依赖它）。
- `ExplainButton` 的文档注释（两页 `:47`，都写着 disabled 的说法）改为说明阻断与 `key` 的作用，参照 `BadDebtAllowance.tsx:57–60`。

**改后数字**（u1）：

| 范围 | 命令 | `cc2de9d` | 本步后（期望） |
| --- | --- | --- | --- |
| 2 页手写 `disabled` | `git --no-pager grep -n -E "^ *disabled$" <commit> -- packages/web/src/management/InvestmentCenter.tsx packages/web/src/management/TransferPricing.tsx` | 2（两页 `:80`） | **0** |
| 2 页 `blocked=`（**验收口径**） | `git --no-pager grep -c -e "blocked=" <commit> -- <同上 2 个文件>` | 每页 0 | **每页 1** |
| 2 页的 `aria-describedby` | `git --no-pager grep -n -e "aria-describedby" <commit> -- <同上 2 个文件>` | 2（两页 `:81`） | **0** |
| 全仓 `blocked=`（只作参考） | `git --no-pager grep -n -e "blocked=" <commit> -- packages/web/src` | 56 行 / 55 个文件 | +2 行、+2 个文件，即 58 / 57（若其间无其他合并） |
| 全仓手写 `disabled`（只作参考） | `git --no-pager grep -n -E "^ *disabled$" <commit> -- packages/web/src` | 6 | **4**（base − 2） |

验收以“2 页 `blocked=` 计数”与“2 页 0”为准。开工时在实际 base 上重算全仓数字并写进 PR 正文；② FAMA-69 若先合并，会多出 1 个用 `blocked=` 的文件（S73 有序 Backlog ④ “② 再加 1 个”），不算本步范围外改动。本步后剩下的 4 行是 `bank/BankReconciliation.tsx:92`、`companies/textbook-sample-row.tsx:166`（S74 UI-18 第 8 步的 ✦ 2 行）与 `dimensions/dimension-table.tsx:44`、`trade-orders/order-view-actions.tsx:49`（不是 ✦，S73 “现状”已说明不在 UI-18 范围），行号为 `cc2de9d` 上的。

### ② 合并重复的完整选择器（3 个文件 10 处）

规则同第 5、6 步要求 ②：合并后每个属性的最终取值与原来相同；1180 px 与 390 px 下计算样式不变（u2）；不改类名，不引入共用类或新文件。

| 文件 | 现状（`cc2de9d`） | 合并做法 | 为什么计算样式不变 |
| --- | --- | --- | --- |
| `investment-center.css` ① | `.investment, .investment-inputs, .investment-results, .investment-stack, .investment-decisions { display: grid; gap: var(--space-4); align-items: start }` `:4–12`；`.investment-decisions { gap: var(--space-2) }` `:13–15` | 列表去掉 `.investment-decisions`；`:13` 段写成 `display: grid; gap: var(--space-2); align-items: start` | 相邻、特异性相同，`gap` 原本就由后一段的 `--space-2` 胜出；元素 `investment-center-decisions.tsx:78`；`.investment-decisions p`（`:19`）是另一个完整选择器，不受影响 |
| `investment-center.css` ②③ | `.investment-accept, .investment-reject { font-weight: 600 }` `:72–75`；`.investment-accept { color }` `:76–78`；`.investment-reject { color }` `:79–81` | 删去 `:72–75` 段；`font-weight: 600` 分别并入 `:76`、`:79` 段 | 三段相邻、之间没有其他规则，各自属性不相交、特异性相同；元素 `investment-center-decisions.tsx:7`（同一 `<span>` 只带其中一个类） |
| `transfer-pricing.css` ① | `.transfer, .transfer-inputs, .transfer-results, .transfer-range, .transfer-stack { display: grid; gap: var(--space-4); align-items: start }` `:5–13`；`.transfer-range { gap: var(--space-2) }` `:14–16` | 列表去掉 `.transfer-range`；`:14` 段写成 `display: grid; gap: var(--space-2); align-items: start` | 同上第 1 行；元素 `transfer-pricing-range.tsx:47`（`section.card.transfer-range`）；两段都在本文件内，与 `components.css` 中 `.card` 的先后关系不变；`.transfer-range p`（`:20`）是另一个完整选择器 |
| `transfer-pricing.css` ② | `.transfer h3, .transfer h4, .transfer-stack p, .transfer-range p, .transfer-conflict { margin: 0 }` `:17–23`；`.transfer-none, .transfer-conflict { margin: 0; padding; border-inline-start; background }` `:99–105` | 只把 `.transfer-conflict` 从 `:17–21` 的列表中去掉，`:99` 段不动 | 后一段特异性相同、位置更后，本来就设 `margin: 0`，所以前一段对 `.transfer-conflict` 从未起作用；元素 `transfer-pricing-methods.tsx:146` |
| `transfer-pricing.css` ③④⑤ | `.transfer-yes, .transfer-no, .transfer-flag { font-weight: 600 }` `:85–89`；`.transfer-yes { color }` `:90–92`；`.transfer-no { color }` `:93–95`；`.transfer-flag { color }` `:96–98` | 删去 `:85–89` 段；`font-weight: 600` 分别并入 `:90`、`:93`、`:96` 段 | 四段相邻、之间没有其他规则，各自属性不相交、特异性相同；元素 `transfer-pricing-methods.tsx:30`（`transfer-yes` / `transfer-no` 二选一）、`:69`（`transfer-flag`） |
| `economic-value-added.css` ①（提议） | `.eva h3, .eva h4, .eva-note { margin: 0 }` `:14–18`；`.eva-note { color }` `:19–21` | 列表去掉 `.eva-note`；`margin: 0` 并入 `:19` 段 | 相邻、属性不相交、特异性相同；同元素上的 `.eva-assumptions`（`:22`，`economic-value-added-inputs.tsx:97`）只设 `padding-inline-start`，仍在其后；`.eva .eva-emphasis`（`:75`）特异性更高，不受顺序影响。元素另见 `EconomicValueAdded.tsx:121`、`:122`，`economic-value-added-result.tsx:85`、`:90–92` |
| `economic-value-added.css` ②（提议） | `.eva .eva-emphasis { color }` `:75–77`；`.eva .eva-emphasis, .eva-stale { font-weight: 600 }` `:78–81` | 列表去掉 `.eva .eva-emphasis`；`font-weight: 600` 并入 `:75` 段；`.eva-stale` 单独保留 | 相邻、特异性相同，两段之间没有其他规则（同第 6 步高低点法 ④）；`.eva-stale` 的取值不变，`.eva-stale:empty`（`:82`）仍在其后；`:74` 的注释留在 `:75` 段之前 |

**不在本步**：

- 分部报告的 ✦（无结果时隐藏）与 `segments.css`（无重复）；经济增加值的 tsx 与测试；
- 银行对账、公司页教学表格的被阻断 ✦（S74 UI-18 第 8 步）与另 2 行不是 ✦ 的 `disabled`；
- 4 个 CSS 文件以外的重复选择器，跨页面共用的 CSS 类（如 `list-more.tsx:3` 导入的 `management.css`）；
- 给 `.investment-head` / `.transfer-head` 中的 ✦ 加换行规则（见“可读性”第 1 条：先量，超出时停下报 PO）；
- `ai-interpret/**`、`app/navigation.ts`、`app/lazy-pages.ts`、`app/routes.ts`、`ui/labels.ts`、教材共享面。

## 测试

改写下列断言，口径同第 5、6 步：原为 `true` 的改为断言 `aria-disabled` 为 `"true"`，原为 `false` 的改为断言 `aria-disabled` 为 `null`。测试路径相对 `packages/web/test/`。

**复算命令**（`cc2de9d` 上 **10 行，4 个文件**）：

```powershell
git --no-pager grep -n -E "explain\(zh\)\.disabled" cc2de9d -- "packages/web/test/investment-center*" "packages/web/test/transfer-pricing*"
```

| 测试文件 | 必须改的行（`false` 已标注，其余为 `true`） |
| --- | --- |
| `investment-center-keys.test.tsx` | `:77`（false）、`:81` |
| `investment-center.test.tsx` | `:148`（false）、`:162`（false）、`:229`、`:247` |
| `transfer-pricing-keys.test.tsx` | `:76`（false）、`:80` |
| `transfer-pricing.test.tsx` | `:153`、`:169` |

另外**必须改 2 行**：`investment-center.test.tsx:230` 与 `transfer-pricing.test.tsx:154` 断言 ✦ 的 `aria-describedby` 为 `"investment-blocked"` / `"transfer-blocked"`，改后会失败。改为按 ARIA 计算描述（`getByRole("button", { name, description })`）或调用共用的 `expectBlockedAndDescribed`，同第 5、6 步。

合计 12 行。开工时在实际 base 上用同一命令重数（另加 `git --no-pager grep -n -e "-blocked" <base> -- "packages/web/test/investment-center*" "packages/web/test/transfer-pricing*"`，`cc2de9d` 上为 6 行：上面的 `:230`、`:154` 与下面不改的 `investment-center.test.tsx:232`、`:248`，`transfer-pricing.test.tsx:155`、`:170`），不符时停下报 PO。

**不改的相关断言**（列出以免误改）：

- 理由 `<span>` 的文字：`investment-center.test.tsx:232–234`（只有 `explainBlocked`）、`:248–250`（`incomplete` + 空格 + `explainBlocked`），`transfer-pricing.test.tsx:155–157`、`:170–172`（同样两种）按 `id` 读 `textContent`；`id` 与文字都不变，改后仍须通过，正好锁住两种理由。
- 分部报告“建议分摊”按钮的 `disabled`（`segments.test.tsx:100`）与经济增加值的测试（已按 `aria-disabled` 断言，或是字段的 `disabled`，见复算脚本 C 节）：不改。
- `explain` 辅助函数按可访问名查找按钮，可访问名不变：`investment-center-support.ts:18`、`transfer-pricing-support.ts:16`。
- 有结果时 Tab 到 ✦、Enter 打开、Esc 后焦点回到 ✦ 的既有键盘测试：`investment-center-keys.test.tsx:24–48`（Esc `:45`，焦点 `:47`）、`transfer-pricing-keys.test.tsx:21–43`（`:40`、`:42`），改后仍须通过。

**新增组件测试**（中英两种语言，用 `describe.each`，同第 5、6 步）：

- 直接复用共用支撑 `asset-interpret-blocked-support.ts`：`expectBlockedAndDescribed`（`:25`）、`expectActivationIgnored`（`:39`）、`expectPanelClosesWhenBlocked`（`:48`）。2 页的理由都有 `id`，**不需要追加**辅助函数。
- 每页一组，两种理由各一例：
  - 投资中心：从空白开始（同 `investment-center.test.tsx:238–250` 的前置）时描述为 `incomplete` + 空格 + `explainBlocked`；样例填好后清空一个项目字段（同 `:215–235` 的前置，`project_incomplete`）时描述只有 `explainBlocked`；
  - 转移定价：从空白开始（同 `transfer-pricing.test.tsx:160–172`）时为两句；某字段无效（同 `:141–157`，数量 `1.5`）时只有 `explainBlocked`；
  - 每页再各一例：Enter 与点击都不打开面板；从样例打开面板后让一个输入失效，面板关闭、理由可见。
- 放进现有的 `investment-center-keys.test.tsx`、`transfer-pricing-keys.test.tsx`，不新增测试文件（因此 `scripts/test-shard-weights.json` 不变，与 ①② 也不在该文件上冲突，S73 “并行与串行”）。

**GUI 走查**：两页的教材走查与演示 AI 测试在有结果时按 `✦ ` + label 打开 ✦。`cc2de9d` 上 `git --no-pager grep -n -E "disabled|blocked" cc2de9d -- packages/infra/test/support/textbook-walkthrough-ma13.ts packages/infra/test/support/textbook-walkthrough-ma14.ts packages/infra/test/demo-ai-investment-center.test.ts packages/infra/test/demo-ai-transfer-pricing.test.ts packages/infra/test/scenarios/textbook/ma13-investment-center.test.ts packages/infra/test/scenarios/textbook/ma14-transfer-pricing.test.ts` 无输出；开工时在 base 上重跑，有输出则停下报 PO。只在 CI 跑。

## 真实 Chrome 自查（D1253 ①）

本步改了 2 页 ✦ 的阻断写法与 3 个 CSS 文件，属于 D1253 ① 的适用范围。两项按适用条件逐项判定（`design/tasks/S71.md:124`）：

- **往返：适用**。投资中心与转移定价各做一次，做法与前置同第 5、6 步：新的页面文档、Network 节流扣住面板 chunk（不用断点）、按 ✦ 后**不收起**、清空第一个输入框使结果消失、换到公司 B 再回 A、放开前后记录 `aria-expanded`、`aria-disabled`、`title`，点击与 Enter 都不打开面板且无 `/ai/interpret` 请求。回到 A 后再让理由换成另一种（投资中心：填好本中心四项、只清空一个项目字段；转移定价：填好七项、把数量改为 `1.5`），确认 `title` 与可见理由同步变为只有“改正输入”那一句。任一步前置未达到时记“未测”并重做。UI-22 改过面板（#1101），所以节流放开后面板若已挂载，记下其标题是否在视口内，供 ① 参考，不作本步验收。
- **窄屏：不适用**。本步不改任何结果表、标签列或它们的样式；合并的选择器只涉及 `display`/`gap`/`align-items`、外边距、颜色与字重，取值都不变，390 px 下的不变由 u2 的计算样式比对、不溢出由 u4 的截图与“可读性”第 1 条的量测覆盖。

另做“可读性”第 2、5 条的视口与键盘量测（见下节）。结果写进 PR 正文（截图或录屏链接 + 一句结论）；这是开发自查，不替代 u2、u4 的证据。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| u1 | “改后数字”表前三行在最终 head 上成立；复算脚本 A 节与之一致，分部报告、经济增加值 2 行与 `cc2de9d` 相同（行号可不同） | PR 正文贴命令与输出 |
| u2 | 复算脚本在最终 head 上 D1 为 `0 in 4 files`（TL 不批经济增加值时为 `2 in 4 files`）、D2 为 `0 in 34 files`；4 个页面在 1180 px 与 390 px 下各取标题区、可用态的 ✦、理由文字、提示（含 `.investment-decisions`、`.investment-accept`、`.investment-reject`、`.transfer-range`、`.transfer-conflict`、`.transfer-yes`、`.transfer-no`、`.transfer-flag`、`.eva-note`、`.eva-assumptions`、`.eva .eva-emphasis`、`.eva-stale` 各处）、输入区、结果表的计算样式，改前改后逐项相同；2 页阻断态 ✦ 的外观变化是有意的（改前走 `.btn:disabled` 的灰底灰字，`theme/components.css:132–138`；改后与可用态同样式），不计入比对、由 u4 记录 | PR 正文贴脚本输出与比对结果 |
| u3 | 2 页中英两种语言下：被阻断的 ✦ 可用 Tab 聚焦，可访问描述等于可见理由（两种理由各一）；Enter / 点击不打开面板；变为阻断时已打开的面板关闭。有结果时 Esc 收起面板后焦点回到 ✦ 的既有测试不改且通过；另 2 页的现有测试不改且通过 | 组件测试 |
| u4 | 4 个页面在 390 px 与 1180 px 下截图（2 页阻断态与可用态各一组，另 2 页可用态；转移定价加一张 `transfer-conflict` 提示），中英 × 红绿四种组合各至少一次；不横向溢出 | PR 截图 |
| u5 | bundle：首屏 ±0；本步改动的 2 页的路由、chunk 与 3 个 CSS 只许减少或 ±0；其余 ±0。按下节的 `budgets` 运行 `Bundle measure` 工作流，作业成功 | run 链接与工件 |
| u6 | 请求评审前，最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| u7 | DoD 逐条勾选，不适用的写明理由；D1253 ① 的往返自查结果与窄屏“不适用”的理由、“可读性”①②⑤ 的量测结果写进 PR 正文；请求合并前 PR 正文的勾选与评审状态与实际一致（D1230） | PR 正文 |

**独立 QA 不需要的理由**（复核 S73 ③ 的结论；同第 1–6 步，D1226 ⑤，`design/tasks/S69.md:269`）：

- 只改 2 个按钮的阻断写法与 3 个 CSS 文件的结构，计算、文案、数据、契约与解读范围都不变；
- 2 页的阻断条件与两种理由改前改后相同（判断与 `t` 调用行见“2 页的阻断理由”），由 u3 与 `investment-center.test.tsx:232–234`、`:248–250`，`transfer-pricing.test.tsx:155–157`、`:170–172` 等现有文字断言锁定；
- 视觉由 u2 两种宽度的计算样式比对与 u4 的截图覆盖；评审逐项核对 u1–u5，并按 D1231 自行运行复算脚本；
- 与第 5、6 步相比唯一的新情况是 UI-22 刚改了面板（#1101）。被阻断的 ✦ 按定义不打开面板（`interpret-button.tsx:51–52`），可用态的 ✦ 与面板之间的接口（`target`、`key`、`label`）不变；面板本身的验收属于 S73 ①，已有其 GUI 测试（`infra/test/http/ai-interpret-layout-gui.slow.test.ts`）。因此本步不引入需要独立 QA 才能发现的风险，结论维持“不需要”。

## 首屏与 bundle

| 项 | 预算 |
| --- | --- |
| 首屏 | **±0**（S73 首屏表：③ ±0，各路由 chunk 允许减少） |
| 2 页（投资中心、转移定价）的路由与 chunk | 只许减少或 ±0 |
| 投资中心、转移定价、经济增加值的 CSS | 只许减少或 ±0 |
| 其余（含分部报告的路由、chunk 与 CSS，经济增加值的路由与 chunk） | ±0 |

`budgets` 语法与工作流用法同第 4–6 步（`scripts/measure/README.md:75–85`：`+N` 表示最多增加 N、减少不限；没有列出的项一律须 ±0；写了不存在的键以退出码 2 失败；`.github/workflows/bundle-measure.yml`）。本步的 `budgets`（整串原样填入）：

```text
--first-screen 0 --route src/management/InvestmentCenter.tsx=+0 --chunk src/management/InvestmentCenter.tsx=+0 --route src/management/TransferPricing.tsx=+0 --chunk src/management/TransferPricing.tsx=+0 --chunk assets/InvestmentCenter.css=+0 --chunk assets/TransferPricing.css=+0 --chunk assets/EconomicValueAdded.css=+0
```

- **键名已在实际报告中核对**：`Bundle measure` run [49960888583](https://github.com/lingshf/ai-native-erp/actions/runs/49960888583)（base `3f0f42c`、head `21ba9b3`，即 UI-22 的 PR，`RESULT: PASS`）的预算表中有 `assets/InvestmentCenter.css`、`assets/TransferPricing.css`、`assets/EconomicValueAdded.css`、`assets/Segments.css` 四个 `chunk` 行，以及 `src/management/InvestmentCenter.tsx`、`src/management/TransferPricing.tsx`、`src/economic-value-added/EconomicValueAdded.tsx`、`src/management/Segments.tsx` 的 `route` 与 `chunk` 行（`gh run view 49960888583 --log` 可查）。
- 分部报告与经济增加值的路由与 chunk 不列，按 ±0 判定：它们的 tsx 不改。分部报告的 CSS 不改，也不列。
- TL 若不批经济增加值的 CSS，整串去掉最后一项 `--chunk assets/EconomicValueAdded.css=+0`，该文件按 ±0 判定。
- 任何一项增加：停下报 PO 与 TL，不自行放宽。PR 正文附 run 链接、作业摘要中的 `budgets:` 行与 `RESULT` 行。

## AI 能力在界面上的体现

（S73 “每个任务书必须写的两节”，逐条作答。）

1. **在哪里、什么状态看到 ✦，按下后看到什么**：投资中心与转移定价的结果区标题右侧（`.investment-head` `InvestmentCenter.tsx:102–105`、`.transfer-head` `TransferPricing.tsx:115–118`），**任何状态都有** ✦——有结果时可用，没有结果时被阻断。可用时按下，面板先说明发送范围：“发送给 AI：本页投资中心的六项输入，以及服务端重算的投资报酬率、剩余收益与两种决定”（`ai-interpret/interpret-labels-investment-center.ts:5`）、“发送给 AI：本页转移定价的七项输入，以及服务端重算的价格区间与三种转移价的结果”（`ai-interpret/interpret-labels-transfer-pricing.ts:5`）；服务端只按 `investmentCenter` / `transferPricing` 两个 scope 的输入重算（契约 `core/contracts/ai-interpret.ts:102`、`:108`；`core/application/ai-interpret-scopes/investment-center.ts:9–13`），不读账簿。引用的页面数字以教材样例为例：MA-13 接受项目后的剩余收益 59,000.00（`investment-center-keys.test.tsx:29`）；MA-14 的成本加成价 52.50（`transfer-pricing-keys.test.tsx:26`）。说出的判据：投资中心是按投资报酬率与按剩余收益的两种决定（可能不一致，`InvestmentCenter.tsx:15–16`）及项目是否恰好保本（`projectBreaksEven`，`core/contracts/investment-center-figures.ts:177–184`）；转移定价是公司整体与买卖双方在各转移价下的利润变化方向（增加、减少、四舍五入前略增 / 略减、不变，`core/contracts/transfer-pricing.ts:134–147`）。本步不改这些内容，只改阻断态。
2. **被阻断时能聚焦并读到原因**：本步的目的。改前两页的阻断态是原生 `disabled` 按钮（`InvestmentCenter.tsx:80`、`TransferPricing.tsx:80`），Tab 跳过它，键盘与读屏用户不知道 ✦ 存在；改后用 `InterpretButton blocked=`，按钮留在 Tab 顺序中，`aria-disabled="true"`，`title` 即可见理由，读屏读出的可访问描述与页面上理由的文字相同（`interpret-button.tsx:49–50`），中英两种理由均由 u3 锁定。手写 `disabled` 的 ✦ 全站由 4 行降到 2 行（剩 S74 第 8 步的两页）。
3. **同一组 claim 文字（规则 31），中英一致**：本步不改答案与页面论断。页面与演示答案取自同一个函数：投资中心用 `investmentCenterClaims`（`core/contracts/investment-center-figures.ts:181`；页面 `management/use-investment-center.ts:63–64`，演示答案 `infra/src/demo-ai-investment-center.ts:65`），转移定价用 `transferPricingClaims`（`core/contracts/transfer-pricing.ts:161`；页面 `management/use-transfer-pricing.ts:83`，演示答案 `infra/src/demo-ai-transfer-pricing.ts:86`）；MA-14 另有一致性测试（`core/test/contracts/claims-consistency.test.ts:163`）；中英两种页面文字（`management/transfer-pricing-wording.ts:7` 注明只按 tone 取词）与演示答案读同一组 tone。中英文案键不增不减，理由文字逐字不变。
4. **不涉及 ✦ 的部分**：要求 ②（合并重复选择器）不涉及 ✦，计算样式不变（u2），不改变已有 ✦ 的可发现性；列出只是为了说明它不会让 ✦ 更难找。

## 可读性

（S73 “每个任务书必须写的两节”的 5 条可测条目，逐条给出本步的量法；结果写进 PR 正文，见 u7。）

1. **不截断**：结果区标题 `h3` 与 ✦ 按钮在 390 px、中英两种语言、阻断态与可用态下 `scrollWidth ≤ clientWidth + 1`；页面与 `main` 在 390 px 下不横向溢出（同 `expectNoOverflow` 的口径，`infra/test/support/ai-interpret-layout.ts:77`；本步在真实 Chrome 中按同一口径量，u4 附截图）。**已知风险**：`.btn` 不换行（`theme/components.css:86`），两页的 head 没有经济增加值那样的换行规则（`economic-value-added.css:85–90`）。英文 label 为 “Ask AI to explain this evaluation” / “Ask AI to explain this transfer”（`investment-center-labels-en.ts:40`、`transfer-pricing-labels-en.ts:38`），可用态 ✦ 改前就是同一 label 与同一类名，所以本步不会让它变宽；但阻断态改前是另一套外观，也要量。量得超出时**停下报 PO**，不在本步加 CSS（CSS 预算 +0）。
2. **在视口内**：Tab 聚焦到 ✦ 后（阻断态与可用态各一次），✦ 与其右侧理由文字（阻断态）、结果区首行（可用态）在 1440 × 900 与 1440 × 1000 下 `getBoundingClientRect()` 满足 `top ≥ 48`（顶栏高 `--appbar-h: 48px`，`theme/tokens.css:49`；顶栏 sticky，`theme/shell.css:29`）、`bottom ≤ innerHeight`，且横向落在 `main` 内（同 `expectInView` 的口径，`ai-interpret-layout.ts:58`）。1440 × 768 只为 UI-22 必测，本步可选。面板本身的在视口由 S73 ① 负责。
3. **中英、红绿**：u4 的截图覆盖 zh-red、zh-green、en-red、en-green 四种组合，各至少一张，包含 2 页的阻断态 ✦ 与理由。本步不写颜色值；合并后的颜色仍只取主题变量（`--color-success`、`--color-danger`、`--color-warning`、`--color-text-muted`、`--color-primary`，见要求 ② 表中各行）。
4. **答案长度（D990）**：本步不改任何答案、范围或 prompt，D990 的上限测试（`design/decisions.md:1022`；`infra/test/demo-ai-answer-limit.test.ts`）照旧覆盖两页：用例在 `infra/test/support/demo-answer-cases-calculators.ts:371`（`investmentCenter`，含输入上界的两例 `:376–377`）与 `:379`（`transferPricing`）。结构上界沿用这些既有用例，不需要新的 Python 复算脚本（规则 34 只适用于改动答案的项）。
5. **键盘**：① Tab 能到达被阻断的 ✦（新增测试 `expectBlockedAndDescribed`，`asset-interpret-blocked-support.ts:25`，用 `tabTo` 逐次 Tab）；② 它的可访问描述等于可见理由（同一函数中 `getByRole("button", { name, description })`）；③ Enter 与点击被忽略（`expectActivationIgnored`，`:39`）；④ 有结果时 Tab 到 ✦、Enter 打开面板、Tab 进入面板（既有 `investment-center-keys.test.tsx:34–41`），Esc 收起面板后焦点回到 ✦（`:45–47`；`transfer-pricing-keys.test.tsx:40–42`），由 `interpret-button.tsx:65–68` 的 `close()` 保证；⑤ 面板的“收起”按钮（`interpret-labels-zh.ts:14` / `interpret-labels-en.ts:14`）在真实 Chrome 中从 ✦ 起用 Tab 能到达，记入自查结果。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1272 | UI-18 第 7 步（TL 已裁定，照提议通过；开 PR 前按实际 main 重算全站 `blocked=` 计数）：① “业绩评价”子组（`navigation.ts:165–172`，4 页）中仍手写阻断 ✦ 的 2 页（投资中心、转移定价）统一为 `InterpretButton blocked=`，不传 `ariaLabel`，阻断态 `key` 含 `"blocked"`，两种理由（“未填完 + 改正输入” / “改正输入”）逐字不变并共用一个阻断态 `key`，理由 `<span>` 的 `id`、`className` 不变；② 合并 `investment-center.css` 3 处、`transfer-pricing.css` 5 处，并**提议**一并合并 `economic-value-added.css` 2 处（S73 字面为“两页 CSS”，冲突域写的是子组 CSS；不批时缩为 2 个文件 8 处，经济增加值转入 S74 第 8 步），计算样式不变；③ 分部报告（无结果时隐藏 ✦）、经济增加值的 tsx 与测试、`segments.css`（无重复）不在本步；④ D1253 ① 往返自查适用、窄屏不适用；⑤ 独立 QA 不需要（复核 S73 ③：UI-22 的面板改动不影响被阻断的 ✦）；首屏 ±0，改动页面的路由、chunk 与 CSS 只许 ±0 或减少，CSS 键名按实际报告（run 49960888583）；⑥ ① UI-22 合并后开工（已合并，`cc2de9d`），全站手写 `disabled` 由 6 行降到 4 行，`blocked=` 接口保持不变供 ④ 抽取 | 界面 | `count-ui18s7.out.txt`；S73 ③；第 6 步 D1264；第 5 步 D1262；第 4 步 #1077；D1226、D1231、D1253、D1268 |
