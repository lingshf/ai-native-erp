# UI-21：公司页教学样例表格的 ✦ 列在 AI 面板展开时被裁

- 来源：[S72](S72.md) 有序 Backlog ⑥（`S72.md:48`，D1266，冲刺加选项，`S72.md:131`）；观察出自 v0.46.0 Demo 证据 #1084（合并为 `dcab841`）。本任务书的设计决定为 **D1267（PO 提议，TL 已裁定，照提议通过）**。
- 基线：main `9c78cc6`（`9c78cc66d51b70035a832167605b0694b8265df5`，#1086 合并后）。凡描述现有代码的句子都附 `9c78cc6` 上核对过的 `path:line`（规则 18）。**开工与 rebase 时在实际 base（④ UI-18 第 6 步合并后的 main）上重核**，不符时停下报 PO。
- 开工前 PR 正文第一行写“任务书：`design/tasks/UI-21-textbook-star-column.md` @ `<main 上的提交>`”（规则 22）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1230、D1231 与 D1253 ①（适用项见“真实 Chrome 自查”）。
- 本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 只改公司页教学样例表格的 CSS 与滚动容器的一个类名：不加迁移，不改契约、文案键、✦ 行为、解读范围与可访问名。独立 QA：**需要**（理由见“验收”）。
- **开工顺序**：S72 位 1 的第三项（`S72.md:63`：② → ④ → ⑥），由 UI-18 开发 session 承接，**④ 合并后开工**。

## 背景与根因

### 现象（事实，截图）

v0.46.0 截图 `docs/demo/v0.46.0/shots/110-ui20-grouped-catalogue-en-green-1440.png` 与 `-zh-red-1440.png`、`01-catalogue-60-*`（v0.45.0 的 `01-catalogue-56-*` 同样）：1440 px、AI 解读面板展开时，表格最右的“AI 讲解 / AI explanation”列（`tb.explainColumn`）与每行“✦ 讲解这个例子 / ✦ Explain this example”按钮在卡片右缘处被切断。

- 卡片内容区在像素上是 x = 280–988，宽 708 px（= 1440 − 侧栏 248 − 面板 420 − `main` 左右内边距 2 × 32）。
- `01-catalogue-60-en-green` 中的列宽依次约为 168 / 248 / 190 / 74 px，✦ 按钮从 x ≈ 972 开始，只露出约 16 px。zh-red 的 110 号截图中，✦ 按钮从 x ≈ 885 开始，露出“✦ 讲解这个例”，“子”被切掉。
- 切口是硬切，**没有省略号**。中文表头是“AI 讲解”（`company-labels.ts:119`），不是“AI 解读”；英文是“AI explanation”（`:57`）。

### 根因

**事实**（CSS 读自 `9c78cc6`；数字由 [`UI-21-evidence/measure-ui21.py`](UI-21-evidence/measure-ui21.py) 复算，输出见 [`.out.txt`](UI-21-evidence/measure-ui21.out.txt)）：

1. **不是裁剪，是能横向滚动但没有提示。** 表格放在 `<div className="grid-wrap">` 中（`textbook-samples.tsx:67`）。`.grid-wrap` 的规则是 `overflow: auto`（`theme/components.css:522–528`），所以内容可以滚动。外层 `.card` 是 `overflow: hidden`（`:489–495`），但卡片本身不比 `main` 宽。容器没有 `scroll-hint`，所以右缘不出现 F2 渐隐（`components.css:15–26`；`design/reviews/UI-1.md:269`）。横向滚动条在整张表的底部，而这张表很长，滚动条在首屏之外，看起来就像被裁掉了。
2. **最小表宽大于卡片。** 根字号是 14 px（`base.css:7`，`--text-md`），不是 16 px。各列的最小宽度如下：
   - 样例行头 `min-width: 12rem` = 168 px（`companies.css:31–32`，border-box）。
   - 章节列表 `min-width: 16rem` = 224 px，加单元格内边距 24 px，共 248 px（`companies.css:36–37`）。
   - 计算器行的徽章“No company data needed / 无需公司数据”（`textbook-sample-row.tsx:68`）带 `white-space: nowrap`（`components.css:617–631`）。
   - “打开”是 `btn-sm` 按钮，✦ 是 `btn` 按钮（`textbook-sample-row.tsx:74–95`），两者也都是 nowrap（`components.css:75–87`）。
   - 列头 `.grid th` 是 nowrap（`components.css:547–563`）。
   - `td` 内的文字虽然设为 `white-space: normal`（`companies.css:24–29`），但上面这几样不受影响。
3. **可用宽度。** 1440 px 时面板占去 420 px：面板宽度来自 `ai-interpret.css:4`，从 1180 px 起把内容区让出这一宽度（`:8–10`）。主区还要扣去 `main` 的左右内边距（`shell.css:367–374`）。所以面板展开时可用宽度为 708 px，面板收起时为 1128 px。
4. **`main` 继承了 `overflow-wrap: anywhere`**（`shell.css:374`）。如果只把徽章或按钮改成 `white-space: normal`，它们的最小内容宽度会缩到一个字符，字会在词中间断开。所以凡是改为可换行的地方，都必须同时写 `overflow-wrap: normal`。UI-20 处理节标题时用的是同一做法（`companies.css:50–56`）。

**推断**（PIL 用 Windows 字体 Segoe UI Semibold、Microsoft YaHei Bold、Segoe UI Symbol 量文字宽，见 `.out.txt`）：

| 场景 | 可用宽度 | 英文最小表宽 | 中文最小表宽 | 结果 |
| --- | --- | --- | --- | --- |
| 1440，面板展开 | 708 | 878（差 170） | 762（差 54） | 两种语言都要横向滚动，✦ 列看不到 |
| 1440，面板收起 | 1128 | 878 | 762 | 放得下 |
| **1024，面板收起** | 712 | 878（差 166） | 762（差 50） | **同样要滚动（新发现，#1084 未报）** |
| 1024，面板展开 | 712 | — | — | 1180 px 以下面板按设计覆盖内容（D947），不在本项 |
| 390 | 358 | — | — | 单栏，只能滚动 |

推断出的英文列宽（168 / 248 / 186 / 75 / 201）与截图实测（168 / 248 / 190 / 74）相差不超过 4 px，口径可信。Linux CI 的字体不同，所以结论以浏览器断言为准（验收 #1–#3）。

另记：UI-20 任务书按 16 px 根字号写“样例行头 ≥ 192 px”（`UI-20-textbook-grouping.md:126`），实际应为 168 px。本项改了这个下限（见要求 ①），UI-20 的这一条自查数值随之作废。

## 方案比较

| | (a) 加 `scroll-hint`，窄屏把首列固定在左侧 | **(b) 在 `companies.css` 内收窄列下限，徽章与 ✦ 允许折成两行（PO 提议）** | (c) 把“打开”与 ✦ 合并成一个操作列 |
| --- | --- | --- | --- |
| 1440 面板展开 | 仍要滚动，只是有渐隐提示；✦ 不能“完整可见” | 英文 693 ≤ 708（余 15），中文 686（余 22）：**不滚动就能看全** | 英文约 803，仍差约 95，必须叠加 (b) |
| 改动 | `textbook-samples.tsx` 加一个类名；首列 sticky 照 `financial-instruments/bond-payable.css:96–101` | `companies.css` 约 4 条规则加 `textbook-samples.tsx` 一个类名 | 改 `COLUMNS`、表头与行组件，改可访问结构（列头），测试改动多 |
| 复用 | `scroll-hint` 已在 tsx 中出现 96 行（`git grep scroll-hint -- "packages/web/src/**/*.tsx"`） | 同左，另复用 `--radius-lg` 令牌与 UI-20 的 `overflow-wrap: normal` 写法 | 无先例 |
| 风险 | 节标题与章节行头是跨 5 列的 `th[scope=rowgroup]`（`textbook-samples.tsx:120`、`:130`），首列 sticky 会与它们互相影响 | 余量小（15 px），且与字体有关的只有“打开”列与列头；见失效条件 | Tab 顺序与列头名改变，违反“不改可访问名与 Tab 顺序” |

**取 (b)，并加上 (a) 中的 `scroll-hint`（不加 sticky）作为 390 px 的兜底。** 理由：

- 只有 (b) 能让 ✦ 在 1440 面板展开时不滚动就完整可见；
- 改动集中在路由 CSS，DOM 只多一个类名，✦ 的行为、可访问名与 Tab 顺序都不变；
- 1024 px 面板收起时的同一问题也一并解决；
- 不引入容器查询：全仓没有 `@container` 或 `container-type`，引入就是新写法。各条规则在所有宽度下都生效：面板收起时表格宽度有余，自动表格布局会把多出的宽度分给各列，徽章与 ✦ 仍是一行。

**代价**：面板展开且为英文时，✦ 按钮折成两行（“✦ Explain this / example”），计算器徽章折成两行（“No company / data needed”）。行高增加一行字高，只出现在面板展开或 712–880 px 宽这两种情况。样例行头与章节列在窄时多折一两行。

**失效条件**：在 CI 的 Linux Chrome 或真实 Windows Chrome 上，验收 #1 在任一种语言或主题下不满足（例如字体更宽，“打开”列或列头超出余量）时：

1. 先把章节列下限再降 1rem（14 px），只允许做一次；
2. 仍不满足就停下报 PO，改走 (c)，或接受“可滚动加提示”（S72 ⑥ 的验收允许这种做法，`S72.md:48`）。

不自行放宽断言。

## 范围

要求如下，行号对应 `9c78cc6`。

1. **`companies.css`** 写一条注释，标明 `UI-21 (D1267)`，并改以下各处：
   - 样例行头下限：`companies.css:32` 由 `12rem` 改为 `11rem`；
   - 章节列表下限：`companies.css:37` 由 `16rem` 改为 `11rem`；
   - 新增 `.companies .textbook-table .badge` 与 `.companies .textbook-table td:last-child > .btn`：`white-space: normal; overflow-wrap: normal;`；
   - 徽章另加 `min-width: 7rem; border-radius: var(--radius-lg);`。10 px 圆角在单行（22 px 高）时与胶囊形几乎相同，折成两行时为圆角矩形；
   - ✦ 按钮另加 `min-width: 10rem;`。这一宽度保证中文“✦ 讲解这个例子”（推断 133 px）在下限时仍为一行，英文最多两行。
   - 文件头注释“scroll sideways on narrow screens”（`:1–2`）与 `:22–23` 的注释按新做法更新。
2. **`textbook-samples.tsx:67`**：`className="grid-wrap"` 改为 `"grid-wrap scroll-hint"`。表格仍放不下时（390 px，或字体超出余量时），右缘出现 F2 渐隐。

以上选择器都以 `.companies .textbook-table` 开头（`.companies` 见 `Companies.tsx:38`），只作用于本表。不改 `InterpretButton`（`ai-interpret/interpret-button.tsx`）与共用 `components.css`。按钮的可访问名来自其文字内容（`interpret-button.tsx` 中的 `✦ {label}`），换行不改变它。

## 不在范围

- 1180 px 以下面板覆盖内容的设计（PANEL-01，D947），以及 1024 px 面板展开时被覆盖的列；
- 390 px 下让 5 列全部显示，或固定首列（理由见方案比较 (a)）；
- 文案（`company-labels.ts`）、列数与顺序、“打开”的样式、行组件结构、✦ 行为；
- 教材共享面：`catalogue.ts`、`catalogue-fa.ts`、`textbook/index.ts`、`demo-textbook.ts`、`demo-textbook.test.ts`、`docs/user/teaching-samples.md` 等。这些文件由 S72 ①③⑤ 并行修改，它们只加样例行，不改表格版式。

## 冲突域

- 本项改：`packages/web/src/companies/companies.css`、`packages/web/src/companies/textbook-samples.tsx`、`packages/infra/test/http/companies-textbook-gui.slow.test.ts`；
- 与 ①③⑤ 的教材共享面不相交，与 ④ 不相交（④ 改的是成本核算子组）；
- **不新增测试文件**，因此 `scripts/test-shard-weights.json` 不变。

## 测试

**slow GUI 测试**：在 `packages/infra/test/http/companies-textbook-gui.slow.test.ts` 中复用 `packages/infra/test/support/ai-interpret-layout.ts` 的 `expectInView`（`:58`，#1058）与 `expectNoOverflow`（`:77`）。

- 不用 `expectFrameClear`（`:40`）：它先把容器滚到最右再检查，证明不了“不滚动就能看见”。
- 下文 `STAR = 'thead th:last-child, td:last-child > .btn'`。`expectInView` 用每个元素 `closest(".grid-wrap")` 的可视右缘与面板 left 作判据，所以列头和按钮都适用。

1. **中文、红色（扩展现有测试）**：在 FAMA-09 那一例中，`explain(page, sampleRow(page, "FA-2"))`（`:185`）之后、收起面板（`:189`）之前，加以下断言：
   - `await expectInView(samples(page), panel, "zh-red 1440 open", STAR)`；
   - 该列头 `scrollWidth ≤ clientWidth + 1`；
   - `.grid-wrap` 的 `scrollWidth ≤ clientWidth + 1`。

   收起面板后再断言一次 `.grid-wrap` 不能横向滚动（1440 面板收起）。然后 `page.setViewportSize({ width: 1024, height: 1000 })`，再断言一次（1024 面板收起），之后恢复 1440。
2. **英文、绿色（同一文件新增一例）**：放在 FAMA-09 一例之后、`:215` 那一例之前，复用前面生成的 TB04–TB06。用 `runCase({ …, language: "en", theme: "green" })`，打开 `#/companies?company=TB04`，按英文 ✦ 的可访问名（`✦ ${companyEn["tb.explain"]}`）点开 FA-1 一行，等面板出现后做第 1 条中的三项断言。然后收起面板，在 1024 px 再断言一次。最后设为 390 × 844，断言 `expectNoOverflow(page, …)`，且表格容器的类名含 `scroll-hint`。
3. **不变项**：现有断言按可访问名定位 ✦、“打开 MA-18”等链接、行头（`:67–71`、`:94`、`:169`、`:192`），以及 `packages/web/test/companies.test.tsx`、`textbook-sample-host.test.tsx`、`textbook-sample-link.test.tsx`，都不改，且都必须通过。可访问名、列数与 DOM 顺序都不变。
4. **不加 jsdom 组件测试**：jsdom 不做布局；只断言类名就是在检查常量。

只在 CI 跑。

## 真实 Chrome 自查（D1253 ①）

适用条件见 `S71.md:124`。

- **往返：不适用**。本项不涉及公司切换与懒加载 ✦，换公司时表格结构不变（理由同 UI-20，`UI-20-textbook-grouping.md:123`）。
- **窄屏与多宽度：适用**。本项改的就是这张表的列宽。在真实 Windows Chrome 中打开 `#/companies?company=TB04`，生成样例公司后检查以下情况：
  1. 1440 × 1000、面板展开，中文红、中文绿、英文红、英文绿各一次：在 DevTools 控制台对 ✦ 列头与每个 ✦ 按钮取 `getBoundingClientRect().right`，确认都 ≤ `.grid-wrap` 的可视右缘，且都 ≤ 面板的 `left`；列头 `scrollWidth ≤ clientWidth + 1`；`.grid-wrap` 的 `scrollLeft` 为 0 且不能横向滚动。英文 ✦ 按钮为两行、中文为一行，各截一张图。
  2. 1440 面板收起、1024 面板收起，中英文各一次：表格不能横向滚动，徽章与 ✦ 在 1440 时为一行。
  3. 1024 面板展开：面板覆盖内容右部，与改前相同（D947），截一张图作记录，不计为缺陷。
  4. 390 × 844，中英文各一次：页面与 `main` 不横向溢出；表格在 `.grid-wrap` 内滚动，右缘有渐隐；滚到最右时渐隐消失。
- 数值与截图写进 PR 正文；不适用项写上面的理由。这是开发自查，不替代独立 QA。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 1440 × 1000、面板展开，中文与英文：✦ 列头与每行 ✦ 按钮（含禁用的那种）的 `getBoundingClientRect().right` ≤ 所在 `.grid-wrap` 的可视右缘（left + clientLeft + clientWidth，允许 0.5 px）且 ≤ 面板的 `left`；不滚动（`expectInView`） | slow 测试（zh-red、en-green）；自查 4 种组合 |
| 2 | 同一条件下，✦ 列头 `scrollWidth ≤ clientWidth + 1`；`.grid-wrap` 的 `scrollWidth ≤ clientWidth + 1` | 同上 |
| 3 | 1440 与 1024 面板收起，中英文：`.grid-wrap` 不能横向滚动；1440 时徽章与 ✦ 为一行 | slow 测试（是否能滚动）；自查截图（是否一行） |
| 4 | 390 × 844：`expectNoOverflow` 通过；表格容器带 `scroll-hint`，可滚动时右缘有渐隐 | slow 测试；自查截图 |
| 5 | ✦ 行为、可访问名、Tab 顺序、列数与列头文字不变：现有 slow 测试与 `companies.test.tsx`、`textbook-sample-host.test.tsx`、`textbook-sample-link.test.tsx` 不改且通过；`git diff` 中 `textbook-sample-row.tsx`、`company-labels.ts`、`interpret-button.tsx`、`components.css` 为空 | CI；PR 正文贴 `git diff --stat` |
| 6 | 只改范围中列出的 3 个文件，不新增测试文件；教材共享面的文件不在 diff 中 | `git diff --stat <base>` |
| 7 | bundle 按下节的 `budgets` 运行 `Bundle measure` 工作流，作业成功 | run 链接与工件 |
| 8 | 请求评审前，最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或在请求中写明仍在跑的项（D1223 ④）；DoD 逐条勾选，自查结果与“往返不适用”的理由写进 PR 正文（D1230） | run 链接；PR 正文 |
| 9 | **独立 QA**：在 Demo 窗口外、真实 Windows Chrome 上，按“真实 Chrome 自查”的第 1、2、4 项独立重做：1440 面板展开时中文绿、英文红至少各一次，选开发自查截图以外的样例行；再确认按 ✦ 仍打开该样例的面板，Esc 收起后焦点回到 ✦ | QA 回执 |

**为什么需要独立 QA**：本项是用户可见的版式修正。结论取决于真实字体宽度，而推断的余量只有 15–22 px。CI 的几何断言跑在 Linux 字体上，jsdom 不做布局，所以 Windows Chrome 上的中英文、红绿主题只能由真实浏览器确认。UI-20 改同一张表时也要求了独立 QA（`UI-20-textbook-grouping.md:8`）。

## 首屏与 bundle

| 项 | 预算 | 推导 |
| --- | --- | --- |
| 首屏 | **±0** | 公司页是懒加载路由（`app/lazy-pages.ts:65–66`）；`companies.css` 只由 `Companies.tsx:10` 引入，是路由 CSS，不进首屏 |
| 路由与 chunk `src/companies/Companies.tsx` | 各 **+32** | 只多一个类名 `" scroll-hint"`（12 个字符），gzip-9 后不超过 +32 B |
| `assets/Companies.css` | **+256** | 改 2 个值，新增约 4 条规则；与 UI-20 改同一文件时的预算相同（`UI-20-textbook-grouping.md:150`，实测 +96） |

`budgets` 的语法见 `scripts/measure/README.md:75–85`。路由新增只计 JS 闭包，路由 CSS 单独列出，见同一文件“口径”一节。本项的 `budgets`（整串原样填入）：

```text
--first-screen 0 --route src/companies/Companies.tsx=+32 --chunk src/companies/Companies.tsx=+32 --chunk assets/Companies.css=+256
```

- **键名已在实际报告中核对**：UI-20 的 run 49737347137（#1076）用 `src/companies/Companies.tsx` 与 `assets/Companies.css` 两个键运行成功，`RESULT: PASS`。写了不存在的键会以退出码 2 失败。
- S72 只规定本项首屏 ±0（`S72.md:77`）。路由与 CSS 的小幅增加由本书按上表推导，已随 D1267 由 TL 批准。
- 任何一项超出预算：停下报 PO 与 TL，不自行放宽。PR 正文附 run 链接、作业摘要中的 `budgets:` 行与 `RESULT` 行。

## 证据

```powershell
$env:PYTHONIOENCODING='utf-8'; python design/tasks/UI-21-evidence/measure-ui21.py
```

输出全文见 [`UI-21-evidence/measure-ui21.out.txt`](UI-21-evidence/measure-ui21.out.txt)，摘要如下：

```text
1rem = 14px (html font-size)   nav 248  panel 420  yield from 1180px
th[scope=row] min-width 168px   .textbook-chapters min-width 224px + cell padding 24
table wrapper class: 'grid-wrap' (no scroll-hint)
.grid-wrap overflow: auto
.card overflow: hidden
main overflow-wrap: anywhere
en now: min table 878 ... 1440 panel open: scrolls (-170) ... 1024 panel closed: scrolls (-166)
en proposal {'row': 11, 'chapters': 11, 'badge': 7, 'star': 10}: min table 693 ... 1440 panel open: fits (+15)
zh now: min table 762 ... 1440 panel open: scrolls (-54)
zh proposal ...: min table 686 ... 1440 panel open: fits (+22) ... ✦ button floor 140 vs one-line 133 -> 1 line
```

脚本用 `git show 9c78cc6:<path>` 读取全部 CSS、tsx 与文案；文字宽度依赖 Pillow 与 Windows 字体。开工时在实际 base 上把 `BASE` 改为该提交后重跑；输出中的“FACTS”部分不符时，停下报 PO。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1267 | UI-21 设计（PO 提议，TL 已裁定，照提议通过）：<br>① 根因：`.grid-wrap` 可以滚动但没有提示，最小表宽（英文约 878、中文约 762）大于面板展开时 1440 px 的 708 px 可用宽度；1024 px 面板收起时也是如此；<br>② 采用 (b)：在 `companies.css` 中把样例行头与章节列下限各降为 11rem；徽章与 ✦ 按钮允许折行，改为可换行时同时写 `overflow-wrap: normal`；两者下限分别为 7rem 与 10rem，徽章圆角改用 `--radius-lg`；另给表格容器加 `scroll-hint`，作为 390 px 的兜底，不固定首列；<br>③ 不改 ✦ 行为、可访问名、Tab 顺序、列数与文案，不改共用组件与教材共享面；<br>④ 测试只扩展 `companies-textbook-gui.slow.test.ts`，复用 `expectInView` 与 `expectNoOverflow`，不新增测试文件；<br>⑤ D1253 ①：往返不适用，多宽度与窄屏适用；需要独立 QA；<br>⑥ bundle：首屏 ±0，路由与 chunk 各 +32，`assets/Companies.css` +256；<br>⑦ 失效条件：验收 #1 不满足时，章节列下限可再降 1rem，只允许一次；仍不满足就报 PO，改走 (c) 或接受“可滚动加提示” | 界面 | 本文；`UI-21-evidence/measure-ui21.out.txt`；S72 ⑥（D1266）；#1084；D947；D1257；UI-1 F2；#1058 |
