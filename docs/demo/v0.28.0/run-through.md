# v0.28.0 Demo 实跑记录

状态：**正式完整 Demo 通过（18 张），经 slot-run；首跑失败已按 D941 记录，首跑不作证据。** 未发现产品缺陷。

## 1. SHA 角色
- Demo app SHA：`c72580d615f7d41faa80c2fce614c3893ee58091`（#666 的 squash 提交，v0.28.0 的 tag 候选，D21）。
- 脚本与 tooling：`c45cddcbac0ed8252de42bab16afa520a166c002`（#668 的 squash 提交，main）。脚本在时段前已合并（D919 §10 的改进项）：`capture-v0.28.0.mjs` blob `9b2a546312d75037b58b2670225a8fbf6b40d0a7`，`run-v0.28.0.ps1` blob `0c2bc09dcf2c086a794e3d8bdd443ec472b35fa6`（`git ls-tree origin/main`，Git blob SHA）。
- 脚本是 main 上的版本，从 tool 树（`demo28-tool` @ c45cddc）执行，app 树（`demo28-app` @ c72580d）保持干净：runner 结束时 `status=[]`。

## 2. 授权与端口
协调者按 D442 授权在 c72580d 上正式 Demo，场景含 FA-5（08）与 MA-7（09），AI 须在界面可见。端口 4463（非 4173）；账套是临时 `%TEMP%\erp-demo-<guid>`，不碰 4173、真实旧账与 `.bak`。tag 与 Release 未动。

## 3. 首跑失败与重跑（D941）
- 首跑（同一 app 树、端口 4463，`-SkipCapture` 演练 exit 0、窗口前 gate exit 0，未用 slot-run）：zh-red 的 01–09 成功；en-green 的 `catalogueTwelve` 断言失败（目录高 1532 px > 1,500 px 视口）。runner exit 1，账套已删、端口已释放；未重试、未改脚本，不作证据。根因是脚本的视口假设，不是产品缺陷。
- 修复 #668（D941）：不放宽断言，视口不够时按目录实测高度加高（zh 仍 1,500）；FA-5 的数字断言前改为等待数字出现（超时即失败）。修正版在合并前用 en-only 与完整 18 张各干跑过（非证据）。
- 本次正式重跑用合并后的 main 脚本，经 slot-run，一次通过，无重试、无中途改脚本。

## 4. 命令与结果
1. 取包（开窗前）：`scripts\demo\fetch-deps.ps1 -Worktree <app-tree> -Run 47487593469`（`demo-deps-windows.yml` 对 c72580d）：exit 0，`logs/fetch-deps-app.log`；tool 树同样 `-Run 47490053200`（对 c45cddc）：exit 0，`logs/fetch-deps-tool.log`。两份日志末尾的 `exit=0` 由执行者追加。
2. 开窗前 gate：`scripts\slot\gate-snapshot.ps1 -Ports "4463,4173" -Once`：exit 0、errors=0，4463 与 4173 均 `pid=none`；开窗前也确认没有 Vitest / Playwright 进程。汇总见 `logs/gate-summary.txt`（只留汇总；其他会话的标识、路径、命令不入库）。
3. 窗口（22:43:48–22:46:39 -08:00，约 3 分钟）：app 树内
   `pwsh -NoProfile -File <tool-tree>\scripts\slot\slot-run.ps1 -OutDir <temp>\slot-demo28-20261204 -StepsFile <temp>\demo28-steps.ps1 -BaseRoot <tool-tree> -Ports 4463`；步骤文件只有一步：`pwsh.exe -NoProfile -File <tool-tree>\docs\demo\v0.28.0\scripts\run-v0.28.0.ps1 -Shots <OutDir>\shots -Port 4463`。
   - 摘要日志前三行核对：runner head = `c72580d`，tooling head = base head = `c45cddc`；`call location ok`；静态预检 head / base 都 exit 0、新增键 0。
   - runner 的外层退出码：`slot-run exit=0` 已追加进 `logs/slot-run-summary.log` 末行；日志中另有 `step demo28-formal exit=0 counted-after=0` 与 `runner done head=c72580d… status=[]`。
   - `logs/run-formal.log`：`capture done shots=18`、`capture exit 0`、`demo-account removed (try 1)`、`port 4463 released`。
4. 窗口内每分钟 gate 快照：用 `gate-snapshot.ps1 -StopFile`（3 次快照，errors=0；4463 在第 3 次由本 Demo 的 app 占用，4173 全程无监听）；slot-run 自带的快照 3 次，gate 退出 0。

## 5. 场景（18 张，全部可见演示 AI 标识：`badgeVisible=true`）
01 目录 12 项（zh 1440×1500，en 按实测高度加高，不裁切）；02 弹性预算；03 资本预算；04 FA-4 间接法；05 付款候选；06 教学关闭；07 提问后焦点在回答上；**08 FA-5 财务比率**（期间 2026-01：流动比率 34.94、净资产收益率 20.14%、杜邦 44.44% × 0.44 × 1.03，右侧“AI 解读”演示解读可见）；**09 MA-7 作业成本法**（样例：作业分配率 1,000.00 / 200.00 / 10.00；A 128.00 对 150.00，B 360.00 对 250.00，AI 解读可见）。每个场景中文（红）与英文（绿）各一张；`shots/capture-log.json` 记录语言、主题、教学开关；脚本断言了页面含 34.94、20.14% 与 128.00、360.00。

## 6. 观察（非阻塞，无需改代码）
- 08（zh）：右侧 AI 面板展开时遮住了比率表的数值列（表格在 900 px 高视口里只露出前几行）；09（en）视口内只露出输入区，结果表在折叠线下方。数字已由脚本断言，且在页面上可见；如要截到结果表，下次可加高视口。
- en 版演示用的 MA-7 样例产品与作业名是中文（样例数据本身如此），不是缺陷。
- slot-run 的 build 门禁在窗口内重新构建了 web dist（`dist-index` 由 06:12:54Z 变为 06:44:20Z，commit 时间不变，dist 检查通过）。

## 7. 偏差与缺失（逐项）
- **无偏差**：脚本时段前已合并、用了 slot-run、开窗前 `-SkipCapture` 演练在首跑前做过（同一 app 树）、窗口内无重试。
- 在窗口内有另一个仓库的会话在跑浏览器与 node 进程（slot-run 按 SR-X1 判为外仓并排除，不计数；共 `excluded` 行数见 `logs/slot-run-summary.log` 末尾说明）。**实际是否影响耗时未知**；本 Demo 不作性能结论，截图未见异常。这是自 D919 第 5 项以来仍存在的环境因素：本机不能保证窗口内其他会话完全停用，只能记录。
- **窗口内每分钟快照的退出码未留存**（后台启动，未捕获其输出；TSV 无 error 行，3 次快照完整）。slot-run 自带快照的 exit 0 已留存。
- 取包时点未留存（日志无时间戳；依赖包来自上述两个 workflow run，时间可在 GitHub 查到）。
- 首跑的原始日志不入库，只保留 §3 的摘要。

## 8. 证据文件
`shots/*.png`（18 张）、`shots/capture-log.json`、`logs/*`；SHA-256 与字节数见 `evidence-sha256.txt`（文本按 LF）。日志已脱敏：`<user-home>`、`<app-tree>`、`<tool-tree>`、`<temp>`。
