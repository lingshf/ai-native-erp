# v0.53.0 Demo 运行记录（第 3 次正式运行通过；前 2 次失败 + 1 次探针）

## 1. SHA 角色

| 角色 | SHA |
| --- | --- |
| 应用树（被演示的产品） | `ff20fc8f94f0b9e9cd092976d296d7027b795b91`（RC [#1194](https://github.com/lingshf/ai-native-erp/pull/1194) 合并提交，即 v0.53.0 的 tag 目标） |
| 工具树（脚本与 slot 门禁，运行时） | `f9c169abfb32b3fcfa1913019575325d5cbebf73`（含 [#1203](https://github.com/lingshf/ai-native-erp/pull/1203) 的置顶栏修复；应用树与工具树是两个不同的 worktree，SLOT-04） |
| 产品终点 | `034e6464`（[#1191](https://github.com/lingshf/ai-native-erp/pull/1191)、[#1192](https://github.com/lingshf/ai-native-erp/pull/1192)） |

`packages/` 核对：`git diff 034e6464 ff20fc8f -- packages` 只有一个文件：`packages/infra/test/tooling/bundle-compare.test.ts`（+61/−2，来自 [#1197](https://github.com/lingshf/ai-native-erp/pull/1197)，测试）。限定为 `packages/*/src` 则无差异：Demo 演示的产品代码与产品终点 `034e6464` 相同。

runner 日志：`runner start head=ff20fc8f… status=[]`、`tooling head=f9c169ab…`、`base head=f9c169ab… status=[]`（见 `logs/slot-run-summary.log`）。

## 2. 授权与端口

- 在 Team Leader 授予的规则 16 窗口（D1253）内进行；演示端口 4412，演示账套是临时账套，位于 `%TEMP%`，运行后删除（`exists=False`）。
- 不连 4173 账套，不碰真实旧账与 `.bak`；4195/4400/4411/4413 未动。
- 正式运行没有设置 `ERP_CAPTURE_SURVEY`，也没有设置 `ERP_CAPTURE_SCENES`。
- 本机 4393 是本角色的本地部署。slot 门禁（SR-C2）把它计为 1 个 node 进程，所以第 3 次运行前经 TL 批准，按字面 PID 停止它；运行结束后用同一构建（`dep-main-10d22fa8`）、同一环境变量与数据库重启，`http://127.0.0.1:4393` 返回 HTTP 200，监听进程即新进程。

## 3. 必须披露的失败与探针

| 次 | 结果 | 原因 |
| --- | --- | --- |
| 1 | browser-dry 在场景 138（FA-40，en-green-1440）失败：“result table is covered by header” | **脚本（工具）缺陷，不是产品缺陷**：结果区 `.fvm-results-body` 高 856 px，视口 900 px，页面随窗口滚动，顶部有 48 px 的置顶应用栏；`revealTop` 与 `settleTop` 把元素放在 y=44，被栏盖住。 |
| 探针 | 单场景 138（en 与 zh），端口 4412 | 经 TL 批准；确认是上面的工具缺陷。修复 [#1203](https://github.com/lingshf/ai-native-erp/pull/1203)（只改脚本，带 screen.selftest 回归用例；评审 APPROVE、CI 通过后由 TL 合并）后探针通过。 |
| 2 | browser-dry 通过（464 张）；slot-run 在预检（precheck）退出码 3 | 不是场景失败：slot 门禁等了 15 分钟后超时，原因是 4393 的 node 进程被计入“其它 node 进程”。当时窗口授权不含停 4393，所以我没有擅自停止，而是上报。 |
| 3 | **通过** | 本记录。TL 批准停 4393 并在结束后恢复。 |

没有改过产品代码。第 3 次与第 2 次用同一提交、同一脚本；脚本只在第 1 次失败后按 #1203 改过一次。

## 4. 第 3 次（正式）运行

- 窗口：2026-12-22 21:39:30 至 23:04:24（PST），`window end … failed=none`。
- 命令：`pwsh -NoProfile -File <tool>\docs\demo\v0.53.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence> -Port 4412`
- 入口脚本 sha256：`4376865fbeba6eba3d4eda284456dd634cda9acdde5518dc8b4b7bf1306af72f`（`logs/window.log`）。
- 步骤前 node 进程数：0（`logs/node-processes-before.tsv`）。

| 步骤 | 退出码 | 结束时间 |
| --- | --- | --- |
| build | 0 | 21:39:34 |
| browser-dry | 0 | 22:21:37 |
| slot-run | 0 | 23:04:23 |
| snapshot-outer | 0 | 23:04:24 |

- 门禁快照：`snapshots=43 rows=252 errors=0 timedOut=false exit=0`（`logs/gate-snapshot.stdout.log`）；slot 步骤 `exit=0 counted-after=0`。
- preflight（head 与 base）均退出 0，新增键 0、减少键 0。
- 账套收据 sha256：dry `e78a299c…`，slot `09c8d376…`（完整值见 `logs/window.log`；`logs/account-receipt-*.txt`）。
- 截图：`shots/` **464 张** PNG + `capture-log.json`（每张记 sha256，已逐张核对：不符 0、缺失 0，`FAILED-*` 0）。dry 阶段同样是 464 张，不提交。464 与假浏览器自测的预期一致（186 个场景函数，两种语言各 232 张）。
- 目录行数 78（`capture-log.json` 的 `catalogue rows`，场景 01 样例名 `01-catalogue-78-…`）。
- 新场景 138–139b（FA-40 公允价值计量、MA-38 投资组合的风险与报酬，及各自的阻断态）全部在真实浏览器里通过；此前未经证明的选择器与字段 id（`#fvm-priceA`、`#ptf-correlation`、`.fvm-results-body`、`.ptf-results-body`）因此得到证明。

### 目检抽查（桌面截图）

- 138b（en-green-1440）：“Price in market A”为 5、交易成本 3.00、运输成本 2.00，净额为 0；“Results”区只有“Interpret…”按钮和“Outside this page; change the inputs first”，没有结果表。即**整组规则触发了阻断**，不需要把触发条件改成清空必填字段（README 曾担心的风险没有发生）。
- 139b（zh-red-1440）：“相关系数”为空，页面只显示“还缺‘相关系数’，填完全部输入即显示结果。”，不出结果。
- 138、139 的桌面截图我没有逐张看；关键数字（FA-40：21.00、22.00、23.00；MA-38：14.00、12.65、16.00）由脚本的选择器与断言证明。

## 5. 已知缺口与未提交项

- 日志中的绝对路径已换成 `<app>`、`<tool>`、`<evidence>`、`%TEMP%`、`<worktrees>`、`<home>`、`<root>`（含正斜杠形式）；`slot-run-summary.log` 去掉了 `excluded pid=` 行，并把 `PSModulePath=` 的值替换为 `<redacted>`。
- 未提交：`snapshot.tsv`、`excluded.tsv`、`processes.tsv`、原始 gate-snapshot tsv，以及 dry 阶段截图、第 1、2 次失败运行的原始目录。
- 目检由评审负责；演示 AI 为脚本化输出。
- 个别高于视口的结果块只保证标题和第一行数据在视口内，截图不是整页。
- 原始证据只在本机的运行目录里，仓库中的副本即为可审计版本；`evidence-sha256.txt` 覆盖 `logs/`、`shots/` 与本文件。

## 6. 自测

#1203 修复后，capture、screen、shoot-guard 三组自测共 116 个用例全部通过（含新增的 856 px 高元素用例，该用例在修复前失败）。
