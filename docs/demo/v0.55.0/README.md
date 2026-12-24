# v0.55.0 Demo（selftest、dry 与 slot-run 各 504 张均通过；仅视觉目检未做）

脚本在 `scripts/`（见 [scripts/README.md](scripts/README.md)）。**RC 文档提交时没有运行 Demo；之后三次规则 16 窗口（2026-12-23）的结果见文末记录**：selftest 与 browser-dry 通过；slot-run 前 3 次失败（如实记录），第 4 次在整机静默窗口通过。TL 在 D1357 接受 dry 通过，slot 补证放在打 tag 之前。上一版的运行记录见 [v0.54.0 Demo](../v0.54.0/README.md)。

## 范围

- 全部场景（206 个场景函数、两种语言）重拍：基线 488 张 + 新场景 146–149b 共 16 张 = **504 张**（假浏览器自测的预期数；真 Chrome 实跑 dry 与 slot 各 504 张，须与之相等）。
- 新场景：FA-44 可变对价（146、146b）、MA-42 营运资本筹资策略（147、147b）、FA-45 奖励积分（148、148b）、MA-43 保险储备（149、149b）。
- 场景 01 的目录行数 88（样例名 `01-catalogue-88-`）；场景 110 的两组之和须等于 88（预期 FA 45、MA 43）。

## 目录行数的来源命令

在被测提交上、无需浏览器：

```
node --input-type=module -e "import('./packages/core/src/textbook/catalogue.ts').then(m=>console.log(m.textbookCatalogue.length))"
```

期望 88，与 `capture/config.mjs` 的 `CATALOGUE_ROWS` 一致；代码侧另有 `packages/infra/test/http/demo-textbook.test.ts:205` 断言 88 行。此命令没有单独运行；目录 88 行已由 dry 的场景 01 与场景 110 在真 Chrome 中核对。

## 开窗申请

- 工具树与应用树须是两个不同的 worktree；应用树要先 `npm ci`；输出目录放在两棵树之外。
- 4393 部署是本机长驻的本仓库进程，预检 SR-C2 会计入它；停止须 TL 批准，窗口结束后以同一构建、同一环境变量与数据库重启并确认 HTTP 200。
- 端口 4412；不连 4173 账套，不碰真实旧账与 `.bak`；其它会话的进程不动。

## 已证明与未证明

- **已证明**：四个 selftest 文件（capture、screen、shoot-guard、window-commands）；真 Chrome browser-dry 504 张（新场景 146–149b 的选择器、数字和阻断态，以及场景 01 / 110 的目录 88 行）。
- **slot-run 已补证**：504 张 PNG，exit 0（见“第 3 次窗口记录”）。前 3 次失败见下，不删。
- **未做**：视觉目检（截图不入库，没有 QA 目检）。

## 第 1 次窗口记录（2026-12-23，端口 4412，应用树 836feb54，工具树 62bab1a6）

- 四个 selftest 文件（capture、screen、shoot-guard、window-commands）：首次运行 140 项中 2 项失败（假浏览器未收录 4 个新 ✦ 按钮名；目录分组计数仍是 43 / 41）；修正 `fake-browser.mjs` 后，捕获整套（206 场景）与场景 103–110 通过，其余三个文件通过。
- build exit=0；browser-dry exit=0，`capture done shots=504`（含新场景 146–149b）。
- slot-run 失败 ①：**exit=4，14 秒内中止，未跑任何场景**：`preflight base` 报 `tsc not found under --root …\rc55\node_modules\typescript\bin\tsc`，原因是工具树 rc55 没有 `npm ci`（我的准备疏漏，不是产品问题）。按“失败不重试”规则未重跑。
- window.log：`failed=slot-run`；4412 无监听，临时账套已清理；4393 已按原 env 恢复，HTTP 200。
- 仍未证明：真 Chrome 下 slot-run 504 张。

## 第 2 次窗口记录（只跑 slot-run，rc55 已 `npm ci`，应用树 836feb54，工具树 17e620e9）

- slot-run 失败 ②：第一次调用 exit=4，14 秒内中止：我直接调用 `slot-run.ps1` 时漏设 `ERP_DEMO_PORT`（`window-commands.ps1` 会设），未跑任何场景。
- slot-run 失败 ③：补设后再调用：`precheck` 期间 counted 进程 1–4 个，之后 `run-demo-v0.55.0` 阶段运行约 12 分钟，出现 `ABORT: external counted process during demo-v0.55.0 (counted=4)`，exit=2。slot 目录有 72 张 PNG（部分，不作为证据）。窗口末检查到的外部 node 进程为其它会话的 `preflight.mjs`、`tsc`、`npx biome`，不是本会话的进程。判定为外部进程干扰，不是产品或脚本失败；不再重试。
- 4393 已按原 env 恢复（新 pid 51208），HTTP 200；4412 无监听。
- slot-run 504 张仍未证明。

## 第 3 次窗口记录（slot-run 补证，2026-12-23，整机静默，端口 4412）

- 条件：当时没有开发会话在岗；本机唯一的 node 进程是 4393（pid 51208），经 TL 批准按进程号停止；浏览器里用户的 Chrome 不计入 SR-C2。应用树 `app55`（`836feb54`，`npm ci` 已做），工具树 `rc55`（`b7a296a7`），设 `ERP_DEMO_PORT=4412`。
- 调用：`slot-run.ps1 -OutDir C:\GithubCopilot\demo55-out4\slot -StepsFile docs/demo/v0.55.0/scripts/steps-v0.55.0.ps1 -Ports 4412 -BaseRoot <rc55>`。
- 结果：**exit 0**，约 53 分钟，**504 张 PNG**，`step demo-v0.55.0 exit=0 counted-after=0`，`runner done head=836feb54… status=[]`，门快照 `errors=0`。证据目录 `C:\GithubCopilot\demo55-out4`（本机，不入库）。
- 收尾：4393 按原 env 重启（新 pid 69180），HTTP 200；4412 无监听。
- 仍未做：视觉目检。

## 决定

D1357（TL）：#1239 接受 dry 通过；slot 未证明，打 tag 前在全机静默窗口补证（登记在 `design/tasks/S86.md`）。该补证已完成（上节）。TL 另定 v0.55.0 的 tag 目标为 `b7a296a7`（按 D1345 同法，保留分支 `lingshf-v0.55.0-rc`）。
