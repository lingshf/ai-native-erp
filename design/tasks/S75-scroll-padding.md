# S75 ①：滚动定位不再停在顶栏下（Backlog 22）

- **来源**：[S75](S75.md) 有序 Backlog ①（D1283），即 [S74 Backlog 22](S74.md#s73-末新增的-backlog-项d1275)（S74 ④ #1125 QA 发现，TL 裁定 S75、P2）；设计决定 **D1284**。
- **冲突域**：
  - 改：`packages/web/src/theme/base.css` 的 `html` 规则（一条声明）；新 GUI 测试 `packages/infra/test/http/scroll-padding-gui.slow.test.ts`；`scripts/test-shard-weights.json` 末尾一键。
  - 不改：`theme/shell.css`（顶栏、`--appbar-h` 的媒体查询）、`theme/tokens.css`、任何 `.tsx`、`ai-interpret/**`、文案、`docs/demo/**`；`appbar-layout-gui.slow.test.ts`（`7314448` 上已 300 行，不再加用例）。
  - 与 S75 ②（FAMA-71）不相交；与 S74 ⑤（#1128）只共用 `scripts/test-shard-weights.json`，后合并者 rebase。
- **基线**：main `7314448`（首屏 126,264 B，Bundle measure run [50203787218](https://github.com/lingshf/ai-native-erp/actions/runs/50203787218)）。
  - 凡描述现有代码的句子，都附 `7314448` 上核对过的 `path:line`（规则 18）。
  - **开工与 rebase 时在实际 base 上重核**；不符时停下报 PO。
- **PR 正文第一行**（开工前写好）：“任务书：`design/tasks/S75-scroll-padding.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)，含 D1223 ②③④、D1230、D1231、D1253 ①（窄屏适用，见“真实 Chrome 自查”）。
- **本地测试**：只用 `npm run test:local` 或 `test:changed`。GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- **改动性质**：一条 CSS 声明 + GUI 测试。不加迁移，不改契约、文案、计算与 ✦ 行为。
- **独立 QA**：**需要**（影响每一页的滚动与焦点定位）。范围见“验收”后。

## 来由

- **现象**：顶栏 `position: sticky; top: 0`（`packages/web/src/theme/shell.css:29`–`:31`），高 `--appbar-h`（`theme/tokens.css:49` 默认 48 px；`shell.css:224`–`:227` 在 ≤ 679 px 改为 96 px，D1279 ② / D1281）。浏览器把元素滚入视口（`scrollIntoView`、Tab 聚焦时的自动滚动、锚点跳转）时，以整个视口为可见区，目标的顶边可以停在 y = 0，被顶栏盖住。≤ 679 px 被盖 96 px，可能是两三个输入框或一整行表头。
- **基线已有，非回归**：`7314448` 上 `packages/web/src` 没有 `scroll-padding` 与 `scroll-margin`（`git grep -n -E "scroll-(padding|margin)" 7314448 -- packages/web/src` 为 0 行）。S74 ④ 把窄屏顶栏加高到 96 px，遮挡随之变大。
- **影响面**：
  - **Shift+Tab 往回聚焦**：页面向下滚过后，往回 Tab 到上方的字段，浏览器只滚到“刚好可见”（视口顶边），字段落在顶栏下。这是最常见的情形，键盘用户在每个长页面都会遇到。
  - `scrollIntoView`：`7314448` 上只有 `packages/web/src/business-events/queue-view.tsx:9`（`block: "nearest"`，待转队列操作列的横向露出）；另有 75 处 `.focus(` 调用（`git grep -o "\.focus(" 7314448 -- packages/web/src` 的行数），焦点移到上方元素时同样会被盖。
  - 测试侧已有绕行：`packages/infra/test/support/textbook-walkthrough-fa36-view.ts:26`–`:36` 的 `expectInViewport` 判定时已扣去 `--appbar-h`，说明“被顶栏盖住”已被当作缺陷对待，只是产品侧没有修。
- **滚动容器**：页面由文档根滚动。`.workspace` 只设 `min-height`（`shell.css:2`–`:4`）；外壳 `.shell` 为网格，没有 `overflow`（`shell.css:265`–`:276`）；侧栏自身 `overflow-y: auto`（`shell.css:277`–`:284`，粘顶于 `top: var(--appbar-h)`），✦ 面板为 `position: fixed`（`ai-interpret/ai-interpret.css:16`–`:17`，`inset: var(--appbar-h) 0 0 auto`），表格的粘顶表头相对各自容器（`theme/components.css:549` 的 `position: sticky`）。因此**只需在根元素上设置**，不影响侧栏、面板与表格容器。

## 设计

在 `packages/web/src/theme/base.css` 的 `html` 规则（`:5`–`:14`）中加一条声明：

```css
scroll-padding-top: var(--appbar-h);
```

- **为什么在 `base.css`**：`html` 的规则只在 `base.css:5`（`git grep -n -E "^html" 7314448 -- packages/web/src/theme`）；`shell.css` 没有根元素规则。并入既有 `html` 规则，不新增选择器（D1231）。`--appbar-h` 在 `:root` 定义（`tokens.css:49`）并在 `shell.css:224`–`:227` 的媒体查询中覆盖，所以 `scroll-padding-top` 在 ≤ 679 px 自动变为 96 px，**不写死 48 或 96**。
- **效果**：根滚动容器的“可见区”顶边下移 `--appbar-h`。浏览器滚入目标（`scrollIntoView` 的任意 `block`、聚焦滚动、`#id` 锚点）时，目标顶边至少停在顶栏下方。手动滚动、滚动条与页面总高度不变。
- **为什么不用 `scroll-margin-top`**：那要加在每个可能被滚到的元素上（输入、按钮、表格行……），规则多、易漏；`scroll-padding` 一处覆盖全站。
- **不处理**：✦ 面板内部、侧栏内部、表格容器内部的滚动（各自容器，顶部没有遮挡物）；`position: fixed` 的 ✦ 面板对主内容的横向遮挡（另有 UI-22 布局规则）。
- **≤ 760 px 的导航带不在本项**：D1284 ⑦ 追加，TL 裁定。窄屏规则（`shell.css:409`–`:425`）把侧栏变为顶栏下的一条横向导航带，但不撤销 `.sidebar` 的 `position: sticky; top: var(--appbar-h)`（`shell.css:277`–`:279`）。这条导航带高约 117 px（TL 实测，来源为 D1284 ⑦ 的 TL 裁定消息，2026-12-17），同样粘顶。因此 ≤ 760 px 时，目标停在 `--appbar-h` 下方，仍可能被导航带盖住（遮挡区共约 165 px，≤ 679 px 时约 213 px）。本项在 ≤ 760 px 只保证“在顶栏之下”；导航带遮挡记为 [Backlog 23](S75.md#s75-期间新增的-backlog-项d1286)，另行处理。≥ 761 px 侧栏在左栏，不遮挡主内容，须完全修好。

## 要求

1. **一条声明**：只在 `base.css` 的 `html` 规则中加 `scroll-padding-top: var(--appbar-h);`，加一行注释“D1284：滚入视口的目标停在粘顶顶栏下方（Backlog 22）”。不新增选择器、不新增媒体查询、不改 `--appbar-h`。
2. **全宽度生效**：1280 px（顶栏 48 px）与 390 px（顶栏 96 px）都由同一条声明覆盖。≤ 760 px 只要求目标在顶栏之下，不要求避开粘顶导航带（D1284 ⑦），也不为此改 `scroll-padding-top` 的取值。
3. **不改变静止版面**：页面首次加载时的滚动位置（0）、页面总高度、粘顶元素位置都不变；Demo 截图不受影响（截图不依赖滚入定位，捕获脚本若用 `scrollIntoView` 定位截图区域，截图中目标会下移到顶栏之下——这是预期变化，见“给版本管理”）。
4. **不加 JS**：不在任何组件里补偿顶栏高度；已有的 `queue-view.tsx:9` 不改。

## 测试

新文件 `packages/infra/test/http/scroll-padding-gui.slow.test.ts`（真实 Chrome，照 `appbar-layout-gui.slow.test.ts` 的启动与公司夹具；判定函数复用 `expectInViewport`，从 `textbook-walkthrough-fa36-view.ts` 移到 `packages/infra/test/support/` 下的共用位置或直接导入，不复制）：

| 用例 | 宽度 × 语言 × 主题 | 步骤 | 断言 |
| --- | --- | --- | --- |
| s1 | 390 zh red | 打开一个高于 3 个视口的页面（开发选定并在测试注释写明理由，例如 MA-29 资金需要量预测载入样例后的页面，或总账查询的长列表）；滚到页底；对页面上方第一个输入调用 `focus()` | 该输入 `getBoundingClientRect().top ≥ --appbar-h`（= 96）且在视口内（`expectInViewport`） |
| s2 | 390 en green | 同 s1，改用键盘：滚到页底后 Shift+Tab 回到上方第一个输入 | 同 s1 |
| s3 | 760 zh green | 同 s1（顶栏 48） | `top ≥ 48` |
| s3′ | 761 zh green | 同 s1（顶栏 48，侧栏在左栏） | `top ≥ 48` 且目标整框在视口内、不与任何粘顶或固定元素相交（≥ 761 px 完全修好；D1284 ⑦） |
| s4 | 1280 en red | 对页面下方一个元素调用 `scrollIntoView({ block: "start" })` | `top` = `--appbar-h` ± 1（不是 0） |
| s5 | 390 zh red | 打开 ✦ 面板后按 Tab 在面板内移动 | 面板标题与“收起”在顶栏下、视口内且面板自身不滚动（复用 `expectPanelChrome`，`packages/infra/test/support/ai-interpret-layout.ts:104`–`:124`，它读 `--appbar-h`） |
| s6 | 390 zh red | 页面首次加载 | `document.scrollingElement.scrollTop === 0`；`document.documentElement.scrollWidth ≤ 390`（`expectNoOverflow`，`ai-interpret-layout.ts:77`） |

- s1–s4 须在 base 上失败、在 head 上通过（沿用 D968 的做法）：PR 正文贴 base 上 s1 与 s4 的失败信息各一次（预期 s1 `top < 96`、s4 `top = 0`）。
- 测试读 `--appbar-h` 的计算值，不写死 48 / 96。
- s1–s3（≤ 760 px）只断言“在顶栏之下”，不断言避开导航带，也不得为了通过测试而挑选导航带恰好不遮挡的目标位置；s3′ 与 s4（≥ 761 px）断言完全可见（D1284 ⑦）。s3′ 也须在 base 上失败。
- 新测试文件在 `scripts/test-shard-weights.json` 末尾加键；权重先按同类 GUI 文件估，Full 实测后按 D1282 v6 口径（`vitest.json` 的 endTime − startTime 取整）更新。
- 测试函数 ≤ 80 行；文件 ≤ 200 行。

## 真实 Chrome 自查（D1253 ①）

**窄屏：适用**。DevTools 设备模式 390 与 760 px，中英各一次：
- 在一个长页面上滚到页底，Shift+Tab 回到上方字段：字段顶边在顶栏之下。≤ 760 px 时字段可能仍被粘顶导航带盖住，这是已知情况（Backlog 23），截图如实呈现即可，不另修；
- 在待转队列（`business-events`）窄屏下 Tab 到操作列按钮：横向露出行为与改前相同（`queue-view.tsx:9`）；
- 打开 ✦ 面板，面板内 Tab 与滚动与改前相同。

**往返：不适用**：不改 ✦ 状态与面板开关逻辑。

结果写进 PR 正文（截图 + 一句结论）。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| v1 | ≤ 760 px（390、760）：聚焦、Shift+Tab 滚入的目标顶边 ≥ `--appbar-h`，即在顶栏之下（s1–s3），不要求避开粘顶导航带（D1284 ⑦，Backlog 23）；≥ 761 px（761、1280）：目标顶边 ≥ `--appbar-h`，整框在视口内且不被任何粘顶或固定元素遮挡（s3′、s4） | GUI 测试 |
| v2 | s1–s4 与 s3′ 在 base 上失败、在 head 上通过；PR 贴 base 失败信息 | PR 正文 |
| v3 | 首次加载滚动位置为 0，页面不横向溢出；✦ 面板标题与“收起”在顶栏下且面板自身不滚动（s5、s6） | GUI 测试 |
| v4 | 改动只有 `base.css` 一条声明 + 一行注释；`git grep -n -E "scroll-(padding\|margin)" <head> -- packages/web/src` 恰 1 行 | PR 正文 |
| v5 | 既有顶栏、✦ 面板与 FA-36 走查用例不改断言且通过 | CI |
| v6 | bundle：按下节 `budgets` 运行 `Bundle measure`，作业成功；PR 报 `assets/index.css` 实测增量 | run 链接 |
| v7 | 请求评审前，最终 head 的 CI（含 preflight）与手动 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| v8 | DoD 逐条勾选；D1253 ① 自查写进 PR 正文；勾选与评审状态一致（D1230） | PR 正文 |
| v9 | 独立 QA 按 q1–q4 通过，给出 revision-bound 结论 | QA 报告 |

**独立 QA 需要的理由**：一条全局 CSS 改变所有页面的滚入定位；键盘可用性的结论依赖真实浏览器。

**QA 范围**（真实 Chrome）：
- **q1**：390 px 中英、红绿：两个长页面（一个计算器、一个列表）滚到底后 Shift+Tab 往回，字段顶边都在顶栏之下。被粘顶导航带盖住属已知情况（Backlog 23），记为观察，不判不通过。
- **q2**：760 px 同 q1（顶栏 48 px，导航带同上）；1280 px 同 q1，并且字段须完整可见、不被任何粘顶元素遮挡。
- **q3**：390 px 打开 ✦ 面板、滚动侧栏、在待转队列横向 Tab，行为与改前一致。
- **q4**：首屏加载、手动滚动、页底留白与改前一致（不出现额外空白）。

**给版本管理（Demo）**：本项不改静止版面；若某个捕获脚本用 `scrollIntoView` 或聚焦来定位截图，目标在截图中会出现在顶栏下方而不是被盖住，属预期变化。版本管理在 Demo 开窗前的静态清扫中检索捕获脚本里的 `scrollIntoView` 与 `.focus(`，逐条确认。

## 首屏与 bundle

| 项 | 预算 |
| --- | --- |
| 首屏 JS | **±0**，基线 126,264 B（只改 CSS；D1276 ②：首屏指标只计 JS） |
| `assets/index.css` | **≤ +32 B**（gzip）。PO 估算 +12 B（35 B 原始：`tokens/base/components/shell.css` 去注释压缩后在 `html{…}` 中加声明，gzip-9 差；声明放规则首尾结果相同）。**PR 正文须报实测增量**；超过 +32 B 停下报 PO 与 TL，不自行放宽 |
| 各路由 JS 与 CSS chunk | ±0 |

本步的 `budgets`（整串原样填入，语法见 `scripts/measure/README.md`）：

```text
--first-screen 0 --chunk assets/index.css=+32
```

- 键名 `assets/index.css` 沿用 D1279（`S74-narrow-appbar-company.md` “首屏与 bundle”，run 50007424336 核对过）。
- 任何一项超出：停下报 PO 与 TL。PR 正文附 run 链接、`budgets:` 行与 `RESULT` 行。

## AI 能力在界面上的体现

1. **✦ 在哪里**：顶栏 ✦ 位置不变；本项不改按钮、快捷键与焦点去向。
2. **键盘用户看得到 ✦ 与解读对象**：页面内的 ✦ 按钮与被解读的字段在键盘聚焦时滚回可见区，本项保证它们不再停在顶栏下（s1、s2 同一机制）；✦ 面板自身的布局不变（s5）。
3. **不涉及**：不改 AI 请求、scope、答案长度（D990）与 claim 文字（规则 31）。

## 可读性

1. **在视口内**：≥ 761 px 滚入目标不被遮挡；≤ 760 px 只保证不被顶栏遮挡，导航带遮挡进 Backlog 23（v1，D1284 ⑦）。
2. **中英、红绿**：s1–s4 覆盖四种组合；不写颜色值。
3. **键盘**：Shift+Tab 往回聚焦的目标在顶栏之下（s2）；≥ 761 px 完整可见（s3′）。
4. **代码**：
   - CSS 只加一条声明 + 一行注释；`base.css` 今 63 行，改后 ≤ 65 行。
   - 新测试文件 ≤ 200 行、每个函数 ≤ 80 行、嵌套 ≤ 3 层；`expectInViewport` 不复制（移到共用处或导入），PR 写明“新增重复 0 处”。
   - 命名：测试辅助函数用动词短语（如 `scrollToBottom`、`expectBelowAppbar`），带一行文档注释注明 D1284。

## 防止打回

- 不写死 48 / 96：CSS 与测试都读 `--appbar-h`。
- 不在 `shell.css` 另写 `html` 规则（会形成第二个根元素规则，D1231）。
- 选测试页面时确认其高度 > 3 个视口（PR 写明实测高度），否则 s1 在 base 上不失败、证明不了修复。
- 实测发现某处滚动容器不是文档根（`scroll-padding` 不生效）：停下报 PO，不在组件里加 JS 补偿。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1284 | S75 ① 滚动定位不再停在顶栏下（Backlog 22）：<br>① 在 `theme/base.css` 既有 `html` 规则中加 `scroll-padding-top: var(--appbar-h)`，随 ≤ 679 px 的 96 px 自动变化；不新增选择器、不加 JS、不用 `scroll-margin`；<br>② 只作用于文档根滚动；侧栏、✦ 面板、表格容器的内部滚动不在范围；<br>③ 验收：390、760、1280 px 下聚焦、Shift+Tab 与 `scrollIntoView` 的目标顶边 ≥ `--appbar-h`，新 GUI 测试在 base 上失败、head 上通过；首次加载与静止版面不变；<br>④ 预算：首屏 JS ±0（基线 126,264 B）；`assets/index.css` ≤ +32 B（估算 +12 B），超出即停；<br>⑤ 独立 QA 需要（q1–q4）；D1253 ① 窄屏适用、往返不适用；<br>⑥ TL 已裁定通过；<br>⑦ **追加（TL 裁定）**：≤ 760 px 时 `.sidebar` 仍粘顶于 `top: var(--appbar-h)`（`shell.css:277`–`:279`，窄屏规则 `:419`–`:425` 未撤销），横向导航带约 117 px，聚焦目标仍可能落在它下面。所以 ≤ 760 px 的 v1 与 s1–s3 只要求“在顶栏之下”；≥ 761 px 须完全修好（新增 s3′，s4 同）。导航带遮挡（约 165–213 px）列为 Backlog 23（D1286），不在本项处理，也不为此改 `scroll-padding-top` | 界面 | 本书；[S74 Backlog 22](S74.md#s73-末新增的-backlog-项d1275)；D1279、D1281；D1231；D1276 ② |
