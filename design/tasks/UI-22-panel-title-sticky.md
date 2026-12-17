# UI-22：AI 解读面板标题常驻（N2）

- 来源：[S73](S73.md) 有序 Backlog ①（`S73.md:43`，D1268 ①；S72 末新增 Backlog 第 1 项，D1269 ①，`S73.md:108`）；观察出自 v0.47.0 Demo run-through §5（`docs/demo/v0.47.0/run-through.md:58`，截图 `docs/demo/v0.47.0/shots/112-fa35-error-correction-en-green-1440.png`）。本任务书的设计决定为 **D1270（PO 提议；TL 已裁定号段，内容待评审）**。
- 基线：main `6c55a3c`（`6c55a3c717788eb4c1151e96e892575c872b3ebc`，#1096 合并后）。本文分支 `docs-s73-plan` 相对 `6c55a3c` 不改 `packages/` 与 `scripts/`（`git diff --stat 6c55a3c HEAD -- packages scripts` 为空）。凡描述现有代码的句子都附 `6c55a3c` 上核对过的 `path:line`（规则 18）。**开工与 rebase 时在实际 base 上重核**，不符时停下报 PO。
- 开工前 PR 正文第一行写“任务书：`design/tasks/UI-22-panel-title-sticky.md` @ `<main 上的提交>`”（规则 22）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1230、D1231 与 D1253 ①（适用项见“真实 Chrome 自查”）。
- 本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 只改共用解读面板的版式：不加迁移，不改契约、文案键、解读范围、✦ 按钮与焦点逻辑。独立 QA：**需要**（`S73.md:43`；理由见“验收”）。
- **开工顺序**：S73 位 1 的第一项（`S73.md:58`：① → ③ → ④）。与 ②③ 的文件不相交，可并行（`S73.md:51`）；④ 在 ①②③ 全部合并后才开工（`S73.md:52`），本项合并是 ④ 的前置之一。

## 背景与根因

### 现象（事实，截图）

`112-fa35-error-correction-en-green-1440.png`（1440 × 900，英文绿色，教学说明开）：面板标题行 “AI interpretation” 被压在顶栏之下，只露出下半截；英文下标题、“Demo AI · scripted, not a model” 徽章与 “Collapse” 折成两行，“Collapse” 单独在第二行。答案末行与“Text only; it never changes any data. AI can be wrong.”在视口底部。run-through 把它记为“面板高度所致的版面限制，已接受”（`run-through.md:58`）。

### 根因

**事实**（读自 `6c55a3c`；由 [`UI-22-evidence/measure-ui22.py`](UI-22-evidence/measure-ui22.py) 复核，输出见 [`.out.txt`](UI-22-evidence/measure-ui22.out.txt)）：

1. **标题与答案在同一个滚动区。** 面板规则 `ai-interpret.css:13–24`：`position: fixed`（`:14`）、`inset: var(--appbar-h) 0 0 auto`（`:15`）、`overflow: auto`（`:18`）。`<aside className="ai-interpret">`（`interpret-panel.tsx:51–62`）的直接子元素依次为 `<header>`（标题 `h2`、演示徽章、收起按钮，`:63–69`）、范围说明 `details` 或 AI 关闭提示（`:70–79`）、提问表单（`:80–86`）、等待 / 错误条（`:87–95`）、答案或空状态（`:96–105`）。面板高度固定为视口高 − 48 px（`--appbar-h`，`theme/tokens.css:49`），内容一旦更高，滚动的是整个 `aside`，标题随之滚出。（`S73.md:21` 原写作 `:15–25`，已随本书更正为 `:13–24`。）
2. **答案到达时焦点会把面板滚下去。** 请求结束且有答案时焦点移到答案 `article`（`interpret-panel.tsx:145`，`article` 见 `:244–256`）。`focus()` 会把元素滚进其滚动容器，而这个容器就是 `aside`，于是标题被滚出视口。截图拍摄时为让答案末行在屏又继续滚动（`run-through.md:58`）。
3. **CSS 只在懒加载面板中。** `ai-interpret.css` 只由 `interpret-panel.tsx:17` 引入；面板由 `interpret-button.tsx:5` 的 `lazy(() => import("./interpret-panel.tsx"))` 加载，文件头注释也写明随懒加载 chunk 加载（`ai-interpret.css:1`）。
4. **宽度规则（本项不改）**：面板宽 `min(100vw, var(--ai-interpret-w))`（`ai-interpret.css:17`），`--ai-interpret-w: 420px`（`:4`）；从 1180 px 起内容让出面板宽度（`:8–12`，D947），更窄时覆盖内容；390 px 时占满视口宽度。
5. **键盘（本项不改）**：Esc 由 `aside` 的 `onKeyDown` 处理（`interpret-panel.tsx:59–61`），面板内任意元素上的 Esc 冒泡到此；关闭后由 `interpret-button.tsx:67` 把焦点还给 ✦。挂载时焦点先到 `aside`（`interpret-panel.tsx:47–49`）。

**推断**（见 `.out.txt`；PIL 用 Windows 字体 Segoe UI、Microsoft YaHei，14 px，行高 20 px）：

| 视口 | 面板高 | 固定标题区（单行 / 英文两行） | 标题下可滚动区（单行 / 两行） |
| --- | --- | --- | --- |
| 1440 × 768 | 720 | 64 / 约 100 | 640 / 约 604 |
| 1440 × 900 | 852 | 64 / 约 100 | 772 / 约 736 |
| 1440 × 1000 | 952 | 64 / 约 100 | 872 / 约 836 |
| 390 × 844 | 796 | 72（`--control-h` 44 px，`theme/shell.css:156–159`） | 708 |

- 单行标题区 = 上内边距 16 + 收起按钮 `min-height` 36（`components.css:80`、`tokens.css:51`）+ 下外边距 12（`ai-interpret.css:25–28`）。英文两行时另加标题行高 28（`base.css:41`，`--leading-xl`）与行间距 8（`ai-interpret.css:35`）。
- 答案文字宽 353 px（420 − 左边框 1 − 内边距 2 × 20 − 答案框内边距 2 × 12 − 边框 2）。D990 允许的最长答案 1,200 字符（`design/roadmap.md:99`）：中文约 48 行 = 960 px，英文约 21 行 = 420 px，**只算答案正文**。所以 768 px 高时中文最坏答案一定比可滚动区高，"整段答案在屏"做不到；能保证的是“标题常驻 + 答案在自己的区域内可滚到首行和末行”。

## 方案比较

| | **(a) 面板改纵向 flex：标题区固定，其余内容进入独立滚动区（TL 已裁定，D1270）** | (b) 标题 `position: sticky; top: 0` | (c) 只给答案正文限高并单独滚动 | (d) 答案到达后把面板滚回顶部 |
| --- | --- | --- | --- | --- |
| 标题常驻 | 是：标题区不在任何滚动容器内 | 是，但内容从标题下方滚过，需补背景与层级 | 否：768 px 时 `details` + 表单 + 限高答案仍可能超过 720，`aside` 仍滚 | 否：用户或 `focus()` 再滚动即失效 |
| 答案末行可见 | 滚动区内可滚到 | 可滚到 | 答案区内可滚到，但出现两层滚动 | 与标题互斥（`run-through.md:58` 正是这个矛盾） |
| `focus()` 到答案 | 只滚动内容区，标题不动 | 答案标题会被 sticky 标题盖住，须 `scroll-padding-top` = 标题区高，而标题区高随语言与徽章在 1–2 行间变化 | 同现状 | 要改 `useSendFocus`（`interpret-panel.tsx:131–166`） |
| 改动 | `ai-interpret.css` 约 3 条规则；`interpret-panel.tsx` 加一层 `<div className="ai-interpret-body">` | 只改 CSS | 只改 CSS，但上限是任意值 | 改 JS 与焦点逻辑 |
| 滚动条 | 只在内容区旁 | 贯穿标题区 | 两条 | 同现状 |

**取 (a)。** 理由：只有 (a) 不依赖标题区的实际高度；`focus()`、键盘与 Esc 冒泡都不变；滚动条只覆盖可滚动的部分，语义清楚。(b) 依赖与标题区高度同步的 `scroll-padding-top`，英文两行时会盖住答案标题；(c)、(d) 不满足验收。另一个被否的方向是让面板覆盖顶栏以争取 48 px：违背面板“不遮挡顶栏的 AI 命令入口”的设计（`ai-interpret.css:2`），且 768 px 仍不够。

**代价**：DOM 多一层 `div`；内容区有 4 px 上内边距用来容纳焦点框（`:focus-visible` 外框 2 px + 偏移 2 px，`base.css:34–37`），标题区下内边距相应减到 8 px，两者合计仍为 12 px，静止时版面与现状相同。

**失效条件**：验收 #1–#3 在 CI 的 Linux Chrome 或真实 Windows Chrome 上任一组合不满足时，停下报 PO，不自行放宽断言，不改用 (b)。

## 范围

要求如下，行号对应 `6c55a3c`。

1. **`interpret-panel.tsx`**：在 `<header>…</header>`（`:63–69`）之后、`</aside>`（`:106`）之前，把 `:70–105` 的全部内容包进 `<div className="ai-interpret-body">`。`aside` 的 `ref`、`tabIndex`、`aria-labelledby`、`aria-busy`、`onFocus`/`onBlur`、`onKeyDown`（`:52–61`）不动；`header` 内容不动；`useSendFocus` 不动。新 `div` 不加 `role`、`tabIndex` 或可访问名：它不是新的地标，也不是新的 Tab 停靠点（内容区总有可聚焦后代——`details` 的 `summary`，或 AI 关闭时的指南链接 `:72`——Chrome 不会把它当作可聚焦的滚动容器）。
2. **`ai-interpret.css`**：加注释 `UI-22 (D1270)`；同步把文件头注释 `:2` 的“内容超出时面板自身纵向滚动”改为“标题区固定，其余内容在面板内纵向滚动”。改动如下：
   - `.ai-interpret`（`:13–24`）：加 `display: flex; flex-direction: column;`，`overflow: auto` 改为 `overflow: hidden`，`padding` 改为 `0`；`position`、`inset`、`z-index`、`width`、边框、背景、阴影不变。**`width: min(100vw, …)` 必须留在这条规则里**：`packages/web/test/action-interpret.test.tsx:238` 用正则检查它。
   - `.ai-interpret > header`：加 `flex: none; margin: 0; padding: var(--space-4) var(--space-5) var(--space-2);`（原 `:29–36` 的 flex 排列不变）。
   - 新增 `.ai-interpret-body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: var(--space-1) var(--space-5) var(--space-4); }`。
   - `:25–26` 的选择器 `.ai-interpret > *` 改为 `.ai-interpret-body > *`（`.ai-interpret form > *` 保留），使内容区子元素的下外边距与现状相同。
3. 颜色、间距只取主题变量（`ai-interpret.css:1`）；不引入 `overscroll-behavior`、容器查询或新令牌。

## 不在范围

- 各页面的 ✦ 按钮与 `InterpretButton`（`interpret-button.tsx`），包括阻断态 `blocked=`；
- 面板宽度、1180 px 让位与以下覆盖（D947，`ai-interpret.css:6–12`）、390 px 全宽；
- 标题区英文折成两行（本项只保证两行时仍整体在视口内）；
- 答案文字、claim、解读范围、D990 长度表；
- `docs/demo/**`、Demo 捕获脚本与截图（见“与 Demo 的隔离”）。

## 冲突域

- 本项改：`packages/web/src/ai-interpret/interpret-panel.tsx`、`packages/web/src/ai-interpret/ai-interpret.css`、`packages/infra/test/http/ai-interpret-layout-gui.slow.test.ts`、`packages/infra/test/support/ai-interpret-layout.ts`（面板测试的几何辅助函数，只追加）。
- 与 ② FAMA-69、③ UI-18 第 7 步不相交（`S73.md:51`）；④ 在 ①②③ 合并后开工，不改面板（`S73.md:52`）。
- **不新增测试文件**，`scripts/test-shard-weights.json` 不变（现有键 `:214`、`:380`）。若实现中确需新文件，必须在该文件追加其键，后合并者 rebase（`S73.md:51`）。

## 测试

### slow GUI：`packages/infra/test/http/ai-interpret-layout-gui.slow.test.ts`

现有 `expectInView`（`support/ai-interpret-layout.ts:58–74`）检查的是 `.grid-wrap` 内数值单元格的**横向**位置与面板左缘，不适用于面板自身的纵向位置。在同一支持文件中、`expectOverlay`（`:89–96`）之后追加一个辅助函数：

- `expectPanelChrome(page, panel, name)`：取面板内 `h2#ai-interpret-title` 与收起按钮（`interpretLabels[lang].collapse`）的 `getBoundingClientRect()`，断言 `top ≥ --appbar-h` 的像素值且 `bottom ≤ innerHeight`，`left ≥ 0` 且 `right ≤ innerWidth`；`h2` 与收起按钮 `scrollWidth ≤ clientWidth + 1`；`aside` 自身 `scrollHeight ≤ clientHeight + 1`（`aside` 不再滚动）。
- `expectAnswerReachable(panel, name)`：在 `.ai-interpret-body` 内对 `.ai-interpret-answer` 先 `scrollIntoView({ block: "end" })`，断言其 `bottom ≤` 内容区可视下缘（`top + clientTop + clientHeight`，允许 0.5 px）且 `≤ innerHeight`；再 `scrollIntoView({ block: "start" })`，断言其 `top ≥` 内容区可视上缘；两次之后都再调用 `expectPanelChrome`。

新增用例（放在 MA-8 一例 `:134–142` 之后）：

1. **`test.each([{ zh, red }, { en, green }])` “FA-35：标题与收起按钮常驻，答案可滚到首末行”**：
   - `teachingOn(page, language, theme)`（`support/textbook-walkthrough.ts:96`），使答案含教学段，与截图 112 同条件；
   - **先** `setViewportSize({ width: 1440, height: 900 })`，再 `openSample(page, language, "FA-35")`，按 `errorCorrection{Zh,En}["erc.explain"]` 的可访问名（`ErrorCorrection.tsx:110–111`）用 `openAnswer` 打开并等答案。答案到达时焦点移到答案（`interpret-panel.tsx:145`）——这正是 N2 的复现路径——此时立即 `expectPanelChrome`；
   - 依次在 **1440 × 900、1440 × 768、1440 × 1000** 下 `expectPanelChrome` 与 `expectAnswerReachable`；1440 × 768 时另断言 `expectNoOverflow`；
   - 键盘（1440 × 768）：聚焦提问框，`Shift+Tab` 两次，断言焦点依次到 `summary`、收起按钮（中间没有多出的停靠点），收起按钮在视口内；再把焦点放回答案，按 `Escape`，面板 `detached`，焦点回到 ✦（同 `:215–216` 的写法）。
2. **扩展 `:200–221`（1024 × 844、390 × 844 覆盖）**：在 `expectOverlay`（`:211`）之后加 `expectPanelChrome`。Esc 与收起的焦点断言不改。

不改：现有 FA-5、MA-8、FA-30/MA-1 用例；`packages/web/test/ai-interpret-panel.test.tsx`（Esc 收起与焦点 `:115–124`、FOCUS-03 各例 `:149–203`）、`ai-interpret-abort-key.test.tsx`、`ai-interpret-on-panel.test.tsx`、`action-interpret.test.tsx:229–239`，都必须不改而通过。

**不加 jsdom 用例**：jsdom 不做布局，只断言新 `div` 或类名存在等于检查常量；Esc 从内容区冒泡由上面的真实 Chrome 用例覆盖。

只在 CI 跑。

## 真实 Chrome 自查（D1253 ①）

适用条件见 `S71.md:124`。

- **往返：不适用**。本项不改公司切换、输入校验与 ✦ 的阻断；面板挂载与懒加载路径不变（`interpret-button.tsx:5`、`:58–72`）。
- **窄屏与多尺寸：适用**（本项改的就是面板版式；“窄屏”一项原指结果表标签列，本项按面板标题区解释）。在真实 Windows Chrome 打开 FA-35，教学说明开，生成演示答案后：
  1. **1440 × 900**（复现 112）、**1440 × 768**、**1440 × 1000**，中文红、中文绿、英文红、英文绿各一次：DevTools 控制台取 `h2#ai-interpret-title` 与收起按钮的 `getBoundingClientRect()`，确认 `top ≥ 48`、`bottom ≤ innerHeight`；`aside.scrollHeight ≤ aside.clientHeight + 1`；在内容区滚到底，答案末行与边界说明在视口内且标题仍在；滚回顶，答案首行可见。每种尺寸各截一张（共至少 12 张；英文两行标题区各一张）。
  2. **1180 × 768 与 1179 × 768**：让位与覆盖同改前（D947），标题常驻。
  3. **390 × 844**，中英各一次：面板全宽、页面不横向溢出，标题区在视口内，内容区可滚到答案末行。
  4. **键盘**（1440 × 768）：Tab / Shift+Tab 能到收起按钮，内容区本身不是 Tab 停靠点；在答案上按 Esc 收起，焦点回到 ✦；再在提问框中按 Esc，同样收起且焦点回到 ✦。
  5. **经典滚动条**（Windows 设置“始终显示滚动条”）下重做 1440 × 768 英文一次：滚动条只出现在内容区旁，标题区与收起按钮不被挤压。
- 数值与截图写进 PR 正文；不适用项写上面的理由。这是开发自查，不替代独立 QA。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | **1440 × 768、1440 × 900、1440 × 1000**，中英文：答案到达后与内容区滚到任意位置时，面板标题与收起按钮的矩形都在顶栏之下、视口之内；`aside` 自身不滚动 | slow 用例 1（zh-red、en-green 各三种高度）；自查第 1 项 4 种组合 |
| 2 | 同上三种高度：答案正文首行与末行都能在内容区内滚到可视范围（`scrollIntoView` 后矩形在内容区可视区与视口内） | slow 用例 1；自查第 1 项 |
| 3 | 1024 × 844 与 390 × 844：面板仍覆盖内容（`expectOverlay`），390 px 全宽、不横向溢出，标题区在视口内；1180 px 起让位不变 | slow `:200–221` 扩展；现有 FA-5 用例；自查第 2、3 项 |
| 4 | 键盘不变：Esc（在 `aside`、答案、提问框上）收起后焦点回到 ✦；收起按钮可经 Tab 到达；内容区不增加 Tab 停靠点；FOCUS-03 焦点移动不变 | slow 用例 1 与 `:200–221`；`ai-interpret-panel.test.tsx` 不改且通过；自查第 4 项 |
| 5 | 标题 `h2` 与收起按钮不截断：`scrollWidth ≤ clientWidth + 1` | `expectPanelChrome` |
| 6 | 只改“冲突域”中的 4 个文件；`interpret-button.tsx`、各页面文件、文案与契约不在 diff 中；不新增测试文件 | `git diff --stat <base>` 贴 PR 正文 |
| 7 | bundle 按下节 `budgets` 运行 `Bundle measure` 工作流，作业成功 | run 链接与工件 |
| 8 | 请求评审前，最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或写明仍在跑的项（D1223 ④）；DoD 逐条勾选，自查结果与“往返不适用”的理由写进 PR 正文（D1230） | run 链接；PR 正文 |
| 9 | **独立 QA**：Demo 窗口外、真实 Windows Chrome，独立重做自查第 1 项中 **1440 × 768** 与 **1440 × 900** 的中文绿、英文红，及第 3、4 项；另选一个开发自查以外的 ✦（如 MA 计算器一页），确认标题常驻、答案可滚到末行 | QA 回执 |

**为什么需要独立 QA**：面板是全部 88 个解读范围的共同出口（`S73.md:18`），结论取决于真实视口高度、字体与滚动条样式；CI 断言跑在 Linux 字体与覆盖式滚动条上，jsdom 不做布局（`S73.md:43`）。

## 首屏与 bundle

| 项 | 预算 | 推导 |
| --- | --- | --- |
| 首屏 | **±0** | 面板组件与 CSS 都只在懒加载 chunk（`interpret-button.tsx:5`、`interpret-panel.tsx:17`、`ai-interpret.css:1`）；`InterpretButton` 不改 |
| 路由与 chunk `src/ai-interpret/interpret-panel.tsx` | 各 **+32** | 只多一个带类名的 `div` 包裹（约 45 个原始字符），gzip-9 ≤ +32 B |
| `assets/interpret-panel.css` | **+128** | 新增 1 条规则、改 3 条规则约 200 个原始字符；基线 494 B gzip |
| 其余（含 `_interpret-button.js` 与所有页面路由） | ±0 | 未列出即须 ±0（`scripts/measure/README.md:85`） |

本项的 `budgets`（整串原样填入；语法见 `scripts/measure/README.md:75–85`）：

```text
--first-screen 0 --route src/ai-interpret/interpret-panel.tsx=+32 --chunk src/ai-interpret/interpret-panel.tsx=+32 --chunk assets/interpret-panel.css=+128
```

- **键名已在实际报告中核对**：v0.47.0 首屏所用的 `Bundle measure` run [49891717556](https://github.com/lingshf/ai-native-erp/actions/runs/49891717556)（`docs/release/v0.47.0-release-notes.md:28`）的预算表含 `| route | src/ai-interpret/interpret-panel.tsx |`、`| chunk | src/ai-interpret/interpret-panel.tsx |`、`| chunk | assets/interpret-panel.css |`（gzip 494 B）与 `| chunk | _interpret-button.js |` 各行（`gh run view 49891717556 --log` 可查）。写了不存在的键会以退出码 2 失败。
- S73 只规定本项首屏 ±0（`S73.md:67`）；路由与 CSS 的小幅增加由本书推导，TL 已随 D1270 批准。任何一项超出预算：停下报 PO 与 TL，不自行放宽。PR 正文附 run 链接、作业摘要中的 `budgets:` 行与 `RESULT` 行。

## AI 能力在界面上的体现

1. **在哪里看到 ✦、按下后看到什么**：本项不新增 ✦。所有页面的 ✦ 打开同一面板（`interpret-button.tsx:58–72`）；改后在 1440 × 768 / 900 / 1000 下，用户在读答案的任何位置都能看到面板标题、演示徽章与收起按钮。以 FA-35 为例：按“✦ 解读前期差错更正”后，答案引用页面上的 500,000.00、125,000.00、375,000.00 等数字并说出“重要差错追溯重述”的判据（截图 112），读到末行时标题不再被滚出。
2. **被阻断的 ✦**：不涉及。阻断写法 `blocked=`（`interpret-button.tsx:49–50`，`aria-disabled` 与 `title`）不改；被阻断时面板不打开，本项版式无从作用。
3. **claim 文字**：不涉及。答案文字与页面论断来源不变（规则 31），本项只改容器；中英由同一组件呈现。
4. **如何让已有 ✦ 更易读**：标题区内的演示徽章“演示 AI · 脚本，非模型”（`interpret-panel.tsx:65`）随标题常驻，用户在读到答案末行时仍能看到“这不是模型回答”的提示与收起按钮；答案在自己的区域内滚动，滚动条只覆盖可滚动的部分，长答案与短答案的版式一致。

## 可读性

1. **不截断**：面板标题 `h2` 与收起按钮 `scrollWidth ≤ clientWidth + 1`（验收 #5）；390 × 844 面板打开时 `expectNoOverflow`（验收 #3）。答案正文沿用 `overflow-wrap: anywhere`（`ai-interpret.css:57–61`），不改。
2. **在视口内**：**1440 × 768、1440 × 900、1440 × 1000** 三种高度（另加 390 × 844）下，面板标题与收起按钮的 `getBoundingClientRect()` 在顶栏之下、视口之内；答案首行与末行都能在内容区内滚到可视范围，且滚动后标题与收起按钮仍在视口内（`expectPanelChrome`、`expectAnswerReachable`，验收 #1–#3）。现有 `expectInView` 只管 `.grid-wrap` 内的横向位置，故新增上述辅助函数。
3. **中英、红绿**：自查第 1 项在三种高度下各覆盖中文红、中文绿、英文红、英文绿四种组合并截图；新增规则只用 `--space-*` 令牌，颜色规则不变。
4. **答案长度**：不改答案；D990 上限 1,200 字符（`design/roadmap.md:99`）。结构上界（推断）：中文最坏约 48 行 960 px、英文约 21 行 420 px，中文最坏答案超过 768 px 高时的可滚动区（约 604–640 px），这正是要求“答案独立滚动、可滚到末行”而不是“整段答案在屏”的原因。
5. **键盘**：Tab / Shift+Tab 能到达收起按钮，内容区不增加 Tab 停靠点；Esc 在面板内任意位置收起面板，焦点回到 ✦（验收 #4；`interpret-panel.tsx:59–61`、`interpret-button.tsx:67`）。

## 与 Demo 的隔离

- 本项不改 `docs/demo/**`、不碰 Demo 端口与数据目录（`S73.md:76–77`）。
- **交版本管理的提醒**：本项改变所有 ✦ 截图中面板打开后的版式。v0.48.0 捕获脚本须按新版式重拍面板截图（至少 112 类“答案末行在屏”的镜头），开窗前按 [Demo 模板要求 30](../../docs/demo/TEMPLATE.md) 静态清扫（D1223 ①）；v0.47.0 run-through 中“112 en-green 标题被裁、已接受”（`run-through.md:58`）一条在 v0.48.0 不应再出现，若仍出现则按缺陷回报。本项 PR 不改捕获脚本。

## 证据

```powershell
$env:PYTHONIOENCODING='utf-8'; python design/tasks/UI-22-evidence/measure-ui22.py
```

输出全文见 [`UI-22-evidence/measure-ui22.out.txt`](UI-22-evidence/measure-ui22.out.txt)，摘要如下：

```text
.ai-interpret { position: fixed; inset: var(--appbar-h) 0 0 auto; overflow: auto; ... }
<aside> direct children (in order): <header {state.off <QuestionForm {state.pending {state.error {state.result
answer receives focus when a request ends: True
header block (desktop) 64px, (<=760px) 72px; answer text width 353px
D990 worst answer 1200 chars, zh: 48 lines x 20 = 960px; en: 21 lines x 20 = 420px
768px: panel 720px, scrolling region 640px ... 900px: 852/772 ... 1000px: 952/872
```

脚本用 `git show 6c55a3c:<path>` 读取 CSS 与 tsx；文字宽度依赖 Pillow 与 Windows 字体。英文标题区两行（约 100 px）的推断来自截图 112 与 `base.css:41`、`ai-interpret.css:35`，不由脚本输出。开工时在实际 base 上把 `BASE` 改为该提交后重跑；“FACTS”部分不符时，停下报 PO。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1270 | UI-22 设计（TL 已裁定，照提议通过，含懒加载 chunk 预算）：<br>① 根因：面板 `aside` 是唯一滚动容器（`ai-interpret.css:13–24`），标题区是它的子元素；答案到达时 `focus()` 与长答案把标题滚出视口；<br>② 采用 (a)：面板改纵向 flex，`header` `flex: none`，其余内容包进 `.ai-interpret-body`（`flex: 1 1 auto; min-height: 0; overflow: auto`），`aside` 改 `overflow: hidden`；内容区上内边距 4 px 容纳焦点框，静止版面不变；不采用 sticky 标题、答案限高、滚回顶部或覆盖顶栏；<br>③ 不改宽度、1180 px 让位与以下覆盖（D947）、390 px 全宽、✦ 按钮、焦点逻辑与 Esc；<br>④ 测试只扩展 `ai-interpret-layout-gui.slow.test.ts`，在 `support/ai-interpret-layout.ts` 追加 `expectPanelChrome` 与 `expectAnswerReachable`，覆盖 **1440 × 768 / 900 / 1000** 与 1024、390 × 844；不新增测试文件，不加 jsdom 用例；<br>⑤ D1253 ①：往返不适用，多尺寸（含 768 px 高）与键盘适用；需要独立 QA；<br>⑥ bundle：首屏 ±0，`src/ai-interpret/interpret-panel.tsx` 路由与 chunk 各 +32，`assets/interpret-panel.css` +128，其余 ±0；<br>⑦ v0.48.0 Demo 须重拍面板截图（交版本管理，本项不改） | 界面 | 本文；`UI-22-evidence/measure-ui22.out.txt`；S73 ①（D1268、D1269）；`run-through.md:58`；D947；D990；run 49891717556 |
