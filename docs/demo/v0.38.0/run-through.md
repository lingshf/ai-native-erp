# v0.38.0 正式 Demo 窗口记录

本文只记录窗口事实，不决定是否打 tag（由 TL 授权）。截图在 [shots/](shots/)，脱敏日志在 [logs/](logs/)，哈希见 [evidence-sha256.txt](evidence-sha256.txt)（每行 `SHA-256<TAB>字节数<TAB>路径`）。

## 1. SHA 角色

| 角色 | SHA |
|---|---|
| 窗口 app 树 | `85f65251fadde880b97b8ef900d86a44da908bb9`（#866，门 2 预演合并提交） |
| 工具树（现场 `<tool>` HEAD） | `85f65251fadde880b97b8ef900d86a44da908bb9`（与 app 树相同，见 `logs/prewindow-fetch-tool.log`、`logs/slot-run-summary.log`） |
| 取包 workflow | run 48580887838，manifest `commit=85f65251…`、`toolCommit=25c95a56ef3280cb357df18096d1a18b272c11fa`（触发 workflow 的 main 提交，非现场树 HEAD） |
| `window-commands.ps1` | SHA-256 `6AC661C9AFF15FFD828B31ADF730396F76DE761AE2F33C643B7758AB8D4E9F9F` |
| capture 脚本 | git blob `1edfe67ca5b5a17e8cbd3b8683e2d02deb3c1965` |
| tag 目标 | **未决定**。由日期 PR 按 D1022③ 比较，TL 授权后才打 tag |

D1022③ 已做的比较：`b7e81ce7`（RC）与 `85f65251` 的全树比较（排除 docs、CHANGELOG、design/**/*.md）为空（甲）。窗口之后 #865（AI-29 维度 ✦ 解读，产品代码）合并为 main `25c95a56`，不在窗口 app 树内；日期 PR 须对当时的 main 重做比较，预期非空（乙）并在 tag 候选中列出 #865。

## 2. 授权与端口

TL 批准门 2 预演与正式窗口（时段 A、B），端口 4391；4173 未被连接，开窗前两端口均 `pid=none`。账套为临时演示账套，窗口结束后已删除。全员在窗口内静默，窗口后已由 TL 解除。

## 3. 开窗前

- 门 2 预演（PR #866）：rehearsal1 在场景 04 失败（`L` 表重复键 `view`，新“查看”覆盖“报表”，改名 `eventView`）；rehearsal2 在场景 49 失败（结果区锚点高 1116 px 超出视口，改锚 `.variable-costing-summary`）；rehearsal3 通过（112 张，exit 0）。假浏览器无法发现这两类问题，只有真实 Chrome 能。日志 `logs/gate2-rehearsal3.log`、`logs/gate2-rehearsal3-account-receipt.txt`。
- 时段 A：新建 `demo38b-app`、`demo38b-tool` 两棵树，均分离在 `85f65251`；取包 run 48580887838（manifest `commit=85f65251`，`toolCommit=25c95a56` 仅为触发 workflow 的 main 提交）；`fetch-deps` 两树均 exit 0 且 `git status` 为空；两端口 gate snapshot counted=0；`-SkipCapture` 预演 exit 0。日志 `logs/prewindow-*`。
- 事故：中断的 `git worktree remove` 在 `demo38b-tool` 留下陈旧 `index.lock`。确认无 git 进程占用后删除锁并 `git reset --hard`，树恢复干净；未影响窗口产物。

## 4. 窗口命令与结果

| 步骤 | exit | 完成时间（PST） | `.exit` SHA-256 |
|---|---|---|---|
| build | 0 | 07:35:04 | `fe65c811e7b5b556c9255bb050ef95e77767c13e866a37a6ac885dbb78ad6394` |
| browser-dry | 0 | 07:45:06 | `d5c0ba80b0c03d75cd7a193309efef47742aad29e0194a5c147f2e2f83f4e6ab` |
| slot-run | 0 | 07:58:13 | `4a7c4b334abaea9d59bb6715a616c41a97468637d4ea02f20439825735f14d9a` |
| snapshot-outer | 0 | 07:58:13 | `9e1ba59cb4b3e43857dfa9c5fa7f69a57169cb0e91ba17f0766008d28ba8ff4f` |
| snapshot loop | 0（rows=131） | 15:35:05Z–15:58:13Z | 输出 TSV（未入库，见 §7）SHA-256 `beea911116a6e06d73a7d977a13433005fdf93b2c7b36cc85fdd59ea041fd024`；回执 `logs/snapshot-loop.exit.txt`（1 行）SHA-256 `3d6c7f946e66dbf0b4101a277a0f09a44d242ad58cc09cdb870756854a1bc200` |

窗口 07:34:59–07:58:13，一次通过，`failed=none`，无失败窗口。入口命令（起于 07:34:59 PST）：

```
pwsh -NoProfile -File <tool>\docs\demo\v0.38.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence>\window -Port 4391
```

`<app>` 为 `demo38b-app`（`85f65251`），`<tool>` 为 `demo38b-tool`（同为 `85f65251`），`<evidence>` 为窗口外证据目录。

slot-run 摘要：`demo-v0.38.0 exit=0 counted-after=0`，`runner done head=85f65251… status=[]`；gate snapshot 13 次，errors=0。

D1022② 回执（脱敏副本，各 10 行）：

| 回执 | 路径 | 账套 | SHA-256 |
|---|---|---|---|
| 正式 | `logs/account-receipt-formal.txt` | `erp-demo-b9c096a3-95a2-4a99-88bd-6315c30dd3a7` | `0ba5ee3c4252e45a1bad8946c5b180e6f9f074240abc25bb26685500f8ef6965` |
| 浏览器干跑 | `logs/account-receipt-dry.txt` | `erp-demo-5dc5b881-d3a9-4bf5-8bba-f18a11c5e935` | `3d14e72f421d5b33c55256433d81ef99ed93ec0e525c8ac9526daf668c048f26` |

## 5. 清场的独立核对

QA 走查指出：`run-v0.38.0.ps1` 在账套删除五次失败或端口仍被监听时只记日志，exit 0 不足以证明清场。因此窗口后逐份核对原日志：

| 阶段 | 日志 | `capture done shots=112` / `capture exit 0` | `demo-account removed (try 1)` | `port 4391 released` |
|---|---|---|---|---|
| browser-dry | `logs/browser-dry.log` | 有 | 有 | 有 |
| slot-run | `logs/runner-formal.out.log` | 有 | 有 | 有 |

窗口后无 node 进程，4391、4173 均无监听。脚本缺口（清场失败仍可 exit 0）窗内未改，建议后续 PR 让残留账套或端口返回非零。

## 6. 场景

54 个场景，基础 55 × 2 = 110 张（含 50b），加场景 28 英文宽表 `-scrolled` 补拍中英各 1 张，共 112 张（`shots/` 另有 `capture-log.json`），dry 与 slot 各 112 张。每张均有 ✦ 演示 AI 标记。目录 37 项（35 → 37），无迁移。

## 7. 偏差与未列入仓库的产物

以下产物因体积或含本机进程信息未入库，仅记录 SHA-256 与字节数：

| 文件（窗口） | SHA-256 | 字节 |
|---|---|---|
| `build.log` | `a6a114b90849574db79b2ebad382809e4e75477d1daefdf883eae06d8ab40832` | 16282 |
| `slot\build.log` | `dac48c53cb67bbe5b9dc8e2804e4e65e7b46207c98aad41960b86d3ba53dcd32` | 16227 |
| `slot\excluded.tsv` | `6158b3de2385bf15503bb743fe7ea091cd5b163e8a52118a40c97659e1066df6` | 1001561 |
| `slot\processes.tsv` | `e8b69b87213de9449ec25375872c3df67312fad061eb1a2a5316fc06c232dc67` | 3517 |
| `slot\gate-snapshot-20261210T154528822Z.tsv` | `2ae76e0ae65fb92c1fb4ec17631598f57fdc92657e16a20709733ecc8b71b3b2` | 18811 |
| `snapshot.tsv` | `beea911116a6e06d73a7d977a13433005fdf93b2c7b36cc85fdd59ea041fd024` | 35579 |

日志中的本机路径已替换为 `<app>`、`<tool>`、`<window>`、`<temp>`、`<home>`、`<evidence>`、`<gate2-app>`、`<gate2-tool>`，`excluded` 明细行与 `PSModulePath` 已删除。本次 Demo 的 ✦ 输出均为脚本化演示数据，不代表真实模型输出。
