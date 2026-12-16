# UI-18 第 4 步：“收入与税”子组 ✦ 入口一致化

- 来源：[S71](S71.md) 有序 Backlog ⑤（D1254 ①）；设计决定 D1259（PO 提议，TL 已裁定，照提议通过）。冲突域见下文。
- 基线：main `ef0b9b3`（`ef0b9b3f842f96e092b7d037a0fae40b6591c129`）。凡描述现有代码的句子都附 `ef0b9b3` 上核对过的 `path:line`（规则 18）。**开工与 rebase 时在实际 base 上重核**；不符时停下报 PO。
- 开工前 PR 正文第一行写“任务书：`design/tasks/UI-18-step4-revenue-tax.md` @ `<main 上的提交>`”（规则 22）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 ②③④、D1230、D1231（重复选择器按完整选择器统计，评审复算）与 D1253 ①（适用项见“真实 Chrome 自查”）。
- 本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 只改界面结构：不加迁移，不改契约、文案键、解读范围与计算。独立 QA：**不需要**（理由见“验收”）。
- **结构照 UI-18 第 3 步**（[任务书](UI-18-step3-liabilities.md)，D1252，#1068）；第 3 步又沿用第 2 步（[任务书](UI-18-step2-financial-instruments.md)，D1234）与第 1 步（D1226）。下文只写本步的页面、行号、数字与不同之处；没有写到的做法、措辞与验收口径一律同第 3 步。

## 来由

第 3 步（#1068，合并提交 `3317b4c`）把“负债”子组仍手写的 2 页 ✦ 改为 `InterpretButton blocked=`，并合并 6 个 CSS 文件 11 处重复的完整选择器，首轮通过。[S71 Backlog](S71.md) 把“收入与税”子组选为 ⑤（`design/tasks/S71.md:44`、`:60`），本步接上。

在 `ef0b9b3` 上逐页核对后，与第 3 步有两处不同：

- **递延所得税有两个阻断条件**：输入未填完或有误时没有结果；应纳税所得额为负（`taxLoss`）时有结果、但 ✦ 仍被阻断，理由文字不同。第 3 步两页都只有单一条件。
- **重复选择器少**：3 个 CSS 文件共 2 处，递延所得税的 CSS 没有。

## 范围

### 页面：“收入与税”子组（`packages/web/src/app/navigation.ts:109–116`）

`navigation.ts:110` 是子组标题 `shell.nav.revenueTax`，`:112–114` 是 3 个链接。本步不改 `navigation.ts`。路径都相对 `packages/web/src/`。

| 路由（`navigation.ts`；`app/routes.ts`） | 页面文件（行数） | CSS（行数；页面导入行） | ✦ 现状（`ef0b9b3`） | 要求 ① | 要求 ② |
| --- | --- | --- | --- | --- | --- |
| `/revenue-recognition`（`:112`；`:59`） | `revenue/RevenueRecognition.tsx`（127） | `revenue/revenue-recognition.css`（101） | 已用 `blocked=`（`:108`） | 不改 | **改** |
| `/deferred-tax`（`:113`；`:49`） | `income-tax/DeferredTax.tsx`（122） | `income-tax/deferred-tax.css`（107；`:12`） | 手写：`<button` `:82`、`disabled` `:85`、`aria-describedby` `:86` | **改** | 无重复，只复核 |
| `/bad-debt-allowance`（`:114`；`:33`） | `receivables/BadDebtAllowance.tsx`（129） | `receivables/bad-debt-allowance.css`（100；`:13`） | 手写：`<button` `:81`、`disabled` `:84`、`aria-describedby` `:85` | **改** | **改** |

页面组件都经 `app/lazy-pages.ts` 懒加载（`:130`、`:112`、`:106`，顺序同上表）；每个 CSS 只被它自己的页面导入。

### 范围收窄：要求 ① 只改 2 页

- **收入确认**：FAMA-41（D1103）在建页时就用了 `blocked=`；具名 `blockedReason(state, panel, t)`（`RevenueRecognition.tsx:64–68`），面板状态经 `onPanel`（`:107`），理由写在无 `id` 的 `<p className="revenue-note">`（`:111`）。它不传 `ariaLabel`。本步**不改**它的 tsx 与测试，只做要求 ②。
- 子组件中其他按钮的 `disabled`（增删行按钮，见“测试”中不改的断言）不是 ✦，不改。

### 两页的阻断理由与面板关闭

两页的 `ExplainButton` 结构与第 3 步改前相同：有结果时返回 `InterpretButton`，`key` 为 `` `${company} ${JSON.stringify(state.inputs)}` ``；否则返回手写按钮与理由 `<span>`。

| 页面 | `ExplainButton`（文档注释） | `if` / 有结果时的 `key` / `scope` / `label` | 理由 `<span id>`（`className`） | 何时没有结果（钩子） | 可见理由文字（中 / 英键所在行） | 调用点 |
| --- | --- | --- | --- | --- | --- | --- |
| DeferredTax | `:50–95`（`:46–49`） | `if (state.result?.status === "ok")` `:62` / `:65` / `:69–72`（`items` 逐行复制 `:71`） / `:76` | `deferred-tax-blocked` `:90–92`（`deferred-tax-note`） | `income-tax/use-deferred-tax.ts:116`（`status === "invalid"` 时没有结果；`taxLoss` 时有结果） | 有结果（`taxLoss`）：`deferredTax.explainTaxLoss` + 空格 + `deferredTax.explainBlocked`；无结果：`deferredTax.incomplete` + 空格 + `deferredTax.explainBlocked`（`:79`、`:91`；`income-tax/deferred-tax-labels.ts:68`、`:70`、`:71`；`-labels-en.ts:69`、`:71`、`:72`） | `:108` |
| BadDebtAllowance | `:53–94`（`:52`） | `if (state.result)` `:65` / `:68` / `:72`（`sentInputs` `:47–50`） / `:76` | `bad-debt-blocked` `:89–91`（`bad-debt-note`） | `receivables/use-bad-debt-allowance.ts:83`（只有 `status === "value"` 时有结果） | `badDebt.incomplete` + 空格 + `badDebt.explainBlocked`（`receivables/bad-debt-allowance-labels.ts` 英 `:38`、`:63`，中 `:97`、`:122`；同一文件两种语言） | `:116` |

- 递延所得税的结果状态是 `"ok" | "taxLoss" | "invalid"`（`DeferredTaxResult`，`packages/core/src/contracts/deferred-tax.ts:122–125`；`taxLoss` 的提示见 `income-tax/deferred-tax-result.tsx:162`）。现有文档注释 `DeferredTax.tsx:48` 写的是 `tax_loss`，与代码不符；改写注释时用 `taxLoss`。
- 坏账准备在字段有误时也显示“未填完”这一条理由（`BadDebtAllowance.tsx:90`），本步不加分支，原样保留（同第 3 步的利润分配）。
- 两页开头有导入顺序的注释（`DeferredTax.tsx:2–3` 对齐 ProfitAppropriation，`BadDebtAllowance.tsx:3–4` 对齐 ProcessCosting），注释说这样首屏才不超预算。本步不调整导入，`InterpretButton` 已在 `DeferredTax.tsx:1`、`BadDebtAllowance.tsx:2` 导入。

### CSS：3 个文件 2 处，全部要改；前两步的 17 个文件只复核

按**完整选择器**统计（D1231），口径同第 3 步，行号是选择器本身所在的行。复算见下节。

| CSS 文件（行数） | 重复（`ef0b9b3`） | 本步 |
| --- | --- | --- |
| `revenue/revenue-recognition.css`（101） | 1：`.revenue-note` `:18`（列表 `:14–18`）、`:21` | **改** |
| `income-tax/deferred-tax.css`（107） | 0 | 只复核 |
| `receivables/bad-debt-allowance.css`（100） | 1：`.bad-debt-buckets` `:7`（列表 `:4–7`）、`:12` | **改** |
| 第 2、3 步的 17 个文件 | 0 | 只复核（回归，不改） |

## 复算（D1231）

脚本已提交在任务书旁：[`UI-18-step4-evidence/count-ui18s4.py`](UI-18-step4-evidence/count-ui18s4.py)，`ef0b9b3` 上的完整输出见 [`count-ui18s4.out.txt`](UI-18-step4-evidence/count-ui18s4.out.txt)。脚本由第 3 步的脚本复制而来，只换了文件清单（D2 扩为第 2、3 步共 17 个文件）；它只用 `git show` / `git grep` 读指定提交，与工作区无关。输出 A、B、C、D1、D2 五节，D1 或 D2 有重复时退出码为 1。

```powershell
$env:PYTHONIOENCODING = 'utf-8'
python design/tasks/UI-18-step4-evidence/count-ui18s4.py ef0b9b3
```

`ef0b9b3` 上的输出节选（退出码 1）：

```text
A. page files: hand-written disabled / blocked= / aria-describedby=*-blocked
  /revenue-recognition   revenue/RevenueRecognition.tsx       disabled 0 (-)  blocked= 1 (:108)  describedby 0 (-)
  /deferred-tax          income-tax/DeferredTax.tsx           disabled 1 (:85)  blocked= 0 (-)  describedby 1 (:86)
  /bad-debt-allowance    receivables/BadDebtAllowance.tsx     disabled 1 (:84)  blocked= 0 (-)  describedby 1 (:85)
B. packages/web/src
  blocked= 42 lines / 41 files; hand-written disabled 16 lines
D1. this step's three CSS files
  ...
  TOTAL duplicate selectors: 2 in 3 files
D2. steps 2 and 3's seventeen CSS files (regression)
  ...
  TOTAL duplicate selectors: 0 in 17 files
```

评审在最终 head 上运行同一命令（`<head SHA>` 代替 `ef0b9b3`），期望：A 节 3 行都是 `disabled 0`、`blocked= 1`、`describedby 0`；D1 为 `TOTAL duplicate selectors: 0 in 3 files`；D2 仍为 `0 in 17 files`；退出码 0。脚本本身是本步的证据，不在 PR 中修改。

## 要求

### ① 被阻断的 ✦ 统一为 `InterpretButton blocked=`（2 个页面）

做法、行为变化与“保持不变”各条同第 3 步要求 ①。本步的参照实现换成第 3 步的结果 `lease/LeaseLiability.tsx`（`ef0b9b3`）：`blockedReason` 文档注释 `:47`、函数 `:48–52`；`ExplainButton` 文档注释 `:54–57`、函数 `:58–92`；`const blocked` `:70`；阻断态 `key` `:74`（`` `${company} ${blocked ? "blocked" : JSON.stringify(state.inputs)}` ``）；`blocked={blocked}` `:83`；理由 `<span>` 只在阻断时渲染 `:85–89`。`ai-interpret/interpret-button.tsx`、`theme/components.css` 与 `asset-interpret-blocked-support.ts` 在 `0f890d2..ef0b9b3` 之间没有改动（`git diff --stat 0f890d2 ef0b9b3 -- <三个文件>` 为空），第 3 步引用的行号仍然有效。

本步的具体要求：

- **不传 `ariaLabel`**，可访问名保持 `✦ ` + 原 label；与第 1–3 步统一。
- 每页一个具名的 `blockedReason`，返回 `string | undefined`，用模板字符串拼出与改前逐字相同的文字（中、英各一，含中间的空格）：
  - **DeferredTax** 两个分支：`state.result?.status === "ok"` 时 `undefined`；有结果而不是 `ok`（即 `taxLoss`）时 `explainTaxLoss` + 空格 + `explainBlocked`；没有结果时 `incomplete` + 空格 + `explainBlocked`。与改前 `:79` 的判断逐一对应，不改判断条件。
  - **BadDebtAllowance** 一个分支：`state.result` 存在时 `undefined`，否则 `incomplete` + 空格 + `explainBlocked`。
- 理由 `<span>` 的 `id`（`deferred-tax-blocked`、`bad-debt-blocked`）与 `className` 不变；有结果时的 `key`、`target`（含 DeferredTax 的 `items` 逐行复制、BadDebtAllowance 的 `sentInputs`）、`label` 不变；阻断态 `key` 含 `"blocked"`，使阻断时已打开的面板随旧实例卸载。**DeferredTax 的两种阻断用同一个 `"blocked"` 键**：从 `ok` 变为 `taxLoss` 或变为无结果，面板都关闭；在两种阻断之间切换时按钮保持阻断、理由文字随之改变。
- 去掉手写 `<button disabled>` 及其 `aria-describedby`；不改 `ai-interpret/**`。
- `ExplainButton` 的文档注释（`DeferredTax.tsx:46–49`、`BadDebtAllowance.tsx:52`）改为说明阻断与 `key` 的作用，参照 `LeaseLiability.tsx:54–57`；DeferredTax 的注释写明两种阻断。

**改后数字**（u1）：

| 范围 | 命令 | 历史 | `ef0b9b3` | 本步后（期望） |
| --- | --- | --- | --- | --- |
| 两页手写 `disabled` | `git --no-pager grep -n -E "^ *disabled$" <commit> -- packages/web/src/income-tax/DeferredTax.tsx packages/web/src/receivables/BadDebtAllowance.tsx` | — | 2（`:85`、`:84`） | **0** |
| 3 页 `blocked=`（**验收口径**） | `git --no-pager grep -c -e "blocked=" <commit> -- <3 个页面文件>` | — | 收入确认 1、递延所得税 0、坏账准备 0 | **每页 1** |
| 3 页的 `aria-describedby` | `git --no-pager grep -n -e "aria-describedby" <commit> -- <3 个页面文件>` | — | 2（`DeferredTax.tsx:86`、`BadDebtAllowance.tsx:85`） | **0** |
| 全仓 `blocked=`（只作参考） | `git --no-pager grep -n -e "blocked=" <commit> -- packages/web/src` | `0f890d2` 39 / 38 | 42 行 / 41 个文件（第 3 步 #1068 +2，FAMA-63 #1069 的 `fx-statement-translation/FxStatementTranslation.tsx` +1） | 44 / 43（若其间无其他合并） |
| 全仓手写 `disabled`（只作参考） | `git --no-pager grep -n -E "^ *disabled$" <commit> -- packages/web/src` | `0f890d2` 18 | 16 | 14 |

验收以“3 页每页 1”与“两页 0”为准。开工时在实际 base 上重算全仓数字并写进 PR 正文；FAMA-64（D1256）、FAMA-65（D1258）若先合并，新页面多半各多出一处 `blocked=`，不算本步范围外改动。

### ② 合并重复的完整选择器（2 个文件 2 处）

规则同第 3 步要求 ②：合并后每个属性的最终取值与原来相同；1180 px 与 390 px 下计算样式不变（u2）；不改类名，不引入共用类或新文件。

| 文件 | 现状（`ef0b9b3`） | 合并做法 | 为什么计算样式不变 |
| --- | --- | --- | --- |
| `revenue-recognition.css` | `.revenue h3, .revenue h4, .revenue-steps p, .revenue-gap p, .revenue-note { margin: 0 }` `:14–20`；`.revenue-note { color }` `:21–23` | 列表去掉 `.revenue-note`；`margin: 0` 并入 `:21` 段 | 相邻、属性不相交、特异性相同。其后设置该元素属性的只有 `.revenue-table-note`（`:89–92`，`padding` 与 `font-size`，不设 `margin`），与合并无关。元素都是 `<p>`：`RevenueRecognition.tsx:111`、`:112`，`revenue/revenue-recognition-inputs.tsx:110`，`revenue/revenue-recognition-result.tsx:108`、`:162` |
| `bad-debt-allowance.css` | `.bad-debt, .bad-debt-inputs, .bad-debt-results, .bad-debt-buckets { display: grid; gap: var(--space-4); align-items: start }` `:4–11`；`.bad-debt-buckets { gap: var(--space-2) }` `:12–14` | 列表去掉 `.bad-debt-buckets`；`:12` 段写成 `display: grid; gap: var(--space-2); align-items: start` | 相邻、特异性相同；原来 `gap` 被 `:13` 覆盖为 `space-2`，合并后直接取 `space-2`，`display` 与 `align-items` 不变。元素是 `receivables/bad-debt-allowance-inputs.tsx:129` 的 `<div className="bad-debt-buckets">`；FA-7 走查按 `.bad-debt-buckets .grid-wrap` 定位（`packages/infra/test/support/textbook-walkthrough-fa7.ts:38`），类名不变 |

**不在本步**：

- 收入确认的 tsx：`blockedReason`、无 `id` 的理由 `<p>`、`onPanel` 都不改；
- 管理会计页面与银行对账中的手写 `disabled`（`ef0b9b3` 上全仓 16 行，本步后 14 行；S71 Backlog 记为“以后”，`S71.md:47`）；
- 3 个 CSS 文件以外的重复选择器，跨页面共用的 CSS 类；
- `ai-interpret/**`、`app/navigation.ts`、`app/lazy-pages.ts`、`app/routes.ts`、`ui/labels.ts`。

## 测试

改写下列断言，口径同第 3 步：原为 `true` 的改为断言 `aria-disabled` 为 `"true"`，原为 `false` 的改为断言 `aria-disabled` 为 `null`。测试路径相对 `packages/web/test/`。

**复算命令**（`ef0b9b3` 上 **12 行，4 个文件**）：

```powershell
git --no-pager grep -n -e "explain(zh).disabled" ef0b9b3 -- "packages/web/test/deferred-tax*" "packages/web/test/bad-debt-allowance*"
```

| 测试文件（行数） | 必须改的行（`false` 已标注，其余为 `true`） |
| --- | --- |
| `deferred-tax-keys.test.tsx`（145） | `:94`、`:133`、`:143` |
| `deferred-tax.test.tsx`（178） | `:129`（false）、`:149`、`:170` |
| `bad-debt-allowance-keys.test.tsx`（89） | `:83`（false）、`:87` |
| `bad-debt-allowance.test.tsx`（207） | `:117`（false）、`:155`、`:182`、`:195` |

另外**必须改 1 行**：`bad-debt-allowance.test.tsx:156` 断言 ✦ 的 `aria-describedby` 为 `"bad-debt-blocked"`，改后会失败；改为按 ARIA 计算描述（`getByRole("button", { name, description })`）或调用共用的 `expectBlockedAndDescribed`。同第 3 步 `profit-appropriation.test.tsx:180` 的做法。

合计 13 行。开工时在实际 base 上用同一命令重数（另加 `git --no-pager grep -n -e "-blocked" <base> -- <同上两个 glob>`，`ef0b9b3` 上 2 行：`bad-debt-allowance.test.tsx:156`、`deferred-tax.test.tsx:150`），不符时停下报 PO。

**不改的相关断言**（列出以免误改）：

- 增删行按钮的 `disabled`：`deferred-tax-keys.test.tsx:81`（`addButton`）、`bad-debt-allowance.test.tsx:177`（`add`），它们不是 ✦。
- 按 `id` 读理由文字：`deferred-tax.test.tsx:150–152`（`taxLoss` 的理由），改后仍须通过。
- `explain` 辅助函数按可访问名查找按钮，可访问名不变：`deferred-tax-support.ts:33–34`、`bad-debt-allowance-support.ts:22–23`。
- 有结果时 Tab 到 ✦、Enter 打开、Esc 后焦点回到 ✦：`deferred-tax-keys.test.tsx:55–71`，改后仍须通过。
- 收入确认的测试（复算脚本 C 节 13 行含 `disabled`，✦ 都已用 `getAttribute("aria-disabled")`，其余是增删行按钮与输入框）不改。

**新增组件测试**（中英两种语言，用 `describe.each`，同第 3 步）：

- 直接复用共用支撑 `asset-interpret-blocked-support.ts`：`expectBlockedAndDescribed`（`:25–32`）、`expectActivationIgnored`（`:39–45`）、`expectPanelClosesWhenBlocked`（`:48–56`）。两页的理由都有 `id`，**不需要追加**辅助函数。
- **DeferredTax**：两种阻断各一组——
  - 无结果（例如删去全部行，同 `deferred-tax-keys.test.tsx:85–95`）：Tab 能到达 ✦，描述等于“未填完”理由；Enter 与点击都不打开面板；
  - `taxLoss`（用 `fa11Contrasts.taxLoss` 的输入，同 `deferred-tax.test.tsx:137–138`）：同上，描述等于“应纳税所得额为负”理由；
  - 面板关闭：从样例（`ok`）打开面板后改成 `taxLoss` 输入，面板关闭、理由可见。
- **BadDebtAllowance**：无结果一组（Tab、描述、Enter / 点击不开、面板关闭）；另加一例“字段有误”（例如比率 `100.01`，同 `bad-debt-allowance.test.tsx:137`），断言理由文字仍是“未填完”那一条，以锁定现有行为。
- 放进现有的 `deferred-tax-keys.test.tsx` 与 `bad-debt-allowance-keys.test.tsx`，不新增测试文件。

**GUI 走查**：FA-7、FA-11 教材走查在有结果时按 `✦ ` + label 打开 ✦（`packages/infra/test/support/textbook-walkthrough-fa7.ts:83`、`textbook-walkthrough-fa11.ts:56`），两个文件中没有 `disabled` 或 `blocked`，预期不改，只在 CI 跑。

## 真实 Chrome 自查（D1253 ①）

D1253 ① 只适用于改动 UI 或浏览器行为的 PR；本步改了两页 ✦ 的阻断写法与 CSS，属于此类。两项按 D1253 ① 的适用条件逐项判定（`design/tasks/S71.md:124`）：

- **往返：适用**（改动涉及懒加载 ✦ 的阻断与 `key`，页面带公司切换）。在递延所得税与坏账准备各做一次，按 D1253 ① 原样做带无效输入与延迟加载面板的 A→B→A，方法与各步前置照 [UI-19 任务书](UI-19-company-round-trip-reset.md)“第一步”，与 [FAMA-64 任务书](FAMA-64-held-for-sale.md)“D1253 自查”的往返项同一做法：
  - **冷路径**（必做）：新的页面文档（模块未加载），A 公司载入样例，用 Network 节流扣住面板 chunk（不用断点）；按 ✦，确认 `aria-expanded="true"` 且面板未出现，**不收起**；让输入失效（递延所得税清空税率，`contracts/deferred-tax.ts` 的 `invalid_decimal`；坏账准备把第 1 组比率改为 `100.01`，超过上限 `100` 即 `too_large`；结果区无结果）→ 换到 B（B 已渲染）→ 回到 A（输入仍失效、无结果，chunk 仍挂起）。放开前后各记录 `aria-expanded`、`aria-disabled`、`title`；放开后点击与 Enter 各一次：都不打开面板，Network 中无 `/ai/interpret` 请求。任一步前置未达到时记“未测”并重做，不得记为通过。
  - **已加载路径**（另测）：同一文档中先让面板加载并得到回答，再让输入失效 → 换 B → 回 A：✦ 为 `aria-disabled`，点击与 Enter 不打开面板、不发请求。递延所得税另用 `taxLoss` 输入做一次（有结果但阻断）。
  - 本步不改各页按公司保存输入的方式；回到 A 时 ✦ 按当前输入阻断即为通过，否则停下报 PO 与 TL。
- **窄屏：不适用**。D1253 ① 的窄屏项适用于“有结果表或标签列的改动”；本步不改任何结果表、标签列或它们的样式。`bad-debt-allowance.css` 的 `.bad-debt-buckets` 是账龄组表的外层容器，合并后计算样式逐项不变；390 px 下的不变由 u2 的计算样式比对、不溢出由 u4 的截图覆盖。

结果写进 PR 正文（截图或录屏链接 + 一句结论）；这是开发自查，不替代 u2、u4 的证据。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| u1 | “改后数字”表前三行在最终 head 上成立：两页手写 `disabled` 为 0（`ef0b9b3` 上 `DeferredTax.tsx:85`、`BadDebtAllowance.tsx:84`）；3 个页面文件 `blocked=` 每个为 1；3 个页面文件中 `aria-describedby` 为 0；复算脚本 A 节与之一致 | PR 正文贴命令与输出 |
| u2 | 复算脚本在最终 head 上 D1 为 `0 in 3 files`、D2 为 `0 in 17 files`、退出码 0；3 个页面在 1180 px 与 390 px 下各取标题区、可用态的 ✦、理由文字、提示（含收入确认的 `.revenue-note` 各处）、输入区（含坏账准备的账龄组区 `.bad-debt-buckets`）、结果表的计算样式，改前改后逐项相同；两页阻断态 ✦ 的外观变化是有意的，不计入比对、由 u4 记录 | PR 正文贴脚本输出与比对结果 |
| u3 | 递延所得税、坏账准备两页中英两种语言下：被阻断的 ✦ 可用 Tab 聚焦，可访问描述等于可见理由；Enter / 点击不打开面板；变为阻断时已打开的面板关闭。递延所得税两种阻断的理由文字各自正确。收入确认的现有 ✦ 测试不改且通过 | 组件测试 |
| u4 | 3 个页面在 390 px 与 1180 px 下截图，阻断态与可用态各一组（递延所得税的阻断态取 `taxLoss`），红绿主题各一次；不横向溢出 | PR 截图 |
| u5 | bundle：首屏 ±0；3 个页面的 CSS 与两页的路由、chunk 只许减少或 ±0；其余（含收入确认的 JS）±0。按下节的 `budgets` 运行 `Bundle measure` 工作流，作业成功 | run 链接与工件 |
| u6 | 请求评审前，最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| u7 | DoD 逐条勾选，不适用的写明理由；D1253 ① 的往返自查结果与窄屏“不适用”的理由写进 PR 正文；请求合并前 PR 正文的勾选与评审状态与实际一致（D1230） | PR 正文 |

**独立 QA 不需要的理由**（同第 1–3 步，D1226 ⑤；本步再确认）：

- 只改 2 个按钮的阻断写法与 2 个 CSS 文件的结构，计算、文案、数据与解读范围都不变；
- 递延所得税多出的第二个阻断条件不是新行为：改前已按同一条件阻断并显示同一理由（`DeferredTax.tsx:62`、`:79`），本步只换写法，并由 u3 两组用例锁定；
- 视觉由 u2 两种宽度的计算样式比对与 u4 的截图覆盖；评审逐项核对 u1–u5，并按 D1231 自行运行复算脚本。

## 首屏与 bundle

| 项 | 预算 |
| --- | --- |
| 首屏 | **±0** |
| 递延所得税、坏账准备的路由与 chunk | 只许减少或 ±0 |
| 3 个页面的 CSS | 只许减少或 ±0 |
| 其余（含收入确认的路由与 chunk） | ±0 |

`budgets` 语法与工作流用法同第 3 步（`scripts/measure/README.md:75–85`；`.github/workflows/bundle-measure.yml`）。本步的 `budgets`（整串原样填入）：

```text
--first-screen 0 --route src/income-tax/DeferredTax.tsx=+0 --chunk src/income-tax/DeferredTax.tsx=+0 --route src/receivables/BadDebtAllowance.tsx=+0 --chunk src/receivables/BadDebtAllowance.tsx=+0 --chunk assets/RevenueRecognition.css=+0 --chunk assets/DeferredTax.css=+0 --chunk assets/BadDebtAllowance.css=+0
```

```powershell
gh workflow run bundle-measure.yml --ref main -f base=<合并基> -f head=refs/pull/<PR 号>/head `
  -f budgets="<上面整串>"
gh run list --workflow bundle-measure.yml --limit 1
```

- 收入确认的路由与 chunk 不列，按 ±0 判定：它的 tsx 不改，只有 CSS 变化。
- 3 个 CSS 键名是按第 3 步的命名规则（`assets/<页面组件名>.css`）推出的，**未在报告中核对**；先在 base 的报告里核对，不符时只改键名，不改限额。
- 某项写了 `+0` 却实际 ±0 不算问题；任何一项增加：停下报 PO 与 TL，不自行放宽。
- PR 正文附 run 链接、作业摘要中的 `budgets:` 行与 `RESULT` 行，以及工件中涉及项的原始数据。

## 可读性

对照路线图 §5 ①–⑥，同第 3 步：

- ① 文件大小：3 个页面文件 ≤ 129 行，3 个 CSS ≤ 107 行，4 个测试文件 ≤ 207 行；新增测试后 `*-keys` 文件仍须远低于热点（> 800 行）。
- ② 函数：改后两页的 `ExplainButton` 只剩一个分支；理由由具名的 `blockedReason` 给出。具名函数各 ≤ 80 行、嵌套 ≤ 3（D940）。
- ③ 重复：不为 2 页抽共用组件。
- ④ 命名：理由函数统一叫 `blockedReason`，阻断态 `key` 统一含 `"blocked"`。
- ⑤ 注释：`ExplainButton` 的文档注释改为说明阻断与 `key` 的作用；DeferredTax 注释中的 `tax_loss` 改为 `taxLoss`。
- ⑥ PR 列出改动最大的三个文件。

## 冲突域

- **与 ① UI-19、② FAMA-64 不相交**：UI-19 的冲突域写明这两页不在候选页中（`UI-19-company-round-trip-reset.md:115`；3 页 `usePerCompany` 为 0 处：`git --no-pager grep -c usePerCompany ef0b9b3 -- packages/web/src/revenue/ packages/web/src/income-tax/ packages/web/src/receivables/` 无输出）；FAMA-64 新建 `src/held-for-sale/` 并改教材共用面与 `navigation.ts` 一行，本步一律不碰。
- **与 ③ UI-20、④ FAMA-65 不相交**：它们改教材页、契约上限、`navigation.ts` 与新页面目录，本步不碰。
- **唯一可能共用的文件是 `scripts/test-shard-weights.json`**，按键划分：本步不新增测试文件，预期不改该文件；确需时只改本步改动的测试文件的键（`ef0b9b3` 上 `:389` `bad-debt-allowance-keys` 2765、`:390` `bad-debt-allowance` 2585、`:451` `deferred-tax-keys` 6000、`:453` `deferred-tax` 6000）。rebase 时重核行号。
- **独占**：2 个页面文件 `income-tax/DeferredTax.tsx`、`receivables/BadDebtAllowance.tsx`；2 个 CSS `revenue/revenue-recognition.css`、`receivables/bad-debt-allowance.css`；4 个测试文件（见“测试”）。
- **不改**：收入确认的 tsx 与测试；3 页的 labels、inputs、result 子组件与 `use-*.ts` 钩子；`income-tax/deferred-tax.css`；`asset-interpret-blocked-support.ts`；`app/navigation.ts`、`app/lazy-pages.ts`、`app/routes.ts`、`ui/labels.ts`、`ai-interpret/**`；前两步的 17 个 CSS 文件；`docs/demo/**`、`docs/release/**`。

## 与 Demo 的隔离

同第 3 步：不使用端口 4173、4392、4393，不碰 Demo 的进程与数据目录；Demo 窗口内不在本地跑任何 Vitest（规则 16）。

- v0.45.0 的捕获脚本在有结果时点击 FA-11 的 ✦（`docs/demo/v0.45.0/scripts/capture-v0.45.0.mjs:143` 的 label，`:1266` 经 `calculatorInterpret`），FA-7 按结果单元格选择器截图（`:59–60`、`:784`）；本步不改有结果时的按钮，也不改这些类名。若候选树变化，由版本会话按 [Demo 模板要求 30](../../docs/demo/TEMPLATE.md) 静态清扫（D1223 ①）。
- 用户文档没有提到被阻断的 ✦，不需要改。

## 防止打回

同第 3 步的表，只有下列几行的写法不同；其余各行照第 3 步写“不适用”。

| 改进 | 本步 |
| --- | --- |
| 让结果过时的入口逐个列出 | 适用：DeferredTax 两种阻断、BadDebtAllowance 一种，变为阻断时面板关闭（u3） |
| 重复选择器按完整选择器统计，评审复算（D1231） | 适用：复算脚本随任务书提交（u1、u2） |
| bundle 预算由工作流判定（D1239） | 适用：按“首屏与 bundle”的 `budgets` 运行（u5） |
| 真实 Chrome 自查（D1253 ①） | 往返适用，窄屏不适用（理由见该节）；结果写进 PR 正文（u7） |
| 请求评审前 exact head 的 CI 与 Full 全绿（D1223 ④） | 适用（u6） |
| 合并前 PR 正文与实际回执一致（D1230） | 适用（u7） |
| 合并 head 有 QA 结论 | 不需要 QA，写明 |

## 决定

| 编号 | 决定 | 类型 | 依据 |
| --- | --- | --- | --- |
| D1259 | UI-18 第 4 步的范围（PO 提议，TL 已裁定，照提议通过）：<br>① **页面族**：“财务会计专题”的“收入与税”子组 3 个页面（`navigation.ts:109–116`，`ef0b9b3`）；<br>② **被阻断的 ✦**：递延所得税、坏账准备两页仍是手写 `<button disabled>`，改为 `InterpretButton blocked=`，手写 2 → 0，3 页 `blocked=` 每页 1；递延所得税保留“无结果”与 `taxLoss` 两种阻断及各自的理由文字，两种阻断共用含 `"blocked"` 的 `key`；理由 `id` 不变；不传 `ariaLabel`，不改 `ai-interpret/**`；收入确认不改 tsx；<br>③ **CSS 完整选择器**：3 个 CSS 文件 2 处重复全部合并，第 2、3 步的 17 个文件复核为 0；复算脚本随任务书提交，评审复算；1180 / 390 px 计算样式不变；<br>④ **预算**：首屏 ±0，两页的路由与 chunk、3 页的 CSS 只许减少或 ±0，其余 ±0，用工作流的 `budgets` 判定；<br>⑤ **自查与 QA**：D1253 ① 往返适用、窄屏不适用；不需要独立 QA（D1226 ⑤ 再确认）；无迁移；<br>⑥ **并行**：与 UI-19、FAMA-64、UI-20、FAMA-65 文件不相交，`test-shard-weights.json` 按键划分；管理会计页面与银行对账的手写 ✦ 不在本步 | 设计 | [S71](S71.md)；D1254；D1252；D1234；D1226；D1231；D1239；D1253 |
