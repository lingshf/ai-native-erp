# PROC-10 R3 共用对话框模块

- Sprint：S35（[计划](S35.md#proc-10-r3-共用对话框模块)）　依赖：S35 计划（[#504](https://github.com/lingshf/ai-native-erp/pull/504)，已合并为 `1fb06d3`）　基于 main `1fb06d3`　建议分支：`proc-10-r3-dialogs`
- 冲突域（逐个列文件，不加迁移）：
  - 新增：
    - `scripts/r3/dialogs.mjs`：对话框模块（新目录 `scripts/r3/`）；
    - `packages/infra/test/tooling/r3-dialogs.test.ts`：真实 Chrome 的五种情形。
  - 共享单文件：`scripts/test-shard-weights.json`（登记新测试文件）。与 TORD-09 共用，**本任务先合并**（[S35 泳道](S35.md#泳道按冲突域)）。
  - 受影响的 e2e 断言：无。本任务不改任何产品代码或已有测试；检索 `git grep -n "scripts/r3" -- .` 在 `1fb06d3` 上只命中设计文档。
  - 受影响的文档：无同 PR 修改。`design/tasks/TEMPLATE.md` 的 R3 条款由 PROC-09 在本任务合并后按本模块路径写（S35 串行点）。
  - **不涉及**：产品代码（`packages/core`、`packages/infra/src`、`packages/web`）、迁移、已有 Demo 与证据脚本（`docs/demo/**`、`design/tasks/*-evidence/**`，D678 不回改）、工作流文件。
- 类型：工具（取证）
- 优先级：P1（S34 回顾行动“R3 对话框规范”，D678；TORD-09 的 R3 依赖它）

## 现状（main `1fb06d3`）

- 每个 R3 脚本各自处理对话框，做法不一：
  - INV-07 的脚本在新页面上挂一个全局 `page.on("dialog", (d) => d.dismiss())`（`design/tasks/INV-07-evidence/capture-inv07.mjs:68`），意外的对话框被静默关掉，不会让脚本失败。
  - 同一脚本在需要接受离开确认的那一步，先 `removeAllListeners("dialog")`，再挂记录并接受的监听器，最后断言恰好 1 次（同文件 `:166-184`）。注释写明“监听器存在时，Enter 会停住直到处理器运行，所以要在按键前注册”（`:166`），即 D669 的互锁情形。
- #500 的 R3 中原生 hash 链接让离开确认弹了两次（S34 回顾，D669、D678）。
- `scripts/` 下目前没有 `r3/` 目录（`git ls-files scripts/r3` 无输出）。
- 运行环境：
  - infra 项目包含 `packages/infra/**/*.test.ts`，排除 `*gui*.slow.test.ts` 等浏览器文件（`vitest.config.ts:12,128-136`）；用例与 hook 超时都是 15 s（`vitest.config.ts:109-110`）。
  - PR `verify` 在 `ubuntu-latest` 上用 `chromium.launch({ channel: "chrome", headless: true })` 做冒烟（`.github/workflows/ci.yml:30-45`），并按 `--changed origin/<base>` 选测（`ci.yml:63-73`），新文件会被选中。
  - main Full 的 unit 格运行 `--project=!infra-browser`（`full.yml:96`），包含 infra 项目；Full 环境设 `ERP_E2E_BROWSER_CHANNEL=chrome`（`full.yml:31`），`verify` 不设。所以本测试显式写 `channel: "chrome"`，不读环境变量。
  - Playwright 版本 1.58.2（`package.json:42`）。
- 测试引用 `scripts/` 下模块有先例：`packages/infra/test/tooling/boundaries.test.ts:9`。tooling 测试的分片权重登记在 `scripts/test-shard-weights.json:64-67`。

## 设计决定（产品负责人）

1. **路径与形态**：`scripts/r3/dialogs.mjs`，普通 ES 模块加 JSDoc（与 `scripts/check-boundaries.mjs` 等相同，不进 `tsconfig.json` 的 `include`，不做类型检查）。
2. **接口**（名称可调，语义不变）：
   - `watchDialogs(page, options?)`：在任何操作之前，在页面上注册**唯一**的 `dialog` 监听器，返回一个 watcher。调用时如已有其他 `dialog` 监听器，抛错（防止与旧的全局 dismiss 混用）。
   - `watcher.step(name, action, expected, options?)`：执行一步。`action` 是一个返回 Promise 的函数（点击、按键、导航）；`expected` 是期待的对话框数组，每项 `{ type, respond, message? }`，`type` 为 `"alert" | "confirm" | "prompt" | "beforeunload"`，`respond` 为 `"accept" | "dismiss"`，`message` 为字符串或正则（可省）。`expected` 为空数组表示这一步不应弹任何对话框。返回这一步记录到的对话框 `{ type, message, response }` 列表。
   - `watcher.close()`：移除监听器；步与步之间若记录到对话框，抛错并带出文字。
3. **监听器只做三件事**：记录、按期待接受或拒绝、把失败交给当前步。它不 `await` 键盘、鼠标或页面操作（D669），对 `dialog.accept()` / `dialog.dismiss()` 只发出不阻塞后续对话框。
4. **意外对话框**：不在期待内的对话框（无步进行中、超出期待个数、类型或文字不符）一律 `dismiss`，并让当前步**立即**以失败结束，错误含步名、对话框类型与文字；无步进行中时，由下一次 `step()` 或 `close()` 抛出。
5. **超时与静置**：
   - `timeoutMs`：一步内等待期待的对话框到齐的上限，默认 **5000 ms**（具名常量 `DEFAULT_DIALOG_TIMEOUT_MS`）。超时报“步名：期待 N、实际 M”并失败。`action` 本身也受同一上限，不会因页面卡住而一直等。
   - `settleMs`：到齐后再等一小段时间，捕捉多出来的对话框（#500 的“弹两次”），默认 **500 ms**（`DEFAULT_DIALOG_SETTLE_MS`）。期待为 0 个时，也等这段时间再判定。
   - 两个默认值都可由 `watchDialogs` 或 `step` 的参数覆盖。理由：本仓库 R3 的页面操作等待上限是数秒量级（INV-07 的 `WAIT_MS`），对话框在用户操作后同步弹出，5 s 足够宽松；500 ms 覆盖第二个对话框在第一个被接受后的下一轮事件循环中弹出的情形。
6. **用户可见变化**：无（只新增取证工具与测试）。

## 导航与历史

不适用：不改产品代码中的导航或历史。模块只观察测试页面上的对话框。

## 范围

1. 新增 `scripts/r3/dialogs.mjs`，实现设计决定 2–5，文件头注释写一段用法示例（含 `step(..., [{ type: "confirm", respond: "accept" }])`）。
2. 新增 `packages/infra/test/tooling/r3-dialogs.test.ts`：五种情形，见验收 4。
3. 登记分片权重。

## 入口参数与异常

| 输入 | 处理 |
| --- | --- |
| `expected[i].type` 不在四种之内、`respond` 不是 `accept` / `dismiss` | `step` 在执行 `action` 之前抛 `TypeError`，含步名与非法值 |
| `timeoutMs`、`settleMs` 不是正整数 | 同上，抛 `TypeError` |
| 页面已有 `dialog` 监听器 | `watchDialogs` 抛错（决定 2） |
| 上一步尚未结束又调用 `step` | 抛错，不并行执行两步 |
| `action` 抛错 | 这一步失败，原错误作为 `cause`；已弹出的对话框照常按期待或意外处理 |

## 不在范围

- 回改已有 Demo、证据脚本（D678）。
- 截图、Tab 导航、HTTP 错误收集等其他 R3 辅助函数。
- 在本机为取证启动浏览器（证据取自 CI，见证据要求）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 模块位于 `scripts/r3/dialogs.mjs`，导出 `watchDialogs`、`DEFAULT_DIALOG_TIMEOUT_MS`（5000）、`DEFAULT_DIALOG_SETTLE_MS`（500） | 单元 | Linux CI（PR verify） | 新增 `r3-dialogs.test.ts`：`exports the watcher and its defaults` |
| 2 | 意外对话框让当前步立即失败，错误含对话框文字；不默认关掉了事（被 `dismiss` 之后仍失败） | 真实 Chrome | Linux CI | 情形 c |
| 3 | 监听器不 `await` 键盘或页面操作：用键盘 Enter 触发 `confirm` 的一步能在上限内完成，不互锁 | 真实 Chrome | Linux CI | 情形 a 用 `page.keyboard.press("Enter")` 触发 |
| 4 | 五种情形，每种一个用例，同一个浏览器（`beforeAll` 启动一次）：a 接受（`confirm` 返回 `true`，页面据此写出结果）；b 拒绝（返回 `false`）；c 意外对话框（期待 0 个，页面弹 `alert("unexpected-…")`）→ 失败，错误含该文字；d 期待 1 次实际 2 次（页面连续两次 `confirm`，模拟 #500）→ 失败，错误含“期待 1、实际 2”；e 期待 1 次但不弹（`timeoutMs: 1000`）→ 失败，错误含“期待 1、实际 0”，且从调用到失败的耗时 < 2000 ms | 真实 Chrome | Linux CI | `r3-dialogs.test.ts`：`accepts an expected confirm`、`dismisses an expected confirm`、`fails on an unexpected dialog`、`fails when a step asks twice`、`times out when an expected dialog never opens` |
| 5 | 浏览器：`chromium.launch({ channel: "chrome", headless: true })`，页面用 `page.setContent` 构造，不启动应用、不建账套；整个文件在 vitest 默认 15 s 用例与 hook 超时内通过（`vitest.config.ts:109-110`），不改超时配置 | 真实 Chrome | Linux CI | 同上；`verify` 日志中的文件耗时 |
| 6 | 入口参数异常按上表抛 `TypeError` 或错误 | 单元 | Linux CI | `rejects invalid expectations before acting` |
| 7 | 普通测试：文件名不含 `.slow.`，在 PR `verify`（`CI_TEST_LAYER=pr`）与 main Full 的 unit 格中都运行 | CI 日志 | Linux CI | PR verify 运行；合并后 Full unit 格 |
| 8 | 范围：`git diff --stat origin/main` 只含冲突域所列三个文件 | `git diff` | — | PR 正文 |

## 性能考虑

- **规模 / 热点**：一个浏览器、五个空白页面，无数据库。
- **读写路径、索引、分页、事务**：不适用。
- **前端开销**：不适用，不进产品包。
- **预算与验证方式**：不设新预算；约束为验收 5（文件在默认超时内）。PR 附 `verify` 日志中本文件的耗时行；分片权重按实测耗时登记（`scripts/ci.ts weights-check` 守卫）。

## 可读性

- **热点文件**（路线图 §5 ③）：无。`scripts/test-shard-weights.json` 在 `1fb06d3` 上不足 800 行，只加一行。
- **结构要求**（② ④ ⑤）：
  - 模块内把“监听器回调”“一步的等待与静置”“比对期待与实际”“格式化失败信息”写成各自的具名函数，`step` 只编排它们；监听器回调不内联在 `watchDialogs` 里。
  - 两个默认值与测试中的 1000 ms、2000 ms 都是具名常量；测试中的常量注明与决定 5 的关系。
  - 五个用例共用一个“构造页面 + 触发”辅助函数（④ 第三次出现即抽取），每个用例只写期待与断言。
- **搬移类任务**：不适用。
- **验收**：PR 正文“可读性”一节按路线图 §5 ①–⑥ 填写。

## 设计阶段质量项

- **UI**：not_applicable。只新增取证工具，不改界面。
- **功能边界**：applicable。模块只负责对话框；截图、导航等留在各 R3 脚本；失败一律抛出，由调用方脚本以非零码结束。
- **性能计划**：applicable，见“性能考虑”。
- **类型**：`.mjs` + JSDoc（决定 1）；测试为 TS。

## 证据要求

| 验收 | 证据类型 | 命令或产物 | 取证位置 | 核对人 |
| --- | --- | --- | --- | --- |
| 1–7 | vitest + 真实 Chrome | PR `verify` 的 “Affected tests” 步骤中本文件 7 个用例通过的日志行，附 run 链接 | Linux CI（PR verify） | QA |
| 7 | CI 日志 | 合并后 main Full unit 格中本文件通过的行 | Linux CI（main Full） | TL（PR 评论记录） |
| 8 | diff | `git diff --stat origin/main` | PR 正文 | Reviewer |

- 开发者**不在本机为取证启动浏览器**；本机运行本文件只能在没有 D442 时段时（[S35 本机运行与 D442 时段](S35.md#泳道按冲突域)）。
- 测试满载耗时：附 `verify` 日志中本文件的汇总行原文。
- **失败证据**：PR 附一次情形 d 的失败输出原文（即用例中被断言的那条错误信息），证明报错文字可读。
- **合并后检查**：main Full unit 格通过；PROC-09 随后按本模块路径补模板条款。

## 设计自查

- [x] 1 事实有来源（见“现状”，否定断言附检索命令）
- [x] 2 进行中的 PR：无
- [x] 3 依赖与泳道一致（本任务先于 TORD-09 合并）
- [x] 4 不新增 CSS
- [x] 5 转述保留限定语（S35 第 4–6 条的“上限由调用方传入、有默认值”“≤ 2 s”）
- [x] 6 共享单文件已列入泳道
- [x] 7 入口参数异常已列
- [x] 8 无旧口径需改
- [x] 9 导航与历史：不适用，已说明
- [x] 10 不截图
- [x] 11 无“等价 / 字节”证明
- [x] 12 受影响的 e2e 断言：无，附检索命令
- [x] 13 热点文件：无
- [x] 14 检索命令已在 `1fb06d3` 上实跑
- [x] 15 无门禁类验收
- [x] 16 满载耗时要求已写
- [x] 17 不进产品包，首屏不变
- [x] 18 四项质量项已填
- [x] 19 每条验收写了证据类型与平台
- [x] 20 合并后检查已列
- [x] 21 PR 正文附“断言 → 来源”（本任务书 PR 附）
- [x] 22 不钉版本
- [x] 23 证据计划逐条写明
- [x] 24 无跨文件文档验收
