# S76 ④：窄屏导航带不再粘顶（Backlog 23）

- **来源**：[S76](S76.md) 有序 Backlog ④（D1297 ②），即 [S75 Backlog 23](S75.md#s75-期间新增的-backlog-项d1286)（D1284 ⑦ 追加，D1286 定“先评估 (a)”）；设计决定 **D1301**。
- **冲突域**：
  - 改：`packages/web/src/theme/shell.css` 窄屏段的 `.sidebar` 规则（`:426`–`:432`，加一条声明 + 一行注释）；`packages/infra/test/http/scroll-padding-gui.slow.test.ts`（加用例，改文件头注释）；`packages/infra/test/http/appbar-layout-gui.slow.test.ts:272`–`:282`（一个用例改断言，不加行）；`packages/infra/test/support/scroll-padding-view.ts`（可选：加一个判定函数）。
  - 不改：`shell.css` 的其他规则（顶栏、`--appbar-h`、`.nav` 及分组标签条、图标间距 `--space-2`，D1292）、`theme/base.css`（D1284 的 `scroll-padding-top` 不动）、`theme/tokens.css`、任何 `.tsx`、`ai-interpret/**`、文案、`docs/demo/**`。
  - 不新增测试文件，因此**不改** `scripts/test-shard-weights.json`。
  - 与 ①a（`management/calculator-page.ts` 与 4 个 MA/FA 页面）、①、②、③ 都不相交（TL 已认可，2026-12-20）。
- **基线**：main `219cdf4`（首屏 132,284 B，Bundle measure run [50662760063](https://github.com/lingshf/ai-native-erp/actions/runs/50662760063)，D1297 ⑥）。
  - 凡描述现有代码的句子，都附 `219cdf4` 上核对过的 `path:line`（规则 18）。
  - **开工与 rebase 时在实际 base 上重核**；不符时停下报 PO。
- **PR 正文第一行**（开工前写好）：“任务书：`design/tasks/S76-narrow-nav-band.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)，含 D1223 ②③④、D1230、D1231、D1253 ①（窄屏适用）与 S76“防止打回”新增的两条（验收命令先在基线上跑；字节预算先做原型实测）。
- **本地测试**：只用 `npm run test:local` 或 `test:changed`。GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- **改动性质**：一条 CSS 声明 + GUI 测试。不加迁移，不改契约、文案、计算与 ✦ 行为。
- **独立 QA**：**需要**（窄屏每一页的滚动与导航方式都会变）。范围见“验收”后。

## 来由

- **现象**：侧栏在 `packages/web/src/theme/shell.css:269`–`:276` 为 `position: sticky; top: var(--appbar-h)`。≤ 760 px 的窄屏段（`:416` 起）把外壳改为单列（`:421`–`:425`），侧栏变成顶栏下的一条横向导航带（`.sidebar` 段 `:426`–`:432`，`.nav` 横向滚动 `:433`–`:438`），但**没有撤销粘顶**。于是滚动时导航带一直盖在内容上方。
- **CI 字体实测**（Full run [50667725831](https://github.com/lingshf/ai-native-erp/actions/runs/50667725831)，`scroll-padding-gui.slow.test.ts` 的 `logNavGap` 日志行）：390 px 时 `nav bottom 213`（顶栏 96），760 px 时 `nav bottom 165`（顶栏 48），即导航带高 **117 px**，与 TL 实测一致；761 px 时侧栏在左栏，`nav bottom 900`（整列，不在内容上方）。679、680 px 未在 CI 上测过，由本项的新用例记录（见“测试”）。
- **影响**：
  - D1284 让滚入的目标停在顶栏之下，但 ≤ 760 px 时仍可能停在导航带下面：遮挡区 165 px，≤ 679 px 为 213 px，在 390 × 844 的手机视口上约占四分之一。
  - 不滚入也受影响：阅读长页面时，四分之一屏一直被导航带占着。
- **现有测试与此相关的地方**（`219cdf4`）：
  - `scroll-padding-gui.slow.test.ts:99`–`:100` 的 `UNOBSCURED_FROM = 761` 与 `:113`：≤ 760 px 的用例不检查遮挡（D1284 ⑦）。文件头 `:4`–`:5` 写明“Up to 760 px the sticky nav strip is Backlog 23”。
  - `appbar-layout-gui.slow.test.ts:272`–`:282` 断言“390 px 滚到页底后侧栏粘在 96”，本项会推翻它；该文件今 300 行。
  - `git grep -n -E "sticks at 96|sticky sidebar" 219cdf4 -- packages/infra/test` 为 3 行（`appbar-layout-gui.slow.test.ts:13`、`:272`、`:282`）。

## 设计

在 `shell.css` 窄屏段既有的 `.sidebar` 规则（`:426`–`:432`）中加一条声明：

```css
position: static;
```

- **选 (a)，不选 (b)**，按 D1286 定的评估顺序：
  - (a) 让遮挡从根上消失，手机上阅读区多出 117 px；导航带高度不再影响正确性，不需要令牌，也不怕字体、展开分组或换行让高度失准（D1281 的教训）。
  - (b) 的 `--nav-band-h` + `calc()` 只让滚入目标避开导航带，四分之一屏仍一直被占；高度还须按 CI 字体维护。
  - (a) 的代价是：滚到页中后要先回到页顶才能用导航。设计评审结论是可以接受：顶栏（`shell.css:29` 粘顶）上的 ☆ 收藏、✦ 与公司切换仍然随时可用；窄屏用户在页中切换模块的频率低于阅读与输入；Dynamics 365 的窄屏也把导航收在顶部入口，而不是常驻一条带。所以不需要 (b)。
- **是新决定，不是修订 D1279 ②**：D1279 ②（`design/tasks/S74-narrow-appbar-company.md:199`）只写了“侧栏、✦ 面板与外壳偏移随之”（随 `--appbar-h` 下移），没有要求窄屏导航带粘顶。D1301 补充窄屏侧栏的定位，D1279 ② 原文不变。
- **≥ 761 px 不变**：左栏侧栏仍粘顶（`:269`–`:276`），D1284 ⑦ 的 s3′、s4 照旧。
- **其余声明保留**：`z-index: 4` 对 `position: static` 的网格项仍然有效，无害，不删（只加不减，改动最小）；`top: var(--appbar-h)` 在 static 下不起作用，不另写覆盖。
- **不处理**：导航带本身的横向滚动与分组标签条（`:433`–`:473`）；窄屏是否要加“回到导航”按钮或折叠菜单（若 QA 或用户反馈需要，另记 Backlog，不在本项）。

## 要求

1. **一条声明**：只在窄屏段 `.sidebar` 规则中加 `position: static;`，加一行注释“D1301：窄屏导航带随页面滚走，不遮挡滚入的目标（Backlog 23）”。不新增选择器、不新增媒体查询、不改 `--appbar-h` 与 `base.css`。
2. **只作用于 ≤ 760 px**：761 px 起侧栏仍为 `sticky`。
3. **不改静止版面**：页面首次加载（滚动位置 0）时导航带的位置、高度与外观都不变；只有滚动后的表现变化。
4. **不加 JS**：不在组件里检测滚动或补偿高度。

## 测试

在现有 `packages/infra/test/http/scroll-padding-gui.slow.test.ts`（今 162 行）里加用例，不新建文件：

| 用例 | 宽度 × 语言 × 主题 | 步骤 | 断言 |
| --- | --- | --- | --- |
| s1–s3′ | 原 4 例 | 原步骤不变 | **去掉** `UNOBSCURED_FROM` 门槛：4 例都调用 `expectUnobscured` |
| s7 | 390 zh red；679 en green；680 zh green；760 en red | 打开公司页（`openCompanies`）；对 `catalogueCell` 调用 `scrollIntoView({ block: "start" })`（照 s4，先断言 `room ≥ 0`） | 目标顶边 = `--appbar-h` ± 1；`expectUnobscured` 通过；`.sidebar` 的计算样式 `position` 为 `static`；记录一行日志 `scroll-padding <宽度…>: nav band <height> px`（`.sidebar` 的 `getBoundingClientRect().height`，只记录，不断言） |
| s8 | 761 zh red | 同 s7 | `.sidebar` 的 `position` 为 `sticky`；`expectUnobscured` 通过（左栏不遮挡主内容） |
| s9 | 390 en green | 滚到页底；断言 `.appbar` 顶边为 0（仍粘顶）；对导航带中的菜单搜索框（`.sidebar .nav-search input`，`packages/web/src/app/Sidebar.tsx:113`、`nav-search-box.tsx:41`）调用 `focus()` | 该输入框在视口内且在顶栏之下（`expectInViewport`）：窄屏仍可用键盘回到导航 |

- **s7 须在 base 上失败、在 head 上通过**，沿用 D968 的做法：base 上导航带粘在 `--appbar-h` 下方，盖住刚滚到顶栏下的目标，`expectUnobscured` 报 `ASIDE.sidebar`。PR 正文贴 base 上 390 与 760 px 的失败信息各一次。s8、s9 在 base 与 head 上都应通过（防回归）。
- s7 的日志行即 D1286 要求的 390、679、680、760 px 导航带高度记录；PR 正文抄出这 4 个数。
- `appbar-layout-gui.slow.test.ts:272`–`:282`：用例名改为“the ✦ panel starts below the two-row app bar and the sidebar scrolls away”，`:281`–`:282` 改为断言滚到页底后 `.sidebar` 的 `getBoundingClientRect().bottom ≤ 96`（随页面滚出顶栏之上）；`:13` 的文件头注释同步改掉“sticky sidebar”。面板部分（`:283`–`:287`）不改。**文件行数不增加**（仍 ≤ 300）。
- 文件头注释（`scroll-padding-gui.slow.test.ts:1`–`:6`）改为说明 s7–s9 与 D1301，删去“Backlog 23”的待办说法。
- 测试读 `--appbar-h` 的计算值，不写死 48 / 96（`:282` 的 96 是该用例既有写法，可改为读 `appbarHeight`，不强制）。
- 文件 ≤ 200 行、测试函数 ≤ 80 行。如果超过 200 行，把 s7/s8 合并为一个 `test.each`（宽度表含 761，断言按宽度分支），不另建文件。
- 不改权重文件：两个测试文件已在 `scripts/test-shard-weights.json` 中；Full 实测后若耗时明显变化（超过 D1282 v6 口径的一个整数秒），在同一 PR 更新这两个键的值。

## 真实 Chrome 自查（D1253 ①）

**窄屏：适用**。DevTools 设备模式 390、680 与 760 px，中英各一次：
- 在长页面（公司页的目录、一个计算器）滚到页中：导航带随页面滚走，顶栏仍在；
- 滚到页底后 Shift+Tab 往回到上方字段：字段完整可见，不被任何粘顶元素盖住；
- 回到页顶：导航带外观、横向滚动、分组展开与改前一致；
- 打开 ✦ 面板：位置与改前一致（面板固定在顶栏下，`ai-interpret.css` 不改）。

**宽屏**：1280 px 侧栏仍粘顶，滚动时左栏不动。

**往返：不适用**：不改 ✦ 状态与面板开关逻辑。

结果写进 PR 正文（截图 + 一句结论）。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| v1 | ≤ 760 px（390、679、680、760）：`scrollIntoView` 与聚焦滚入的目标顶边 = `--appbar-h` ± 1，且不被任何粘顶或固定元素遮挡（s1–s3、s7）；`.sidebar` 为 `static` | GUI 测试 |
| v2 | ≥ 761 px：侧栏仍 `sticky`，目标不被遮挡（s3′、s4、s8） | GUI 测试 |
| v3 | s7 在 base 上失败、在 head 上通过；PR 贴 base 失败信息（390、760） | PR 正文 |
| v4 | 窄屏页底时顶栏仍粘顶，导航带的菜单搜索框可聚焦并滚回可见（s9）；`appbar-layout` 改后的用例通过，面板断言不变 | GUI 测试 |
| v5 | 改动只有窄屏 `.sidebar` 一条声明 + 一行注释：`git grep -n "position: static" <head> -- packages/web/src/theme/` 恰 1 行（基线 `219cdf4` 上 0 行，PO 已跑）；`git grep -n "position: sticky" <head> -- packages/web/src/theme/shell.css` 仍为 `:29` 与 `:270` 两行（基线已跑；注释加在 `:426` 之后，这两行行号不变） | PR 正文 |
| v6 | `git grep -n -E "sticks at 96\|sticky sidebar" <head> -- packages/infra/test` 为 0 行（基线 3 行，PO 已跑） | PR 正文 |
| v7 | PR 正文抄出 s7 日志的 390、679、680、760 px 导航带高度（只记录） | PR 正文 |
| v8 | bundle：按下节 `budgets` 运行 `Bundle measure`，作业成功；PR 报 `assets/index.css` 实测增量 | run 链接 |
| v9 | 请求评审前，最终 head 的 CI（含 preflight）与手动 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| v10 | DoD 逐条勾选；D1253 ① 自查写进 PR 正文；勾选与评审状态一致（D1230） | PR 正文 |
| v11 | 独立 QA 按 q1–q4 通过，给出 revision-bound 结论 | QA 报告 |

**独立 QA 需要的理由**：窄屏所有页面的滚动表现与导航方式都变了；“回顶才能导航”是否可接受，要在真实浏览器里由非作者确认。

**QA 范围**（真实 Chrome）：
- **q1**：390 与 680 px，中英、红绿：长页面滚到页中，导航带随页滚走、顶栏仍粘顶；滚到页底后 Shift+Tab 往回，字段完整可见。
- **q2**：760 与 761 px 对比：760 导航带滚走，761 左栏侧栏粘顶不动。
- **q3**：窄屏回到页顶后，导航带的横向滚动、分组展开、菜单搜索与改前一致；✦ 面板开关与位置不变。
- **q4**：首次加载的版面、页面总高度与改前一致。若 QA 认为“回顶才能导航”明显妨碍使用，记为观察并报 PO，由 PO 决定是否另立 Backlog，不在本项改 (b)。

**给版本管理（Demo）**：静止版面不变；在页中截图的窄屏捕获不再出现导航带（预期变化）。现有捕获脚本 `ui-scenes.mjs` 的 115e 场景（`docs/demo/v0.49.0/scripts/capture/ui-scenes.mjs:195`–`:201`）为避开“粘顶导航带”而回滚页面，改后这段计算的遮挡量 ≤ 0，不再滚动，属无害空操作；版本管理在下次开窗前的静态清扫中确认，并可删去这段及其注释。

## 首屏与 bundle

| 项 | 预算 |
| --- | --- |
| 首屏 JS | **±0**，基线 132,284 B（只改 CSS；D1276 ②：首屏指标只计 JS） |
| `assets/index.css` | **≤ +32 B**（gzip，D1297 ⑥）。**PO 原型实测 +5 B**：在 `219cdf4` 上 `npm run build`，取产物 `assets/index-*.css`（gzip-9 为 3,381 B），在窄屏 `.sidebar{z-index:4;…}` 规则中插入 `position:static;`（+16 B 原始），gzip-9 差 +5 B。**PR 正文须报实测增量**；超过 +32 B 停下报 PO 与 TL，不自行放宽 |
| 各路由 JS 与 CSS chunk | ±0 |

本步的 `budgets`（整串原样填入，语法见 `scripts/measure/README.md`）：

```text
--first-screen 0 --chunk assets/index.css=+32
```

- 键名 `assets/index.css` 沿用 D1279 与 D1284（`S75-scroll-padding.md`“首屏与 bundle”）。
- 任何一项超出：停下报 PO 与 TL。PR 正文附 run 链接、`budgets:` 行与 `RESULT` 行。

## AI 能力在界面上的体现

1. **✦ 在哪里**：顶栏 ✦ 仍粘顶，窄屏滚到任何位置都能点；本项不改按钮、快捷键与焦点去向。
2. **键盘用户看得到 ✦ 与解读对象**：窄屏下页面内的 ✦ 按钮与被解读的字段在聚焦滚入时不再被导航带盖住（v1）；✦ 面板布局不变。
3. **不涉及**：不改 AI 请求、scope、答案长度（D990）与 claim 文字（规则 31）。

## 可读性

1. **在视口内**：所有宽度上滚入目标都不被遮挡（v1、v2），D1284 ⑦ 的窄屏例外就此取消。
2. **中英、红绿**：s7 的 4 个宽度覆盖四种组合；不写颜色值。
3. **键盘**：窄屏 Shift+Tab 往回的目标完整可见；导航带可用键盘回到（s9）。
4. **代码**：
   - CSS 只加一条声明 + 一行注释；`shell.css` 今 480 行，改后 ≤ 482 行。
   - `scroll-padding-gui.slow.test.ts` ≤ 200 行；`appbar-layout-gui.slow.test.ts` 不增行；每个函数 ≤ 80 行、嵌套 ≤ 3 层；新增重复 0 处（s7 复用 s4 的 `room` 计算时抽成一个函数，不复制）。
   - 若加辅助函数（如 `expectSidebarPosition`），放 `scroll-padding-view.ts`，一行文档注释注明 D1301。

## 防止打回

- 不改 `base.css` 的 `scroll-padding-top`，不引入 `--nav-band-h`（那是被否决的 (b)）。
- 不为通过测试挑选导航带恰好不遮挡的目标：s7 用 `block: "start"`，目标顶边正好贴在顶栏下，base 上一定被盖。
- 先在 base 上跑 s7 确认失败（S76 防止打回新规则），再改 CSS。
- `.sidebar` 不加 `top: auto` 之类的覆盖：static 下 `top` 不起作用，多写一条就是多一处要维护的规则。
- 实测发现某页滚动容器不是文档根、或窄屏有其他粘顶元素盖住目标：停下报 PO，不在组件里加 JS。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1301 | S76 ④ 窄屏导航带不再粘顶（Backlog 23）：<br>① ≤ 760 px 时 `.sidebar` 改为 `position: static`，只在 `shell.css` 窄屏段既有 `.sidebar` 规则中加一条声明；≥ 761 px 左栏侧栏仍粘顶；<br>② 选 (a)、否决 (b) 导航高度令牌：(a) 让遮挡从根上消失，手机阅读区多出 117 px（CI 字体实测，Full run 50667725831），高度不再影响正确性；代价是页中须回顶才能用导航，顶栏的 ☆、✦ 与公司切换仍粘顶，设计评审认为可以接受；<br>③ 这是补充窄屏侧栏定位的新决定，不修订 D1279 ②（它只要求偏移随 `--appbar-h`）；D1284 ⑦ 的窄屏例外随之取消；<br>④ 验收：390、679、680、760 px 下 `scrollIntoView` 的目标不被任何粘顶或固定元素遮挡，新用例 s7 在 base 上失败、head 上通过；761 px 仍粘顶；窄屏顶栏仍粘顶、导航可用键盘回到；4 个宽度的导航带高度只记录；<br>⑤ 预算：首屏 JS ±0（基线 132,284 B）；`assets/index.css` ≤ +32 B，原型实测 +5 B；<br>⑥ 独立 QA 需要（q1–q4）；D1253 ① 窄屏适用、往返不适用；冲突域与 ①a 不相交（TL 已认可） | 界面 | 本书；[S75 Backlog 23](S75.md#s75-期间新增的-backlog-项d1286)；D1279 ②；D1284 ⑦；D1286；D1297 ⑥ |
