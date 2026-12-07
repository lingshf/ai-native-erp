# LAYOUT-01 中等宽度下页面与顶栏不横溢（S43）

- Sprint：[S43](S43.md) Backlog 第 5 项（P2）。来源：[S42 候选原文](S42.md#下个-sprint-候选)。决定：D968。
- 基线：main `291cc42`。派发时以当时的 main 为实际 base。
- **不加迁移**；只改顶栏样式（`theme/shell.css`）与测试。

## 现状与根因（已核实）

S42 记录的现象：PANEL-01 开发时在 1024 px 实测比率表宽 1,042 px、页面横溢，打开 ✦ 面板后顶栏宽 1,172 px。本任务书按 main `291cc42` 重新定位根因，结论是**应用栏，不是表格容器**。

### 1. 表格容器在结构上不会撑宽页面

从比率表到视口，每一层都有收缩或滚动约束：

| 层 | 规则 | 位置 |
| --- | --- | --- |
| 比率表 | `table.grid.ratio-analysis`，放在 `.grid-wrap` 内 | `ledger-reports/ratio-analysis.tsx:70-71`、`:99-100` |
| `.grid-wrap` | `max-width: 100%; overflow: auto` | `theme/components.css:522-528` |
| `.card` | `min-width: 0; overflow: hidden` | `theme/components.css:489-495` |
| `.ledger-stack` | `min-width: 0` | `pages/ledger.css:5-9` |
| `main` | `min-width: 0; overflow-x: auto`（兜底） | `theme/shell.css:256-263` |
| `.shell` / `.shell-body` | 网格列 `minmax(0, 1fr)`；`.shell-body { min-width: 0 }` | `theme/shell.css:174-177`、`:239-241` |

所以表格再宽，也只会在自己的 `.grid-wrap` 里横向滚动，不会让 `document.documentElement` 横溢。另外，行表头可以换行（FAMA-14，`pages/ledger.css:129-131`）。

### 2. 应用栏的最小宽度不随视口收缩

`.appbar` 是一行 flex（`theme/shell.css:28-38`），不换行，高度固定为 `--appbar-h`（导航的 `top` 和面板的 `inset` 都按这个高度定位）。各子项能否收缩：

- `.brand-mark`：`flex: none`（`:44`），宽 28 px；
- `h1`：可收缩，文字截断（`:62-72`）；
- `✦` 按钮：不收缩；
- `.appbar-company`：可收缩到 0（#681 hotfix，`:99-103`）；
- **`.appbar-prefs`（语言、主题、教学说明）：`flex: none`（`:73-74`），所以顶栏最小宽度 ≈ 品牌 + ✦ + 偏好组 + 4 个间距 + 左右内边距。** 只有 `@media (max-width: 760px)`（`:267` 起）才允许收缩，并把文字标签改为视觉隐藏。

### 3. 测量（真实 Chrome，本地 Windows，main `291cc42` 构建，FA-5 教材样例与其宿主公司）

用一次性探针测量，未提交。“Verdana”一列沿用 #681 的做法：给页面注入 `*{font-family:Verdana}`，模拟 Linux 上较宽的字体。

| 视口 | 字体 | 语言 | 根 `scrollWidth` | 顶栏 `scrollWidth` | 偏好组 | 公司下拉框 | 比率表 / 容器 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1024 | 默认 | zh / en | 1024 | 1024 | 356 / 554 | 447 / 268 | 712 / 712 |
| 800 | 默认 | en | 800 | 800 | 554 | 72 | 488 / 488 |
| 1024 | Verdana | en | 1024 | 1024 | 612 | 211 | 712 / 712 |
| 800 | Verdana | en | 800 | 800 | 612 | **18** | 488 / 488 |
| 761 | Verdana | en | **763** | **763** | 612 | **0** | 449 / 449 |
| 761 | Verdana | zh | 761 | 761 | 363 | 216 | 449 / 449 |

面板打开和关闭，各宽度的结果都相同：761–1179 px 时面板覆盖在内容上方（D947），不影响布局。

### 4. 结论

- **S42 的 1,024 px 现象：历史归因待证。** 现在的 main 上，1024 px 即使用 Verdana 模拟也不横溢，但这只说明现基线复现不出来，**不能证明**是 #681 修复的。
  - 假设：该现象是 #681 之前的状态。当时公司下拉框不能收缩，在较宽字体下把顶栏撑出视口。
  - 现有证据只覆盖更宽的视口：#681 的真实 Linux 失败点在 1440 px；Verdana 模拟中，修复前溢出的最窄一档是 1180 px。
  - 只有在同样条件下，于 #681 的父提交上 1024 px 为红、在修复提交上为绿，才可写为“已确认”。本项不要求做这项考证。
  - “表格宽 1,042 px”在现在的结构下无法使页面横溢（见第 1 点），这一条记为**未能确认的历史测量**。
- **残留缺陷**（本项要修的）：偏好组不能收缩。字体较宽时：
  - 英文顶栏在 761 px 横溢；
  - 761–800 px 时，公司下拉框被挤到 0–18 px，用户看不到当前公司（D858 的“当前公司”可见性失效）；
  - 标题也被挤到 0–3 px。
- Linux CI 的实际字体可能比 Verdana 窄或宽。所以复现以 Linux CI 为准，并且必须有一个受控的“修复前红、修复后绿”的用例（验收 1）。

## 设计（D968）

一条规则，所有页面共用（顶栏是外壳的一部分），不加开关：

1. **顶栏在任何视口宽度下都不超出视口**，高度保持 `--appbar-h`，不换成两行。
2. **761–1179 px 时，当前公司仍然可读**：公司下拉框宽度 ≥ 120 px（大约能显示一个公司代码和名称的开头；原生下拉框截断其余文字）。需要让出宽度时，**先压缩偏好组，再压缩公司下拉框**。
3. **压缩偏好组的方式**：在 761–1023 px，顶栏可以使用与 ≤ 760 px 相同的紧凑形式。语言、主题、教学说明的文字标签视觉隐藏，但保留可访问名称（不用 `display` 或 `visibility`）；下拉框允许收缩。≥ 1024 px 时，文字标签照常显示。
   - 实现方向（供开发参考，可另选，以验收为准）：把 `shell.css` 中 ≤ 760 px 里“顶栏标签视觉隐藏”和“偏好组可收缩”的规则拆出来，放进 `@media (max-width: 1023px)`。导航、`main` 内边距等其他 ≤ 760 px 规则不动。
   - 若开发证明用 `flex-shrink` 等方式也能在 ≥ 761 px 保留文字标签并满足验收 1–3，可以采用，在 PR 中说明。
4. **只改 CSS**：不改 `App.tsx`、`app-company-switch.tsx` 或任何组件标记，首屏 JS 不变。如果必须改标记，停下报 PO。
5. **表格容器不改**：比率表维持现有的 `.grid-wrap` 内滚动规则，用验收 2 防止回退。
6. 中英、红绿主题都用同一规则，无需单独处理。键盘 Tab 顺序与焦点样式不变。

## 验收标准

**统一判据“不横溢”**：
- `document.documentElement.scrollWidth ≤ window.innerWidth`；
- `.appbar` 的 `scrollWidth ≤ clientWidth`，且 `getBoundingClientRect().right ≤ window.innerWidth`；
- `main` 的 `scrollWidth ≤ clientWidth`。

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | **先复现，受控的“前红后绿”**：<br>• 新慢测先在实际 base 上单独提交并推送，记录 Linux CI 的红绿，以及每个视口的根 `scrollWidth`、`.appbar` 的 `scrollWidth`、偏好组、公司下拉框、首张比率表及其容器的宽度。另附一份本地 Verdana 模拟的同表（做法同 #681）。<br>• **不能只用默认字体下的全绿走查来复现。** 慢测必须常驻至少一个**宽文字夹具用例**：在同一 Linux Chrome 中注入固定的加宽样式（例如对 `.appbar` 设定固定的 `letter-spacing`，或经 `document.fonts.check` 确认已安装的固定宽字体），英文 761 px。夹具的取值写成具名常量，并在注释中说明来由。<br>• 这个用例在 base 上必须失败（不横溢判据或公司下拉框 ≥ 120 px 之一不满足），在 head 上必须通过；PR 附两次 Linux CI 运行的链接。<br>• 若默认字体下 base 已全绿，PR 照实记录“默认字体下 Linux 未复现”，不得写成“已由 #681 修复”（见上文“历史归因待证”） | 慢测 + PR 表 | Linux CI；本地 | PR |
| 2 | **FA-5**（中文红、英文绿各一次）：在 1179、1024、800、761 px，面板关闭与打开（等 demo 结果显示）两种状态都满足统一判据。每张比率表：若容器 `scrollWidth > clientWidth`，只验证横向滚动留在 `.grid-wrap` 内（容器滚动后 `scrollLeft` 变大，且根与 `main` 仍满足统一判据）；否则表格右缘 ≤ `main` 内容右缘。FA-5 的行表头现在没有横向固定（`components.css:546-550` 的 `.grid th` 只有纵向 `sticky`，`ledger.css:78-80` 又把卡片内 `tbody` 行表头设为 `static`），本项不要求滚动后行表头仍可见；若要新增横向固定列，另立范围 | 慢测（真实 Chrome） | Linux CI | 新慢测 |
| 3 | **顶栏可读**，在第 2 条的每个宽度与语言下：<br>• 公司下拉框宽度 ≥ 120 px；顶栏高度等于 `--appbar-h`（未换行）。<br>• **可访问名称**：公司、✦、语言、主题、教学说明五个控件都能按可访问名称找到（`getByRole` / `getByLabel`）；Tab 顺序与改动前一致。<br>• **文字标签未被裁剪**（与可访问名称分开判定）：≥ 1024 px 时，语言、主题、教学说明三处文字标签都要满足：计算样式 `clip-path` 为 `none`，`position` 不是 `absolute`；布局盒宽高都 > 1 px，`scrollWidth ≤ clientWidth + 1`；且布局盒在视口内。不能只用 `toBeVisible()`：现有紧凑写法 `clip-path: inset(50%)` 保留了非零尺寸，`toBeVisible()` 仍会通过。761–1023 px 不检查这一项 | 慢测 | Linux CI | 新慢测 |
| 4 | **抽查其他 ✦ 页**：MA-8 分步法（英文绿）在 1024 与 761 px、面板关闭与打开时满足统一判据与验收 3 | 慢测 | Linux CI | 新慢测 |
| 5 | **回归**：`ai-interpret-layout-gui.slow.test.ts`（PANEL-01：1440、1180、1179、1024、390 px）、`company-switch-gui` 相关慢测，以及现有 390 px 窄屏断言，都不改且仍通过。≤ 760 px 的外观不变 | 慢测 | Linux CI | PR |
| 6 | 新慢测另建文件 `infra/test/http/appbar-layout-gui.slow.test.ts`（PANEL-01 文件已有 168 行，追加后会超过 250 行），≤ 250 行，≤ 90 s；视口、语言、页面写成数据表，统一判据写成一个辅助函数（可复用 `support/ai-interpret-layout.ts` 的 `expectNoOverflow`，并扩展顶栏判据）；`scripts/test-shard-weights.json` 追加新键，`node scripts/ci.ts weights-check` 通过 | 慢测 + 工具 | Linux CI | PR |
| 7 | 打包：按下表，附 bundle-measure 结果（本 PR 实际 base → head） | bundle-measure | Linux CI | PR |
| 8 | 可读性门槛（D940，见下文） | 评审 | — | PR |

## 性能考虑

只改 CSS 的媒体查询，不加脚本，不加查询，对交互无可测影响。

## 预期 bundle 增长

本项只改 CSS，所以 JS 全部为 ±0。外壳 CSS 打包在入口 CSS（`assets/index.css`，main `291cc42` 本地构建为原始 10,905 B）中，预算按 bundle-measure 的 CSS 条目计（masked gzip-9）。

| 项 | 预算 |
| --- | --- |
| 首屏（JS） | ±0；S43 首屏总量上限 153,273 B 不变 |
| 各路由（JS） | 全部 ±0 |
| `assets/index.css` | 按实际 base ≤ +160 B（一个新的媒体查询，加上从 ≤ 760 px 拆出的顶栏选择器） |
| 其他 CSS 与 JS 块 | 全部 ±0 |
| 共享契约块 | 不适用（不改契约） |

## 可读性

- 按 [`design/roadmap.md`](../roadmap.md) 的可读性完成定义与 D940 的常设门槛：**文件 ≤ 250 行、函数 ≤ 80 行**（不计空行和只有注释的行）、**嵌套 ≤ 3 层**。新写的测试与支持文件全部适用。PR 列出最长的三个文件与三个函数。
- **既有超限文件 `theme/shell.css`**（D968）：base 已有 340 行，不计空行与只有注释的行约 320 行。本项按以下规则处理，不要求开发为顶栏修复重排无关的外壳规则：
  - 保留原文件，不拆分，不搬移无关规则。CSS 规则的先后顺序会影响层叠，`assets/index.css` 的预算也按原结构计。
  - 本项的改动集中在顶栏部分，新规则放在一个连续块内。
  - 文件净增（不计空行与只有注释的行）≤ +30 行。
  - PR 附 base 与 head 的有效行数，以及 `git diff --numstat` 原文。
  - 拆分 `shell.css` 不在本项范围，需要时另立任务。
- `support/ai-interpret-layout.ts` 只追加内容，追加后仍须 ≤ 250 行。
- 新媒体查询前写一行注释，说明 1023 px 与 120 px 的来由（指向 D968）。

## 设计阶段质量项

- **UI**：中等宽度下用户始终能看到当前公司，页面不出现横向滚动条。紧凑顶栏沿用 ≤ 760 px 已有的外观，不引入新样式。
- **功能边界**：只改顶栏布局；不改公司切换、偏好存储和 ✦ 面板。
- **性能计划**：只改入口 CSS，JS 与首屏 ±0，CSS 预算已列。
- **类型**：不涉及。

## R3 与迁移

**R3**：需要（界面）。PR 附 Linux CI 慢测截图：
- FA-5 英文绿 800 px，面板关闭与打开各一张；
- FA-5 中文红 1024 px，面板关闭与打开各一张；
- 英文 761 px 顶栏一张（修复前、修复后各一张）。

**迁移**：不加。

## 冲突域

- web：`theme/shell.css`，只改顶栏部分。
- infra：新 `test/http/appbar-layout-gui.slow.test.ts`；`test/support/ai-interpret-layout.ts`（只追加辅助函数，不改现有函数）；`scripts/test-shard-weights.json`（只追加）。
- 不碰：`ledger-reports/*`、`pages/ledger.css`、`theme/components.css`、`ai-interpret/*`、`App.tsx`、`companies/*`、`ai-interpret-layout-gui.slow.test.ts`。COMPANY-SWITCHER-01 会改 `companies/app-company-switch.tsx`，两项不冲突。

## 不在范围

- 761–1179 px 下面板让位或面板变窄（D947 保持覆盖）。
- Demo 观察到的英文“Ask AI”按钮换行和 FA-7 按钮被截断：属于页面内按钮，与顶栏无关，需要时另行登记。
- 顶栏改成两行或汉堡菜单。

## 设计自查

- 简单：一条顶栏规则，复用 ≤ 760 px 已有的紧凑形式。
- 一致：顶栏是所有页面共用的，一处修改全部生效；表格容器规则不变。
- 根因有证据：用分层规则表和测量表区分表格容器与应用栏，历史测量中无法确认的部分已注明。
