# v0.28.0 Demo 实跑记录

状态：**单次 capture 通过，证据有偏差**（偏差见 §7）。正式完整 Demo 在 D941a 加严后的脚本上经 slot-run 通过（18 张，runner exit 0）；此前的首跑（D941）与第一次正式重跑（08-en 主区 Loading...，D941a）均不作证据；同一窗口前另有 4 次因本机其他会话负载而中止的尝试（§3）。未发现产品缺陷。

## 1. SHA 角色
- Demo app SHA：`c72580d615f7d41faa80c2fce614c3893ee58091`（#666 的 squash 提交，v0.28.0 的 tag 候选，D21）。
- 脚本与 tooling：`0d83eaa9c7b7265fbafcca18f55af6435a4dc0cb`（#672 的 squash 提交，main；D941a 的加严）。脚本在时段前已合并。Git blob SHA（`git hash-object`）：`capture-v0.28.0.mjs` `fcd03e5a922dbaf5f27cf2bcff05d4960a98dbb4`，`run-v0.28.0.ps1` `0c2bc09dcf2c086a794e3d8bdd443ec472b35fa6`，`shoot-guard.mjs` `6d88efdb07bcfe33027e29cdd6719229d689fcd1`。
- 脚本从 tool 树（`demo28-tool` @ 0d83eaa）执行，app 树（`demo28-app` @ c72580d）保持干净：runner 结束时 `status=[]`。tool 树自 c45cddc 移到 0d83eaa 只涉及文档与 Demo 脚本，没有重新取依赖。

## 2. 授权与端口
协调者按 D442 授权在 c72580d 上正式 Demo，场景含 FA-5（08）与 MA-7（09），AI 须在界面可见；D941 / D941a 要求用 main 上的脚本、slot-run 完整重跑 18 张、不混入单张补拍。端口 4463（非 4173）；账套是临时 `%TEMP%\erp-demo-<guid>`，不碰 4173、真实旧账与 `.bak`。tag 与 Release 未动。

## 3. 历史尝试（均不作证据）
- **首跑（D941）**：en-green 的 `catalogueTwelve` 失败（视口假设），详见 `design/tasks/S40.md` D941。
- **第一次正式重跑**（c45cddc 脚本，slot-run exit 0，18 张）：评审发现 08-en 主区显示 Loading...、没有比率表，只有 AI 面板含 34.94 / 20.14%。原因是脚本时序（D941a），不是产品缺陷。该轮证据被本次取代；其 PR #671 的旧版本不再有效。
- **本次窗口前的 4 次尝试**（r2–r5，同一 app、tooling 0d83eaa、端口 4463）全部被本机其他会话的进程挡住，因此不是证据。其中 r2、r4、r5 没有截图产出；**r3 已进入 capture 并产生 17 张截图，之后因 counted=21 被 slot-run 中止（exit 2）**，这 17 张全部作废，没有入库：

| 尝试 | 时间（-08:00） | pre-gate | slot-run | 窗口 gate | 结果 |
| --- | --- | --- | --- | --- | --- |
| r2 | 12-04 23:32:25–23:35:41 | 0 | 2 | 0 | ABORT：步骤中出现外部计数进程（counted=1） |
| r3 | 12-04 23:36:11–23:40:52 | 0 | 2 | 0 | ABORT（counted=21），已进入 capture、产生 17 张后中止，17 张作废未入库 |
| r4 | 12-04 23:41:30–23:56:52 | 0 | 3 | 0 | 预检 15 分钟超时 |
| r5 | 12-04 23:57:29–12-05 00:13:00 | 0 | 3 | 0 | 预检 15 分钟超时 |

  被中止的运行遗留的临时账套已删除，端口已释放。协调者暂停其他会话的本地测试与浏览器任务后，r6 一次通过。SR 规则没有放宽。

## 4. 命令与结果（r6）
1. 依赖（沿用，没有新取）：app 树 `scripts\demo\fetch-deps.ps1 -Run 47487593469`（对 c72580d），tool 树 `-Run 47490053200`（对 c45cddc）：见 `logs/fetch-deps-app.log`、`logs/fetch-deps-tool.log`。
2. 开窗前 gate：`gate-snapshot.ps1 -Ports "4463,4173" -Once`：exit 0、errors=0，4463 与 4173 均无监听。
3. 窗口（00:14:16–00:16:46 -08:00，约 2.5 分钟）：app 树内
   `pwsh -NoProfile -File <tool-tree>\scripts\slot\slot-run.ps1 -OutDir <temp>\slot-demo28-r6 -StepsFile <temp>\demo28-steps.ps1 -BaseRoot <tool-tree> -Ports 4463`；步骤文件一步：`run-v0.28.0.ps1 -Shots <OutDir>\shots -Port 4463`。
   - 摘要日志：runner head = `c72580d`，tooling head = base head = `0d83eaa`；`call location ok`；静态预检 head / base 均 exit 0、新增键 0；预检连续 6 次 counted=0；`step demo28-formal exit=0 counted-after=0`；`runner done … status=[]`。
   - **slot-run exit=0**（外层退出码，已记入 `logs/gate-summary.txt` 与 `logs/slot-run-summary.log` 末行）。
   - `logs/run-formal.log`：`capture done shots=18`、`capture exit 0`、`demo-account removed (try 1)`、`port 4463 released`。
4. **窗口内每分钟快照（本次记录了退出码）**：用 `Start-Process -PassThru` 启动 `gate-snapshot.ps1 -StopFile`，结束后读取 `ExitCode`：**exit 0**，3 次快照、errors=0、timedOut=false；4463 仅在第 3 次由本 Demo 的 app（pid 33180）占用，4173 全程无监听。slot-run 自带快照 3 次，exit 0、errors=0。

## 5. 场景（18 张，全部可见演示 AI 标识：`badgeVisible=true`）
01 目录 12 项（zh 1440×1500，en 按实测高度加高，不裁切）；02 弹性预算；03 资本预算；04 FA-4 间接法；05 付款候选；06 教学关闭；07 提问后焦点在回答上；**08 FA-5 财务比率**（2026-01：流动比率 34.94、净资产收益率 20.14%、杜邦 44.44% × 0.44 × 1.03）；**09 MA-7 作业成本法**（分配率 1,000.00 / 200.00 / 10.00；A 128.00 对 150.00，B 360.00 对 250.00）。每个场景中文（红）与英文（绿）各一张；`shots/capture-log.json` 记录语言、主题、教学开关。

D941a 的结果：`shoot` 在截图前后都核对没有加载态，08 还要求可见比率表中的单元格为 34.94 与 20.14%。本次 08-en 主区已显示“Ratio analysis”的偿债能力表，不再是 Loading...；右侧 AI 面板同时显示 34.94 / 20.14%。

## 6. 观察（非阻塞，归 S41 回顾的改进项）
- 08（zh 与 en）：右侧 AI 面板展开时遮住了比率表的数值列（en 里 Numerator 列被切到边缘）。这一条交设计排期。
- 09（en）视口内只露出输入区，结果表在折叠线下方；如要截到结果表，下次加高视口。
- en 版演示用的 MA-7 样例产品与作业名是中文（样例数据本身如此），不是缺陷。
- slot-run 的 build 门禁在窗口内重新构建了 web dist（dist 检查通过）。

## 7. 偏差与缺失（逐项）
- 本次**窗口内每分钟快照的退出码已记录**（exit 0）。上一轮（第一次正式重跑）没有记录它；那一轮的 slot-run 自带快照 exit 0、errors=0 已留存，TL 接受过。
- **原始 TSV 与清理前证据的去向**：两轮窗口的原始 TSV 都还保存在本机 `%TEMP%`（第一轮 `demo28-logs2\gate-snapshots*.tsv` 与 `slot-demo28-20261204\`，本轮 `demo28-r6\` 与 `slot-demo28-r6\`，另有 r2–r5 的 `demo28-rN\`、`slot-demo28-rN\`），**没有入库**：其中的 `excluded.tsv`、`processes.tsv`、per-minute TSV 含其他会话的命令行与本机路径。入库的是脱敏的汇总（`logs/`），排除进程只保留规则计数（本次 `excluded.tsv` 共 140 个数据行：SR-X2=98、SR-X3=14、SR-X5=14、SR-X6=14；对应去重后的 PID 数分别为 7 / 1 / 1 / 1（共 10 个 PID））。本机临时目录不是持久存储，评审若要看原始行，请在清理前向我索取。
- 另有 4 次中止尝试（§3），其间的外部计数进程来自本仓库的其他会话；协调者暂停它们之后才通过。没有放宽 SR 规则。
- 窗口内是否仍有无关进程影响耗时：排除项均为系统或无仓库证据的进程；本 Demo 不作性能结论，截图未见异常。
- 取包时点未留存时间戳（依赖来自上述 workflow run，时间可在 GitHub 查到）。
- 首跑与第一次正式重跑的原始日志不入库，只保留 §3 的摘要。

结论标签：**单次 capture 通过，证据有偏差。**

## 8. 下次要求
- 每分钟快照必须记录退出码（本次已做）。
- 开窗前先确认其他会话已静默；窗口内出现外部计数进程时按 SR 规则中止，不放宽。

## 9. 证据文件
`shots/*.png`（18 张）、`shots/capture-log.json`、`logs/*`；SHA-256 与字节数见 `evidence-sha256.txt`（文本按 LF）。日志已脱敏：`<user-home>`、`<app-tree>`、`<tool-tree>`、`<temp>`。
