# FLAKE-16 FA-7 与 MA 计算器的预填竞态与焦点（S43）

- Sprint：[S43](S43.md) 第 4 项（D954，P1，可能是产品缺陷）。来源：#687（FLAKE-15）抽查一节与 D953；候选登记在 [S42 候选](S42.md)。
- 基线：main `bffa684`（#688 已合并，D953 的修复可作参照）。派发：有空位即派；与 FAMA-21 争空位时 FAMA-21 优先（D956）。
- 不加迁移。

## 问题

FLAKE-15（#687）修好了银行余额调节表：深链预填改为初始状态（方向 1）。D953 修好了银行页 `useFocusAfterChange`：待聚焦记录目标行号，只有行数等于目标行时才聚焦。同样的模式在其他计算器页面仍然存在：

- **FA-7 坏账准备（风险最高）**：
  - `packages/web/src/receivables/use-bad-debt-allowance.ts` 第 55–60 行是无依赖的预填 effect，第 61 行 `setInputs({...inputs})`；用户在预填完成前加的行可能被覆盖，或预填完成前的提交不含样例数据。
  - `bad-debt-allowance-inputs.tsx` 第 87 行有自己的一份 `useFocusAfterChange(count)`，只记类型、不记目标行（D953 修复前的形态）。
  - `web/test/bad-debt-allowance-keys.test.tsx` 第 26 行与第 32–33 行是“等预填后加行”的写法。
- **MA 计算器的无依赖预填 effect**：MA-1 `management/cvp-inputs.tsx:47-52`；MA-2 `variance-inputs.tsx:54-59`；MA-5 `use-flexible-budget.ts:41-46`；MA-6 `use-capital-budgeting.ts:38-43`；MA-7 `use-activity-costing.ts:82-87`；MA-8 `use-process-costing.ts:45-50`；MA-9 `use-special-order.ts:36-41`。
- 同样“等预填后加行”的测试：`process-costing-keys.test.tsx:26`、`special-order-keys.test.tsx:34`。
- 哪几页在 CI 中真的会失败是**待证假设**；修复前须按验收 1 逐页复现或记录未复现。

## 设计（D962）

一条规则，所有列出的页面统一，不加开关：

1. **深链预填是初始状态**（FLAKE-15 方向 1）：有 `?sample=` 时，样例输入在第一次渲染前就绪；删除无依赖的预填 effect。控件首次可用时样例数据已在。
2. **焦点记目标**（D953）：凡是“加行后聚焦新行”的页面，待聚焦记录目标行号，只有行数等于目标时才聚焦。FA-7 把自己的 `useFocusAfterChange` 副本改成 D953 的形式，仍在本页内联。**不合并成共用 hook**（D967）：#701 实测共用版首屏 +34 B、各路由 +167..412 B，超出 D956 与本任务书 AC9 的预算；预算不放宽。银行页不改。消除各页重复（如调整 `manualChunks`）另列 S43 候选 CHUNK-01（P3）。
3. 原本没有“加行后自动聚焦”的页面（所有列出的 MA 页面）只做第 1 条，**不新增焦点行为**。

### 逐页适用矩阵

现状按 main `bffa684` 核实：加行后自动聚焦只有 FA-7 的 `bad-debt-allowance-inputs.tsx:87`（与已修的银行页）。MA-6（`capital-budgeting-inputs.tsx:147` 加一年）与 MA-7（`activity-costing-tables.tsx` 加作业 / 产品）有加行控件但不自动聚焦；MA-1、MA-2、MA-5、MA-8、MA-9 没有加行控件。

| 页面 | 预填 effect | 加行控件 | 原有加行自动聚焦 | 适用验收 |
| --- | --- | --- | --- | --- |
| FA-7 坏账准备 | `use-bad-debt-allowance.ts:55-60` | 有 | 有 | 1、2、3、4、4b、5 |
| MA-1 本量利 | `cvp-inputs.tsx:47-52` | 无 | 无 | 1、2、4b（服务端计算） |
| MA-2 标准成本差异 | `variance-inputs.tsx:54-59` | 无 | 无 | 1、2、4b（服务端计算） |
| MA-5 弹性预算 | `use-flexible-budget.ts:41-46` | 无 | 无 | 1、2、4b |
| MA-6 资本预算 | `use-capital-budgeting.ts:38-43` | 有 | 无 | 1、2、4b |
| MA-7 作业成本 | `use-activity-costing.ts:82-87` | 有 | 无 | 1、2、4b |
| MA-8 分步法 | `use-process-costing.ts:45-50` | 无 | 无 | 1、2、4b |
| MA-9 特殊订单 | `use-special-order.ts:36-41` | 无 | 无 | 1、2、4b |

计算位置（D967 更正）：MA-1、MA-2 在服务端计算（“计算”分别 POST `/api/v1/ma/cvp`、`/api/v1/ma/variance`）；样例是初始状态，深链只触发一次服务端计算预览，不写入输入。其余 MA 页面与 FA-7 在浏览器内计算。4b 按这两类分别验收。

验收 6–9 对所有改动适用。矩阵以代码为准；实现中若发现与上表不符，PR 中写明并报 PO，不自行扩大焦点范围。

## 冲突域

- web：上面列出的 hook 与输入组件；FA-7 的 `bad-debt-allowance-inputs.tsx`（焦点 hook 在本页内联改为 D953 形式）。不新建共用 hook，不改银行页（D967）。
- 测试：上面列出的 keys 测试与各页现有组件测试；新增复现测试可放一个新文件 `web/test/prefill-initial-state.test.tsx`；`scripts/test-shard-weights.json` 只追加。
- 不碰：FAMA-20/21 的新页面与文件、`App.tsx`、契约、服务端、迁移。
- 与 FAMA-21 的交集：无（FAMA-21 只加新文件，不改 MA-9 hook）。与 TBLINK-01、TAXORDER-01 无交集。

## 验收标准

| 编号 | 验收 | 证据类型 | 来源 |
| --- | --- | --- | --- |
| 1 | 修复前复现：在本 PR 实际 base 上，用 #687 的 `slowScheduler()` 手法（`performance.now` 每次读加 10 ms）与 D953 的“页面模块晚到”手法（`vi.resetModules` + `vi.doMock`，扣住页面块直到公司数据返回），对 FA-7 与每个列出的 MA 页面各跑一次；逐页记录“复现 / 未复现”与命令 | 组件测试 | PR 正文 |
| 2 | 预填即初始状态：每个列出的页面，深链打开后控件首次可用时，样例输入已全部就绪（独立断言，不以 AI 请求作判据，不加人为延迟） | 组件测试 | 新增 `web/test/prefill-initial-state.test.tsx` |
| 3 | FA-7 加行：控件首次可用时立即加一行，原五个账龄组不变，焦点落在第 6 行的名称上；预填完成后：计算在浏览器内完成、不发计算请求，结果按样例数据得出；首次点击 ✦ 只发出一次解读请求，请求体含完整样例数据（以请求计数与请求体断言） | 组件测试 | 同 2 |
| 4 | 焦点记目标：只覆盖原本就有加行自动聚焦的页面（FA-7）。在“先热后冷”的顺序下（D953 复现手法）加行后焦点落在新行，而不是上一行 | 组件测试 | 同 2 |
| 4b | 预填只在首次生效、不重复提交（矩阵中每页）：样例是初始状态；用户改动输入后不被样例覆盖，重渲染（含 React StrictMode 双调用）不重新写入。按计算位置分两类（D967 更正）：**浏览器内计算**（FA-7、MA-5～9）不发计算请求，唯一的提交是 ✦ 解读：首次点击 ✦ 只发出一次请求，请求内容含完整样例输入；**服务端计算**（MA-1、MA-2）深链只触发服务端计算预览，不写入输入：深链打开后恰好发出一次计算请求，请求体含完整样例输入，重渲染与 StrictMode 双调用不再发第二次；之后的 ✦ 同样只发一次。以请求计数与请求体断言。MA 页面不新增焦点行为，焦点相关现有断言不改 | 组件测试 | 同 2 |
| 5 | 焦点 hook 不合并（D967）：FA-7 与银行页各自内联 D953 形式（待聚焦记目标行号），不新增副本，也不新增共用 hook 文件；银行页不改，D953 与 FLAKE-15 的测试不改断言、仍通过 | 组件测试 / PR | 现有 |
| 6 | 稳定性：受影响的 keys 测试文件，在最终 head 上该文件所在的分片中，以 3 个 shuffle seed 各跑 1 次，全部通过；分片成员相对本 PR base 有变化时在 PR 中写明 | CI / 本地 | PR 正文 |
| 7 | 现有走查慢测不改断言、仍通过 | 慢测 | 现有 |
| 8 | 可读性常设门槛（D940），PR 列出改动文件中最长的三个文件与三个函数 | PR | PR |
| 9 | 打包：首屏 ±0；受影响路由各自的增量列出，单页 ≤ +128 B | bundle-measure | PR |

## 不在范围

- 页面布局与文案；FAMA-20/21 的新页面（已在其任务书中要求预填作为初始状态）。
- 银行页之外的其他焦点问题（如发现，登记为候选）；为 MA 页面新增加行自动聚焦。
