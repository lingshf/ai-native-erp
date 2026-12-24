# v0.56.0 Demo（脚本就绪；真 Chrome 运行待窗口）

## 范围

- 新增场景 150 / 150b（FA-46）、151 / 151b（MA-44）；目录行数 88 → 90；假浏览器自测 512 张 = 504 + 4 × 2。脚本见 [scripts/README.md](scripts/README.md)。
- 用临时演示账套、端口 4412；不碰 4173、4393 以及用户账套与 `.bak`。

## 已证明与未证明

- **已证明（本地）**：四个 selftest 文件通过（capture 94、screen 22、shoot-guard 3、window-commands 22）。
- **未证明**：真 Chrome 的 browser-dry 与 slot-run（512 张）、视觉目检。结果将在窗口运行后追加到本文，失败如实记录。
- 应用树取 `5c2e5a22`，工具树取本 RC 分支。
