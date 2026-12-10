# PROC-12 Demo runner 清场 fail-closed 与脚本 README 历史计数澄清（S59）

- 本文设计 D1131（PO 提议，待评审）。排入 [S59](S59.md) 第 ③ 项，丙线。
- 基线：main `68dd4c3`。开工时重核“现状”，不符时停下报 PO，按事实改任务书（规则 18）。
- 不改 `packages/**`、CI、迁移与 `scripts/test-shard-weights.json`；不改任何已发布版本目录下的 `.ps1` / `.mjs`。独立 QA：**需要**（Windows 本机跑自测与负例）。**须在 Demo 窗口外合并**（D1127 ⑥）。

## 来由

v0.38.0 QA 指出：Demo runner 删除临时账套失败、或端口在收尾后仍有监听时，只在日志里写一行，进程仍以 0 退出（[run-through](../../docs/demo/v0.38.0/run-through.md)）。门禁以退出码判定“清场完成”，于是残留账套或残留服务会被当作成功，下一次窗口才暴露，也可能让下一次窗口误写到旧服务上。TL 要求 S59 修复：**清场失败时不得以 0 退出**。

同一次评审还指出，v0.36.0 起每版脚本 README 都是从上一版复制的，“文件”一节仍写 v0.35.0 的“31 个场景 / 62 张”，读者会误以为是本版计数。

## 现状（main `68dd4c3`）

- `docs/demo/v0.38.0/scripts/run-v0.38.0.ps1:63–81`：`finally` 中先停本次启动的服务，等 2 秒；收据写成功后删除账套，重试 5 次，失败只输出 `cleanup try N failed: <异常类型>`（第 73–76 行）；端口仍在监听只输出 `port still listening`（第 79 行）；`finally` 之后唯一的 `exit 1` 只针对收据失败（第 81 行）。`try` 块内的异常在 `finally` 之后照常传播，进程非 0 退出，这一点不需要改。
- `docs/demo/TEMPLATE.md`：硬性要求 1–28（第 28 条在第 35 行）；“收尾”一节（第 168 行起）的示例删除账套用 `-ErrorAction Stop`（第 175 行），但端口检查只输出“端口 … 仍有监听”（第 177 行），不改退出码；“替身验证”在第 183 行起。
- 共用 Demo 工具在 `scripts/demo/`：`assert-web-dist.ps1`（头部注释列出每个退出码与一行输出前缀，兼容 powershell.exe 5.1 与 pwsh 7）与 `selftest-web-dist.ps1`（在私有临时目录构造场景，分别在 `pwsh` 与 `powershell.exe` 子进程里运行，每场景每宿主一行 `PASS` / `FAIL`，末行 `n/m passed`，全过 exit 0 否则 1）。自测手动运行，不进 CI。
- 脚本 README 的过时计数见 [S59 现状](S59.md#现状main-68dd4c3)。

## 设计（D1131）

### 1. 共用清场断言 `scripts/demo/assert-cleanup.ps1`

```
assert-cleanup.ps1 -Port <int> [-Demo <path>] [-Retries 5] [-WaitSeconds 10]
```

- **只删允许删的**：给了 `-Demo` 时，叶名必须匹配 `erp-demo-*`，且必须位于 `[IO.Path]::GetTempPath()` 之下；不满足时 exit 2，输出 `cleanup FAILED: refused <path>`，**不删任何东西**。用 `-LiteralPath`，不展开通配符。
- **删除**：`-Demo` 存在时按 `-Retries` 次重试删除（每次间隔 2 秒，每次失败输出一行 `cleanup try N failed: <异常类型>`）；不存在视为已删除。
- **端口**：在 `-WaitSeconds` 内每秒检查一次 `127.0.0.1` 与 `::` 上的 `-Port` 是否仍有 Listen；到时仍有则失败，输出监听进程 PID 列表。**不结束任何进程**（模板第 4 条：收尾只停本次启动的进程，由 runner 负责）。
- **退出码**（写在脚本头部注释，格式同 `assert-web-dist.ps1`）：

| 退出码 | 首行 | 含义 |
| --- | --- | --- |
| 0 | `cleanup ok` | 账套已不存在（或未给 `-Demo`），端口无监听 |
| 2 | `cleanup FAILED: refused …` / `cleanup FAILED: bad arguments …` | 参数错误或路径不允许删除；什么都没删 |
| 3 | `cleanup FAILED: account kept <path>` | 重试后账套目录仍存在 |
| 4 | `cleanup FAILED: port <n> listening pids=<列表>` | 等待后端口仍有监听 |
| 5 | `cleanup FAILED: account kept <path>; port <n> listening pids=<列表>` | 3 与 4 同时成立 |

- 兼容 powershell.exe 5.1 与 pwsh 7（模板第 13 条）；结果行（最后一行）以 `cleanup ok` 或 `cleanup FAILED:` 开头，重试行以 `cleanup try` 开头，便于日志检索。

### 2. runner 的用法（写入模板，v0.39.0 起每版 runner 照用）

```powershell
$cleanupExit = 0
try { ... } finally {
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id }
  # 收据成功才删账套；收据失败时只断言端口，账套留给处置
  $demoArg = if ($receiptOk -ne $false) { @{ Demo = $demo } } else { @{} }
  & "$ToolRoot\scripts\demo\assert-cleanup.ps1" -Port $Port @demoArg
  $cleanupExit = $LASTEXITCODE
}
if ($receiptOk -eq $false) { exit 1 }
if ($cleanupExit) { exit $cleanupExit }
```

- **退出码优先级**：`try` 内异常（照常传播）> 收据失败 1 > 清场失败 2–5。清场失败**不得**被后续步骤覆盖为 0。
- 删除前的收据要求（模板第 27 条）不变；收据失败时不删账套，仍断言端口。

### 3. 自测 `scripts/demo/selftest-cleanup.ps1`

按 `selftest-web-dist.ps1` 的结构：私有临时目录、`pwsh` 与 `powershell.exe` 两个宿主各跑一次、每场景每宿主一行 `PASS` / `FAIL`、末行 `selftest-cleanup: n/m passed, helper=<路径>`，全过 exit 0 否则 1；缺少 `-Helper` 时每个场景都 FAIL（不跳过）。每场景 ≤ 15 秒（自测传 `-Retries 1 -WaitSeconds 1`）。

| # | 场景 | 期望 |
| --- | --- | --- |
| K1 | 临时目录下的 `erp-demo-<guid>`（含文件），端口空闲 | exit 0，`cleanup ok`，目录已不存在 |
| K2 | 同 K1，但自测进程以 `FileShare.None` 打开其中一个文件 | exit 3，首行含该目录路径，目录仍存在；自测释放句柄后自行清理 |
| K3 | 无 `-Demo`；自测进程用 `TcpListener` 占住一个空闲端口 | exit 4，首行含端口与自测进程 PID |
| K4 | K2 与 K3 同时 | exit 5 |
| K5 | 临时目录下的 `keep-me-<guid>`（叶名不匹配） | exit 2，`refused`，目录与文件原样保留 |
| K6 | 叶名为 `erp-demo-<guid>`，但不在临时目录下（自测在临时目录外建一个，或传仓库路径） | exit 2，`refused`，原样保留 |
| K7 | `-Demo` 指向已不存在的 `erp-demo-<guid>`，端口空闲 | exit 0（幂等） |
| K8 | 叶名含通配字符：`erp-demo-[x]<guid>`，旁边另有 `erp-demo-x<guid>` | 只删前者，后者原样保留（`-LiteralPath`） |
| K9 | 缺少 `-Port` 或端口非 1–65535 | exit 2，`bad arguments` |

### 4. 模板 `docs/demo/TEMPLATE.md`

- 新增硬性要求 **29**（排在第 28 条之后）：“**清场 fail-closed**（S58 评审，D1131，自 v0.39.0 起）：runner 的 `finally` 必须调用 `scripts/demo/assert-cleanup.ps1`，并按上节的优先级把非 0 结果作为进程退出码；不得只记日志。开窗前的替身验证（要求 9–12）须含两个负例并留存退出码：替身演练中保持一个文件句柄使账套删不掉 → runner 非 0；占住批准端口不释放 → runner 非 0。开窗申请附 `selftest-cleanup.ps1` 在本 RC 工具树上的输出（`n/m passed`、exit 0）。”
- “收尾”一节的示例（第 168–181 行）改为调用 `assert-cleanup.ps1` 并检查 `$LASTEXITCODE`，删掉只输出“仍有监听”的写法。
- 不改其他条目。

### 5. 脚本 README 计数澄清

- 在 `docs/demo/v0.36.0`、`v0.37.0`、`v0.38.0` 的 `scripts/README.md` 中“## 文件”标题之前加一个小节“## 本版实际计数”，写明本版的场景数、基础截图数、`-scrolled` 补拍数、实拍总数与目录行数，每个数字附出处（该版 `README.md` 或 `run-through.md` 的 `path:line`）；并写一句“下文提到的‘31 个场景 / 62 张’是 v0.35.0 的计数，随脚本说明沿用，未逐版更新”。
- 已知的实拍总数：v0.36.0 74 张（`docs/demo/v0.36.0/README.md:3`）、v0.37.0 98 张（`docs/demo/v0.37.0/README.md:3`）、v0.38.0 112 张（`docs/demo/v0.38.0/README.md:21`，54 个场景、110 + 2）。其余数字由开发者从各版 README / run-through 取，不得推算；取不到的写“未记录”。
- **不改历史段落原文**，不改 v0.35.0（它的计数本来正确）。README 不在 `evidence-sha256.txt` 的覆盖范围内（该清单只覆盖 `logs/` 与 `shots/`），开发者在 PR 中用 `git grep -n "scripts/README" -- docs/demo/v0.3*/evidence-sha256.txt` 无命中作为证据。
- 模板第 29 条末尾加一句（与第 20 条 (a) 的“RC 数字自查”衔接）：每版 `scripts/README.md` 写“本版实际计数”小节，不从上一版复制计数。

## 冲突域

专属：`scripts/demo/assert-cleanup.ps1`、`scripts/demo/selftest-cleanup.ps1`（新）；`docs/demo/TEMPLATE.md`；`docs/demo/v0.36.0/scripts/README.md`、`v0.37.0/scripts/README.md`、`v0.38.0/scripts/README.md`。不改：各版本目录下的 `.ps1` / `.mjs`、`evidence-sha256.txt`、`packages/**`、CI、`scripts/slot/**`。与甲、乙线文件不相交。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | `selftest-cleanup.ps1` 在 Windows 上 K1–K9 × 两个宿主全部 PASS，exit 0；把 helper 中的退出码改成恒 0 时自测 FAIL（PR 贴一次故意破坏后的输出，不提交） | 自测输出 |
| 2 | K5、K6、K8 后目录与文件逐个存在（自测断言，不只看退出码） | 自测输出 |
| 3 | helper 头部注释列出全部退出码与首行前缀，与上表一致；`pwsh` 与 `powershell.exe` 语法检查通过 | PR 正文 + 自测 |
| 4 | 模板第 29 条与“收尾”示例按上文写入；示例中没有只输出“仍有监听”而不改退出码的分支 | diff |
| 5 | 三个脚本 README 各有“本版实际计数”小节，每个数字有 `path:line` 出处；历史段落原文未改；`git diff --stat` 只含本任务书列出的文件 | diff |
| 6 | 独立 QA 在 Demo 窗口外、Windows 本机实跑自测（两个宿主），并手动复现一次负例：用自测外的 PowerShell 占住一个端口后调用 helper，退出码 4 | QA 回执 |
| 7 | 首屏与全部 chunk ±0（不改 `packages/**`）；exact-head Full 全绿（规则 6） | Full run 链接 |
| 8 | [S59 DoD](S59.md#dod三份任务书共用逐条勾选后才能请求合并) 逐条勾选；规则 13、14、19–21 不适用（无产品代码、无 AI），PR 写明 | PR 正文 |

## 可读性

见 [S59 可读性](S59.md#可读性三份任务书共同要求)：结果行以 `cleanup ok` 或 `cleanup FAILED:` 开头，失败写明哪一项；具名函数各 ≤ 80 行，新文件各 ≤ 250 行。

## 不在范围

改写已发布版本的 runner；自动结束残留进程；把 Demo 自测接入 CI；`scripts/slot/` 工具的退出码；v0.39.0 runner 本身（由版本管理按第 29 条编写）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1131 | PROC-12 设计：<br>① 新增共用 `scripts/demo/assert-cleanup.ps1`：只删临时目录下叶名匹配 `erp-demo-*` 的账套（`-LiteralPath`，否则 exit 2 且不删），重试删除后断言目录不存在、端口无监听；退出码 0 / 2 / 3 / 4 / 5，不结束任何进程；<br>② runner 在 `finally` 调用它并把非 0 作为退出码，优先级：`try` 异常 > 收据失败 1 > 清场失败；<br>③ 新增 `selftest-cleanup.ps1`（K1–K9，两个宿主），手动运行，不进 CI；<br>④ 模板加第 29 条（自 v0.39.0 起；替身验证须含删不掉账套与端口不释放两个负例；开窗申请附自测输出），并改“收尾”示例；<br>⑤ v0.36.0–v0.38.0 脚本 README 加“本版实际计数”小节，历史原文不改，已发布脚本不改；以后每版 README 写本版计数 | 流程 / 工具（PO 提议） | 本文；v0.38.0 QA；TL 的 S59 规划要求；模板第 4、9–13、27 条 |
