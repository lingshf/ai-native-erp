# UI-19 ✦ 换公司往返重置：共享 hook 与共享往返测试

- 来源：[S71](S71.md) 有序 Backlog ①（D1254 ①）；设计决定 D1255（PO 提议，TL 授权决定号）。与 ② [FAMA-64 FA-33 持有待售](FAMA-64-held-for-sale.md)（D1256）并行，冲突域见下文。
- 基线：main `58b6e4a`（`58b6e4a` = #1070 合并提交）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18），路径相对 `packages/web/` 时写明。**开工与 rebase 时在实际 base 上重核**；不符时停下报 PO。
- **开工条件**：现在就可以开工。先 plan 模式；**第一步只复现、不改代码**，复现结果附在 plan 中，由 TL 定修改范围后再改。
- 开工前 PR 正文第一行写“任务书：`design/tasks/UI-19-company-round-trip-reset.md` @ `<main 上的提交>`”（规则 22）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 ②③④、D1230、D1231 与 D1253 ①②。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 只改页面内的状态 hook：不加迁移，不改契约、计算、文案键、✦ 文案、解读范围与 CSS。独立 QA：**需要**（理由见“验收”）。

## 来由

#1069（FAMA-63）首轮被打回的故障（[S70 回顾](S70.md#回顾s70) 问题一）：

- 页面把 ✦ 的“已打开”状态 `opened` 与面板状态 `panel` 按公司保存。旧写法 `usePerCompany` 在公司不同时**读作**初始值，但**不清掉**保存的值；回到原公司时旧值又被读出来。
- 被阻断的 ✦ 由 `blockedReason` 决定，`opened` 为真时不阻断（为了让已打开的 ✦ 还能收起，S59 共用表第 i 行）。所以：在 A 公司打开 ✦、把输入改成无效 → 换到 B → 回到 A，旧的 `opened = true` 恢复，`blockedReason` 返回 `undefined`，本应阻断的 ✦ 可以激活。✦ 自身带 `key = 公司`，已重新挂载，没有旧面板，也没有旧答案；错的只是阻断被解除。
- #1069 只在本页加了本地修复：`src/fx-statement-translation/FxStatementTranslation.tsx:84` 的 `useResetOnCompanyChange`（`:84–89`）在渲染时发现公司变了就 `setHeld({ company, value: initial })`（`:86`）；调用点 `:102–103`；`blockedReason` 在 `:61–70`，`|| opened` 在 `:68`；测试 ③′ 在 `packages/web/test/fx-statement-translation-loading.test.tsx:101`（A 清空资产 → B → A，模块到达前，✦ 仍阻断）。
- 对照旧写法：`src/nonmonetary-exchange/NonmonetaryExchange.tsx:81–85` 的 `usePerCompany` 没有那一行重置；调用点 `:98–99`；`blockedReason` 在 `:60–70`（`|| opened` 在 `:67`）。

**为什么用共享 hook**：同一段 5 行代码在 21 个页面各写一份，修一页漏二十页正是 #1069 的成因。D1253 ③ 定下：换公司重置用共享 hook，之后不再新增页面内的本地副本。

## 现状（`58b6e4a`）

### 候选页面：20 页旧写法 + 1 页本地修复

检索（PowerShell，仓库根目录）：

```text
git grep -n "function usePerCompany" 58b6e4a -- packages/web/src            # 20 行，每页 1 个定义
git grep -c "usePerCompany" 58b6e4a -- packages/web/src                     # 20 个文件，每个 3 处（定义 + panel + opened）
git grep -n "|| opened) return undefined" 58b6e4a -- packages/web/src       # 22 行：下表 20 页 + FxStatementTranslation + CashForecast
```

PO 逐页核对：下表 20 页都有 `|| opened) return undefined`、都有 `key={company}` 的 ✦（各 1 处），都没有 `<Workspace key=…>`。子组按 `src/app/navigation.ts`（“负债”子组 `:98–107` 含 `/earnings-per-share`，`:104`）。

| 子组 | 页面（相对 `packages/web/src/`；`usePerCompany` 定义行） |
| --- | --- |
| 资产 | `asset-group-impairment/AssetGroupImpairment.tsx:86`、`borrowing-costs/BorrowingCosts.tsx:72`、`government-grant/GovernmentGrant.tsx:75`、`intangible/IntangibleAssets.tsx:82`、`investment-property/InvestmentProperty.tsx:83`、`nonmonetary-exchange/NonmonetaryExchange.tsx:81` |
| 负债 | `debt-restructuring/DebtRestructuring.tsx:73`、`earnings/EarningsPerShare.tsx:78`、`provisions/Provisions.tsx:75`、`share-based-payment/ShareBasedPayment.tsx:80` |
| 管理会计 | `cost-of-capital/CostOfCapital.tsx:74`、`credit-policy/CreditPolicy.tsx:70`、`economic-value-added/EconomicValueAdded.tsx:80`、`high-low/HighLow.tsx:66`、`management/CashBudget.tsx:69`、`management/EconomicOrderQuantity.tsx:78`、`management/JointProducts.tsx:77`、`management/SupportAllocation.tsx:85`、`optimal-cash-balance/OptimalCashBalance.tsx:81`、`sales-mix/SalesMix.tsx:67` |
| 已有本地修复 | `fx-statement-translation/FxStatementTranslation.tsx:84`（`useResetOnCompanyChange`） |

**这 20 页是否都出现同样的错误解除阻断，尚未复现，是假设。** 结构相同只说明“可能”；页面间的差异（是否另有按公司重置的 effect、样例载入是否改写 `opened` 等）只能由复现排除。

### 不在候选中的 ✦（PO 核对，复现时只验第 1 项）

`git grep -n "onToggle=" 58b6e4a -- packages/web/src` 共 28 处：上表 21 页各 1 处，另外 7 处：

1. `cash-forecast/CashForecast.tsx`：`opened` 用普通 `useState`（`:98–99`），但 `<Workspace key={company}>`（`:34`）使换公司时整块重新挂载，状态随之清空。**预期不受影响**；复现时作为对照页验一次。
2. `accounts/account-interpret.tsx:56`、`business-events/event-interpret.tsx:80`、`dimensions/dimension-interpret.tsx:63`、`fx/rate-interpret.tsx:24`、`trade-master/trade-interpret.tsx:59`：主数据或行内 ✦，不用 `blockedReason(…, opened, …)` 的写法；`management/VariableCosting.tsx:100`：`onToggle={state.markExplained}`，阻断只看 `pending`（`:102`），不是该写法。本项不改，也不复现；如开发在 plan 中发现其中某处也按公司保存 `opened`，报 PO。

## 设计

### 第一步：复现（只读，不改代码）

- **环境**：真实 Windows Chrome（D1253 ①），`AI_PROVIDER=demo`，两家公司 A、B（一键生成的教学公司即可）。Demo 窗口内不做。
- **扣住面板模块的方法**：面板是 `ai-interpret/interpret-button.tsx:5` 的 `lazy(() => import("./interpret-panel.tsx"))`，**模块级共享**：同一页面文档里任何一页加载过它，之后各页都是已加载状态。所以：
  - **每一行用一个新的页面文档**：新开标签页，DevTools 勾选 Disable cache，打开该页地址后硬刷新；在 Network 中确认 `interpret-panel` 的 chunk 尚未请求。
  - **只延迟、不暂停**：不得用 Sources 断点（会暂停主线程，B 无法渲染，往返做不完）。用 Network 节流的自定义配置（高延迟，例如 30,000 ms）扣住 chunk 的响应；公司切换只改地址中的 `company=`（见 `fx-statement-translation-loading.test.tsx:105–107`），不必等网络。若所用 Chrome 支持按 URL 节流，只节流该 chunk 更好。plan 中写明所用方法与延迟值。
- **每个候选页面**（21 页）各做一次，每一步先确认**前置状态**再往下做：
  1. 新页面文档中打开页面，选 A，载入该页教学样例，结果出现。打开节流。
  2. 按 ✦。**前置**：`aria-expanded="true"`；面板未出现；Network 中 chunk 请求处于挂起（未完成）。
  3. 清空一个必填字段（每页取哪一个写在记录表里）。**前置**：结果区不显示结果。
  4. 切换到 B。**前置**：地址含 `company=<B>`，公司选择器显示 B，页面已按 B 渲染；chunk 仍挂起。
  5. 切回 A。**前置**：地址含 `company=<A>`；第 3 步清空的字段仍为空，结果区仍无结果；chunk 仍挂起。在**放开之前**记录 ✦ 的 `aria-expanded`、`aria-disabled`、`title`。
  6. 关闭节流，等 chunk 完成；再次记录三项属性与是否出现面板；然后按 ✦（点击与 Enter 各一次），记录是否出现面板、是否发出 `/ai/interpret` 请求。
- **判定**：第 5 或第 6 步 `aria-disabled` 不是 `"true"`，或第 6 步出现面板或发出请求 → **受影响**；三项都符合阻断 → **不受影响**。**任何一步的前置没达到（例如 chunk 已到达、B 未渲染、回 A 后字段被恢复为有效），该行记“未测”并写原因，不得记“不受影响”**；可换方法重做。
- **CashForecast 对照**（另一流程）：本页没有教学样例入口，且 `<Workspace key={company}>`（`CashForecast.tsx:34`）在换公司时重建整个工作区（表单、`panel`、`opened`），回到 A 时是全新状态。
  1. 新页面文档，选 A；按页面字段手工填写一组使结果出现的假设（plan 中记录所填的值）。打开节流。
  2–5. 同上（按 ✦、清空一个必填字段、换 B、回 A），前置同上，但回到 A 时**不要求**字段仍为空：先记录回到 A 后各字段是否为默认值、结果区是否有结果。
  6. 同上记录与按 ✦。
  - **判定**：回到 A 时 `aria-expanded="true"`，或未经新的点击就出现面板或请求 → 受影响。若回到 A 后默认输入有效、✦ 可用，这是重建后的正确行为，**不算**错误解除阻断；若默认输入无效，✦ 应为阻断，点击无面板、无请求。
- **对照**：同一流程在 FxStatementTranslation 上应为“不受影响”（已有本地修复）；若它也受影响，停下报 PO。
- **记录**：plan 中一张表，22 行 × {页面、方法与延迟、清空的字段、第 2–5 步前置是否达到、第 5 步与第 6 步的三项属性、按 ✦ 的结果、结论（受影响 / 不受影响 / 未测及原因）、截图或录屏链接}。
- **另做一次已加载的版本**（同一页面文档中先让面板加载并得到回答，再做第 3–5 步，不节流）：只记录现象，用于判断旧 `panel` 是否也被恢复（#1069 未证实这一点）。
- **TL 定范围**：PO 建议——结构相同的 20 页**一并迁移**（即使个别页未复现），FA-32 也改用共享 hook；理由是 hook 语义不变、风险低，且 D1253 ③ 要求不再保留本地副本。若 TL 只定迁移受影响页，未迁移页的本地 `usePerCompany` 在 PR 正文逐页写明原因。

### 第二步：共享 hook

- 新文件 `packages/web/src/ui/use-reset-on-company-change.ts`（`src/ui/` 已有同类 hook，如 `src/ui/use-focus-after-change.ts`）。不放进 `src/ai-interpret/`（那是共用解读代码，不在本项冲突域内）。
- 导出 `useResetOnCompanyChange<T>(company: string, initial: T)`，语义与 `FxStatementTranslation.tsx:84–89` **逐字相同**：
  - 渲染时 `held.company !== company` → `setHeld({ company, value: initial })`；
  - 返回 `[value, set]`，`value` 在公司不同时读作 `initial`，`set` 只写当前公司。
- 文件头写一段说明：它解决什么（A → B → A 不恢复 A 的旧值），引用 D1255 与 #1069；不另加选项或模式开关。
- **单测**（`packages/web/test/use-reset-on-company-change.test.tsx`，新键进权重文件）：
  - A 设为 `true` → 换 B 读到初始值 → 回 A 仍是初始值；
  - 在 B 上写值只影响 B；
  - 同一公司多次渲染保留值。

### 第三步：迁移页面

- 在范围内的每页：删除本地 `usePerCompany` 定义，改为导入共享 hook；两个调用点（`panel`、`opened`）只改函数名。不改 `blockedReason`、`answeredKey`、JSX、文案与 CSS。
- FxStatementTranslation 删除本地 `useResetOnCompanyChange`（`:80–89`，含注释），改为导入。
- 若 ② FAMA-64 先合并，它的页面（`src/held-for-sale/HeldForSale.tsx`）也在本项迁移范围内（见“冲突域”）。
- 迁移后检索（PR 正文贴命令与输出）：
  - `git grep -n -e "function usePerCompany" -e "function useResetOnCompanyChange" <head> -- packages/web/src` → 只剩共享 hook 文件 1 行（全部迁移时）；
  - `git grep -c "useResetOnCompanyChange" <head> -- packages/web/src` → 每个迁移页 3 处（导入 + 2 个调用点）。

### 第四步：共享往返测试

- 一个参数化测试 `packages/web/test/company-round-trip-reset.test.tsx`，**覆盖除 FxStatementTranslation 与 HeldForSale 之外的每个迁移页**。这两页的同一往返由各自的页面测试承担，不在共享矩阵里再跑一遍：FA-32 是 `fx-statement-translation-loading.test.tsx` 的 ③′（`:101–116`），FA-33 是 FAMA-64 任务书要求的延迟加载往返用例。若单文件超过 10 s（规则 37），按导航大组拆为 `company-round-trip-reset-fa.test.tsx` 与 `-ma.test.tsx`，各进权重文件。
- **每页一行参数**：路由与教学样例 ID（`?sample=`）、要清空的一个必填字段的中文标签、✦ 的可访问名、清空后的阻断理由文案键。参数从各页既有的测试支持文件取（如 `packages/web/test/nonmonetary-exchange-support.tsx`），不在测试里复制页面逻辑。
- **步骤**照 `fx-statement-translation-loading.test.tsx:36–51`（`vi.doMock` 扣住面板模块、`vi.resetModules()`、按 ✦）与 `:101–116`（③′）：按 ✦ → 清空字段 → 换 B → 换回 A → 放开模块。
- **断言**（每页）：✦ `aria-expanded="false"`、`aria-disabled="true"`、`title` 为该页阻断理由；再点击一次无面板；`/ai/interpret` 请求 0 次。
- **变异检验**（证明测试有效）：在本地把共享 hook 的重置行（`setHeld({ company, value: initial })`）临时删掉再跑，受影响页的用例都应失败；PR 正文贴失败输出的摘要（每页一行），然后恢复。复现为“不受影响”但仍迁移的页面，变异检验下若不失败，在 PR 正文写明原因。
- 既有测试一律不改。变异检验时同时跑 ③′ 与（已合并时）FA-33 的往返用例，两者也应失败；PR 正文一并贴出。

## 冲突域

- **本项改**：范围内页面文件中的 hook 定义与 2 个调用点（至多 21 个文件，FAMA-64 先合并时 22 个）；新文件 `src/ui/use-reset-on-company-change.ts`；新测试文件；`scripts/test-shard-weights.json` 中本项新文件的键。
- **不改**：`src/app/navigation.ts`、`src/ai-interpret/**`、任何 CSS、契约与计算、文案与标签、既有测试文件、教材共享面。越界时停下，报 PO 与 TL。
- **与 ② FAMA-64**（并行）：
  - FAMA-64 新增 `src/held-for-sale/`，改 `navigation.ts` 一行与教材共享面；本项不碰这些文件。共用的只有权重文件，各加自己新文件的键（本项的键排在文件末尾另起；现末键在 `scripts/test-shard-weights.json:985`，文件在 `:986` 结束）。
  - FAMA-64 在本项合并前用页面内**带重置**的本地 hook（照 `FxStatementTranslation.tsx:84–89`，不用旧 `usePerCompany`）。
  - **后合并者负责收敛**：本项先合并时，FAMA-64 rebase 后改为导入共享 hook 并删掉本地副本；FAMA-64 先合并时，本项把 HeldForSale 的 hook 迁移为共享 hook，保留并重跑 FA-33 自有的延迟加载往返用例（含变异检验），**不在**共享矩阵里加行；无论先后，该场景只有 FA-33 自有的这一份测试。后合并者在实际 base 上重跑第三步的两条检索。
- **与 ⑤ UI-18 第 4 步**：不相交。`src/income-tax/DeferredTax.tsx`、`src/receivables/BadDebtAllowance.tsx` 不在候选页中（两文件 `usePerCompany` 为 0 处）。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | **复现**：22 页（候选 21 + CashForecast）的复现表附在 plan 中，每行写明各步前置是否达到；前置未达到的行记“未测”及原因；FxStatementTranslation 为“不受影响”；TL 已据此定范围 | plan + TL 回复 |
| 2 | **共享 hook**：`src/ui/use-reset-on-company-change.ts` 语义与 FA-32 版本相同；单测三例 | 单测 |
| 3 | **迁移**：范围内各页只改 hook 定义与调用点；第三步两条检索输出贴进 PR；未迁移页（如有）逐页写原因 | PR 正文 + diff |
| 4 | **共享往返测试**：覆盖除 FA-32、FA-33 外的每个迁移页（这两页由各自页面测试承担）；断言 `aria-expanded`、`aria-disabled`、`title`、无面板、请求 0 次；变异检验输出贴进 PR | 组件测试 + PR 正文 |
| 5 | **行为不变**：既有测试不改且全绿；计算、文案、✦ 文案、CSS、`navigation.ts`、`ai-interpret/**` 都无改动（`git diff --stat <base>..<head>` 贴进 PR） | CI + PR 正文 |
| 6 | **bundle**（按 D1255 ⑦，它取代 ⑥ 的“路由 chunk 不增”与路由 +0；#1073 实测：hook 为独立 chunk 172 B，各迁移页路由新增 +154 至 +177 B）：首屏 ±0；每个迁移页 `--route`（路由新增字节，即懒加载入口的静态导入闭包减首屏闭包，含新 hook chunk）≤ +200 B；每个迁移页 `--chunk`（页面 chunk 自身字节）≤ +0（允许减少），唯一例外 `src/borrowing-costs/BorrowingCosts.tsx` ≤ +10 B；hook chunk 自身 ≤ +300 B；其余 ±0。预算串见“性能” | bundle-measure + PR 正文 |
| 7 | **真实 Chrome 自查（D1253 ①）**：往返**适用**（本项改的正是公司切换后的 ✦ 状态）：请求评审前按第一步的流程（新页面文档、扣住模块、各步前置）在 FA-32 与 3 个已迁移页上重做，3 页尽量分属不同子组；已迁移页不足 3 个时全做。回到 A 时 ✦ 阻断，PR 正文附结果。只用已迁移页，未迁移页不能作为修复证据。窄屏**不适用**：本项不改布局、结果表或标签列 | PR 正文 |
| 8 | **CI 与 Full**：请求评审前，最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| 9 | **PR 正文**：第一行任务书行（规则 22）；复现表链接；检索与变异检验输出；合并前按 D1230 更新正文 | PR 正文 |
| 10 | **测试耗时**：新测试文件设计目标 ≤ 10 s，按 D1179 有效样本判定 ≤ 15 s（规则 37）；权重文件有每个新文件的键（`node scripts/ci.ts weights-check`，Demo 窗口内不在本地跑） | PR 正文 + CI |
| 11 | **独立 QA**：在 Demo 窗口外、真实 Windows Chrome 上，按第一步的流程（含各步前置）在 3 个已迁移页上做往返，优先选开发自查没做的页、尽量含 1 页管理会计；已迁移页（不含 FA-32）不足 6 个、选不出 3 个不同页时，允许与开发自查重复（独立重做），仍不足 3 个时全做。只用已迁移页：回到 A 时 ✦ 阻断、`title` 为原因、按 ✦ 无面板；再在其中 1 页确认正常路径不变（有效输入下 ✦ 可打开、回答引用页面数字、Esc 收起后焦点回到 ✦） | QA 回执 |
| 12 | **DoD**：逐条勾选（含 D1223 ②③④、D1230、D1253 ①②） | PR 正文 |

- **为什么需要独立 QA**：本项改的是 ✦ 可否激活这一 AI 入口行为，组件测试用模拟的模块加载，真实浏览器的懒加载时序只能在 Chrome 上看到。
- **D1253 ② 的 claim 渲染清单与中英对照表不适用**：本项不改回答、论断与文案。

## 性能

- 不改计算与渲染路径，只换 hook 来源；运行时开销不变。
- **预算串**：按 D1255 ⑦。OPS-03 `budgets` 输入（语法见 `scripts/measure/README.md:47–49` 与 `:77–85`；未列出的项一律须 ±0，route 与 chunk 都要写，见 `:27`、`:66`）：

  ```text
  --first-screen +0 --route <页面键>=+200 --chunk <页面键>=+0 … --route src/borrowing-costs/BorrowingCosts.tsx=+200 --chunk src/borrowing-costs/BorrowingCosts.tsx=+10 --chunk <hook chunk 键>=+300
  ```

  - **两种键的含义不同**（`scripts/measure/README.md:81–82`、`:95`）：`--route` 是该路由的“路由新增”字节，即懒加载入口的静态导入闭包减去首屏闭包，所以新 hook chunk 的 172 B 计入每个迁移页的 route；`--chunk` 是某个首屏以外 chunk 自身的字节，页面 chunk 去掉本地 hook 后通常不增或减少。
  - 每个迁移页各写一对 `--route …=+200`、`--chunk …=+0`，键为 `src/<目录>/<页面>.tsx`（如 `src/nonmonetary-exchange/NonmonetaryExchange.tsx`）；只有 `BorrowingCosts` 的 chunk 为 +10（TL 在 #1073 按实测定）。⑥ 的 `--route …=+0` 已被 ⑦ 取代，不再使用。
  - 开发者先不带预算跑一次，从报告读出所有变化的键（含可能的新 hook chunk），再带预算跑；两次的 run 链接都贴进 PR。
  - 命令照 `scripts/measure/README.md:55–61`。超出或有未列项变化时停下，按规则 17 报 TL，不得为了通过而在预算串里加项。
- **可读性**：hook 文件 ≤ 30 行；测试文件各 ≤ 250 行；参数表与步骤分开写，不在每页复制一份步骤。

## 不在范围

- 改 `blockedReason` 的语义（`opened` 为真时允许收起，S59 共用表第 i 行，不变）。
- 7 个不在候选中的 ✦（见“现状”）。
- 面板、答案、过时提示的其他时序问题；如复现中发现，记入 plan 报 PO，另立项。
- 任何布局、样式与文案修改。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1255 | UI-19 设计（PO 提议，TL 授权决定号）：<br>① **先复现后定范围**：真实 Chrome 对 21 个候选页与 CashForecast（另一对照流程）各在新页面文档中扣住面板模块、逐步确认前置后做带无效输入的 A→B→A，前置未达到记“未测”，结果附 plan，TL 定范围；PO 建议结构相同的 20 页一并迁移；<br>② **共享 hook** `src/ui/use-reset-on-company-change.ts`，语义与 FA-32 本地版逐字相同，不加选项；<br>③ **共享往返测试**：参数化覆盖除 FA-32、FA-33 外的每个迁移页（这两页由各自页面测试承担），带变异检验；<br>④ **与 FAMA-64**：后合并者收敛本地副本；<br>⑤ **自查与 QA**：往返适用、窄屏不适用；独立 QA 需要；抽样只取已迁移页，不足时全验，允许独立重复；<br>⑥ **bundle**（已被 ⑦ 取代，只留作记录）：首屏 ±0，路由 chunk 不增，新 hook chunk ≤ +300 B；<br>⑦ **补充**（TL 裁定，#1073）：豁免验收 #6 的“路由 chunk 不增”。共享 hook 是独立 chunk（172 B），各迁移页路由 +154 至 +177 B，首屏 ±0；预算定为每个迁移页 `--route`（路由新增，含 hook chunk）+200、页面 `--chunk`（自身字节）+0、`BorrowingCosts` chunk +10、hook chunk +300；验收 #6 与“性能”的预算串按本条 | 设计（PO 提议，TL 已裁定，照提议通过；⑦ 为 TL 补充裁定） | [S71](S71.md)；D1253 ①③；D1254 ①；#1069 |
