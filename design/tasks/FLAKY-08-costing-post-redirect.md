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

- `postAndReadJournal`（`costing-posting-process-gui.slow.test.ts:136–149`）：`:138` `activate(page, button(page, t("costing.post")))`，`:139` 轮询 URL。`activate` 是 `tabTo` + Enter（`packages/infra/test/support/keyboard.ts:128–131`），按键后即返回，不等请求。
- 产品侧：“过账”按钮 `disabled={form.busy || !preview}`（`packages/web/src/costing-posting/posting-form.tsx:216–224`）；`confirm` 变更 POST `/api/v1/companies/:company/costing-postings`（`costing-api.ts:35–36`），`onSuccess` 失效列表并跳到 `/costing-postings/${runId}?company`（`use-posting-form.ts:114–121`）。所以 URL 只会在服务端写完、响应返回之后才变。
- **`expect.poll` 的期限**：`vitest.config.ts` 与 `design/tasks/FX-13b-evidence/vitest.config.ts` 都没有配置 `expect.poll`（`git grep -n -i poll -- vitest.config.ts` 为 0 行），Vitest 5.1.2 的默认是 **1,000 ms**。这个 1 s 不是有人设计的预算，而是默认值；它要覆盖一次服务端写入（成本计算、生成凭证、提交 SQLite）加一次路由切换。
- **三个成本过账 GUI 文件同一写法**：

  | 文件 | 行数 | 过账后 URL 轮询 | 其他紧跟服务端请求的轮询 | 只等本地 UI 的轮询 | 权重 |
  | --- | --- | --- | --- | --- | --- |
  | `costing-posting-process-gui.slow.test.ts` | 187 | `:139` | `:119`（预览行）、`:157`（冲销预览行）、`:159`（冲销确认后对话框关闭）、`:161`（状态变“已冲销”） | — | 9000（`scripts/test-shard-weights.json:614`） |
  | `costing-posting-gui.slow.test.ts` | 184 | `:133` | `:108`、`:151`、`:153`、`:155` | — | 9000（`:608`） |
  | `costing-posting-activity-gui.slow.test.ts` | 164 | `:116` | `:96`、`:134`、`:136`、`:138` | `:79`、`:83`、`:86`（作业池行，开发核对是否纯本地） | 9000（`:622`） |

- 同文件已有“先挂等待、再触发”的写法：`costing-posting-process-gui.slow.test.ts:84` 用 `page.waitForRequest` 等 `/api/v1/ai/interpret`。仓库其他 GUI 测试也有先例：`page.waitForURL(regex)`（`ai-command-gui.slow.test.ts:65`、`close-checklist-gui.slow.test.ts:98`、`company-switch-gui.slow.test.ts:90`、`insights-gui.slow.test.ts:85`、`cash-flow-gui.slow.test.ts:97`），`page.waitForResponse`（`segments-gui.slow.test.ts:68`）。

**假设**（未证实，由排查证实或否定）：CI 上“确认过账”请求加路由切换偶尔略超过 1 s，超出了 `expect.poll` 未经设计的默认期限；页面本身没有错。

## 排查（PR 正文必须给出）

1. **请求时长**：在本地（经 TL 授权的专项运行）与 exact-head Full 上，测出确认过账 POST 从发出到响应的时长，以及响应到 URL 变化的时长。本地可用临时打点（不入库）；CI 上用改后代码中 `waitForResponse` 的结果（`response.request().timing()` 或前后时间戳）输出一行日志。三个文件、每种语言各给一行。
2. **定位工件**：不假定本文件固定在 browser shard 1：分片随权重变化，本项与 FAMA-60 也可能同时改权重。逐个下载各 browser 分片工件，按用例名定位，表中写明实际的分片号、attempt 与工件名。
3. **截图复核**：打开 `costing-posting-process-zh-last.png` 与 trace，确认失败时页面是否已在运行详情页（若工件已过期，写明）。
4. **结论**：假设成立与否；不成立时写出新的原因证据，再选改动。

## 改动（开发按排查结果选择，PR 正文说明理由）

只允许改测试代码。按 D1235：

- **A. 过账后先等响应，再等路由**（三个文件的过账步骤都做）：在 `activate` 之前挂上 `page.waitForResponse`，条件为 `POST` 且 URL 以 `/costing-postings` 结尾；断言状态为 2xx；然后用 `page.waitForURL(/#\/costing-postings\/[0-9a-f-]{36}\?/u)` 或 Playwright 定位器等待替代 `:139`、`:133`、`:116` 的 `expect.poll`。这些等待使用 harness 的动作 / 导航默认期限，不另传期限参数。
- **B. 其他紧跟服务端请求的轮询**（上表“其他”一列）：同样改为“先挂响应等待再触发”，或改用 Playwright 的 `expect(locator).toHaveCount / toContainText` 式等待。逐行列出改与不改及理由；不改的须有本地与 CI 时长证据说明余量。
- **C. 只等本地 UI 的轮询**（`activity :79`、`:83`、`:86`）：核对后若确为纯本地状态，保持不变并写明。

**预先批准的共享 support 改动**：只允许在 `packages/infra/test/support/costing-run-gui.ts`（34 行，三个文件都导入它）**新增**一个导出，例如 `postRun(page, button)`：挂响应等待、按键、断言状态、等路由。`interpretRun`、`reversedQuote` 的签名与行为不变。也可以写在各测试文件里，PR 正文说明选择。

不论选哪种：

- 不加重试，不改 `testTimeout` / `hookTimeout`，不给单条用例传期限参数，不在 `vitest.config.ts` 配 `expect.poll` 的全局期限（D1201 ②）。
- 原用例的每个断言都保留，比较的值不变；URL 正则不变。
- 除上面一个新增导出外，不改共享 support（`business-events-gui.ts`、`keyboard.ts`、`costing-posting-gui.ts`、`textbook-walkthrough.ts` 等）。确需改动时先停下报 PO 与 TL。
- 不新建测试文件；只改权重不算修复。
- 三个文件头注释各追加一行：`// FLAKY-08 (D1235): waits after a server write anchor on its response, not on expect.poll's 1 s default.`

## 验收

| 编号 | 验收标准 | 证据 |
| --- | --- | --- |
| AC1 | 三个文件原有的每个断言仍在，比较的值不变；过账后的 URL 正则不变 | PR 正文“原断言 → 新位置 `path:line`”对照表；diff |
| AC2 | 三个文件的过账步骤都在触发前挂上响应等待并断言 2xx；`git grep -n "expect.poll(() => page.url())" -- packages/infra/test/http/costing-posting*-gui.slow.test.ts` 为 0 行 | 命令原始输出 |
| AC3 | 上表“其他”一列每一行都有处理结论（改 / 不改及理由）；“只等本地 UI”的三行有核对结论 | PR 正文逐行表 |
| AC4 | 排查 1–4 齐全，含确认过账的实测时长 | PR 正文 |
| AC5 | diff 只含三个测试文件与 `costing-run-gui.ts` 的一个新增导出（若放在 support 中）；无迁移；不改产品代码；首屏与全部 chunk ±0 | `git diff --stat`；不改 `packages/web/**`，Bundle 不需另测 |
| AC6 | 请求评审时 exact head 的 CI（含 preflight）与 Full 都已通过（D1223 ④） | 运行链接 |

- 写操作的异步事件行、派生文本上界、金额单位（D1201 ④）：不适用，只改测试。
- 跨页面状态变化的受影响读取（D1223 ③）：不适用，不改命令或读取。
- **关闭**：合并后 main push Full 的 browser 分片连续 30 次这三个文件无失败，TL 在 Sprint 评审时关闭 FLAKY-08 与 #1046（口径同 FLAKY-06、FLAKY-07）。期间复发即重开，先附工件与请求时长再判断。

## 范围外的同类风险

- `git grep -n "expect.poll(() => page.url())" 96da2b2 -- packages/infra/test` 只有本项的 3 行，改后应为 0 行。其他 GUI 测试在服务端写入后用 `expect.poll` 等行数或文字的写法本项不改；开发在 PR 正文附 `git grep -n "expect.poll(" -- packages/infra/test/http/*gui*.slow.test.ts` 的行数（改前改后），供 PO 判断是否需要后续项。

## 可读性

- **热点文件**（路线图 §5 ③，base 行数 > 800）：无。三个测试文件 164–187 行，`costing-run-gui.ts` 34 行。
- **结构**：过账步骤在三个文件里相同，按 ④ 抽一个具名函数（放在 `costing-run-gui.ts`），不要三处各写一遍挂等待、按键、断言、等路由。新函数 ≤ 25 行。
- **注释**：只解释为什么先挂响应等待（1 s 默认不是预算），不留打点代码。
- PR 正文“可读性”一节按路线图 §5 ①–⑥ 逐条写。

## 冲突域

- **专属**：上述三个测试文件；`costing-run-gui.ts` 只新增一个导出。
- **只读**：`textbook-walkthrough.ts`（`costing-posting-process-gui.slow.test.ts:21–27` 只导入 5 个 helper，不调用 `money()`）、`business-events-gui.ts`、`keyboard.ts`。
- 与 FAMA-60（新页面目录、教材共享面、解读登记、`navigation.ts` 一行）**不相交**，可同时派发。权重键只在确需时改本文件自己的键。
- 不碰 `docs/demo/**`、`docs/release/**` 与 Demo 端口。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1235 | FLAKY-08 成本过账 GUI 过账后跳转（TL 预留，PO 设计）：<br>① **口径**：Vitest `expect.poll` 的 1,000 ms 默认不是设计过的预算；GUI 测试中紧跟服务端写入的等待，先在触发前挂上对该请求的响应等待并断言 2xx，再等路由或页面，使用 harness 的动作 / 导航默认期限；<br>② **范围**：三个成本过账 GUI 文件的过账跳转（`process :139`、`posting :133`、`activity :116`），以及各文件中紧跟服务端请求的轮询逐行处理；只等本地 UI 的轮询核对后可不改；<br>③ **不变**：沿用 D1201 ②，不加重试，不放宽超时，不配全局 `expect.poll` 期限；断言与 URL 正则不变；<br>④ **共享 support**：只允许在 `costing-run-gui.ts` 新增一个导出；<br>⑤ **关闭**：合并后 30 次 main Full 无失败再关闭（D1205 ⑥） | 测试可靠性 | 本文；#1046；Full 49640938263 工件；D1201 ②；D1223 ②④；D1227 |
