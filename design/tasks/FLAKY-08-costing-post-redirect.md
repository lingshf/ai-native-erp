# FLAKY-08：成本过账 GUI 过账后跳转等待只有 1 s（D1235，S70 ①）

- 来源：跟踪 issue [#1046](https://github.com/lingshf/ai-native-erp/issues/1046)；[S70](S70.md) Backlog ①（D1227）。
- 排序：S70 第 1 项，位 1（D1227 人员约束：同时在岗的新开发 2 位）。合并后同一位接 ⑤ 走查 `money()`（D1228）。
- 测试可靠性小项：无迁移，不改产品代码，不改 `packages/web/**`。独立 QA 不需要（只改测试）；评审核对断言覆盖不变。
- 基线：main `96da2b2`。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）。开工与 rebase 时重核，不符时停下报 PO。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FLAKY-08-costing-post-redirect.md` @ `<main 上的提交>`”（规则 22）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用（含 D1223 ②③④ 与 D1230）。本地只用 `npm run test:local` 或 `test:changed`；GUI / slow 文件的本地专项运行须经 TL 授权（`docs/ci.md:33`）；Demo 窗口内不在本地跑任何 Vitest（规则 16）。

## 来由

**失败**：main `20cb7b6` push 的 Full [49640938263](https://github.com/lingshf/ai-native-erp/actions/runs/49640938263) 第 1 次尝试，browser shard 1，`packages/infra/test/http/costing-posting-process-gui.slow.test.ts` 的 “company A, zh/red, teaching true” 一例：

- 失败行 `:139` `await expect.poll(() => page.url()).toMatch(/#\/costing-postings\/[0-9a-f-]{36}\?/u)`，报 “Matcher did not succeed in time”，收到的 URL 仍是 `#/costing-postings/new?company=A`。
- 第 2 次尝试整轮通过；同一应用树在 #1045 head 的 Full 49639313301 也通过。
- 该轮日志中本文件没有 `DomainRejection`（20:34:39 那条属于别的场景）。

**工件**（`trade-gui-shard-browser-1-49640938263-1`，由 `runCase` 在失败时保留，`packages/infra/test/support/business-events-gui.ts:44–69`；PO 下载复核）：

| 文件 | 看到的 |
| --- | --- |
| `costing-posting-process-zh-trace.zip` | 约 t ≈ 3,280 ms 在“过账”按钮上按 Enter；之后直到约 t ≈ 4,283 ms 的截图之间没有动作记录；`trace.network` 为空（未录网络） |
| `costing-posting-process-zh-last.png` | 轮询失败后立即截取；看起来已是运行详情页的加载状态（标题、教学提示、一个链接、“…加载中”）。运行机字体缺失，文字显示为方框，**需开发复核** |

**结构**（`96da2b2`）：

- `postAndReadJournal`（`costing-posting-process-gui.slow.test.ts:136–149`）：`:138` `activate(page, button(page, t("costing.post")))`，`:139` 轮询 URL。`activate` 是 `tabTo` + Enter（`packages/infra/test/support/trade-gui/keyboard.ts:128–131`，本文件 `:31` 导入），按键后即返回，不等请求。
- 产品侧：“过账”按钮 `disabled={form.busy || !preview}`（`packages/web/src/costing-posting/posting-form.tsx:216–224`）；`confirm` 变更 POST `/api/v1/companies/:company/costing-postings`（`costing-api.ts:35–36`），`onSuccess` 失效列表并跳到 `/costing-postings/${runId}?company`（`use-posting-form.ts:114–121`）。所以 URL 只会在服务端写完、响应返回之后才变。
- **`expect.poll` 的期限**：`vitest.config.ts` 与 `design/tasks/FX-13b-evidence/vitest.config.ts` 都没有配置 `expect.poll`（`git grep -n -i poll -- vitest.config.ts` 为 0 行），Vitest 5.1.2 的默认是 **1,000 ms**。这个 1 s 不是有人设计的预算，而是默认值；它要覆盖一次服务端写入（成本计算、生成凭证、提交 SQLite）加一次路由切换。
- **三个成本过账 GUI 文件同一写法**：

  | 文件 | 行数 | 过账后 URL 轮询 | 其他紧跟服务端请求的轮询 | 只等本地 UI 的轮询 | 权重 |
  | --- | --- | --- | --- | --- | --- |
  | `costing-posting-process-gui.slow.test.ts` | 187 | `:139` | `:119`（预览行）、`:157`（冲销预览行）、`:159`（冲销确认后对话框关闭）、`:161`（状态变“已冲销”） | — | 9000（`scripts/test-shard-weights.json:614`） |
  | `costing-posting-gui.slow.test.ts` | 184 | `:133` | `:108`、`:151`、`:153`、`:155` | — | 9000（`:608`） |
  | `costing-posting-activity-gui.slow.test.ts` | 164 | `:116` | `:96`、`:134`、`:136`、`:138` | `:79`、`:83`、`:86`（作业池行，开发核对是否纯本地） | 9000（`:622`） |

- **Playwright 等待期限**：harness 建 context 时只设视口（`packages/infra/test/support/trade-gui/harness.ts:186`），全仓 support 没有 `setDefaultTimeout` / `setDefaultNavigationTimeout`，所以 `waitForResponse`、`waitForURL` 与定位器等待实际生效的是 Playwright 库默认 **30,000 ms**。三个文件的用例自带 Vitest 期限 60,000 ms（`process :186`、`posting :183`、`activity :163`），30 s 在其内。
- **该轮没有可核对的 POST 请求诊断**：`watchRequests`（`trade-gui/diagnostics.ts:95–117`）的路径正则 `^/api/v1/(periods|companies)(/|$)` 会匹配 `/api/v1/companies/A/costing-postings` 并记录其 request / response，但诊断只在 `ERP_E2E_DIAG=1` 时写出（`diagnostics.ts:7`、`:14`）；第 1 次尝试的分片工件里没有该场景的诊断 JSONL，`trace.network` 也为空。所以失败那次的 POST 是否发出、何时返回，现有工件无法直接证实。
- 同文件已有“先挂等待、再触发”的写法：`costing-posting-process-gui.slow.test.ts:84` 用 `page.waitForRequest` 等 `/api/v1/ai/interpret`。仓库其他 GUI 测试也有先例：`page.waitForURL(regex)`（`ai-command-gui.slow.test.ts:65`、`close-checklist-gui.slow.test.ts:98`、`company-switch-gui.slow.test.ts:90`、`insights-gui.slow.test.ts:85`、`cash-flow-gui.slow.test.ts:97`），`page.waitForResponse`（`segments-gui.slow.test.ts:68`）。

**假设**（未证实，由排查证实或否定）：CI 上“确认过账”请求加路由切换偶尔略超过 1 s，超出了 `expect.poll` 未经设计的默认期限；页面本身没有错。

## 排查（PR 正文必须给出）

1. **请求时长**：以 exact-head Full 为准：改后的 `postRun`（见“改动”A）每次过账输出一行结构化日志（照 `guiPhase` 的 JSON 格式，`trade-gui/diagnostics.ts:119` 起），含“`activate` 返回 → 响应”与“`activate` 返回 → URL 变化”两个毫秒数（起点取 `activate` 返回的时刻，即原 `expect.poll` 1 s 窗口的起点，不含 `activate` 内 Tab 寻焦的时间）；PR 正文按三个文件 × 两种语言列 6 行。这一行日志是保留的诊断输出，入库。
   - 本地测量**可选**，只在 TL 授权专项运行时做；临时打点不入库。未获授权时写“本地未测（未获授权）”，只用 CI 数据，不自行运行 GUI / slow 文件。
2. **定位工件**：不假定本文件固定在 browser shard 1：分片随权重变化，本项与 FAMA-60 也可能同时改权重。逐个下载各 browser 分片工件，按用例名定位，表中写明实际的分片号、attempt 与工件名。
3. **截图复核**：打开 `costing-posting-process-zh-last.png` 与 trace，确认失败时页面是否已在运行详情页（若工件已过期，写明）。
4. **结论与停点**：
   - **假设已证实**：只有出现“`activate` 返回 → URL 变化”**超过 1,000 ms** 且 POST 返回 2xx 的样本（或等价的历史证据：URL 变化确在原期限之后发生），才把本项归因标为已证实。此时按下文 A 实施，A 是本项的测试契约。接近 1 s 的样本、`waitForURL` 的结束时刻或失败截图都只是支持线索，不能单独证实。
   - **证据指向别处**（例如按键后没有发出 POST、响应非 2xx、按钮仍为 `disabled`、焦点不在“过账”上）：加等待只会让失败晚 30 s 出现，不是修复。此时**停下**，在 #1046 附证据并报 PO 与 TL，不提交只加等待的改动；由 PO 改写本任务书后再继续。
   - **证据不足**（没有超过 1 s 的样本，只有接近 1 s 的样本、截图等线索，或没有复现）：仍按 A 实施（它同时提供日志与明确的失败信息），PR 正文写明“假设未被证实，也未被否定”，列出线索，关闭条件不变。

## 改动（开发按排查结果选择，PR 正文说明理由）

只允许改测试代码。按 D1235，在排查 4 判定“假设已证实”或“证据不足”时：

- **A. 过账后先等响应，再等路由**（三个文件的过账步骤都做）：在 `activate` 之前挂上 `page.waitForResponse`，条件为 `POST` 且 URL 以 `/costing-postings` 结尾；断言状态为 2xx；然后用 `page.waitForURL(/#\/costing-postings\/[0-9a-f-]{36}\?/u)` 或 Playwright 定位器等待替代 `:139`、`:133`、`:116` 的 `expect.poll`。这些等待使用实际生效的 Playwright 库默认 30,000 ms（见“结构”），不另传 `timeout` 参数。改变的是**等待的边界**（从固定 1 s 轮询改为以响应为锚），不是调大 Vitest 用例期限：三个用例的 60,000 ms 不变。
- **B. 其他紧跟服务端请求的轮询**（上表“其他”一列）：同样改为“先挂响应等待再触发”，或改用 Playwright 的 `expect(locator).toHaveCount / toContainText` 式等待。逐行列出改与不改及理由；不改的须有本地与 CI 时长证据说明余量。
- **C. 只等本地 UI 的轮询**（`activity :79`、`:83`、`:86`）：核对后若确为纯本地状态，保持不变并写明。

**预先批准的共享 support 改动**：过账步骤**必须**抽成 `packages/infra/test/support/costing-run-gui.ts`（34 行，三个文件都导入它）中**新增**的一个导出，例如 `postRun(page, button)`：挂响应等待、按键、断言状态、等路由、输出排查 1 的一行计时日志。三个测试文件只调用它，不各自内联。`interpretRun`、`reversedQuote` 的签名与行为不变。

不论选哪种：

- 不加重试，不改 `testTimeout` / `hookTimeout`，不给单条用例传期限参数，不在 `vitest.config.ts` 配 `expect.poll` 的全局期限（D1201 ②）。
- 原用例的每个断言都保留，比较的值不变；URL 正则不变。
- 除上面一个新增导出外，不改共享 support（`business-events-gui.ts`、`trade-gui/keyboard.ts`、`trade-gui/harness.ts`、`trade-gui/diagnostics.ts`、`costing-posting-gui.ts`、`textbook-walkthrough.ts` 等；`guiPhase` 等只导入、不改）。确需改动时先停下报 PO 与 TL。
- 不新建测试文件；只改权重不算修复。权重只允许改这三个文件自己的键（`scripts/test-shard-weights.json:608`、`:614`、`:622`），须在 PR 正文给出依据（改后 CI 实测耗时）。
- 三个文件头注释各追加一行：`// FLAKY-08 (D1235): waits after a server write anchor on its response, not on expect.poll's 1 s default.`

## 验收

| 编号 | 验收标准 | 证据 |
| --- | --- | --- |
| AC1 | 三个文件原有的每个断言仍在，比较的值不变；过账后的 URL 正则不变 | PR 正文“原断言 → 新位置 `path:line`”对照表；diff |
| AC2 | （排查 4 判定“假设已证实”或“证据不足”时）三个文件的过账步骤都调用 `costing-run-gui.ts` 的新导出，在触发前挂上响应等待并断言 2xx；`git grep -n "expect.poll(() => page.url())" -- packages/infra/test/http/costing-posting*-gui.slow.test.ts` 为 0 行 | 命令原始输出 |
| AC3 | 上表“其他”一列每一行都有处理结论（改 / 不改及理由）；“只等本地 UI”的三行有核对结论 | PR 正文逐行表 |
| AC4 | 排查 1–4 齐全：exact-head Full 中 6 行计时日志（三文件 × 两语言）；本地测量仅在 TL 授权时提供，否则写“本地未测（未获授权）”；排查 4 的判定与停点结论 | PR 正文；Full 日志链接 |
| AC5 | diff 只含三个测试文件、`costing-run-gui.ts` 的一个新增导出，以及（如有）权重文件中这三个文件自己的键；无迁移；不改产品代码；首屏与全部 chunk ±0 | `git diff --stat`；不改 `packages/web/**`，Bundle 不需另测 |
| AC6 | 请求评审时 exact head 的 CI（含 preflight）与 Full 都已通过（D1223 ④） | 运行链接 |

- 写操作的异步事件行、派生文本上界、金额单位（D1201 ④）：不适用，只改测试。
- 跨页面状态变化的受影响读取（D1223 ③）：不适用，不改命令或读取。
- **关闭**：合并后 main push Full 的 browser 分片连续 30 次这三个文件无失败，TL 在 Sprint 评审时关闭 FLAKY-08 与 #1046（口径同 FLAKY-06、FLAKY-07）。期间复发即重开，先附工件与请求时长再判断。

## 范围外的同类风险

- `git grep -n "expect.poll(() => page.url())" 96da2b2 -- packages/infra/test` 只有本项的 3 行，改后应为 0 行。其他 GUI 测试在服务端写入后用 `expect.poll` 等行数或文字的写法本项不改；开发在 PR 正文附 `git grep -n "expect.poll(" -- packages/infra/test/http/*gui*.slow.test.ts` 的行数（改前改后），供 PO 判断是否需要后续项。

## 可读性

- **热点文件**（路线图 §5 ③，base 行数 > 800）：无。三个测试文件 164–187 行，`costing-run-gui.ts` 34 行。
- **结构**：过账步骤在三个文件里相同，按 ④ 抽一个具名函数（放在 `costing-run-gui.ts`），不要三处各写一遍挂等待、按键、断言、等路由。新函数 ≤ 25 行。
- **注释**：只解释为什么先挂响应等待（1 s 默认不是预算）。本地临时打点不入库；`postRun` 中排查 1 的一行结构化计时日志是保留的诊断输出，计入 ≤ 25 行。
- PR 正文“可读性”一节按路线图 §5 ①–⑥ 逐条写。

## 冲突域

- **专属**：上述三个测试文件；`costing-run-gui.ts` 只新增一个导出；权重文件中这三个文件自己的键（`:608`、`:614`、`:622`）。
- **只读**：`textbook-walkthrough.ts`（`costing-posting-process-gui.slow.test.ts:21–27` 只导入 5 个 helper，不调用 `money()`）、`business-events-gui.ts`、`trade-gui/keyboard.ts`、`trade-gui/harness.ts`、`trade-gui/diagnostics.ts`。
- 与 FAMA-60（新页面目录、教材共享面、解读登记、`navigation.ts` 一行）**不相交**，可同时派发。权重文件按键分工：本项只碰上述三键。
- 不碰 `docs/demo/**`、`docs/release/**` 与 Demo 端口。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1235 | FLAKY-08 成本过账 GUI 过账后跳转（TL 预留，PO 设计）：<br>① **口径**：Vitest `expect.poll` 的 1,000 ms 默认不是设计过的预算；GUI 测试中紧跟服务端写入的等待，先在触发前挂上对该请求的响应等待并断言 2xx，再等路由或页面，使用实际生效的 Playwright 库默认期限（30,000 ms，harness 未另设），不调大 Vitest 用例期限；证据指向未发出请求等别的原因时停下报 PO 与 TL，不以加等待代替修复；<br>② **范围**：三个成本过账 GUI 文件的过账跳转（`process :139`、`posting :133`、`activity :116`），以及各文件中紧跟服务端请求的轮询逐行处理；只等本地 UI 的轮询核对后可不改；<br>③ **不变**：沿用 D1201 ②，不加重试，不放宽超时，不配全局 `expect.poll` 期限；断言与 URL 正则不变；<br>④ **共享 support**：过账步骤必须抽成 `costing-run-gui.ts` 的一个新增导出（含一行保留的计时日志）；<br>⑤ **关闭**：合并后 30 次 main Full 无失败再关闭（D1205 ⑥） | 测试可靠性 | 本文；#1046；Full 49640938263 工件；D1201 ②；D1223 ②④；D1227 |
