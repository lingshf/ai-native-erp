# S35 Sprint 评审（订单页支持库存商品、S34 回顾行动，设计 / 产品）

- 作者：设计 / 产品负责人。核对时点：main `c2e4abe`（#510 合并后）。数字、状态、PR 号与 SHA 都以当时 `gh` / `git` 的输出为准，命令见 §5。格式沿用 [S34 评审](S34-review.md)。
- 对照基准：[S35.md](../tasks/S35.md) 的 Sprint 目标、各任务验收与“回顾行动落地”表；任务书 [TORD-09](../tasks/TORD-09-order-stock-items.md)、[PROC-10](../tasks/PROC-10-r3-dialogs.md)、[CI-05](../tasks/CI-05-demo-bundle.md)。
- 范围：S34 收尾 `cac3853` 之后合并的 [#504](https://github.com/lingshf/ai-native-erp/pull/504)–[#510](https://github.com/lingshf/ai-native-erp/pull/510)，共 7 个 PR。本评审所在 PR 计入下一 Sprint。
- 只核对事实，只改 `design/` 文档。

## 1. 结论

**S35 accepted。** CI-05 的合并后正式取证已在 D442 时段 2 完成，QA PASS。 两个 Sprint 目标都已达成：订单与报价的商品建议加入了库存商品（TORD-09），S34 回顾行动 1–4 的交付都已合并（CI-04、PROC-10、CI-05、PROC-09）。行动成效按回顾判定：行动 1、2、4 达成；行动 3 为部分达成，因为 CI-05 的工具交付与正式取证已完成，但下一次正式 Demo 按新模板运行还没有验证（[S35 回顾](S35-retro.md#s34-回顾行动项检查)）。

- **CI-05 正式取证已完成**：任务书第 36、145 行要求：main 上 `workflow_dispatch` 运行后，在 D442 时段 2 按 Demo 实际路径运行 `-SkipCapture`，再由 QA 在 #508 记录。这些都已完成，见 [正式取证](https://github.com/lingshf/ai-native-erp/pull/508#issuecomment-7272815070)：
  - 工件取自 main `c39b0cd` 上的运行 [46251666271](https://github.com/lingshf/ai-native-erp/actions/runs/46251666271)。
  - 验收 5：`run-main.ps1 -SkipCapture`（端口 4187）exit 0，没有在本机 build，也没有启动 Chrome。
  - 验收 7：在两棵新建工作树中依次取包，都 exit 0，两树之间没有复制 `node_modules`。

  QA [PASS](https://github.com/lingshf/ai-native-erp/pull/508#issuecomment-7272846406) 核对了验收 1–5、7，结论通过。CI-05 改为 done。
- **TORD-09 的 bundle 增长（D683）**：首屏 gzip ±0；订单路由的懒加载 chunk `_trade-orders.js` gzip +25 B，引用它的 TradeOrders、TradeQuotes 两条路由同为 +25 B。这是功能带来的预期增长，TL 决定接受，不另设预算。`bundle-measure` 在未传预算时按 ±0 判定，所以退出码为 1（[#510 证据](https://github.com/lingshf/ai-native-erp/pull/510#issuecomment-7254529903)）。
- **用户可见变化**：只有 TORD-09。采购订单的商品建议列出费用与库存商品，销售订单与报价列出服务与库存商品；从订单开票带入库存行，按现有库存规则过账；订单保存提示的“前往发票页”改走路由器。见 `CHANGELOG.md` 的 `[Unreleased]`。
- **迁移 0 个**：最新仍为 `022-trade-quotes.sql`，下一个迁移号为 023。
- **不定版本号**（D675）。远端最新 tag 仍为 `v0.22.0`；v0.23.0 的 tag 与 Release 仍待授权。
- **新增决定 D675–D683**：D675–D681 来自计划 #504；D682（CI-05 打包排除非 ASCII 路径）由 TL 在 #508 中定，随 #509 登记；D683 由 TL 在 #510 中定，在本收尾登记。见 [S35 决定表](../tasks/S35.md#s35-期间决定)。
- **评审打回 8 次**，QA 给出 FAIL 3 次，之后都转为 APPROVED 与 PASS（§2.2）。打回中设计规则 4 次（#504、#505 ×2、#509），工具代码 3 次（#507 ×2、#508），测试断言不足 1 次（#510）；没有产品代码行为缺陷。分析见 [S35 回顾](S35-retro.md)。
- **S35 范围内的 main Full**：7 个合并提交全部 success（§2.2）。

## 2. 目标与验收逐项核对

### 2.1 各任务验收

| 任务 / 验收 | 判定 | 证据（PR / 独立 QA） |
| --- | --- | --- |
| TORD-09 第 1 项 建议列表 | accepted | [#510](https://github.com/lingshf/ai-native-erp/pull/510)，QA [PASS](https://github.com/lingshf/ai-native-erp/pull/510#issuecomment-7272719858)。web 用例 `trade-orders-stock.test.tsx:86,93`；R3 记录采购为 {EXPENSE, STOCK-A}，销售订单与报价为 {SERVICE, STOCK-A}（[证据](https://github.com/lingshf/ai-native-erp/pull/510#issuecomment-7254529903)） |
| TORD-09 第 2 项 采购：从订单开票入库 | accepted | 真实 SQLite 用例 `trade-order-stock-invoicing.test.ts:94`；R3：由 PO-STOCK 开票，入库成本 60.00，预览 1310 借 60.00、1400 借 7.80、2100 贷 67.80 |
| TORD-09 第 3 项 销售：FIFO 与在库不足 | accepted | `trade-order-stock-invoicing.test.ts:109`（FIFO）、`:135`（在库不足按直接开票的方式拒绝）。评审 [6102417684](https://github.com/lingshf/ai-native-erp/pull/510#pullrequestreview-6102417684) 要求跨层；改为两层（4 件 @2.00、6 件 @3.00）卖 6 件，断言 FIFO 的 14.91（LIFO 19.17、移动平均 16.61），CI [46251292372](https://github.com/lingshf/ai-native-erp/actions/runs/46251292372) |
| TORD-09 第 4 项 不查库存 | accepted | `trade-order-stock-invoicing.test.ts:158`：订单与报价不论在库多少都能保存 |
| TORD-09 第 5 项 报价转订单（跨日期税率） | accepted | `trade-order-stock-invoicing.test.ts:170`：转出的订单保留报价的输入字段，税额按订单日计算 |
| TORD-09 第 6 项 跳转 | accepted | web 用例 `trade-orders-stock.test.tsx:98`；R3：保存提示链接 Tab + Enter，对话框 0 次，进入 `#/trade-invoices`；脏草稿点侧栏离开，confirm 恰好 1 次，取消后留在订单页，`draftOrderId` 保留（中英各一次） |
| TORD-09 第 7 项 守卫测试 | accepted | `trade-orders-stock.test.tsx:122` “keeps in-app links on the router”：扫描 `packages/web/src` 中的 `href="#/` |
| TORD-09 第 8 项 范围（不改服务端、不加迁移、不加界面文字） | accepted | `git diff --name-only c39b0cd c2e4abe`：产品代码只改 `packages/web/src/trade-orders/order-option-lists.tsx`、`order-messages.tsx`；没有 `packages/core`、`packages/infra/src`、迁移或文字资源文件 |
| TORD-09 第 9 项 文档 | accepted | 同一 diff 含 `docs/user/inventory.md`、`docs/user/trade.md` 与 `CHANGELOG.md` |
| TORD-09 第 10 项 UI 与性能 | accepted（D683） | R3 在真实 Chrome 中运行，中文红色、英文绿色各 4 张，连跑 2 次截图逐字节相同，经 `watchDialogs` 且在 `finally` 中 `close()`。bundle：首屏 ±0，订单 chunk 与两条路由 +25 B，按 D683 接受 |
| CI-04 第 1–5 项 | accepted | [#506](https://github.com/lingshf/ai-native-erp/pull/506)，评审 [APPROVED](https://github.com/lingshf/ai-native-erp/pull/506#pullrequestreview-6102257422)：verify 在 `npm ci` 之前无条件检查一次（D1–D681，约 0.14 s），附负例；Full 只在活动门放行的 unit/1 格检查一次。合并后各 main Full 均为 success |
| PROC-10 第 1–7 项 | accepted | [#507](https://github.com/lingshf/ai-native-erp/pull/507)，QA [PASS](https://github.com/lingshf/ai-native-erp/pull/507#issuecomment-7254022547)：Linux verify [46249076328](https://github.com/lingshf/ai-native-erp/actions/runs/46249076328) 中 Chrome 158，9 项通过（5272 ms），含五个 Chrome 场景与正则回归；合并后 main Full [46249314225](https://github.com/lingshf/ai-native-erp/actions/runs/46249314225) success。实际使用：TORD-09 的 R3 |
| CI-05 第 1–4、6–8 项（合并前） | accepted | [#508](https://github.com/lingshf/ai-native-erp/pull/508)，QA [PASS（仅合并前）](https://github.com/lingshf/ai-native-erp/pull/508#issuecomment-7254325825)：Windows 探针 [46250494278](https://github.com/lingshf/ai-native-erp/actions/runs/46250494278) 两个 job 成功，工具与目标 checkout 分开；D682 只排除 `@fastify/send` 的一个测试夹具 |
| CI-05 正式取证（验收 1–5、7） | accepted | QA [PASS](https://github.com/lingshf/ai-native-erp/pull/508#issuecomment-7272846406)；[正式取证](https://github.com/lingshf/ai-native-erp/pull/508#issuecomment-7272815070)：验收 5（`-SkipCapture`，端口 4187）与验收 7（两棵工作树依次取包）都 exit 0 |
| PROC-09 第 1–4 项 | accepted | [#509](https://github.com/lingshf/ai-native-erp/pull/509)，评审 [APPROVED](https://github.com/lingshf/ai-native-erp/pull/509#pullrequestreview-6102355740)：已对照 #507 合并版 `cdc0e81` 的 `watchDialogs` / `step` / `close`。仅设计，QA 不适用 |
| 门禁：覆盖最后一个合并提交的 main Full 为绿 | 达成 | `c2e4abe` 的 [Full 46380464056](https://github.com/lingshf/ai-native-erp/actions/runs/46380464056) success |

### 2.2 各 PR 评审

评审结论按正文的 `VERDICT:` 行计，`CHANGES_REQUESTED` 记为打回。“打回点”只写第一个阻塞点。评审编号是 `pullrequestreview-` 后面的数字。

| PR | 合并 / 轮次 | main Full | QA 留证 | 打回点 |
| --- | --- | --- | --- | --- |
| 计划 #504 | `1fb06d3`；打回 6102199396，批准 6102213982 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46246030182) | N/A（仅设计） | TORD-09 第 6 项“脏草稿点保存时提示”不可达；B、C 共用分片权重须串行；CI-05 的跨路径与 ABI 验证；`--check` 在 Full 矩阵中的次数 |
| 任务书 #505 | `92a8bca`；打回 6102244178、6102264336，批准 6102278384 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46247691231) | N/A（仅设计） | • 第 1 轮：CI-05 先 checkout 目标，旧 base 没有打包脚本；<br>• 第 2 轮：“不在本机 build”没有写明只适用于 `-SkipCapture` 预演 |
| CI-04 #506 | `be6c07d`；批准 6102257422 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46247175447) | 无独立 QA 评论；评审核对了负例 | — |
| PROC-10 #507 | `cdc0e81`；打回 6102308551、6102330919，批准 6102345851 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46249314225) | FAIL 7253904692、FAIL 7253982959 → [PASS](https://github.com/lingshf/ai-native-erp/pull/507#issuecomment-7254022547) | • 第 1 轮：`accept()` / `dismiss()` 被拒绝时仍返回成功；带 `g` 的正则复用时 `lastIndex` 出错；<br>• 第 2 轮：为隔离 `lastIndex` 删掉了 `y`，改变了匹配语义 |
| PROC-09 #509 | `93c051d`；打回 6102313011，批准 6102355740 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46249502592) | N/A（仅设计） | 模板没有要求收尾调用 `close()`，也没有区分步内与步外的失败时机 |
| CI-05 #508 | `c39b0cd`；打回 6102379962，批准 6102435591 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46251539136) | FAIL 7254133580 → [PASS（仅合并前）](https://github.com/lingshf/ai-native-erp/pull/508#issuecomment-7254325825)；正式取证 [PASS](https://github.com/lingshf/ai-native-erp/pull/508#issuecomment-7272846406) | D682 的守卫把 npm 包名当测试目录，会静默排除运行时文件；tar `--exclude` 按模式而非字面路径；链接断言没有检查目标边界 |
| TORD-09 #510 | `c2e4abe`；打回 6102417684，批准 6108772658 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46380464056) | [PASS](https://github.com/lingshf/ai-native-erp/pull/510#issuecomment-7272719858) | 销售用例只有一个成本层，证明不了 FIFO；R3 取消离开后没有断言草稿仍在 |

## 3. 补充裁定与偏差

S35 期间的决定，原文见 [S35 决定表](../tasks/S35.md#s35-期间决定)：

- D675–D681：计划，见 §2.1；
- D682：CI-05 打包排除含非 ASCII 字符的路径，列入清单 `excludedNonAscii`；被排除的路径不属于测试夹具或 test 目录时打包失败。起因是 windows-latest 自带的 bsdtar 3.8.9 的缺陷（libarchive#3695）；
- D683：TORD-09 首屏 ±0 已满足；订单 chunk 与两条路由 gzip +25 B，接受，不另设预算。

**偏差**：

- **TORD-09 的本机依赖与度量**：本机 `npm ci` 失败（锁定的 vitest 5.1.2 在内部代理上不存在，代理最高 5.1.1；公共 registry 被 TLS 拦截）。经 TL 同意，时段 1 中应用工作树改用 CI-05 依赖包（运行 46251909390，`fetch-deps` 退出 0）；`bundle-measure.mjs` 在工具工作树里临时把 `npm ci` 换成 `fetch-deps.ps1 -Run <id>`（base 46251666271、head 46251909390），该改动未提交。见回顾议题 1。
- **R3 第 1 次运行失败**：取证脚本生成的订单号含小写（`PO-NOTICE-zh`），不符合订单号格式而被拒绝。修脚本后在同一时段内连跑 2 次，都是退出 0。这是脚本的数据缺陷，与对话框无关，没有追加时段。

**缺陷**：评审与 QA 在合并前修复了工具代码缺陷 6 处（#507 3 处、#508 3 处）与测试断言不足 2 处（#510）；没有产品代码缺陷，合并后也没有发现新的缺陷。

## 4. 未完成与遗留

- **CI-05 正式取证**：已完成，不再遗留（QA [PASS](https://github.com/lingshf/ai-native-erp/pull/508#issuecomment-7272846406)）。
- **v0.23.0 的 tag 与 GitHub Release**、S35 的变化归入哪个版本：仍待授权（D675）。
- **S33 未收尾**：M2-05 的前置输入 P1–P7 仍待用户提供（D635）；#489（替代 #390）待用户授权合并（D642）。
- **INV-A 不做的部分**（[库存设计 §9](../inventory-design.md#9-后续不在-inv-a)）与 **FEAT-03 外币**：留在 Backlog，排序见回顾的“下一 Sprint 候选”。

## 5. 核对命令

均在 main `c2e4abe` 上运行：

- `gh pr view <n> --json mergeCommit,mergedAt,headRefOid,state`，取 #504–#510；
- `gh api repos/lingshf/ai-native-erp/pulls/<n>/reviews`：按 `VERDICT:` 行计打回与批准；
- `gh api repos/lingshf/ai-native-erp/issues/<n>/comments`：QA 的 PASS / FAIL；
- `gh api "repos/lingshf/ai-native-erp/actions/runs?head_sha=<sha>&branch=main"`：各合并提交的 Full 与 `Demo deps Windows` 运行；
- `git --no-pager log --oneline cac3853..c2e4abe`：7 个 S35 PR；
- `git ls-remote --tags origin "v0.2[2-4]*"`：只有 `v0.22.0`；
- `git diff --name-only c39b0cd c2e4abe`：#510 改动的 14 个文件；
- `gh pr list --state open`：#489、#390；
- `node scripts/gen-decisions-index.mjs --check`：本 PR 上通过。
