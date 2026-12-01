# INV-16 盘点：商品的盘盈、盘亏科目

- Sprint：S37 及以后（[库存设计 §16](../inventory-design.md#16-inv-c-盘点与调整d750d765)；开发排期由 TL 定，D684）　依赖：INV-14（两列，#547 已合并，`c069736`，迁移 027）——**现在可派**　建议分支：`inv-16-stocktake-accounts`
- 迁移：**无**。两列 `shrinkage_account`、`overage_account` 及其外键与 CHECK 已由 INV-14 的 `027-inventory-counts.sql:27-28,34-35,40` 落地；本任务不占 D685 迁移槽位，可与在途的迁移切片（FX-07 的 028）并行。
- 冲突域（逐个列文件，D792 后）：
  - core 修改：`packages/core/src/contracts/trade-master.ts`（`product` 两字段）、`packages/core/src/domain/trade-master.ts`（字段、角色联合、类别 `switch`）、`packages/core/src/domain/trade-master-product.ts`（角色列表、库存必填、`withProductAccounts`）；
  - infra 修改：`packages/infra/src/storage/trade-master.ts`（读写列映射）；
  - web 修改（D792 从 INV-18 移入）：`packages/web/src/trade-master/trade-draft.ts`（字段表、`nullable`、`accountsByProductType`）、`packages/web/src/trade-master/account-picker.tsx`（两个可选科目的过滤规则）、`packages/web/src/ui/trade-labels.ts`（中英两个字段名）；
  - 测试修改（现有库存商品夹具补两科目，不新增文件）：`packages/core/test/domain/trade-master.test.ts`、`packages/infra/test/http/trade-master.test.ts`、`packages/infra/test/application/trade-inventory-issue.test.ts`、`packages/infra/test/application/trade-order-stock-invoicing.test.ts`、`packages/infra/test/inventory-migration.test.ts`、`packages/infra/test/storage/inventory-counts.test.ts`、`packages/infra/test/support/inventory-ledger.ts`、`packages/infra/test/support/trade-gui/seed.ts`、`packages/web/test/trade-master-stock.test.tsx`、`packages/web/test/trade-master.test.tsx`、`packages/web/test/trade-orders-fixtures.ts`、`packages/web/test/trade-orders-stock.test.tsx`、`packages/web/test/trade-invoices.test.tsx`、`packages/web/test/trade-quotes.test.tsx`（`git grep -ln cogsAccount` 在 `21046cb` 上的结果；只在**写入**库存商品的夹具补字段，直接插行或只读的保持不变，开工时在实际 base 上重跑并在 PR 中贴清单）；
  - **生产 Bench 写入方**（评审 #552）：`packages/infra/bench/inventory-fixture.ts` 的 `stockProduct`（`:82-99`）经生产 `trade.save` 写库存商品（`:104`、`:220`），不是直接插行；不补两科目，`inventory` Bench 作业会在夹具准备阶段失败。本任务给 `stockProduct` 补 `shrinkageAccount: COGS_ACCOUNT`（`5100`，EXPENSE 普通科目，`:36`）与 `overageAccount: "4000"`（REVENUE 普通科目，trade 夹具 `trade-fixture.ts:210`）；`:103` 注释所说的“其余为第一条的 SQL 复制”若按列名复制，同步带上两列。其他 bench 文件的 `trade.save` 只写条款、档案与伙伴（`trade-adjustments.ts:63,76,89`），不写库存商品；
  - **历史演示脚本**：`docs/demo/v0.23.0/scripts/run-demo.mjs:39` 写旧请求体。它是 v0.23.0 发布的留档，钉在该版本运行（不在任何 CI 或现行调用方中），**不改**；下一次发布的演示脚本由发布经理按当时的契约重写；
  - 受影响的 e2e：`e2e/` 不直接引用商品科目（`git grep -n cogsAccount -- e2e` 无结果）；经 `trade-gui/seed.ts` 建库存商品的 e2e 随该夹具一起改好；
  - 受影响的文档：`docs/user/` 的商品字段说明随 INV-18 统一写（§16.14），本任务只改界面文案；
  - **不涉及**：盘点编排（INV-17）、库存页与盘点页签（INV-18）、`packages/web/src/App.tsx`、迁移。
- 与在途工作的冲突：INV-15（#551，仓储读取）不改上列文件；FX-06/FX-07 的写入域是 `trade-documents`、`fx-*`、`journals`，与本任务无交集；DEP-390 只改依赖清单。开工前 `gh pr list` 复核。
- 类型：主数据 + 表单字段
- 优先级：P1（INV-AC-35）

## 现状（main `21046cb`）

- 迁移 027 已加两列：`packages/infra/migrations/sqlite/027-inventory-counts.sql:27-28`（`shrinkage_account`、`overage_account`），外键 `:34-35`，非库存商品两列必须为空的 CHECK `:40`。
- 契约：`packages/core/src/contracts/trade-master.ts:32-33` 的 `inventoryAccount`、`cogsAccount` 用 `.nullable().default(null)`，旧客户端与历史快照照常解析。
- 领域：商品字段 `packages/core/src/domain/trade-master.ts:57-58`；科目角色联合 `:192-193`；类别判断 `switch` 在 `:230-234`（`cogsAccount` 须 EXPENSE 普通科目，`inventoryAccount` 须 INVENTORY 控制科目）；`validateTradeProduct` 在保存时调用（`:172`）。
- 必填规则：`packages/core/src/domain/trade-master-product.ts:7-12`（角色列表）、`:16-21`（`requiredProductAccounts`，库存商品为收入、存货、销货成本）、`:31-37`（`withProductAccounts` 补齐 `null`）、`:39-46`（逐角色“必填 ⇔ 非空”）。应用层写入前调用 `withProductAccounts`（`packages/core/src/application/trade-master.ts:87`），并对 `tradeProductAccountRoles` 中每个非空科目调用类别校验（`:135-138`）——新角色加进该列表即自动受检。
- 错误路径：缺科目或多带科目报 `data.type` / `shape`（`trade-master-product.ts:42-44`）；类别不符报 `data.<角色>` / `account`（`domain/trade-master.ts:246,250`）。
- 存储：`packages/infra/src/storage/trade-master.ts:50-51`（读）、`:113-114`（写），两列尚未映射。
- 界面：商品表单字段表 `packages/web/src/trade-master/trade-draft.ts:7-15`，可空集合 `:26-35`，按类型显示的科目 `:39-43`（注释写明与领域 `requiredProductAccounts` 镜像）；科目下拉过滤 `packages/web/src/trade-master/account-picker.tsx:11-21`，`trade-field.tsx:53` 据此选用下拉；字段名文案 `packages/web/src/ui/trade-labels.ts:93-94`（英）、`:361-362`（中）。
- **缺口（D792 的由来）**：若只改服务端而表单不提交两字段，契约默认 `null`，库存商品的任何新版本都会被配置校验拒绝；而表单字段原排在 INV-18，INV-18 依赖 INV-17，界面上“库存商品不能保存”会跨好几次合并。

## 设计决定（产品负责人）

按 [§16.6](../inventory-design.md#166-科目配置d756)（D756），加 D792：

1. 商品新增字段 `shrinkageAccount`、`overageAccount`，契约用 `accountCodeSchema.nullable().default(null)`（同 `:32-33` 的兼容写法），旧客户端与历史快照照常解析。
2. 类别：`shrinkageAccount` 同 `cogsAccount`（EXPENSE 普通科目，`generalAccount(account,"EXPENSE")`）；`overageAccount` 为 EXPENSE 或 REVENUE 的普通科目。两者加在 `trade-master.ts:230-234` 的同一个 `switch`。
3. 库存商品**新建或修改版本**时两者必填：把两个角色加进 `tradeProductAccountRoles`，并加进 `requiredProductAccounts.stock`。缺则配置校验拒绝（`data.type` / `shape`，与缺存货科目相同）；非库存商品带它们同样是 `data.type` / `shape`（`:42-44` 的循环，非库存商品的必填列表不含它们）。两个新角色同时加入 `TradeAccountRole` 联合（`domain/trade-master.ts:192-193`），类别不符报 `data.shrinkageAccount` / `data.overageAccount` 的 `account`。
4. 读取迁移前的库存商品时两字段为 `null`，不报错；盘点批准时由 INV-17 报 `INVENTORY_COUNT_ACCOUNT_MISSING`（§16.6）。
5. **D792（本任务新增）**：商品表单的两个字段从 INV-18 移入本任务。服务端开始要求两字段的同一次合并里，表单必须能填写并提交它们，否则在 INV-18 合并前，界面上无法保存任何库存商品的新版本。具体做法：
   - `trade-draft.ts`：`specific.tradeProduct` 与 `nullable` 加两字段；`accountsByProductType.stock` 加两字段（与领域镜像，注释已写明）。非库存商品照现有 `isHiddenTradeField` 隐藏并存 `null`。
   - `account-picker.tsx`：`pickableAccount` 加两条过滤，盘亏同 `cogsAccount`（有效、非备抵、EXPENSE 普通科目）；盘盈为有效、非备抵、`purpose==="general"`、`controlModule===null`，且类别为 EXPENSE 或 REVENUE。服务端仍是唯一的权威校验。
   - `trade-labels.ts`：中英各两条：`trade.shrinkageAccount` “盘亏科目” / “Stock shrinkage account”，`trade.overageAccount` “盘盈科目” / “Stock overage account”。
   - INV-18 不再改商品表单与这两条文案；其冲突域与验收 4 随本 PR 同步修订。

用户可见变化：库存商品的新建与编辑表单新增“盘盈科目”“盘亏科目”两个必填下拉；非库存商品不显示。已有库存商品要保存新版本时必须补填这两个科目（D756 已接受的代价，§16.6）。

## 导航与历史

不适用：表单是现有商品编辑器，不新增地址参数。

## R3 对话框

不适用：不新增对话框。表单新增两个同类下拉，沿用现有科目下拉的样式与键盘行为；PR 附 1440 宽、zh/en × 专业红/专业绿的库存商品表单截图四张（不需要 D442 时段，因为没有新的界面结构）。

## 夹具时间与 ID

沿用现有 trade-master 测试的固定日期与商品编号。夹具补的两个科目取各夹具科目表里已有的 EXPENSE 普通科目（盘亏）与 REVENUE 普通科目（盘盈）；夹具里没有合适科目时，在同一夹具内新增，不新增共享夹具文件。

## 范围

契约、领域校验、存储映射、商品表单两个字段与文案，现有写入库存商品的测试夹具与生产 Bench 夹具（`bench/inventory-fixture.ts`）补字段。

## 入口参数与异常

主数据命令的 `tradeProduct` 新增两个可空字段；错误沿用现有配置校验的错误码与字段路径，与 `inventoryAccount` 完全一致：缺科目或非库存商品多带科目为 `data.type` / `shape`；科目不存在、停用、备抵或类别不符为 `data.shrinkageAccount` / `data.overageAccount` 的 `account`。

## 不在范围

盘点编排与 `INVENTORY_COUNT_ACCOUNT_MISSING`（INV-17）；库存页盘点页签与用户文档（INV-18）；批量补科目（§16.15 风险）；迁移。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（INV-AC-35） | 新建库存商品缺任一科目被拒（`data.type` / `shape`）；修改已有库存商品（保存新版本）缺科目同样被拒；两者都填则通过 | 集成 | 全平台 | `infra/test/http/trade-master.test.ts` 新增用例 |
| 2（INV-AC-35） | 盘亏科目为 REVENUE 被拒；盘盈科目为 ASSET、INVENTORY 控制科目被拒（均为 `data.<角色>` / `account`）；盘盈科目为 EXPENSE 或 REVENUE 普通科目通过 | 单元测试 | 全平台 | `core/test/domain/trade-master.test.ts` |
| 3 | 费用、服务商品带任一字段为 `data.type` / `shape` | 单元测试 | 全平台 | 同上 |
| 4 | 迁移前库存商品（两列为空的行）读出两字段为 `null`；保存后的配置历史快照含两字段；不带两字段的旧请求体解析为 `null`（随后按 1 被拒） | 集成 | 全平台 | `infra/test/http/trade-master.test.ts` |
| 5（D792） | 表单：库存商品显示两个必填下拉，选项只含合规科目（盘亏仅 EXPENSE 普通科目，盘盈 EXPENSE 或 REVENUE 普通科目）；费用、服务商品不显示；未填时按现有必填科目的方式标出字段、不提交；填好后保存成功，提交体含两字段；服务端 `data.shrinkageAccount` / `data.overageAccount` 的 `account` 错误显示在对应字段 | 组件测试 | 全平台 | `web/test/trade-master-stock.test.tsx` |
| 6 | 现有库存相关测试与 e2e 全部通过（夹具已补两科目），无其他断言改动 | CI | Linux CI | Full |
| 6b | 生产 Bench：在 PR head 上手动触发 Bench 工作流，`inventory` 作业（`node packages/infra/bench/inventory.ts`）夹具准备与全部场景通过，预算常量无改动 | Bench 运行链接 | Linux CI | `bench.yml` `inventory` 作业 |
| 7（INV-AC-44，D695、D795） | 打包：PR 报告实际 base → head 的 masked gzip-9 逐 chunk 差额；商品主数据 chunk ≤ +200 B，首屏与其他 chunk ±0；只来自 D795 两个来源（契约 schema、四条字段文案）的非零差额须协调者额度后才能合并，见“打包预算” | CI 打包报告 | Windows + Linux CI | 预算脚本 |

## 打包预算（D695）

预算沿用 [§16.12](../inventory-design.md#1612-界面d763) 的估算与 INV-AC-44，随表单一起从 INV-18 移入（D792）：

- **商品主数据 chunk**（TradeMaster 路由闭包）：≤ +200 B masked gzip-9（`inventory-design.md:1073`：两个科目选择框，复用 `account-picker.tsx`）。
- **首屏**：±0（INV-AC-44）。
- **其他 chunk**：±0。
- **可预见的例外（D795）**：两个来源会进入商品主数据之外的 chunk，都是已知且必要的：
  1. 契约 `product` 两字段的 schema 字节，进入所有引用 trade-master schema 的 chunk（INV-14 #547 的首屏增长同类，D791）；
  2. 四条字段文案（中英各两条）。文案放在 `trade-labels.ts`，与现有商品字段文案 `:93-94`、`:361-362` 同处：表单按 `trade.<字段>` 键统一取名（`trade-field.tsx:53` 一路），拆到懒加载文件会让这两个字段成为唯一的特例。`trade-labels.ts` 由入口 `ui/labels.ts:10` 导入，属于首屏闭包（`inventory-design.md:570` 已记），所以首屏会增加约四条短文案的字节。
- 规则：首屏与其他 chunk 仍按 ±0 判定，直到协调者按 D695 为本 PR 的确切合并基记一次性额度。PR 须逐 chunk 列差额，并用去压缩后的差异证明非零增量只来自上面两个来源（无表单代码、样式进入首屏或其他 chunk）；未获额度不得合并。商品主数据 chunk 的 +200 B 上限不因此放宽。

## 性能考虑

不适用：单条主数据写入；科目下拉复用现有一次性科目列表（`account-picker.tsx` 的 500 条分页），不新增请求。

## 可读性

- **热点文件**：`domain/trade-master.ts`、`trade-master-product.ts`、`contracts/trade-master.ts` 各 ≤ +20；`storage/trade-master.ts` ≤ +10；`trade-draft.ts` ≤ +8；`account-picker.tsx` ≤ +15；`trade-labels.ts` +4。
- **结构**：类别判断加在 `trade-master.ts:230-234` 的同一个 `switch`，不另起函数；必填规则只改 `requiredProductAccounts` 与角色列表，不加特例分支；web 的 `accountsByProductType` 仍与领域镜像。

## 设计阶段质量项

- **UI**：`applicable`（D792）。只加两个与现有科目下拉同构的字段，中英文案、两种主题、键盘行为沿用现有组件；截图四张。
- **功能边界**：`applicable`。只管配置正确性与可填写，不涉及盘点。
- **性能计划**：`not_applicable`。单条写入，无新请求。
- **类型**：`applicable`。`string | null`，与现有科目字段一致。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–4 | `npx vitest run packages/core/test/domain/trade-master.test.ts packages/infra/test/http/trade-master.test.ts` | 本机 + CI | QA |
| 5 | `npx vitest run packages/web/test/trade-master-stock.test.tsx` | 本机 + CI | QA |
| 6 | Full（CI） | CI | QA |
| 6b | Bench 工作流 `workflow_dispatch`（ref = PR head）的 `inventory` 作业 | Linux CI | QA |
| 7 | 打包预算脚本（masked gzip-9，PR 正文贴逐 chunk 表） | Windows 本机 + CI | Reviewer |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `21046cb`；开工时在实际 base 上复核行号）
- [x] 2 无进行中的冲突 PR：INV-15 #551、FX-06、DEP-390 不改上列文件（开工时复核）
- [x] 3 依赖与 [§16.17](../inventory-design.md#1617-切片) 一致；INV-14 已合并
- [x] 4 新增 CSS：无
- [x] 5 转述带原限定语
- [x] 6 共享单文件已列入冲突域（含 14 个夹具文件与生产 Bench 写入方 `inventory-fixture.ts`）
- [x] 7 入口参数：见“入口参数与异常”
- [x] 8 已通读 §4–§6、§15、§16 与 D646–D662、D756
- [x] 9 导航与历史：不适用
- [x] 10 几何类验收：不适用
- [x] 11 证明条款：不适用（无金额计算）
- [x] 12 受影响的 e2e：经 `trade-gui/seed.ts` 间接受影响，已列
- [x] 13 “可读性”一节列出热点与净增
- [x] 14 命令在开工 base 上重跑并贴输出
- [x] 15 门禁“无法判定”按失败处理
- [x] 16 测试满载耗时：不新增测试文件；改动文件单文件 ≤ 25 s（D15）
- [x] 17 预算不矛盾：商品主数据 ≤ +200 B 从 INV-18 移入，INV-18 验收 6 已删去该项；文案放在入口闭包的 `trade-labels.ts`，与契约 schema 一同按 D795 需协调者额度
- [x] 18 设计阶段质量项四项已填
- [x] 19 每条验收有证据类型与平台；用户文档随 INV-18
- [x] 20 合并后检查：INV-18 书已同步删去商品表单（D792）
- [x] 21 PR 正文附“断言 → 来源”
- [x] 22 无钉版本
- [x] 23 证据要求逐条写明
- [x] 24 跨文件验收：core、infra、web 三个写入域，验收 4、5 跨域
- [x] 25 界面内跳转：不适用
- [x] 26 R3 对话框：不适用，附表单截图
- [x] 27 夹具时间与 ID：已写注入点
