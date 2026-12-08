# v0.33.0 Demo 实跑记录

状态：**单次正式 capture 通过，42 张**（D442 窗口，目标 `d05e2d6d`）。同一窗口内先 build，再用同一 slot-run 入口干跑一次（exit 0，不作证据），再正式运行一次（exit 0，不重试、运行中不改脚本）。**一个已知缺陷**：场景 21 订单图左侧显示的是空白“新订单”表单，而不是已保存的订单行（§6），修复放进 S47 ⑤ 的 Demo 更新项，本次不重开窗口。

## 1. SHA 角色
- 窗口 SHA（Demo app SHA 与 tooling SHA 相同）：`d05e2d6ddce826f5b407fdc08fcba5dc9de9722f`（[#752](https://github.com/lingshf/ai-native-erp/pull/752) 的 squash 提交；窗口前已存在，Full 运行 `47978963822` 已绿；TL 确认冻结；其前的 [#753](https://github.com/lingshf/ai-native-erp/pull/753)（`b382ff7`，只改测试）已含在内）。证据 PR 不可能先于自己存在而成为被测 SHA。
- **v0.33.0 的 tag 目标（D1020，TL 裁决）是 Demo 窗口 SHA `d05e2d6ddce826f5b407fdc08fcba5dc9de9722f`**，不是本证据 PR 的合并提交。原因：d05e2d6 之后 main 已合入 #754（AI-17，报价解读），`git diff --stat d05e2d6 3b586b538 -- packages` 有 33 个文件、含产品代码（`git log d05e2d6..3b586b538 -- packages` 仅 3b586b5）；该改动不属于 v0.33.0，计入 v0.34.0。**产品树只声称 d05e2d6 经过本次窗口验证**；本证据对 d05e2d6 之后的 main 不构成等价证据。本 PR 合入 main 后，Release 说明链接到这里。tag 与 Release 仍须 TL 单独授权。
- app 树（`demo33-app`）与 tool 树（`demo33-tool`）是同一 SHA 的两个独立工作树；tool 树提供脚本，slot-run 以 app 树为 cwd。runner 结束时 `status=[]`。
- 脚本 Git blob SHA（`git rev-parse HEAD:<path>`，d05e2d6）：`capture-v0.33.0.mjs` `d8349d7aa55bf489a29bcec9cac80227fc6c7392`，`run-v0.33.0.ps1` `a27dce5a79e8ae0cab5af4460acc081e843542ab`，`seed-order.mjs` `532b52e894e5bf3672fae5060f81af325022665b`，`shoot-guard.mjs` `6d88efdb07bcfe33027e29cdd6719229d689fcd1`，`steps-v0.33.0.ps1` `e8542545994590525237e2c7062de06e62a6412a`；`scripts/` 目录树 `d3c60c2aceac5cd5991f44bff404477861938842`，与评审通过的 #752 一致。

## 2. 授权与端口
TL 批准在端口 4474 开窗（非 4173；4173 只是门禁核对端口）。开窗前 SPLIT-INV-01、评审（`5ec013bf`）、设计（`1dc38fa9`）与 AI-17 都回复 quiet；TL 复查本机无 node 进程、4474 与 4173 无监听；窗口首次快照（19:37:40）node=0、两端口均 pid=none。`d22265b1` 不在 TL 协调的会话里，本次没有它的 quiet 确认；窗口内快照里的 node 进程只有 runner 自己的应用服务与 capture（见 `logs/gate-summary.txt`）。账套是临时 `%TEMP%\erp-demo-<guid>`，不碰 4173、真实旧账与 `.bak`。

## 3. 命令与结果（时序，-08:00）
**开窗前（TEMPLATE 第 26 条；均在窗口前完成并留存原始证据）：**
1. `fetch-deps`：app 树运行 `47979353542`、tool 树运行 `47979369236`（`demo-deps-windows.yml`，目标 d05e2d6），各自 exit 0；之后两树 `git status --porcelain` 为空；不在本机 `npm ci`；`package-lock.json` git blob `0989623cdd7e34e90c7b155a34b9e1b968a4fbc4`。
2. 工件 dist 上 `run-v0.33.0.ps1 -SkipCapture -Port 4474`（19:35:58 起）：exit 0；日志含 `saved order PO-DEMO33`、`demo-account removed (try 1)` 与 `port 4474 released`。**该步骤不验证 DOM**。
3. 双端口快照（`gate-snapshot.ps1 -Once`）：4474 与 4173 均 `pid=none`，exit 0。该快照里有 1 个 node（pid 40296，来源未查；TL 随后复查本机无 node 进程，窗口首次快照 19:37:40 为 node=0）。

**窗口（19:37:44–19:47:58）：**
1. app 树 `npm run build`（exit 0；工件 dist 比 HEAD 提交旧，须重建）。
2. **干跑**（slot-run，独立 OutDir，约 19:37:55–19:42:45）：exit 0，42 张，`counted-after=0`，**不是证据**。
3. **正式运行**（19:42:49–19:47:45；slot-run 日志 UTC 03:42:51Z–03:47:45Z）：app 树内 `pwsh -NoProfile -File <tool-tree>\scripts\slot\slot-run.ps1 -OutDir <temp>\… -StepsFile <tool-tree>\docs\demo\v0.33.0\scripts\steps-v0.33.0.ps1 -BaseRoot <tool-tree> -Ports 4474`，环境变量 `ERP_DEMO_PORT=4474`。
   - 摘要日志（`logs/slot-run-summary.log`，已去掉其他进程的明细行；PSModulePath 与本机路径已脱敏）：runner head = tooling head = base head = `d05e2d6`；`call location ok`；静态预检 head / base 均 exit 0；预检连续 6 次 counted=0；`step demo-v0.33.0 exit=0 counted-after=0`；`runner done … status=[]`。
   - **slot-run exit=0**；slot-run 自带快照 5 次，rows=24，errors=0，exit=0。
   - `logs/runner-formal.out.log`：`saved order PO-DEMO33`、`capture done shots=42`、`capture exit 0`、`demo-account removed (try 1)`、`port 4474 released`；`runner-formal.err.log` 仅一个空行。
   - 结束后：无 node 进程、4474 无监听；已通知 TL，窗口结束。

## 4. 场景（42 张 = 21 个场景 × 中文红 / 英文绿，1440 px）
01 目录 **23 行**（v0.32.0 是 22 行，末行为 MA-13）；02–19 沿用 v0.32.0；**20 MA-13 投资中心业绩评价及其 ✦ 解读；21 订单 ✦ 解读**。`shots/capture-log.json` 记录语言、主题、教学开关与应用栏检查结果。

脚本在截图前后各核对一次判据（D941a），任一项缺失、被遮挡或不符即失败；本次全部通过：
- 01：目录表整表在视口内且为 23 行。
- 20：MA-13 表格“现状、项目、接受后与变化”中出现 `19.54` 百分比与 59,000.00；点“让 AI 解读这次业绩评价”并发送后，答案引用 19.54。
- 21：订单 PO-DEMO33（经真实 HTTP API 保存，两行 10 × 10.00、4 × 25.00，从未开票）：答案含“尚未开票”、第 1 行未开票 10、第 2 行未开票 4（匹配完整数量字段，拒绝 10.5 / 4.5），且不含订单号与往来单位。

人工抽看了 4 张：20（zh）、21（zh、en）、01（zh）。
- 20（zh）：解读写出投资报酬率 20.00 %、项目 18.00 %、接受后 19.54 %、剩余收益 9,000.00，“按投资报酬率：拒绝；按剩余收益：接受”，并点明“这就是目标不一致”。徽标“演示 AI · 脚本输出，非模型”可见，页面文字说明“仅为文字说明，不会修改任何数据”。
- 21（zh / en）：解读为“这是一张采购订单，共 2 行，单价不含税，含税合计 226.00 CNY，尚未开票。第 1 行未开票 10；第 2 行未开票 4。”（en：“Line 1 has 10 to invoice; line 2 has 4 to invoice.”）；AI 面板“本次发送给 AI 的数据”只列订单类型、合计、开票状态与前 10 行数量与金额，不含订单号、往来单位、产品、税码与发票号。
- 01：整页 23 行，末行 MA-13，侧栏新增“投资中心业绩评价：投资报酬率与剩余收益”入口。
其余 38 张只由脚本判据覆盖，未逐张人工检查。

## 5. 与 v0.32.0 的对照
目录由 22 行变 23 行；新增 MA-13（场景 20）与订单 ✦ 解读（场景 21），其余 19 个场景延续。AI-14（日记账解读）与 AI-15（库存明细解读）仍没有 Demo 场景，是已知缺口。

## 6. 偏差、已知缺陷与观察
- **已知缺陷（场景 21 订单图）**：Demo 用深链接 `#/trade-orders?company=DEFAULT&order=PO-DEMO33` 打开并点“AI 解读这张订单”。解读正确，但截图里页面左侧是空白的“新订单”表单（订单号、伙伴为空，订单行 1 行为空行），视口内看不到已保存订单的明细行；“AI 解读”的内容来自该订单，但画面没有把订单与解读对在一起。判据只绑定答案文字，不绑定订单明细，所以脚本没有失败。TL 决定：如实记录，**修复（深链接打开已保存订单再截图）放进 S47 ⑤ 的 Demo 更新项，本次不重开窗口**。
- **订单金额口径**：解读写“含税合计 226.00 CNY”（200.00 加 13% 增值税），README 的“不含税合计 200.00”是不含税口径，两者不矛盾；脚本不断言金额格式，以页面为准。
- **跳过独立替身（stub）演练**：TEMPLATE 第 9–12 条的开窗前替身门槛，TL 以 **D1018** 接受不单独做（沿用 v0.31.0 / v0.32.0 先例）。注意本次 runner 相对 v0.32.0 新增了 `seed-order.mjs` 与订单 seed 前的 `Assert-Owner`，不是“只改版本名”：新增部分由窗口内干跑验证，干跑原件（`logs/run-dry.log`、`logs/runner-dry.out.log`、`logs/slot-run-summary-dry.log`、`logs/capture-log-dry.json`，42 张干跑截图的哈希在 `logs/discarded-receipts.txt`）附在证据里。这是偏差，不是等价证明；`Assert-Owner` 的“归属不符不发订单 POST”分支没有被执行过。
- **窗口内快照覆盖（D507，TEMPLATE §23 每分钟）——仅限已有记录的采样时点**：窗口内自建每分钟循环（`gate-snapshot.ps1 -Ports 4474,4173 -StopFile`）的快照时点为 19:37:40、38:40、39:41、40:41、41:41、42:41、43:41、44:41、45:41、46:42、47:42（共 11 次），另有 slot-run 自带快照（干跑、正式各 5 次，rows=24，errors=0；这两个 exit 0 是 slot-run 子快照，不是自建循环的退出回执）。**自建循环没有留存退出码或退出回执（缺件，已交 TL；原件目录只有 `stop.flag`）**，只能说明这些时点的状态，不能证明采样间隔内没有外来进程。已知时序：窗口 19:37:44–19:47:58；末次采样 19:47:42 时 4474 为 `pid=none`，但正式 slot-run 到 19:47:45 才完全退出（末次采样后约 3 s）；19:47:42–19:47:58 无采样。这些时点上 4173 无监听，有 node 的快照里只见 runner 自己的应用（pid 38928、50808）与 capture（cwd 在 `demo33-app`）。表见 `logs/gate-summary.txt`，TSV 原件不入库，哈希见 `logs/discarded-receipts.txt`。
- **缺件（D492）**：预演、干跑、正式三次运行的临时账套（`demo.sqlite` 及 `-wal` / `-shm`）由 runner 在结束时删除（日志 `demo-account removed (try 1)`），**删除前没有记录清单与哈希**——v0.32.0 回顾里“今后在清理前先记录”的行动项这次仍未落到 runner 里。账套不含需保留的数据；账套目录名见回执末尾。**TL 处置（D1019）**：本次缺件披露并接受；因已是第二次出现，S47 ⑤ 把“清理前记录账套清单与哈希”做成 runner 的正式步骤（只改 Demo 脚本）。**D1019 扩展**：自建每分钟快照循环的退出码与回执同样没有留存（见 §6），按 D1019 披露并接受；S47 ⑤ 的 runner 正式步骤也要把快照循环的退出码和回执纳入记录。
- `-SkipCapture` 预演不验证 DOM，只验证编排与端口释放；DOM 只靠窗口内的干跑与正式 capture 的判据。场景 20、21 的标题、百分号写法（`19.54 %` 或 `19.54%`，脚本接受两种）、按钮名称与订单深链接触发查询，均在窗口内干跑首次整体验证，一次通过。
- 环境观察：`excluded.tsv` 里的条目是 cmd.exe 与 msedge.exe 等与本仓库无关的进程，不计入。
- **未入库产物的脱敏清单（D492）**：`excluded.tsv`、`processes.tsv`、快照 TSV、预检、build 与控制台日志含其他进程的命令行与本机路径，不入库、不上传，仅留哈希（列：运行 / 脱敏路径 / SHA-256 / 字节 / 行数），清单完整收在 [`logs/discarded-receipts.txt`](logs/discarded-receipts.txt)（含干跑 42 张截图与 `slot-summary.log` 原件）。入库的 `logs/*.log` 是原件的脱敏拷贝（删其他进程明细行、PSModulePath，本机路径换成 `<wt>` / `<temp>` / `<home>`）；因 `.gitignore` 忽略 `*.log`，用 `git add -f` 入库。

入库文件（`shots/`、`logs/`）的 SHA-256 与字节见 `evidence-sha256.txt`。
