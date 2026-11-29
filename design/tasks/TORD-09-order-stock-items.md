# TORD-09 订单与报价支持库存商品

- Sprint：S35（[计划](S35.md#tord-09-订单页支持库存商品)）　依赖：S35 计划（[#504](https://github.com/lingshf/ai-native-erp/pull/504)，已合并为 `1fb06d3`）；R3 另依赖 PROC-10 合并　基于 main `1fb06d3`　建议分支：`tord-09-order-stock-items`
- 冲突域（逐个列文件，不加迁移，不改服务端）：
  - web（产品代码）：
    - `packages/web/src/trade-orders/order-option-lists.tsx`：`orderOptions` 的商品过滤（`:21-25`）；
    - `packages/web/src/trade-orders/order-messages.tsx`：`OrderSavedNotice` 的 `<a>`（`:44`）改为路由器 `Link`。
  - 新增测试文件（预先允许，不另申请）：
    - `packages/web/test/trade-orders-stock.test.tsx`：建议列表、报价页建议、保存提示 `Link`、`href="#/` 守卫（侧栏离开确认不在此重复，见下一条）；
    - `packages/infra/test/application/trade-order-stock-invoicing.test.ts`：订单 → 发票的库存过账、在库不足、报价转单跨税率。
  - 改动已有测试（不加用例，净增 0 行）：`packages/web/test/trade-orders.test.tsx:183`，把 `expect(confirm).toHaveBeenCalledWith(t("tord.leaveConfirm"))` 原处改为 `expect(confirm.mock.calls).toEqual([[t("tord.leaveConfirm")]])`，即“恰好一次、文字相同”（验收 6b）。同一用例 `:168-189` 的其余断言不动。
  - 改动已有测试夹具：`packages/web/test/trade-orders-fixtures.ts`（202 行，不是热点）只追加一个启用的库存商品与一个停用的库存商品（`type: "stock"`，写法照已有费用商品夹具），净增 ≤ 40 行，不改已有夹具。infra 测试支撑文件 `packages/infra/test/support/inventory-ledger.ts`、`trade-ledger.ts` **只读**：库存订单行在新测试文件中用 `order({ lines: [...] })`（`trade-ledger.ts:202-234`，`lines` 可覆盖）构造，不改这两个文件。
  - 共享单文件：`scripts/test-shard-weights.json`（登记上面两个新文件）。与 PROC-10 共用，**PROC-10 先合并**，本任务 rebase 后重新登记（[S35 泳道](S35.md#泳道按冲突域)）。
  - 取证：`design/tasks/TORD-09-evidence/`（R3 脚本与截图，D446 例外，不属于产品代码），必须使用 PROC-10 的 `scripts/r3/dialogs.mjs`。
  - 受影响的 e2e 断言：
    - 必须继续成立：`packages/web/test/trade-orders.test.tsx:66-70`（保存提示中的链接，`href` 仍为 `#/trade-invoices`：`Link` 在 `HashRouter` 下渲染的 `href` 带 `#`）；`:168-189`（未保存草稿点侧栏发票链接时确认，取消后草稿不变；本任务只把 `:183` 收紧为恰好一次）；`packages/infra/test/support/trade-gui/scenario/orders.ts:16`（订单 GUI 场景用 datalist 组合框录入商品，选项变多不影响按编码录入）。
    - 须随本任务改：无。检索：`git grep -n "tord-product-options\|toInvoices\|#/trade-invoices" -- packages/web/test packages/infra/test`，命中只有上面几处与 `trade-orders.test.tsx:188,832,1459`（地址断言，与本任务无关）。
  - 受影响的文档（同 PR 修改）：
    - `docs/user/inventory.md:23`：删去“订单页不列库存商品”，改为“订单页与报价页的建议列表含库存商品；保存订单不查库存，开票过账时才按库存规则校验”；
    - `docs/user/trade.md:179,181`：“当前仍是非库存订单”“订单仍限于非库存订单”改为“v0.23.0 及更早限于非库存商品，之后的版本订单页也列库存商品”；`:187` 的“v0.23.0 仍然”一条保留为历史说明，在其后加“之后的版本已支持”；
    - `CHANGELOG.md:7` 的 `[Unreleased]`：写入用户可见变化。
    - 不改：`CHANGELOG.md:45,591,635` 等已发布版本的条目、`docs/release/*`、`docs/demo/*`（历史记录）。检索：`git grep -n "非库存\|order-option-lists" -- docs README.md CHANGELOG.md`。
  - **不涉及**：迁移与 schema、`packages/core`、`packages/infra/src`、HTTP 契约、发票页（`trade-invoices/`）、库存页、过账与成本规则、界面文案键。
- 类型：功能（前端）
- 优先级：P1（S34 唯一已知限制，FEAT-04，D676）

## 现状（main `1fb06d3`；产品代码与 `cac3853` 相同：`git diff --stat cac3853 1fb06d3 -- . ':!design'` 无输出）

- 订单与报价的商品建议由 `orderOptions` 过滤：采购只列 `expense`、销售只列 `service`（`packages/web/src/trade-orders/order-option-lists.tsx:21-25`）。报价页复用它：`orderOptions(entry, "AR")`（`packages/web/src/trade-quotes/quote-entry.tsx:62`）。商品查询一次取 500 条（`packages/web/src/trade-orders/use-order-entry.ts:19,55`）。
- 服务端接受库存商品：订单计价 `calculateOrder` → `resolveLines` → `invoiceLineAccount`（`packages/core/src/application/trade-documents.ts:676-681,587`），对采购、销售都允许 `stock`（`packages/core/src/application/trade-inventory-lines.ts:16-19`）；报价计价走订单服务（`packages/core/src/application/trade-quotes.ts:75,87`）。
- 发票行与订单行只比对商品编码，不看类型（`packages/core/src/application/trade-invoice-order-match.ts:77`）；`draftFromOrder` 逐行复制商品与剩余数量（`packages/web/src/trade-invoices/invoice-model.ts:78`）。
- 出库数量不足时，过账被拒绝：`INSUFFICIENT_STOCK`（`packages/core/src/application/trade-inventory-errors.ts:13`），界面提示 `tinv.issue.inventoryInsufficientStock`（`packages/web/src/trade-invoices/inventory-rejection.ts:17`）。
- 报价转单按订单日重新计价（`packages/core/src/application/trade-quotes.ts:189-197`）。测试夹具中 VAT 在 2026-03-14 前为 13%、自 2026-03-15 起为 9%（`packages/infra/test/application/trade-quotes.test.ts:41`；种子 `packages/infra/test/support/trade-ledger.ts:246`）。
- 库存测试夹具：`useInventoryLedger` / `inventorySteps`，库存商品 `BOLT`、`NUT`，存货科目 `1310`（`packages/infra/test/support/inventory-ledger.ts:39-54,79,134,166`）。
- 保存提示：`<a href="#/trade-invoices">`（`packages/web/src/trade-orders/order-messages.tsx:44`）。保存成功后 `setDirty(false)`（`packages/web/src/trade-orders/order-entry-commands.ts:117-120`），任何编辑先 `setSaved(null)` 隐藏提示（同文件 `:30-34`）。订单页的离开守卫只在 `busy` 或 `unsaved` 时安装（`packages/web/src/trade-orders/use-order-leave-guard.ts:15`）。所以保存提示可见时守卫没有安装，原生链接今天也不会弹确认；改成 `Link` 是执行 D677（界面内跳转一律走路由器），不是修复一个已出现的双弹。
- 没有测试覆盖“订单上的库存商品”：`git grep -n -i stock -- packages/web/test/trade-orders* packages/infra/test/*order*` 无输出。
- `href="#/` 在 `packages/web/src` 中只有一处：`git grep -n 'href="#/' -- packages/web/src` → `order-messages.tsx:44`。skip link 是 `href="#workspace-main"`（`packages/web/src/App.tsx:142`），不匹配。

## 设计决定（产品负责人）

1. **建议列表**（D676）：采购列 `expense` 与 `stock`，销售与报价列 `service` 与 `stock`；只列 `active`；顺序沿用查询结果（不另排序）。
2. **不查库存、不预留**：订单与报价保存时不检查在库数量；库存只在发票过账时按现有规则校验。
3. **跳转**（D677）：保存提示的“前往发票页”用 `react-router-dom` 的 `Link to="/trade-invoices"`（先例：`packages/web/src/trade-invoices/inventory-rejection-view.tsx:2,44`）。
4. **范围护栏**：发现必须改服务端、加迁移或加文案键时停下，交 Product/Design 重写（S35 砍项）。
5. **用户可见变化**：订单页（采购、销售）与报价页的商品建议多出库存商品；从含库存行的订单开票，库存行按剩余数量带入并按现有库存规则过账。保存提示链接外观与行为不变。

## 导航与历史

- **机制**：保存提示改用 `Link`，由路由器 `pushState`，不再依赖原生 hash 跳转。不加监听器，不改 `leave-guard-history.ts`、`leave-guard-gate.ts`、`use-order-leave-guard.ts`。
- **注册位置与顺序**：不变（守卫由 `use-order-leave-guard.ts:14-49` 在页面变脏的那次提交中安装；gate 由 `App.tsx:5` 静态导入，早于 `HashRouter`）。
- **可接受的限制**：无新增。

## 范围

1. `orderOptions` 的商品过滤按决定 1 修改。
2. `OrderSavedNotice` 的链接改为 `Link`。
3. 新增测试（见验收），登记分片权重；同步用户文档与 `CHANGELOG.md`。
4. R3：真实 Chrome 截图（见证据要求）。

## 入口参数与异常

不适用：不新增或改动 URL、查询或路径参数；订单页 `company`、`order` 参数与报价页参数的处理不变。

## 不在范围

- 订单行的收货、预留、在库提示；订单页显示在库数量。
- 库存行的贷项（现有规则拒绝 `INVENTORY_CREDIT_UNSUPPORTED`，`packages/core/src/application/trade-inventory-credit.ts:17`）。
- 发票页的商品建议（已按编码录入，不在本任务）。
- 回改历史 Demo、发布说明与已发布的 CHANGELOG 条目。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 采购订单建议列表含启用的 `expense` 与 `stock`，不含 `service` 与停用商品；销售订单与报价含启用的 `service` 与 `stock`，不含 `expense` 与停用商品；同一份商品数据下列表顺序与查询结果顺序一致 | 单元（jsdom） | Linux CI（PR verify） | 新增 `trade-orders-stock.test.tsx`：`lists stock products for purchase and sales orders`、`lists stock products on the quote page` |
| 2 | 采购：保存含 `BOLT` 行的采购订单；用发票行引用订单行开票过账，生成入库流水与成本层，订单开票状态按现有规则为 `partial`（部分数量）或 `full`（全部） | 集成（真实 SQLite） | Linux CI（PR verify） | 新增 `trade-order-stock-invoicing.test.ts`：`receives stock invoiced from a purchase order` |
| 3 | 销售：在库足够时从销售订单开票过账，按 FIFO 结转销货成本（借 `5000`、贷 `1310`），订单状态更新；在库不足时过账被拒，错误码 `INSUFFICIENT_STOCK`、路径与直接开发票相同，订单行与开票状态不变，不写库存流水 | 集成 | Linux CI | 新增：`issues stock invoiced from a sales order at FIFO cost`、`rejects an order invoice short of stock like a direct invoice` |
| 4 | 不查库存：在库为 0 时，含 `BOLT` 数量 10 的销售订单与报价都能保存 | 集成 | Linux CI | 新增：`saves orders and quotes regardless of stock on hand` |
| 5 | 报价转单：报价日 2026-03-01（VAT 13%）含 `BOLT` 行，订单日 2026-03-20（VAT 9%）转单；订单行的商品、数量、单价、折扣、税码与报价相同；税额按 9% 计算，不断言净额、税额、总额与报价相等 | 集成 | Linux CI | 新增：`converts a stock quote keeping its inputs and taxing on the order date` |
| 6a | 保存后用键盘 Tab 到“前往发票页”并按 Enter，进入发票页，`window.confirm` 调用 0 次 | 单元（jsdom） | Linux CI | 新增：`opens invoices from the saved notice without asking` |
| 6b | 草稿有改动时点侧栏 `NavLink`“采购与销售发票”（`packages/web/src/App.tsx:227`；S35 计划第 6 条引的 `:3,206-215` 有误，以此为准），`window.confirm` 恰好 1 次、文字为 `tord.leaveConfirm`；取消后地址仍为 `#/trade-orders`，草稿不变 | 单元（jsdom） | Linux CI | 已有 `asks before leaving an unsaved draft`（`trade-orders.test.tsx:168-189`），`:183` 原处收紧，不新增同路径用例 |
| 6c | 6a、6b 的同一行为在真实 Chrome 中成立：6a 弹窗 0 次，6b 恰好 1 次 | 真实 Chrome（R3） | Windows 本机，D442 时段 1 | `design/tasks/TORD-09-evidence/capture-tord09.mjs`（新增），用 `scripts/r3/dialogs.mjs` 声明每步期待的对话框 |
| 7 | `packages/web/src` 中没有 `href="#/`；测试读取源码检索，命中时报出文件与行号 | 单元 | Linux CI | 新增：`keeps in-app links on the router` |
| 8 | 范围：`git diff --stat origin/main` 不含 `packages/core`、`packages/infra/src`、迁移、`ui/*-labels.ts` | `git diff` | — | PR 正文附输出 |
| 9 | 文档：上文“受影响的文档”逐条已改；`[Unreleased]` 有条目 | `git diff` | — | PR 正文附 diff 摘要 |
| 10 | 截图：采购订单、销售订单、报价的建议列表展开（含库存商品），以及从订单开出的库存行发票预览；zh/red 与 en/green 各一组，1440 宽 | 真实 Chrome（R3） | Windows 本机，D442 时段 1 | `capture-tord09.mjs` |

## 性能考虑

- **规模 / 热点**：建议列表在已加载的商品查询上过滤（上限 500 条，`use-order-entry.ts:19`），改的是过滤条件，不加请求。
- **读写路径与索引、查询次数、分页、事务**：不适用，服务端不改。
- **前端开销**：datalist 选项数增加至多为库存商品数，仍在 500 条上限内。
- **预算与验证方式**：不设新预算。理由：不加请求、不改 chunk 结构。被改的两个文件都在订单页路由 chunk（`trade-orders/` 由路由懒加载，`App.tsx:1` 的 `lazy`），不在首屏；PR 用 `node scripts/measure/bundle-measure.mjs --base <40 位> --head <40 位> --work <新目录>` 附首屏 ±0 的输出（`-HASH` 掩码，D502）。

## 可读性

- **热点文件**（路线图 §5 ③，`wc -l` 实测于 `1fb06d3`）：`packages/web/test/trade-orders.test.tsx` 1787 行，本任务允许净增 **0**（只改 `:183` 一行；`:66-70` 继续成立，无需改；新用例一律进新文件）。其余被改文件不是热点：`order-option-lists.tsx` 66 行、`order-messages.tsx` 80 行、`trade-orders-fixtures.ts` 202 行（净增 ≤ 40）、`scripts/test-shard-weights.json`、`docs/user/trade.md`、`docs/user/inventory.md`；`CHANGELOG.md` 是热点但只在 `[Unreleased]` 加条目，净增远小于 ③ 的上限。
- **结构要求**（② ④）：类型判断写成一个按方向返回允许类型集合的小函数（例如 `allowedProductTypes(side)`），`orderOptions` 只调用它，不在 JSX 中写条件。两个新测试文件复用 `packages/infra/test/support/inventory-ledger.ts`、`trade-ledger.ts`（只读）与 `packages/web/test/trade-orders-fixtures.ts`，新增的库存商品夹具只放进 `trade-orders-fixtures.ts`（写入范围见冲突域），不在测试文件里复制种子；订单 → 发票 → 过账的断言流程若在新文件中出现第三次，抽成文件内具名函数。
- **搬移类任务**：不适用，无搬移。
- **验收**：PR 正文“可读性”一节按路线图 §5 ①–⑥ 填写。

## 设计阶段质量项

- **UI**：applicable。主路径不变（录入 → 保存 → 前往发票页）；沿用 datalist 组件与 `MessageBar`；空、加载、错误状态不变（`OrderOptionsFailed`）；键盘：6a 用 Tab+Enter；中英文、红绿主题由验收 10 截图覆盖；教学模式不受影响（不改教学提示）。
- **功能边界**：applicable。只改前端过滤与一个链接组件；数据流与状态归属不变；失败边界：库存不足由发票过账拒绝，订单不受影响（验收 3）。
- **性能计划**：applicable，见“性能考虑”；无 `to_confirm`。
- **类型**：新测试用 TS；不新增 `.mjs`（R3 脚本按 D446 例外，用 JSDoc）。

## 证据要求

| 验收 | 证据类型 | 命令或产物 | 取证位置 | 核对人 |
| --- | --- | --- | --- | --- |
| 1、6a、6b、7 | jsdom 测试 | `npx vitest run --project web packages/web/test/trade-orders-stock.test.tsx packages/web/test/trade-orders.test.tsx`，附汇总行；6b 另附 `git diff --numstat` 中 `trade-orders.test.tsx` 为 `1 1` | 本机 + CI 成功 run（PR verify） | QA |
| 2–5 | SQLite 集成 | `npx vitest run --project infra packages/infra/test/application/trade-order-stock-invoicing.test.ts`，附汇总行 | 本机 + CI 成功 run | QA |
| 6c、10 | 真实 Chrome | `capture-tord09.mjs` 日志（含每步对话框记录）与截图 | Windows 本机，D442 时段 1（PROC-10 合并、本分支 rebase 之后） | QA |
| 8、9 | diff | `git diff --stat origin/main` | PR 正文 | Reviewer |
| 首屏 ±0 | 构建比对 | `bundle-measure.mjs` 完整输出与退出码 | 本机干净 worktree | Reviewer |

- 真实 Chrome 取证按路线图 §5 UI PR 证据清单 1–10 项；先 build 并断言 dist 新于 HEAD。
- 测试满载耗时：两个新文件的 vitest 汇总行原文；昂贵准备（模板账套）每文件一次（`useInventoryLedger` 已在 `beforeAll` 建模板）。
- 本机全量 web 测试：`npx vitest run --project web`，附汇总行。
- **合并后检查**：main Full 的 unit 格中两个新文件通过（jsdom / HTTP 无关，真实 SQLite）。合并前门槛是本证据计划完整；合并后的 Full 由 TL 在 PR 评论记录。

## 设计自查

- [x] 1 事实有来源（见“现状”，否定断言附检索命令）
- [x] 2 进行中的 PR：无（#504 已合并，本任务书据其验收展开）
- [x] 3 依赖与泳道一致（PROC-10 先合并）
- [x] 4 不新增 CSS
- [x] 5 转述保留限定语
- [x] 6 共享单文件 `scripts/test-shard-weights.json` 已列入泳道
- [x] 7 不涉及入口参数
- [x] 8 旧口径（“脏草稿点保存提示链接”）已在 S35 计划原处改掉
- [x] 9 导航与历史已写
- [x] 10 只在 1440 宽截图；不做几何断言
- [x] 11 证明条款：无“等价 / 字节”证明，首屏 ±0 用入库脚本
- [x] 12 受影响的 e2e 断言与检索命令已列
- [x] 13 热点文件与允许净增已列
- [x] 14 检索命令已在 `1fb06d3` 上实跑
- [x] 15 无门禁类验收
- [x] 16 满载耗时要求已写
- [x] 17 被改文件都在订单页路由 chunk，首屏 ±0
- [x] 18 四项质量项已填
- [x] 19 每条验收写了证据类型与平台；文档同步时点为“同 PR”
- [x] 20 合并后检查已列
- [x] 21 PR 正文附“断言 → 来源”（本任务书 PR 附）
- [x] 22 不钉版本
- [x] 23 证据计划逐条写明
- [x] 24 跨文件验收按文件列在“受影响的文档”
