# PANEL-01 解读面板不遮挡数值列（S42）

- Sprint：[S42](S42.md) 第 3 项（D943）。决定：D947。
- 基线：main `101dd8f`。打包基线：Linux bundle-measure run [47596614129](https://github.com/lingshf/ai-native-erp/actions/runs/47596614129)（base = head = `101dd8f`）。
- **不加迁移**；只改 web 的面板样式与测试。

## 现状（已核实）

- **问题**：v0.28.0 Demo 场景 08（FA-5 财务比率，中英两张，1440 px）中，打开右侧 ✦ AI 解读面板后，面板盖住了比率表的数值列；英文版的“Numerator”列被切到边缘。证据：[`docs/demo/v0.28.0/run-through.md`](../../docs/demo/v0.28.0/run-through.md) 第 43 行，已交设计排期。
- **原因**：`packages/web/src/ai-interpret/ai-interpret.css` 第 3–13 行，`.ai-interpret` 是 `position: fixed; inset: var(--appbar-h) 0 0 auto; z-index: 20; width: min(100vw, 420px)`。面板浮在主内容上方，主内容不让出位置。
- **面板的挂载方式**：`InterpretButton` 懒加载 `InterpretPanel`（`interpret-panel.tsx`），面板 `<aside class="ai-interpret">` 渲染在按钮旁，位于 `.shell-body` 之内。Esc 或“收起”关闭面板，焦点回到按钮。web 里有 17 个文件使用 `InterpretButton`，全部共用这一个面板与这一份 CSS。
- **布局**（`theme/shell.css`、`theme/tokens.css`）：
  - `.shell` 是两列网格：导航 `--nav-w` = 248 px，内容 `minmax(0, 1fr)`；
  - `main` 的左右内边距 `--space-8` = 32 px，`overflow-x: auto` 只作兜底；
  - 窄屏断点 `max-width: 760px`，此时导航收起，`main` 内边距为 `--space-3` = 12 px。
- **页面设计宽度**：各页按 390 px 视口设计（内容宽 390 − 2 × 12 = 366 px），FA-5 比率表在 390 px 下所有数值列都在屏内（`textbook-walkthrough-fa5.ts` 第 20 行起已断言）。
- `ai-interpret.css` 随懒加载的面板 chunk 加载（`assets/interpret-panel.css`，参考 441 B gzip），首屏不含。
- 全局 AI 命令（`ai-command.css`）是居中的对话框，不在本项范围。

## 设计（D947）

面板打开时，**宽屏让位、窄屏覆盖**，一条规则，不加开关：

- **宽屏（视口 ≥ 1180 px）**：面板打开时，`.shell-body` 右侧让出面板宽度（420 px），主内容只在剩余区域内排版；面板仍固定在右侧、顶栏之下。
  - 阈值的来由：导航 248 + 面板 420 + 主内容左右内边距 64 + 页面设计宽度 366 = 1,098 px，取 1,180 px 留出余量。1,180 px 起，剩余内容宽度 ≥ 1,180 − 248 − 420 − 64 = 448 px，大于页面设计宽度 366 px，所以按 390 px 设计的表格不会被挤出。
  - 实现方向（供开发参考，可另选，以验收为准）：在 `ai-interpret.css` 中用 `@media (min-width: 1180px)` 与 `.shell-body:has(.ai-interpret)` 加右侧内边距。规则留在懒加载的面板 CSS 里，首屏不变。
- **中等宽度（761–1179 px）与窄屏（≤ 760 px）**：保持现状，面板覆盖在内容上方（390 px 下占满视口宽）。理由：此时让位后剩余宽度小于页面设计宽度，表格会出现横向滚动或被挤压，比覆盖更难用。覆盖时面板必须能用 Esc 或“收起”关闭，焦点回到 ✦ 按钮（现有行为，本项加断言保护）。
- 面板关闭后，主内容恢复原宽度，不留空白。
- 面板的宽度、位置、颜色、焦点与键盘行为不变；中英、红绿无需单独规则。
- 不改 17 个使用方页面的组件代码；不改 `InterpretButton` 与 `InterpretPanel` 的逻辑。若必须改组件（例如 `:has` 选择器不可用），停下报 PO。

## 验收标准

“数值列不被遮挡”的统一判据：面板打开且结果已显示后，被测表格中每个数值单元格的 `getBoundingClientRect().right` ≤ 面板的 `getBoundingClientRect().left`，并且该单元格在视口内（`right` ≤ `window.innerWidth`）。除 MA-8 一项另有说明外，断言前不滚动表格容器。

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 1440 px（Demo 视口）：<br>• FA-5 比率分析（中文、红色；英文、绿色各一次）：打开 ✦ 后，四张比率表的所有数值列满足统一判据；英文的“Numerator / 分子”列完整可见；<br>• MA-8 分步法（英文）：打开 ✦ 后，对照表滚动容器的右缘 ≤ 面板左缘；若容器可横向滚动（`scrollWidth > clientWidth`），滚到最右后，加权平均法、先进先出法、差额三列满足统一判据，否则不滚动直接断言；<br>• 页面无横溢：`document.documentElement.scrollWidth ≤ window.innerWidth`；`main` 自身不横向溢出（`scrollWidth ≤ clientWidth`） | 慢测（真实 Chrome） | Linux CI | 新增 `infra/test/http/ai-interpret-layout-gui.slow.test.ts` |
| 2 | 1180 px（阈值）：FA-5 比率表同验收 1 的判据与无横溢；1179 px：面板覆盖（面板左缘 < 主内容右缘），与改动前相同 | 慢测 | Linux CI | 同 1 |
| 3 | 1024 px 与 390 px：<br>• 面板覆盖，行为与改动前相同（390 px 下面板宽 = 视口宽）；<br>• 按 Esc 关闭面板，焦点回到 ✦ 按钮；再次打开后按“收起”关闭，焦点同样回到按钮；<br>• 390 px 下页面无横溢 | 慢测 | Linux CI | 同 1 |
| 4 | 关闭面板后（1440 px），主内容右缘恢复到打开前的位置（误差 ≤ 1 px） | 慢测 | Linux CI | 同 1 |
| 5 | 回归：现有 `ai-interpret-gui.slow.test.ts`、`textbook-walkthrough-gui.slow.test.ts` 与 v0.28.0 Demo 的 `docs/demo/v0.28.0/scripts/capture-v0.28.0.mjs` 断言不改、仍通过（Demo 脚本在本地干跑一次，PR 附结果与 08 场景中英两张新截图） | 慢测 + 截图 | Linux CI；本地 | PR |
| 6 | 新慢测文件 ≤ 250 行、≤ 90 s；`scripts/test-shard-weights.json` 追加新键，`node scripts/ci.ts weights-check` 通过 | 慢测 + 工具 | Linux CI | PR |
| 7 | 打包：按下表，附 bundle-measure 结果（本 PR 实际 base → head） | bundle-measure | Linux CI | PR |

FAMA-18、FAMA-19 若在本项之后合并，各自走查在打开 ✦ 后追加验收 1 的统一判据（1440 px 下各自结果表），见 [FAMA-18..19 共同规则](FAMA-18-19-teaching-samples-5.md#共同规则d946)。若本项后合并，由本项在验收 1 中加测已合并的 FA-7 或 MA-9 页面之一。

## 性能考虑

只加 CSS，无脚本、无查询。`:has` 选择器只在面板打开时匹配，对页面交互无可测影响。

## 预期 bundle 增长（参考值取自 run 47596614129）

| 项 | 预算 |
| --- | --- |
| 首屏（152,650 B） | ±0（规则在懒加载的面板 CSS 中） |
| 受影响路由 | 共用解读面板路由（15,862 B）≤ +120 B，全部来自 `assets/interpret-panel.css`；其余路由 ±0 |
| 共用解读面板与 `InterpretButton` | `_interpret-button.js` ±0；`assets/interpret-panel.css` ≤ +120 B |
| 共享契约块 | 不适用（不改契约） |
| 自动加载的闭包 | 不适用 |

与 FAMA-18、FAMA-19 叠加时，本项的面板增量在 FAMA-19 的累计报告中另列一行，不占两项的 ≤ +800 B。

## 可读性

- 按 [`design/roadmap.md`](../roadmap.md) 可读性完成定义（第 89–96 行）：本 PR 所有新写和改动的 CSS、测试与支持文件都适用常设门槛——**文件 ≤ 250 行、函数 ≤ 80 行**（不计空行与只有注释的行）、**嵌套 ≤ 3 层**。PR 列出最长的三个文件与三个函数。
- CSS 新规则前写一行注释，说明阈值 1,180 px 的来由（指向 D947）。
- 慢测里的视口与表格列表写成数据表，统一判据写成一个辅助函数，不在每个视口复制断言。

## 设计阶段质量项

- **UI**：宽屏下用户同时看到数字与解读，可以对照着读；不遮挡是 Demo 反馈的直接修复。窄屏保持现有覆盖，避免挤压表格。
- **功能边界**：只改面板布局；不改面板内容、解读范围、AI 请求与回答。
- **性能计划**：只加懒加载 CSS，首屏 ±0。
- **类型**：不涉及。

## R3 与迁移

**R3**：需要（界面）。证据：1440 px 下 FA-5 比率表与打开的面板同屏（中文红、英文绿各一张）；MA-8 对照表与面板同屏一张；1024 px 覆盖一张；390 px 覆盖一张。

**迁移**：不加。

## 冲突域

- web：`ai-interpret/ai-interpret.css`（唯一修改者）。
- infra：新 `test/http/ai-interpret-layout-gui.slow.test.ts` 与必要的同级支持文件；`scripts/test-shard-weights.json`（只追加）。
- 不碰：`interpret-button.tsx`、`interpret-panel.tsx`、`theme/shell.css`、任何页面组件、`textbook-walkthrough-gui.slow.test.ts`。

## 不在范围

- 面板宽度可拖动、面板固定 / 浮动切换、记住面板开合状态。
- 中等宽度（761–1179 px）下的让位方案（例如更窄的面板）：Demo 与 R3 若反馈需要，再排期。
- 全局 AI 命令对话框的布局。

## 设计自查

- 简单：一条 CSS 规则、一份慢测，一个阈值写明来由。
- 一致：所有 ✦ 解读页共用同一面板，一处修改全部生效；窄屏行为不变。
- 性能先于实现：规则在懒加载 chunk 中，首屏 ±0，预算已列。
