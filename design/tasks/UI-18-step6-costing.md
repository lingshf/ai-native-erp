# UI-18 第 6 步：“成本核算”子组 ✦ 入口一致化

- 来源：[S72](S72.md) 有序 Backlog ④（D1260 ①）；设计决定 D1264（PO 提议，TL 已裁定，照提议通过）。冲突域见 S72。
- 基线：main `42aad48`（`42aad48c774268ebbe58fa19f81622d200076e41`）。`c62ed8e..42aad48` 只改文档（`git diff --stat c62ed8e 42aad48 -- packages` 为空），所以本文行号与第 5 步任务书所用的 `c62ed8e` 一致。凡描述现有代码的句子都附 `42aad48` 上核对过的 `path:line`（规则 18）。**开工与 rebase 时在实际 base（第 5 步合并后的 main）上重核**；不符时停下报 PO。
- 开工前 PR 正文第一行写“任务书：`design/tasks/UI-18-step6-costing.md` @ `<main 上的提交>`”（规则 22）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 ②③④、D1230、D1231（重复选择器按完整选择器统计，评审复算）与 D1253 ①（适用项见“真实 Chrome 自查”）。
- 本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 只改界面结构：不加迁移，不改契约、文案键、解读范围与计算。独立 QA：**不需要**（理由同第 4、5 步：行为由组件测试与评审复算覆盖，D1226 ⑤）。
- **结构照 UI-18 第 5 步**（[任务书](UI-18-step5-decisions.md)，D1262）。下文只写本步的页面、行号、数字与不同之处；没有写到的做法、措辞与验收口径一律同第 5 步（第 5 步又照第 4 步，[任务书](UI-18-step4-revenue-tax.md)，D1259，#1077）。
- **开工顺序**：与第 5 步同一位开发，**第 5 步合并后开工**（S72 位 1：② → ④），第 5 步评审中提出的意见一律带到本步。本步与第 5 步的文件不相交。

## 来由

第 5 步把“决策”子组手写的 4 页 ✦ 改为 `InterpretButton blocked=`，并合并 4 处重复的完整选择器。[S72 Backlog](S72.md) 选中的第二项 UI 工作是管理会计“成本核算”子组（`design/tasks/S72.md:22` 列出其中 4 行手写 `disabled`）。

在 `42aad48` 上逐页核对后，与第 5 步的不同：

- **作业成本的 ✦ 不在 `ExplainButton` 里**：它写在 `ActivityCostingWorkspace` 的三元表达式中（`ActivityCosting.tsx:105–131`），手写 `disabled` 因缩进较深落在 `:122`；本步要把它提成具名的 `ExplainButton`，其余 3 页已有 `ExplainButton`。
- **变动成本法有两种理由、两个组件**：无结果时理由按“字段有误 / 未填完”二选一（`VariableCosting.tsx:72`，相当于第 4 步的递延所得税）；有结果时交给 `ReadyExplain`（`:85–106`），它已用 `blocked=` 在“解读中”时阻断（`:102`）。本步只改无结果的分支。
- **子组里有 4 页不在要求 ① 内**：辅助部门分配、联产品、高低点法已用 `blocked=`；差异分析没有结果时**不渲染** ✦（同第 5 步的本量利）。
- **重复选择器 9 处**：辅助部门分配 3、联产品 2、高低点法 4，其余 5 个文件为 0。
- **3 个 CSS 文件与成本过账共用**：`activity-costing.css`、`process-costing.css`、`job-costing.css` 也被 `costing-posting/**` 导入（见“范围”），所以在 bundle 报告里键名是 CSS 文件名而不是页面组件名。这 3 个文件本步不改。

## 范围

### 页面：“成本核算”子组（`packages/web/src/app/navigation.ts:123–135`）

`navigation.ts:124` 是子组标题 `shell.nav.costing`，`:126–133` 是 8 个链接。本步不改 `navigation.ts`。路径都相对 `packages/web/src/`。

| 路由（`navigation.ts`；`app/routes.ts`） | 页面文件 | CSS（页面导入行） | ✦ 现状（`42aad48`） | 要求 ① | 要求 ② |
| --- | --- | --- | --- | --- | --- |
| `/management/activity-costing`（`:126`；`:41`） | `management/ActivityCosting.tsx` | `management/activity-costing.css`（`:11`） | 手写：`disabled` `:122`、`aria-describedby` `:123` | **改** | 无重复，只复核 |
| `/management/process-costing`（`:127`；`:42`） | `management/ProcessCosting.tsx` | `management/process-costing.css`（`:10`） | 手写：`disabled` `:76`、`aria-describedby` `:77` | **改** | 无重复，只复核 |
| `/management/job-costing`（`:128`；`:43`） | `management/JobCosting.tsx` | `management/job-costing.css`（`:13`） | 手写：`disabled` `:83`、`aria-describedby` `:84` | **改** | 无重复，只复核 |
| `/management/support-allocation`（`:129`；`:65`） | `management/SupportAllocation.tsx` | `management/support-allocation.css`（`:19`） | 已用 `blocked=`（`:125`） | 不改 | **改** |
| `/management/joint-products`（`:130`；`:66`） | `management/JointProducts.tsx` | `management/joint-products.css`（`:15`） | 已用 `blocked=`（`:115`） | 不改 | **改** |
| `/management/variable-costing`（`:131`；`:64`） | `management/VariableCosting.tsx` | `management/variable-costing.css`（`:13`） | 无结果：手写 `disabled` `:66`、`aria-describedby` `:67`；有结果：`blocked=`（解读中）`:102` | **改**（只改无结果分支） | 无重复，只复核 |
| `/management/variance`（`:132`；`:38`） | `management/Variance.tsx` | `management/variance.css`（`:21`） | 无结果时不渲染（`:118–132`） | 不改 | 无重复，只复核 |
| `/management/high-low`（`:133`；`:71`） | `high-low/HighLow.tsx` | `high-low/high-low.css`（`:15`） | 已用 `blocked=`（`:104`） | 不改 | **改** |

页面组件都经 `app/lazy-pages.ts` 懒加载（`:88`、`:93`、`:131`、`:135`、`:138`、`:134`、`:77`、`:142`，顺序同上表）。`support-allocation.css`、`joint-products.css`、`variance.css`、`variable-costing.css`、`high-low.css` 只被各自页面导入；另 3 个还被成本过账导入：`activity-costing.css`（`costing-posting/activity-blocks.tsx:5`）、`process-costing.css`（`costing-posting/source-blocks.tsx:13`）、`job-costing.css`（`costing-posting/posting-form.tsx:6`、`costing-posting/run-body.tsx:10`）。

### 范围收窄

- **差异分析**：只有算出结果后才渲染 ✦（`Variance.tsx:118`，`result && calculated`），没有阻断态；与第 5 步的本量利同属“无结果时隐藏”的做法，本步**不改**，并入 S72 “以后”中的同一项。
- **辅助部门分配、联产品、高低点法**：已用 `blocked=`，理由写在无 `id` 的 `<p>` 中（`SupportAllocation.tsx:128`、`JointProducts.tsx:118`、`HighLow.tsx:107`），且 `blockedReason` 另带 `panel`、`opened` 两个参数（`SupportAllocation.tsx:65–74`、`JointProducts.tsx:57–66`、`HighLow.tsx:51–55`），是 FAMA-42 的另一套规则。同第 5 步的销售组合，本步不改它们的 tsx 与测试，只做要求 ②。
- **变动成本法的 `ReadyExplain`**：有结果时的 ✦、它的 `key`（`` `${company} ${state.key}` ``，`:91`）、`onToggle` / `onPanel`（`:100–101`）与“解读中”的 `blocked=`（`:102`）都不改。
- **3 个与成本过账共用的 CSS** 本步不改（它们没有重复选择器），因此成本过账页面不受影响。
- 子组件中其他按钮的 `disabled`（增删行、取数、发送按钮，见“测试”中不改的断言）不是 ✦，不改。

### 4 页的阻断理由

改前 4 页的手写阻断态结构相同：一个 `<button disabled aria-describedby="<页>-blocked">✦ label</button>` 加理由 `<span id="<页>-blocked">`。理由文字都可原样交给 `InterpretButton blocked=`。

| 页面 | 所在函数（文档注释） | 有结果的判断 / `key` / `scope.kind` / `label` | 理由 `<span id>`（`className`） | 可见理由（`t` 调用行；英 / 中键所在行） | 调用点 |
| --- | --- | --- | --- | --- | --- |
| ActivityCosting | `ActivityCostingWorkspace` `:87–135`（`:83–86`），✦ 在 `<div className="activity-costing-ai">` `:104–132` 内 | `result ?` `:105` / `:107` / `activityCosting` `:111`（`sentInputs` `:78–81`） / `:115` | `activity-costing-blocked` `:127`（`activity-costing-note`） | `:128`：`incomplete` + 空格 + `explainBlocked`；`management/activity-costing-labels.ts` 英 `:21`、`:72`，中 `:89`、`:136` | 内联，无 |
| ProcessCosting | `ExplainButton` `:45–86`（`:44`） | `if (state.result)` `:57` / `:60` / `processCosting` `:64` / `:68` | `process-costing-blocked` `:81`（`process-costing-note`） | `:82`：`incomplete` + 空格 + `explainBlocked`；`management/process-costing-labels.ts` 英 `:47`、`:80`，中 `:120`、`:150` | `:99` |
| JobCosting | `ExplainButton` `:49–93`（`:48`） | `if (state.result)` `:61` / `:64` / `scope` `:68–71`（`jobs` 逐行复制 `:70`） / `:75` | `job-costing-blocked` `:88`（`job-costing-note`） | `:89`：`incomplete` + 空格 + `explainBlocked`；英 `management/job-costing-labels-en.ts:58`、`:60`，中 `management/job-costing-labels.ts:60`、`:62` | `:106` |
| VariableCosting | `ExplainButton` `:58–77`（`:54–57`） | `if (state.result)` `:59` → `ReadyExplain` `:60`（`key` `:91` / `variableCosting` `:95` / `:99`） | `variable-costing-blocked` `:71`（`variable-costing-note`） | `:72–73`：`state.issues.size > 0` 时 `fixFields`，否则 `incomplete`，再加空格 + `explainBlocked`（`{" "}` 后的换行缩进不产生文字）；英 `management/variable-costing-labels-en.ts:43`、`:44`、`:46`，中 `management/variable-costing-labels.ts:43`、`:44`、`:46` | `:119` |

- 前 3 页的理由只有“未填完”一条；字段有误时也显示这一条，本步不加分支，原样保留（同第 5 步）。
- 变动成本法有两种理由（同第 4 步的递延所得税）：`blockedReason` 必须保留 `state.issues.size > 0` 的判断，两种理由共用同一个阻断态 `key`。

## 复算（D1231）

脚本已提交在任务书旁：[`UI-18-step6-evidence/count-ui18s6.py`](UI-18-step6-evidence/count-ui18s6.py)，`42aad48` 上的完整输出见 [`count-ui18s6.out.txt`](UI-18-step6-evidence/count-ui18s6.out.txt)。脚本由第 5 步的脚本复制而来，只换了文件清单（A、C 节 8 页；D1 为本步 8 个 CSS；D2 扩为第 2–5 步共 26 个文件）；它只用 `git show` / `git grep` 读指定提交，与工作区无关。D1 或 D2 有重复时退出码为 1。

```powershell
$env:PYTHONIOENCODING = 'utf-8'
python design/tasks/UI-18-step6-evidence/count-ui18s6.py 42aad48
```

`42aad48` 上的输出节选（退出码 1）：

```text
A. page files: hand-written disabled / blocked= / aria-describedby=*-blocked
  /management/activity-costing     management/ActivityCosting.tsx    disabled 1 (:122)  blocked= 0 (-)  describedby 1 (:123)
  /management/process-costing      management/ProcessCosting.tsx     disabled 1 (:76)  blocked= 0 (-)  describedby 1 (:77)
  /management/job-costing          management/JobCosting.tsx         disabled 1 (:83)  blocked= 0 (-)  describedby 1 (:84)
  /management/support-allocation   management/SupportAllocation.tsx  disabled 0 (-)  blocked= 1 (:125)  describedby 0 (-)
  /management/joint-products       management/JointProducts.tsx      disabled 0 (-)  blocked= 1 (:115)  describedby 0 (-)
  /management/variable-costing     management/VariableCosting.tsx    disabled 1 (:66)  blocked= 1 (:102)  describedby 1 (:67)
  /management/variance             management/Variance.tsx           disabled 0 (-)  blocked= 0 (-)  describedby 0 (-)
  /management/high-low             high-low/HighLow.tsx              disabled 0 (-)  blocked= 1 (:104)  describedby 0 (-)
B. packages/web/src
  blocked= 45 lines / 45 files; hand-written disabled 14 lines
D1. this step's eight CSS files
  ...
  management/support-allocation.css (107 lines, 28 selectors): 3 duplicate(s)
  management/joint-products.css (107 lines, 28 selectors): 2 duplicate(s)
  high-low/high-low.css (87 lines, 25 selectors): 4 duplicate(s)
  ...
  TOTAL duplicate selectors: 9 in 8 files
D2. steps 2 to 5's twenty-six CSS files (regression)
  ...
  sales-mix/sales-mix.css (79 lines, 23 selectors): 2 duplicate(s)
  management/special-order.css (114 lines, 30 selectors): 2 duplicate(s)
  ...
  TOTAL duplicate selectors: 4 in 26 files
```

D2 在 `42aad48` 上的 4 处是第 5 步尚未合并的工作；第 5 步合并后的 base 上 D2 应为 `0 in 26 files`，开工时先在 base 上运行一次确认，不是 0 时停下报 PO。

评审在最终 head 上运行同一命令（`<head SHA>` 代替 `42aad48`），期望：A 节作业成本、分步成本、分批成本 3 行都是 `disabled 0`、`blocked= 1`、`describedby 0`；变动成本法一行 `disabled 0`、`blocked= 2`（新增的阻断分支与原有的 `:102`）、`describedby 0`；另 4 行与 `42aad48` 相同（行号可不同）；D1 为 `TOTAL duplicate selectors: 0 in 8 files`；D2 为 `0 in 26 files`；退出码 0。脚本本身是本步的证据，不在 PR 中修改。

## 要求

### ① 被阻断的 ✦ 统一为 `InterpretButton blocked=`（4 个页面）

做法、行为变化与“保持不变”各条同第 5 步要求 ①。参照实现仍是 `receivables/BadDebtAllowance.tsx`（`42aad48`）：`blockedReason` 文档注释 `:52`、函数 `:53–55`；`ExplainButton` 文档注释 `:57–60`、函数 `:61–95`；`const blocked` `:73`；阻断态 `key` `:77`；`blocked={blocked}` `:86`；理由 `<span>` 只在阻断时渲染 `:88–92`。两种理由的参照是 `income-tax/DeferredTax.tsx`：`blockedReason` `:51–55`、文档注释 `:57–61`。`ai-interpret/interpret-button.tsx`、`theme/components.css`、`test/asset-interpret-blocked-support.ts` 与这两个参照文件在 `a791cce..42aad48` 之间没有改动（`git diff --stat a791cce 42aad48 -- <五个文件>` 为空）。

本步的具体要求：

- **不传 `ariaLabel`**，可访问名保持 `✦ ` + 原 label；与第 1–5 步统一。
- 每页一个具名的 `blockedReason`，返回 `string | undefined`：`state.result` 存在时 `undefined`，否则返回与改前逐字相同的理由（中、英各一，含中间的空格）：
  - ActivityCosting、ProcessCosting、JobCosting：`` `${t("<前缀>.incomplete")} ${t("<前缀>.explainBlocked")}` ``；
  - VariableCosting：`` `${t(state.issues.size > 0 ? "variableCosting.fixFields" : "variableCosting.incomplete")} ${t("variableCosting.explainBlocked")}` ``。
- 理由 `<span>` 的 `id` 与 `className` 不变；有结果时的 `key`、`target`、`label` 不变；阻断态 `key` 含 `"blocked"`，使阻断时已打开的面板随旧实例卸载。
- 去掉手写 `<button disabled>` 及其 `aria-describedby`；不改 `ai-interpret/**`。
- **ActivityCosting**：把 `:105–131` 的三元表达式提成具名的 `ExplainButton({ company, state, preferences, t })`，结构同参照文件；`ActivityCostingWorkspace` 中只剩 `<div className="activity-costing-ai"><ExplainButton … /></div>`，DOM 层级不变（✦ 与理由仍是该 `div` 的直接子元素）。`ActivityCostingWorkspace` 的文档注释（`:83–86`）中“stays disabled”改为 blocked 的说法。
- **ProcessCosting、JobCosting**：照参照文件改写 `ExplainButton`；JobCosting 的 `scope`（`:68–71`）逐字保留。
- **VariableCosting**：只改 `ExplainButton` 的无结果分支——有结果时仍返回 `ReadyExplain`（`:60`，不改）；无结果时返回 `InterpretButton`（`key` 为 `` `${company} blocked` ``，`target.scope` 为 `{ kind: "variableCosting", inputs: { ...state.inputs } }`，同 `:95`；`label` 同 `:99`；`blocked={blockedReason(...)}`）加理由 `<span>`。有结果 / 无结果是两种组件，切换时必然重新挂载；`key` 仍按统一口径写。阻断态不传 `onToggle`、`onPanel`。
- `ExplainButton` 的文档注释（ProcessCosting `:44`、JobCosting `:48`、VariableCosting `:54–57`）改为说明阻断与 `key` 的作用，参照 `BadDebtAllowance.tsx:57–60`；VariableCosting 保留 D1090 那一句。

**改后数字**（u1）：

| 范围 | 命令 | `42aad48` | 本步后（期望） |
| --- | --- | --- | --- |
| 4 页手写 `disabled` | `git --no-pager grep -n -E "^ *disabled$" <commit> -- <4 个页面文件>` | 4（`ActivityCosting.tsx:122`、`ProcessCosting.tsx:76`、`JobCosting.tsx:83`、`VariableCosting.tsx:66`） | **0** |
| 4 页 `blocked=`（**验收口径**） | `git --no-pager grep -c -e "blocked=" <commit> -- <4 个页面文件>` | 前 3 页 0，VariableCosting 1（`:102`） | **前 3 页每页 1，VariableCosting 2** |
| 4 页的 `aria-describedby` | `git --no-pager grep -n -e "aria-describedby" <commit> -- <4 个页面文件>` | 4（同上各页下一行） | **0** |
| 全仓 `blocked=`（只作参考） | `git --no-pager grep -n -e "blocked=" <commit> -- packages/web/src` | 45 行 / 45 个文件（第 5 步后应为 49 / 49） | 第 5 步后的 base 上 +4 行、+3 个文件（VariableCosting 已计入），即 53 / 52（若其间无其他合并） |
| 全仓手写 `disabled`（只作参考） | `git --no-pager grep -n -E "^ *disabled$" <commit> -- packages/web/src` | 14（第 5 步后应为 10） | **6**（以第 5 步合并后的 base 为准，base − 4） |

验收以“4 页 `blocked=` 计数”与“4 页 0”为准。开工时在实际 base 上重算全仓数字并写进 PR 正文；FAMA-66、FAMA-67（D1261、D1263）若先合并，新页面多半多出 `blocked=`，不算本步范围外改动。本步后剩下的 6 行是 `bank/BankReconciliation.tsx:92`、`companies/textbook-sample-row.tsx:166`、`dimensions/dimension-table.tsx:44`、`management/InvestmentCenter.tsx:80`、`management/TransferPricing.tsx:80`、`trade-orders/order-view-actions.tsx:49`（`42aad48` 行号），由后续步骤核对。

### ② 合并重复的完整选择器（3 个文件 9 处）

规则同第 5 步要求 ②：合并后每个属性的最终取值与原来相同；1180 px 与 390 px 下计算样式不变（u2）；不改类名，不引入共用类或新文件。

| 文件 | 现状（`42aad48`） | 合并做法 | 为什么计算样式不变 |
| --- | --- | --- | --- |
| `support-allocation.css` ① | `.support h3, .support h4, .support-steps p, .support-note { margin: 0 }` `:13–18`；`.support-note { color }` `:19–21` | 列表去掉 `.support-note`；`margin: 0` 并入 `:19` 段 | 相邻、属性不相交、特异性相同；与 `.support-note` 同在一个元素上的 `.support-table-note`（`:84`，`support-allocation-result.tsx:66`）只设 `padding`、`font-size`，且仍在其后 |
| `support-allocation.css` ② | `.support-row-issue, .support-row-actions { grid-column }` `:38–41`；`.support-row-actions { display; flex-wrap; gap }` `:42–46` | 列表去掉 `.support-row-actions`；`grid-column: 1 / -1` 并入 `:42` 段 | 相邻、属性不相交、特异性相同；元素 `support-allocation-inputs.tsx:78`、`:121` |
| `support-allocation.css` ③ | `.support-steps, .support-figures { display; gap: var(--space-3); margin; padding; list-style }` `:88–95`；`.support-figures { gap: var(--space-1) }` `:96–98` | 列表去掉 `.support-figures`；`:96` 段写成 `display: grid; gap: var(--space-1); margin: 0; padding: 0; list-style: none` | 相邻、特异性相同，`gap` 原本就由后一段的 `--space-1` 胜出；其后的 `.support-steps > li`（`:99`）只命中 `<ol className="support-steps">`（`support-allocation-steps.tsx:74`）的子项，`.support-figures` 是 `<ul>`（`:25`、`:54`） |
| `joint-products.css` ① | `.joint h3, .joint h4, .joint-note { margin: 0 }` `:15–19`；`.joint-note { color }` `:20–22` | 列表去掉 `.joint-note`；`margin: 0` 并入 `:20` 段 | 相邻、属性不相交、特异性相同；同元素上的 `.joint-table-note`（`:93`，`joint-products-result.tsx:88`、`:89`、`:135`）只设 `padding`、`font-size` |
| `joint-products.css` ② | `.joint-row-issue, .joint-row-actions { grid-column }` `:39–42`；`.joint-row-actions { display; flex-wrap; gap }` `:43–47` | 列表去掉 `.joint-row-actions`；`grid-column: 1 / -1` 并入 `:43` 段 | 相邻、属性不相交、特异性相同；元素 `joint-products-inputs.tsx:58` |
| `high-low.css` ① | `.hl h3, .hl h4, .hl-note, .hl-tie p { margin: 0 }` `:15–20`；`.hl-note { color }` `:21–23` | 列表去掉 `.hl-note`；`margin: 0` 并入 `:21` 段 | 相邻、属性不相交、特异性相同；同元素上的 `.hl-assumptions`（`:24`，`high-low-inputs.tsx:132`）只设 `padding-inline-start`；`.hl .hl-emphasis`（`:72`）特异性更高，不受顺序影响 |
| `high-low.css` ②③ | `.hl .ui-error-text, .hl-tie { color: var(--color-danger) }` `:51–54`；`.hl .ui-error-text { display; margin; font-size }` `:55–59`；`.hl-tie { display; gap }` `:60–63` | 删去 `:51–54` 段；`color: var(--color-danger)` 分别并入 `:55`、`:60` 段 | 三段相邻、之间没有其他规则，各自属性不相交；`.hl-tie` 的 `color` 移到 `.hl .ui-error-text` 之后，但两者取值相同，且后者特异性更高，同时命中的元素结果不变。元素：`high-low-field.tsx:57`、`high-low-result.tsx:117` |
| `high-low.css` ④ | `.hl .hl-emphasis { color }` `:72–74`；`.hl .hl-emphasis, .hl-stale { font-weight: 600 }` `:75–78` | 列表去掉 `.hl .hl-emphasis`；`font-weight: 600` 并入 `:72` 段；`.hl-stale` 单独保留 | 相邻、特异性相同，两段之间没有其他规则（同第 5 步的 `.sm .sm-emphasis`）；`.hl-stale` 的取值不变，`.hl-stale:empty`（`:79`）仍在其后 |

**不在本步**：

- 差异分析的 ✦（无结果时隐藏），辅助部门分配、联产品、高低点法的 tsx，变动成本法的 `ReadyExplain`；
- “业绩评价”子组（投资中心、转移定价）、银行对账与其余手写 `disabled`（本步后全仓 6 行）；
- 8 个 CSS 文件以外的重复选择器，跨页面共用的 CSS 类；与成本过账共用的 3 个 CSS 文件的任何改动；
- `ai-interpret/**`、`costing-posting/**`、`app/navigation.ts`、`app/lazy-pages.ts`、`app/routes.ts`、`ui/labels.ts`。

## 测试

改写下列断言，口径同第 5 步：原为 `true` 的改为断言 `aria-disabled` 为 `"true"`，原为 `false` 的改为断言 `aria-disabled` 为 `null`。测试路径相对 `packages/web/test/`。

**复算命令**（`42aad48` 上 **22 行，8 个文件**）：

```powershell
git --no-pager grep -n -E "explain\((zh)?\)\.disabled" 42aad48 -- "packages/web/test/activity-costing*" "packages/web/test/process-costing*" "packages/web/test/job-costing*" "packages/web/test/variable-costing*"
```

| 测试文件 | 必须改的行（`false` 已标注，其余为 `true`） |
| --- | --- |
| `activity-costing-bounds.test.tsx` | `:67`（false）、`:74` |
| `activity-costing.test.tsx` | `:140`（false）、`:147`、`:181` |
| `process-costing-keys.test.tsx` | `:69`（false）、`:73` |
| `process-costing.test.tsx` | `:121`（false）、`:156`、`:169`、`:181` |
| `job-costing-keys.test.tsx` | `:91`、`:132`、`:142` |
| `job-costing.test.tsx` | `:115`（false）、`:157`、`:175` |
| `variable-costing-keys.test.tsx` | `:47`、`:126` |
| `variable-costing.test.tsx` | `:184`（false）、`:193`、`:227`（false） |

作业成本两个测试文件的 `explain` 辅助函数不带参数或带 `t`（`activity-costing-bounds.test.tsx:53`、`activity-costing.test.tsx:37`），所以命令同时匹配 `explain()` 与 `explain(zh)`。

另外**必须改 1 行**：`process-costing.test.tsx:157` 断言 ✦ 的 `aria-describedby` 为 `"process-costing-blocked"`，改后会失败。改为按 ARIA 计算描述（`getByRole("button", { name, description })`）或调用共用的 `expectBlockedAndDescribed`，同第 5 步。

合计 23 行。开工时在实际 base 上用同一命令重数（另加 `git --no-pager grep -n -e "-blocked" <base> -- <同上 4 个 glob>`，`42aad48` 上为 4 行：上面的 `:157` 与下面 3 行不改的），不符时停下报 PO。

**不改的相关断言**（列出以免误改）：

- 理由 `<span>` 的文字：`job-costing.test.tsx:176`、`variable-costing-keys.test.tsx:72`、`variable-costing.test.tsx:194` 按 `id` 读 `textContent`；`id` 与文字都不变，改后仍须通过（`variable-costing.test.tsx:194–196` 正好锁住 `fixFields` + 空格 + `explainBlocked`）。
- 增删行与发送按钮的 `disabled`：`activity-costing.test.tsx:162`、`:163`、`:168`；`job-costing-keys.test.tsx:78`；`variable-costing.test.tsx:202`（`send`）。
- 变动成本法“解读中”的 `aria-disabled`：`variable-costing.test.tsx:67`、`:203`、`:208`、`:216` 与 `variable-costing-interpret-races.test.tsx:42` 起的 `blocked()`，都在有结果时，由 `ReadyExplain` 的 `blocked=` 产生，不改。
- 辅助部门分配、联产品、高低点法、差异分析的测试（复算脚本 C 节）：已按 `aria-disabled` 断言，或是增删行按钮与差异分析的 `more`（`variance.test.tsx:188`），不改。
- 测试名与注释中的 “✦ disabled” 字样（`activity-costing-bounds.test.tsx:2`、`activity-costing.test.tsx:135`、`variable-costing.test.tsx:188`）可顺手改为 blocked，不作要求。
- `explain` 辅助函数按可访问名查找按钮，可访问名不变：`activity-costing-bounds.test.tsx:53`、`activity-costing.test.tsx:37`、`process-costing-support.ts:17`、`job-costing-support.ts:29`、`variable-costing-support.ts:26`。
- 有结果时 Tab 到 ✦、Enter 打开、Esc 后焦点回到 ✦ 的既有键盘测试，改后仍须通过。

**新增组件测试**（中英两种语言，用 `describe.each`，同第 5 步）：

- 直接复用共用支撑 `asset-interpret-blocked-support.ts`：`expectBlockedAndDescribed`（`:25`）、`expectActivationIgnored`（`:39`）、`expectPanelClosesWhenBlocked`（`:48`）。4 页的理由都有 `id`，**不需要追加**辅助函数。
- 每页一组：无结果时 Tab 能到达 ✦，描述等于可见理由；Enter 与点击都不打开面板；从样例打开面板后让一个输入失效，面板关闭、理由可见。变动成本法另加一例：字段有误时描述为 `fixFields` 那一种理由。
- 放进现有文件，不新增测试文件（因此 `scripts/test-shard-weights.json` 不变）：分步成本、分批成本、变动成本法放进各自的 `*-keys.test.tsx`；作业成本没有 `-keys` 文件，放进 `activity-costing.test.tsx`。

**GUI 走查**：这 4 页的教材走查在有结果时按 `✦ ` + label 打开 ✦。`42aad48` 上 `git --no-pager grep -n -E "disabled|blocked" 42aad48 -- packages/infra/test/support/textbook-walkthrough-ma7.ts packages/infra/test/support/textbook-walkthrough-ma8.ts packages/infra/test/support/textbook-walkthrough-ma15.ts packages/infra/test/support/textbook-walkthrough-ma16.ts packages/infra/test/demo-ai-activity-costing.test.ts packages/infra/test/demo-ai-process-costing.test.ts packages/infra/test/demo-ai-job-costing.test.ts packages/infra/test/demo-ai-variable-costing.test.ts` 无输出；开工时在 base 上重跑，有输出则停下报 PO。只在 CI 跑。

## 真实 Chrome 自查（D1253 ①）

本步改了 4 页 ✦ 的阻断写法与 3 个 CSS 文件，属于 D1253 ① 的适用范围。两项按适用条件逐项判定（`design/tasks/S71.md:124`）：

- **往返：适用**。在作业成本与变动成本法各做一次（作业成本是唯一从内联提成 `ExplainButton` 的一页；变动成本法有两种理由，且阻断态与 `ReadyExplain` 是两种组件），做法与前置同第 5 步：新的页面文档、Network 节流扣住面板 chunk（不用断点）、按 ✦ 后**不收起**、清空第一个输入框使结果消失、换到 B 再回 A、放开前后记录 `aria-expanded`、`aria-disabled`、`title`，点击与 Enter 都不打开面板且无 `/ai/interpret` 请求。变动成本法回到 A 后再让一个字段越界，确认 `title` 换成 `fixFields` 那一种理由。任一步前置未达到时记“未测”并重做。另两页（分步成本、分批成本）只做已加载路径。
- **窄屏：不适用**。本步不改任何结果表、标签列或它们的样式；合并的选择器只涉及外边距、颜色、字重、`grid-column` 与列表的 `display`/`gap`，取值都不变，390 px 下的不变由 u2 的计算样式比对、不溢出由 u4 的截图覆盖。

结果写进 PR 正文（截图或录屏链接 + 一句结论）；这是开发自查，不替代 u2、u4 的证据。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| u1 | “改后数字”表前三行在最终 head 上成立；复算脚本 A 节与之一致，辅助部门分配、联产品、差异分析、高低点法 4 行与 `42aad48` 相同（行号可不同） | PR 正文贴命令与输出 |
| u2 | 复算脚本在最终 head 上 D1 为 `0 in 8 files`、D2 为 `0 in 26 files`、退出码 0；8 个页面在 1180 px 与 390 px 下各取标题区、可用态的 ✦、理由文字、提示（含 `.support-note`、`.support-row-actions`、`.support-figures`、`.joint-note`、`.joint-row-actions`、`.hl-note`、`.hl .ui-error-text`、`.hl-tie`、`.hl .hl-emphasis`、`.hl-stale` 各处）、输入区、结果表的计算样式，改前改后逐项相同；4 页阻断态 ✦ 的外观变化是有意的，不计入比对、由 u4 记录 | PR 正文贴脚本输出与比对结果 |
| u3 | 4 页中英两种语言下：被阻断的 ✦ 可用 Tab 聚焦，可访问描述等于可见理由（变动成本法两种理由各一）；Enter / 点击不打开面板；变为阻断时已打开的面板关闭。另 4 页的现有 ✦ 测试与变动成本法“解读中”的测试不改且通过 | 组件测试 |
| u4 | 8 个页面在 390 px 与 1180 px 下截图（4 页阻断态与可用态各一组，另 4 页可用态；高低点法加一张 `tie` 提示），红绿主题各一次；不横向溢出 | PR 截图 |
| u5 | bundle：首屏 ±0；本步改动的 4 页的路由、chunk 与 3 个 CSS 只许减少或 ±0；其余（含成本过账）±0。按下节的 `budgets` 运行 `Bundle measure` 工作流，作业成功 | run 链接与工件 |
| u6 | 请求评审前，最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| u7 | DoD 逐条勾选，不适用的写明理由；D1253 ① 的往返自查结果与窄屏“不适用”的理由写进 PR 正文；请求合并前 PR 正文的勾选与评审状态与实际一致（D1230） | PR 正文 |

**独立 QA 不需要的理由**（同第 1–5 步，D1226 ⑤）：

- 只改 4 个按钮的阻断写法与 3 个 CSS 文件的结构，计算、文案、数据与解读范围都不变；
- 4 页的阻断条件与理由改前改后相同（各页有结果的判断与理由 `t` 调用行见上表），由 u3 与 `variable-costing.test.tsx:194` 等现有文字断言锁定；
- 视觉由 u2 两种宽度的计算样式比对与 u4 的截图覆盖；评审逐项核对 u1–u5，并按 D1231 自行运行复算脚本。

## 首屏与 bundle

| 项 | 预算 |
| --- | --- |
| 首屏 | **±0** |
| 4 页（作业成本、分步成本、分批成本、变动成本法）的路由与 chunk | 只许减少或 ±0 |
| 辅助部门分配、联产品、高低点法的 CSS | 只许减少或 ±0 |
| 其余（含这 3 页与差异分析的路由与 chunk、与成本过账共用的 3 个 CSS、成本过账路由） | ±0 |

`budgets` 语法与工作流用法同第 4、5 步（`scripts/measure/README.md:75–85`；`.github/workflows/bundle-measure.yml`）。本步的 `budgets`（整串原样填入）：

```text
--first-screen 0 --route src/management/ActivityCosting.tsx=+0 --chunk src/management/ActivityCosting.tsx=+0 --route src/management/ProcessCosting.tsx=+0 --chunk src/management/ProcessCosting.tsx=+0 --route src/management/JobCosting.tsx=+0 --chunk src/management/JobCosting.tsx=+0 --route src/management/VariableCosting.tsx=+0 --chunk src/management/VariableCosting.tsx=+0 --chunk assets/SupportAllocation.css=+0 --chunk assets/JointProducts.css=+0 --chunk assets/HighLow.css=+0
```

- **键名已在实际报告中核对**：`Bundle measure` run [49817442122](https://github.com/lingshf/ai-native-erp/actions/runs/49817442122)（base `09f893d`、head `d4f8fe9`，即 S72 首屏基线所用的那次）的预算表中有 `| chunk | assets/SupportAllocation.css |`、`| chunk | assets/JointProducts.css |`、`| chunk | assets/HighLow.css |`，以及 4 页的 `| route | src/management/<页>.tsx |` 与 `| chunk | src/management/<页>.tsx |` 各行（`gh run view 49817442122 --log` 可查）。同一报告中作业成本、分步成本、分批成本的 CSS 键是 `assets/activity-costing.css`、`assets/process-costing.css`、`assets/job-costing.css`（与成本过账共用，按 CSS 文件名而不是页面组件名命名），所以“`assets/<页面组件名>.css`”不是普遍规则；这 3 个文件本步不改，不列入预算，按 ±0 判定。第 4 步的 run [49738115793](https://github.com/lingshf/ai-native-erp/actions/runs/49738115793)（`refs/pull/1077/head`）带 `assets/DeferredTax.css` 等 3 个 CSS 键运行成功（`RESULT: PASS`；写了不存在的键会以退出码 2 失败），说明这种写法被脚本接受。
- 辅助部门分配、联产品、高低点法的路由与 chunk 不列，按 ±0 判定：它们的 tsx 不改，只有 CSS 变化。
- 任何一项增加：停下报 PO 与 TL，不自行放宽。PR 正文附 run 链接、作业摘要中的 `budgets:` 行与 `RESULT` 行。

## 可读性

对照路线图 §5 ①–⑥，同第 5 步：改后 4 页的 `ExplainButton` 只剩一个分支（变动成本法是“有结果交给 `ReadyExplain`，否则阻断”这一处判断），理由由具名的 `blockedReason` 给出；作业成本的 `ActivityCostingWorkspace` 去掉三元表达式后更短；具名函数各 ≤ 80 行、嵌套 ≤ 3（D940）；不为 4 页抽共用组件（各页的 `scope` 与文案前缀不同，变动成本法另有 `ReadyExplain`，抽出后反而多一层间接）；阻断态 `key` 统一含 `"blocked"`。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1264 | UI-18 第 6 步（PO 提议，TL 已裁定，照提议通过）：① “成本核算”子组中仍手写阻断 ✦ 的 4 页（作业成本、分步成本、分批成本、变动成本法）统一为 `InterpretButton blocked=`，不传 `ariaLabel`，阻断态 `key` 含 `"blocked"`，理由文字逐字不变；作业成本把内联的 ✦ 提成具名 `ExplainButton`，变动成本法只改无结果分支、保留两种理由，`ReadyExplain` 不改；② 合并 `support-allocation.css`、`joint-products.css`、`high-low.css` 共 9 处重复的完整选择器，计算样式不变；③ 差异分析无结果时隐藏 ✦ 的做法，辅助部门分配、联产品、高低点法的 tsx，以及与成本过账共用的 3 个 CSS 不在本步；④ D1253 ① 往返自查适用、窄屏不适用；⑤ 不需要独立 QA；首屏、改动页面的路由与 CSS 只许 ±0 或减少，CSS 键名按实际报告（run 49817442122）；⑥ 第 5 步合并后开工，全站手写 `disabled` 由第 5 步后的 10 行降到 6 行 | 界面 | `count-ui18s6.out.txt`；第 5 步 D1262；第 4 步 #1077；D1226、D1231、D1253 |
