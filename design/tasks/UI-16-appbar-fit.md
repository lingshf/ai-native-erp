# UI-16 应用栏小步美化：“✦ Ask AI”不折行（S45）

- Sprint：[S45](S45.md) 第 5 项（D987、D988）。设计见 D996。
- 基线：main `6368215`。打包基线：Linux bundle-measure run [47872011211](https://github.com/lingshf/ai-native-erp/actions/runs/47872011211)，首屏 153,237 B（masked gzip-9）。
- 依赖：无。若须改 `App.tsx` 中的应用栏标记（类名），须在 [APP-ROUTES-01](APP-ROUTES-01-route-table.md) 合并后再合并。不加迁移。

## 来由

v0.30.0 Demo 走查记录的非阻塞观察（`docs/demo/v0.30.0/run-through.md:75`）：英文界面下，应用栏的“Ask AI”按钮文字换成两行、按钮变窄；中文界面下，FA-7 页面顶部的“载入教学样例”按钮在滚动时被裁掉一部分。两者都不影响数值，但界面上的 AI 入口应当一眼可见、文字完整。这是一小步美化，单独成项。

## 现状（main `6368215`）

- 标记：`web/src/App.tsx` 第 208–262 行。应用栏依次是品牌图形、`h1` 标题、`AskAiButton`（`ai-command/ask-ai-button.tsx`，51 行）、公司选择（总览、迁移与快照报表页不显示）、偏好组（语言、主题、教学说明）。
- 样式：`web/src/theme/shell.css`（363 行）。`.appbar` 为 flex；`h1` 可收缩并以省略号截断；`.appbar-ai` 与下拉框同外观（第 115–131 行），但没有 `white-space: nowrap` 与 `flex: none`，宽度不足时按钮文字折行。761–1179 px 的收缩顺序由 LAYOUT-01（D968，第 201–218 行）规定：先压偏好组到 64 px，再压公司下拉框到 120 px。
- 紧凑模式：≤ 1023 px（D968，`shell.css` 第 172–197 行）时，标题、按钮文字（`.appbar-ai span`）与偏好标签用 1 px 裁剪视觉隐藏，只留在无障碍树中，按钮只显示“✦”。因此“按钮文字单行”只对 ≥ 1024 px 有意义。
- 既有慢测：`infra/test/http/appbar-layout-gui.slow.test.ts`（197 行，LAYOUT-01）覆盖 FA-5 中英 1179 / 1024 / 800 / 761 px、MA-8 1024 / 761 px，含长公司名夹具；没有 1440 px，也不检查按钮文字行数。

## 设计（D996）

- **完整模式（≥ 1024 px）**：“✦ Ask AI / ✦ 问 AI”按钮不收缩、可见文字不折行：只加样式（如 `flex: none; white-space: nowrap`），不改文字、图标、快捷键、焦点顺序与功能。
- **紧凑模式（761–1023 px）**：保留 D968 的图标模式不变（只显示“✦”，文字视觉隐藏）；本项只保证按钮不折行、可访问名称完整、无横溢。
- 空间不足时，按 D968 既有顺序收缩偏好组与公司下拉框，然后品牌标题以省略号收缩；公司下拉框保留可访问名称，并加含完整公司名的 `title`（`app-company-switch.tsx` 现状没有）。
- 断点与新增宽度写成具名 CSS 变量（如 `--appbar-ai-min`），不写裸数字；规则附中文注释写明 D996。
- 390 px（≤ 760 px 紧凑应用栏）行为不变。
- FA-7“载入教学样例”按钮：只复核。PR 附滚动状态下的截图；若仍被裁切，在 PR 中记录现象与定位，**不在本项修**，报 PO 另立候选。

## 冲突域

- `web/src/theme/shell.css` 的应用栏规则；必要时 `web/src/ai-command/ask-ai-button.tsx` 的类名与 `web/src/companies/app-company-switch.tsx` 的 `title`（现状无 `title`，本项加）；`infra/test/http/appbar-layout-gui.slow.test.ts` 与其辅助 `infra/test/support/` 中的应用栏几何函数（只追加用例与断言）。
- `App.tsx`：只在必须加类名时改，且在 APP-ROUTES-01 之后。
- 不碰：按钮的行为与文案、偏好与公司切换逻辑、LAYOUT-01 的收缩顺序、侧栏与正文样式、迁移。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 完整模式：1440 px 与 1024 px，FA-5 样例，中文红色与英文绿色：按钮内可见文字 `span` 的 `getClientRects().length` 为 1、按钮 `scrollWidth ≤ clientWidth`、按钮高度等于基线按钮高度；应用栏高度等于 `--appbar-h`；页面与 `main` 无横溢 | 真实 Chrome 慢测（追加到 `appbar-layout-gui.slow.test.ts`） | Linux CI | 既有慢测追加 |
| 2 | 完整模式，长公司名夹具在 1024 px（中英）：按钮可见文字仍单行且完整（文字 `span` 宽度等于其 `scrollWidth`）；标题或公司下拉框以省略号收缩；公司下拉框可访问名称不变、`title` 为完整公司名 | 真实 Chrome 慢测 | Linux CI | 同 1 |
| 3 | LAYOUT-01 既有用例（1179 / 1024 / 800 / 761 px）不改断言、全部通过。追加断言按模式区分：1179 / 1024 px 追加验收 1 的可见文字单行；800 / 761 px（紧凑模式）**不**断言可见文字，改为断言：文字 `span` 仍为 1 px 视觉隐藏（与 base 相同）、按钮可访问名称含“问 AI / Ask AI”、按钮 `getClientRects().length` 为 1 且高度等于基线、页面与应用栏无横溢 | 真实 Chrome 慢测 | Linux CI | 同 1 |
| 4 | 390 px：既有紧凑应用栏测试不改断言、全部通过 | 既有测试 | Linux CI | 既有 |
| 5 | 应用栏五个控件的名称与 Tab 顺序不变（沿用 LAYOUT-01 断言） | 真实 Chrome 慢测 | Linux CI | 同 1 |
| 6 | 打包：首屏 ≤ +128 B（本 PR 实际 base → head）；各路由 ±0；待合并结果首屏 ≤ 153,729 B | bundle-measure | Linux CI | PR |

慢测文件追加后仍须 ≤ 250 行；超出时把用例表或辅助函数纯移动到 `infra/test/support/`（不改断言）。用例耗时按 D11 不得提高超时。

## 可读性

- 新规则集中在 `.appbar-ai` 段落，带 D996 注释；不新增 `!important`，不复制 D968 的媒体查询。
- PR 列出改动的 CSS 选择器清单。

## R3 与迁移

**R3**：需要（界面）。证据：同一 base 与 head 的真实 Chrome 截图，各五张：1440 px 中文红、1440 px 英文绿、1024 px 英文绿（长公司名）、800 px 英文绿（紧凑模式）、390 px 中文红；另附 FA-7 滚动状态一张（只复核）。

**迁移**：不加。

## 不在范围

- 应用栏重新布局、新增控件、改按钮文案或图标。
- FA-7 按钮的修复（只复核，若有问题另立候选）。
- 侧栏、页头与正文的样式。

## 设计自查

- 只改样式，功能与焦点不变；几何断言可在 CI 重复验证，不靠肉眼。
- 与 LAYOUT-01 的收缩顺序叠加而不替换；390 px 不受影响。
- 首屏预算与 S45 总量一致（D988）。
