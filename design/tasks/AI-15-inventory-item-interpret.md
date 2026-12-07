# AI-15 解读扩展：库存台账的存货明细（S45）

- Sprint：[S45](S45.md) 第 4 项（D987、D988）。设计见 D995。
- 基线：main `6368215`。打包基线：Linux bundle-measure run [47872011211](https://github.com/lingshf/ai-native-erp/actions/runs/47872011211)（base = head = `6368215`，masked gzip-9），首屏 153,237 B，库存台账路由（`src/Inventory.tsx`）23,176 B，共用解读面板路由 18,027 B，`_interpret-button.js` 583 B。
- 依赖：AI-04（已合并）；[AI-LEN-01](S45.md#ai-len-01-演示解读回答长度表测d990) 先合并。不加迁移。

## 来由

库存台账（`/inventory`）是学员做 FA-2（商品流通企业）与 FA-8（存货发出计价）时最常看的页面。存货明细对话框显示数量、金额、平均成本、收发明细与当前成本层，但没有 ✦ 入口，学员无法让 AI 说明“为什么平均成本是这个数、销售退回为什么按原成本回到库存、先进先出下哪一层先发出”。这是 [AI 史诗 §1](AI-NATIVE-epic.md#1-差距分析用户本应通过-ai-工作但现在做不到的地方) 的“贸易报表与单据详情”一类缺口在库存上的延续。

## 现状（main `6368215`）

- 对话框：`web/src/inventory/inventory-detail.tsx`（103 行）。标题行 `inventory-detail-head` 有标题与“关闭”按钮；正文依次是查询日说明、`BalanceFacts`（名称、数量、金额、平均成本）、`InventoryMovements`（按 `asOf` 过滤的分页收发明细）、`InventoryLayers`（**当前**成本层，与 `asOf` 无关）。
- 契约（`core/src/contracts/inventory.ts`）：计价方法只有先进先出，没有方法设置；收发类型 12 种（`inventoryMovementKindSchema`，入库为正、出库为负）；收发行含 `documentId`、`externalNo`、`countId`、`countNumber`、`side`；成本层含 `sequence`、`receivedOn`、`inventoryAccount` 与原始、剩余的数量和成本，并且“总是当前状态”。
- 既有解读的同类先例：AI-06 `tradeItem`（单据详情，服务端按 id 读取，未知 id 404）、AI-14 `journalEntry`（D981，白名单、截断与 `omitted*` 计数）。

## 设计（D995）

- **范围**：`{ kind: "inventoryItem", product, asOf? }`。
  - `product` 用产品代码既有规则（`companyCodeSchema`）；`asOf` 为可选的日期（`day`），缺省表示“现在”，与对话框一致。
  - 服务端按公司读取；未知产品或他公司的产品返回 404（与余额端点 `/api/v1/trade/inventory/:product` 一致）；其他不合规输入 400。
- **入口**：存货明细对话框标题行、“关闭”按钮之前的 ✦ 按钮（沿用共用解读按钮与面板，按钮懒加载，同 AI-14）；名称“✦ AI 解读这项存货” / “✦ Interpret this item”。面板“本次发送给 AI 的数据”一行列出下面白名单的类别。
- **上下文**（服务端读取，至多一次余额、一次按类型汇总、一次成本层查询）：

  | 键 | 内容 |
  | --- | --- |
  | `currency` | 会计币种 |
  | `method` | 固定 `"FIFO"` |
  | `asOf` | 查询日，缺省为 `null`（现在） |
  | `balance` | `{ quantity, value, averageCost }`：数量（最多 6 位小数）、金额、平均成本（金额 / 数量，四舍五入到分；数量为 0 时 `null`） |
  | `movementsByKind` | 截至 `asOf` 的收发按类型汇总：`{ kind, count, quantity, value }`，只列有发生的类型，按 `inventoryMovementKindSchema` 的固定顺序；数量与金额带符号（入正出负） |
  | `movementCount` | 截至 `asOf` 的收发总笔数 |
  | `layers` | 当前剩余数量 > 0 的成本层：`{ sequence, receivedOn, originalQuantity, originalCost, remainingQuantity, remainingCost }`，按 `sequence` 升序至多 10 层 |
  | `omittedLayers` | 超出 10 层而未列出的层数 |
  | `exhaustedLayers` | 剩余为 0 的层数 |
  | `layersAreCurrent` | 固定 `true`；`asOf` 非空时，演示回答与面板说明成本层是当前状态、不按查询日回溯 |

- **不发送**：产品代码与名称、单据 id 与 `documentId`、外部单号 `externalNo`、盘点号与 id、`side` 与往来单位、存货科目 `inventoryAccount`、逐笔收发明细。验收以含外部单号、盘点号与非默认存货科目的夹具检查完整载荷不含这些值。
- **演示回答**（`infra/src/demo-ai-inventory-item.ts`）：引用数量、金额与平均成本，按类型说明收发（如“销售退回按原发出成本回到库存”），说明先进先出下最早的剩余层先发出；教学模式开启时说明“先进先出”“平均成本 = 金额 / 数量”“成本层”。中英各一，并在 AI-LEN-01 扩展后的长度守卫（`infra/test/demo-ai-answer-limit.test.ts`）追加样例上下文与最坏上下文（各字段取契约真实上限：12 种类型全部出现、10 层加 `omittedLayers`、数量与金额取上限）× 中英 × 教学开 / 关（D990）。
- **史诗**：[AI 史诗](AI-NATIVE-epic.md) §1 加库存台账行，§2.1 加 `inventoryItem` 白名单行，§4、§5 加 AI-15。

## 冲突域

- core：新 `ai-interpret-scopes/inventory-item.ts`；解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `inventoryItem`）、OpenAPI（只追加）；如需按类型汇总的仓储查询，只在库存仓储追加一个只读方法。
- infra：新演示模板 `demo-ai-inventory-item.ts`，`demo-ai-interpret.ts` 分派只追加一行；AI-LEN-01 长度表追加用例；新 `infra/test/http/ai-interpret-inventory-item.test.ts`；新真实 Chrome 慢测 `infra/test/http/inventory-interpret-gui.slow.test.ts`；Bench 追加一项。
- web：`inventory/inventory-detail.tsx` 标题行（加按钮）；新 `inventory/inventory-interpret-button.tsx`（懒加载）；解读文案（只追加）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- 不碰：`App.tsx`、库存过账与成本层计算、收发明细与成本层组件、存货发出计价与跌价准备页面、`ai-interpret.css` 与面板组件、迁移。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-2 样例的 NOTEBOOK（`asOf` 缺省）上下文逐键相等：`method` `FIFO`；`balance` 60 / 600.00 / 10.00；`movementsByKind` 为 receipt（1 笔，+200，+2,000.00）、issue（1 笔，−150，−1,500.00）、sales_return（1 笔，+10，+100.00）；`movementCount` 3；`layers` 按 FA-2 实际层结构写常数（PR 列出实际层；剩余合计须为 60 / 600.00，否则停下报 PO） | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-inventory-item.test.ts` |
| 2 | `asOf` = 2026-01-10：`balance` 50 / 500.00 / 10.00，`movementsByKind` 不含 sales_return，`movementCount` 2，`layersAreCurrent: true` 且 `layers` 与验收 1 相同 | HTTP 测试 | Linux CI | 同 1 |
| 3 | 截断：12 层夹具列出前 10 层、`omittedLayers: 2`；剩余为 0 的层只计入 `exhaustedLayers`；数量为 0 时平均成本 `null` | HTTP 测试 | Linux CI | 同 1 |
| 4 | 隐私：夹具含外部单号、盘点号、非默认存货科目与往来单位；完整请求载荷（发给 AI 适配器的上下文序列化文本）不含产品代码、名称、任何 id、外部单号、盘点号、存货科目与往来单位 | HTTP 测试 | Linux CI | 同 1 |
| 5 | 错误：未知产品与他公司产品 404；`product` 不合规、`asOf` 不是日期、多余字段 400 | HTTP 测试 | Linux CI | 同 1 |
| 6 | 演示回答引用“600.00”“10.00”与销售退回（中英各一）；教学模式关闭时无“会计原理”；`asOf` 非空时提到成本层是当前状态；AI-LEN-01 长度表含 `inventoryItem` 用例并通过 | 单元测试 | Linux CI | 新增；AI-LEN-01 表 |
| 7 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 1 |
| 8 | 界面：✦ 按钮在标题行、“关闭”之前；只用键盘可打开与关闭面板，关闭后焦点回到按钮；中英、红绿；缺键测试；“本次发送给 AI 的数据”一行与白名单一致 | 组件测试 | Linux CI | 新增 `web/test/inventory-interpret.test.tsx` |
| 9 | E2E：新真实 Chrome 慢测，FA-2 样例公司打开 `/inventory`，只用键盘打开 NOTEBOOK 明细与 ✦ 解读，面板引用“600.00”并满足 PANEL-01 统一判据；390 px 下对话框与面板无横溢；用例 ≤ 90 s；文件 ≤ 250 行 | 慢测 | Linux CI | 新增 `inventory-interpret-gui.slow.test.ts` |
| 10 | 性能：10,000 笔收发、50 层的夹具，上下文构造 Bench p95 ≤ 1,000 ms | Bench | Linux CI | Bench |
| 11 | 打包：按下表，单项按本 PR 实际 base → head；待合并结果首屏 ≤ 153,729 B | bundle-measure | Linux CI | PR |

## 性能考虑

按类型汇总用一次 `GROUP BY kind` 查询，不逐行读收发；成本层只取剩余 > 0 的前 10 层与两个计数。上下文大小与收发笔数无关（至多 12 种类型 + 10 层）。

## 预期 bundle 增长（基线取自 run 47872011211）

| 项 | 预算 |
| --- | --- |
| 首屏（153,237 B） | 须满足 D454 四条（视同 ±0） |
| 库存台账路由 `src/Inventory.tsx`（23,176 B） | ≤ +512 B（按钮懒加载，只加入口） |
| 共用解读面板（路由 18,027 B）与 `_interpret-button.js` | 共用解读面板 ≤ +400 B；`_interpret-button.js` ±0；新按钮块单列 |
| 其余路由 | ±0 |

## 可读性

- 上下文读取、按类型汇总、成本层摘要各为具名函数，每个 ≤ 80 行、嵌套 ≤ 3。
- 新文件各 ≤ 250 行；PR 列出改动文件中最长的三个文件与三个函数。
- 面板说明用学员能懂的词：“本次发送给 AI 的数据：币种、计价方法、结存、按类型汇总的收发、当前成本层（不含产品名称、单号与往来单位）”。

## R3 与迁移

**R3**：需要（界面）。证据：中、英各一张解读面板（`asOf` 缺省与非空各一）；红绿主题各一张；390 px 一张。

**迁移**：不加。

## 不在范围

- 逐笔收发的解读、库存列表的整体解读、成本层按查询日回溯。
- 给 AI 写回任何数据或起草调整单。
- 其他交易页（报价、订单、发票列表）的 ✦ 入口：下个 Sprint 候选。

## 设计自查

- 只读，零写入；白名单与“不发送”清单逐项可测；未知与他公司 404。
- 上下文大小有上限，与数据量无关；Bench 有明确门槛。
- 成本层“当前状态”的限制在上下文与回答中都说清，不误导查询日解读。
