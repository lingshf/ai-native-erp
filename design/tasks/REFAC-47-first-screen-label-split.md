# REFAC-47 首屏瘦身：贸易报表与维度文案移出入口（S52 第 ① 项）

- 来源：[S51](S51.md) D1058 ③ 的 S52 候选“首屏腾出 ≥ 1 KB 余量，S52 起新增路由不再调高上限”；本文设计 D1066（PO 提议，待评审），预算口径 D1065（[S52](S52.md)）。排入 S52 第 ① 项，甲线。
- 基线：main `2d59c71`。下列字节数是 PO 在该基线上用 `scripts/measure/bundle-compare.mjs` 本地（Windows）实测的原型数据，只用于判断可行性；验收一律以最终 head 上 Linux CI 的原始数据为准。开工时在当时的 main 上重测 base。
- 纯重构：界面文字、键名、中英文案与行为都不变。不加迁移。
- 独立 QA：不需要（无行为变化，D1010 ②）；评审按 D1010 ① 做。

## 来由

首屏是一个入口 chunk（`assets/index-*.js`）。main `2d59c71` 本地实测 154,617 B（屏蔽哈希 gzip-9），绝对上限 154,700 B（D1058 ②），只剩约 83 B。每新增一个计算器路由首屏约 +88–120 B（懒加载注册、导航、路由表与两条导航文案），所以没有余量就不能再加页面。D1058 ③ 规定 S52 起不再调高上限，必须先腾出余量。

`ui/labels.ts` 把全部 `*Zh` / `*En` 词典展开进一个 `zh` / `en` 对象，每个页面的文案都在首屏里，哪怕那一页从未打开。最大的几块是贸易（约 9.0 KB 源码 gzip，消费者约 65 个文件，分散在库存、凭证、结账，本 Sprint 不动）、贸易报表 `trpt`（约 2.8 KB，124 键）、维度 `dim`（约 2.5 KB，94 键）、结账 `close`（约 1.5 KB，44 键）。

zod 只经 `web/src/health.ts` → `core/contracts/shell.ts` 进入首屏，约 40 KB raw。但移出 zod 会让几乎每个路由的“路由新增”都加上 zod，影响面过大，本项不动，留待单独决定。

## 现状（main `2d59c71`）

- `ui/trade-report-labels.ts`（`tradeReportZh` / `tradeReportEn`，62 键，中英共 124 条）与 `ui/dimension-labels.ts`（`dimensionZh` / `dimensionEn`，47 键，中英共 94 条）由 `ui/labels.ts` 第 4、11 行导入，第 15、22、112、119 行展开。
- 入口以外的路由用到的键只有五个：
  - `trpt.title`、`dim.title`：`app/navigation.ts` 侧栏；
  - `trpt.saved`：`period-close/period-notices.tsx`（PeriodClose 路由）；
  - `trpt.kind`：`trade-adjustments/action-result-tab.tsx`（TradeAdjustments 路由）；
  - `dim.save`：`trade-master/trade-editor-actions.tsx`（TradeMaster 路由）。
- 其余键的消费者：
  - `trpt`：`TradeReports.tsx`、`trade-reports/*`（7 个文件）、`TradePeriodAdmission.tsx`、`trade-period-admission/*`（2 个文件）、`ui/trade-report-fx-labels.ts`；
  - `dim`：`Dimensions.tsx`、`dimensions/*`（6 个文件）。
  - 有些地方用模板字符串拼键（如 `` `trpt.${…}` ``），共 16 处；迁移时须保持类型检查。
- 路由本地文案已有两种先例：
  - `ui/trade-report-fx-labels.ts`：报表页自带的类型化文本函数；
  - `costing-posting/costing-labels.ts`：用 `management/page-text.ts` 的 `pageText`，本页的键优先，没有时回落到共用 `label`。
- **原型实测**：PO 在 `2d59c71` 上做了一次一次性原型，从 `labels.ts` 去掉两个词典，由消费路由直接导入，未提交。
  - 首屏 −3,868 B。
  - 路由新增：TradeReports +2,740 B，Dimensions +2,532 B；PeriodClose 静态闭包含贸易报表文案，路由新增约 +2,755 B。
  - 这些路由的合计（首屏 + 路由）分别为 −1,119 B、−1,327 B、−1,113 B。
  - 只用 `trpt.saved` / `trpt.kind` / `dim.save` 的 TradeAdjustments、TradeMaster 路由新增 ±0（入口保留这五个键后同样成立）。
  - 迁移文案基数（D1065 ①，下节命令，本地 `2d59c71`）：贸易报表 59 键 2,622 B，维度 45 键 2,368 B。原型 Dimensions 路由新增比基数多 164 B（原型把整本词典连同五个保留键一起带进路由），所以余量取 256 B，不取 128 B。

## 迁移文案基数的计算（D1065 ①）

在合并基点的干净工作树根目录运行下面的脚本（不入库，原文与输出贴 PR）。脚本取两个入口词典中将移出的键（即除五个保留键外的全部键），中英合在一个对象里，输出 JSON 原始字节数和 gzip-9 字节数：

```js
// node measure-moved-text.mjs（Node ≥ 22.6，可直接导入 .ts）
import { gzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";
const keep = new Set(["trpt.title", "trpt.saved", "trpt.kind", "dim.title", "dim.save"]);
const pick = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !keep.has(k)));
for (const [file, zh, en] of [
  ["trade-report-labels", "tradeReportZh", "tradeReportEn"],
  ["dimension-labels", "dimensionZh", "dimensionEn"],
]) {
  const m = await import(pathToFileURL(`packages/web/src/ui/${file}.ts`).href);
  const s = JSON.stringify({ zh: pick(m[zh]), en: pick(m[en]) });
  console.log(file, Object.keys(pick(m[zh])).length, Buffer.byteLength(s), gzipSync(s, { level: 9 }).length);
}
```

- 每个受影响路由的基数：静态闭包只含 `trade-report-text.ts` 的取贸易报表一行，只含 `dimension-text.ts` 的取维度一行。两者都含的路由，把两组键合进同一个 `{ zh, en }` 后再压缩一次，不把两行相加。
- 去重：一个键在同一路由内只计一次，不论 Vite 把它放进自身 chunk、共享 chunk，还是两者都有。
- 基数只看迁移内容，与 chunk 怎样拆、混装了哪些逻辑无关；验收比较的是 `bundle-measure` 的路由新增增幅与“基数 + 256 B”。

## 设计（D1066）

1. **移出**：`trpt` 与 `dim` 两个词典除上述五个键以外的全部键，移到路由本地文案模块：
   - `web/src/trade-reports/trade-report-text.ts`（中英）；
   - `web/src/dimensions/dimension-text.ts`（中英）。
   - 超 250 行时中英拆两个文件，同 `costing-labels.ts` / `costing-labels-en.ts`。
2. **保留在入口**：`ui/trade-report-labels.ts` 与 `ui/dimension-labels.ts` 只剩那五个键，`labels.ts` 的展开行不变。保留的键名不变，侧栏与另外三个路由的调用不改。
3. **调用改法**：消费文件改用路由本地文本函数，按 `costing-labels.ts` 的 `pageText` 模式：本页的键优先，没有时回落到共用 `label`。函数参数与返回值有类型，拼出来的键也要类型检查，例如用 `satisfies` 约束键的联合类型，不得用 `as` 绕过。
   - TradePeriodAdmission 与 TradeReports 共用 `trade-report-text.ts`，由 Vite 生成共享 chunk，接受。
   - `ui/trade-report-fx-labels.ts` 引用的 `trpt` 键随之改从 `trade-report-text.ts` 取。
4. **不改**：任何文案字符串与键名；`close-labels` 与贸易词典（本次实测已远超目标，不再扩大改动面）；zod；`App.tsx` 的懒加载结构；共用组件。
5. **中英一致**：两个新模块的中英键集相等（`satisfies Record<Key, string>`）；既有缺键测试改为覆盖新模块。

## 冲突域

- **专属文件**：`ui/trade-report-labels.ts`、`ui/dimension-labels.ts`、`ui/trade-report-fx-labels.ts`；新 `trade-reports/trade-report-text.ts`、`dimensions/dimension-text.ts`；`TradeReports.tsx`、`trade-reports/*`、`TradePeriodAdmission.tsx`、`trade-period-admission/*`、`Dimensions.tsx`、`dimensions/*`；以及断言这些文案的测试。
- **与 FAMA-35 同碰**：`ui/labels.ts`。本项不改 `labels.ts` 的展开行，除非导入名变化；FAMA-35 只加 `shell.fairValueInvestment` 两行。**本项先合并**，FAMA-35 rebase。
- **与 AI-22 不相交**：AI-22 不动 `ui/*labels*` 与上述页面。
- **不碰**：FA 共享面、成本结转过账、AI 解读文件、迁移。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 首屏 ≤ base − 1,024 B（base 为 PR 合并基点上 Linux CI 实测）；PR 贴 `bundle-measure` 原始输出与入口 chunk 的 raw / gzip | bundle-measure | Linux CI | PR |
| 2 | 预算按 D1065 ①：受影响路由的路由新增增幅 ≤ 该路由迁移文案基数（上节命令在合并基点的输出）+ 256 B，且路由合计（首屏 + 路由）≤ base − 512 B；其余路由新增 ±0；PR 列出受影响路由清单、各自基数、自身 chunk 与共享 chunk 的 raw / gzip 拆分 | bundle-measure + 脚本输出 | Linux CI（基数可本地） | PR |
| 3 | 入口词典只剩五个键：`ui/trade-report-labels.ts` 中英各恰 `trpt.title`、`trpt.saved`、`trpt.kind`，`ui/dimension-labels.ts` 中英各恰 `dim.title`、`dim.save`；单元测试断言键集 | 单元测试 | Linux CI | 新增或既有 labels 测试 |
| 4 | 文案不变：PR 附脚本输出，证明移动前后 `trpt.*` 与 `dim.*` 的中英“键 → 文案”映射逐条相等（109 键 × 2 种语言 = 218 条）；脚本不入库，命令原文贴 PR | 脚本输出 | 本地 | PR |
| 5 | 类型：`npm run typecheck` 与 `node scripts/slot/preflight.mjs --root .` 通过；新文件无 `as` 断言绕过键类型；拼接键处有 `satisfies` 或等价的穷举约束 | typecheck | Linux CI | CI verify |
| 6 | 行为不变：贸易报表、期间准入、维度页既有组件测试与慢测不改断言即全绿（只允许改 import 路径与文本函数的取法）；缺键测试覆盖两个新模块 | 测试输出 | Linux CI | 既有测试 |
| 7 | 消费面：PR 贴命令输出，证明 `trpt.` / `dim.` 字面键在 `web/src` 中只出现在新模块、两个入口词典、`trade-report-fx-labels.ts` 与本表“现状”列出的消费文件里；`navigation.ts`、`period-notices.tsx`、`action-result-tab.tsx`、`trade-editor-actions.tsx` 无 diff | grep 输出 | 本地 | PR |

## 性能考虑

- 运行期：文本函数是对象查找，与现在相同；不加网络请求或异步加载（文案随路由 chunk 一起到达）。
- 构建期：新增的共享 chunk 由 Vite 自动生成，不手写 `manualChunks`。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | ≤ base − 1,024 B（原型 −3,868 B，扣掉入口保留的五个键后预计约 −3.7 KB） |
| 受影响路由（静态闭包含新模块：预计 TradeReports、TradePeriodAdmission、Dimensions、PeriodClose，以 CI 为准） | 按 D1065 ①：路由新增 ≤ 迁移文案基数 + 256 B，路由合计 ≤ base − 512 B |
| 其余路由 | 路由新增 ±0 |

- 本项是 D1065 ① 定义的“文案移出入口”，不是 D1063 / D1064 的纯函数或 UI 抽取，两者不叠加。

## 可读性

- **文件职责**：一个路由的文案放在该路由目录下，文件名说清用途（`trade-report-text.ts`、`dimension-text.ts`）；入口词典文件头注释写明“只留侧栏与其他路由用到的键，其余在路由本地”，并链接本任务书。
- **调用一致**：同一路由内只用一种取文案的方式（路由本地文本函数），不混用 `label(language, "trpt.…")`。
- **代码**：新文件 ≤ 250 行；不新增嵌套 > 3 的函数；PR 列出改动最多的三个文件。

## R3 与迁移

- **R3**：需要，抽查。贸易报表、期间准入、维度页中英各一张，与 main 截图逐像素无文案差异（PR 附对照）。
- **迁移**：不加。

## 不在范围

- 贸易词典（约 9 KB）、结账词典与其他词典的拆分：留作后续候选，届时按本项实测效果再排。
- zod 移出首屏。
- 首屏上限调整（上限 154,700 B 不变，D1058 ③）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1066 | REFAC-47 首屏瘦身设计：<br>① `trpt`、`dim` 两个词典除侧栏与其他路由用到的五个键外，移到路由本地文本模块（`pageText` 模式，类型化，拼接键受类型约束）；<br>② 文案、键名与行为不变，用逐键对照证明；<br>③ 不动 `close-labels`、贸易词典与 zod；<br>④ 首屏 ≤ base − 1,024 B，受影响路由按 S52 D1065 ① 计算 | 设计（PO 提议） | S51 D1058 ③；S52 D1065；原型实测（本文“现状”） |
