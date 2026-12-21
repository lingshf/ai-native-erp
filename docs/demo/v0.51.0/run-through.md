# v0.51.0 Demo 运行记录（第 4 次运行通过）

## 1. SHA 角色

| 角色 | SHA |
| --- | --- |
| 应用树（被演示的产品） | `76051f09e0760782f359a50642c670ff2ebedf2b`（RC #1170 合并提交，即 v0.51.0 的 tag 目标；产品终点 #1169 `f11deef9`） |
| 工具树（脚本与 slot 门禁，运行时） | `2fb0502f2339429135bafb86286947fcc8286395`（含 #1175、#1177、#1182 三个脚本修复） |
| 本 PR 的 main 基线 | `09e84a2d`（`docs/demo/v0.51.0/scripts/` 与 `2fb0502f` 相比没有差异：`git diff --stat 2fb0502f 09e84a2d -- docs/demo/v0.51.0` 无输出） |

runner 日志：`runner start head=76051f09…`、`tooling head=2fb0502f…`、`base head=2fb0502f… status=[]`（见 `logs/slot-run-summary.log`）。tag 目标仍是 `76051f09`：它之后的 main 提交（S78 的 MA-34/B30、S79 等）不属本版，Demo 没有演示它们。应用树固定在 `76051f09`，工具树取修复后的 main，所以场景脚本（含 #1182 之前不存在的检查）对着 `76051f09` 的产品运行。

## 2. 授权与端口

- 每次运行均在 Team Leader 授予的规则 16 窗口内进行；QA 的窗口结束后才开始第 4 次运行。
- 演示端口 4412，演示账套是临时账套，位于 `%TEMP%`，运行后删除（`exists=False`）。
- 不连 4173 账套，不碰真实旧账与 `.bak`；4195/4400/4411/4413 未动。
- 正式运行没有设置 `ERP_CAPTURE_SURVEY`，也没有设置 `ERP_CAPTURE_SCENES`；两个变量只用于下面 §3 的排查。
- 本机 4393 部署是本角色的本地部署；仅在 TL 批准下为 slot 门禁暂停（SR-C2 把它计为 1 个 node 进程），结束后用同一构建（`673059c6`）、同一环境变量和同一数据库重启，HTTP 200 已确认。

## 3. 必须披露的迭代（第 1–3 次失败）

三次失败都是**脚本问题**，没有发现产品缺陷；应用树始终是 `76051f09`，没有改过产品代码。三次都在 dry 阶段失败，没有进入 slot 阶段。

| 次 | 窗口（PST） | 结果 | 原因与处理 |
| --- | --- | --- | --- |
| 1 | 09:06–09:23 | dry 失败（场景 131，MA-33，zh-red-1440；已拍 215 张） | “结果表不在视口内”：结果框高 808 px，超出 900 px 视口下缘。`mustBeOnScreen` 对高于视口的表没有办法。修复 #1175（合并 `673059c6`）：对不能完整放进视口的表，把表头滚到视口顶部，只断言表头和第一行数据；放得下的表用 `min(120, 视口高 − 高)` 的边距并整表断言；自测补三种情形 |
| 2 | 09:58–10:15 | dry 失败（同一场景 131；已拍 215 张） | 同样报“不在视口内”。探针显示 `.pp-results-body` 是 DIV 而不是表格，`revealTop` 的 120 px 边距把它落在固定顶栏下方 48 px 之外的位置，页面实际是在窗口上滚动。修复 #1177（合并 `e2f25f40`）：`revealTop` 内部先落位再校验，并增加顶部 2 px 探针，检查元素上沿没有被顶栏遮住 |
| 3 | 10:37–10:40 | dry 失败（场景 24，`quoteInterpret`，zh-red-1440；已拍 24 张） | “报价区被另一个元素遮住（公司下拉）”。打开 ✦ 面板后报价区高 772 px，`revealBottom` 固定留 120 px 下边距，把区域上沿推到 y=8，落在 48 px 的顶栏（`--appbar-h`，`html` 的 `scroll-padding-top`）之下；#1177 的顶部探针正确地发现了它。结论：工具缺陷，不是产品布局问题。修复 #1182（合并 `2fb0502f`）：`bottomRevealMargin` 按可用空间收紧边距；`revealBottom` 从 `scroll-padding-top` 读顶栏高度 |
| 4 | 12:20–13:39 | **通过** | 本记录 |

排查与排雷（均在 TL 授予的窗口内、用临时账套、没有动 4393 的数据）：

- 第 3 次失败后对场景 24 做过一次单场景探针（4412，应用树 `76051f09`），确认上面的原因。
- 因为第 1、2、3 次每次只暴露一个场景，修好 #1182 之前先用新增的 `ERP_CAPTURE_SURVEY=1`（只 dry、失败后继续、写 `survey-failures.json`）对全部场景两种语言各跑一遍，**又找出恰好 3 处同类失败**：FA-38 出租人租赁（zh 1082 px、en 1102 px）、MA-33 产品定价 en（908 px），都是高于视口的非表格结果块。#1182 对高于视口的非表格元素改为断言首个子元素（标题）和第一行数据。
- 随后对场景 24、131、132 两种语言单独重跑 6 张，全部通过。
- 排查模式（survey）没有自测，也不用于正式运行；说明见 `scripts/README.md`。

PR 评审 #1175/#1177/#1182 的要求已落实；#1182 评审的 N1（约 38 个场景整体上移 48 px 后，结果上方的标题是否仍可见）已在最终截图中抽查：场景 24（报价区顶部露出“有效”标签和“AI 解读这张报价”按钮）、131（“成本加成定价”标题）、132 都可见。

## 4. 第 4 次运行

- 窗口：2026-12-21 12:20:45 至 13:39:28（PST），`window end … failed=none`。
- 命令：`pwsh -NoProfile -File <tool>\docs\demo\v0.51.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence> -Port 4412`
- 入口脚本 sha256（`2fb0502f` 的 git 对象字节）：`4f22ee177e0e51609e1f85b8b86f015b716d47b71e71688b7e5ebf342c5fa115`（`logs/window.log`）。
- `window.log` 已打印 `@erp/*` 的解析路径（D1305 ⑤，工具树与应用树各一组）和步骤前正在监听的 node 进程（⑥，只含 PID 与端口，54 个，均为其他会话；4173/4195/4400/4411/4413 中只有 4195 和 4400 有他人的监听，没有动）。

| 步骤 | 退出码 | 结束时间 |
| --- | --- | --- |
| build | 0 | 12:20:54 |
| browser-dry | 0 | 12:59:30 |
| slot-run | 0 | 13:39:28 |
| snapshot-outer | 0 | 13:39:28 |

- 步骤前 node 进程数：80（`logs/node-processes-before.tsv`，只含 PID、PPID 与时间）。
- 门禁快照：`snapshots=40 rows=6630 errors=0 timedOut=false exit=0`（`logs/gate-snapshot.stdout.log`）；slot 步骤 `counted-after=0`。
- preflight（head 与 base）均退出 0，新增键 0、减少键 0。
- 账套收据 sha256：dry `20bef375…8a`，slot `320d9b58…15`（`logs/account-receipt-*.txt`；与 `logs/window.log` 的记录一致）。
- 截图：`shots/` 436 张 PNG + `capture-log.json`（每张记 sha256，已逐张核对：不符 0，`FAILED-*` 0）。dry 阶段同样是 436 张，不提交。436 = 基线 424 + 新场景 130–132b 共 12 张，与假浏览器自测的预期一致；两种语言各 218 张。
- 目录行数 71，场景 110 的计数由页面读出（MA 33、FA 38，合计 71），不是写死的数字。
- 场景 130–132b（MA-32 企业价值评估、MA-33 产品定价、FA-38 出租人租赁及各自的越界/缺字段阻断态）全部在真实浏览器里通过。
- 自测：`capture.selftest.mjs`（见 §6）。

## 5. 已知缺口与未提交项

- 日志中的绝对路径已换成 `<app>`、`<tool>`、`<evidence>`、`%TEMP%`、`<worktrees>`（含正斜杠形式）；`slot-run-summary.log` 去掉了 `excluded pid=` 行（含他人进程的命令行）。
- 未提交：`snapshot.tsv`、`excluded.tsv`、`processes.tsv`、原始 gate-snapshot tsv，以及 dry 阶段截图和 `dry/shots/capture-log.json`。
- 目检由评审负责；演示 AI 为脚本化输出。我只抽查了场景 24、131、132 的桌面截图。
- 个别高于视口的结果块（如 MA-33 / FA-38 的 zh-red-1440）只保证标题和第一行数据在视口内，下半部分在视口外，截图不是整页。
- 原始证据只在本机的运行目录里，仓库中的副本即为可审计版本；`evidence-sha256.txt` 覆盖 `logs/`、`shots/` 与本文件。

## 6. 自测

在 rule-16 窗口内（仅 node，无浏览器、无端口）于 `rc51`（脚本与 2fb0502f 逐字节相同）跑 `node --test docs/demo/v0.51.0/scripts/capture.selftest.mjs`：13:46–14:07 PST，**88 通过 / 0 失败 / 0 跳过**，耗时 1272 s。日志（未提交）sha256 `3a352f5a1f25a9a72921be7f577d01b7d9c34123253e8089bef3eda80d7b866d`。

本 PR 新增的“survey 模式”用例是在该次全量运行启动之后加入的，因此不在上述 88 个之内；单独运行 `--test-name-pattern "survey mode"`：1 通过 / 0 失败。合计 89 个用例，但“89 通过”不是一次连续运行的结果。
