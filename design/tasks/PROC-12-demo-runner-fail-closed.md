# PROC-12 Demo runner 清场 fail-closed 与脚本 README 历史计数澄清（S59）

- 本文设计 D1131（PO 提议，待评审）。排入 [S59](S59.md) 第 ③ 项，丙线。
- 基线：main `68dd4c3`。开工时重核“现状”，不符时停下报 PO，按事实改任务书（规则 18）。
- 不改 `packages/**`、CI、迁移与 `scripts/test-shard-weights.json`；不改任何已发布版本目录下的 `.ps1` / `.mjs`。独立 QA：**需要**（Windows 本机跑自测与负例）。**须在 Demo 窗口外合并**（D1127 ⑥）。

## 来由

v0.38.0 QA 指出：Demo runner 删除临时账套失败、或端口在收尾后仍有监听时，只在日志里写一行，进程仍以 0 退出（[run-through](../../docs/demo/v0.38.0/run-through.md)）。门禁以退出码判定“清场完成”，于是残留账套或残留服务会被当作成功，下一次窗口才暴露，也可能让下一次窗口误写到旧服务上。TL 要求 S59 修复：**清场失败时不得以 0 退出**。

同一次评审还指出，v0.36.0 起每版脚本 README 都是从上一版复制的，“文件”一节仍写 v0.35.0 的“31 个场景 / 62 张”，读者会误以为是本版计数。

## 现状（main `68dd4c3`）

- `docs/demo/v0.38.0/scripts/run-v0.38.0.ps1:64–81`，`finally` 中依次是：
  - 先停本次启动的服务，等 2 秒；
  - 删除前只用 `-like "erp-demo-*"` 比对叶名（第 67 行），不检查路径位置，也不检查重解析点；
  - 收据写成功后删除账套，用的是非 `-LiteralPath` 的 `Remove-Item -Recurse`，重试 5 次，失败只输出 `cleanup try N failed: <异常类型>`（第 73–76 行）；
  - 端口用 `Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue` 探测，不限地址，但探测出错会被当成“已释放”；仍在监听时只输出 `port still listening`（第 79 行）；
  - `finally` 之后唯一的 `exit 1` 只针对收据**明确失败**（`$receiptOk -eq $false`，第 81 行）。

  `try` 块内的异常在 `finally` 之后照常传播，进程非 0 退出，这一点不需要改。
- `docs/demo/TEMPLATE.md`：硬性要求 1–28（第 28 条在第 35 行）；“收尾”一节（第 168 行起）的示例删除账套用 `-ErrorAction Stop`（第 175 行），但端口检查只输出“端口 … 仍有监听”（第 177 行），不改退出码；“替身验证”在第 183 行起。
- 共用 Demo 工具在 `scripts/demo/`：`assert-web-dist.ps1`（头部注释列出每个退出码与一行输出前缀，兼容 powershell.exe 5.1 与 pwsh 7）与 `selftest-web-dist.ps1`（在私有临时目录构造场景，分别在 `pwsh` 与 `powershell.exe` 子进程里运行，每场景每宿主一行 `PASS` / `FAIL`，末行 `n/m passed`，全过 exit 0 否则 1）。自测手动运行，不进 CI。
- 脚本 README 的过时计数见 [S59 现状](S59.md#现状main-68dd4c3)。

## 设计（D1131）

### 1. 共用清场断言 `scripts/demo/assert-cleanup.ps1`

```
assert-cleanup.ps1 -Port <int> [-Demo <path> -ReceiptFile <path>] [-Retries 5] [-WaitSeconds 10] [-SimulateProbeFailure]
```

原则：**删除要有正向授权，端口必须证明已释放；任何一项无法证明都按失败处理，不得 exit 0。**

**参数。**
- `-Port` 必填，取值 1–65535。
- `-Demo` 与 `-ReceiptFile` 必须同时给或同时不给。只给其中一个时 exit 2（`bad arguments`），不删任何东西。
- `-SimulateProbeFailure` 只供自测使用：让端口探测抛异常。模板与 runner 不得传入这个参数；评审时用 `git grep` 核对。

**删除授权。** 下面四项检查全部通过后才开始删除。任一项不通过，就什么都不删，账套原样保留。
1. **收据正向确认**（格式见 `docs/demo/v0.38.0/scripts/run-lib.ps1:20–35`，模板第 27 条）。`-ReceiptFile` 必须满足：
   - 文件存在；
   - 首行以 `account=<-Demo 的叶名> ` 开头；
   - 末行为 `files=<N>`；
   - 首末两行之间恰好有 N 行，且每行都是三个以制表符分隔的字段（相对路径、字节数、SHA-256）。
   - **收据在删除树之外**：`GetFullPath(-ReceiptFile)` 不得等于 `D`，也不得以 `D + 分隔符` 开头（OrdinalIgnoreCase）。runner 把收据写在截图旁（`run-lib.ps1:18`）。收据在树内时 exit 7（`receipt inside account`）。
   - **清单与账套逐一对应**（只读核对，在第 2、3 项通过后、删除前完成，避免枚举顺着重解析点走出账套）：
     - 用与 `Write-AccountReceipt` 相同的方式枚举 `D`：`Get-ChildItem -LiteralPath D -Recurse -File -Force`，相对路径取法同 `run-lib.ps1:25`。
     - 实际文件的相对路径集合与收据列出的集合必须完全相等（OrdinalIgnoreCase，不多不少）。
     - 每个文件的字节数与 SHA-256 都与收据一致。
     - 任一项不符，或枚举、哈希出错时，exit 7（`receipt does not match account <首个差异>`）。
     - 账套已不存在（第 4 项）时跳过这一步。
   - 仅靠同名叶和行数不算确认。
   - 不满足时 exit 7，结果行为 `cleanup FAILED: receipt not confirmed <原因>`。
   - 收据失败或缺失都不授权删除。“收据步骤没有执行”和“收据步骤失败”同样处理。
2. **规范路径**：
   - 令 `D = [IO.Path]::GetFullPath(-Demo)`，`T = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())`，比较时去掉 T 末尾的分隔符。
   - `D` 的父目录必须**恰好**等于 `T`（OrdinalIgnoreCase）。只是位于 T 下面的更深层目录不行；含 `..` 的路径先规范化再比较，所以越出 TEMP 的写法会被拒绝。
   - 叶名必须完整匹配 `^erp-demo-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`（不区分大小写；runner 用 `"erp-demo-" + [guid]::NewGuid()` 生成，见 `TEMPLATE.md:53`、`run-v0.38.0.ps1:22`）。这样通配字符不会出现在叶名里。
   - 不满足时 exit 2，结果行为 `cleanup FAILED: refused <path> <原因>`。
3. **重解析点**：
   - `D` 本身是重解析点（junction 或符号链接）时拒绝，exit 2。
   - 用不跟随重解析点的方式（`[IO.DirectoryInfo]` 逐层枚举，遇到 `FileAttributes.ReparsePoint` 就不进入）遍历 `D` 的整棵树；树里出现任何重解析点也拒绝，exit 2。
   - 原因：powershell.exe 5.1 的 `Remove-Item -Recurse` 可能顺着 junction 删除目标目录里的内容。
4. **路径不存在**：收据确认通过、`D` 不存在时，视为已删除，可以幂等地重复调用。

**删除。**
- 四项检查都通过后，用 `Remove-Item -LiteralPath D -Recurse -Force -ErrorAction Stop` 删除，最多重试 `-Retries` 次，每次间隔 2 秒，每次失败输出一行 `cleanup try N failed: <异常类型>`。
- 每次重试前重新做第 2、3 项检查。
- 最后用 `Test-Path -LiteralPath D` 断言目录已不存在。

**端口。**
- **探测覆盖所有本机地址**：在 `-WaitSeconds` 内每秒调用一次 `[Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()`，按端口过滤。它覆盖 IPv4 与 IPv6 的任意地址、回环地址和具体地址（`0.0.0.0`、`127.0.0.1`、`::`、`::1` 等），不依赖 PowerShell 模块（模板第 13 条）。旧 runner 用 `Get-NetTCPConnection -LocalPort`，同样不限地址（`run-v0.38.0.ps1:79`）；新写法不能比它窄。
- **PID 只用于报告**：仍有监听时，用 `Get-NetTCPConnection -LocalPort -State Listen` 补充监听进程的 PID。查不到时写 `pids=unknown`，仍按“仍在监听”处理，exit 4。
- **探测失败不等于没有监听**：`GetActiveTcpListeners()` 抛异常时，exit 6，结果行为 `cleanup FAILED: port probe error <异常类型>`。不得像旧 runner 那样用 `-ErrorAction SilentlyContinue` 把错误吞成“已释放”。
- **不结束任何进程**（模板第 4 条）：收尾只停本次启动的进程，这由 runner 负责。

**退出码。** 写在脚本头部注释里，格式同 `assert-web-dist.ps1`。多项同时失败时，取表中靠上的那一项作为退出码，结果行列出全部失败项。

| 退出码 | 结果行前缀 | 含义 |
| --- | --- | --- |
| 2 | `cleanup FAILED: bad arguments …` / `cleanup FAILED: refused …` | 参数错误，或路径不允许删除；什么都没删（refused 时仍探测端口，结果写在同一行） |
| 7 | `cleanup FAILED: receipt not confirmed …` | 收据未通过正向确认；什么都没删（仍探测端口） |
| 6 | `cleanup FAILED: port probe error …` | 端口探测出错，无法证明端口已释放 |
| 5 | `cleanup FAILED: account kept <path>; port <n> listening pids=…` | 3 与 4 同时成立 |
| 4 | `cleanup FAILED: port <n> listening pids=…` | 等待后端口仍有监听 |
| 3 | `cleanup FAILED: account kept <path>` | 重试后账套目录仍存在 |
| 0 | `cleanup ok` | 已证明：账套已删除或不存在（或未给 `-Demo`），并且探测成功、端口无监听 |

- 兼容 powershell.exe 5.1 与 pwsh 7（模板第 13 条）。
- 结果行（最后一行）以 `cleanup ok` 或 `cleanup FAILED:` 开头，重试行以 `cleanup try` 开头，便于日志检索。

### 2. runner 的用法（写入模板，v0.39.0 起每版 runner 照用）

```powershell
$cleanupExit = 0; $receiptOk = $null
try { ... } finally {
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id }
  if ($demo -and (Test-Path -LiteralPath $demo)) {
    try { Write-AccountReceipt $demo $ReceiptFile; $receiptOk = $true }
    catch { "account receipt FAILED, account kept at ${demo}: $($_.Exception.Message)"; $receiptOk = $false }
  }
  $cleanupArgs = @{ Port = $Port }
  # 只有收据正向成功才授权删除；$null（未执行）与 $false（失败）都不授权
  if ($receiptOk -eq $true) { $cleanupArgs.Demo = $demo; $cleanupArgs.ReceiptFile = $ReceiptFile }
  & "$ToolRoot\scripts\demo\assert-cleanup.ps1" @cleanupArgs
  $cleanupExit = $LASTEXITCODE
}
if ($demo -and $receiptOk -ne $true -and (Test-Path -LiteralPath $demo)) { "account kept without a confirmed receipt: $demo"; exit 1 }
if ($cleanupExit) { exit $cleanupExit }
```

- **授权条件是 `$receiptOk -eq $true`**，不是 `-ne $false`：收据步骤未执行（`$null`）时也不删除。助手还会再独立核对一遍收据文件（第 1 节第 1 项），两道检查都通过才删除。
- **退出码优先级**：
  1. `try` 内的异常照常传播，最先生效；
  2. 账套存在但收据未确认，退出码 1；
  3. 清场失败，退出码 2–7。
  - 清场失败**不得**被后续步骤覆盖为 0。
- 模板第 27 条“删除前先写收据”的要求不变。收据未确认时不删账套，但仍断言端口。

### 3. 自测 `scripts/demo/selftest-cleanup.ps1`

按 `selftest-web-dist.ps1` 的结构编写：
- 在私有临时目录里构造场景。`D` 必须是 TEMP 的直接子目录，所以自测在真实 `GetTempPath()` 下建 `erp-demo-<新 GUID>`，并在 `finally` 里自行清理。
- `pwsh` 与 `powershell.exe` 两个宿主各跑一次，每个场景在每个宿主上输出一行 `PASS` / `FAIL`。
- 末行为 `selftest-cleanup: n/m passed, helper=<路径>`；全部通过时 exit 0，否则 exit 1。
- 缺少 `-Helper` 时每个场景都判 FAIL，不跳过。
- 每个场景 ≤ 15 秒；自测调用助手时传 `-Retries 1 -WaitSeconds 1`。
- 带“原样保留”的场景都要逐个断言目录、文件与链接目标仍然存在，不能只看退出码。
- 有效收据由自测按 `run-lib.ps1:20–35` 的格式生成。

| # | 场景 | 期望 |
| --- | --- | --- |
| K1 | `erp-demo-<guid>`（含文件），有效收据，端口空闲 | exit 0，`cleanup ok`，目录已不存在 |
| K2 | 同 K1，但调用助手前，自测进程以 `FileAccess.Read` + `FileShare.Read` 打开其中一个文件，助手返回后才关闭。这样持有时哈希可以成功，删除仍被拒绝；不得用 `FileShare.None`，否则收据核对会先 exit 7 | exit 3，结果行含目录路径，目录仍存在；另断言输出里没有 `receipt` 失败 |
| K3a–d | 无 `-Demo`；自测进程用 `TcpListener` 分别监听 `127.0.0.1`、`0.0.0.0`、`::1`、`::`（IPv6 不可用的机器上 c、d 判 FAIL 并写明原因，不跳过） | 四例都 exit 4，结果行含端口 |
| K4 | K2（只读共享句柄）与 K3a 同时 | exit 5 |
| K5 | `-SimulateProbeFailure`，端口空闲 | exit 6，绝不为 0；另测同时带 K1 的账套：账套照常删除，仍 exit 6 |
| K6a–h | 收据：a 文件不存在；b 空文件；c 首行叶名与 `-Demo` 不同；d `files=` 与行数不符；e 收据文件位于 `D` 内；f 账套多一个收据未列出的文件；g 收据列出的文件在账套中不存在；h 某文件字节数相同但 SHA-256 不同 | 八例都 exit 7，账套与文件原样保留 |
| K7 | 叶名不匹配：`keep-me-<guid>`、`erp-demo-x`（非 GUID）、`erp-demo-[x]<guid>` | 都 exit 2（`refused`），原样保留；`erp-demo-[x]<guid>` 旁边的 `erp-demo-x<guid>` 也原样保留 |
| K8 | 位置不对：`TEMP\sub\erp-demo-<guid>`（不是直接子目录）；TEMP 之外的 `erp-demo-<guid>`；`TEMP\erp-demo-<guid>\..\..\<外部目录名>` | 都 exit 2，原样保留 |
| K9 | `D` 本身是 junction（名为 `erp-demo-<guid>`，指向 TEMP 外含文件的目录） | exit 2；junction、目标目录与其中的文件都原样保留 |
| K10 | `D` 是普通目录，里面有一个指向 TEMP 外含文件目录的 junction | exit 2；`D`、junction、外部目录与其中的文件都原样保留 |
| K11 | 收据有效，但 `-Demo` 指向不存在的 `erp-demo-<guid>`，端口空闲 | exit 0（幂等） |
| K12 | 参数错误：缺 `-Port`；`-Port 0`；`-Port 65536`；只给 `-Demo`；只给 `-ReceiptFile` | 都 exit 2（`bad arguments`），不删除任何东西 |

junction 用 `New-Item -ItemType Junction` 创建（两个宿主都可用，不需要管理员权限）。

### 4. 模板 `docs/demo/TEMPLATE.md`

- 新增硬性要求 **29**（排在第 28 条之后）：“**清场 fail-closed**（S58 评审，D1131，自 v0.39.0 起）：runner 的 `finally` 必须调用 `scripts/demo/assert-cleanup.ps1`，并按上节的优先级把非 0 结果作为进程退出码；不得只记日志。开窗前的替身验证（要求 9–12）须含三个负例并留存退出码：保持一个文件句柄使账套删不掉（以 `FileAccess.Read` + `FileShare.Read` 打开，收据与哈希核对仍能通过，不得用 `FileShare.None`）→ 助手 exit 3、runner 非 0；占住批准端口不释放 → runner 非 0；让收据写入失败 → runner exit 1，账套保留，助手未收到 `-Demo`。开窗申请附 `selftest-cleanup.ps1` 在本 RC 工具树上的输出（`n/m passed`、exit 0）。”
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
| 1 | `selftest-cleanup.ps1` 在 Windows 上 K1–K12（含子例）× 两个宿主全部 PASS，exit 0。PR 贴三次故意破坏后的输出，破坏改动不提交：<br>① 助手恒 exit 0；<br>② 去掉收据确认；<br>③ 端口探测改回 `-ErrorAction SilentlyContinue` 并只查 `127.0.0.1`。<br>每次破坏都至少使对应的 K 例 FAIL | 自测输出 |
| 2 | K6、K7、K8、K9、K10 后，目录、文件、junction 与外部目标逐个存在（自测断言，不只看退出码） | 自测输出 |
| 2′ | 模板示例按 `$receiptOk -eq $true` 授权删除；替身演练的三个负例各留存退出码：删不掉用 `Read`/`FileShare.Read` 持有句柄，助手 exit 3；端口占用；收据失败 exit 1 | diff + 替身日志 |
| 3 | helper 头部注释列出全部退出码与首行前缀，与上表一致；`pwsh` 与 `powershell.exe` 语法检查通过 | PR 正文 + 自测 |
| 4 | 模板第 29 条与“收尾”示例按上文写入；示例中没有只输出“仍有监听”而不改退出码的分支 | diff |
| 5 | 三个脚本 README 各有“本版实际计数”小节，每个数字有 `path:line` 出处；历史段落原文未改；`git diff --stat` 只含本任务书列出的文件 | diff |
| 6 | 独立 QA 在 Demo 窗口外、Windows 本机实跑自测（两个宿主），并手动复现两个负例：<br>① 用自测外的 PowerShell 在 `[::]` 上占住一个端口后调用助手，退出码 4；<br>② 对一个 `erp-demo-<guid>` 调用助手，同时传 `-Demo` 与指向不存在文件（位于 TEMP 中账套目录之外）的 `-ReceiptFile`，退出码 7，目录仍在。只传 `-Demo` 应为 2（参数错误），不算本负例 | QA 回执 |
| 7 | 首屏与全部 chunk ±0（不改 `packages/**`）；exact-head Full 全绿（规则 6） | Full run 链接 |
| 8 | [S59 DoD](S59.md#dod三份任务书共用逐条勾选后才能请求合并) 逐条勾选；规则 13、14、19–21 不适用（无产品代码、无 AI），PR 写明 | PR 正文 |

## 可读性

见 [S59 可读性](S59.md#可读性三份任务书共同要求)：结果行以 `cleanup ok` 或 `cleanup FAILED:` 开头，失败写明哪一项；具名函数各 ≤ 80 行，新文件各 ≤ 250 行。

## 不在范围

改写已发布版本的 runner；自动结束残留进程；把 Demo 自测接入 CI；`scripts/slot/` 工具的退出码；v0.39.0 runner 本身（由版本管理按第 29 条编写）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1131 | PROC-12 设计：<br>① 新增共用 `scripts/demo/assert-cleanup.ps1`，删除要有正向授权：<br>• 收据文件正向确认：首行叶名、`files=N` 与行数一致；收据位于删除树之外；清单与账套逐一对应（路径集合相等，字节数与 SHA-256 一致）。否则 exit 7；<br>• 规范路径的父目录恰为 TEMP，叶名为 `erp-demo-<GUID>`；<br>• 自身与树内都没有重解析点，否则 exit 2。<br>未授权时什么都不删。删除后断言目录不存在。端口用 `GetActiveTcpListeners()` 覆盖所有本机地址；探测出错时 exit 6，不当作已释放。退出码 0 / 2 / 3 / 4 / 5 / 6 / 7；不结束任何进程；<br>② runner 只在 `$receiptOk -eq $true` 时传 `-Demo`，并把非 0 作为退出码。优先级：`try` 异常 > 账套存在但收据未确认（1）> 清场失败（2–7）；<br>③ 新增 `selftest-cleanup.ps1`（K1–K12，两个宿主，含地址覆盖、探测失败、收据、路径越界与 junction 负例），手动运行，不进 CI；<br>④ 模板加第 29 条（自 v0.39.0 起；替身验证须含删不掉（只读共享句柄，助手 exit 3）、端口占用与收据失败三个负例；开窗申请附自测输出），并改“收尾”示例；<br>⑤ v0.36.0–v0.38.0 脚本 README 加“本版实际计数”小节，历史原文不改，已发布脚本不改；以后每版 README 写本版计数 | 流程 / 工具（PO 提议） | 本文；v0.38.0 QA；TL 的 S59 规划要求；#871 评审；模板第 4、9–13、27 条 |
