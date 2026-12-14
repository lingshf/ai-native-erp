# v0.42.0 Demo 窗口 run-through（证据）

> 本页记录 2026-12-12 正式 Demo 窗口（第二次尝试）的运行绑定、结果与已知缺口。**不是 tag 或发布记录**：tag 与 Release 须用户授权，tag 目标由日期 PR 按 D1022③ 决定，此处不定。✦ 输出均为脚本化演示数据。

## 1 SHA 角色

| 角色 | 提交 |
|---|---|
| 应用树（被演示，D1187） | `365fa19035daae7f0424c12995aa5be2468e7d00` |
| 工具树（Demo 脚本） | `c3c3a0b61eac079ffad996ed7bb17be0ca4061d2`（#965 合并提交） |
| 工具树依赖产物 | 工作流运行 49066359313（`demo-deps-windows.yml`） |

运行前后应用树 HEAD 均为 `365fa19…`，运行后 `status=[]`（`logs/runner-formal-start-rev.txt`、`runner-formal-end-rev.txt`、`slot-run-summary.log` 的 `runner done` 行）。这补上了 v0.41.0 缺的“运行后树洁净度”证据。

## 2 授权与端口

协调者在 #957/#960/#965 逐次合并后授权门 2 重跑，并预先批准：门 2 通过后立即开正式窗口。端口 6870（随机，非 4173、4392）。窗口 21:13:17–21:42:16（PST，2026-12-12）。

## 3 门 1 与门 2 预演

- 门 1（工具树 `c3c3a0b`）：capture 自测 76/76；screen 与 shoot-guard 自测 exit 0；桩环境演练通过。
- **window-commands 自测不稳（已知缺口）**：重负载之后紧接着运行时，该自测多次出现 2–3 个用例失败，每次失败的用例不同；空闲时重跑 20/20 通过。判断为负载下的计时型不稳，未做根因修复，窗口前后均未改该脚本。
- 门 2 预演（端口 5380）通过：170 张 PNG 加 `capture-log.json`，含 74a、74b、74c、74d；清场核对通过。

门 2 在真 Chrome 下先后暴露三个替身（fake）未建模的问题，均已前向修复（脚本修正，不涉产品代码）：

| PR | 合并提交 | 发现 | 修复 |
|---|---|---|---|
| #957 | `44d72c3` | 场景 74 的答案渲染在 50 行表格下方，第 26 年行与答案不能同框 | 新增 74a 答案帧 |
| #960 | `eadbe8c` | `prepare.mjs` 从工具树引入产品代码，工具树已含 #955 迁移而应用树没有，`SCHEMA_MISMATCH` | 改为从当前工作目录（应用树）加载 |
| #965 | `c3c3a0b` | 场景 72（MA-22）真实答案为“W = -10.00, S = 690.00”，`MINUS` 正则不接受数字后接逗号 | 前瞻改为 `(?!\d|,\d|\.\d)`，替身的负值答案同步改为逗号形式 |

## 4 窗口命令与结果

命令：`pwsh -NoProfile -File <tool>\docs\demo\v0.42.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence> -Port 6870`

脚本 sha256（按提交 blob 字节）：capture `666b043e4df8e970349ee4c8151603614582896da7e0975cda1f253f49a485bb`；run `a81ae9ba850fcff8e1558f21a14a7ffac88e54b6e31d32d76f441f1f4a00e739`；window-commands `4dcac89c1baa83a65ff1dd41eb40e5047848508ac8923736ca7ab04aa11959ef`（与窗口日志 `entry-sha256` 一致）。

| 步骤 | 时间（PST） | exit |
|---|---|---|
| build | 21:13:20 | 0 |
| browser-dry | 21:27:35 | 0 |
| slot-run | 21:42:16 | 0 |
| snapshot-outer | 21:42:16 | 0 |

窗口结尾 `failed=none`（`logs/window.log`）。各 `.exit` 文件在 `logs/`。

- 快照循环：`logs/snapshot-loop.exit.txt`，exit 0，297 行，原始 `snapshot.tsv` sha256 `80f0146bd74f1c0ec0e62e786d34c450ed641e71ad4c1af2bb62d72c6cc506a1`（未提交）。
- slot 阶段的 gate-snapshot 输出在 `logs/gate-snapshot.stdout.log`：`snapshots=15 rows=84 errors=0 timedOut=false exit=0`；窗口前的 `-Once` 快照无外来 Node，6870 与 4173 均未监听。
- 回执（各 10 行，原始字节 sha256）：dry `e2cd9ad011c9a76a630777bdfcf0d28059dbd2dc81f72111a77adcc4ba6fb191`，正式 `15b24454296dd5224ea472354eff4479270bb8025fa59d818f5ceb6c9ce9cef9`；两个账套均 `exists=False`，端口 6870 未监听（`logs/window-cleanup-evidence.txt`）。
- **截图张数**：真 Chrome 正式阶段 **170 张 PNG 加 1 个 `capture-log.json`**（`shots/`）。替身（fake）记录 168 张，差的 2 张是仅英文的 74c、74d。上一次（v0.41.0）为 152 张。

## 5 被中止的第一次窗口尝试（须披露）

第一次正式尝试（端口 6369，20:55:30 开始）在 slot-run 起点因外来进程中止：`ABORT: external counted process during demo-v0.42.0 (counted=4)`，exit 2，21:11:47 结束，`failed=slot-run`（`logs/aborted-attempt-window.log`）。

- 原因：FA-28 开发会话在 21:11:39 启动了一个与本窗口无关的 `node.exe`。build 与 browser-dry 均已通过（exit 0），slot 账套从未创建（slot 回执缺失属预期）；dry 账套已删除，端口 6369 空闲。
- 处理：协调者要求其他会话约 30 分钟内不运行 Node、vitest、构建与 Chrome；重新快照确认无外来 Node 后，用新端口 6870 与新输出目录重跑，即第 4 节的窗口。
- 被中止尝试的产物不作为证据，仅作披露；其 dry 回执 sha256 为 `a39001c474fb97456b719fb035f13331105d9d04f3d12c481fa9ca287c14eb1b`。

## 6 场景 01、71–75（含 74a–74d）

新增场景见 [README.md](README.md)。观察点：

| 场景 | 内容 |
|---|---|
| 72 | MA-22：中英文均显示 W −10.00、无保本点，最大利润 −147,000.00，对比目标 49,000.00 |
| 74 / 74b | FA-26 折旧表：年份标签与合计（第 26 年毛额 −0.01，净折旧非负，合计相等） |
| 74a | 答案帧（答案在 50 行表格下方，故单独成帧） |
| 74c / 74d | 仅英文：表格右侧各列；年份标签在屏外，须与 74、74b 配对阅读，**不能声称某一张英文截图同时显示全部列** |

## 7 QA 与偏差

- QA（`5ec013bf`）对 10 个指定文件做目检抽查 **PASS**（72、74a、74、74b 中英文，加英文 74c、74d），无需重拍；另核对 170 张 PNG、dry/slot exit 0 与端口 6870 的清理记录。**这是抽查，不是对全部 170 张的视觉验收。**
- **已知缺口**：
  - 演示 AI 为脚本化输出，不代表真实模型质量。
  - 计算器页为纯浏览器端，无服务端持久化的演示。
  - 新页面的独立产品 QA 另行进行，不在本窗口证据之内。
  - v0.41.0 的 gate-snapshot exit 当时未存成文件；本次 slot 阶段的结束行已留存，但窗口前单独一次 `-Once` 的 exit 码仍未存成 `.exit` 文件。
  - 场景 66b 的模板 27(c) 缺口只在 v0.42.0 脚本中修复，v0.41.0 的证据不变。
  - 三个替身未建模的问题只在真 Chrome 下发现（见第 3 节），说明替身不能替代门 2。
  - window-commands 自测的负载下不稳（第 3 节）。
  - 第一次窗口尝试中止（第 5 节）。
- 外来进程：本窗口 slot 阶段被排除的外来进程共 40 条（SR-X1 2、SR-X2 32、SR-X3 4、SR-X5 1、SR-X6 1），明细含命令行与路径，不入库，`slot-run-summary.log` 中已删除；slot 阶段最后一次计数为 counted-after=0，`step demo-v0.42.0 exit=0`。
- 未提交：`snapshot.tsv`、`excluded`/`processes` 明细、原始 `slot-summary.log`。文本日志已脱敏（`<app>`、`<tool>`、`<evidence>`、`%TEMP%`），哈希见 `evidence-sha256.txt`（按提交字节）。
- tag 目标未定（D1022③ 在日期 PR 决定）。v0.40.0、v0.41.0、v0.42.0 均未打 tag。
