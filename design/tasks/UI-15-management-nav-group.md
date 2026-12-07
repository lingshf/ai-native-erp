# UI-15 侧栏导航：管理会计单独成组（S44）

- Sprint：[S44](S44.md) 第 4 项（D976、D977、D982）。先例：[UI-14 侧栏导航分组](UI-14-nav-groups.md)（D341）。
- 基线：main `55bc75e`。打包基线：Linux bundle-measure run [47777307914](https://github.com/lingshf/ai-native-erp/actions/runs/47777307914)，首屏 153,001 B。
- 类型：界面小步美化；优先级 P2。不加迁移，不改 CSS。

## 现状（main `55bc75e`）

- 侧栏 6 个 `nav-group`（`web/src/App.tsx:268–335`）。最后一组“只读报表”（`reports.group`，`:310–333`）依次是试算表与 10 个管理会计页面：本量利、预算、分部、标准成本差异、弹性预算、资本预算、作业成本、分步成本、特殊订单、自制或外购。只读报表与管理会计计算器混在一组，组名“只读报表”也不能概括计算器。
- 每组都有 `role="group"` 与 `aria-labelledby`（UI-14，D341）；`:275` 与 `:334` 是 `biome-ignore` 的起止注释。
- `reports.group` 另作两处页面标题（`reports/snapshot-unconfigured.tsx:8`、`reports/report-period-header.tsx:26`），文案不改。
- 测试：`web/test/App.test.tsx` 的 “UI-14 sidebar navigation groups” 列出每组的链接与整个侧栏的链接序列（`:367` 起）。
- 宽屏与窄屏的分组样式见 UI-14“现状”；窄屏（≤ 760 px）组标题隐藏、组间距 `--space-1`，多一组不改变窄屏外观。

## 设计（D982）

1. **只拆组，不改顺序**：`reports.group` 组只留试算表；其后新增一组 `shell.nav.management`“管理会计” / “Management accounting”，按实际 base 的现有顺序放入全部管理会计链接（`55bc75e` 为 10 个；若 FAMA-23 已先合并，为 11 个，“亏损产品是否停产”在自制或外购之后）。整个侧栏的链接序列、文字、路由不变，因此 Tab 顺序与按名称定位的用例不受影响。
2. **可访问性**：新组同样 `role="group"`、`aria-labelledby="nav-group-management"`，标题 `span` 带该 `id`；放在现有 `biome-ignore` 起止注释之内。
3. **标签**：`shell.nav.management` 中英各一条追加到 `ui/labels.ts`（紧跟 `shell.nav.ledger`）。
4. **不改 CSS**：现有 `.nav-group` 规则直接适用。
5. **与 FAMA-23 的顺序**（只追加，后合并者 rebase）：
   - UI-15 先合并：FAMA-23 把“亏损产品是否停产”链接追加到新组末尾（自制或外购之后），并在 UI-14 用例的新组列表与序列中追加；
   - FAMA-23 先合并：UI-15 rebase 后把该链接与其他管理会计链接一并移入新组，顺序不变。
   - FAMA-22 的“存货跌价准备”在“贸易往来”组，与本项不冲突，只在 `App.test.tsx` 的序列上需 rebase。
6. **用户可见变化**（PR 正文须有同名一节）：① 宽屏侧栏原“只读报表”组拆为“只读报表”（试算表）与“管理会计”两组；② 链接顺序与文字不变；③ 读屏软件会读出新组名；④ 窄屏横排导航外观不变。

## 冲突域

- web：`App.tsx`（只改 `:310–333` 的分组包裹标记——这是 S44“既有超限文件只追加”规则的唯一例外，见 [S44 共同要求](S44.md#共同要求)；链接行本身不改，净增 ≤ 6 行）、`ui/labels.ts`（只追加两条）、`web/test/App.test.tsx`（更新 UI-14 用例的分组列表，序列不变）。
- 不碰：`theme/shell.css`、`reports.group` 文案、路由与链接、其他页面；迁移、契约、领域代码。不新增测试文件，因而不改 `scripts/test-shard-weights.json`。
- 与 FAMA-22、FAMA-23 共用 `App.tsx`、`ui/labels.ts`、`App.test.tsx`（只追加，后合并者 rebase，见设计 5）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | `App.test.tsx`：侧栏有名称为“只读报表”（只含试算表）与“管理会计”的 `group`，中英各一次；“管理会计”组恰好包含实际 base 中原“只读报表”组除试算表外的全部链接、顺序不变（`55bc75e` 为 10 个；FAMA-23 已先合并时为 11 个，末项为亏损产品是否停产），PR 写明所用 base 与链接数；整个侧栏链接序列与 base 相同；不删除、不放宽 UI-14 已有断言（D11） | 组件测试 | Linux CI | 更新 `App.test.tsx` |
| 2 | 键盘：从页面顶部按 Tab 经过侧栏链接的文字序列 base 与 head 相同（真实 Chrome 记录 `document.activeElement` 文字，1440 与 390 px） | 真实 Chrome | Linux 或本机 | PR 证据（脚本不入库） |
| 3 | 真实 Chrome：390 px 页面 `scrollWidth ≤ innerWidth`；390 px 侧栏区域 base / head 配对图像素差 0；1440 px `main` 的 `getBoundingClientRect()` base 与 head 相等；1440 px 所有侧栏链接可滚动或 Tab 到达并可见 | 真实 Chrome | Linux 或本机 | 同 2 |
| 4 | 中 / 英、红 / 绿两主题满足 [UI-1 通用验收](README.md#ui-1界面逐步改进) 1–9；组标题沿用现有颜色，不新增颜色；教学模式开 / 关对侧栏无影响 | 截图 | 本机 | R3 |
| 5 | 打包：首屏 ≤ +128 B（按本 PR 实际 base）；所有路由 ±0；并在 rebase 到最新 main 的待合并结果上实测首屏绝对值 ≤ 153,429 B（[S44 首屏总量](S44.md#并行与派发d977)），超出不合并 | bundle-measure | Linux CI | PR |

## 性能考虑

静态标记：多一个 `div` 与一个组标题。无请求、无数据访问。

## 可读性

- 组名用学科名“管理会计”，与教材目录中 MA 样例的归类一致；“只读报表”保持原名，不引入新说法。
- 宽屏下两组之间沿用 `--space-4` 间距，管理会计计算器与报表分开，侧栏更易扫读。

## R3 与迁移

**R3**：需要（界面）：zh-红、en-绿 × 1440 / 390 的侧栏截图各一张。

**迁移**：不加。

## 不在范围

- 调整链接顺序、合并或改名链接；把财务会计计算器（存货发出计价、银行余额调节表、坏账准备等）移出现有分组。
- 折叠 / 展开分组、图标、窄屏导航重新设计；改 `shell.css`。
- `App.tsx` 路由块的重构（`App.tsx` 现 784 行，超出 250 行门槛，属既有存量；单独登记为后续候选，不在本项顺手处理）。
