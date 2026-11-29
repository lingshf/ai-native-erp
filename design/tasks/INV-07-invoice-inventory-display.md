# INV-07 发票页：入库 / 出库成本、毛利与库存错误提示

- Sprint：S34（[库存设计 §11](../inventory-design.md#11-任务切片d653)）　依赖：INV-03（采购入库）、INV-04（销售出库与销货成本），均已合并　分支：`lingshf-inv-07-invoice-inventory-display`
- 冲突域（逐个列文件）：
  - 本片写入：
    - `packages/web/src/trade-invoices/`：新增 `inventory-columns.tsx`（预览库存列）、`inventory-rejection.ts`（拒绝原因解析与链接）、`inventory-rejection-view.tsx`（拒绝事实区）、`inventory-receipt.tsx`（回执库存摘要）；修改 `preview-panel.tsx`、`invoice-messages.tsx`、`invoice-entry-commands.ts`、`invoice-model.ts`、`invoice-lines-tab.tsx`、`invoice-entry.tsx`；
    - 文案：`packages/web/src/ui/trade-labels.ts`（`tinv.inventory.*` 与 4 个 `tinv.issue.inventory*`，中英各一份）；
    - 样式：`packages/web/src/pages/trade-invoices.css` 只加负毛利一条规则（发票页自己的样式文件）；
    - 测试：`packages/web/test/trade-invoices.test.tsx`、`packages/web/test/trade-adjustments.test.tsx`。
  - **范围扩大（协调者 D663 批准）**：取消与贷项的拒绝只从“预付、贷项与专用纠错”页发出，所以挂接点扩到 `trade-adjustments/action-commands.ts` 的 `report()`（约 +10 行）；文案与格式化放在 `trade-invoices/inventory-rejection*.ts(x)`。为让提示带发票链接，错误状态从字符串改为 `ReactNode`，连带两行类型改动：`trade-adjustments/use-action-entry.ts`（`useState` 类型一行）与 `trade-adjustments/action-messages.tsx`（`ActionErrors` 的入参类型与 key）。这两处超出“只改 `report()`”的字面，已由协调者 D668 显式批准，条件是只做传递和渲染链接所必需的最小改动、不借机重构。收不回 `report()` 一处：`report()` 只能经 `setError` 写状态，状态类型不放宽就无法携带链接；`ActionErrors` 原先以文本做 key，`ReactNode` 不能作 key，所以改为按固定槽位做 key。
  - **不涉及**：契约（只读消费 `contracts/trade-documents.ts` 的 `inventory` 块与错误 `params`）；INV-05 的报表存储、报表领域类型与报表页；`http/index.ts`；`App.tsx`；`ui/labels.ts`。
  - 受影响的组件断言：`trade-invoices.test.tsx:196` 期望错误文本 `"<文案> (lines.0.unitPrice)"`，本片保持该格式不变。受影响的 e2e 断言：无（`git grep -n "inventory" -- packages/*/test/**/*.slow.test.*` 无发票页断言）。
  - 受影响的文档：无；用户手册的库存章节由 Knowledge Lead 在 INV-A 验收批次补写。
- 类型：功能（界面）
- 优先级：P1（INV-AC-12）

## 现状（main `f225114`）

- 预览响应 `inventory.lines` 必有（可为空），是 `kind: "receipt" | "issue"` 的判别联合；`lineId` 与 `calculation.lines[].id` 相同（`contracts/trade-documents.ts:227-264`）。回执的 `inventory` 只在含库存商品行时出现（同文件 `:279-291`）。
- 库存拒绝走 400 `INVALID_REQUEST`：`params = { reason, ...参数 }`，`fieldErrors[0] = { path, messageKey: "api.error.tradeDocument.<rule>" }`（`infra/src/http/errors.ts:113`、`core/src/application/trade-inventory-errors.ts`）：

  | reason | rule | path | params |
  | --- | --- | --- | --- |
  | `INVENTORY_DATE_ORDER` | `inventoryDateOrder` | `accountingDate` | `earliestDate` |
  | `INSUFFICIENT_STOCK` | `inventoryInsufficientStock` | `lines.N.quantity` | `product`、`availableQuantity`、`requiredQuantity` |
  | `INVENTORY_CANCEL_ORDER` | `inventoryCancelOrder` | `itemId` | `laterDocuments`（逗号分隔的 documentId） |
  | `INVENTORY_CREDIT_UNSUPPORTED` | `inventoryCreditUnsupported` | `lines.N.sourceLineId` | 无 |

- 指纹过期在确认时返回 409 rule `stale`，现有映射为 `tinv.issue.stale`；但现在确认失败后保留旧预览，确认按钮仍可点，再点仍是同一个过期指纹。
- 发票页 `failure()`（`invoice-model.ts`）把 `messageKey` 末段映射到 `tinv.issue.<rule>`；只要加上同名文案，映射自动生效。
- 调整页 `report()`（`trade-adjustments/action-commands.ts:119-124`）直接显示原始 `messageKey`。

## 设计决定

- 预览表：只在 `inventory.lines` 非空时加列。采购发票加“入库成本”；销售发票加“出库成本（FIFO）”“毛利”。非库存商品行显示“—”；零成本显示 `0.00`（不是“—”）；负毛利带负号并用危险色（不只靠颜色）。合计行只合计库存商品行。
- 回执：有 `inventory` 时在成功条下列出每个库存行：行号、商品、数量、成本（销售另加毛利）。
- 拒绝提示：沿用 `InvoiceErrorBar`，在原文案下加一组固定标签的事实（不用占位符，与现有标签体系一致）：
  - 日期链：最早可用日期；教学模式下解释 INV-A 为什么不允许补录。
  - 库存不足：商品、可用量、需求量。
  - 取消被拒：之后的发票，逐张链接到 `#/trade-invoices?company=<c>&invoice=<documentId>`。用 React Router `Link`（与来源订单链接相同），不用原生 `<a href="#…">`：原生链接按 Enter 时，先经过页面的离开守卫，地址变化后又经过常驻的历史守卫，脏草稿会被问两次，第二次被拒就留在原页（QA 6101937358）。用 `Link` 只问一次。
  - 贷项不支持：只显示文案。
  - 有字段位置时给“转到字段”按钮，聚焦对应输入框（行输入框新增 `id="tinv-line-<序号>-<字段>"`）。
- 确认时（设计 §5 C1–C3）：
  - C2 指纹过期：自动重新预览，并提示“预览后配置或库存成本已变化，已重新预览”；重新预览失败时显示那次失败。
  - C3 库存不足、日期链：清掉预览，确认按钮不可用，提示与预览时相同。是否清预览按错误规则（本地化 key）判断，不依赖展示参数；`params` 缺字段时同样清掉，只是不显示事实。
- 不新增“使用最早日期”按钮：转到字段后用户自行修改，少一个状态分支。

## 范围

1. 预览库存列与合计（`inventory-columns.tsx` + `preview-panel.tsx`）。
2. 教学模式：采购“存货 ↑、应付 ↑，进项税不可抵扣部分计入成本”；销售说明 FIFO 与毛利；日期链说明不允许补录。
3. 回执库存摘要（`inventory-receipt.tsx`）。
4. 四种拒绝的文案、事实、字段定位与链接（`inventory-rejection.ts` + `inventory-rejection-view.tsx`）。
5. 确认时 C2 / C3 行为（`invoice-entry-commands.ts`）。
6. 调整页 `report()` 挂接（D663）。

## 不在范围

- 凭证预览的销货成本行：已由 INV-04 在现有过账预览表中显示，本片不改。
- 库存页（INV-06）与核对报表（INV-05）。
- 契约与服务端错误。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 采购预览：库存行显示入库成本，非库存行“—”，零成本 `0.00`，合计只计库存行 | 组件测试 | Linux CI（jsdom） | `trade-invoices.test.tsx`“shows receipt cost …” |
| 2 | 销售预览：出库成本（FIFO）与毛利；负毛利带负号与 `tinv-negative` 类 | 组件测试 | 同上 | “shows issue cost and margin …” |
| 3 | 无库存行时表头不变（不多列） | 组件测试 | 同上 | 现有用例（`inventory: { lines: [] }`）仍按原表头通过 |
| 4 | 预览库存不足：文案 + 商品 / 可用量 / 需求量；确认不可用；“转到字段”聚焦该行数量 | 组件测试 | 同上 | “explains insufficient stock …” |
| 5 | 日期链：文案 + 最早可用日期；“转到字段”聚焦记账日期；教学模式说明 | 组件测试 | 同上 | “explains the inventory date chain …” |
| 6 | 确认时 C2：自动重新预览，提示库存成本已变化，确认可再次使用且用新指纹 | 组件测试 | 同上 | “refreshes the preview when inventory cost changed …” |
| 7 | 确认时 C3：提示同预览，预览清除，确认不可用 | 组件测试 | 同上 | “withdraws the preview when confirm finds …”（参数齐全；库存不足、日期链各缺参数一例） |
| 8 | 回执显示库存行数量与成本 | 组件测试 | 同上 | “shows receipt cost …” |
| 9 | 调整页取消被拒：文案 + 之后的发票链接（href 正确）；贷项不支持：文案 | 组件测试 | 同上 | `trade-adjustments.test.tsx`“explains inventory rejections …”；脏草稿时离开只问一次：拒绝则留在原页并保留草稿，接受则打开目标发票的详情。见 `trade-invoice-links.test.tsx` 中的“INV-07 later-invoice link from a rejected cancel”。改回原生 `<a>` 时，“接受”用例会失败（问了 2 次） |
| 10 | 英文标签渲染 | 组件测试 | 同上 | 验收 2 用例切英文断言 |
| 11 | 390 与 1440：页面级 `scrollWidth <= innerWidth`；中 / 红、英 / 绿；键盘 Tab 到“转到字段”Enter 聚焦 | 真实 Chrome 取证 | Windows 本机 Chrome（R3/4207，协调者批准后） | “证据要求” |

## 边界用例

| 情形 | 表现 |
| --- | --- |
| 零成本（成本 0） | 显示 `0.00`，不是“—” |
| 负毛利 | `-12.00`，危险色；负号保证不只靠颜色区分 |
| 非库存商品行 | 库存列“—”；不计入合计 |
| 全部非库存（`lines: []`） | 不加列，与现状逐字相同 |
| 日期链 | 文案 + 最早可用日期 + 转到“记账日期” |
| 库存不足 | 文案 + 商品 / 可用量 / 需求量（按语言格式化） + 转到该行“数量” |
| 取消被拒 | 文案 + 之后的发票链接（逗号拆分；空项忽略） |
| 贷项不支持 | 文案；`path` 原样显示 |
| `params` 缺字段或类型不对 | 只显示文案，不显示事实（不抛错） |
| 指纹过期 | 自动重新预览 + 提示；重新预览也失败时显示那次失败 |

## 性能考虑

- 只在渲染时对 ≤ 100 个库存行建一次 `Map`（按 `lineId`）并求和；无新请求（C2 的重新预览只在确认被拒时发 1 次）。
- 首屏 chunk：新增文案约 1 KB（`trade-labels.ts` 在首屏）；新组件在发票页懒加载 chunk 内。

## 可读性

口径按[路线图 §5 可读性 ①–⑥](../roadmap.md#5-团队流程)：

- **热点**：`ui/trade-labels.ts` 496 行（本片 +约 40 行，仍 < 800）；`invoice-entry-commands.ts` 246 行（本片净增 ≤ 25 行）。其余文件均 < 200 行。
- **结构**：
  - 解析与渲染分开：`inventory-rejection.ts` 只把错误转成判别联合（无 JSX），`inventory-rejection-view.tsx` 只渲染；发票页与调整页共用这两处，不复制文案。
  - 库存列独立成 `inventory-columns.tsx`，`preview-panel.tsx` 只多两个挂接；回执摘要独立成 `inventory-receipt.tsx`。
  - 字段定位的 id 规则只在一个函数（`fieldId`）里，行输入框与按钮都调用它。
  - 每个新文件 ≤ 120 行，函数 ≤ 40 行、嵌套 ≤ 3 层；不用占位符模板，事实用固定标签。
  - 无隐式依赖：语言、公司、教学开关都经参数传入，不读 `document.documentElement.lang` 或全局状态。
- **测试夹具**：固定编码、日期、数量与金额。
- **验收**：PR 正文“可读性”一节列出新文件行数。实测：`inventory-columns.tsx` 67、`inventory-receipt.tsx` 38、`inventory-rejection.ts` 64、`inventory-rejection-view.tsx` 102。

## 设计阶段质量项

- **UI**：`applicable`。在现有预览表、成功条、错误条上加内容，不改布局；新列在 `.grid-wrap` 内，窄屏横向滚动。键盘：“转到字段”是普通按钮，Tab 可达。中英文；红绿主题只用主题变量。
- **功能边界**：只读消费契约；状态仍在 `useInvoiceEntryState`。
- **性能计划**：见上。
- **类型**：原生 TS；拒绝原因为判别联合。

## 证据要求

- 门禁：`npm run typecheck`、`npm run check`、`npm run check:boundaries`、`npm run build`；相关 vitest（`trade-invoices`、`trade-adjustments`）。本机缺 vitest 5.1.2 时临时用 5.1.0，以 CI 为准。
- 真实 Chrome（验收 11）：获批 R3/4207 后，在最终 head 上 build，固定数据：一个库存商品先采购后销售（含一次负毛利），一次超量销售触发库存不足。脚本在 `INV-07-evidence/`（取证用，非产品代码）：`steps-inv07.ps1` 交给 `scripts/slot/slot-run.ps1`；`run-inv07.ps1 -SkipCapture` 用作 dry-run。按 D670，打开调整页“之后的发票”链接（截图 08）放在所有组合的 01–07 之后统一执行；对话框与导航等待都有 15 秒上限，超时即失败退出，不会挂住。第 8 步会记录并接受每一个对话框，并断言只弹出一次 confirm。

  | 视口 | 测量 | 阈值 | 来源 |
  | --- | --- | --- | --- |
  | 390 | 预览与错误条显示时 `scrollWidth <= innerWidth` | 必须成立 | 中 / 红、英 / 绿 |
  | 1440 | 同上 | 必须成立 | 同上 |
  | 1440 | Tab 到“转到字段”，Enter 后 `document.activeElement` 为对应输入框 | 必须成立 | 键盘 |

## 设计自查

- [x] 1 事实断言有来源（文件与行号）
- [x] 2 INV-05 不写本片文件
- [x] 3 依赖 03、04，与设计 §11 一致
- [x] 4 新 CSS 只一条 `.trade-invoices` 前缀规则
- [x] 5 范围扩大（D663）已写明
- [x] 6 边界用例逐条列出
