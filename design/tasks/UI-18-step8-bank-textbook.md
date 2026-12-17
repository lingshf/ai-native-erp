# UI-18 第 8 步：银行对账与公司页教学表格的 ✦ 入口一致化

- **来源**：[S74](S74.md) 有序 Backlog ②（D1274）；设计决定 D1277。
- **冲突域**：
  - 改：`bank/` 银行对账页与测试；`companies/textbook-sample-row.tsx`、`companies/textbook-samples.tsx` 与测试。
  - 不改：`ai-interpret/**`、`companies/companies.css`、外壳、`navigation.ts`、教材共享面。
  - 与 S74 的出入：S74 冲突域只写了 `textbook-sample-row.tsx`。`textbook-samples.tsx` 是同一页面族的父组件，S74 的其他项都不改它（⑥ 只追加目录数据），所以不新增冲突。
- **基线**：main `ed74951`（`ed7495136946026d166f4909361d529a79a301bd`，#1118 合并后）。
  - 凡描述现有代码的句子，都附 `ed74951` 上核对过的 `path:line`（规则 18）。
  - **开工与 rebase 时在实际 base 上重核**；不符时停下报 PO。
- **PR 正文第一行**（开工前写好）：“任务书：`design/tasks/UI-18-step8-bank-textbook.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)，含：
  - D1223 ②③④、D1230；
  - D1231：重复选择器按完整选择器统计，评审复算；
  - D1253 ①：适用项见“真实 Chrome 自查”。
- **本地测试**：只用 `npm run test:local` 或 `test:changed`。GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- **改动性质**：只改界面结构。不加迁移，不改契约、文案键、解读范围与计算。
- **独立 QA**：**需要**，限公司页。理由见“验收”后。
- **结构照 UI-18 第 7 步**：[任务书](UI-18-step7-performance-evaluation.md)，D1272。
  - 第 7 步又照第 4–6 步。
  - 下文只写本步的页面、行号、数字与不同之处；没写到的做法、措辞与验收口径一律同第 7 步。
- **开工顺序**：S74 位 2 首项，与 ① 首屏回收、⑥ 资金需要量预测并行（S74 “人员与并行”）。完成后位 2 接 ③。
- **开 PR 前重算**：按实际 main 重跑复算脚本，把全站 `blocked=` 与手写 `disabled` 的计数写进 PR 正文。⑥ 若先合并，全站会多 1 个用 `blocked=` 的文件，以实际基线为准。

## 来由

第 1–7 步已把 30 多个计算器页手写的被阻断 ✦ 改为 `InterpretButton blocked=`。剩下的手写 ✦ 只有两处，本步改完后全站 ✦ 只剩一种阻断写法，UI-18 结束：

| 页面 | 手写 ✦（`ed74951`） | 理由 | 理由的元素 |
| --- | --- | --- | --- |
| 银行对账 `/bank-reconciliation`（`app/routes.ts:32`） | `bank/BankReconciliation.tsx:89–96` | 只有一种：`incomplete` + 空格 + `explainBlocked`（`:98`） | `<span id="bank-reconciliation-blocked" className="bank-reconciliation-note">`（`:97`），由 `aria-describedby`（`:93`）指向 |
| 公司页教学表格 `/companies`（`app/routes.ts:11`），每个没有公司的行 | `companies/textbook-sample-row.tsx:91–94` | 6 种，见下表 | 页面级通知或行内提示。**手写 ✦ 没有 `aria-describedby`**，键盘与读屏用户读不到理由 |

**更正 S74 的引用**：
- S74 “现状”与有序 Backlog ② 写的 `textbook-sample-row.tsx:166` 不是 ✦。它是禁用的“打开”按钮（`OpenSample`，TBLINK-01 D960，`:146–173`），不在 UI-18 范围。
- 行内 ✦ 在 `:92`，`disabled` 写在同一行：`<button type="button" className="btn btn-secondary" disabled>`。S73 与第 7 步用的 `^ *disabled$` 不匹配这种写法。
- 第 8 步的复算脚本把两种写法都算进来（见“复算”）。本 PR 同时修正 S74。
- [UI-wrapup-S73](UI-wrapup-S73.md) 与第 7 步任务书中的同一引用是已合并的历史，不改。

### 公司页教学表格的 6 种理由

在 `ed74951` 上逐条核对：

- 行内没有公司的条件：`company = blocked ? undefined : calculator ? active : hosts[0]`（`textbook-sample-row.tsx:52`）。
- 行属性 `blocked` 是页面级通知的元素 id：`blocked && NOTICE`（`textbook-samples.tsx:83`，`NOTICE` `:16`）。

| # | 情形 | 可见理由 | 文案键（中 / 英） |
| --- | --- | --- | --- |
| r1 | 页面级：目录或公司列表加载中 | 通知 `<span id="textbook-notice">`（`textbook-samples.tsx:222`） | `tb.loadingCompany`（`:214`；`ui/company-labels.ts:127` / `:65`） |
| r2 | 页面级：`?company=` 不在已加载的页里 | 同上 | `tb.unlistedCompany`（`:215`） |
| r3 | 页面级：`?company=` 不存在 | 同上 | `tb.missingCompany`（`:216`） |
| r4 | 页面级：读取失败 | 同上 | `master.error`（`:217`） |
| r5 | 行内：计算器样例，当前公司不是样例公司 | 行内提示 `<span id="tb-hint-<id>">`（`textbook-sample-row.tsx:96–98`） | `tb.notSample`，插值 `{code}`（`:97`） |
| r6 | 行内：其他没有公司的情形（尚未生成样例公司等） | 同上 | `tb.noHost`（`:97`；`ui/company-labels.ts:123` / `:61`） |

- r1–r4 的句子与 `TextbookNotice` 显示的句子相同（`textbook-samples.tsx:213–219`）。
- r5、r6 只在页面级未阻断时渲染（`textbook-sample-row.tsx:95`）。
- 禁用的“打开”按钮已经用同一 id 作 `aria-describedby`（`:75`）。

### `blocked` 接口（`ai-interpret/interpret-button.tsx`，`ed74951`）

与第 7 步相同，行号因 S73 F1 有变：

- 属性 `blocked?: string`（`:38`）。
- 阻断时 `aria-disabled="true"`（`:67`），`title` 为理由（`:68`），点击直接返回（`:69–70`）。
- 没有 `aria-describedby`，所以**理由必须原样传进 `blocked`**。
- `blocked` 到达时，已打开的面板在同一实例内关闭；焦点若在面板内，回到 ✦（`:51–58`，S73 F1，D1273 ⑩）。

## 复算（D1231）

- 脚本：[`UI-18-step8-evidence/count-ui18s8.py`](UI-18-step8-evidence/count-ui18s8.py)，由第 7 步脚本改出。
- 输出：[`count-ui18s8.out.txt`](UI-18-step8-evidence/count-ui18s8.out.txt)，在 `ed74951` 上运行，退出码 1，因为 D1 有重复。
- 运行：

  ```powershell
  $env:PYTHONIOENCODING = "utf-8"; python design/tasks/UI-18-step8-evidence/count-ui18s8.py <commit>
  ```

- 与第 7 步的不同：手写 `disabled` 认两种写法，即单独一行 `^ *disabled$`，或写在 `<button …>` 行内。

结果：

| 节 | 内容 | `ed74951` |
| --- | --- | --- |
| A | 两页的手写 `disabled` | 银行对账 1 行（`:92`）；行组件 2 行（`:92` 是 ✦，`:166` 是“打开”） |
| A | 两页的 `blocked=` | 各 0 |
| A | `aria-describedby="…-blocked"` | 银行对账 1 行（`:93`） |
| B | 全站 `blocked=` | 59 行 / 58 个文件 |
| B | 全站手写 `disabled` | 5 行，逐行列出：其中 ✦ 2 行（上表）；另 3 行不是 ✦（“打开” `textbook-sample-row.tsx:166`、`dimensions/dimension-table.tsx:44`、`trade-orders/order-view-actions.tsx:49`） |
| C | 测试中含 `disabled` 的行 | `bank-reconciliation*` 10 行；`textbook-sample*` 6 行，都是“打开”或说明文字，不改；`companies*` 0 行 |
| D1 | 本步两个 CSS 的重复完整选择器 | 5 处：`bank-reconciliation.css` 2 处，`companies.css` 3 处 |
| D2 | 第 2–7 步 38 个 CSS（回归） | `0 in 38 files` |

## 要求

### ① 银行对账：`InterpretButton blocked=`

参照实现：`receivables/BadDebtAllowance.tsx`（`ed74951`）。坏账准备与银行对账同属 FAMA 计算器，结构相同：

- `blockedReason` 文档注释 `:52`，函数 `:53–55`；
- `ExplainButton` 文档注释 `:57–60`，函数 `:61–95`；
- 阻断态 `key` `:77`，`blocked={blocked}` `:86`；
- 理由 `<span>` 只在阻断时渲染（`:88–92`）。

具体要求：

- 新增具名的 `blockedReason(state, t)`：
  - 有 `state.result` 时返回 `undefined`；
  - 否则返回 `` `${t("bankReconciliation.incomplete")} ${t("bankReconciliation.explainBlocked")}` ``。
  - 与 `BankReconciliation.tsx:98` 逐字相同，中英文案键不变（en `bank-reconciliation-labels.ts:53`、`:67`；zh `:113`、`:125`）。
- `ExplainButton`（`:61–102`）只剩一个返回：
  - `InterpretButton`：`key` 为 `` `${company} ${blocked ? "blocked" : JSON.stringify(state.inputs)}` ``；`target` 同 `:77–81`；`label` 同 `:84`；`blocked={blocked}`；
  - 加上只在阻断时渲染的理由 `<span>`。
- 有结果时，`key`、`target`、`label` 与 `:76–84` 相同。
- 理由 `<span>` 的 `id`（`bank-reconciliation-blocked`）与 `className`（`bank-reconciliation-note`）不变。
- 去掉手写 `<button disabled>` 及其 `aria-describedby`（`:89–96`）。
- 文档注释 `:60` 写的是 disabled 的旧说法，改为参照 `BadDebtAllowance.tsx:57–60` 的写法。
- 不传 `ariaLabel`。

### ② 公司页教学表格：行内 ✦ 改用 `blocked=`，理由取可见的那一句

**`textbook-samples.tsx`**

- 新增模块级具名函数 `noticeSentence(blocked: Blocked, code: string, t: CompanyText): string`，返回 r1–r4 的句子。
- `TextbookNotice` 的 `notices` 表（`:213–218`）只保留按钮文字与动作，句子改由 `noticeSentence` 给出。这样 r1–r4 的文字只有一个来源，页面与 ✦ 不会分叉。
- `TextbookSamples` 计算 `notice = blocked ? { id: NOTICE, sentence: noticeSentence(blocked, selected ?? "", t) } : undefined`，作为行属性传下，替换 `blocked: blocked && NOTICE`（`:83`）。
  - 通知的 `code` 与 `:60` 相同。

**`textbook-sample-row.tsx`**

- 行属性 `blocked: string | undefined`（`:48`）改名为 `notice: { id: string; sentence: string } | undefined`。
  - 原名与 `InterpretButton` 的 `blocked` 同名但含义不同（一个是元素 id，一个是理由文字）。改名是本步的可读性要求。
- `company` 的判断（`:52`）语义不变：`notice ? undefined : calculator ? active : hosts[0]`。
- 行内提示文字只算一次：`calculator && away ? t("tb.notSample", { code: away }) : t("tb.noHost")`（今 `:97`），供提示 `<span>` 与 ✦ 共用。
- ✦ 的理由：
  - 有 `company` 时为 `undefined`；
  - 否则取 `notice?.sentence ?? 提示文字`。
- ✦ 单元格只剩一个 `InterpretButton`：
  - `key`：有公司时为 `` `${company}:${sample.id}` ``（同 `:80`）；没有时为 `` `blocked:${sample.id}` ``，样例公司代码不会是 `blocked`；
  - `target.company` 为 `company ?? ""`；阻断时点击直接返回（`interpret-button.tsx:69–70`），面板不挂载，空串不会发出；
  - `month`、`scope`、`label` 同 `:81–88`；
  - `blocked={理由}`。
- 行内提示 `<span>`（`:95–99`）的渲染条件、`id`、`className` 与文字都不变：只在没有公司且没有页面级通知时渲染。
- “打开”的 `describedBy={notice?.id ?? hint}` 语义不变（今 `:75`）。
- 删去手写 `<button … disabled>`（`:92–94`）。
- 行组件文档注释 `:29–31` 改为说明 `notice` 与 ✦ 的阻断。
- 若行函数超过 80 行，把 ✦ 单元格抽为具名组件（见“可读性”）。

**PO 决定：Tab 停顿**

- 没有公司的行，✦ 改后可聚焦（D1110 的既定规则），每行多一个 Tab 停顿。
- 尚未生成样例公司时，整张目录（`ed74951` 上 64 行）每行多 1 次。
- “打开”仍是原生禁用按钮，不可聚焦，本步不改。
- 接受这一代价：被阻断的 ✦ 让键盘与读屏用户知道“讲解”存在及其前提，与全站其余 ✦ 一致。目录表的 Tab 顺序本来就在表后结束，不影响到达其他控件。
- QA 记录实际 Tab 次数（见 q3）。

### ③ 合并重复的完整选择器：只做 `bank-reconciliation.css` 的 2 处

规则同第 7 步要求 ②：
- 合并后每个属性的最终取值与原来相同；
- 1180 px 与 390 px 下计算样式不变（u2）；
- 不改类名，不引入共用类或新文件。

| 现状（`ed74951`） | 合并做法 | 为什么计算样式不变 |
| --- | --- | --- |
| `.bank-reconciliation, …-inputs, …-results, …-items { display: grid; gap: var(--space-4); align-items: start }`（`:4–11`）；`.bank-reconciliation-items { gap: var(--space-2) }`（`:12–14`） | 列表去掉 `.bank-reconciliation-items`；`:12` 段写成 `display: grid; gap: var(--space-2); align-items: start` | 两段相邻，特异性相同，`gap` 原本就由后一段胜出。元素在 `bank-reconciliation-inputs.tsx:136`。同第 7 步 `investment-center.css` ① |
| `.bank-reconciliation h3, …-principles h4, …-principles p, …-intro, …-verdict { margin: 0 }`（`:15–21`）；`.bank-reconciliation-verdict { font-weight: 600 }`（`:84–86`） | 列表去掉 `.bank-reconciliation-verdict`；`margin: 0` 并入 `:84` 段 | 两段在同一文件内，之间（`:22–83`）没有能选中该元素、特异性 ≤ (0,1,0) 且设 `margin` 的规则。元素是 `<p className="bank-reconciliation-verdict is-…">`（`bank-reconciliation-statement.tsx:84`），文件外的规则与它的先后关系不变 |

**PO 决定：`companies.css` 的 3 处不在本步。**

- 3 处为 `th[scope="row"]` `:36/:41`、`.badge` `:62/:67`、`td:last-child > .btn` `:63/:71`。
- S74 冲突域写明“② 不改公司页 CSS 与外壳”（`S74.md:54`）。
- 公司页教学表格是 Demo 截图最多的页面，S73 UI-21 刚调过它的列宽（D1267，`companies.css:60–61`、`:74–75` 的注释）。
- 这 3 处都是“共用一组属性 + 各自补充”的写法，合并不改计算样式，但不值得为此扩大本步的冲突域。
- 记入 S74 Backlog（新 17，P3），待公司页下次改样式时顺带合并。

**不在本步**：
- “打开”的禁用按钮；`dimension-table.tsx:44`、`order-view-actions.tsx:49`（不是 ✦）；
- `companies.css`；
- `ai-interpret/**`、`app/**`、`ui/company-labels.ts`、`bank/bank-reconciliation-labels.ts`（文案键不增不减）；
- 教材共享面。

## 面板何时关闭、焦点去哪：改前 / 改后（S74 “防止打回”）

| 状态 | 页面 | 改前（`ed74951`） | 改后 |
| --- | --- | --- | --- |
| 等待（已按 ✦、回答未到）时输入失效或行失去公司 | 银行对账 | 走另一分支，`InterpretButton` 卸载，面板随之卸载，未完成的请求被丢弃 | 阻断态 `key` 不同，旧实例卸载，面板与请求同样丢弃。**不变** |
| 同上 | 公司页某行 | 公司变为 `undefined`，走另一分支，同上 | `key` 变为 `blocked:<id>`，同上。**不变** |
| 取消（面板内“收起”或 Esc） | 两页 | `close()` 把焦点还给 ✦（`interpret-button.tsx:83–86`） | 同左，有结果 / 有公司时才可能打开面板。**不变** |
| 输入失效（面板已显示回答） | 银行对账 | 分支切换卸载面板；焦点若在面板内，落到 `body` | `key` 切换卸载面板；焦点同样落到 `body`。S73 F1 只作用于同一实例内的 `blocked`（`:51–58`），与第 1–7 步一致。**不变** |
| 同上 | 公司页某行 | 同银行对账 | 同银行对账。**不变** |

结论：本步不改变面板关闭的时机与焦点去向，只让阻断态的 ✦ 可聚焦、可读到理由。

## 测试

测试路径相对 `packages/web/test/`。口径同第 7 步：
- 原为 `disabled === true` 的断言，改为断言 `aria-disabled` 为 `"true"`；
- 原为 `false` 的，改为断言 `aria-disabled` 为 `null`。

### 银行对账

复算命令（`ed74951` 上 **6 行，2 个文件**）：

```powershell
git --no-pager grep -n -E "explain\(zh\)\.disabled" ed74951 -- "packages/web/test/bank-reconciliation*"
```

| 测试文件 | 必须改的行（`false` 已标注，其余为 `true`） |
| --- | --- |
| `bank-reconciliation-keys.test.tsx` | `:74`、`:105`（false）、`:109` |
| `bank-reconciliation.test.tsx` | `:117`（false）、`:132`、`:165` |

- 另外**必须改** `bank-reconciliation.test.tsx:133`：它断言 `aria-describedby` 为 `"bank-reconciliation-blocked"`，改后会失败。改为调用共用的 `expectBlockedAndDescribed`，或用 `getByRole("button", { name, description })`。合计 7 行。
- **不改**：
  - `:134` 按文字找理由，文字不变；
  - `bank-reconciliation-prefill.test.tsx:67` 与 `bank-reconciliation.test.tsx:148`、`:152` 是“添加一行”按钮；
  - `bank-reconciliation-support.ts:20` 的可 Tab 选择器：被阻断的 ✦ 不再带 `disabled`，自然进入 Tab 顺序，正合本步目的。
- **新增**（放进 `bank-reconciliation-keys.test.tsx`，`describe.each` 中英两种语言）：
  - `expectBlockedAndDescribed`：理由 id `bank-reconciliation-blocked`，理由为两句加空格；
  - `expectActivationIgnored`；
  - `expectPanelClosesWhenBlocked`：从样例打开面板后把一笔金额改为 `0`，同 `bank-reconciliation.test.tsx:125–126`。
  - 三个函数在 `asset-interpret-blocked-support.ts:28`、`:43`、`:52`，它们的 `tabTo` 本来就来自 `bank-reconciliation-support.ts:34`。

### 公司页教学表格

`ed74951` 上没有断言行内 ✦ 禁用的测试（复算 C 节）。所以本页不改旧断言，只在现有文件中追加。

- 目录有多行同名 ✦，`expectBlockedAndDescribed` 与 `explainDescribedBy` 用 `screen.getByRole` 会匹配多个而抛错。
- 因此在 `textbook-sample-link.test.tsx` 内写一个行内版本的局部辅助函数：
  - 用 `within(row).getByRole("button", { name: "✦ " + label, description: reason })`；
  - 断言 `aria-disabled="true"`，Enter 与点击后 `aria-expanded="false"`。
- 不改共用支撑文件（第 1–7 步的测试依赖它）。

覆盖 6 种理由，都在已有前置上追加，各断言同一行的 ✦ 描述等于“打开”所描述的那一句：

| 理由 | 追加的位置（已有前置） |
| --- | --- |
| r6 `tb.noHost` | `textbook-sample-link.test.tsx:83` |
| r1 加载中 | `:91` |
| r2 `tb.unlistedCompany` | `textbook-sample-host.test.tsx:76–94`（未列入公司的前置，断言在 `:80`、`:87`） |
| r3 `tb.missingCompany` | `textbook-sample-link.test.tsx:139` 的循环（`:120–152`） |
| r4 读取失败 | `:183` |
| r5 `tb.notSample` | `textbook-sample-host.test.tsx:66` |

另加：
- **英文**：至少一例（r6 即可）。
- **面板关闭**：一例。计算器行先有公司并打开面板，再切到非样例公司（同 `textbook-sample-host.test.tsx:66` 的前置）；面板关闭，r5 理由可见。
- **不改**：既有的“有公司时 ✦ 可用”断言，即 `companies.test.tsx:117`、`:154`，按可访问名查找，名称不变，改后仍须通过。
- **不新增测试文件**：`scripts/test-shard-weights.json` 不变，与 ⑤ 不冲突。

### GUI 走查

- 以下文件在 `ed74951` 上运行 `git --no-pager grep -n -E "disabled|blocked" ed74951 -- <文件>` 都无与 ✦ 相关的输出：
  - `infra/test/support/textbook-walkthrough-fa6.ts`
  - `infra/test/demo-ai-bank-reconciliation.test.ts`
  - `infra/test/http/companies-textbook-gui.slow.test.ts`
  - `infra/test/scenarios/textbook/generator-all-ai.test.ts`
- 开工时在 base 上重跑。有输出，或公司页 GUI 测试因 Tab 次数变化而失败时，停下报 PO，不改断言语义。
- 只在 CI 跑。

## 真实 Chrome 自查（D1253 ①）

**往返：适用**，两页各做一次，做法同第 7 步：
- 新的页面文档；
- 用 Network 节流扣住面板 chunk；
- 按 ✦ 后不收起，使其阻断；
- 换到公司 B 再回 A；
- 记录 `aria-expanded`、`aria-disabled`、`title`；
- 确认点击与 Enter 都不打开面板，且无 `/ai/interpret` 请求。

各页的阻断方式：
- **银行对账**：清空一个余额。
- **公司页**：从计算器行打开面板后，在顶栏切到非样例公司，看到 r5；再切回样例公司，✦ 可用。

**窄屏：不适用**：
- 本步不改结果表与标签列。
- 合并的选择器只涉及 `display`、`gap`、`align-items`、外边距与字重，取值都不变；u2 的计算样式比对覆盖。

结果写进 PR 正文（截图或录屏链接 + 一句结论）。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| u1 | 在最终 head 上，复算 A 节满足：两页 ✦ 的手写 `disabled` 为 0；`textbook-sample-row.tsx` 只剩“打开”1 行；两页 `blocked=` 各 1；`aria-describedby="…-blocked"` 为 0。B 节全站手写 `disabled` 为 3（都不是 ✦）；全站 `blocked=` 为 base + 2 行、+ 2 个文件 | PR 正文贴脚本输出 |
| u2 | 复算 D1 只剩 `companies.css` 的 3 处（`bank-reconciliation.css` 0），D2 `0 in 38 files`。两页在 1180 与 390 px 下标题区、可用态 ✦、理由文字、输入区、对账表与教学表格的计算样式改前改后逐项相同。阻断态 ✦ 的外观变化是有意的：改前走 `.btn:disabled` 的灰底，改后与可用态同样式。这一项不计入比对，由 u4 记录 | PR 正文 |
| u3 | 中英两种语言下：银行对账与公司页 6 种理由的被阻断 ✦ 可 Tab 聚焦（公司页 r1–r4 无须逐一 Tab），可访问描述等于可见理由；Enter 与点击不打开面板；变为阻断时已打开的面板关闭。有结果时 Esc 收起后焦点回到 ✦ 的既有测试不改且通过 | 组件测试 |
| u4 | 截图：两页在 390 与 1180 px 下，阻断态与可用态各一组；公司页阻断态取“未生成样例公司”（r6）与“非样例公司”（r5）。中英 × 红绿四种组合各至少一次；不横向溢出 | PR 截图 |
| u5 | bundle：首屏 ±0；银行对账的路由、chunk 与 CSS 只许 ±0 或减少；公司页路由与 chunk ≤ +32 B；其余 ±0。按下节的 `budgets` 运行 `Bundle measure`，作业成功 | run 链接 |
| u6 | 请求评审前，最终 head 的 CI（含 preflight）与手动 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| u7 | DoD 逐条勾选；“可读性”各项量测、D1253 ① 往返自查结果写进 PR 正文；勾选与评审状态与实际一致（D1230） | PR 正文 |
| u8 | 独立 QA 按下列 q1–q4 通过，并给出 revision-bound 结论 | QA 报告 |

**独立 QA 需要的理由**（S74 ② 要求本书复核；与第 1–7 步“不需要”的不同）：

- 公司页不是只换写法：r1–r4 的理由文字改为经 `noticeSentence` 取得，`textbook-samples.tsx` 的通知结构随之改动。这是第 1–7 步没有过的跨组件改动。
- 公司页教学表格是 Demo 截图最多的页面，v0.49.0 捕获脚本要按新外观核对（`S74.md:80`）。尚未生成样例公司时，64 个 ✦ 的外观与 Tab 顺序同时变化，组件测试看不到。
- 银行对账页与第 1–7 步同类，不要求 QA，但 q1 顺带看一眼。

**QA 范围**（真实 Chrome，中英各一次）：
- **q1**：银行对账：样例 → 清空一个余额 → ✦ 可聚焦，读屏 / 辅助功能树中的描述等于可见理由。
- **q2**：公司页：r6（全新数据目录，未生成样例）、r1（节流目录请求）、r3（`?company=ZZZZ`）、r5（切到非样例公司）。每种看 ✦ 的 `title`、描述与页面文字一致，点击无请求。
- **q3**：公司页从“一键生成教学样例公司”按钮按 Tab 到目录表后第一个控件，记录改前改后的 Tab 次数差（期望等于无公司的行数）。
- **q4**：生成样例后 FA-1 行 ✦ 可用、回答正常（回归）。

## 首屏与 bundle

| 项 | 预算 |
| --- | --- |
| 首屏 | **±0**（S74 首屏表 ②） |
| 银行对账的路由、chunk 与 CSS | 只许 ±0 或减少（手写按钮删去，预期减少） |
| 公司页的路由与 chunk | **≤ +32 B**：新增 `noticeSentence` 与行属性对象，删去手写按钮；实际增减写进 PR |
| 其余 | ±0 |

本步的 `budgets`（整串原样填入，语法同第 7 步，`scripts/measure/README.md`）：

```text
--first-screen 0 --route src/bank/BankReconciliation.tsx=+0 --chunk src/bank/BankReconciliation.tsx=+0 --chunk assets/BankReconciliation.css=+0 --route src/companies/Companies.tsx=+32 --chunk src/companies/Companies.tsx=+32
```

- **键名已核对**：`Bundle measure` run [50007424336](https://github.com/lingshf/ai-native-erp/actions/runs/50007424336)（base `88f717f`）的日志中有：
  - `src/bank/BankReconciliation.tsx`、`src/companies/Companies.tsx` 的路由行；
  - `assets/BankReconciliation.css`、`assets/Companies.css` 的产物（`gh run view 50007424336 --log`）。
- 两页都是懒加载路由（`app/lazy-pages.ts:65–67`、`:100–104`）。
- `companies.css` 不改，`assets/Companies.css` 不列，按 ±0 判定。
- 任何一项超出：停下报 PO 与 TL，不自行放宽。PR 正文附 run 链接、`budgets:` 行与 `RESULT` 行。

## AI 能力在界面上的体现

1. **在哪里、什么状态看到 ✦，按下后看到什么**：
   - **银行对账**：结果区标题右侧（`.bank-reconciliation-head`，`BankReconciliation.tsx:128–131`），任何状态都有 ✦。有对账结果时可用，按下后服务端按 `bankReconciliation` scope 只用本页输入重算并解读（`:80`），不读账簿。
   - **公司页**：教学目录每一行的最后一列都有“✦ 讲解这个例子”。行有公司时可用，按 `scenario` scope 讲解该样例（`textbook-sample-row.tsx:84`）。
   - 本步不改这些内容，只改阻断态。
2. **被阻断时能聚焦并读到原因**：本步的目的。
   - 改前两处都是原生 `disabled`，Tab 跳过。公司页的 ✦ 更是连描述都没有，读屏用户不知道为什么不能讲解。
   - 改后两处都留在 Tab 顺序中，`title` 与可访问描述等于页面上可见的那一句。公司页 6 种理由，由 u3 锁定。
   - 全站手写 ✦ 由 2 处降为 0，UI-18 结束。S73 ④ 已抽出的共用阻断规则从此覆盖所有 ✦。
3. **同一组 claim 文字（规则 31）**：本步不改答案与页面论断，中英文案键不增不减，理由文字逐字不变。r1–r4 由同一个 `noticeSentence` 供给通知与 ✦，避免分叉。
4. **不涉及 ✦ 的部分**：要求 ③ 合并选择器，计算样式不变，不影响 ✦ 的可发现性。

## 可读性

S74 要求每个开发任务书写明代码可读性要求（TL 裁定）。前 5 条是界面量测，同第 7 步；后 3 条是代码要求。

1. **不截断**：两页 ✦ 按钮在 390 px、中英、阻断态与可用态下 `scrollWidth ≤ clientWidth + 1`；页面与 `main` 不横向溢出（`expectNoOverflow` 口径，`infra/test/support/ai-interpret-layout.ts:77`）。公司页 ✦ 的 `min-width: 10rem` 与换行规则（`companies.css:63–66`、`:71–73`）不变。
2. **在视口内**：1440 × 900 下 Tab 到银行对账的 ✦ 后，✦ 与理由 `top ≥ 48`、`bottom ≤ innerHeight`（`expectInView` 口径，`ai-interpret-layout.ts:58`）。公司页由浏览器默认滚动到聚焦行，QA q3 顺带记录。
3. **中英、红绿**：u4 四种组合；本步不写颜色值。
4. **答案长度（D990）**：本步不改答案；既有上限测试照旧覆盖两个 scope。
5. **键盘**：被阻断的 ✦ 可 Tab 到达，可访问描述等于可见理由，Enter 与点击被忽略（u3）。有结果时 Esc 收起面板后焦点回到 ✦（既有键盘测试）。
6. **函数与文件长度**：
   - 新函数与改动的函数各 ≤ 80 行，嵌套 ≤ 3 层（D940 的惯例）。`TextbookSampleRow`（今 `:33–105`）改后若超过 80 行，把 ✦ 单元格抽为具名组件。
   - 改动的文件不超过 250 行，或不比改前更长：`textbook-samples.tsx` 今 230 行，`textbook-sample-row.tsx` 173 行，`BankReconciliation.tsx` 143 行。
   - PR 列出改动文件中最长的三个文件与三个函数及其行数。
7. **重复**：
   - r1–r4 的句子只在 `noticeSentence` 一处；
   - 行内提示文字只算一次，供提示与 ✦ 共用；
   - 银行对账照搬 `BadDebtAllowance.tsx` 的 `blockedReason` 结构，不另造写法。
   - PR 正文写明“新增重复 0 处”，并说明 `companies.css` 3 处为何不在本步（见要求 ③）。
8. **命名**：
   - 行属性 `blocked` 改为 `notice`，避免与 `InterpretButton` 的 `blocked`（理由文字）同名异义；
   - 新函数 `noticeSentence`、`blockedReason` 都带一行文档注释说明返回什么。
   - 评审按此三项逐条核对。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1277 | UI-18 第 8 步（S74 ②）：<br>① 银行对账与公司页教学表格的被阻断 ✦ 统一为 `InterpretButton blocked=`。银行对账照 `BadDebtAllowance.tsx` 写法，一种理由；公司页 6 种理由（页面级 r1–r4 取通知句，行内 r5、r6 取提示句）。不传 `ariaLabel`，阻断态 `key` 含 `blocked`，理由文字逐字不变；<br>② 新增 `noticeSentence`，使通知与 ✦ 共用 r1–r4 的句子；行属性 `blocked` 改名为 `notice`。冲突域因此加 `textbook-samples.tsx`，与 S74 其他项不相交；<br>③ 只合并 `bank-reconciliation.css` 的 2 处重复选择器。`companies.css` 3 处守 S74 “② 不改公司页 CSS”，转 S74 Backlog 17（P3）；<br>④ 接受公司页无公司行每行多一个 Tab 停顿（D1110）；<br>⑤ 面板关闭时机与焦点去向不变（改前 / 改后表）；<br>⑥ 独立 QA 需要，限公司页 q1–q4；D1253 ① 往返适用、窄屏不适用；<br>⑦ 首屏 ±0；银行对账只许 ±0 或减少；公司页路由与 chunk ≤ +32 B；<br>⑧ 更正 S74 把 `textbook-sample-row.tsx:166`（“打开”）当作 ✦ 的引用，行内 ✦ 在 `:92`，`disabled` 写在同一行；复算脚本认两种写法 | 界面 | `count-ui18s8.out.txt`；S74 ②、`S74.md:54`；第 7 步 D1272；D1110、D1231、D1253、D1273 ⑩、D940 |
