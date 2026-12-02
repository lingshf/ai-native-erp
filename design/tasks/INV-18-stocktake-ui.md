# INV-18 盘点：界面、文案与用户文档

- Sprint：S37 及以后（[库存设计 §16](../inventory-design.md#16-inv-c-盘点与调整d750d765)；开发排期由 TL 定，D684）　依赖：INV-17（INV-17a [#566](https://github.com/lingshf/ai-native-erp/pull/566)、INV-17b [#573](https://github.com/lingshf/ai-native-erp/pull/573) 均已合并）　建议分支：`inv-18-stocktake-ui`
- 冲突域（逐个列文件）：
  - 新增：`packages/web/src/inventory/counts/`（列表、录入、详情、三个对话框、`use-counts.ts`、草稿存储）；
  - 修改：`packages/web/src/Inventory.tsx`（页签与懒加载入口）、`packages/web/src/ui/inventory-labels.ts`（文案）、`packages/web/src/inventory/inventory-movements.tsx`（单号链接与种类文案）、`docs/user/inventory.md`（含商品表单两个科目字段的说明）、`CHANGELOG.md`；
  - 新增测试：`e2e/inventory-counts.spec.ts`；`scripts/test-shard-weights.json` 视 e2e 分片规则调整；
  - 受影响的 e2e 断言：现有库存页 e2e 若断言页面标题区结构，需随页签更新（开工时 `git grep -n "inventory" e2e/` 列出）；
  - **不涉及**：`packages/web/src/App.tsx`（首屏 ±0 的前提）。
- 类型：界面 + 文档
- 优先级：P1

## 现状（main `c03abc8`）

- 库存页用地址参数表示公司与商品（`packages/web/src/Inventory.tsx:83-86`），教学提示 `TeachingTip`（`:96-98`）。
- 对话框工具 `packages/web/src/inventory/use-modal-dialog.ts`：打开即聚焦、Esc 关闭、Tab 循环（`:7-24`）。
- 草稿存 `sessionStorage` 的先例：`packages/web/src/trade-adjustments/use-action-entry.ts:43`。
- 主题只有专业红、专业绿（`packages/web/src/ui/preferences.ts:3`）。

## 设计决定（产品负责人）

按 [§16.12](../inventory-design.md#1612-界面d763)（D763）与 [§16.14](../inventory-design.md#1614-文档与-changelog)：

1. 地址：`/inventory?company=…&view=counts[&count=…]`；无 `view` 时为现有库存视图，行为不变。
2. 页面、对话框、线框、键盘、教学文字按 §16.12；文案键按 §16.12 表，开工时补全清单并在 PR 中列出（中英同时登记）。
3. 草稿按公司存 `sessionStorage`，键含公司代码；提交成功后清除。
4. 拒绝信息按错误码渲染，商品列表最多 20 个并显示“另有 N 个”。
5. 用户文档与 CHANGELOG 按 §16.14。

用户可见变化：库存页新增“盘点”页签。商品表单的盘盈、盘亏科目两个字段已由 INV-16 交付（D792），本任务只在用户文档中说明。

## 导航与历史

- 切换页签、打开盘点单写地址参数（`replace`，同 `Inventory.tsx:86` 的做法）；浏览器后退回到上一个视图。
- 深链 `view=counts&count=<id>` 直接打开详情；未知 `count` 显示“未找到盘点单”提示，不报错页。
- 取消被拒时 `laterCounts` 链接到对应盘点单，`laterDocuments` 链接到发票页。

## R3 对话框

需要：按 PROC-10 在一个 D442 时段，1440 宽，zh/en × 专业红/专业绿，截取：列表、录入网格（含盘盈手工成本列）、详情、批准对话框（横幅与勾选）、退回对话框、取消被拒（含三类后续列表）、教学开与关各一张。截图脚本断言教学开关状态。

## 夹具时间与 ID

e2e 用种子账套（虚构公司 `C1`、商品 `P-001`…，层按 §16.4 例子），固定盘点日 `2026-06-30`、记账日 `2026-07-02`；`countId` 由页面生成，断言只看单号 `SC-000001`。

## 范围

盘点视图、文案、用户文档（含 INV-16 已交付的商品表单两字段）、CHANGELOG、e2e、R3。

## 入口参数与异常

| 参数 | 规则 | 违反时 |
| --- | --- | --- |
| `view` | `counts` 或缺省 | 其他值按缺省 |
| `count` | 盘点 id | 不存在：页内提示 |
| `company` | 沿用库存页 | 沿用 `Inventory.tsx:70` 的未知公司提示 |

## 不在范围

批量补科目、打印盘点表、导入实盘文件。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（INV-AC-43） | 新建 → 载入在库商品 → 网格 Enter 行间移动 → 提交 → 批准（勾选前按钮禁用）→ 移动列表出现盘点单号与种类 → 取消 | e2e | Linux CI | `inventory-counts.spec.ts` |
| 2（INV-AC-43） | 退回须原因；已退回可“复制为新草稿”；列表按状态筛选 | e2e | Linux CI | 同上 |
| 3（INV-AC-43） | 拒绝文案（缺科目、缺成本、账面已变、日期、不足、凭证过大、状态）中英各一次 | e2e | Linux CI | 同上 |
| 4（INV-AC-35） | 从批准被拒（`INVENTORY_COUNT_ACCOUNT_MISSING`）的提示进入商品，补填盘盈、盘亏科目并保存新版本后，再次批准成功（表单本身的验收归 INV-16 验收 5，D792） | e2e | Linux CI | 同上 |
| 5（INV-AC-43） | R3：见“R3 对话框”；Tab 顺序与焦点循环；差异正负号不靠颜色 | R3 截图 | Windows R3 | 证据要求 |
| 6（INV-AC-44） | 首屏 ±0；盘点 chunk ≤ 7.5 KB gzip（D823；D822 曾定 7.3 KB）；库存页 chunk ≤ +2.9 KB（含文案；原为盘点 ≤ 6.0 KB、库存页 ≤ +400 B、文案 ≤ +1.8 KB，D822 调整）（商品主数据 chunk ≤ +200 B 已随表单移入 INV-16，D792） | `bundle-measure.mjs` 输出 | Linux 或 CI-05 依赖包环境 | 证据要求 |
| 7（INV-AC-47） | 用户文档、CHANGELOG 按 §16.14 | 文档评审 | — | PR diff |

## 性能考虑

- **规模**：网格每页 100 行；草稿 2,000 行约 120 KB `sessionStorage`；列表与详情分页 100。
- **预算**：热读由 INV-19 的 S14 测；页面不做全量渲染。

## 可读性

- **热点文件**：`Inventory.tsx`（105）≤ +30；`inventory-labels.ts`（133）约 +90（纯文案）；`inventory-movements.tsx`（89）≤ +15。
- **结构**：盘点组件放 `inventory/counts/`，每个组件 ≤ 150 行、函数 ≤ 80 行、嵌套 ≤ 3 层；按钮可用性取自 API 返回的状态与 `allowedActions`，页面不自写状态转换。
- **命名**：组件与文案键前缀 `inv.count.`。

## 设计阶段质量项

- **UI**：`applicable`。线框、文案、教学、键盘、两种主题、R3 与 bundle 见 §16.12 与本任务书。
- **功能边界**：`applicable`。页面只调 INV-17 的 API，不复算成本与状态。
- **性能计划**：`applicable`。分页与懒加载；热读预算归 INV-19。
- **类型**：`applicable`。API 类型只从子路径 `@erp/core/contracts/inventory-counts` 导入（D814；REFAC-46b 后边界检查禁止裸 barrel）。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–4 | `npx playwright test e2e/inventory-counts.spec.ts` | CI | QA |
| 5 | R3 脚本（PROC-10），D442 时段内 | 本机 Windows | QA |
| 6 | `node scripts/measure/bundle-measure.mjs`；D815：送审的确切 base 与 head 之间 Windows 实测每个 chunk 都 ±0 时，不需要 Linux 运行；否则用 `bundle-measure.yml`（OPS-01，D818）取得 D695 的 Linux 证据，该 Linux 工件须钉住同一个 head SHA | 本机 / CI | Reviewer |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `c03abc8`；开工时在实际 base 上复核行号）
- [x] 2 无进行中的冲突 PR（INV-09–INV-13 须先全部合并，§16.15）
- [x] 3 依赖与 [§16.17](../inventory-design.md#1617-切片) 一致
- [x] 4 新增 CSS：优先复用现有类；新增的写在 counts 组件旁并列入 PR
- [x] 5 转述带原限定语
- [x] 6 共享单文件已列入冲突域
- [x] 7 入口参数：见“入口参数与异常”
- [x] 8 已通读 §4–§6、§15、§16 与 D646–D662
- [x] 9 导航与历史：见“导航与历史”
- [x] 10 几何类验收：1440 宽 R3
- [x] 11 证明条款：例子数值按 §16.4、§16.5 公式手算
- [x] 12 受影响的 e2e：见冲突域
- [x] 13 “可读性”一节列出热点与净增
- [x] 14 命令在开工 base 上重跑并贴输出
- [x] 15 门禁“无法判定”按失败处理
- [x] 16 测试满载耗时：新测试文件加入分片权重，单文件 ≤ 25 s（D15）
- [x] 17 预算不矛盾；chunk 归属：盘点 chunk（新）、库存页 chunk、商品主数据 chunk
- [x] 18 设计阶段质量项四项已填
- [x] 19 每条验收有证据类型与平台；受影响文档已列同步时点
- [x] 20 合并后检查：bundle 实测与估算对照写入 PR
- [x] 21 PR 正文附“断言 → 来源”
- [x] 22 无钉版本
- [x] 23 证据要求逐条写明
- [x] 24 跨文件验收：web、docs、CHANGELOG 三处，验收 7 文档评审
- [x] 25 界面内跳转：`laterCounts`、`laterDocuments` 链接
- [x] 26 R3 对话框：见“R3 对话框”
- [x] 27 夹具时间与 ID：已写注入点
