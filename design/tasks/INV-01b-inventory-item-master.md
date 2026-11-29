# INV-01b 库存商品主数据

- Sprint：S34（[库存设计 §11](../inventory-design.md#11-任务切片d653)）　依赖：INV-01a（已合并）　建议分支：`inv-01b-inventory-item-master`
- 冲突域（逐个列文件）：
  - 写（§11 所列）：`packages/core/src/contracts/trade-master.ts`、`packages/core/src/domain/trade-master.ts`、`trade-master-validation.ts`、新 `trade-master-product.ts`、`packages/infra/src/storage/trade-master.ts`、`packages/web/src/trade-master/`（含新 `account-picker.tsx`）、`packages/web/src/ui/trade-labels.ts`；
  - 紧耦合（不改则行为或测试断开）：`packages/core/src/application/trade-master.ts`（保存时补齐空科目、调用类型锁）；`packages/web/test/trade-orders-fixtures.ts`、`packages/web/test/trade-quotes.test.tsx`（#492 新增的商品 DTO 夹具）与 `packages/infra/test/support/trade-gui/seed.ts`（商品载荷新增两个 `null` 字段，夹具与 GUI 重放指纹须同步）；
  - 共享单文件：`scripts/test-shard-weights.json`（追加新测试文件 `packages/web/test/trade-master-stock.test.tsx` 一行，估计 600 ms）；
  - 受影响的 e2e 断言：真实浏览器的 trade-GUI 场景（`trade-gui-*.slow.test.ts`）比对商品写入指纹，已随 `seed.ts` 更新；
  - 受影响的文档：`docs/user/trade.md` 第 19 行（“配置类型”下拉说明）；配置类型名“非库存商品 / Non-stock products”改为“商品 / Products”，因库存商品也在其中；
  - **不涉及**：迁移（INV-01a 已建列）、`packages/infra/src/http/index.ts`、`App.tsx`、发票过账（INV-03/04）。
- 类型：主数据（契约 + 校验 + 存储 + HTTP + 页面）
- 优先级：P1（INV-03、04 的前置）

## 现状（main `795edee`）

- 商品类型只有 `expense` / `service`，契约在 `contracts/trade-master.ts`，存储映射 `infra/src/storage/trade-master.ts:43-45,104-106`。
- 迁移 021（INV-01a）已为商品加上 `inventory_account`、`cogs_account` 列，但映射未读写。
- 科目角色校验 `assertTradeAccount` 在 `domain/trade-master.ts`；HTTP 错误键为 `api.error.trade.${rule}`。

## 设计决定

1. **类型与科目**：新增 `stock`。每类商品必填的科目集合放在一处（`requiredProductAccounts`）：费用 = 费用科目；服务 = 收入科目；库存 = 收入 + 存货 + 销货成本。其余科目必须为空，否则 `shape`。
2. **科目角色**：存货科目须为启用、非抵减、`control` 且 `controlModule = INVENTORY`；销货成本须为启用、非抵减、`general`、`EXPENSE`、借方。
3. **类型锁（D655）**：已保存商品的任何新版本不得改入或改出 `stock`（规则 `typeLocked`）；费用 ↔ 服务照旧允许。
4. **兼容**：契约把两个新字段默认为 `null`，旧载荷照常解析；保存时补齐为 `null`，使 CAS 停用的“数据未变”比较与存储读回一致。
5. **页面**：类型下拉加“库存商品 / Stock item”；类型不需要的科目字段隐藏并按 `null` 提交；存货与销货成本改为下拉，只列符合角色的科目；已保存商品的类型下拉只列允许的值。
6. **用户可见变化**：配置类型“非库存商品”改名为“商品”（Products）；商品可选“库存商品”；选中后出现“存货科目”“销货成本科目”两个下拉；已保存的库存商品不能改成其他类型，反之亦然。

## 导航与历史

不适用：不改地址、路由或历史监听，沿用主数据页现有编辑器。

## 范围

1. 契约：`type` 枚举加 `stock`；`inventoryAccount`、`cogsAccount` 可空、默认 `null`。
2. 领域：`trade-master-product.ts` 定义类型、科目角色与必填表，`validateTradeProduct`、`assertProductTypeKept`；`assertTradeAccount` 增两种角色。
3. 应用：保存时 `withProductAccounts` 补齐，校验新角色科目，调用类型锁。
4. 存储：读写两列。
5. HTTP：沿用现有路由，错误按 `api.error.trade.*`。
6. 页面：`account-picker.tsx`、`trade-draft.ts`（`fieldChoices`、`isHiddenTradeField`）、编辑器接线与中英文案。

## 入口参数与异常

不适用：不新增 URL 或查询参数。非法载荷按现有 400（`shape`、科目角色、`typeLocked`）。

## 不在范围

- 库存层、过账、成本计算（INV-02–04）；库存页（INV-06）；已有商品批量迁移为库存类型（D655 禁止）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| AC-2.1 | 库存商品带收入、存货、销货成本科目可保存，并原样读回 | 单元 + HTTP | Linux CI | core `accepts a stock product…`；HTTP `INV-01b saves stock products…` |
| AC-2.2 | 缺存货 / 销货成本 / 收入科目、或带费用科目时拒绝（`shape`） | 单元 + HTTP | Linux CI | core `rejects a stock product with %j`；HTTP 同上 |
| AC-2.3 | 存货科目不是 `INVENTORY` 控制科目、销货成本不是普通 EXPENSE 时拒绝 | 单元 + HTTP | Linux CI | core 科目角色 `it.each`、`accepts only an ordinary expense account…`；HTTP 同上 |
| AC-2.4 | 新版本改入或改出 `stock` 被拒绝（`typeLocked`）；费用 ↔ 服务允许 | 单元 + HTTP | Linux CI | core `D655 locks the stock type…`；HTTP 两个方向的 PUT |
| AC-2.5 | 费用 / 服务规则不变；旧载荷解析为 `null`；它们带存货 / 销货成本科目被拒绝 | 单元 + 回归 | Linux CI | core `defaults stock-only accounts…`、`rejects stock-only accounts…`；原有用例全部通过 |
| AC-14.1 | 类型下拉含库存商品；选中后显示两个科目下拉，隐藏费用科目 | 组件 + 真实 Chrome | Linux CI；1440；中 / 英；两主题 | web `INV-01b offers stock items…` |
| AC-14.2 | 存货科目只列 `INVENTORY` 控制科目；销货成本只列 EXPENSE 普通科目 | 组件 + 真实 Chrome | 同上 | 同上 |
| AC-14.3 | 已保存商品的类型锁定（库存只能选库存，非库存不出现库存） | 组件 + 真实 Chrome | 同上 | 同上 |
| AC-14.4 | 键盘可完成选择与保存；中英文文案齐全 | 真实 Chrome | 同上 | 取证脚本 |
| AC-14.5 | 同一标签页在科目页保存后回到商品编辑，下拉立即反映变化；读取失败显示错误与“重试”，加载中、无可用科目各有占位 | 组件（生产 QueryClient） | Linux CI | web `INV-01b refreshes…`、`INV-01b reports a failed…` |

## 边界用例

| 情形 | 预期 | 用例 |
| --- | --- | --- |
| 旧载荷无新字段 | 解析为 `null`，保存与停用不受影响 | AC-2.5；HTTP `allows CAS deactivation…` |
| 已保存的科目不在过滤后的列表（停用或改了用途） | 下拉仍显示该代码，可保留或改选 | AC-14.2 |
| 隐藏字段残留草稿值 | 提交时按 `null` 发出 | AC-14.1 |
| 停用、抵减、模块不符的科目 | 不出现在下拉 | AC-14.2 |
| 科目页停用 / 新增后回到编辑器 | 下拉重读，停用科目消失；无可用科目时占位为“没有可用的启用科目” | AC-14.5 |
| 科目读取失败 | 下拉下方显示“科目加载失败。”与“重试”，已存代码仍保留 | AC-14.5 |
| 科目多于一页 | 按 `ACCOUNT_PAGE_SIZE` = 500 翻页取全 | `allAccounts` |

## 性能考虑

- 科目下拉每法人一次查询，键 `['accounts', 法人, 'trade-picker']` 挂在科目页键下，科目页保存后的失效会带上它，编辑器重开时重读；翻页上限 500；不在已测预算路径上。

## 可读性

口径按[路线图 §5 ①–⑥](../roadmap.md#5-团队流程)：

- **热点文件（③）**：实际 base 上 > 800 行的改动文件只有 `packages/web/test/trade-master.test.tsx`（874 行），本片净增 ≤ 100；页面用例放在新文件 `trade-master-stock.test.tsx`。`infra/test/http/trade-master.test.ts` 在 base 为 766 行，不属热点。
- **结构（②④）**：商品规则集中在新文件 `trade-master-product.ts`，类型 → 科目只有一张表；`domain/trade-master.ts` 只挂接。web 不能导入 domain（`scripts/check-boundaries.mjs`），故 `trade-draft.ts` 的 `accountsByProductType` 镜像该表并注释原因。新函数均 ≤ 35 行、嵌套 ≤ 2。
- **隐式依赖**：无模块级可变状态；科目查询以法人代码为键。
- **具名常量（⑤）**：`ACCOUNT_PAGE_SIZE`、`tradeProductTypes`、`tradeProductAccountRoles`、`requiredProductAccounts`。
- **验收**：PR 正文“可读性”按 ①–⑥ 填写，附改动文件的 `git diff --numstat`。

## 设计阶段质量项

- **UI**：`applicable`——主数据页商品编辑器，小步改动，沿用现有表单样式，无新 CSS。
- **功能边界**：`applicable`——只管商品主数据；库存数量与成本不在此片。
- **性能计划**：`not_applicable`——不在已测预算路径。
- **类型**：`applicable`——zod 契约 + TS 类型。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| AC-2.x | `npx vitest run packages/core/test/domain/trade-master.test.ts packages/infra/test/http/trade-master.test.ts` | 本机 + CI | QA |
| AC-14.1–14.3、14.5 | `npx vitest run packages/web/test/trade-master-stock.test.tsx packages/web/test/trade-master.test.tsx` | 本机 + CI | QA |
| AC-14.x | 真实 Chrome（R3/4207 时段，经协调者批准）：中 / 英、红 / 绿主题、键盘路径截图 | PR 评论 | QA |
| 门禁 | `npm run typecheck`、`npm run check`、`npm run check:boundaries`、`npm run build` | 本机 + CI | Reviewer |

本机 npm 镜像缺 vitest 5.1.2 时，临时以 5.1.0 安装运行（不提交清单变更），以 CI 为准。

## 设计自查（推送前勾选）

- [x] 1 事实断言有来源
- [x] 2 并行 PR：#492（QUO-01）已合并，本片 rebase 到 `795edee`
- [x] 3 依赖与 §11 一致（01a）
- [x] 4 新增 CSS：无
- [x] 5 转述带上原限定语
- [x] 6 共享单文件 `test-shard-weights.json` 已列入冲突域
- [x] 7 入口参数：不适用
- [x] 8 改动条款已通读上下文（§11、D655、AC-2、AC-14）
- [x] 9 导航与历史：不适用
- [x] 10 几何类验收：不适用
- [x] 11 证明条款已在实际 base 上试过
- [x] 12 页面行为变化已列入“用户可见变化”
- [x] 13 “可读性”一节已写
- [x] 14 命令已在当前 main 实跑
