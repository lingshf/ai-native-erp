# v0.40.0 正式 Demo 窗口记录

本文只记录窗口事实，不决定是否打 tag（由 TL 授权）。截图在 [shots/](shots/)，脱敏日志在 [logs/](logs/)，哈希见 [evidence-sha256.txt](evidence-sha256.txt)（每行 `SHA-256<TAB>字节数<TAB>路径`）。

## 1. SHA 角色

| 角色 | SHA |
|---|---|
| 窗口 app 树 | `f1b1593067b923442311cfaca4779d751fe15928`（AI-LEN-02，#921；`git status` 为空；runner 起止 rev 同此值） |
| 工具树（现场 `<tool>` HEAD） | `5c08c8d5a73aa9b81c2afd7d9adbffd57c88a789`（#925，门 2 修正的合并提交；`git status` 为空） |
| 取包 workflow | app 树 run 48854021563；工具树 run 48867335711（`demo-deps-windows.yml`） |
| `window-commands.ps1` | SHA-256 `35aa221b0c39b3553aa685b560db4fb2238be30e0ce4a1c6a4445d0215f20803`（与 `logs/window.log` 的 entry-sha256 一致） |
| `capture-v0.40.0.mjs` / `run-v0.40.0.ps1` | SHA-256 `3ee02fd8ffa8c02dda3eabdeca7a9250f103dcf0bec22e6619e5760562221ff1` / `3270495ce462dc0e160ddb82a8ac83af72536b5f79e80e3742b12c2c4c5c30e3`（原文见 `logs/window-bindings.txt`） |
| tag 目标 | **本文不定**。tag 目标按 D1022③ 在日期 PR 里用实际 squash SHA 比较后确定；TL 授权前不打 tag |

## 2. 授权与端口

TL 批准开窗（端口 5731，app 树 `f1b15930…`，工具树 `5c08c8d5`），前提是 5ec013bf 核验门 2 原件通过，核验通过后又明确“按现状开窗，不补跑预演 4”。4173 与 4392 未被连接。开窗前 `gate-snapshot -Once`（`logs/window-pre-snapshot.tsv`）：无 node 进程，4173 与 5731 均无监听。窗口内我没有启动任何 node 进程。

## 3. 开窗前

- 门 2 真 Chrome 预演（端口 5731，app 树 `f1b15930…`）：预演 1、2 因脚本缺陷失败（场景 65 的“会计原理”段误匹配 repayment；MA-20 英文“reorder point is 80.”被后断言拒绝），修在 #925；预演 3 的采集进程退出码 0（日志里的 `capture exit 0`，**不是 runner 顶层 exit 回执**），`capture done shots=140`（`logs/gate2-rehearsal3.log`，收据 `logs/gate2-rehearsal3-account-receipt.txt`，清场 `logs/gate2-rehearsal3-cleanup-evidence.txt`）。替身演练在工具树 `5c08c8d5`、端口 5732：REHEARSAL PASSED（`logs/stub-rehearsal-console.log`）。
- **已知缺口（TL 已处置为不补）**：预演 3 与替身演练的原件里没有运行时绑定记录（启动命令、app/tool SHA、脚本哈希同时记录）和顶层 exit 回执；我只在运行后记了 `exit=0` 和同一工作区的脚本哈希。blob 一致（#925 head 与 squash 的 capture blob 相同）不等于运行时已绑定。窗口里这些绑定已当场记录（`logs/window-bindings.txt`）。
- **已知缺口**：窗口前 `gate-snapshot -Once` 没有独立的 `exit=0` 回执文件（模板第 23 条）。证据只有 TSV 本身（`logs/window-pre-snapshot.tsv`）和命令行当时的 `gate-snapshot done snapshots=1 rows=3 errors=0 timedOut=false exit=0` 输出，后者未落盘。
- 窗口前新建 `demo40w-app` 在 `f1b15930` 与 `demo40w-tool` 在 `5c08c8d5`，各跑一次 `fetch-deps`，均 exit 0 且 `git status` 为空。

## 4. 窗口命令与结果

| 步骤 | exit | 完成时间（PST，-08:00） | `.exit` SHA-256 |
|---|---|---|---|
| build | 0 | 12:22:33 | `0d73a7c0ec117dbe665b80aa35444176064a109e05af3088e82bb87fa92a74f6` |
| browser-dry | 0 | 12:34:15 | `8f2033a70b5fa3babe394b1054a66b1f7be46863d0b9bb142a1699dae743afe3` |
| slot-run | 0 | 12:47:07 | `922d3715cc20ed512f791eb09ed2b90f896dfaebe5475dd9a259e43b00b8f8e6` |
| snapshot-outer | 0 | 12:47:07 | `e7eefea083b5d9ee03a854140023452db07ffc0f3b3464440b45891d964d9b10` |
| snapshot loop | 0 | 20:22:34Z–20:47:07Z | 单行回执 `logs/snapshot-loop.exit.txt`（原件 `snapshot.tsv.exit`，SHA-256 `b74060251d5560788d35fba186a1480cafcbb05c8aded610a4b59ecc0736c3af`），记录采样 TSV 143 行、SHA-256 `0efe9b76e08c528b9fdd0ef7d5bb264b6c04ff1b4070f4ecc07f1e12a75d2a6d` |

窗口 12:22:27–12:47:07 PST，一次通过，`failed=none`。入口命令（原文见 `logs/window-bindings.txt`）：

```
pwsh -NoProfile -File <tool>\docs\demo\v0.40.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence>\window\out -Port 5731
```

slot-run 摘要（`logs/slot-run-summary.log`）：`demo-v0.40.0 exit=0 counted-after=0`，`runner done head=f1b15930… status=[]`；gate snapshot 13 次，errors=0；slot 阶段预检 6 次 counted=0。

回执（各 10 行，原件字节，不含路径）：

| 回执 | 路径 | SHA-256 |
|---|---|---|
| 正式 | `logs/account-receipt-formal.txt` | `c159834129b737920e92228b9c0010cd6cb2be8e1e98cdeac26baa6013d1aa25` |
| 浏览器干跑 | `logs/account-receipt-dry.txt` | `b83691541bc627b4acb5611a2892a3b933386c29b6c0f3942f8b1e4e2b5bdaac` |

原 `slot-summary.log` 含 40 条 `excluded` 判定：SR-X1=2、SR-X2=32、SR-X3=4、SR-X5=1、SR-X6=1。归档副本删去 39 条系统/外部明细行（含本机进程命令行），保留 SR-X6 的脱敏转录（`logs/slot-run-summary.log`）：pid 45112、`cmd.exe`、父进程 44312，是主机上与本仓库无关的 Azure CLI 登录辅助进程，未触碰。

## 5. 清场的独立核对

`window-commands.ps1` 窗后复查（`logs/window-cleanup-evidence.txt`）：dry 与 slot 收据各 10 行、与 runner 自己的清场证据绑定（`runner evidence bound=True`）、两个账套目录 `exists=False`、5731 `listening=False`。

## 6. 场景

65 个场景，每轮 140 张；dry 与 slot 各 140 张，`shots/` 收 slot 阶段的 140 张（脚本 `capture-log.json` 不入库）。新增场景 59–65：59 FA-23（含过期提示 59b）、60 MA-19（有借款）、61 FA-24、62 MA-20、63 FA-25、64 FA-9、65 MA-19（无借款）。其中 64 直接进目标 URL，**是深链接，不作导航路径证据**。每张均带 ✦ 演示 AI 标记。

## 7. QA 与偏差

- 独立产物 QA（5ec013bf）：**PASS**（正式窗口采集、场景 59–65 与清场）。脚本 SHA 与工具树匹配，四步 exit=0；两轮各 140 张 PNG（CRC 通过），每轮 16 张覆盖 59–65/59b，双语答案一致；人工抽看 62、64、65；两账套清场已核实；窗口内快照 TSV 含表头 143 行、25 次采样，哈希匹配，5731 监听 PID 对应两轮 runner，4173 无监听。
- 本次 Demo 的 ✦ 输出均为脚本化演示数据，不代表真实模型输出。
- 未入库（含本机进程信息或体积大，仅留在仓库外的本地证据目录 `<evidence>\window\out\`）：`snapshot.tsv`（143 行，SHA-256 见上）、`slot\excluded.tsv`、`slot\processes.tsv`、`slot\gate-snapshot-*.tsv`、`slot\slot-summary.log` 原件、`slot\build.log`、`dry\` 与 `slot\` 下的其余日志。除上列哈希外未逐个记哈希。
- `evidence-sha256.txt` 的哈希按 Git blob 的实际字节计算。`logs/` 下 8 个文本副本（`*-cleanup-evidence.txt`、`runner-formal-*-rev.txt`、`window-bindings.txt`、`window-evidence-index.txt`）原为 CRLF，入库时被 git 规范为 LF，故其哈希与 `logs/window-evidence-index.txt` 里的原件哈希不同；另有 7 个 `.log` 副本保持 CRLF；回执与 `.exit` 为字节原件。
