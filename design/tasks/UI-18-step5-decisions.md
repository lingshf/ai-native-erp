# UI-18 第 5 步：“决策”子组 ✦ 入口一致化

- 来源：[S72](S72.md) 有序 Backlog ②（D1260 ①）；设计决定 D1262（PO 提议，TL 授权决定号）。冲突域见 S72。
- 基线：main `c62ed8e`（`c62ed8ef77764b09a56f3a7eb1c66a758604a018`）。凡描述现有代码的句子都附 `c62ed8e` 上核对过的 `path:line`（规则 18）。**开工与 rebase 时在实际 base 上重核**；不符时停下报 PO。
- 开工前 PR 正文第一行写“任务书：`design/tasks/UI-18-step5-decisions.md` @ `<main 上的提交>`”（规则 22）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 ②③④、D1230、D1231（重复选择器按完整选择器统计，评审复算）与 D1253 ①（适用项见“真实 Chrome 自查”）。
- 本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 只改界面结构：不加迁移，不改契约、文案键、解读范围与计算。独立 QA：**不需要**（理由同第 4 步：行为由组件测试与评审复算覆盖，D1226 ⑤）。
- **结构照 UI-18 第 4 步**（[任务书](UI-18-step4-revenue-tax.md)，D1259，#1077）。下文只写本步的页面、行号、数字与不同之处；没有写到的做法、措辞与验收口径一律同第 4 步。

## 来由

第 4 步（#1077，合并提交 `a791cce`）把“收入与税”子组手写的 2 页 ✦ 改为 `InterpretButton blocked=`，并合并 2 处重复的完整选择器。[S71 Backlog](S71.md) 记下的“以后”项是管理会计页面与银行对账中的手写 `disabled`（`design/tasks/S71.md:47`）。S72 先做管理会计中页面最多、结构最整齐的“决策”子组。

在 `c62ed8e` 上逐页核对后，与第 4 步的不同：

- **4 页结构完全相同**：`ExplainButton` 只有“有结果 / 无结果”一个条件，理由都是 `incomplete` + 空格 + `explainBlocked`，相当于第 4 步的坏账准备，不像递延所得税有两种阻断。
- **子组里有两页不在要求 ① 内**：本量利（`Cvp.tsx`）没有结果时**不渲染** ✦（`:92`），没有阻断态；销售组合（`SalesMix.tsx`）已用 `blocked=`（`:105`）。
- **重复选择器 4 处**：销售组合与特殊订单各 2 处，其余 4 个文件为 0。

## 范围

### 页面：“决策”子组（`packages/web/src/app/navigation.ts:150–160`）

`navigation.ts:151` 是子组标题 `shell.nav.decisions`，`:153–158` 是 6 个链接。本步不改 `navigation.ts`。路径都相对 `packages/web/src/`。

| 路由（`navigation.ts`；`app/routes.ts`） | 页面文件 | CSS（页面导入行） | ✦ 现状（`c62ed8e`） | 要求 ① | 要求 ② |
| --- | --- | --- | --- | --- | --- |
| `/management/cvp`（`:153`；`:35`） | `management/Cvp.tsx` | `management/cvp.css`（`:13`） | 无结果时不渲染（`:92–100`） | 不改 | 无重复，只复核 |
| `/management/sales-mix`（`:154`；`:72`） | `sales-mix/SalesMix.tsx` | `sales-mix/sales-mix.css`（`:15`） | 已用 `blocked=`（`:105`） | 不改 | **改** |
| `/management/special-order`（`:155`；`:44`） | `management/SpecialOrder.tsx` | `management/special-order.css`（`:12`） | 手写：`disabled` `:78`、`aria-describedby` `:79` | **改** | **改** |
| `/management/make-or-buy`（`:156`；`:45`） | `management/MakeOrBuy.tsx` | `management/make-or-buy.css`（`:12`） | 手写：`disabled` `:77`、`aria-describedby` `:78` | **改** | 无重复，只复核 |
| `/management/keep-or-drop`（`:157`；`:46`） | `management/KeepOrDrop.tsx` | `management/keep-or-drop.css`（`:12`） | 手写：`disabled` `:78`、`aria-describedby` `:79` | **改** | 无重复，只复核 |
| `/management/product-mix`（`:158`；`:47`） | `management/ProductMix.tsx` | `management/product-mix.css`（`:12`） | 手写：`disabled` `:83`、`aria-describedby` `:84` | **改** | 无重复，只复核 |

页面组件都经 `app/lazy-pages.ts` 懒加载（`:68`、`:143`、`:98`、`:99`、`:109`、`:110`，顺序同上表）；每个 CSS 只被它自己的页面导入。

### 范围收窄

- **本量利**：无结果时隐藏 ✦ 是另一种做法；改为阻断态会改变可见行为，需单独定。本步**不改**，记入 S72 “以后”。
- **销售组合**：理由写在无 `id` 的 `<p className="sm-note">`（`SalesMix.tsx:108`），同第 4 步的收入确认，本步不改它的 tsx 与测试，只做要求 ②。
- 子组件中其他按钮的 `disabled`（增删行按钮、取数按钮，见“测试”中不改的断言）不是 ✦，不改。

### 4 页的阻断理由

4 页的 `ExplainButton` 结构相同：有结果时返回 `InterpretButton`，`key` 为 `` `${company} ${JSON.stringify(state.inputs)}` ``；否则返回手写按钮与理由 `<span>`。

| 页面 | `ExplainButton`（文档注释） | `if` / 有结果时的 `key` / `scope.kind` / `label` | 理由 `<span id>`（`className`） | 可见理由（`t` 调用行；中 / 英键所在行，`management/*-labels.ts`） | 调用点 |
| --- | --- | --- | --- | --- | --- |
| SpecialOrder | `:47–88`（`:46`） | `:59` / `:62` / `specialOrder` `:66` / `:70` | `special-order-blocked` `:83`（`special-order-note`） | `:84`；`special-order-labels.ts` 英 `:36`、`:38`，中 `:112`、`:114` | `:101` |
| MakeOrBuy | `:46–87`（`:45`） | `:58` / `:61` / `makeOrBuy` `:65` / `:69` | `make-or-buy-blocked` `:82`（`make-or-buy-note`） | `:83`；`make-or-buy-labels.ts` 英 `:35`、`:37`，中 `:108`、`:110` | `:100` |
| KeepOrDrop | `:47–88`（`:46`） | `:59` / `:62` / `keepOrDrop` `:66` / `:70` | `keep-or-drop-blocked` `:83`（`keep-or-drop-note`） | `:84`；`keep-or-drop-labels.ts` 英 `:32`、`:34`，中 `:98`、`:100` | `:101` |
| ProductMix | `:47–93`（`:46`） | `:59`（带 `{`） / `:63` / `scope` `:67–72` / `:74` | `product-mix-blocked` `:88`（`product-mix-note`） | `:89`；`product-mix-labels.ts` 英 `:40`、`:81`，中 `:116`、`:154` | `:106` |

- 4 页的理由都只有“未填完”一条；字段有误时也显示这一条，本步不加分支，原样保留（同第 4 步的坏账准备）。
- ProductMix 的有结果分支是块语句（`if (state.result) {`，`:59`），`scope` 跨多行；改写时只换结构，`scope` 内容逐字保留。

## 复算（D1231）

脚本已提交在任务书旁：[`UI-18-step5-evidence/count-ui18s5.py`](UI-18-step5-evidence/count-ui18s5.py)，`c62ed8e` 上的完整输出见 [`count-ui18s5.out.txt`](UI-18-step5-evidence/count-ui18s5.out.txt)。脚本由第 4 步的脚本复制而来，只换了文件清单（A 节 6 页；D2 扩为第 2–4 步共 20 个文件）；它只用 `git show` / `git grep` 读指定提交，与工作区无关。D1 或 D2 有重复时退出码为 1。

```powershell
$env:PYTHONIOENCODING = 'utf-8'
python design/tasks/UI-18-step5-evidence/count-ui18s5.py c62ed8e
```

`c62ed8e` 上的输出节选（退出码 1）：

```text
A. page files: hand-written disabled / blocked= / aria-describedby=*-blocked
  /management/cvp              management/Cvp.tsx             disabled 0 (-)  blocked= 0 (-)  describedby 0 (-)
  /management/sales-mix        sales-mix/SalesMix.tsx         disabled 0 (-)  blocked= 1 (:105)  describedby 0 (-)
  /management/special-order    management/SpecialOrder.tsx    disabled 1 (:78)  blocked= 0 (-)  describedby 1 (:79)
  /management/make-or-buy      management/MakeOrBuy.tsx       disabled 1 (:77)  blocked= 0 (-)  describedby 1 (:78)
  /management/keep-or-drop     management/KeepOrDrop.tsx      disabled 1 (:78)  blocked= 0 (-)  describedby 1 (:79)
  /management/product-mix      management/ProductMix.tsx      disabled 1 (:83)  blocked= 0 (-)  describedby 1 (:84)
B. packages/web/src
  blocked= 45 lines / 45 files; hand-written disabled 14 lines
D1. this step's six CSS files
  ...
  TOTAL duplicate selectors: 4 in 6 files
D2. steps 2 to 4's twenty CSS files (regression)
  ...
  TOTAL duplicate selectors: 0 in 20 files
```

评审在最终 head 上运行同一命令（`<head SHA>` 代替 `c62ed8e`），期望：A 节本量利仍全 0、销售组合不变，其余 4 行都是 `disabled 0`、`blocked= 1`、`describedby 0`；D1 为 `TOTAL duplicate selectors: 0 in 6 files`；D2 仍为 `0 in 20 files`；退出码 0。脚本本身是本步的证据，不在 PR 中修改。

## 要求

### ① 被阻断的 ✦ 统一为 `InterpretButton blocked=`（4 个页面）

做法、行为变化与“保持不变”各条同第 4 步要求 ①。参照实现换成第 4 步的结果 `receivables/BadDebtAllowance.tsx`（`c62ed8e`）：`blockedReason` 文档注释 `:52`、函数 `:53–55`；`ExplainButton` 文档注释 `:57–60`、函数 `:61–95`；`const blocked` `:73`；阻断态 `key` `:77`（`` `${company} ${blocked ? "blocked" : JSON.stringify(state.inputs)}` ``）；`blocked={blocked}` `:86`；理由 `<span>` 只在阻断时渲染 `:88–92`。`ai-interpret/interpret-button.tsx`、`theme/components.css`、`test/asset-interpret-blocked-support.ts` 与该参照文件在 `a791cce..c62ed8e` 之间没有改动（`git diff --stat a791cce c62ed8e -- <四个文件>` 为空）。

本步的具体要求：

- **不传 `ariaLabel`**，可访问名保持 `✦ ` + 原 label；与第 1–4 步统一。
- 每页一个具名的 `blockedReason`，返回 `string | undefined`：`state.result` 存在时 `undefined`，否则 `` `${t("<前缀>.incomplete")} ${t("<前缀>.explainBlocked")}` ``，与改前逐字相同（中、英各一，含中间的空格）。
- 理由 `<span>` 的 `id` 与 `className` 不变；有结果时的 `key`、`target`、`label` 不变；阻断态 `key` 含 `"blocked"`，使阻断时已打开的面板随旧实例卸载。
- 去掉手写 `<button disabled>` 及其 `aria-describedby`；不改 `ai-interpret/**`。
- `ExplainButton` 的文档注释（4 页都是 `:45` 或 `:46` 的单行注释）改为说明阻断与 `key` 的作用，参照 `BadDebtAllowance.tsx:57–60`。

**改后数字**（u1）：

| 范围 | 命令 | `c62ed8e` | 本步后（期望） |
| --- | --- | --- | --- |
| 4 页手写 `disabled` | `git --no-pager grep -n -E "^ *disabled$" <commit> -- <4 个页面文件>` | 4（`SpecialOrder.tsx:78`、`MakeOrBuy.tsx:77`、`KeepOrDrop.tsx:78`、`ProductMix.tsx:83`） | **0** |
| 4 页 `blocked=`（**验收口径**） | `git --no-pager grep -c -e "blocked=" <commit> -- <4 个页面文件>` | 每页 0 | **每页 1** |
| 4 页的 `aria-describedby` | `git --no-pager grep -n -e "aria-describedby" <commit> -- <4 个页面文件>` | 4（同上各页下一行） | **0** |
| 全仓 `blocked=`（只作参考） | `git --no-pager grep -n -e "blocked=" <commit> -- packages/web/src` | 45 行 / 45 个文件 | 49 / 49（若其间无其他合并） |
| 全仓手写 `disabled`（只作参考） | `git --no-pager grep -n -E "^ *disabled$" <commit> -- packages/web/src` | 14 | 10 |

验收以“4 页每页 1”与“4 页 0”为准。开工时在实际 base 上重算全仓数字并写进 PR 正文；FAMA-66（D1261）若先合并，新页面多半多出一处 `blocked=`，不算本步范围外改动。

### ② 合并重复的完整选择器（2 个文件 4 处）

规则同第 4 步要求 ②：合并后每个属性的最终取值与原来相同；1180 px 与 390 px 下计算样式不变（u2）；不改类名，不引入共用类或新文件。

| 文件 | 现状（`c62ed8e`） | 合并做法 | 为什么计算样式不变 |
| --- | --- | --- | --- |
| `sales-mix.css` ① | `.sm h3, .sm h4, .sm-note { margin: 0 }` `:15–19`；`.sm-note { color }` `:20–22` | 列表去掉 `.sm-note`；`margin: 0` 并入 `:20` 段 | 相邻、属性不相交、特异性相同；其后的 `.sm-assumptions`（`:23`，与 `.sm-note` 同在 `sales-mix-inputs.tsx:160` 的 `<ul>` 上）仍在合并后的段之后，层叠顺序不变 |
| `sales-mix.css` ② | `.sm .sm-emphasis { color }` `:64–66`；`.sm .sm-emphasis, .sm-stale { font-weight: 600 }` `:67–70` | 列表去掉 `.sm .sm-emphasis`；`font-weight: 600` 并入 `:64` 段；`.sm-stale` 单独保留 | 相邻、特异性相同（都是 `.sm .sm-emphasis`），两段之间没有其他规则；`.sm-stale` 的取值不变 |
| `special-order.css` | `.special-order-note, .special-order-displaced { margin: 0 }` `:44–47`；`.special-order-note { color }` `:48–50`；`.special-order-displaced { font-weight }` `:51–53` | 删去 `:44–47` 段；`margin: 0` 分别并入 `:48`、`:51` 段 | 三段相邻、特异性相同，之间没有其他规则。元素：`SpecialOrder.tsx:83` 的 `<span>`、`special-order-inputs.tsx:63`、`special-order-result.tsx:27`、`:29`、`:82`、`:143` |

**不在本步**：

- 本量利的 ✦（无结果时隐藏）与销售组合的 tsx；
- 管理会计其余子组与银行对账中的手写 `disabled`（`c62ed8e` 上全仓 14 行，本步后 10 行；S72 Backlog ④ 先做“成本核算”子组）；
- 6 个 CSS 文件以外的重复选择器，跨页面共用的 CSS 类；
- `ai-interpret/**`、`app/navigation.ts`、`app/lazy-pages.ts`、`app/routes.ts`、`ui/labels.ts`。

## 测试

改写下列断言，口径同第 4 步：原为 `true` 的改为断言 `aria-disabled` 为 `"true"`，原为 `false` 的改为断言 `aria-disabled` 为 `null`。测试路径相对 `packages/web/test/`。

**复算命令**（`c62ed8e` 上 **20 行，8 个文件**）：

```powershell
git --no-pager grep -n -e "explain(zh).disabled" c62ed8e -- "packages/web/test/special-order*" "packages/web/test/make-or-buy*" "packages/web/test/keep-or-drop*" "packages/web/test/product-mix*"
```

| 测试文件 | 必须改的行（`false` 已标注，其余为 `true`） |
| --- | --- |
| `special-order-keys.test.tsx` | `:93`（false）、`:97` |
| `special-order.test.tsx` | `:111`（false）、`:136`、`:150` |
| `make-or-buy-keys.test.tsx` | `:76`（false）、`:80` |
| `make-or-buy.test.tsx` | `:114`（false）、`:139`、`:153` |
| `keep-or-drop-keys.test.tsx` | `:73`（false）、`:77` |
| `keep-or-drop.test.tsx` | `:116`（false）、`:140`、`:154` |
| `product-mix-keys.test.tsx` | `:109`（false）、`:113` |
| `product-mix.test.tsx` | `:125`（false）、`:177`、`:200` |

另外**必须改 4 行**：各页断言 ✦ 的 `aria-describedby` 为 `"<页>-blocked"`，改后会失败——`special-order.test.tsx:137`、`make-or-buy.test.tsx:140`、`keep-or-drop.test.tsx:141`、`product-mix.test.tsx:178`。改为按 ARIA 计算描述（`getByRole("button", { name, description })`）或调用共用的 `expectBlockedAndDescribed`，同第 4 步对 `bad-debt-allowance.test.tsx:156` 的做法。

合计 24 行。开工时在实际 base 上用同一命令重数（另加 `git --no-pager grep -n -e "-blocked" <base> -- <同上 4 个 glob>`，`c62ed8e` 上即上述 4 行），不符时停下报 PO。

**不改的相关断言**（列出以免误改）：

- 增删行按钮的 `disabled`：`product-mix-keys.test.tsx:78`（`add`）；销售组合测试中 `addButton` / `removeButton` / `field(...)` 的 `disabled`（复算脚本 C 节）。
- 本量利 `cvp.test.tsx:137–140` 是取数按钮 `cvp.fetch`，不是 ✦。
- 销售组合的 ✦ 已用 `getAttribute("aria-disabled")`（C 节 7 行），不改。
- `explain` 辅助函数按可访问名查找按钮，可访问名不变：`special-order-support.ts:14`、`make-or-buy-support.ts:14`、`keep-or-drop-support.ts:14`、`product-mix-support.ts:26`。
- 有结果时 Tab 到 ✦、Enter 打开、Esc 后焦点回到 ✦ 的既有键盘测试，改后仍须通过。

**新增组件测试**（中英两种语言，用 `describe.each`，同第 4 步）：

- 直接复用共用支撑 `asset-interpret-blocked-support.ts`：`expectBlockedAndDescribed`（`:25`）、`expectActivationIgnored`（`:39`）、`expectPanelClosesWhenBlocked`（`:48`）。4 页的理由都有 `id`，**不需要追加**辅助函数。
- 每页一组：无结果时 Tab 能到达 ✦，描述等于“未填完”理由；Enter 与点击都不打开面板；从样例打开面板后让一个输入失效，面板关闭、理由可见。
- 放进现有的 4 个 `*-keys.test.tsx`，不新增测试文件（因此 `scripts/test-shard-weights.json` 不变）。

**GUI 走查**：这 4 页的教材走查在有结果时按 `✦ ` + label 打开 ✦，开工时用 `git --no-pager grep -n -E "disabled|blocked" <base> -- packages/infra/test/support/textbook-walkthrough-ma*.ts` 确认没有依赖手写按钮的断言；有则停下报 PO。只在 CI 跑。

## 真实 Chrome 自查（D1253 ①）

本步改了 4 页 ✦ 的阻断写法与 2 个 CSS 文件，属于 D1253 ① 的适用范围。两项按适用条件逐项判定（`design/tasks/S71.md:124`）：

- **往返：适用**。在特殊订单与产品组合各做一次（一页代表 3 页相同结构，产品组合是块语句的那一页），做法与前置同第 4 步“真实 Chrome 自查”的冷路径与已加载路径：新的页面文档、Network 节流扣住面板 chunk（不用断点）、按 ✦ 后**不收起**、清空第一个输入框使结果消失、换到 B 再回 A、放开前后记录 `aria-expanded`、`aria-disabled`、`title`，点击与 Enter 都不打开面板且无 `/ai/interpret` 请求。任一步前置未达到时记“未测”并重做。另两页（自制或外购、亏损产品是否停产）只做已加载路径。
- **窄屏：不适用**。本步不改任何结果表、标签列或它们的样式；合并的选择器只涉及外边距、颜色与字重，390 px 下的不变由 u2 的计算样式比对、不溢出由 u4 的截图覆盖。

结果写进 PR 正文（截图或录屏链接 + 一句结论）；这是开发自查，不替代 u2、u4 的证据。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| u1 | “改后数字”表前三行在最终 head 上成立；复算脚本 A 节与之一致，本量利与销售组合两行与 `c62ed8e` 相同 | PR 正文贴命令与输出 |
| u2 | 复算脚本在最终 head 上 D1 为 `0 in 6 files`、D2 为 `0 in 20 files`、退出码 0；6 个页面在 1180 px 与 390 px 下各取标题区、可用态的 ✦、理由文字、提示（含 `.sm-note`、`.sm-emphasis`、`.sm-stale`、`.special-order-note`、`.special-order-displaced` 各处）、输入区、结果表的计算样式，改前改后逐项相同；4 页阻断态 ✦ 的外观变化是有意的，不计入比对、由 u4 记录 | PR 正文贴脚本输出与比对结果 |
| u3 | 4 页中英两种语言下：被阻断的 ✦ 可用 Tab 聚焦，可访问描述等于可见理由；Enter / 点击不打开面板；变为阻断时已打开的面板关闭。本量利、销售组合的现有 ✦ 测试不改且通过 | 组件测试 |
| u4 | 6 个页面在 390 px 与 1180 px 下截图（4 页阻断态与可用态各一组，另两页可用态），红绿主题各一次；不横向溢出 | PR 截图 |
| u5 | bundle：首屏 ±0；本步改动的 6 个 CSS 与 4 页的路由、chunk 只许减少或 ±0；其余 ±0。按下节的 `budgets` 运行 `Bundle measure` 工作流，作业成功 | run 链接与工件 |
| u6 | 请求评审前，最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| u7 | DoD 逐条勾选，不适用的写明理由；D1253 ① 的往返自查结果与窄屏“不适用”的理由写进 PR 正文；请求合并前 PR 正文的勾选与评审状态与实际一致（D1230） | PR 正文 |

**独立 QA 不需要的理由**（同第 1–4 步，D1226 ⑤）：

- 只改 4 个按钮的阻断写法与 2 个 CSS 文件的结构，计算、文案、数据与解读范围都不变；
- 4 页的阻断条件与理由改前改后相同（各页 `if (state.result)` 与理由 `t` 调用行见上表），由 u3 锁定；
- 视觉由 u2 两种宽度的计算样式比对与 u4 的截图覆盖；评审逐项核对 u1–u5，并按 D1231 自行运行复算脚本。

## 首屏与 bundle

| 项 | 预算 |
| --- | --- |
| 首屏 | **±0** |
| 4 页（特殊订单、自制或外购、亏损产品是否停产、产品组合）的路由与 chunk | 只许减少或 ±0 |
| 销售组合、特殊订单的 CSS | 只许减少或 ±0 |
| 其余（含本量利、销售组合的路由与 chunk） | ±0 |

`budgets` 语法与工作流用法同第 4 步（`scripts/measure/README.md:75–85`；`.github/workflows/bundle-measure.yml`）。本步的 `budgets`（整串原样填入）：

```text
--first-screen 0 --route src/management/SpecialOrder.tsx=+0 --chunk src/management/SpecialOrder.tsx=+0 --route src/management/MakeOrBuy.tsx=+0 --chunk src/management/MakeOrBuy.tsx=+0 --route src/management/KeepOrDrop.tsx=+0 --chunk src/management/KeepOrDrop.tsx=+0 --route src/management/ProductMix.tsx=+0 --chunk src/management/ProductMix.tsx=+0 --chunk assets/SalesMix.css=+0 --chunk assets/SpecialOrder.css=+0
```

- 销售组合的路由与 chunk 不列，按 ±0 判定：它的 tsx 不改，只有 CSS 变化。
- 2 个 CSS 键名按第 3、4 步的命名规则（`assets/<页面组件名>.css`）推出，**未在报告中核对**；先在 base 的报告里核对，不符时只改键名，不改限额。
- 任何一项增加：停下报 PO 与 TL，不自行放宽。PR 正文附 run 链接、作业摘要中的 `budgets:` 行与 `RESULT` 行。

## 可读性

对照路线图 §5 ①–⑥，同第 4 步：改后 4 页的 `ExplainButton` 只剩一个分支，理由由具名的 `blockedReason` 给出；具名函数各 ≤ 80 行、嵌套 ≤ 3（D940）；不为 4 页抽共用组件（结构虽同，各页的 `scope` 与文案前缀不同，抽出后反而多一层间接）；阻断态 `key` 统一含 `"blocked"`。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1262 | UI-18 第 5 步（PO 提议，TL 授权决定号）：① “决策”子组中仍手写阻断 ✦ 的 4 页（特殊订单、自制或外购、亏损产品是否停产、产品组合）统一为 `InterpretButton blocked=`，不传 `ariaLabel`，阻断态 `key` 含 `"blocked"`，理由文字逐字不变；② 合并 `sales-mix.css` 与 `special-order.css` 共 4 处重复的完整选择器，计算样式不变；③ 本量利无结果时隐藏 ✦ 的做法与销售组合的 tsx 不在本步；④ D1253 ① 往返自查适用、窄屏不适用；⑤ 不需要独立 QA；首屏、改动页面的路由与 CSS 只许 ±0 或减少 | 界面 | `count-ui18s5.out.txt`；第 4 步 #1077；D1226、D1231、D1253 |
