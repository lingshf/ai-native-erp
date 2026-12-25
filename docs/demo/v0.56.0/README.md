# v0.56.0 Demo（脚本就绪；真 Chrome 运行待窗口）

## 范围

- 新增场景 150 / 150b（FA-46）、151 / 151b（MA-44）；目录行数 88 → 90；假浏览器自测 512 张 = 504 + 4 × 2。脚本见 [scripts/README.md](scripts/README.md)。
- 用临时演示账套、端口 4412；不碰 4173、4393 以及用户账套与 `.bak`。

## 已证明与未证明

- **已证明（本地）**：四个 selftest 文件通过（capture 94、screen 22、shoot-guard 3、window-commands 24；D1366 加了 2 个用例）。
- **未证明**：真 Chrome 的 browser-dry 与 slot-run（512 张）、视觉目检。结果将在窗口运行后追加到本文，失败如实记录。
- 应用树取 `5c2e5a22`，工具树取本 RC 分支。

D1363–D1365 是 S88 预留的决定号，本 PR 不使用；本 PR 只登记 D1366（见 `design/tasks/S86.md`）。

## 窗口记录（2026-12-24 至 25，端口 4412，应用树 `5c2e5a22`）

1. **第 1 次（中断）**：build exit=0，browser-dry 约 340 张时会话被中断，进程被终止；没有 `browser-dry.exit`，slot-run 未开始。证据留在本机 `demo56-out-interrupted`，不算结果。
2. **第 2 次（脚本缺陷）**：构建本身成功，Vite 往 stderr 打了 `[PLUGIN_TIMINGS]` 提示，Windows PowerShell 5.1 在 `$ErrorActionPreference = "Stop"` 下把它当终止错误，窗口在 build 步骤中止（未起 Chrome）。未重试。
3. **修复（D1366）**：`window-commands.ps1` 的三个原生步骤改由 `Invoke-Native` 执行，成败只看退出码，stderr 仍写入原始日志；selftest 加 2 个用例（该用例在旧脚本上失败，新脚本上通过，全文件 24 项通过）。评审后用新的 entry SHA 重跑 build → dry → slot-run。
