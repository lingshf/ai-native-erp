# v0.29.0 Demo 实跑记录

状态：**单次正式 capture 通过，22 张**。D442 窗口内，同一 slot-run 入口先干跑一次（exit 0，不作证据），再正式运行一次（exit 0，不重试、运行中不改脚本）。未发现产品缺陷；偏差见 §6。

## 1. SHA 角色
- Demo app SHA 与 tooling SHA 相同：`735c214617d10d493462a6ab8e34a3a7464b21e1`（#678 的 squash 提交，v0.29.0 的 tag 目标，TL 决定；含 #679 PANEL-01 与 hotfix #681）。
- app 树（`demo29-app`）与 tool 树（`demo29-tool`）是同一 SHA 的两个独立工作树；tool 树提供脚本，slot-run 以 app 树为 cwd（避开 SLOT-04）。runner 结束时 `status=[]`（app 树无改动）。
- 脚本 Git blob SHA（`git hash-object`）：`capture-v0.29.0.mjs` `56d1944a46663e138f7be20b27625e16160c605d`，`run-v0.29.0.ps1` `d00f83703037a99f296ca92645129831985d4d1f`，`shoot-guard.mjs` `6d88efdb07bcfe33027e29cdd6719229d689fcd1`，`steps-v0.29.0.ps1` `5005c043d77b763e985fde33cf1daaf26d0f2c20`；与评审通过的版本一致。

## 2. 授权与端口
协调者按 D442 开窗并批准端口 4471（非 4173）；FLAKE-13 已暂停，本机其他会话不跑负载。账套是临时 `%TEMP%\erp-demo-<guid>`，不碰 4173、真实旧账与 `.bak`。tag 与 Release 未动。

## 3. 命令与结果
1. 依赖：两个工作树各自 `npm ci`；app 树 `npm run build`（`assert-web-dist` 要求 dist 比 HEAD 提交新，通过）。本次没有使用 `fetch-deps.ps1`。
2. 开窗前直接预演：tool 树 `run-v0.29.0.ps1 -SkipCapture -Port 4471`（cwd 在 app 树）：起应用、seed、清理均 exit 0。
3. 窗口内干跑（不是证据）：同一 slot-run 入口、独立 OutDir：exit 0，22 张。
4. 窗口内正式运行（19:40:08–19:43:01 -08:00，约 3 分钟）：app 树内
   `pwsh -NoProfile -File <tool-tree>\scripts\slot\slot-run.ps1 -OutDir <temp>\slot-demo29 -StepsFile <tool-tree>\docs\demo\v0.29.0\scripts\steps-v0.29.0.ps1 -BaseRoot <tool-tree> -Ports 4471`，环境变量 `ERP_DEMO_PORT=4471`。
   - 摘要日志（`logs/slot-run-summary.log`）：runner head = tooling head = base head = `735c214`；`call location ok`；静态预检 head / base 均 exit 0、新增键 0；预检连续 6 次 counted=0；`step demo-v0.29.0 exit=0 counted-after=0`；`runner done … status=[]`。
   - **slot-run exit=0**；自带快照 3 次，rows=12，errors=0，exit=0（`logs/gate-summary.txt`）；4471 仅在第 3 次由本 Demo 的 app 占用，4173 全程无监听。
   - `logs/run-formal.log`：`capture done shots=22`、`capture exit 0`、`demo-account removed (try 1)`、`port 4471 released`。

## 4. 场景（22 张，全部可见演示 AI 标识：`badgeVisible=true`）
01 目录 **14 行**（zh 红 / en 绿，1440 px）；02 弹性预算；03 资本预算；04 FA-4 间接法（经“打开”链接，等 href 含 `company=` 再点）；05 付款候选；06 教学关闭；07 提问后焦点在回答上；08 FA-5 比率；09 MA-7 作业成本法；**10 FA-6 银行存款余额调节表**；**11 MA-8 分步法对照**。每个场景中文（红）与英文（绿）各一张；`shots/capture-log.json` 记录语言、主题、教学开关。

10、11 的格子判据由脚本在截图前后各核对一次（绑定到企业侧 / 银行侧，或行 × 列），任一格缺失、被遮挡或不等于期望值即失败；本次全部通过：
- 10（FA-6）：企业侧与银行侧“调节后余额”均为 62,000.00，完整在视口内，AI 面板让位（D947，≥1,180 px），不遮挡。
- 11（MA-8）：完工产品成本 44,100.00 / 43,680.00，月末在产品 10,380.00 / 10,800.00（加权平均 / 先进先出）四格完整在视口内，不被面板遮挡。

人工抽看了 10（zh）与 11（en）两张：面板在右侧，主内容在 ≈1,020 px 处收束，四个核对格都在可见区域内。

## 5. 与 v0.28.0 的对照
v0.28.0 的 08（FA-5）里 AI 面板遮住比率表数值列，交设计排期；v0.29.0 的 PANEL-01（#679，D947）让位后，本次逐格核对的 10、11 不再被遮挡。08 / 09 没有逐格核对，只有 AI 标识与加载态检查。

## 6. 偏差与观察
- **每分钟快照**用的是 slot-run 自带的 3 次快照（exit 0、errors=0）；没有另起一个独立的 `gate-snapshot.ps1` 进程。
- **原始 TSV 未入库**：`excluded.tsv`、`processes.tsv`、快照 TSV 含其他会话的命令行与本机路径，仍在本机 `%TEMP%\slot-demo29\`，不是持久存储；评审要看原始行请在清理前向我索取。入库的是脱敏摘要（`logs/`）：`excluded.tsv` 共 160 个数据行（SR-X2=112、SR-X3=16、SR-X5=16、SR-X6=16）；首次预检列出的去重 PID 为 10 个（7 / 1 / 1 / 1），均为系统或无仓库证据的进程。
- 取包时点未留存时间戳（依赖来自 `npm ci`，锁文件固定）。
- 观察（非阻塞）：11（en）的对照表右侧“Difference”列在表格内部被横向裁切（表格内滚动，不是面板遮挡）；核对的四格均不受影响。
- 没有失败的尝试：窗口内一次通过，没有被中止的运行。窗口前的干跑与本地自查都不是证据。

## 7. 证据文件
`shots/*.png`（22 张）、`shots/capture-log.json`、`logs/*`；SHA-256 与字节数见 `evidence-sha256.txt`（文本按 LF）。日志已脱敏：`<user-home>`、`<app-tree>`、`<tool-tree>`、`<temp>`。
