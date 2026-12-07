# COMPANY-SWITCHER-01 未加载分页中的公司不误报“不存在”（S43）

- Sprint：[S43](S43.md) Backlog 第 9 项（P2，产品缺陷）。来源：#692（TBLINK-01）QA 发现。
- 基线：main `5600523`（#692 已在此合并）。本项复用 #692 的 `unlisted` / `missing` 判定与文案，以及它对“后续页失败”的处理（`Companies.tsx:27-29`：`isFetchNextPageError` 时 `fetchNextPage()`，否则 `refetch()`）。派发时以当时的 main 为实际 base。
- 不加迁移。

## 问题

公司列表按每页 100 条分页加载（`companies/sandbox-banner.tsx` 的 `useCompanyPages`，`limit=100` + `cursor`）。`?company=` 指向的公司如果在第 2 页及以后，而这些页还没加载：

- **应用栏公司选择器**（`companies/app-company-switch.tsx:27-38`）只在已加载的页里找；找不到就把占位文字设为 `missingCompany(...)`，即“找不到公司 TB02 / Company TB02 not found”。实际上公司存在，只是没加载。
- **教材目录**（#692 的 `use-textbook-host.ts`）已区分两种情况：还有下一页时为 `unlisted`，显示“公司 TB02 不在已加载的页中 / Company TB02 is not on the loaded pages”，并提供“加载更多”；最后一页也加载完仍找不到，才是 `missing`。
- 同一页面上两处说法互相矛盾。管理会计页共用的 `management/company-page.tsx:31-36`，以及 `management/Budget.tsx:37`、`management/Variance.tsx:38`，也用 `missingCompany` 直接报“不存在”，有同样的问题。

## 设计（D966）

一条规则，所有调用处统一，不加开关：

1. **三种状态**：`?company=` 在已加载的页中，即为找到；不在已加载的页中、但还有下一页（`hasNextPage`），为 `unlisted`；所有页都已加载仍找不到，为 `missing`。只有 `missing` 可以说“找不到 / not found”。判定只写一份，放在 `companies/company-switcher.tsx`，与 `activeCompany` 放在一起。#692 的 `blockedBy` 改为调用它，行为不变。
   - **读取期间不判 `missing`**：首次加载、读下一页或重读时，找不到公司只能是“加载中”或 `unlisted`，不能是 `missing`。`missing` 只在列表读取成功、没有进行中的读取、且 `hasNextPage` 为假时成立。
   - **失败不等于没有下一页**：读下一页失败时，已加载的页和 `hasNextPage` 保持失败前的值，公司仍按 `unlisted` 判定，不能因为失败转成 `missing`。
2. **措辞统一**（两条文案各只有一个来源，调用处不得各写一份）：
   - `unlisted`：沿用 #692 的 `tb.unlistedCompany`，即“公司 {code} 不在已加载的页中 / Company {code} is not on the loaded pages”。
   - `missing`：统一为现有 `missingCompany`（D858）的“找不到公司 {code} / Company {code} not found”。教材目录的 `tb.missingCompany`（现为“地址中的公司 {code} 不存在 / Company {code} in the address does not exist”）**只改措辞，不改行为**：仍是 `role="alert"` 的 danger 提示，仍带“选择公司”按钮并把焦点移到 `#workspace-company`，目录的“打开”按钮仍禁用、`aria-describedby` 仍指向这句。
   - 实现可二选一：删除 `tb.missingCompany`，调用处与测试改用共用来源；或保留 `tb.missingCompany` 作为别名，其值由同一来源生成（不得是另一份字面量）。
   - 受影响的调用处（main `5600523`）：`companies/company-switcher.tsx:19`（`missingCompany` 定义）、`companies/app-company-switch.tsx:38`、`companies/textbook-samples.tsx:157-158`（`TextbookNotice` 的 `unlisted` / `missing` 两句）、`ui/company-labels.ts:60-61` 与 `:117-118`、`management/company-page.tsx:34`、`management/Budget.tsx:37`、`management/Variance.tsx:38`。
3. **应用栏**：`unlisted` 时选择器保持未选中，占位文字显示 `unlisted` 文案，不自动切到别的公司（D858）。不在应用栏加“加载更多”或“重试”，也不自动拉取后续页。用户可以从页面内的“加载更多”或公司页解决。读下一页失败时，应用栏仍按第 1 条判定（`unlisted`），不显示“找不到”。
4. **页面**：`CompanyPage` 与 Budget、Variance（三处各有一份公司判定，都要改）：
   - `unlisted` 时显示 `unlisted` 文案，并带“加载更多”按钮（`master.loadMore`，调用 `fetchNextPage`）。提示的样式与角色和 #692 目录一致：`MessageBar` 的 info 样式，`role="status"`，不是 alert。
   - 加载后若找到公司，页面正常显示；若到最后一页仍找不到，转为 `missing`。`missing` 的现有行为不变，只按第 2 条统一措辞。
   - **重试按失败的那一页**：读下一页失败（`isFetchNextPageError`）时，显示现有的 `master.error` 提示（`role="alert"`），其“重试”按钮调用 `fetchNextPage()`，按失败页原来的 cursor 重读，不重读第 1 页。首次加载失败或重读失败仍用现有的 `refetch()`。这与 `Companies.tsx:27-29` 相同，不能用通用的 `refetch()`，否则会重现 #692 AC8 的问题（只重读已缓存的第 1 页，失败页永远读不回来）。
   - 页面已找到公司、用户在选择器里按“加载更多”时读下一页失败，同样适用上一条。
5. 不改分页大小，不改公司端点。

## 冲突域

- web：`companies/company-switcher.tsx`、`companies/app-company-switch.tsx`、`companies/use-textbook-host.ts`（只改为调用共用判定）、`companies/textbook-samples.tsx`（只改 `TextbookNotice` 两句文案的来源）、`ui/company-labels.ts`（只改 `tb.unlistedCompany` / `tb.missingCompany` 两个键：迁移或改成共源别名）、`management/company-page.tsx`、`management/Budget.tsx`、`management/Variance.tsx`。
- #692 的测试 `web/test/textbook-sample-host.test.tsx`、`web/test/textbook-sample-link.test.tsx` 和慢测 `infra/test/http/textbook-link-company-gui.slow.test.ts`：**只允许**把 `tb.missingCompany` 的引用迁移到共用来源（选别名方案时不必改）。期望句子随第 2 条从“地址中的公司 … 不存在”变成“找不到公司 …”，这是唯一允许的断言变化。其余行为断言一律保留，包括：`unlisted` 为 `role="status"`、`missing` 为 `role="alert"`；“打开”按钮禁用且 `aria-describedby` 指向提示句；不生成链接；“选择公司”把焦点移到选择器；读下一页失败后按原 cursor 重试（`cursors()` 为 `[null, "TB01", "TB01"]`）；公司列表的读取次数；中英与红绿主题。
- 测试：其他现有测试；新增一个文件 `web/test/company-unlisted.test.tsx`；`scripts/test-shard-weights.json` 只追加。
- 不碰：#692 的目录行组件、FAMA-21 的新文件、FLAKE-16 的 FA-7 与 MA 输入 hook、服务端、迁移。
- 与 FAMA-21 的交集：FAMA-21 的新页面经 `CompanyPage` 选公司，会自动获得新行为；本项不改它的文件。如果 FAMA-21 后合并，由它 rebase。

## 验收标准

| 编号 | 验收 | 证据类型 | 来源 |
| --- | --- | --- | --- |
| 1 | 修复前复现：在实际 base 上，公司列表两页（第 1 页 100 条，第 2 页含 TB02），打开 `?company=TB02`，应用栏选择器占位为“Company TB02 not found”；PR 写明命令与输出 | 组件测试 | PR 正文 |
| 2 | 应用栏 `unlisted`：同一场景下选择器占位为“公司 TB02 不在已加载的页中”（中）与“Company TB02 is not on the loaded pages”（英），值为空、未选中任何公司；页面任何地方都不出现“找不到 / not found” | 组件测试 | 新增 `company-unlisted.test.tsx` |
| 3 | 措辞一致：同一页面（公司页的教材目录）上，选择器占位与目录上方提示的 `unlisted` 文案逐字相同（中英各断言一次） | 组件测试 | 同 2 |
| 4 | 加载后找到：在 `CompanyPage` 页面（任选一个 MA 页面）、Budget、Variance 三处各测一次：`unlisted` 提示为 `role="status"`，页面没有 alert；按“加载更多”，第 2 页加载后页面正常显示 TB02，应用栏选择器选中 TB02，提示消失 | 组件测试 | 同 2 |
| 4a | 读取期间不判不存在：第 2 页的响应延迟返回，在它返回之前，页面和应用栏都不出现 `missing` 文案（中英各断言一次）；返回后同 4 | 组件测试 | 同 2 |
| 4b | 第 2 页失败后按原 cursor 重试：`CompanyPage`（任选一个 MA 页面）、Budget、Variance 三条实现路径各测一次。第 2 页第一次返回 500：页面显示 `master.error` 的 `role="alert"`，应用栏仍为 `unlisted` 文案、不出现“找不到”；用 Tab 到达“重试”并按 Enter 触发；最终页面显示 TB02，选择器选中 TB02；公司列表请求的 cursor 依次为 `[null, "TB01", "TB01"]`（不重读第 1 页）。修复前在实际 base 上运行此用例应失败，PR 写明失败输出 | 组件测试 | 同 2 |
| 4c | 首次加载失败仍用原重试：第 1 页第一次返回 500，按“重试”后重读第 1 页（cursor 为 `[null, null]`），之后同 4；三条路径共用一个参数化用例即可 | 组件测试 | 同 2 |
| 5 | 真不存在：所有页都已加载（无下一页）且无此公司时，应用栏与页面都显示“找不到公司 XX / Company XX not found”，与现状一致；Budget、Variance 同样；教材目录同一场景显示同一句（中英各断言一次），仍为 `role="alert"`、带“选择公司” | 组件测试 | 同 2 与现有 |
| 6 | 不回退：#692 的 `textbook-sample-host`、`textbook-sample-link` 测试和慢测按“冲突域”的规定只改 `missing` 句子的文案来源，其余行为断言不变且仍通过；其他使用 `missingCompany` 的现有测试除 2–5 明确改变的断言外不改。PR 列出这些测试文件的 diff，评审逐行核对只涉及文案键 | 组件测试 / 慢测 | 现有 |
| 7 | 中英、红绿主题与键盘：页面 `unlisted` 提示中的“加载更多”和 4b 的“重试”可用 Tab 到达、Enter 触发；`unlisted` 提示用现有 `MessageBar` 的 info 样式，失败与 `missing` 用 danger 样式，与 #692 目录一致，不新增样式 | 组件测试 | 同 2 |
| 8 | 可读性常设门槛（D940）：PR 列出改动文件中最长的三个文件与三个函数 | PR | PR |
| 9 | 打包：首屏 ±0（新文案与判定都不得进入首屏块；若 `company-switcher.tsx` 在首屏块内，文案放到懒加载块，由调用处传入）；首屏须同时满足 D454 四条（第④条允许屏蔽哈希后 gzip-9 差 ≤ ±10 B）才视同 ±0；受影响路由各自列出增量，按实际 base → head 计：Budget、budget-ai-draft、Variance、Companies、home insights-card 五条路由 各 ≤ +448 B（D969），其余路由各 ≤ +256 B（D966，不变）；新逻辑放进现有共享块，不新开会改变入口 `mapDeps` 的分块；S43 首屏总量上限 153,273 B 不变；PR 附完整 bundle-measure 报告（确切 base/head SHA、构建来源、D454 四条逐条结果、逐路由增量表）；[#705](https://github.com/lingshf/ai-native-erp/pull/705) 正文的局部路由表（`eda790c` → `19398c3`）可链接，但不代替完整报告；超出即停下报 TL | bundle-measure | PR |
| 10 | 界面截图（R3）：应用栏 `unlisted` 状态，中文红、英文绿各一张，1440 px | 截图 | `design/ui/screenshots/COMPANY-SWITCHER-01/` |

## 不在范围

- 应用栏选择器的搜索或分页（公司多于 100 条时的选择体验），如有需要登记为候选。
- 公司页列表本身的分页与“加载更多”。
- 其他页面（如交易各页）只按已加载的页判定公司的问题：本项只统一显示“不存在”文案的调用处。实现中如发现别的页面也误报，PR 中列出并登记为候选，不扩大本项范围。
