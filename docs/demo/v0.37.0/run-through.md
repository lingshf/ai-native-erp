# v0.37.0 正式 Demo 窗口记录

本文只记录窗口事实，不决定是否打 tag（由 TL 授权）。截图在 [shots/](shots/)，脱敏日志在 [logs/](logs/)，哈希见 [evidence-sha256.txt](evidence-sha256.txt)（每行 `SHA-256<TAB>字节数<TAB>路径`）。

## 1. SHA 角色

| 角色 | SHA |
|---|---|
| 窗口 app 树 | `7cf6eef3512858a9143eb24a92d04ee894139636` |
| 工具树（窗口 2–4） | `2b89bf133516d26670d2b65968111224d618959a`（窗口 1：`46823818a6bd0eea83e4b7867376d39e31733ad7`） |
| tag 目标（D1100） | `737306ed10d2db35c38a975eecec1a3a6300edac`（RC 提交） |
| `window-commands.ps1` | git blob `3a6b5b461d011f2f2ac451676fc329fa61e93dcd`；SHA-256 `33532f4ce91a55a12e289f66f53ca15484f2501421173ba86f375b159cb4376d` |

tag 目标与窗口 app 树的关系：`git diff --stat 7cf6eef3 737306ed` 为 13 个文件、+823/−15，全部是 docs/CHANGELOG；`git diff 7cf6eef3 737306ed` 排除 docs、CHANGELOG 与 design 后产品文件为 0，依赖清单无变化。AI-26、FAMA-39、FAMA-40 不在 v0.37.0 范围。

## 2. 授权与端口

D1107（窗口 1）、D1108（修复 #849）、D1111（重开，窗口 2）、D1114（窗口 3、4，全员静默）。端口 4391；4173 未被连接，开窗前两端口均 `pid=none`。账套为临时演示账套，窗口结束后已删除。

## 3. 窗口尝试

| # | OutDir | 结果 | 原因 |
|---|---|---|---|
| 1 | `window` | `failed=snapshot`（snapshot-start exit 124） | 首样本期限 30 s；冷启动约 43 s（pwsh 启动约 27 s + 采集约 15 s）。#849 将期限改为 90 s 并补反例自测，未放宽“首样本必须出现” |
| 2 | `window2` | `failed=slot-run`（exit 3） | precheck 15 分钟超时；本机其他会话 node 进程持续 20–29 个（要求 0） |
| 3 | `window3` | `failed=slot-run`（exit 2） | 运行中 ABORT：外部进程 `gen-decisions-index.mjs`（设计会话）出现，counted=1 |
| 4 | `window4` | **`failed=none`** | 开窗前 counted=0，端口无监听 |

窗口 2、3 为环境干扰，非脚本缺陷。失败现场原样保留，脱敏副本为 `logs/failed-window{1,2,3}-*`。

## 4. 窗口 4 命令与结果

| 步骤 | exit | 时间（PST） | `.exit` SHA-256 |
|---|---|---|---|
| build | 0 | 19:19:24 | `8bfb1ec60fcabcac0c674427c9aeb346eb3b879a74c4c913926e4ca9340905e7` |
| browser-dry | 0 | 19:27:51 | `4bab9f1b7eadd3b935982581741f90e6f569777320b73cdbbbdc543057e30f6d` |
| slot-run | 0 | 19:37:00 | `292999376b6dc575fc8c922ab1b9feea74db475f86c5cb351d1e3184775aeaf2` |
| snapshot-outer | 0 | — | `cffba3bbbf12a14851818c159dfc8b2e67b0b3177f067978912aebcacc0b4db2` |
| snapshot loop | 0（rows=103） | 03:19:25Z–03:37:01Z | 输出 TSV（共 103 行，未入库，见 §7）SHA-256 `17b0e582980e1034e568d1be0e23d551d44cabe8c0493440027bd39583249444`；回执 `logs/snapshot-loop.exit.txt`（原 `snapshot.tsv.exit`，1 行，160 字节）SHA-256 `56fb2c71dc9aa40fe24ed61b6f6e43621dffc8e0f75802d46f013a9125c2d156` |

slot-run 摘要：`demo-v0.37.0 exit=0 counted-after=0`，`runner done head=7cf6eef3 status=[]`；起止 head 均为 `7cf6eef3512858a9143eb24a92d04ee894139636`。runner 输出：`capture done shots=98`、`capture exit 0`、账套回执 8 个文件、账套已删除、端口 4391 已释放。窗口后无 node 进程，4391/4173 无监听。

D1022② 回执（脱敏副本，行数含 `account=` 首行与 `files=` 尾行共 10 行）：

| 回执 | 路径 | 账套 | SHA-256 | 行数 |
|---|---|---|---|---|
| 正式 | `logs/account-receipt-formal.txt`（原 `slot\account-receipt.txt`） | `erp-demo-fdfd246d-78db-42e9-87e5-545c0adb7850`，`files=8` | `4c204f420fcd1156069f053ac8b7fbbd77a55edb6f043ca5b1e163dc3cf4d7f2` | 10 |
| 浏览器干跑 | `logs/account-receipt-dry.txt`（原 `dry\account-receipt.txt`） | `erp-demo-933b90f5-d68d-4739-8aaf-62210c26183f` | `6016e2715df35cd26912499dc7a3c8c6e22c0e56d1dfec7fbf3a05db617a7b22` | 10 |
| 窗口前预演 | `logs/prewindow-rehearsal-account-receipt.txt` | rehearsal14 | 见 `evidence-sha256.txt` | — |

窗口 4 实际入口命令（SHA-256 `33532f4c…4376d`，起于 19:19:21 PST）：

```
pwsh -NoProfile -File <tool>\docs\demo\v0.37.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence>\window4 -Port 4391
```

其中 `<app>` 为 `demo37-app`（`7cf6eef3`），`<tool>` 为 `demo37-tool2`（`2b89bf13`），`<evidence>` 为窗口外证据目录；`window.log` 首行记录同样参数。入口内部依次执行 build、快照循环、浏览器干跑、`slot-run.ps1 -StepsFile steps-v0.37.0.ps1 -Ports 4391 -BaseRoot <tool>`；其中 4173 未被连接。

## 5. 场景

48 个场景 × 中文红 / 英文绿（1440 px）= 96 张，加场景 28 的 `-scrolled` 补拍各语言 1 张，共 98 张（`shots/` 另有 `capture-log.json`）。每张截图均有 ✦ 演示 AI 标记；本版无 `noBadge` 豁免。场景 1 目录 35 项（29 → 35）。

## 6. 与上一版比较

v0.37.0 经历 4 次尝试，前 3 次失败均有归档；窗口 4 的 precheck 前 6 次 counted 均为 0。

## 7. 偏差与未列入仓库的产物

以下产物因体积或含本机进程信息未入库，仅记录 SHA-256 与字节数：

| 文件（窗口 4） | SHA-256 | 字节 |
|---|---|---|
| `build.log` | `fe83eaf03a6b70344f3e6fe34357b0cb7e4913d85e450fcc856a852f841b3f54` | 15852 |
| `slot\build.log` | `0346fdb49a55e1a67894339775a18dd76c38fb23753775da803f471e1ec59663` | 15797 |
| `slot\excluded.tsv` | `60b751dd1381d087bd9f16cc87d3d857fb4323f47fdca8acf308702f749d934d` | 397306 |
| `slot\processes.tsv` | `ce49fc358f79d0566655ddf0f72c3e38b32e65725e5834961dad4608b7100e6c` | 2872 |
| `slot\gate-snapshot-20261210T032753716Z.tsv` | `3bcde29d2c89c130de28346d80d0489fa7a5396e55c38431257e5774f278cde2` | 13351 |
| 开窗前 `gate-snapshots-pre-window4.tsv` | `7db71b35012a6326d0519432c774c2676b8d6d3fcbb67bc980f37a9f3af81bf2` | — |

偏差：日志中的本机路径已替换为 `<app>`、`<tool>`、`<window>`、`<temp>`、`<home>`、`<evidence>`，`excluded` 明细行与 `PSModulePath` 已删除。窗口 1–3 的失败现场未重试修改。本次 Demo 的 ✦ 输出均为脚本化演示数据，不代表真实模型输出。
