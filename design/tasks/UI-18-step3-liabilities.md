# UI-18 第 3 步：“负债”子组 ✦ 入口一致化

- 来源：[S70 增补二](S70.md#增补二d1250)（D1250）；设计决定 D1252（PO 决定范围，TL 预留决定号）。与 [FAMA-63 FA-32 外币报表折算](FAMA-63-fx-statement-translation.md)（D1251）并行，冲突域见下文。
- 基线：main `0f890d2`（`0f890d2290778b2ec110bd04ca5859c3228de45e`）。凡描述现有代码的句子都附 `0f890d2` 上核对过的 `path:line`（规则 18）。**开工与 rebase 时在实际 base 上重核**；不符时停下报 PO。
- 开工前 PR 正文第一行写“任务书：`design/tasks/UI-18-step3-liabilities.md` @ `<main 上的提交>`”（规则 22）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 ②③④、D1230 与 D1231（重复选择器按完整选择器统计，评审复算）。
- 本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 只改界面结构：不加迁移，不改契约、文案键、解读范围与计算。独立 QA：**不需要**（理由见“验收”）。
- **结构照 UI-18 第 2 步**（[任务书](UI-18-step2-financial-instruments.md)，D1234，#1057）；第 2 步又沿用第 1 步（[S69 UI-18 任务书](S69.md#ui-18-任务书)，D1226）。下文只写本步的页面、行号、数字与不同之处；没有写到的做法、措辞与验收口径一律同第 2 步。

## 来由

第 2 步（#1057，合并提交 `711b765`）把“金融工具”7 页的被阻断 ✦ 统一为 `InterpretButton blocked=`，并清掉 5 个 CSS 文件 6 处重复的完整选择器；bundle 17 项全部减少，零打回。[S70 Backlog](S70.md) 把“负债”6 页记为“以后”（`design/tasks/S70.md:48`），本步接上。

在 `0f890d2` 上逐页核对后，与第 2 步有两处不同：

- **只有 2 页还是手写 ✦**：租赁负债与利润分配。另外 4 页（预计负债、每股收益、股份支付、债务重组）在建页时就按 FAMA-42 的写法用了 `blocked=`。
- **6 个 CSS 文件都有重复选择器**，共 11 处，比第 2 步多。

## 范围

### 页面：“负债”子组（`packages/web/src/app/navigation.ts:97–107`）

`navigation.ts:98` 是子组标题 `shell.nav.liabilities`，`:100–105` 是 6 个链接。本步不改 `navigation.ts`。路径都相对 `packages/web/src/`。

| 路由（`navigation.ts`；`app/routes.ts`） | 页面文件（行数） | CSS（行数；页面导入行） | ✦ 现状（`0f890d2`） | 要求 ① | 要求 ② |
| --- | --- | --- | --- | --- | --- |
| `/lease-liability`（`:100`；`:52`） | `lease/LeaseLiability.tsx`（117） | `lease/lease-liability.css`（100；`:12`） | 手写：`<button` `:76`、`disabled` `:79`、`aria-describedby` `:80` | **改** | **改** |
| `/provisions`（`:101`；`:68`） | `provisions/Provisions.tsx`（134） | `provisions/provisions.css`（91；`:15`） | 已用 `blocked=`（`:120`） | 不改 | **改** |
| `/profit-appropriation`（`:102`；`:48`） | `equity/ProfitAppropriation.tsx`（120） | `equity/profit-appropriation.css`（96；`:18`） | 手写：`<button` `:81`、`disabled` `:84`、`aria-describedby` `:85` | **改** | **改** |
| `/earnings-per-share`（`:103`；`:61`） | `earnings/EarningsPerShare.tsx`（135） | `earnings/earnings-per-share.css`（110；`:19`） | 已用 `blocked=`（`:123`） | 不改 | **改** |
| `/share-based-payment`（`:104`；`:78`） | `share-based-payment/ShareBasedPayment.tsx`（144） | `share-based-payment/share-based-payment.css`（94；`:22`） | 已用 `blocked=`（`:125`） | 不改 | **改** |
| `/debt-restructuring`（`:105`；`:79`） | `debt-restructuring/DebtRestructuring.tsx`（132） | `debt-restructuring/debt-restructuring.css`（109；`:19`） | 已用 `blocked=`（`:118`） | 不改 | **改** |

页面组件都经 `app/lazy-pages.ts` 懒加载（`:117`、`:140`、`:111`、`:137`、`:155`、`:156`，顺序同上表）；每个 CSS 只被它自己的页面导入。

### 范围收窄：要求 ① 只改 2 页

- **已用 `blocked=` 的 4 页**：都有具名的 `blockedReason(state, panel, opened, t)`（`Provisions.tsx:55–64`、`EarningsPerShare.tsx:58–67`、`ShareBasedPayment.tsx:60–69`、`DebtRestructuring.tsx:53–62`），并传了 `ariaLabel`（`:117`、`:120`、`:122`、`:115`），理由写在无 `id` 的 `<p className="*-note">` 里（`:123`、`:126`、`:128`、`:121`）。这是 FAMA-42 的写法，与第 1、2 步的写法不同（第 2 步明确“不传 `ariaLabel`”）。本步**不改**这 4 页的 tsx：去掉 `ariaLabel` 会改变可访问名，并波及它们的 races / state 测试，超出“只改结构”的范围。它们只做要求 ②。
- **债务重组**是 FAMA-59（D1225）新建的页面，结构与另外 3 页相同，同样只做要求 ②。
- 子组件中其他按钮的 `disabled=`（`earnings/earnings-per-share-inputs.tsx:106`、`provisions/provisions-outcomes.tsx:59`、`:121`）是增删行按钮，不是 ✦，不改。

### 两页的阻断理由与面板关闭

两页的 `ExplainButton` 结构与第 2 步改前相同：`if (state.result)` 时返回 `InterpretButton`，`key` 为 `` `${company} ${JSON.stringify(state.inputs)}` ``，`target.scope.inputs` 为 `{ ...state.inputs }`；否则返回手写按钮与理由 `<span>`。两页都只有**单一条件**。

| 页面 | `ExplainButton`（文档注释） | `if` / 有结果时的 `key` / `scope` / `label` | 理由 `<span id>`（`className`） | 何时没有结果（钩子） | 可见理由文字（中 / 英键所在行） | 调用点 |
| --- | --- | --- | --- | --- | --- | --- |
| LeaseLiability | `:48–89`（`:47`） | `:60` / `:63` / `:67` / `:71` | `lease-liability-blocked` `:84–86`（`lease-liability-note`） | `lease/use-lease-liability.ts:73`（只有计算 `ok` 时有结果） | `leaseLiability.incomplete` + 空格 + `leaseLiability.explainBlocked`（`lease/lease-liability-labels.ts:38`、`:40`；`-labels-en.ts:38`、`:40`） | `:102` |
| ProfitAppropriation | `:53–94`（`:52`） | `:65` / `:68` / `:72` / `:76` | `appropriation-blocked` `:89–91`（`appropriation-note`） | `equity/use-profit-appropriation.ts:60`（只有 `status === "value"` 时有结果） | `appropriation.incomplete` + 空格 + `appropriation.explainBlocked`（`equity/profit-appropriation-labels.ts:50`、`:52`；`-labels-en.ts:45`、`:47`） | `:107` |

- 利润分配在字段有误时也显示“未填完”这一条理由（`ProfitAppropriation.tsx:90`），本步不加分支，原样保留。
- 两页开头有导入顺序的注释（`LeaseLiability.tsx:2–3` 对齐 EquityMethod，`ProfitAppropriation.tsx:2–3` 对齐 KeepOrDrop）。本步不调整导入，`InterpretButton` 已在 `:1` 导入。

### CSS：6 个文件 11 处，全部要改；第 2 步的 11 个文件只复核

按**完整选择器**统计（D1231），口径同第 2 步：选择器列表按逗号拆开，后代、子代组合原样计入，`@media` 内与顶层的同一选择器不算重复。复算见下节。行号是**该选择器本身所在的行**（第 2 步的脚本报列表起始行，本步的脚本改为报选择器所在行）。

| CSS 文件（行数） | 重复（`0f890d2`） | 本步 |
| --- | --- | --- |
| `lease/lease-liability.css`（100） | 1：`.lease-liability-timing` `:30`（列表 `:29–30`）、`:35` | **改** |
| `provisions/provisions.css`（91） | 2：`.prov-note` `:17`（列表 `:15–18`）、`:21`；`.prov-tier` `:18`（同一列表）、`:69` | **改** |
| `equity/profit-appropriation.css`（96） | 2：`.appropriation-basis` `:50`（列表 `:49–50`）、`:73`（列表 `:73–74`）；`.appropriation-flag` `:74`（同一列表）、`:80` | **改** |
| `earnings/earnings-per-share.css`（110） | 2：`.eps-note` `:17`（列表 `:15–17`）、`:20`；`.eps-row-actions` `:46`（列表 `:45–46`）、`:49` | **改** |
| `share-based-payment/share-based-payment.css`（94） | 2：`.sbp-note` `:16`（列表 `:14–16`）、`:19`；`.sbp .sbp-emphasis` `:79`（列表 `:78–79`）、`:82`（列表 `:82–83`） | **改** |
| `debt-restructuring/debt-restructuring.css`（109） | 2：`.dr-note` `:17`（列表 `:15–17`）、`:20`；`.dr .dr-emphasis` `:94`（列表 `:93–94`）、`:97`（列表 `:97–98`） | **改** |
| 第 2 步的 11 个文件（`financial-instruments/` 5 个、`equity-method.css`、`consolidation.css`、4 个“资产”页面） | 0 | 只复核（回归，不改） |

`earnings-per-share.css` 中 `.eps-row` 顶层（`:29`）与 `@media` 内的同名选择器不算重复。

## 复算（D1231）

脚本已提交在任务书旁：[`UI-18-step3-evidence/count-ui18s3.py`](UI-18-step3-evidence/count-ui18s3.py)，`0f890d2` 上的完整输出见 [`count-ui18s3.out.txt`](UI-18-step3-evidence/count-ui18s3.out.txt)。脚本只用 `git show` / `git grep` 读指定提交，与工作区无关。它输出 A（6 页的 `disabled`、`blocked=`、`aria-describedby="*-blocked"`）、B（全仓）、C（测试中含 `disabled` 的行）、D1（本步 6 个 CSS）、D2（第 2 步 11 个 CSS 回归）五节；D1 或 D2 有重复时退出码为 1。

```powershell
$env:PYTHONIOENCODING = 'utf-8'
python design/tasks/UI-18-step3-evidence/count-ui18s3.py 0f890d2
```

`0f890d2` 上的输出节选（退出码 1）：

```text
A. page files: hand-written disabled / blocked= / aria-describedby=*-blocked
  /lease-liability       lease/LeaseLiability.tsx                      disabled 1 (:79)  blocked= 0 (-)  describedby 1 (:80)
  /provisions            provisions/Provisions.tsx                     disabled 0 (-)  blocked= 1 (:120)  describedby 0 (-)
  /profit-appropriation  equity/ProfitAppropriation.tsx                disabled 1 (:84)  blocked= 0 (-)  describedby 1 (:85)
  /earnings-per-share    earnings/EarningsPerShare.tsx                 disabled 0 (-)  blocked= 1 (:123)  describedby 0 (-)
  /share-based-payment   share-based-payment/ShareBasedPayment.tsx     disabled 0 (-)  blocked= 1 (:125)  describedby 0 (-)
  /debt-restructuring    debt-restructuring/DebtRestructuring.tsx      disabled 0 (-)  blocked= 1 (:118)  describedby 0 (-)
B. packages/web/src
  blocked= 39 lines / 38 files; hand-written disabled 18 lines
D1. this step's six CSS files
  ...
  TOTAL duplicate selectors: 11 in 6 files
D2. step 2's eleven CSS files (regression)
  ...
  TOTAL duplicate selectors: 0 in 11 files
```

评审在最终 head 上运行同一命令（`<head SHA>` 代替 `0f890d2`），期望：A 节 6 行都是 `disabled 0`、`blocked= 1`、`describedby 0`；D1 为 `TOTAL duplicate selectors: 0 in 6 files`；D2 仍为 `0 in 11 files`；退出码 0。脚本本身是本步的证据，不在 PR 中修改。

## 要求

### ① 被阻断的 ✦ 统一为 `InterpretButton blocked=`（2 个页面）

做法、行为变化与“保持不变”各条同第 2 步要求 ①，不再重复。本步的参照实现换成第 2 步的结果 `financial-instruments/DebtInvestment.tsx`（`0f890d2`）：`blockedReason` 文档注释 `:46`、函数 `:47–51`；`ExplainButton` 文档注释 `:53–56`、函数 `:57–91`；`const blocked` `:69`；阻断态 `key` `:73`（`` `${company} ${blocked ? "blocked" : JSON.stringify(state.inputs)}` ``）；`blocked={blocked}` `:82`；理由 `<span>` 只在阻断时渲染 `:84–88`。

本步的具体要求：

- `InterpretButton` 的行为依据不变：`ai-interpret/interpret-button.tsx:13–14`（D1110），`aria-disabled` `:49`、理由 `title` `:50`，点击 `:51–55` 直接返回；多出 `aria-expanded`（`:47`）与类 `ai-interpret-open`（`:46`）。两页的 CSS 中没有 `.ai-interpret-open` 规则（u2 复核）。阻断态不再匹配 `.btn:disabled`（`theme/components.css:132–138`），悬停底色随 `.btn-secondary:hover:not(:disabled)`（`:105–108`）；这是第 1、2 步已接受的同一变化，u4 截图记录。
- **不传 `ariaLabel`**（`interpret-button.tsx:48`），可访问名保持 `✦ ` + 原 label（`:57`）。这与已用 `blocked=` 的 4 页不同，是有意的：本步与第 1、2 步统一，不与 FAMA-42 的写法统一。
- 每页一个具名的 `blockedReason`，返回 `string | undefined`，有结果时为 `undefined`；用模板字符串拼出与改前逐字相同的文字（中、英各一，含中间的空格）。
- 理由 `<span>` 的 `id`（`lease-liability-blocked`、`appropriation-blocked`）与 `className` 不变；有结果时的 `key`、`target`、`label` 不变；阻断态 `key` 含 `"blocked"`，使输入失效时已打开的面板随旧实例卸载。
- 去掉手写 `<button disabled>` 及其 `aria-describedby`；不改 `ai-interpret/**`。
- `ExplainButton` 的文档注释（`LeaseLiability.tsx:47`、`ProfitAppropriation.tsx:52`）改为说明阻断与 `key` 的作用，参照 `DebtInvestment.tsx:53–56`。

**改后数字**（u1）：

| 范围 | 命令 | 历史 | `0f890d2` | 本步后（期望） |
| --- | --- | --- | --- | --- |
| 两页手写 `disabled` | `git --no-pager grep -n -E "^ *disabled$" <commit> -- packages/web/src/lease/LeaseLiability.tsx packages/web/src/equity/ProfitAppropriation.tsx` | — | 2（`:79`、`:84`） | **0** |
| 6 页 `blocked=`（**验收口径**） | `git --no-pager grep -c -e "blocked=" <commit> -- <6 个页面文件>` | — | 租赁 0、预计负债 1、利润分配 0、每股收益 1、股份支付 1、债务重组 1 | **每页 1**（租赁、利润分配 0 → 1，其余 1 → 1） |
| 6 页的 `aria-describedby`（只有两页的 ✦ 有） | `git --no-pager grep -n -e "aria-describedby" <commit> -- <6 个页面文件>` | — | 2（`:80`、`:85`） | **0** |
| 全仓 `blocked=`（只作参考） | `git --no-pager grep -n -e "blocked=" <commit> -- packages/web/src` | `8a033be` 29 / 28；`711b765^` 30 / 29；第 2 步后（`711b765`）37 / 36 | 39 行 / 38 个文件（其间 FAMA-61、FAMA-62 各 +1） | 41 / 40（若其间无其他合并） |
| 全仓手写 `disabled`（只作参考） | `git --no-pager grep -n -E "^ *disabled$" <commit> -- packages/web/src` | 第 2 步前 25 | 18 | 16 |

验收以“6 页每页 1”与“两页 0”为准。开工时在实际 base 上重算全仓数字并写进 PR 正文；FAMA-63（D1251）若先合并，新页面多半会多出一处 `blocked=`，两页以外的增量来自已合并的其他 PR，不算本步范围外改动。

### ② 合并重复的完整选择器（6 个文件 11 处）

规则同第 2 步要求 ②：合并后每个属性的最终取值与原来相同；1180 px 与 390 px 下计算样式不变（u2）；不改类名，不引入共用类或新文件，注释可随规则移动但不改含义。逐处做法：

| 文件 | 现状（`0f890d2`） | 合并做法 | 为什么计算样式不变 |
| --- | --- | --- | --- |
| `lease-liability.css` | `.lease-liability-field, .lease-liability-timing { display: grid; gap; align-content }` `:29–34`；`.lease-liability-timing { margin; padding; border; min-inline-size }` `:35–40` | 列表只留 `.lease-liability-field`；三条属性并入 `:35` 段 | 两段相邻、属性不相交、特异性相同。元素是 `lease/lease-liability-field.tsx:66` 的 `<fieldset>` |
| `provisions.css` | `.prov h3, .prov h4, .prov-note, .prov-tier { margin: 0 }` `:15–20`；`.prov-note { color }` `:21–23` | 列表去掉 `.prov-note`；`margin: 0` 并入 `:21` 段 | 相邻、不相交。元素是 `<p>`：`Provisions.tsx:123`、`:124`，`provisions/provisions-inputs.tsx:69`、`:86`，`provisions/provisions-result.tsx:89` |
| `provisions.css` | 同一列表中的 `.prov-tier`（`:18`）；`.prov-tier { font-weight: 600 }` `:69–71` | 列表去掉 `.prov-tier`；`margin: 0` 并入 `:69` 段（**后一位置**） | 不相邻，但 `:21–68` 之间没有其他规则以同等或更高特异性设置该元素的 `margin`（`:54` 的 `margin` 属于 `.prov .ui-error-text`，不匹配）。元素是 `provisions-result.tsx:99` 的 `<p className="prov-tier prov-tier-${tier}">` |
| `profit-appropriation.css` | `.appropriation-hint, .appropriation-basis { font-size: xs }` `:49–52`；`.appropriation-basis, .appropriation-flag { display; max-inline-size; font-weight: 400; white-space }` `:73–79`；`.appropriation-flag { font-size: xs }` `:80–82` | `:49` 列表只留 `.appropriation-hint`；`font-size: var(--text-xs)` 并入 `:73` 段；删去 `:80` 段 | 并入后两个类都在 `:73` 段得到 `xs`，与原来相同。`:50–72` 之间设置 `font-size` 的只有 `.appropriation .ui-error-text`（`:53–57`），不匹配这两个元素；`.appropriation-note`（`:18–21`）不设 `font-size`。元素：`equity/profit-appropriation-result.tsx:72`（`appropriation-note appropriation-basis`）、`:79`（`appropriation-flag`）；`.appropriation-hint` 的元素在 `equity/profit-appropriation-inputs.tsx:70`，不受影响 |
| `earnings-per-share.css` | `.eps h3, .eps h4, .eps-note { margin: 0 }` `:15–19`；`.eps-note { color }` `:20–22` | 同 `.prov-note` | 同 `.prov-note` |
| `earnings-per-share.css` | `.eps-row-issue, .eps-row-actions { grid-column: 1 / -1 }` `:45–48`；`.eps-row-actions { display: flex; … }` `:49–53` | 列表只留 `.eps-row-issue`；`grid-column` 并入 `:49` 段 | 相邻、不相交。元素是 `earnings/earnings-per-share-inputs.tsx:80`、`:102` 的 `<div>` |
| `share-based-payment.css` | `.sbp h3, .sbp h4, .sbp-note { margin: 0 }` `:14–18`；`.sbp-note { color }` `:19–21` | 同 `.prov-note` | 同 `.prov-note` |
| `share-based-payment.css` | 注释 `:77`；`.sbp .sbp-reversal, .sbp .sbp-emphasis { color: primary }` `:78–81`；`.sbp .sbp-emphasis, .sbp-stale { font-weight: 600 }` `:82–85` | 拆成三段，顺序为 `.sbp .sbp-reversal { color }`、`.sbp .sbp-emphasis { color; font-weight: 600 }`、`.sbp-stale { font-weight: 600 }`；注释留在第一段之前 | 相邻、不相交，每个选择器的属性与相对顺序不变。元素是 `share-based-payment/share-based-payment-result.tsx:114`（`sbp-note sbp-emphasis`）；`.sbp .sbp-emphasis`（0,2,0）的 `color` 仍高于 `.sbp-note`（0,1,0） |
| `debt-restructuring.css` | `.dr h3, .dr h4, .dr-note { margin: 0 }` `:15–19`；`.dr-note { color }` `:20–22` | 同 `.prov-note` | 同 `.prov-note` |
| `debt-restructuring.css` | 注释 `:92`；`.dr .dr-loss, .dr .dr-emphasis` `:93–96`；`.dr .dr-emphasis, .dr-stale` `:97–100` | 同 `share-based-payment.css` 的拆法 | 同上。元素是 `debt-restructuring/debt-restructuring-result.tsx:117`（`dr-note dr-emphasis`） |

- 被匹配的元素都在各页的子组件中，本步不改这些组件。
- 体积：用仓库已安装的 `lightningcss`（1.33.0，Vite 8 的默认 CSS 压缩器）在本地按上表合并后压缩，6 个文件压缩后的 gzip-9 字节（顺序同上表）分别为 538 → 537、488 → 486、540 → 534、543 → 541、476 → 476、536 → 531，均不增加。这只是写任务书时的模拟，以 u5 的实测为准。

**不在本步**：

- 已用 `blocked=` 的 4 页的 tsx：`ariaLabel`、无 `id` 的理由 `<p>`、`blockedReason` 的分支都不改；
- 其他页面族：“收入与税”3 页、管理会计页面中的手写 `disabled`（`0f890d2` 上全仓 18 行，本步后 16 行）；
- 6 个 CSS 文件以外的重复选择器，跨页面共用的 CSS 类；
- `ai-interpret/**`、`app/navigation.ts`、`app/lazy-pages.ts`、`app/routes.ts`、`ui/labels.ts`；
- 各页的隐私说明与重复的 h3。

## 测试

改写下列断言，口径同第 2 步：原为 `true` 的改为断言 `aria-disabled` 为 `"true"`，原为 `false` 的改为断言 `aria-disabled` 为 `null`（原断言改后会变成空断言，也必须改）。测试路径相对 `packages/web/test/`。

**复算命令**（`0f890d2` 上 **8 行，4 个文件**）：

```powershell
git --no-pager grep -n -e disabled 0f890d2 -- "packages/web/test/lease-liability*" "packages/web/test/profit-appropriation*"
```

| 测试文件（行数） | 必须改的行（`false` 已标注，其余为 `true`） |
| --- | --- |
| `lease-liability-keys.test.tsx`（135） | `:133` |
| `lease-liability.test.tsx`（182） | `:110`（false）、`:166` |
| `profit-appropriation-keys.test.tsx`（92） | `:86`（false）、`:90` |
| `profit-appropriation.test.tsx`（211） | `:124`（false）、`:179`、`:195` |

另外**必须改 1 行**（不含 `disabled`）：`profit-appropriation.test.tsx:180` 断言 ✦ 的 `aria-describedby` 为 `"appropriation-blocked"`。改后按钮没有 `aria-describedby`，原断言会失败；改为按 ARIA 计算描述，如 `getByRole("button", { name, description })`，或调用共用的 `expectBlockedAndDescribed`。这是第 2 步没有遇到的情况（第 2 步的测试中没有断言 ✦ 的 `aria-describedby`）。

合计 9 行。开工时在实际 base 上用同一命令重数（另加 `git --no-pager grep -n -e "-blocked" <base> -- <同上两个 glob>`，`0f890d2` 上 3 行：`lease-liability-keys.test.tsx:90`、`lease-liability.test.tsx:167`、`profit-appropriation.test.tsx:180`），不符时停下报 PO。

**另外 4 页的测试不改**：它们已断言 `aria-disabled`（复算脚本 C 节：预计负债 19 行、每股收益 17 行、股份支付 6 行、债务重组 6 行含 `disabled`，其中 ✦ 都用 `getAttribute("aria-disabled")`，其余是输入框或增删行按钮）。

**不改的相关断言**（列出以免误改）：

- 按 `id` 读理由文字：`lease-liability-keys.test.tsx:90–92`、`lease-liability.test.tsx:167–169`。
- `explain` 辅助函数按可访问名查找按钮，可访问名不变：`lease-liability-support.ts:34–35`、`profit-appropriation-support.ts:18–19`。
- 阻断态之后再 Tab 的用例须在改后仍通过：`lease-liability-keys.test.tsx:86`（`tabToField`）与 `:93`（`tabTo`）；`tabToElement`（`lease-liability-support.ts:22–25`）与 `tabTo`（`bank-reconciliation-support.ts:34–40`）都最多循环 400 次，阻断态 ✦ 多出的一个 Tab 停靠点不影响它们。

**新增组件测试**（每页一组，共 2 组，中英两种语言，用 `describe.each`，同第 2 步）：

- 直接复用共用支撑 `asset-interpret-blocked-support.ts`：`expectBlockedAndDescribed`（`:25–32`）、`expectActivationIgnored`（`:39–45`）、`expectPanelClosesWhenBlocked`（`:48–56`）。它们按 `reasonId` 工作，两页的理由都有 `id`，**不需要追加**。
- 被阻断时 Tab 能到达 ✦，按 ARIA 计算的描述等于可见理由；Enter 与点击都不打开面板（看 `aria-expanded`）；面板打开后让输入失效，面板关闭。
- 单一条件，每页覆盖“未填完”一种；利润分配另加一例“字段有误”（例如超出上限），断言理由文字仍是“未填完”那一条，以锁定现有行为。
- 放进现有的 `lease-liability-keys.test.tsx` 与 `profit-appropriation-keys.test.tsx`，不新增测试文件。

**GUI 走查**：FA-10、FA-14 教材走查在有结果时经 `interpretStatements`（`packages/infra/test/support/textbook-walkthrough-keys.ts:93`）打开 ✦（`textbook-walkthrough-fa10.ts:42`、`textbook-walkthrough-fa14.ts:42`，同一目录），不读 `disabled`，预期不改，只在 CI 跑。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| u1 | “改后数字”表前三行在最终 head 上成立：两页手写 `disabled` 为 0（`0f890d2` 上 `LeaseLiability.tsx:79`、`ProfitAppropriation.tsx:84`）；6 个页面文件 `blocked=` 每个为 1；6 个页面文件中 `aria-describedby` 为 0；复算脚本 A 节与之一致 | PR 正文贴命令与输出 |
| u2 | 复算脚本在最终 head 上 D1 为 `0 in 6 files`、D2 为 `0 in 11 files`、退出码 0；6 个页面在 1180 px 与 390 px 下各取标题区、可用态的 ✦、理由文字、提示、输入区（含租赁的付款时点 `<fieldset>`、每股收益的行操作区）、结果表（含被强调的数字与预计负债的档位行）的计算样式，改前改后逐项相同；两页阻断态 ✦ 的外观变化是有意的，不计入比对、由 u4 记录；其余不同处逐项列出并说明 | PR 正文贴脚本输出与比对结果 |
| u3 | 租赁负债、利润分配两页中英两种语言下：被阻断的 ✦ 可用 Tab 聚焦，可访问描述等于可见理由，理由文字可见；Enter / 点击不打开面板；输入失效时已打开的面板关闭。另外 4 页的现有 ✦ 测试不改且通过 | 组件测试 |
| u4 | 6 个页面在 390 px 与 1180 px 下截图，阻断态与可用态各一组，红绿主题各一次；不横向溢出 | PR 截图 |
| u5 | bundle：首屏 ±0；6 个页面的 CSS 与两页的路由、chunk 只许减少或 ±0；其余（含另外 4 页的 JS）±0。按下节的 `budgets` 运行 `Bundle measure` 工作流，作业成功 | run 链接与工件 |
| u6 | 请求评审前，最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| u7 | DoD 逐条勾选，不适用的写明理由；请求合并前 PR 正文的勾选与评审状态与实际一致（D1230） | PR 正文 |

**独立 QA 不需要的理由**（同第 2 步，同 D1226 ⑤）：

- 只改 2 个按钮的阻断写法与 6 个 CSS 文件的结构，计算、文案、数据与解读范围都不变；
- 新行为由 u3 的组件测试覆盖（只验证可访问描述，不声称读屏实际播报），视觉由 u2 两种宽度的计算样式比对与 u4 的截图覆盖；
- 评审逐项核对 u1–u5，并按 D1231 自行运行复算脚本。

## 首屏与 bundle

| 项 | 预算 |
| --- | --- |
| 首屏 | **±0** |
| 租赁负债、利润分配的路由与 chunk | 只许减少或 ±0 |
| 6 个页面的 CSS | 只许减少或 ±0 |
| 其余（含预计负债、每股收益、股份支付、债务重组的路由与 chunk） | ±0 |

与第 2 步不同，OPS-03（D1239）已合并：`Bundle measure` 工作流接受可选输入 `budgets`（`.github/workflows/bundle-measure.yml:17`，经 `env:` 读入 `:37`，作为 `--budget-input` 交给脚本 `:73`）；带预算时脚本退出 1 即作业失败（`scripts/measure/README.md:65–73`）。语法见 `scripts/measure/README.md:75–85`：`+N` 表示最多增加 N、减少不限；未列出的项一律须 ±0；写了不存在的键是用法错误（退出码 2）。CSS 文件按 `--chunk` 计，键是屏蔽哈希后的 `assets/<页面组件名>.css`。

本步的 `budgets`（整串原样填入）：

```text
--first-screen 0 --route src/lease/LeaseLiability.tsx=+0 --chunk src/lease/LeaseLiability.tsx=+0 --route src/equity/ProfitAppropriation.tsx=+0 --chunk src/equity/ProfitAppropriation.tsx=+0 --chunk assets/LeaseLiability.css=+0 --chunk assets/Provisions.css=+0 --chunk assets/ProfitAppropriation.css=+0 --chunk assets/EarningsPerShare.css=+0 --chunk assets/ShareBasedPayment.css=+0 --chunk assets/DebtRestructuring.css=+0
```

```powershell
gh workflow run bundle-measure.yml --ref main -f base=<合并基> -f head=refs/pull/<PR 号>/head `
  -f budgets="<上面整串>"
gh run list --workflow bundle-measure.yml --limit 1
```

- 另外 4 页的路由与 chunk 不列，按 ±0 判定：它们的 tsx 不改，只有 CSS 变化，而 CSS 不计入路由字节。
- 键名先在 base 的报告里核对（尤其 4 个 CSS 键；`assets/LeaseLiability.css`、`assets/ProfitAppropriation.css` 的命名已在本地旧构建的 manifest 中见到）。键名不符时只改键名，不改限额。
- 某项写了 `+0` 却实际 ±0 不算问题；任何一项增加：停下报 PO 与 TL，不自行放宽。
- PR 正文附 run 链接、作业摘要中的 `budgets:` 行与 `RESULT` 行，以及工件中涉及项的原始数据。

## 可读性

对照路线图 §5 ①–⑥，同第 2 步：

- ① 文件大小：6 个页面文件 ≤ 144 行，6 个 CSS ≤ 110 行，4 个测试文件 ≤ 211 行（另有 `lease-liability-support.ts` 94 行、`profit-appropriation-support.ts` 76 行、`asset-interpret-blocked-support.ts` 56 行，不改）；新增测试后 `*-keys` 文件仍须远低于热点（> 800 行）。
- ② 函数：改后两页的 `ExplainButton` 只剩一个分支；理由由具名的 `blockedReason` 给出。具名函数各 ≤ 80 行、嵌套 ≤ 3（D940）。
- ③ 重复：不为 2 页抽共用组件，也不为 6 个 CSS 抽共用类。
- ④ 命名：理由函数统一叫 `blockedReason`，阻断态 `key` 统一含 `"blocked"`。
- ⑤ 注释：`ExplainButton` 的文档注释改为说明阻断与 `key` 的作用；CSS 中拆开的规则保留原注释。
- ⑥ PR 列出改动最大的三个文件。

## 冲突域

- **与 FAMA-63 并行，文件不相交。** FAMA-63（D1251）新建外币报表折算页面；按 S70 增补二，它改新页面目录、教材共用面与解读登记（只追加）、`app/navigation.ts` 一行，以及 `scripts/test-shard-weights.json` 中它新文件的键，通常还有 `app/lazy-pages.ts`、`app/routes.ts`、`ui/labels.ts` 等共用登记。本步一律不改这些文件（权重文件见下一条）。
- **唯一可能共用的文件是 `scripts/test-shard-weights.json`**，按键划分：本步只在确需时改本步改动的测试文件的键（`:449` `profit-appropriation-keys`、`:450` `profit-appropriation`、`:455` `lease-liability-keys`、`:456` `lease-liability`，`0f890d2` 上各为 6000），FAMA-63 只加它自己的新键。本步不新增测试文件，因此预期不改该文件。rebase 时重核行号。
- **独占**：
  - 2 个页面文件：`lease/LeaseLiability.tsx`、`equity/ProfitAppropriation.tsx`；
  - 6 个 CSS（见“范围”）；
  - 4 个测试文件（见“测试”）；
  - `asset-interpret-blocked-support.ts` 只在确需时追加辅助函数，不改现有函数（预期不改）。
- **不改**：
  - 另外 4 页的 tsx 与它们的测试；
  - 6 页的 labels、inputs、result 子组件与 `use-*.ts` 钩子（确需改动时先报 PO）；
  - `app/navigation.ts`、`app/lazy-pages.ts`、`app/routes.ts`、`ui/labels.ts`、`ai-interpret/**`；
  - 第 2 步的 11 个 CSS 文件；
  - `docs/demo/**`、`docs/release/**`。

## 与 Demo 的隔离

同第 2 步：不使用端口 4173、4392、4393，不碰 Demo 的进程与数据目录；Demo 窗口内不在本地跑任何 Vitest（规则 16）。

- v0.45.0 候选的捕获脚本在有结果时点击 FA-10 的 ✦（`docs/demo/v0.45.0/scripts/capture-v0.45.0.mjs:883–891`），FA-14 经 `calculatorInterpret`（`:1450–1452`）同样在有结果时打开；本步不改有结果时的按钮。若候选树变化，由版本会话按 [Demo 模板要求 30](../../docs/demo/TEMPLATE.md) 静态清扫（D1223 ①）。
- 用户文档没有提到被阻断的 ✦，不需要改。

## 防止打回

同第 2 步的表，只有下列几行的写法不同；其余各行（无后台写、无迁移、不改写操作、不改金额、不改命令或读取等）照第 2 步写“不适用”。

| 改进 | 本步 |
| --- | --- |
| 让结果过时的入口逐个列出 | 适用：两页输入失效时面板关闭（u3）；单一条件，无多分支 |
| 重复选择器按完整选择器统计，评审复算（D1231） | 适用：复算脚本随任务书提交（u1、u2） |
| bundle 预算由工作流判定（D1239） | 适用：按“首屏与 bundle”的 `budgets` 运行（u5） |
| 请求评审前 exact head 的 CI 与 Full 全绿（D1223 ④） | 适用（u6） |
| 合并前 PR 正文与实际回执一致（D1230） | 适用（u7） |
| 合并 head 有 QA 结论 | 不需要 QA，写明 |

## 决定

| 编号 | 决定 | 类型 | 依据 |
| --- | --- | --- | --- |
| D1252 | UI-18 第 3 步的范围（PO 决定，TL 预留决定号）：<br>① **页面族**：“财务会计专题”的“负债”子组 6 个页面（`navigation.ts:97–107`，`0f890d2`）；<br>② **被阻断的 ✦**：只有租赁负债、利润分配两页仍是手写 `<button disabled>`，改为 `InterpretButton blocked=`，手写 2 → 0，6 页 `blocked=` 每页 1；理由文字与 `id` 不变；阻断态 `key` 含 `"blocked"`；不传 `ariaLabel`，不改 `ai-interpret/**`；已按 FAMA-42 写法用 `blocked=` 的另外 4 页（含 FAMA-59 的债务重组）不改 tsx；<br>③ **CSS 完整选择器**：6 个 CSS 文件 11 处重复全部合并，第 2 步的 11 个文件复核为 0；复算脚本随任务书提交，评审复算；1180 / 390 px 计算样式不变；<br>④ **预算**：首屏 ±0，两页的路由与 chunk、6 页的 CSS 只许减少或 ±0，其余 ±0，用工作流的 `budgets` 判定；<br>⑤ **并行**：与 FAMA-63 并行，文件不相交，`test-shard-weights.json` 按键划分；<br>⑥ **QA 与范围**：不需要独立 QA；无迁移；“收入与税”与管理会计页面、FAMA-42 写法的统一不在本步 | 设计 | [S70 增补二](S70.md#增补二d1250)；D1234；D1226；D1231；D1239；D1110 |
