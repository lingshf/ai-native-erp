# FLAKE-17 / FLAKE-18：历史记录与 AI 填写块的用例顺序依赖

状态：**已合并**（任务书 #707；FLAKE-17 #710、FLAKE-18 #712）。基线：main `f9487ca`。来源：[S43](S43.md) 第 10、12 项。决定：D970（FLAKE-17）、D971（FLAKE-18）、D972（两项共同规则）。验收依据沿用 S43 表中的草案，本任务书只补根因核对、复现方法与验收细节。

两项互不依赖，可以分别派发，也可以由同一人先后完成。冲突域不相交：FLAKE-17 只改 FX 页的测试（若查明是产品问题，再加上 FX 页的地址写入）；FLAKE-18 只改两个 AI 填写测试文件。

## 共同背景（main `f9487ca` 核对）

- web 测试在同一 worker 里共用 jsdom `window` 与模块图：`vitest.config.ts:105-108` 设置 `pool: "forks"`、`isolate: false`，并用自定义排序器 `WeightedShardSequencer`。
- 同一 worker 内文件顺序取决于分片权重。`TEST_FILE_ORDER=reverse|shuffle:<seed>`（`vitest.config.ts:70-79`）是文件级顺序诊断开关，可配合 `--sequence.shuffle` 打乱用例顺序。
- `packages/web/test/setup.ts:24-28` 的 `beforeEach` 只清空 storage，并 `replaceState` 回到 `/`。`replaceState` 不改变历史记录长度，也不改变当前位置。

## FLAKE-17：`fx-revaluations-run.test.tsx` c6（D970）

### 现象

c6（`packages/web/test/fx-revaluations-run.test.tsx:144-161`）在 #692 的 CI 上失败两次：`expect(window.history.length).toBe(before + 1)` 实得 16、预期 17。该 PR 没有改 FX 页面，本地连跑 3 次都通过。

### 根因核对

| 环节 | 位置 | 事实 |
| --- | --- | --- |
| 地址写入 | `packages/web/src/FxRevaluations.tsx:53-54` | 范围变化调用 `setParams({ company, ...next })`。按 react-router 默认是 push，没有传 `replace`；注释写明“push, so Back returns” |
| 其他写入 | `FxRevaluations.tsx:85` | 只有切换公司时写地址（push）；页面加载时不写地址 |
| jsdom 历史 | `node_modules/jsdom/lib/jsdom/living/window/SessionHistory.js:28-38`（jsdom 30.1.3） | `length` 就是条目数，没有上限。push 先截掉当前位置之后的全部条目，再追加一条。只有当前位置在末尾时，push 才会让 `length` +1 |
| 后退 | 同文件 `:41-50` | `back()`/`go(n)` 作为任务排队，异步改变当前位置；不会自动清除 |
| 其他文件 | 例如 `trade-orders.test.tsx:1439-1525`（`back()`、`go(-2)`、`go(-3)`、`go(2)`），以及 `fx-rates-view.test.tsx:96`、`leave-guard-history.test.ts:49-84`、`trade-invoice-links.test.tsx:713-753` 等 | 会把当前位置留在中间；还没落地的后退任务也可能在后续文件执行时才落地 |
| 断言范围 | `history.length` 断言分布在 7 个文件（`fx-rates`、`fx-revaluations-run`、`trade-invoice-detail`、`trade-invoice-links`、`trade-invoices`、`trade-list-refresh`、`trade-orders`） | 只有 c6 断言 push 后 `+1`；其余都断言不变（`toBe(length)`）。当前位置停在中间不会让这些断言失败，这与“只有 c6 偶发失败”相符 |

**待证假设 H1（测试隔离）**：同一 worker 中较早运行的文件留下了“不在末尾”的当前位置（或一个尚未落地的后退任务）。c6 读取 `before` 时位置在倒数第二条，范围变化的 push 截掉 1 条又加 1 条，`length` 不变：16 → 16。顺序取决于分片，因此只在 CI 上出现。

**待证假设 H2（产品问题）**：范围变化在某些时序下以 replace 而不是 push 写入地址，此时“后退”回不到原范围。现有代码不支持这个假设（见上表），但需要用证据排除，不能只凭读代码断定。

### 设计（D970）

1. **先复现，再修**。复现方法：
   - **受控复现**（必做）：在 c6 开头 `start()` 之前，先 `pushState` 两次，再 `back()` 并等到 `popstate`，让当前位置停在倒数第二条。原断言在此条件下必定失败（`length` 不变）。PR 写明这个受控用例在修复前失败的 CI 或本地运行记录。
   - **真实顺序复现**（尽量做）：必须让多个文件在**同一 worker 中真实重排**。只选 `fx-revaluations-run.test.tsx` 一个文件时 `TEST_FILE_ORDER` 改变不了任何顺序；整分片按默认并发运行也不能保证前置文件与 c6 共用 worker。做法：取 c6 在 CI 中实际所在的分片（`--shard`），或明确列出的多文件组合（c6 所在文件加上至少一个调用 `back()`/`go()` 的文件），加 `--maxWorkers=1`，再用 `TEST_FILE_ORDER=shuffle:<seed>` 重排。每个 seed 记录同一 worker 中排在 c6 之前的实际文件及其顺序（例如 verbose 报告的文件顺序）。试 10 个 seed 仍未复现时，写“真实顺序未复现”。
   - **结论口径**：受控复现只证明“历史长度可以在实际发生 push 时保持不变”，即原断言能误报。没有复现真实文件序列时，H1 在 PR 中写作“对 CI 失败的解释”，不得写成“已证实的 CI 根因”。
2. **区分 H1 与 H2**：在 c6 中对 `window.history.pushState` 与 `replaceState` 计数（`vi.spyOn`，`setup.ts` 的 `afterEach` 会恢复）。
   - 范围变化只调用 `pushState` 1 次、`replaceState` 0 次 → H2 排除，按 H1 修复测试。
   - 若出现 `replaceState`，或 push 次数不是 1 → **这是产品问题，必须修产品**：保证范围与日期变化总以 push 写入地址，并在 PR 中写清是哪条路径写了 replace。不得只改测试。
3. **H1 的修复：断言不依赖全局历史状态**。
   - c6 改为观察 push 本身：范围变化恰好 1 次 `pushState`、0 次 `replaceState`；且推入的地址含 `scope=items`，`date` 保持不变。
   - 不再断言 `history.length` 的绝对差值。
   - 断言仍证明“范围变化是 push，不是 replace”，不得因此放宽。
4. **受控用例常驻**：步骤 1 的“当前位置停在中间”作为 c6 的固定前置条件保留，使修复后的断言在这一条件下也必定成立。
   - 这个前置不污染后续文件：c6 自己的 push 会截掉留下的前向条目，测试结束时当前位置回到末尾。
   - 不得在用例里调用不等待落地的 `back()`。
5. **不改其他文件的后退用例**。只断言 `toBe(length)` 的那些文件不受 H1 影响，本项不改。让调用 `back()` 的文件等待后退落地（例如 `trade-orders.test.tsx`），可在 PR 中列为后续候选，不在本项范围内。

### 验收（FLAKE-17）

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 修复前：受控前置条件下，原断言失败（实得 = `before`）；附运行记录。真实顺序复现按设计 1 的单 worker 多文件方法进行：成功时记录 seed、命令与 c6 之前的实际文件顺序，H1 可写为已复现；否则写明“试 10 个 seed 未复现”，H1 只写作解释 | PR |
| 2 | 计数证据：范围变化 `pushState` 1 次、`replaceState` 0 次；据此在 PR 中写明结论是 H1 还是 H2 | 测试 + PR |
| 3 | 若是 H2：修产品，范围与日期变化始终 push；“后退”回到原范围由测试断言。只改测试不算完成 | 测试 + diff |
| 4 | 修复后 c6 不依赖 `history.length` 的绝对值；受控前置条件常驻 | diff |
| 5 | 修复后，在 c6 的实际分片或明确的多文件组合上加 `--maxWorkers=1`，用 3 个文件级 shuffle seed（`TEST_FILE_ORDER=shuffle:<seed>`）各跑 1 次，至少一个 seed 中有调用 `back()`/`go()` 的文件在同一 worker 里排在 c6 之前，PR 记录每个 seed 的实际文件顺序；另用 3 个 `--sequence.shuffle` seed 跑 `fx-revaluations-run.test.tsx`。全部通过 | PR 命令与结果 |
| 6 | 不提高超时、不加重试、不删除或放宽断言（D11）；c6 仍断言地址恢复范围与日期、不自动预览、切换公司时清空 | diff |
| 7 | 只改测试时，打包不适用（首屏与路由均 ±0，无需 bundle 报告）；若修产品，首屏 ±0，FX 页路由 ≤ +64 B，按实际 base → head 附 bundle-measure 报告 | PR |

## FLAKE-18：AI 填写块“普通访问不加载”用例（D971）

### 现象与根因（main `f9487ca`）

- 涉及文件：`packages/web/test/ai-count-fill.test.tsx`（174 行）与 `settlement-ai-fill.test.tsx`（96 行）。
- 用例 “does not load the AI fill chunk for a plain visit…”（`ai-count-fill.test.tsx:60-66`、`settlement-ai-fill.test.tsx:46-52`）断言 `vi.mock` 工厂的累计调用次数 `fillLoads.count` 为 0。
- 文件注释（`:36`、`:25`）写明“Must run first”：同文件的 hand-off 用例一旦加载了该模块，模块就留在缓存里，工厂不再被调用。
- 被测的懒加载块：
  - `packages/web/src/inventory/counts/count-tabs.tsx:8`：`lazy(() => import("./count-ai-fill.tsx"))`；
  - `packages/web/src/TradeSettlements.tsx:35`：`lazy(() => import("./trade-settlements/settlement-ai-fill.tsx"))`。
- hand-off 用例断言 `fillLoads.count` 为 1（`ai-count-fill.test.tsx:74`、`settlement-ai-fill.test.tsx:59`），同样依赖“这是本文件第一次加载”。
- 在 `--sequence.shuffle` 下，只要 hand-off 用例排在前面就失败；base `1157683` 上同样复现。另外，由于 `isolate: false` 共用模块图，即使用例顺序固定，“本文件第一个运行”也不等于“该模块在本 worker 中从未加载过”。

### 设计（D971）

1. **先复现**：用一个让 hand-off 用例先跑的 `--sequence.shuffle` seed 复现，两个文件各记录 seed 与失败输出。
2. **普通访问不加载的证据必须在冷模块下取得**，以下两种取其一：
   - **(a) 新的 mock 注册**：只清模块缓存不够。锁定的 Vitest 5.1.2 中，`vi.resetModules()` 清掉已求值的模块，但不清同文件 `vi.mock` 工厂的结果；hand-off 用例先跑时，重新导入的 `App` 若误加载该块，可能直接复用前面的 mock，工厂计数仍为 0。因此每次检查都必须使用**新的 mock 注册与新的工厂实例**（例如 `vi.resetModules()` 后用 `vi.doMock` 注册一个本用例专属的新工厂，再动态导入 `App`），并让该工厂只在本用例中计数。PR 必须说明为何该工厂在误加载时一定会被调用。
   - **(b) 独立观测**：观测对该块的动态 `import()` 调用本身（例如由不受模块缓存与 mock 工厂缓存影响的计数器在调用点计数），而不是观测工厂是否被调用。
   - **不得**用已缓存模块或已注册 mock 工厂的计数差作证据：模块或工厂结果已缓存时工厂不会再被调用，差值恒为 0，证明不了未加载。只做“冷 `App`”而沿用文件顶部的 `vi.mock` 工厂，同样不算。
3. **hand-off 用例不再断言累计绝对次数**：改为断言“本用例确实加载并使用了 AI 填写块”。可用本用例新注册工厂的计数（≥ 1）或设计 2 (b) 的独立观测，或用界面结果（AI 填写栏出现、字段已填）。后者已在原断言中，不得删除。
4. **删除 “Must run first” 注释**，也不得引入任何依赖用例或文件顺序的安排（固定顺序、`sequential`、`only`、分片配置等）。
5. **耗时**：`vi.resetModules()` 会让后续导入重新求值路由模块（`setup.ts:9-10` 的注释，D530）。PR 记录两个文件修复前后的耗时（`vitest --reporter=verbose` 或 JSON 报告），单文件增加 ≤ 2 s；超出时停下报 TL，不得为此提高超时。

### 验收（FLAKE-18）

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 修复前：用让 hand-off 用例先跑的 `--sequence.shuffle` seed 复现，两个文件各记录 seed 与失败输出 | PR |
| 2 | 普通访问不加载：按设计 2 的 (a) 或 (b) 证明；PR 写明采用哪一种及其为何不受模块缓存影响 | diff + PR |
| 3 | 反向验证：临时让普通访问路径加载该块（例如在页面初始渲染处直接引用），在**让 hand-off 用例先跑的 seed** 下运行修复后的文件，失败的必须正是“普通访问不加载”用例本身，失败原因是检测到加载（而非其他用例或渲染错误）；两个文件各附一次运行记录后撤回此临时改动 | PR |
| 4 | hand-off 用例不再断言累计绝对次数；界面断言（AI 填写栏、字段值、离开守卫）不变 | diff |
| 5 | 两个文件在 3 个 `--sequence.shuffle` seed（至少一个让 hand-off 用例先跑）下各跑 1 次，全部通过；再按默认顺序跑一次 web 全部用例，通过 | PR 命令与结果 |
| 6 | 不放宽断言，不加重试与超时；“Must run first” 注释已删除 | diff |
| 7 | 耗时：单文件增加 ≤ 2 s，附修复前后数据 | PR |
| 8 | 只改测试，打包不适用（首屏与路由均 ±0） | PR |

## 共同规则（D972）

- **范围**：两项都不加迁移、不需要 R3（界面无可见变化）、不新增测试文件，因此不改 `scripts/test-shard-weights.json`。若 FLAKE-17 查明是 H2 并修产品，地址写入属于行为变化而非视觉变化，仍不需要 R3。
- **可读性**：改动的测试文件保持 ≤ 250 行，函数 ≤ 80 行，嵌套 ≤ 3 层（D940）。
- **冲突域**：
  - FLAKE-17：`packages/web/test/fx-revaluations-run.test.tsx`；必要时 `fx-revaluations-steps.tsx`；若是 H2，加上 `packages/web/src/FxRevaluations.tsx` 与 `fx-revaluation/run-section.tsx`。
  - FLAKE-18：`packages/web/test/ai-count-fill.test.tsx`、`settlement-ai-fill.test.tsx`。
  - 两项都不改 `setup.ts`、`vitest.config.ts`，也不改其他调用 `back()` 的测试文件。确有必要改共用设置时，先停下报 TL。
- **派发**：两项都是 P2，与 LAYOUT-01、LAUNCHER-SLOW-01 的冲突域都不相交，有空位即可派。
