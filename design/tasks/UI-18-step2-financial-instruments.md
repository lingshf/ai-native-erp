# UI-18 第 2 步：“金融工具”子组 ✦ 入口一致化

- 来源：[S70](S70.md) 有序 Backlog ④（D1227）；排在第一个空出来的开发位（[S70 人员与并行](S70.md#人员与并行d1227tl-裁定)）。设计决定 D1234（PO 提议，TL 预留并授权决定号）。
- **开工前提：FAMA-60（#1052）已合并到 main。** #1052 改 `packages/web/src/app/navigation.ts`；本步虽不改该文件，也不得与 #1052 并行开工（TL 指令，S70 冲突域约束）。#1052 合并前不开分支、不推提交。
- 基线：main `8a033be`（`8a033bebb8e210d0dab993ab991dd2d6de9a0385`）。`packages/web/**` 在 `8a033be` 与 S70 的现状基点 `20cb7b6` 之间没有改动（`git diff --stat 20cb7b6 8a033be -- packages/web` 为空）。凡描述现有代码的句子都附 `8a033be` 上核对过的 `path:line`（规则 18）；**开工与 rebase 时重核（#1052 合并后的 main）**，不符时停下报 PO。
- 开工前 PR 正文第一行写“任务书：`design/tasks/UI-18-step2-financial-instruments.md` @ `<main 上的提交>`”（规则 22）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 ②③④、D1230（请求合并前 PR 正文的 DoD 勾选与 QA / 评审状态与实际回执一致）与 D1231（重复选择器按完整选择器统计，评审复算）。
- 本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 只改界面结构：不加迁移，不改契约、文案键、解读范围与计算。独立 QA：**不需要**（理由见“验收”）。
- 做法沿用 UI-18 第 1 步（[S69 UI-18 任务书](S69.md#ui-18-任务书)，D1226），下文只写本步的页面、行号与不同之处。

## 来由

UI-18 第 1 步（S69，#1045）把“资产”子组 8 页的被阻断 ✦ 统一为 `InterpretButton blocked=`，首屏 ±0、零打回。“金融工具”子组 7 页的 ✦ 全部仍是手写的 `<button disabled>`：被阻断时按钮不可聚焦，键盘用户 Tab 不到它；写法也与已统一的页面不同。

S69 回顾[问题四](S69.md#问题四任务书的重复选择器只算顶层)：第 1 步的任务书只按顶层 `{` 统计重复选择器，漏掉了 `.agi .agi-emphasis` 这类后代选择器，“资产”子组留下 4 个文件 5 处重复。本步一并清理，并按 D1231 用完整选择器复算。

## 范围

### 页面：“金融工具”子组（`packages/web/src/app/navigation.ts:85–93`）

`navigation.ts:85` 是子组标题，`:87–93` 是 7 个链接。路径都相对 `packages/web/src/`。

| 路由（`navigation.ts`） | 页面文件（行数） | CSS（行数；页面导入行） | `ExplainButton`（文档注释） | 有结果时的 `key` | 手写按钮 `<button` / `disabled` / `aria-describedby` | 理由 `<span id>` | 调用点 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/debt-investment`（`:87`） | `financial-instruments/DebtInvestment.tsx`（113） | `debt-investment.css`（88；`:12`） | `:47–88`（`:46`） | `:62` | `:75` / `:78` / `:79` | `debt-investment-blocked` `:83–85` | `:102` |
| `/fvoci-debt`（`:88`） | `financial-instruments/FvociDebt.tsx`（114） | `fvoci-debt.css`（100；`:12`） | `:48–89`（`:47`） | `:63` | `:76` / `:79` / `:80` | `fvoci-debt-blocked` `:84–86` | `:103` |
| `/fair-value-investment`（`:89`） | `financial-instruments/FairValueInvestment.tsx`（122） | `fair-value-investment.css`（112；`:18`） | `:56–93`（`:55`） | `:66` | `:80` / `:83` / `:84` | `fair-value-investment-blocked` `:88–90` | `:109` |
| `/expected-credit-loss`（`:90`） | `financial-instruments/ExpectedCreditLoss.tsx`（122） | `expected-credit-loss.css`（109；`:18`） | `:54–96`（`:53`） | `:69` | `:82` / `:85` / `:86` | `expected-credit-loss-blocked` `:90–93` | `:113` |
| `/bond-payable`（`:91`） | `financial-instruments/BondPayable.tsx`（114） | `bond-payable.css`（101；`:12`） | `:47–89`（`:46`） | `:62` | `:75` / `:78` / `:79` | `bond-payable-blocked` `:83–86` | `:103` |
| `/equity-method`（`:92`） | `long-term-investment/EquityMethod.tsx`（129） | `equity-method.css`（110；`:12`） | `:52–94`（`:45–51`） | `:67` | `:81` / `:84` / `:85` | `equity-method-blocked` `:89–91` | `:107` |
| `/consolidation-elimination`（`:93`） | `consolidation/ConsolidationElimination.tsx`（140） | `consolidation.css`（131；`:15`） | `:51–95`（`:50`） | `:66` | `:82` / `:85` / `:86` | `consolidation-blocked` `:90–92` | `:125` |

7 页的 `ExplainButton` 结构相同：`if (state.result)` 时返回 `InterpretButton`，`key` 为 `` `${company} ${JSON.stringify(state.inputs)}` ``，`target.scope.inputs` 为 `{ ...state.inputs }`（不读 `state.result`，阻断态也能安全构造）；否则返回手写按钮与理由 `<span>`。7 页开头都有导入顺序的注释（各文件 `:2` 起，例如 `FvociDebt.tsx:2–3`：导入顺序与相关页面一致，预加载清单才相同，首屏才在预算内），本步不调整导入，`InterpretButton` 的导入已在各页中。

### 各页的阻断理由与面板关闭（S70 要求逐页核对）

“阻断”即 `state.result` 为 `undefined`；面板关闭依赖“有结果 → 无结果”时 `InterpretButton` 被卸载。可见理由文字是两个文本键之间加一个空格。

| 页面 | 理由的条件（页面） | 何时没有结果（钩子） | 可见理由文字 |
| --- | --- | --- | --- |
| DebtInvestment | 单一条件，`:84` | 只在有字段问题时（`financial-instruments/use-debt-investment.ts:66`）；被拒绝的计算结果仍让 ✦ 可用，不变 | `debtInvestment.incomplete` + 空格 + `debtInvestment.explainBlocked` |
| FvociDebt | 单一条件，`:85` | `financial-instruments/use-fvoci-debt.ts:101` | `fvociDebt.incomplete` + 空格 + `fvociDebt.explainBlocked` |
| FairValueInvestment | **两个分支**：`const reason = state.issues.size ? "fixFields" : "incomplete"`（`:77`），`:89` 拼接 | `financial-instruments/use-fair-value-investment.ts:84–85` | `fairValueInvestment.fixFields` 或 `.incomplete` + 空格 + `.explainBlocked` |
| ExpectedCreditLoss | **两个分支**：`state.issues.size ? fixFields : incomplete`（`:91`），`{" "}` 后接 `:92` | `financial-instruments/use-expected-credit-loss.ts:47–57`、`:98–100` | `expectedCreditLoss.fixFields` 或 `.incomplete` + 空格 + `.explainBlocked` |
| BondPayable | **两个分支**：`state.issues.size > 0 ? fixFields : incomplete`（`:84`），`{" "}` 后接 `:85` | `financial-instruments/use-bond-payable.ts:62–63` | `bondPayable.fixFields` 或 `.incomplete` + 空格 + `.explainBlocked` |
| EquityMethod | **两个分支**：`why = state.outOfRange ? explainOutOfRange : incomplete`（`:78`），`:90` 拼接 | `long-term-investment/use-equity-method.ts:58–59`（`outOfRange`）、`:68`（只有 `status` 为 ok 时有结果） | `equityMethod.explainOutOfRange` 或 `.incomplete` + 空格 + `.explainBlocked` |
| ConsolidationElimination | **两个分支**：`why = state.rules.length ? explainOutOfRange : incomplete`（`:77–79`），`:91` 拼接 | `consolidation/use-consolidation-elimination.ts:77–80`（`rules`）、`:90` | `consolidation.explainOutOfRange` 或 `.incomplete` + 空格 + `.explainBlocked` |

改写后每页的理由函数必须保留上表的全部分支，且两种语言下文字与改前逐字相同（含中间那个空格）。

### CSS：检查 11 个文件，已知需改 5 个文件 6 处

按**完整选择器**统计（D1231）：选择器列表按逗号拆开，后代、子代组合（空格、`>`、`+`、`~`）原样计入，`@media` 内与顶层的同一选择器不算重复。复算命令与 `8a033be` 上的输出见下节“复算”。路径相对 `packages/web/src/`。

| CSS 文件（行数） | 子组 | 重复（`8a033be`） | 本步 |
| --- | --- | --- | --- |
| `financial-instruments/debt-investment.css`（88） | 金融工具 | 0 | 只复核 |
| `financial-instruments/fvoci-debt.css`（100） | 金融工具 | 0 | 只复核 |
| `financial-instruments/fair-value-investment.css`（112） | 金融工具 | 0 | 只复核 |
| `financial-instruments/expected-credit-loss.css`（109） | 金融工具 | 0 | 只复核 |
| `financial-instruments/bond-payable.css`（101） | 金融工具 | 1：`.bond-payable-block > .bond-payable-note` `:33`（列表 `:32–37` 的第 2 项）、`:38–40` | **改** |
| `long-term-investment/equity-method.css`（110） | 金融工具 | 0 | 只复核 |
| `consolidation/consolidation.css`（131） | 金融工具 | 0 | 只复核 |
| `asset-group-impairment/asset-group-impairment.css`（89） | 资产（S69 遗留） | 2：`.agi-summary dd` `:46–49`、`:51`（列表 `:51–55` 的第 1 项）；`.agi .agi-emphasis` `:74–76`、`:77`（列表 `:77–80` 的第 1 项） | **改** |
| `borrowing-costs/borrowing-costs.css`（86） | 资产（S69 遗留） | 1：`.bc .bc-emphasis` `:66–68`、`:69`（列表 `:69–72`） | **改** |
| `government-grant/government-grant.css`（73） | 资产（S69 遗留） | 1：`.gg .gg-emphasis` `:58–60`、`:61`（列表 `:61–64`） | **改** |
| `investment-property/investment-property.css`（73） | 资产（S69 遗留） | 1：`.ip .ip-emphasis` `:58–60`、`:61`（列表 `:61–64`） | **改** |

结论与 S70 Backlog ④ 的清单一致：5 个文件 6 处，其余 6 个为 0。

## 复算（D1231）

在仓库根目录运行（脚本全文见文末“附录：复算脚本”，存到仓库外任意位置，不提交）：

```powershell
$env:PYTHONIOENCODING = 'utf-8'
python <脚本路径>\ui18s2_selectors.py 8a033be
```

`8a033be` 上的输出（退出码 1，表示有重复；在 `20cb7b6` 上结果相同）：

```text
packages/web/src/financial-instruments/debt-investment.css (88 lines, 24 selectors): 0 duplicate(s)
packages/web/src/financial-instruments/fvoci-debt.css (100 lines, 26 selectors): 0 duplicate(s)
packages/web/src/financial-instruments/fair-value-investment.css (112 lines, 31 selectors): 0 duplicate(s)
packages/web/src/financial-instruments/expected-credit-loss.css (109 lines, 31 selectors): 0 duplicate(s)
packages/web/src/financial-instruments/bond-payable.css (101 lines, 26 selectors): 1 duplicate(s)
  .bond-payable-block > .bond-payable-note  [(top level)]  :32, :38
packages/web/src/long-term-investment/equity-method.css (110 lines, 30 selectors): 0 duplicate(s)
packages/web/src/consolidation/consolidation.css (131 lines, 36 selectors): 0 duplicate(s)
packages/web/src/asset-group-impairment/asset-group-impairment.css (89 lines, 24 selectors): 2 duplicate(s)
  .agi-summary dd  [(top level)]  :46, :51
  .agi .agi-emphasis  [(top level)]  :74, :77
packages/web/src/borrowing-costs/borrowing-costs.css (86 lines, 25 selectors): 1 duplicate(s)
  .bc .bc-emphasis  [(top level)]  :66, :69
packages/web/src/government-grant/government-grant.css (73 lines, 19 selectors): 1 duplicate(s)
  .gg .gg-emphasis  [(top level)]  :58, :61
packages/web/src/investment-property/investment-property.css (73 lines, 19 selectors): 1 duplicate(s)
  .ip .ip-emphasis  [(top level)]  :58, :61
TOTAL duplicate selectors: 6 in 11 files
```

- 行号是该规则选择器列表**起始**的行；例如 `bond-payable.css` 的 `:32` 是列表 `.bond-payable-block > legend,` 所在行，重复项在 `:33`。
- 评审在最终 head 上复算：`python <脚本路径>\ui18s2_selectors.py <head SHA>`，期望 11 个文件都是 `0 duplicate(s)`、`TOTAL duplicate selectors: 0 in 11 files`、退出码 0。

## 要求

### ① 被阻断的 ✦ 统一为 `InterpretButton blocked=`（7 个页面）

- 依据 D1110（`ai-interpret/interpret-button.tsx:13–14`）：传入 `blocked` 时按钮带 `aria-disabled`（`:49`）与理由 `title`（`:50`），可以聚焦，点击在 `:51–55` 直接返回、不打开面板。参照存货计价的写法（`inventory/InventoryCosting.tsx:52–95`）：具名函数 `blockedReason`（`:53–55`）给出理由，阻断态的 `key` 与结果态不同（`:77`），`blocked={blocked}`（`:86`），理由 `<span>` 只在阻断时渲染（`:88–92`）。
- **行为变化（有意为之）**：被阻断的 ✦ 从“不可聚焦”变成 Tab 序列中的一站；它的可访问描述就是阻断理由，与页面上可见的理由文字相同。按钮多出 `aria-expanded="false"`（`interpret-button.tsx:47`）与类 `ai-interpret-open`（`:46`），与其余已统一页面一致。外观随之变化：阻断态不再匹配 `.btn:disabled`（`theme/components.css:132–138`，禁用底色、禁用文字色、`not-allowed` 光标），而与其余用 `blocked=` 的页面相同（含 `.btn-secondary:hover:not(:disabled)` 的悬停底色，`components.css:105–108`）；这是第 1 步已接受的同一变化，u4 截图记录。7 页的 CSS 中没有 `.ai-interpret-open` 规则（u2 复核）。本步不承诺某一款读屏软件的实际播报，也不依赖 `title` 的悬停提示。
- **保持不变**：
  - 可见的理由文字与它的 `id`（上表 7 个 `*-blocked`）、`className`（各页 `*-note`）。测试按这些 `id` 读文字。
  - 有结果时 `InterpretButton` 的 `key`、`target`、`label`（上表“有结果时的 `key`”一列及其后 `target` 各行）。
  - **输入失效时已打开的面板关闭**：给阻断态一个与结果态不同的 `key`（例如 `` `${company} ${blocked ? "blocked" : JSON.stringify(state.inputs)}` ``），使面板随旧实例卸载。组件测试断言这一点。
  - 多分支页面在阻断态内切换理由（例如“未填完” → “字段有误”）时，按钮与理由文字跟着变，`key` 不必变。
- 每页仍只有一个 ✦ 按钮，可访问名不变（`✦ ` + 原 label，见 `interpret-button.tsx:57`）。**不传 `ariaLabel`**：传了会把可访问名换成不带 `✦ ` 的文字（`interpret-button.tsx:48`）。
- 去掉手写的 `<button disabled>` 及其 `aria-describedby`。按钮的可访问描述由 `InterpretButton` 的 `title` 提供，取值必须与可见理由文字逐字相同；本步不改 `ai-interpret/**`。
- 理由由每页一个具名的小函数给出（参照 `InventoryCosting.tsx:53–55`、`government-grant/GovernmentGrant.tsx:96`），返回 `string | undefined`，有结果时为 `undefined`；用模板字符串拼接，不在 JSX 里拼。合并文本节点可能让理由 `<span>` 宽度有亚像素差异（S69 第 1 步实测 1 项 0.015 px，见 [S69 Sprint 目标逐条核对](S69.md#sprint-目标逐条核对)），u2 中如实记录。
- 改后：本族手写 `disabled` 7 → 0（u1）；`blocked=` 在 7 个页面文件中 0 → 7，**验收以这七页 0 → 7 为准**。全仓数字只作参考：`packages/web/src` 在 `8a033be` 上是 29 行 / 28 个文件（历史值）；必须先合并的 #1052 新增 `CreditPolicy.tsx` 的一处 `blocked=`，在 #1052 的 head `c69b8b3` 上是 30 / 29；若其间没有其他改动，本步后为 37 / 36。开工时在实际 base 上用 `git --no-pager grep -n -e "blocked=" <base> -- packages/web/src` 重算并写进 PR 正文；七页以外的增量来自已合并的其他 PR，不算本步范围外改动。

### ② 合并重复的完整选择器（5 个文件 6 处）

- 合并后每个属性的最终取值与原来相同；1180 px 与 390 px 下计算样式不变（u2）。不改类名，不引入共用类或新文件，不动注释的含义（可随规则移动）。
- 6 处的两段规则都**相邻**，中间没有其他规则；两段特异性相同。逐处做法与安全性：

| 文件 | 现状（`8a033be`） | 合并做法 | 为什么计算样式不变 |
| --- | --- | --- | --- |
| `asset-group-impairment.css` | `.agi .agi-emphasis { color }` `:74–76`；`.agi .agi-emphasis, .agi-stale { font-weight: 600 }` `:77–80` | 把 `font-weight: 600` 并入 `:74` 段（合并到**前一位置**）；`:77` 列表只留 `.agi-stale` | 两段属性不相交；之间无其他规则，前后位置都安全；`.agi-stale` 仍得 600 |
| `asset-group-impairment.css` | `.agi-summary dd { margin: 0; text-align: start }` `:46–49`；注释 `:50`（规则 28）；`.agi-summary dd, .agi-table th, .agi-table td { white-space: nowrap }` `:51–55` | 把 `white-space: nowrap` 并入 `:46` 段（**前一位置**）；`:51` 列表只留 `.agi-table th, .agi-table td`；注释保留（可复制到 `:46` 段） | 属性不相交；`:50` 只是注释；`:57–60` 的 `.agi-table .agi-limit { white-space: normal }` 不匹配 `dd`，对表格单元格的覆盖关系不变 |
| `borrowing-costs.css` | `.bc .bc-emphasis { color }` `:66–68`；`.bc .bc-emphasis, .bc-stale { font-weight: 600 }` `:69–72` | 同第一行：`font-weight` 并入 `:66` 段，列表只留 `.bc-stale` | 同上 |
| `government-grant.css` | `.gg .gg-emphasis` `:58–60`；`.gg .gg-emphasis, .gg-stale` `:61–64` | 同上 | 同上 |
| `investment-property.css` | `.ip .ip-emphasis` `:58–60`；`.ip .ip-emphasis, .ip-stale` `:61–64` | 同上 | 同上 |
| `bond-payable.css` | `.bond-payable-block > legend, .bond-payable-block > .bond-payable-note { grid-column: 1 / -1; padding: 0; font-weight: 600 }` `:32–37`；`.bond-payable-block > .bond-payable-note { font-weight: 400 }` `:38–40` | 列表去掉第 2 项，只留 `legend`；`:38` 段改为 `{ grid-column: 1 / -1; padding: 0; font-weight: 400 }`（合并到**后一位置**） | `font-weight` 两段重叠，后一段的 400 生效，合并后仍是 400；两段相邻，`legend` 规则不匹配该元素，位置前后都安全。匹配的元素是 `financial-instruments/bond-payable-inputs.tsx:45` 的 `<p className="bond-payable-note">`；`:70` 的 `.bond-payable-schedule > .bond-payable-note` 匹配另一处元素，`@media`（`:91–101`）不涉及它，都不受影响 |

- 被强调的元素在各页的结果子组件中（`*-result.tsx`），本步不改这些组件。

**不在本步**：
- 各页的隐私说明与重复的 h3；
- 跨页面共用的 CSS 类（含 `.ai-interpret-open` 在各页 `*-head` 下的同类写法）；
- 其他页面族：“负债”6 页、“收入与税”3 页、管理会计页面中的手写 `disabled`（[S70 选项](S70.md#选项的选择)“以后”）；`packages/web/src` 全仓手写 `disabled` 现有 25 行（`git grep -n -E "^ *disabled$" 8a033be -- packages/web/src`），本步后 18 行，其余留待后续步骤；
- 11 个 CSS 文件以外的重复选择器；
- `ai-interpret/**` 共用组件的任何改动（含给 `InterpretButton` 加 `aria-describedby`）。

## 测试

改写下列断言；新增的测试只验证行为，不新增只核对常量的测试。测试路径相对 `packages/web/test/`。

**复算命令**（`8a033be` 上 **34 行，14 个文件**，与 S70 所记 `20cb7b6` 的数字相同）：

```powershell
git --no-pager grep -n -e disabled 8a033be -- "packages/web/test/debt-investment*" "packages/web/test/fvoci-debt*" "packages/web/test/fair-value-investment*" "packages/web/test/expected-credit-loss*" "packages/web/test/bond-payable*" "packages/web/test/equity-method*" "packages/web/test/consolidation-elimination*"
```

逐行分类：**30 行**是 ✦ 的 `explain(...).disabled` 断言，必须改（18 行原为 `true`，12 行原为 `false`）；3 行是其他按钮，不改；1 行是用例标题。

- 原为 `true` 的改为断言 `aria-disabled` 为 `"true"`；原为 `false` 的改为断言 `aria-disabled` 不存在（`null`）。原本为 `false` 的断言也必须改：改后按钮永不 `disabled`，原断言会变成空断言。

| 测试文件（行数） | 必须改的行（`false` 已标注，其余为 `true`） | 不改的行（理由） |
| --- | --- | --- |
| `bond-payable-keys.test.tsx`（138） | `:50`、`:136` | — |
| `bond-payable.test.tsx`（237） | `:149`（false）、`:171`（false）、`:180`（false）、`:189`（false）、`:196`、`:208`（false）、`:222`（false） | `:192` 用例标题“✦ disabled with a reason”，不是断言；建议随改为 “blocked” 措辞 |
| `consolidation-elimination-keys.test.tsx`（136） | `:134` | — |
| `consolidation-elimination.test.tsx`（152） | `:109`（false）、`:138` | — |
| `debt-investment-keys.test.tsx`（126） | `:41`、`:117`（false）、`:124` | — |
| `debt-investment.test.tsx`（165） | `:146`（false） | — |
| `equity-method-keys.test.tsx`（108） | `:106` | — |
| `equity-method.test.tsx`（149） | `:109`（false）、`:136` | — |
| `expected-credit-loss-keys.test.tsx`（156） | `:49`、`:151` | — |
| `expected-credit-loss.test.tsx`（198） | `:145`、`:159`、`:167`（false） | `:132` “添加期间”按钮，与 ✦ 无关 |
| `fair-value-investment-keys.test.tsx`（143） | `:42`、`:138` | — |
| `fair-value-investment.test.tsx`（206） | `:141` | `:154` “删除期间”按钮、`:163` “添加期间”按钮，与 ✦ 无关 |
| `fvoci-debt-keys.test.tsx`（132） | `:48`、`:130` | — |
| `fvoci-debt.test.tsx`（204） | `:186`（false） | — |

合计：14 个文件 34 行 = 必须改 30 行 + 其他按钮 3 行 + 用例标题 1 行。开工时在 #1052 合并后的 main 上用同一命令重数，行号或行数不符时停下报 PO。

**不改的相关断言**（不含 `disabled`，列出以免误改）：

- 按 `id` 读理由文字的断言：`bond-payable-keys.test.tsx:81`、`bond-payable.test.tsx:197`、`consolidation-elimination-keys.test.tsx:75`、`consolidation-elimination.test.tsx:139`、`debt-investment-keys.test.tsx:77`、`equity-method-keys.test.tsx:63`、`equity-method.test.tsx:137`、`expected-credit-loss-support.ts:45`（辅助函数）、`fair-value-investment-keys.test.tsx:33`（辅助函数）、`fvoci-debt-keys.test.tsx:85`。
- 输入框的 `aria-describedby` 断言（指向字段错误，不是 ✦）：`bond-payable-keys.test.tsx:134`、`consolidation-elimination-keys.test.tsx:131`、`debt-investment-keys.test.tsx:122`、`equity-method-keys.test.tsx:104`、`expected-credit-loss-keys.test.tsx:149`、`fair-value-investment-keys.test.tsx:136`、`fvoci-debt-keys.test.tsx:128`。现有测试中没有断言 ✦ 的 `aria-describedby`。
- 各页的 `explain` 辅助函数按可访问名 `` `✦ ${label}` `` 查找按钮，可访问名不变，不改：`debt-investment-support.ts:22–23`、`fvoci-debt-support.ts:30–31`、`fair-value-investment-support.ts:38–41`、`expected-credit-loss-support.ts:43–44`、`bond-payable-support.ts:22–23`、`equity-method-support.ts:26–27`、`consolidation-elimination-support.ts:28–29`。
- 键盘测试用 `tabTo`（`bank-reconciliation-support.ts:34–40`，最多循环 400 次）找目标控件；阻断态的 ✦ 多出一个 Tab 停靠点不影响它。各 `*-keys` 测试中阻断态之后再 `tabTo` 的用例（例如 `debt-investment-keys.test.tsx:80`）须在改后仍通过。

**新增组件测试**（每页一组，共 7 组，中英两种语言）：

- 被阻断时 Tab 能到达 ✦，且 `getByRole("button", { name: <原可访问名>, description: <可见理由文字> })` 能找到它（按 ARIA 规则计算描述，不只比对 `title` 属性）；
- **多分支页面的每个分支都覆盖**：FairValueInvestment、ExpectedCreditLoss、BondPayable 的“未填完”与“字段有误”；EquityMethod 的“未填完”与“超出范围”（`outOfRange`）；ConsolidationElimination 的“未填完”与“有超范围规则”（`rules`）；单一条件的两页各覆盖一种；
- 按 Enter 或点击都不打开面板；
- 面板打开后让输入失效，面板关闭；
- 建议放进现有的 `*-keys.test.tsx`，以免新增文件改动 `scripts/test-shard-weights.json`；确需新文件时按规则登记权重键。

**GUI 走查**：FA-12、FA-13、FA-15–19 教材走查在有结果时经 `interpretStatements`（`packages/infra/test/support/textbook-walkthrough-keys.ts:93`）打开 ✦（调用点 `textbook-walkthrough-fa12.ts:47`、`-fa13.ts:52`、`-fa15.ts:44`、`-fa16.ts:42`、`-fa17.ts:60`、`-fa18.ts:47`、`-fa19.ts:44`，同一目录），这些文件不读 `disabled`，预期不改；它们是 GUI 慢测，只在 CI 跑。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| u1 | `git grep -n -E "^ *disabled$" <head> -- packages/web/src/financial-instruments/DebtInvestment.tsx packages/web/src/financial-instruments/FvociDebt.tsx packages/web/src/financial-instruments/FairValueInvestment.tsx packages/web/src/financial-instruments/ExpectedCreditLoss.tsx packages/web/src/financial-instruments/BondPayable.tsx packages/web/src/long-term-investment/EquityMethod.tsx packages/web/src/consolidation/ConsolidationElimination.tsx` 为 **0 行**（`8a033be` 上 7 行：`:78`、`:79`、`:83`、`:85`、`:78`、`:84`、`:85`，顺序同命令）；同一组文件 `git grep -c -e "blocked=" <head> -- <同上 7 个文件>` 每个文件为 1；同一组文件中 `-blocked"` 的 `aria-describedby` 为 0 | PR 正文贴命令与输出 |
| u2 | 复算脚本在最终 head 上输出 `TOTAL duplicate selectors: 0 in 11 files`（退出码 0）；5 个改动 CSS 对应的 5 个页面与“金融工具”7 页，在 1180 px 与 390 px 下各取标题区、可用态的 ✦、理由文字、提示、结果表（含被强调的数字）的计算样式，改前改后逐项相同；阻断态 ✦ 的外观变化是有意的（见要求 ①），不计入比对、由 u4 截图记录；其余不同处（如文本节点合并带来的亚像素宽度差）逐项列出并说明 | PR 正文贴脚本输出与比对结果 |
| u3 | 7 个页面中英两种语言下：被阻断的 ✦ 可用 Tab 聚焦，可访问描述等于可见理由，理由文字可见；多分支页面每个分支都有；Enter / 点击不打开面板；输入失效时已打开的面板关闭 | 组件测试 |
| u4 | 7 个“金融工具”页面与 4 个“资产”页面在 390 px 与 1180 px 下截图，阻断态与可用态各一组，红绿主题各一次；不横向溢出 | PR 截图 |
| u5 | bundle：首屏 ±0；涉及页面的路由、chunk 与 CSS 只许减少或 ±0；其余 ±0；PR 附最终 head 的 Linux bundle 原始数据（见“首屏与 bundle”） | bundle-measure |
| u6 | 请求评审前，最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| u7 | DoD 逐条勾选，不适用的写明理由；请求合并前 PR 正文的勾选与评审状态与实际一致（D1230） | PR 正文 |

**独立 QA 不需要的理由**（同 D1226 ⑤）：

- 只改 7 个按钮的阻断写法与 5 个 CSS 文件的结构，计算、文案、数据与解读范围都不变；
- 新行为由 u3 的组件测试覆盖（只验证可访问描述，不声称读屏实际播报），视觉由 u2 两种宽度的计算样式比对与 u4 的截图覆盖；
- 评审逐项核对 u1–u5，并按 D1231 自行复算 u2 的脚本。

## 首屏与 bundle

| 项 | 预算 |
| --- | --- |
| 首屏 | **±0** |
| 7 个“金融工具”页面与 4 个“资产”页面的路由、chunk 与 CSS | 只许减少或 ±0 |
| 其余 | ±0 |

- 用 `scripts/measure/bundle-measure.mjs`（用法见 `scripts/measure/README.md:18–33`），base 为 PR 的合并基点，head 为最终推送的提交，都写 40 位 SHA。涉及页面**同时**给 `--route` 与 `--chunk`，值为 `+0`；未列出的项按 ±0 判定。路由键形如 `src/financial-instruments/DebtInvestment.tsx`；CSS chunk 键形如 `assets/BondPayable.css`（第 1 步 #1045 用的是 `assets/AssetGroupImpairment.css` 等）。键名先在 base 的报告里核对：未知键会让脚本以退出码 2 停止。
- Linux 的 `Bundle measure` 工作流目前不传预算（`.github/workflows/bundle-measure.yml:62`；D1229 尚未实现）：任一项非 ±0 时脚本退出 1，作业仍算测量成功（`scripts/measure/README.md:56–57`）。是否放行由评审按上表核对工件中的原始数据；本地按上面的 `+0` 预算运行的结果直接判定。PR 正文两者都附。
- 任何一项增加：停下报 PO 与 TL，不自行放宽。

## 可读性

对照路线图 §5 ①–⑥：

- ① 文件大小：7 个页面文件 ≤ 140 行，11 个 CSS ≤ 131 行，14 个测试文件 ≤ 237 行；本步不触及热点（> 800 行）。
- ② 函数：改后 7 页的 `ExplainButton` 只剩一个分支（一个 `InterpretButton` 调用加可选的理由 `<span>`）；理由由具名的 `blockedReason` 给出。具名函数各 ≤ 80 行、嵌套 ≤ 3（D940）。
- ③ 重复：不为 7 页抽共用组件，写法与第 1 步统一的页面一致即可；后续步骤再评估。
- ④ 命名：理由函数统一叫 `blockedReason`，阻断态 `key` 统一含 `"blocked"`。
- ⑤ 注释：`ExplainButton` 的文档注释改为说明阻断与 `key` 的作用（参照 `InventoryCosting.tsx:57–60`）。
- ⑥ PR 列出改动最大的三个文件。

## 冲突域

- **依赖：#1052（FAMA-60）合并后才开工。** #1052 改 `packages/web/src/app/navigation.ts`；按 TL 指令与 [S70 冲突域](S70.md#冲突域与并行派发提议)，本步不与 #1052 并行，即使本步不改该文件。
- **与 #1052 的文件交集：无。** `gh pr view 1052 --json files -q '.files[].path'` 在写本任务书时（#1052 仍 OPEN，head `51a03e2`）列出 72 个文件，包括 `app/navigation.ts`、`app/lazy-pages.ts`、`app/routes.ts`、`ui/labels.ts`、`ai-interpret/interpret-labels-*.ts`、`credit-policy/**`、`test/App.test.tsx`、`scripts/test-shard-weights.json` 等；与下文“独占”清单（7 个页面、5 个 CSS、14 个测试文件、7 个测试支撑文件）没有重合。唯一可能共用的是 `scripts/test-shard-weights.json`：只有本步新增测试文件时才改，且键不同。rebase 时重核。
- **与 FAMA-61 可以并行。** FAMA-61 的设计决定为 D1233，它排在 FAMA-60 之后，会改 `navigation.ts` 与共用登记表（`lazy-pages.ts`、`routes.ts`、`ui/labels.ts`、解读范围登记等）；本步不改这些文件，不改 `ai-interpret/**`，两者不相交。
- **独占**：
  - 7 个页面文件（见“范围”）；
  - 5 个 CSS：`financial-instruments/bond-payable.css`、`asset-group-impairment/asset-group-impairment.css`、`borrowing-costs/borrowing-costs.css`、`government-grant/government-grant.css`、`investment-property/investment-property.css`；
  - “测试”一节的 14 个测试文件；如需，7 个 `*-support.ts`（只为新增测试加辅助函数）。
- **不改**：
  - `app/navigation.ts`、`app/lazy-pages.ts`、`app/routes.ts`、`ui/labels.ts`；
  - `ai-interpret/**`；
  - 其余 6 个只复核的 CSS 文件；
  - 各页的 labels、inputs、result 子组件与 `use-*.ts` 钩子（确需改动时先报 PO）；
  - `docs/demo/**`、`docs/release/**`。

## 与 Demo 的隔离

- 不使用端口 4173、4392、4393，不碰 Demo 的进程与数据目录；不改 `docs/demo/**`、`docs/release/**` 与 Demo 窗口脚本。
- Demo 窗口内不在本地跑任何 Vitest，包括 `vitest list` 与 `node scripts/ci.ts weights-check`（规则 16）。
- v0.45.0 候选（`docs/demo/v0.45.0/`）的捕获脚本在有结果时点击 FA-12、FA-13、FA-15–19 的 ✦（`docs/demo/v0.45.0/scripts/capture-v0.45.0.mjs:1227–1242` 的 `calculatorInterpret`），本步不改有结果时的按钮；若候选树变化，由版本会话按 [Demo 模板要求 30](../../docs/demo/TEMPLATE.md) 静态清扫（D1223 ①）。
- 用户文档没有提到被阻断的 ✦，不需要改。

## 防止打回

规则与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 不变；不适用的条目写明理由。

| 改进 | 本步 |
| --- | --- |
| 本地只用 `test:local`，GUI 与 slow 测试先申请 | 适用 |
| 让结果过时的入口逐个列出 | 适用：输入失效时面板关闭；多分支页面每个分支（u3） |
| 失败路径可观察 | 不适用（无后台写） |
| 迁移同步升级测试的支撑 | 不适用（无迁移） |
| 写操作的两行异步事件 | 不适用（不改写操作） |
| 派生文本有上界 | 不适用（理由文字不变） |
| 金额上限写清单位 | 不适用（不改金额） |
| 改变账簿的命令列出受影响的跨页面读取与同标签页返回测试（D1223 ③） | 不适用（不改命令或读取） |
| 请求评审前 exact head 的 CI 与 Full 全绿（D1223 ④） | 适用（u6） |
| main push Full 失败当天跟进（D1223 ②） | 合并者适用 |
| 合并前 PR 正文与实际回执一致（D1230） | 适用（u7） |
| 重复选择器按完整选择器统计，评审复算（D1231） | 适用（u2） |
| 合并 head 有 QA 结论 | 不需要 QA，写明 |

## 决定

| 编号 | 决定 | 类型 | 依据 |
| --- | --- | --- | --- |
| D1234 | UI-18 第 2 步的范围（PO 提议，TL 授权决定号）：<br>① **页面族**：“财务会计专题”的“金融工具”子组 7 个页面（`navigation.ts:85–93`，`8a033be`）；<br>② **被阻断的 ✦**：7 个手写 `<button disabled>` 改为 `InterpretButton blocked=`，手写 7 → 0；可见理由文字与 `id` 不变，多分支理由逐页保留；阻断态 `key` 与结果态不同，输入失效时已打开的面板关闭；不传 `ariaLabel`，不改 `ai-interpret/**`；<br>③ **CSS 完整选择器**：检查 11 个 CSS（“金融工具”7 个、“资产”4 个），合并 5 个文件 6 处重复，其余 6 个复核为 0；复算命令与脚本写在本任务书，评审复算；1180 / 390 px 计算样式不变；<br>④ **预算**：首屏 ±0，涉及页面的路由、chunk 与 CSS 只许减少或 ±0（`--route` 与 `--chunk` 同时给出），其余 ±0；<br>⑤ **依赖**：#1052（FAMA-60）合并后才开工，与 FAMA-61 可并行；<br>⑥ **QA 与范围**：不需要独立 QA；隐私说明与重复 h3、共用 CSS 类、“负债”“收入与税”与管理会计页面不在本步 | 设计 | [S70](S70.md) Backlog ④、D1227；D1226；D1231；D1110 |

## 附录：复算脚本

存为 `ui18s2_selectors.py`（仓库外，不提交），按“复算”一节运行。

```python
"""UI-18 step 2 (D1231): count duplicate CSS selectors by FULL selector.

Usage (from the repository root):
    python ui18s2_selectors.py <commit> [path ...]

With no paths, the 11 CSS files of UI-18 step 2 are checked. Each file is read with
`git show <commit>:<path>`, so the working tree does not matter.

Rules:
- comments are stripped (newlines kept, so line numbers stay true);
- a selector list is split on top-level commas (not inside (...) or [...]);
- each selector is normalised: whitespace collapsed, one space around the combinators > + ~;
- selectors are keyed by (at-rule context, selector): the same selector inside @media (...) and at
  the top level, or in two different @media conditions, is NOT a duplicate;
- @keyframes / @font-face bodies are not selectors and are skipped.
A duplicate is a key that heads more than one rule block. Exit code 1 when any file has one.
"""

import re
import subprocess
import sys

FILES = [
    "packages/web/src/financial-instruments/debt-investment.css",
    "packages/web/src/financial-instruments/fvoci-debt.css",
    "packages/web/src/financial-instruments/fair-value-investment.css",
    "packages/web/src/financial-instruments/expected-credit-loss.css",
    "packages/web/src/financial-instruments/bond-payable.css",
    "packages/web/src/long-term-investment/equity-method.css",
    "packages/web/src/consolidation/consolidation.css",
    "packages/web/src/asset-group-impairment/asset-group-impairment.css",
    "packages/web/src/borrowing-costs/borrowing-costs.css",
    "packages/web/src/government-grant/government-grant.css",
    "packages/web/src/investment-property/investment-property.css",
]
NON_SELECTOR_AT_RULES = ("@keyframes", "@-webkit-keyframes", "@font-face", "@page")


def strip_comments(text):
    return re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group(0)), text, flags=re.S)


def split_top_commas(prelude):
    parts, depth, current = [], 0, []
    for ch in prelude:
        if ch in "([":
            depth += 1
        elif ch in ")]":
            depth -= 1
        if ch == "," and depth == 0:
            parts.append("".join(current))
            current = []
        else:
            current.append(ch)
    parts.append("".join(current))
    return parts


def normalise(selector):
    selector = re.sub(r"\s*([>+~])\s*", r" \1 ", selector)
    return re.sub(r"\s+", " ", selector).strip()


def normalise_at(prelude):
    prelude = re.sub(r"\s+", " ", prelude).strip()
    return re.sub(r"\(\s*", "(", re.sub(r"\s*\)", ")", re.sub(r"\s*:\s*", ": ", prelude)))


def rules(text):
    """Yield (context, selector, line) for every selector heading a style rule."""
    text = strip_comments(text)
    stack = []  # entries: ("at", prelude) | ("rule", None) | ("skip", None)
    start = 0
    for index, ch in enumerate(text):
        if ch not in "{};":
            continue
        prelude = text[start:index]
        if ch == ";":
            start = index + 1
            continue
        if ch == "}":
            if stack:
                stack.pop()
            start = index + 1
            continue
        head = prelude.strip()
        offset = len(prelude) - len(prelude.lstrip())
        line = text.count("\n", 0, start + offset) + 1
        if any(kind == "skip" for kind, _ in stack):
            stack.append(("skip", None))
        elif head.startswith("@"):
            kind = "skip" if head.split()[0].lower() in NON_SELECTOR_AT_RULES else "at"
            stack.append((kind, normalise_at(head)))
        elif any(kind == "rule" for kind, _ in stack):
            stack.append(("rule", None))  # nested CSS: not used in these files
        else:
            context = " / ".join(p for kind, p in stack if kind == "at") or "(top level)"
            for selector in split_top_commas(head):
                if selector.strip():
                    yield context, normalise(selector), line
            stack.append(("rule", None))
        start = index + 1


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    commit, paths = sys.argv[1], sys.argv[2:] or FILES
    total = 0
    for path in paths:
        text = subprocess.run(
            ["git", "show", f"{commit}:{path}"], capture_output=True, check=True, encoding="utf-8"
        ).stdout
        seen = {}
        for context, selector, line in rules(text):
            seen.setdefault((context, selector), []).append(line)
        dups = {key: lines for key, lines in seen.items() if len(lines) > 1}
        total += len(dups)
        lines_in_file = text.count("\n") + (0 if text.endswith("\n") else 1)
        print(f"{path} ({lines_in_file} lines, {len(seen)} selectors): {len(dups)} duplicate(s)")
        for (context, selector), lines in sorted(dups.items(), key=lambda item: item[1][0]):
            where = ", ".join(f":{n}" for n in lines)
            print(f"  {selector}  [{context}]  {where}")
    print(f"TOTAL duplicate selectors: {total} in {len(paths)} files")
    sys.exit(1 if total else 0)


if __name__ == "__main__":
    main()
```
