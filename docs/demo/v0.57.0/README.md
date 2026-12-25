# v0.57.0 Demo（build 与 browser-dry 已证明；slot 待补证）

## 范围

- 新增场景 152 / 152b（FA-47）、153 / 153b（MA-45）、154 / 154b（MA-46）、155 / 155b（FA-48）；目录行数 90 → 94；假浏览器自测 528 张 = 512 + 8 × 2。脚本见 [scripts/README.md](scripts/README.md)。
- 用临时演示账套、端口 4412；不碰 4173、4393 以及用户账套与 `.bak`。

## 已证明与未证明

- **已证明（本地）**：四个 selftest 文件通过（capture 94、screen 22、shoot-guard 3、window-commands 24）。
- **已证明（真 Chrome）**：build exit=0；browser-dry exit=0，528 张 PNG（= 512 + 8 × 2，新场景 152–155 的选择器与数字通过）。
- **未证明**：slot-run 与视觉目检；打 tag 前补证。TL 指示本次跳过 slot；`window-commands.ps1` 没有跳过开关，窗口照常进入 slot-run，在 18 秒内中止：`preflight base exit 4`，原因是工具树 `rc57` 没有 `node_modules`（`tsc not found under --root …\rc57`），是窗口配置问题，不是产品失败，也不是 SR-C2 超时。未重试。
- 窗口记录（2026-12-25，端口 4412，应用树 `a43bb3b0`，工具树 RC 提交 `f6be072c`，entry sha256 `660C4E47222781EA8638B217A64ADE5F18E4AE91D17CA152C98D1A8B7075CB22`）：build 09:12，browser-dry 10:00（exit 0），slot-run 10:00（exit 4）。窗口结束后 4412 无监听，4393 仍在运行（pid 33196）。证据在本机 `C:\GithubCopilot\demo57-out`。
- 应用树取 `a43bb3b0`，工具树取本 RC 分支。
- 已知：4393 部署若仍在运行，会被 slot-run 的 SR-C2 计数导致 precheck 超时（见 [v0.56.0 Demo 记录](../v0.56.0/README.md)）；v0.56.0 的 slot 补证仍等用户批准。
