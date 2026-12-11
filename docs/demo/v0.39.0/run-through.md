# v0.39.0 正式 Demo 窗口记录

本文只记录窗口事实，不决定是否打 tag（由 TL 授权）。截图在 [shots/](shots/)，脱敏日志在 [logs/](logs/)，哈希见 [evidence-sha256.txt](evidence-sha256.txt)（每行 `SHA-256<TAB>字节数<TAB>路径`）。

## 1. SHA 角色

| 角色 | SHA |
|---|---|
| 窗口 app 树 | `107c7b8a5a03363c26ebc8a2fa8159974a7a1f9e`（#875，v0.39.0 RC 合并提交；`git status` 为空） |
| 工具树（现场 `<tool>` HEAD） | `6a8b5ffb1774296117fd6583d10b34b53c759ec5`（#889，门 2 闪烁修复合并提交） |
| 取包 workflow | 工具树 run 48742647909；app 树沿用 run 48730327726（`demo-deps-windows.yml`） |
| `window-commands.ps1` | SHA-256 `66d14b16a89eda0c719dd7f105b778da485d943203533f09815fc28d1bbbe86a`（与 `logs/window.log` 一致） |
| tag 目标 | **窗口 SHA = app 树 `107c7b8a`**。开窗时 main 已越过被固定的 app 树 `107c7b8a`（FAMA-46/47/48 等产品提交在窗口开始 00:26 PST 之前已合入，不在被演示的 app 树内），D1022③ 完整树差异预期非空，按乙取窗口 SHA；日期 PR 写出命令与输出，TL 授权后才打 tag |

## 2. 授权与端口

TL 批准门 2 预演 6 与正式窗口 3（端口 4392；工具树 `6a8b5ffb`、app 树 `107c7b8a`、新 OutDir，静默期延续）。4173 未被连接；开窗前 4392、4173 均无监听，无 node/npm 进程（预演前后与窗后均复核）。账套为临时演示账套，窗口结束后已删除。

## 3. 开窗前与失败的窗口

- 门 2 预演 1–5 见 [README.md](README.md)；预演 6（工具树 `6a8b5ffb`，端口 4392）退出码 0，`capture done shots=124`，收据 10 行 sha256 `5fdfb744473c7b08bf6318af683a99bc703f72b41738913045304631417bca1d`，账套 `erp-demo-fc47cca8-52f2-4704-81e5-810f42d95c48` 已不存在，4392 无监听。日志 `logs/gate2-rehearsal6.log`、`logs/gate2-rehearsal6-account-receipt.txt`。
- 正式窗口 1（工具树 `af57de66`）：另一会话的 `npm ci` 违反静默期，slot-run 按 SR-C2 中止。TL 查明：派工时未要求静默。
- 正式窗口 2（工具树 `af57de66`）：browser-dry 在场景 `fa22IntangibleAssets` 英文版失败，`openSample` 等“Open FA-22”30 s 超时；目录在 `generate()` 判定就绪后重取，新公司又落到已加载页之外。修复为 #889（正向就绪循环、`recoverable()` 只吞 `TimeoutError`），详见 [README.md](README.md)。
- 窗口 3 前：新建 `demo39x-tool` 分离在 `6a8b5ffb`，`fetch-deps` exit 0 且 `git status` 为空；`demo39w-app` 在 `107c7b8a` 且 `git status` 为空；`gate-snapshot -Once` 两端口 errors=0。

## 4. 窗口命令与结果

| 步骤 | exit | 完成时间（PST） | `.exit` SHA-256 |
|---|---|---|---|
| build | 0 | 00:26:29 | `a2fa255e8296e5a0f33144ec378690b828efbbd243d378a9a9695bf07ac04560` |
| browser-dry | 0 | 00:37:03 | `6246f2063f6a391c1f88f9be59a8d4bfbb21259d1b2284cda73f4aa662f16d19` |
| slot-run | 0 | 00:48:43 | `bdd3c5374a051f20db1b147f7bef4e6c014ec4f726d792ba3325b295d68df7d9` |
| snapshot-outer | 0 | 00:48:44 | `6ff224606f4b1ee09fc74c2a2f292e85616e29f38e5c5fca033828c57287654c` |
| snapshot loop | 0 | 08:26:30Z–08:48:44Z | 单行退出回执 `logs/snapshot-loop.exit.txt`（原件 `snapshot.tsv.exit`，160 字节，SHA-256 `7b82a1a519517bad36424e313a63267595b27cb331f621f2e4fbde1a7c25868d`），回执里记录采样 TSV `snapshot.tsv` 共 141 行、SHA-256 `e85b8a5dd856a0dbdabe57d5020750eb8d238d088d05bd3a9fb872d0c9038eaf`；回执是一行，141 行采样本身未入库（§7） |

窗口 00:26:24–00:48:44 PST，一次通过，`failed=none`。入口命令：

```
pwsh -NoProfile -File <tool>\docs\demo\v0.39.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence>\window -Port 4392
```

slot-run 摘要（`logs/slot-run-summary.log`）：`demo-v0.39.0 exit=0 counted-after=0`，`runner done head=107c7b8a… status=[]`；gate snapshot 12 次，errors=0；slot 阶段预检 6 次 counted=0。

回执（各 10 行，原件字节，未脱敏——不含路径）：

| 回执 | 路径 | 账套 | SHA-256 |
|---|---|---|---|
| 正式 | `logs/account-receipt-formal.txt` | `erp-demo-55ea6ab8-3136-4c8c-b565-2d14bfd623fd` | `0b2635551ffd008308b84112412907e28011af27382a464136cae7da3836d3e7` |
| 浏览器干跑 | `logs/account-receipt-dry.txt` | `erp-demo-3ff7c4a3-a81f-416e-8f9b-5925210279ab` | `b60dbe15bef7730f07683a05ee1d0f50f3524b3c58ee348c537fa47be9c80ba5` |

原 `slot-summary.log` 含 39 条 `excluded` 判定：SR-X1=2、SR-X2=31、SR-X3=4、SR-X5=1、SR-X6=1。归档副本删去 38 条系统 / 外部（X1/X2/X3/X5）明细行（含本机进程命令行），**保留 SR-X6 的脱敏转录**（`logs/slot-run-summary.log` 第 13 行）：pid 45112、`cmd.exe`、父进程 44312，实际 reason 为 `SR-X6 unknown: no repository evidence in process or 3 ancestor(s)`，目录 `C:\Windows\`，命令是 Azure CLI `az login`（本机 az.cmd 路径已去除）。SR-X6 的判定是“归属未知”：该进程及检查的 3 层祖先均未找到本仓库证据；因此不计数（`counted=0`、`counted-after=0`），窗口通过。原 summary 全文（SHA-256 `ad80ec4918f0f6b5016ea4d0ad7d6ac81874d5175d563cd80596cda464e8e76c`，39256 字节）留在仓库外。区别：这是**已脱敏**，不是不可读——原命令行可读，仅出于隐私不入库。`excluded` 其余明细是否进库的例外：不入库，理由同 v0.38.0 归档。

## 5. 清场的独立核对

`window-commands.ps1` 窗后复查（`logs/window-cleanup-evidence.txt`）：dry 与 slot 收据各 10 行、与 runner 自己的 `cleanup-evidence.txt` 绑定（`runner evidence bound=True`）、两个账套目录 `exists=False`、4392 `listening=False`。窗后另查：无 node 进程，4392、4173 均无监听。

## 6. 场景

58 个场景，基础截图 122 张，加场景 28（MA-14）英文与中文宽表 `-scrolled` 补拍各 1 张，共 124 张；dry 与 slot 各 124 张，文件名集合相同（QA 核对），`shots/` 收 slot 阶段的 124 张。新增场景 55–58：MA-17（含重排后过期提示 55b）、AI-29 维度 ✦ 解读、FA-22（含无资产 / 减值分支 57b）、MA-18。每张均有 ✦ 演示 AI 标记。场景 56 中被禁用 ✦ 的原因在 `title` 属性里，是运行期 DOM 断言，截图本身不证明它。无迁移。

## 7. QA 与偏差

- 独立产物 QA（5ec013bf）：PASS。抽看 55 中文、56 双语、57 双语（含窗口 2 曾失败的英文 TB187）、58 英文，结果与演示解读可见；两个外部收据 10 行且哈希匹配，临时账套均已消失，4392 无监听。QA 只读复核，未重启服务或重跑窗口。
- 本次 Demo 的 ✦ 输出均为脚本化演示数据，不代表真实模型输出。
- 未入库（含本机进程信息或体积大，仅记 SHA-256 与字节数；日志中的本机路径已替换为 `<app>`、`<tool>`、`<evidence>`、`<user>`，`excluded` 明细行已删除，只保留 1 条 SR-X6 脱敏转录（见 §4））：

| 文件（窗口） | 说明 |
|---|---|
| `snapshot.tsv` | 快照循环输出，141 行，40470 字节，SHA-256 `e85b8a5dd856a0dbdabe57d5020750eb8d238d088d05bd3a9fb872d0c9038eaf` |
| `slot\excluded.tsv`、`slot\processes.tsv`、`slot\gate-snapshot-20261211T083716250Z.tsv`、`slot\build.log` 等 | 含本机进程信息，保留在仓库外 `C:\GithubCopilot\demo39w-window3\`；除上表与 §4 已列的哈希外，这些文件（含 `slot-summary.log` 原件、`dry\` 与 `slot\` 下的 `.log`、`.tsv`、`gate-snapshot-*`）未逐个记哈希，范围仅限窗口 OutDir，需要时可由 TL 要求补算 |
