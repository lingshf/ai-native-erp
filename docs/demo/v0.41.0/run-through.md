# v0.41.0 Demo 窗口 run-through（证据）

> 本页记录 2026-12-12 正式 Demo 窗口的运行绑定、结果与已知缺口。**不是 tag 或发布记录**：tag 与 Release 须用户授权，tag 目标由日期 PR 按 D1022③ 决定，此处不定。✦ 输出均为脚本化演示数据。

## 1 SHA 角色

| 角色 | 提交 |
|---|---|
| 应用树（被演示） | `2c00d53d2d3d528a68aac2d7ed21fa996d796c4f` |
| 工具树（Demo 脚本） | `4cd89511ceb7e9b9c219b877255936edb530b95a`（#944 合并提交） |
| 工具树依赖产物 | 工作流运行 49039992852；应用树复用 48949946115 |

两棵树运行前 `git status --porcelain` 均为空（`logs/window-bindings.txt`）。**运行后的树洁净度未留证据**（未记录）。

## 2 授权与端口

协调者在 #939/#942/#943/#944 合并后逐次授权门 2 重跑，并预先批准：门 2 通过后立即开窗口。端口 5347（随机，非 4173）。窗口 15:59:39–16:26:06（PST，2026-12-12）。

## 3 窗口前

- `gate-snapshot -Once` exit 0，无 node 进程，5347 与 4173 均未监听。快照内容存于 `logs/window-pre-snapshot.tsv`。**缺口**：该次 exit 仅在控制台看到，未单独存成文件。
- 预演 1、3、4 因场景 67 脚本缺陷失败；预演 2 未到场景 67，失败于场景 55b 超时（伴随环境时钟跳变）。均非产品缺陷，修正见 `scripts/README.md`。预演 5（端口 5641，同两棵树）通过：exit 0、152 张、`failed=none`，回执 sha256 `11e3ba9df2babd2ffe215195ef8d8a6338ab8eabcd77263b0ffb7cb0ec81d87f`。

## 4 命令与结果

命令（`window-bindings.txt`）：`pwsh -NoProfile -File <tool>\docs\demo\v0.41.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence>\window\out -Port 5347`

脚本 sha256（按提交 blob 字节）：capture `4b322f0be0e346456effa641fc42f5e52a1f4ab011ed76a72f49f3f3e65798cb`；run `637c47856241c42a7f313dd62521cf9da471696f8d28e841820e594b40846522`；window-commands `09a47b5ac95e40dccd63c07634930bcbf7b765ce7ded11f50e73b30f489a8b07`。

| 步骤 | 时间（PST） | exit | `.exit` sha256 |
|---|---|---|---|
| build | 15:59:44 | 0 | `d2d83880de6a412eab16a5220695189b202b737ddc43681f878f2f227da9879a` |
| browser-dry | 16:12:21 | 0 | `c7f3590cf07bdeabea0a0b4b074792796ac6ad1391fbcf45fc3cb9e7fe41a64c` |
| slot-run | 16:26:06 | 0 | `ffe813a24ca10ec3e0928a9210abb02410e9876f761aa383676936c157ac3f89` |
| snapshot-outer | 16:26:06 | 0 | `b60c1d3550350cd8fad5bb454940bddab17ade6f53fbc2fec881d96b753c8776` |

- 快照循环：`snapshot-loop.exit.txt`，exit 0，155 行，原始 `snapshot.tsv` sha256 `12f7cdd236e5f256949d1ce3a4754981e3a7a90d3c91d475d7a2d7b644af6d47`（未提交）。
- 回执（各 10 行，原始字节 sha256）：dry `fc16aefe694f85b292820b58c1372107fd131594fcdc15842da1ef3bca9a9aa3`，正式 `f1e1b5c066b11468b71ae172f6fd53b3562f2cf43694633dc4986836d09c32f3`；两者 `exists=False`，5347 未监听。
- dry 与正式各记录 152 张截图（70 个场景：150 张基础图加场景 28 的 2 张 `-scrolled`）。`shots/` 为正式阶段 152 张 PNG。

## 5 清理核对

`logs/window-cleanup-evidence.txt`（原 sha256 `c5c903d9c1159bac1b7ab9f24ac7de3051cc5aa04ce6bc1474578cbfd9c3f544`，路径已脱敏，提交后字节不同）。账套已删除，端口空闲。

## 6 场景 66–70

| 场景 | 内容 |
|---|---|
| 66 / 66b | MA-21 高低点页：样例解读（b 2.1000、a 6300.00、预测 6500 处 y0=19950.00）；66b 把预测改为 8000，旧解读标陈旧 |
| 67 | 并列情形：先打开并发送 ✦，再把第 1 期业务量改为 7,000，与第 4 期并列；说明点名第 1、4 期，无高低点表，面板内保留“演示 AI”徽标 |
| 68 | `/trade` 条款行 N10W（仅整笔结算）的 ✦ 解读 |
| 69 | 面板打开时其他行 ✦ 被阻止；Esc 后焦点回到 N10W 的 ✦（无答案交互） |
| 70 | FA-8 三个 COGS 单元格与解读；答案长度 543 / 1085 字符 |

场景 64 为深链，不作导航证据。

## 7 QA 与偏差

- QA（`5ec013bf`）视觉 PASS：中文/红、英文/绿共 12 帧（66/66b/67/68/69/70）；dry 与 slot 各 152 张均带徽标；两份回执哈希独立吻合。协调者裁定本次 Demo 通过。
- **已知缺口（不是通过）— 模板 27(c)**：场景 66b 的回调（`capture-v0.41.0.mjs` 2061–2066 行）滚动到高低点表，但未断言其在屏。实际帧经目检合格，但目检不等于要求的断言。后续修复：先在 `shoot` 前展示，再在观察回调里 `mustBeOnScreen(points)`；已由设计登记 Backlog。
- **措辞更正**：#944 的 squash 标题写“scene 67 has no demo-AI badge by design”已过时。实际代码保留徽标（场景 67 先打开 ✦，徽标在面板内），TL 已裁定不允许徽标豁免。
- 外来进程：窗口开始时无；运行中被排除的外来进程明细（含命令行）不入库，SR-X6 一行中的路径与参数已脱敏；`slot-run-summary.log` 原有 40 行 excluded（SR-X1 2、SR-X2 32、SR-X3 4、SR-X5 1、SR-X6 1）已删，仅保留 SR-X6 一行。
- 未提交：`snapshot.tsv`、`excluded`/`processes` 明细、`capture-log.json`、原始 `slot-summary.log`。文本日志已脱敏（`<app>`、`<tool>`、`<evidence>`、`%TEMP%`），哈希见 `evidence-sha256.txt`（按提交字节）。
- tag 目标未定（D1022③ 在日期 PR 决定）。v0.40.0 与 v0.41.0 均未打 tag。
