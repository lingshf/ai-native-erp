# v0.39.0 Demo 计划（窗口 3 已通过，见 run-through.md）

> **状态：正式 Demo 窗口 3 已通过（`failed=none`，app 树 `107c7b8a`，工具树 `6a8b5ffb`，端口 4392，124 张）。** 证据见 [run-through.md](run-through.md)、[shots/](shots/)、[logs/](logs/)、[evidence-sha256.txt](evidence-sha256.txt)。tag 目标按 D1022③ 定为情形乙：窗口 SHA `107c7b8a`（比较输出 160 个产品文件，见 CHANGELOG）；已发布：annotated tag `v0.39.0`（tag 对象 `b9eeb3a905a7b05bd3681b0228dd053130bce445`）→ `107c7b8a`，见 CHANGELOG。以下为窗口前的计划与门 2 预演记录。

## 规则

沿用 [v0.38.0 Demo 计划](../v0.38.0/README.md) 与 [TEMPLATE.md](../TEMPLATE.md) 的全部规则（D1036 ①②③、D480、D1022；临时账套在 `%TEMP%`；AI 全程可见；不碰真实旧账与 `.bak`；绝不使用 4173）。窗口前 app 树与 tool 树各跑两次 `scripts/demo/fetch-deps.ps1`，开跑前 `gate-snapshot -Once`，并做 `-SkipCapture` 真服务预演。

**版本固定**：app 树固定为 `107c7b8a5a03363c26ebc8a2fa8159974a7a1f9e`（v0.39.0 RC），tool 树（ToolRoot）必须是含场景 56 title 修复的最终修订，**完整 40 位 SHA 在批准与留证中锁定**（待 #882 合并后填入）；**禁止**使用 `fd0071b3` 作为 ToolRoot，其场景 56 仍用 getByText 会失败；runner 从 app 树的 cwd 调用 helper，两树 helper 字节相同，但 tool 树相对 RC 另含 FAMA-45 与 FLAKY-01，两树不可互换。

**清场按模板第 29 条（PROC-12，D1131）**：runner 的 `finally` 调用 `scripts/demo/assert-cleanup.ps1`；仅当 `$receiptOk -eq $true` 时才传 `-Demo` 与 `-ReceiptFile`。助手只输出 `cleanup ok` 或 `cleanup FAILED: …`，**不输出** `demo-account removed`，本计划不沿用该旧标记。退出码：0 ok，2 参数错误或拒绝，3 账套删不掉，4 端口仍在监听，5 = 3 与 4，6 探测出错，7 收据未确认。注意 `cleanup ok` 在未传 `-Demo` 时只证明端口空闲，**不能单独证明账套已清除**。

预演与正式窗口都要留存三项证据：

1. **外部收据**：收据文件在账套目录之外，已落盘（路径、行数、SHA-256 写入证据）。
2. **账套已清除**：runner 传了 `-Demo` 与 `-ReceiptFile`，助手输出 `cleanup ok`、退出码 0；并独立列出该确切 `erp-demo-<GUID>` 路径此刻不存在（`Test-Path` 为 False）。
3. **端口已释放**：助手结果行与退出码（0，非 4 或 5）；窗后再列出批准端口无监听。

**证据落点**：runner 把三项写入输出的 `cleanup evidence:` 行和与收据同目录的 `cleanup-evidence.txt`（收据路径/行数/SHA-256、账套路径 `exists=`、端口 `listening=`）；`window-commands.ps1` 窗后按阶段固定路径（`dry\`、`slot\`）独立复查（每阶段收据完整、与 runner 自己的 `cleanup-evidence.txt` 行数及 SHA-256 一致、收据所指账套目录不存在、端口无监听），写 `OutDir\cleanup-evidence.txt` 并记入 `evidence-index.txt`。预演（干跑）与正式 runner 的成功路径都会留下这些证据；任一项不符则 `failed=cleanup` 且退出非零，桩测覆盖这些失败分支。

如保留 runner 自己的日志标记，只能在以上三项检查通过之后才输出。窗前须用桩环境验证三个负例：以 `FileAccess.Read` + `FileShare.Read` 持有一个账套文件句柄（收据与哈希核对仍通过，到达删除失败，应得 3，而不是收据或哈希失败的 7）；端口被占应非零；回执写失败 runner 应得 1，账套保留。并在 RC 工具树上附 `selftest-cleanup.ps1` 输出。

## 场景（在 v0.38.0 的 54 个场景之外新增，双语各 1 张，1440 px，红 / 绿）

| # | 场景 | 覆盖 |
| --- | --- | --- |
| 01 | 目录行数改为 **40**（截图名 `01-catalogue-40-…`） | MA-17、FA-22、MA-18 |
| 55 | MA-17：载入样例，一车间 55,277.78 / 53,111.11 / 53,877.55，合计 100,000.00 可见；供电上移后顺序分配法 56,000.00；先对原数字完成解读，55b 上移后只断言 56,000.00 与旧答“输入已更改”提示；100,000.00 是每种方法下两个车间的合计 | FAMA-42 |
| 56 | 维度页：每行“✦ 解读”，一个面板开着时其他行 ✦ 禁用并提示“先收起当前解读”（断言 COST ✦ 按钮的 title 属性，而非页面文本） | AI-29 |
| 57 | FA-22：载入样例，第 1 年计入损益 590,000.00、减值 70,000.00、第 4 年摊销 110,344.83；勾选减值但无资本化支出时的提示；解读 | FAMA-43 |
| 58 | MA-18：载入样例，甲产品 72,000.00 / 80,000.00 / 83,636.36，增量 +18,000.00；解读 | FAMA-44 |

计划总数 **58 个场景**（新增 55–58）。基础截图、`-scrolled` 补拍与总数**须在脚本 PR 里按实际数量写入 `scripts/README.md` 的“本版实际计数”节**（含来源）；这里不预报数字。每张截图须在视口内有“✦ 演示 AI”标识；断言只用页面实际显示的数字，数字以用户文档与 `textbook-walkthrough-*` 测试为准。

## tag 目标（D1022③）

```powershell
git diff --name-only <窗口 SHA> <比较提交> -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"
```

- 窗口候选：RC PR 合并后的提交（候选基线产品代码在 `181f40cecb75a2d255e46f0a0e0a2fef66853a15`）。
- tag 目标不预先固定：输出为空取日期 PR 的 squash（甲）；非空取窗口 SHA（乙）。窗口 SHA 之后合并的产品提交不属于 v0.39.0。
- 选定目标不等于打 tag 或发 Release 的授权。

## QA 走查与窗口静默

- QA 在窗口之前于安全的临时数据上空跑一遍，不作正式证据。
- 窗口期间任何会话都不得运行 node；静默名单：TL、designer、三名 developer、reviewer、QA。

## 门 2 预演（TL 批准，端口 4392，只预演）

- app = `107c7b8a5a03363c26ebc8a2fa8159974a7a1f9e`，工具树 = `07f901a9` 加本 PR 的 capture 修复；fetch-deps 运行 48718184506（app）、48718187991（工具）。
- 预演 1 在场景 57 失败：FA-22 结果区高 992 px，超过视口；预演 2 在场景 51 en 失败：公司目录分页，新生成公司不在已加载页。修复：场景 57 锚定到摊销表；`generate()` 循环点「加载更多」直到提示消失。
- 预演 3：退出码 0，`capture done shots=124`。清场三证据：收据 10 行，sha256 `cf9091fd4b04bd70444565cebf950d782ef8d55db04132497b053d55fd3d799e`；账套目录已不存在；4392 无监听。
- 门 1 自测随修复保持 33/33（假浏览器对「不在已加载的页中」提示返回 0）。
- 正式窗口的 ToolRoot 必须是包含本修复的完整 SHA（本 PR 合并提交），不得用 `07f901a9`。
- 复审（#884）发现：点「加载更多」后目录先进入自身 loading（无链接），不能靠固定时长判就绪。`generate()` 现按正向信号：提示「不在已加载的页中」出现就点「加载更多」；只有提示消失且目录内「打开」链接的 href 带 `company=` 才继续（读 href 用 500 ms 短超时，链接中途消失视为未就绪）；总等待默认 60 s（`ERP_CAPTURE_CATALOGUE_WAIT_MS` 可覆盖）。假浏览器用 `ERP_FAKE_PAGES=<页数>:<毫秒>` 模拟：未就绪时无链接；新增两条自测（2 页各 1800 ms 通过；永不出现则失败），自测 35/35。
- 预演 4（新循环首版，工具树 `174951a1`）：场景 `ma17SupportAllocation` en 失败——count 与 href 读取之间链接消失，`getAttribute` 自动等待 30 s；已改短超时。清场三证据齐全（收据 10 行 sha256 `773e1ec2…`，账套已不存在，4392 无监听）。
- 预演 5（工具树 `d0cabebd7038f990c2d208e4e5eb33ff9a73ae3e`，app `107c7b8a`，端口 4392，TL 批准重跑）：退出码 0，`capture done shots=124`。清场三证据：收据 10 行，sha256 `a4ce3d08381022dc644c418469ef445ba18ee80b9774184ef3a7598fc9fa3e9b`；账套 `erp-demo-314f491e-…` 已不存在；4392 无监听。预演 5 之后本 PR 只改文档，capture 脚本与假浏览器字节不变。
- 正式窗口前提（D1036①）：本 PR 合并后以其合并 SHA 重切工具树；该提交的 capture 与预演 5 字节相同。
- 正式窗口 1（2026-12-10，工具树 `af57de66`）：slot-run 在 `lingshf-animated-bassoon` 的 `npm ci` 出现时按 SR-C2 中止（静默期被违反，TL 已查明原因）。正式窗口 2（OutDir `demo39w-window2`）：build 0，浏览器干跑 exit 1——场景 `fa22IntangibleAssets` en，`openSample` 等「Open FA-22」30 s 超时；失败截图显示目录已回到「Company TB187 is not on the loaded pages」（无链接，有「Load more」）。根因：`generate()` 已判就绪后公司列表重取，新公司又落到已加载页之外；`openSample` 只等链接、不处理该状态。预演 5 与 zh 恰好没碰上此回落。修复：`openSample` 复用 `generate()` 的正向循环——提示在就点「加载更多」，仅当本样例链接存在且 href 带 `company=` 才点击，总等待同为 60 s；点击放在循环内（短超时 1 s，失败即视为未就绪并重查翻页，不依赖 click 的 30 s 自动等待）。假浏览器 `ERP_FAKE_RELAPSE=1`：首次读到「打开」链接后目录回落一页；新增两条自测（RELAPSE：首次通用链接 href 后回落；RELAPSE_SAMPLE：样例 href 读取后、click 前回落；旧代码均失败，新代码通过），Load more 仅限通知内按钮（`status` 内）、isEnabled 与 click 均短超时、失败即重查；新增 MORE_VANISHES 自测（按钮在 isEnabled 与 click 之间消失；旧代码失败），只把 Playwright `TimeoutError` 当作「未就绪」（`recoverable()`），其他错误（页面关闭等）原样抛出；新增 CLICK_BROKEN 自测（旧代码失败），自测 39/39。修复合并后须先做门 2 预演（D1036①），再经 TL 批准开窗口 3（新 OutDir）。
- app 仍固定 `107c7b8a`：其后 main（现 `4f3d718a`）含产品代码改动（AI 解读范围、EPS 等，不属本 RC），不能换。
