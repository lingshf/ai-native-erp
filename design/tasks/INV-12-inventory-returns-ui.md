# INV-12 库存退货：调整页、文案与文档

- Sprint：S36（[计划](S36.md#invb-des-与-inv-b-开发)；[库存设计 §15.11](../inventory-design.md#1511-界面d707)）　依赖：INV-11 已合并　建议分支：`inv-12-inventory-returns-ui`
- 冲突域（逐个列文件）：
  - 页面：`packages/web/src/trade-adjustments/action-allocation-tab.tsx`（“实物退货”标签）、`action-result-tab.tsx`（`CreditLinesTable` 两列）、`action-commands.ts` / `action-draft.ts`（库存行固定发送 `movement:"return"`）；
  - 拒绝：`packages/web/src/trade-invoices/inventory-rejection.ts`（新原因与 `laterCredits` 解析）、`inventory-rejection-view.tsx`（纯文本列出后续贷项）；
  - 文案：`packages/web/src/ui/trade-labels.ts`（§15.11 表中的键，中英同时）、`packages/web/src/ui/inventory-labels.ts`（四种新种类）、`packages/web/src/ui/trade-adjustment-teaching.ts`（如需拼接）；
  - 文档：`docs/user/inventory.md`（新“退货”一节；§8 `:58` 改写）、`CHANGELOG.md` `[Unreleased]`（`:7` 一带，不改 0.23.0 段 `:79`）；
  - 新增测试：`packages/web/test/trade-adjustments-returns.test.tsx`；`scripts/test-shard-weights.json` 追加（按合并顺序串行）；
  - 受影响的 e2e 断言：“须随本任务改”——无（`git grep -n -i "physical return" -- packages` 在测试中零命中）；“必须继续成立”——`packages/web/test/trade-adjustments.test.tsx:286`、`:294` 按键 `t("tadj.boundary")` 取文，改文案后仍成立；`packages/web/test/inventory.test.tsx` 全部断言；
  - 受影响的文档：`docs/user/inventory.md`（同 PR）、`CHANGELOG.md`（同 PR）、`docs/flows/inventory-flow.md`（S36 收尾由 Knowledge Lead 补）；
  - **不涉及**：`App.tsx`（不加路由）、`business-events/settings.tsx`（REFAC-44）、`TradePeriodAdmission.tsx`（REFAC-45）、契约与应用层。
- 类型：页面 + 文档
- 优先级：P1（INV-AC-27、28、31）

## 现状（main `9d19c98`）

- 调整页为懒加载路由（`packages/web/src/App.tsx:26-27`）；教学提示在 `TradeAdjustments.tsx:146-148`，键 `tadj.teaching`。
- `trade-labels.ts` 与 `ui/labels.ts` 只被懒加载的路由模块导入（`git grep -ln "labels.ts" -- packages/web/src` 只命中各路由模块与其子组件），不在入口 chunk。
- `tadj.boundary` 写着不执行实物退货（en `trade-labels.ts:3-4`，zh `:280-281`）；`tinv.issue.inventoryCreditUnsupported`（en `:258`，zh `:518`）写着“退货将在后续版本提供”。
- 拒绝视图的后续发票用路由 `Link`（`inventory-rejection-view.tsx:40-45`）；贷项没有单独的深链页面。
- 离开确认：`useInvoiceLeaveGuard` 在有未保存草稿时用 `window.confirm` 与 `beforeunload`（`trade-invoices/use-invoice-leave-guard.ts:20`、`:44`）。

## 设计决定（产品负责人）

按 [§15.11](../inventory-design.md#1511-界面d707)（D707）：

1. 库存商品行在分配页签显示只读 `Badge`“实物退货 / Physical return”；命令固定带 `movement:"return"`，用户无法关闭。库存行的判定来自所选未结项的 `stockLines`（INV-11 契约，§15.11）：不新增请求，每次渲染按当前 `sourceId` 与 `sourceLineId` 重新判定；所选发票不在已加载页中时不带。
2. 结果页签的 `CreditLinesTable` 在有库存行时多两列：退货成本、毛利影响（销售为 −(净额 − 退货成本)，采购为“—”）；凭证预览不改组件。
3. 拒绝：`INVENTORY_RETURN_LAYER_SHORT` 显示商品、可退量、需要量；`INVENTORY_CANCEL_ORDER` 的后续贷项以纯文本（外部单号）列出。
4. 文案按 §15.11 表登记；教学文字只扩展 `tadj.teaching`。
5. 用户文档与 CHANGELOG 按 §15.13。

用户可见变化：
- 调整页可以对采购 / 销售发票上的库存商品行做贷项，显示“实物退货”标签、退货成本与毛利影响；
- 新的拒绝提示（成本层不足；有后续贷项时不能取消）；
- 边界说明与教学文字更新；
- 库存页的移动账出现四种新种类名称；
- 用户文档新增“退货”一节，CHANGELOG `[Unreleased]` 新增一条。

## 导航与历史

不新增导航：不改地址、不加监听。界面内跳转：后续发票沿用现有 `Link`（`inventory-rejection-view.tsx`）；后续贷项为纯文本，不跳转（无深链页面，不新增路由）。

## R3 对话框

经 `scripts/r3/dialogs.mjs` 处理（`watchDialogs(page)` 后按步骤调用 `step(…)`），收尾在 `finally` 中调用 `close()`，其错误使取证失败，不吞掉。取证不在有未保存草稿时离开页面，所以所有步骤期待 0 次。

| 步骤 | 触发操作 | 类型 | 次数 | 处理 | 超时上限 |
| --- | --- | --- | --- | --- | --- |
| 1 | 打开调整页，选采购发票 | — | 0 | — | 10 s |
| 2 | 库存行输入退货数量，预览 | — | 0 | — | 10 s |
| 3 | 确认贷项 | — | 0 | — | 10 s |
| 4 | 销售发票同 2–3 | — | 0 | — | 10 s |
| 5 | 超层剩余的采购退货预览（拒绝提示） | — | 0 | — | 10 s |
| 6 | 取消一个有后续贷项的贷项（拒绝提示） | — | 0 | — | 10 s |
| 7 | 关闭教学模式后重开页面 | — | 0 | — | 10 s |

## 夹具时间与 ID

R3 种子沿用 PROC-10 的种子入口，日期与 ID 由参数注入（固定日期与计数器）；证据为两次生成的账套按主键导出的 SHA-256 相同，PR 正文附命令与完整哈希。

## 范围

页面、拒绝视图、文案、用户文档、CHANGELOG。

## 入口参数与异常

不新增 URL 参数。页面上的异常按 INV-11 的错误码渲染（见上“设计决定”3）；网络或其他失败沿用调整页现有的 `MessageBar` 与重试。

## 不在范围

契约与应用（INV-11）、基准（INV-13）、贷项详情深链页面（不做）。

## 验收标准

来源文件：`packages/web/test/trade-adjustments-returns.test.tsx`（下称 W）；R3 取证脚本（下称 R3）。

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（INV-AC-27） | 同一发票的库存行显示“实物退货”标签，提交的命令带 `movement:"return"`；非库存行不显示、不带；把行号从库存行改为非库存行、或更换为另一张发票后，标签与 `movement` 按新值重算，不沿用旧类型；页面请求数与改前相同 | jsdom 组件测试 | Linux CI | W 新增 `return tag and command`、`return type follows draft` |
| 2（INV-AC-27） | 结果页签有库存行时显示两列且数值来自预览；无库存行时不显示 | jsdom 组件测试 | Linux CI | W 新增 `return columns` |
| 3（INV-AC-27） | 两种新拒绝的中英文案与参数渲染；后续贷项为纯文本 | jsdom 组件测试 | Linux CI | W 新增 `rejections` |
| 4（INV-AC-27） | 真实 Chrome：步骤 1–7，1440 与 390，中 / 英，专业红与专业绿两种主题各截一套（产品无暗色主题，`ui/preferences.ts:3`），教学开 / 关；Tab 顺序与 base 相同；390 页面级 `scrollWidth <= innerWidth` | R3 截图与断言 | Windows 本机，D442 时段 1 个 | R3 |
| 5（INV-AC-28） | 首屏 ±0；TradeAdjustments 路由 chunk ≤ +600 B gzip；共享文案 chunk ≤ +500 B；库存页 chunk ≤ +100 B | `bundle-measure.mjs` 输出 | Linux 或 CI-05 依赖包环境 | 证据要求 |
| 6（INV-AC-31） | 用户文档“退货”一节与 §8 改写；CHANGELOG `[Unreleased]` 一条；0.23.0 段不变 | `git diff` 人工核对 | — | 文档评审 |

## 性能考虑

- **前端开销**：不加请求；表格多两列，渲染量与行数线性（≤ 100 行）。
- **bundle**：预期增长见验收 5，估算方法见 §15.11；实测超出即停下报 TL，不改预算凑数（PROC-11 第 2 项，参照 D683）。
- **chunk 归属**：开工时按 base 的 `dist/.vite/manifest.json` 列出每个被改文件所在 chunk，写入 PR 正文。

## 可读性

- **热点文件**：无超过热点线的文件（`action-allocation-tab.tsx` 200、`action-result-tab.tsx` 127、`action-commands.ts` 214，开工时贴 `wc -l` 原文）；`trade-labels.ts` 只加键。每个文件净增 ≤ 40 行。
- **结构**：两列的格式化放小函数；新函数 ≤ 80 行，嵌套 ≤ 3 层；文案键集中登记在 `trade-labels.ts` / `inventory-labels.ts`。

## 设计阶段质量项

- **UI**：`applicable`。沿用调整页与现有 `Badge`、表格组件；成功反馈沿用确认后的结果页签；空、加载、错误、禁用状态沿用现有；1440 与 390；键盘不新增可聚焦控件；中英文；红绿主题；教学开关。
- **功能边界**：`applicable`。页面只组装命令并渲染预览与拒绝；成本由服务端计算，不在前端重算。
- **性能计划**：`applicable`。bundle 预算见验收 5；无新增请求。
- **类型**：`applicable`。TSX 原生类型。

## 证据要求

| 验收 | 命令或产物 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–3 | `npx vitest run --project web packages/web/test/trade-adjustments-returns.test.tsx` | 本机 + CI | QA |
| 回归 | `npx vitest run --project web`（附汇总行原文） | 本机 + CI | QA |
| 4 | R3 取证脚本原文、截图、退出码；先 build 并断言 dist 比 HEAD 新；断言 → `file:line` 对照 | Windows 本机，D442 时段 | QA |
| 5 | `node scripts/measure/bundle-measure.mjs --base <40 位> --head <40 位> --work <新目录> <预算参数>` 完整输出与退出码 | 本机或 CI-05 依赖包环境 | Reviewer |
| 6 | `git diff -- docs/user/inventory.md CHANGELOG.md` | PR | Knowledge Lead |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run build` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”）
- [x] 2 无进行中的冲突 PR（S36 泳道：REFAC-44/45 写入域不相交）
- [x] 3 依赖与 [§15.16](../inventory-design.md#1516-切片) 一致
- [x] 4 新增 CSS：不新增（沿用 `Badge` 与表格样式）
- [x] 5 转述带原限定语
- [x] 6 共享单文件已列入冲突域
- [x] 7 入口参数：不新增 URL 参数
- [x] 8 已通读 §5、§6、§15 与 D646–D662
- [x] 9 导航与历史：不新增；后续贷项为纯文本
- [x] 10 几何类验收：390 页面级溢出已列
- [x] 11 证明条款：bundle 估算方法已写；R3 用 PROC-10 现有模块
- [x] 12 受影响的 e2e：见冲突域（检索命令已列）
- [x] 13 “可读性”一节列出热点与净增
- [x] 14 命令已在 `9d19c98` 上可运行（开发开工时在实际 base 上重跑并贴输出）
- [x] 15 门禁“无法判定”按失败处理
- [x] 16 测试满载耗时要求已写
- [x] 17 预算不矛盾；chunk 归属：已核对：调整页与文案为懒加载 chunk，首屏 ±0
- [x] 18 设计阶段质量项四项已填
- [x] 19 每条验收有证据类型与平台；受影响文档已列同步时点
- [x] 20 合并后检查：无
- [x] 21 PR 正文附“断言 → 来源”
- [x] 22 无钉版本
- [x] 23 证据要求逐条写明
- [x] 24 跨文件验收：不适用（单一写入域）
- [x] 25 界面内跳转：后续发票沿用 `Link`；后续贷项不跳转
- [x] 26 R3 对话框：已填写，7 步均 0 次，收尾 `close()`
- [x] 27 夹具时间与 ID：已写注入点
