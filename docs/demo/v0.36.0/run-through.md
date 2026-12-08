# v0.36.0 Demo 实跑记录

状态：**第二次窗口通过：全量浏览器干跑 exit 0（74 张），正式 slot-run exit 0（74 张），`failed=none`**（D442 窗口，目标 `e352cc57c32d584593a9ee0b8281e0b52815fd5a`，端口 4391，窗口 2026-12-08 10:22:30–10:36:26 -08:00，PST）。第一次窗口（10:07:10–10:19:40）因外部进程计数而中止，见 §6，不作证据。tag 与 Release 尚未授权，本记录不裁定 tag。

## 1. SHA 角色
- **窗口 SHA（app 树）**：`e352cc57c32d584593a9ee0b8281e0b52815fd5a`（S49 最后一项 #800 的合并提交；最后一个产品合并是 #799 `ad5d03c6`）。app 树 `git status --porcelain` 为空。
- **tool 树**：`db0ba1ade2568c9893c3e795741a56e5ce559e3b`（#807 门 2 修复的合并提交）。tool 树提供脚本；app 树提供产品。两树分开是为了让产品代码固定在窗口 SHA，而脚本含门 2 的修复。
- tool 树的依赖取包是在 `717fcd806a3ec09c3c45576ea91b3f5a2d848b26`（#804）上做的，之后只换到 `db0ba1ad`；`git diff 717fcd80 db0ba1ad -- package-lock.json package.json packages/*/package.json` 输出为空（锁文件 Git blob `0989623cdd7e34e90c7b155a34b9e1b968a4fbc4`，`lockSha256` `043a1759fd0b3ac2458b327dea30d0c4c67f860d909a41e7a22f07800824d7f8`），所以未重新取包；两树 `git status --porcelain` 在窗口前后均为空。
- **入口 `window-commands.ps1`**：窗口内记录的 `entry-sha256=32b5035bc79b7fe99177942fa73020c3f133b86d9c10da0816232af48ddda7c6`，与 TL 批准值一致；Git blob `691b9d2375f844e7e7d8efdfc039f3875855b2c3`（`db0ba1ad:docs/demo/v0.36.0/scripts/window-commands.ps1`）。
- 其他脚本 Git blob（`db0ba1ad:<path>`）：`capture-v0.36.0.mjs` `5831e3e6a0fe7bd9dbd2026e231ef71bcca5c546`，`run-v0.36.0.ps1` `406d8c7fa73dfb9cb5d39832ade3cd55bdcbc421`，`scripts/` 目录树 `32c0aed30724fbc43070294c79619c5d393e8cff`。
- **tag 目标候选（D1022 ③，乙情形）**：窗口 SHA `e352cc57c32d584593a9ee0b8281e0b52815fd5a`。窗口之后 main 已并入 #803（FAMA-33）、#805（GL-COST-02）以及 S52 的 #815/#816/#817（main 当时为 `2eb1285d`），产品输入与窗口 SHA 不同：`git diff --name-only e352cc57c32d584593a9ee0b8281e0b52815fd5a 2eb1285d -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"` 列出 241 个文件，**这些变更都不属于 v0.36.0**，不写进 v0.36.0 的 CHANGELOG 与发布说明；日期 PR 会用本 PR 合并后的完整差异命令原文与输出重做该核对。

## 2. 授权与端口
TL 授权窗口 SHA、tool 树、端口 4391（非 4173）、入口哈希与新的空 OutDir；第二次窗口另加条件：开跑前 gate-snapshot 确认 counted=0，不放宽计数规则。账套是临时 `%TEMP%\erp-demo-<guid>`，不碰 4173、真实旧账与 `.bak`。

## 3. 命令与结果（-08:00）
**开窗前（原文见 `logs/prewindow-*`）：**
1. 两处 worktree：app 树在 `e352cc57`，tool 树先在 `717fcd80`；`demo-deps-windows.yml` 运行 `48113128360`（app）与 `48113137183`（tool），`fetch-deps` 各 exit 0（`logs/prewindow-fetch-app.log`、`prewindow-fetch-tool.log`，末行 `PASS exit=0`、`git status --porcelain empty, HEAD unchanged`）；`archiveSha256`：app `6bcc7557a99cc278a38d9161d51ed8ae91c505982795ff7298b948dd3ac67a4a`，tool `b4527ae15a00e881a8b9218e92efdbdd0c3b79907cc19b1de18590c1e35ef597`。
2. 真实树 `run-v0.36.0.ps1 -SkipCapture -Port 4391`：exit 0（`logs/prewindow-skipcapture.log`）。
3. 门 1：capture 自测 13/13（本机在 `db0ba1ad` 上，评审另行独立跑过 13/13）；`window-commands.selftest.mjs` 通过（exit 0；该项的 3 秒时序断言曾在忙碌机器上偶发失败，见 §6）。
4. **D480 / 门 2 真实浏览器预演**（`run-v0.36.0.ps1 -Port 4391`，`db0ba1ad` 脚本）：exit 0，`capture done shots=74`，账套回执 8 个文件，`demo-account removed (try 1)`、`port 4391 released`（`logs/prewindow-rehearsal.log`、`prewindow-rehearsal-account-receipt.txt`）。此前 7 次预演暴露的脚本与真实页面不符，已在 #807 修复。预演截图不入库。
5. 双端口快照 `gate-snapshot.ps1 -Once -Ports 4391,4173`：exit 0，两端口均为 `pid=none`（输出未入库；其中的其他 node 进程是别的会话的 bundle-measure / vitest，与窗口无关）。

**窗口（单一入口 `window-commands.ps1 -Port 4391`，一次、不重试；`logs/window.log`）：**

| 步骤 | 退出值 | 时间 | `.exit` SHA-256（原件）|
|---|---|---|---|
| build | 0 | 10:22:32.937 | `8734ee49d0875c2f2bae1bbd2d3af0f1cf66933114d94aec19da9056528e44c6` |
| browser-dry（全量干跑） | 0 | 10:28:46.022 | `a421879e43b667a785ed0ccd0f528345fe199ac8809e4197ad4a175935e7c5a9` |
| slot-run（正式） | 0 | 10:36:26.005 | `ef2b4ddb66217028fcef4155d71ddea68ad2f6a1883bb6b93ad46c1b4c59233c` |
| snapshot-outer | 0 | 10:36:26.504 | `8fc7972c49bdf494fd46800fb0a1afed8c0143a130c922e50ce974b2fbcd8642` |
| snapshot.tsv.exit（回执） | `exit=0 rows=81` | 10:36:26.463 | `6ea8cf48062f04c5cb1c89a70416bd07f503bdd5142ce10c34eea226f83e66a8` |

各 `.exit` 的 mtime 见 `logs/window-evidence-index.txt`。快照循环：`exit=0 rows=81 sha256=9b3188bd9f339dbffbfd3220e44f4c5c8f3a71385cbe851d7f2957aee7370cf6 started=18:22:33Z ended=18:36:26Z`（`logs/snapshot-loop.exit.txt`）。

- **D1022② 收据（路径 / SHA-256 / 字节 / 实际行数）**：
  - 正式账套收据 `logs/account-receipt-formal.txt`：`fda1b0515951ea169d9f1f4dd2714334368620ef31c6cce3b6e1e1cc499fc636`，958 B，10 行（1 行账套标识 + 8 个文件行 + `files=8`）；文件行含 `demo.sqlite` 6819840 B、`-shm`、`-wal`、4 个 0 字节 `.users` 文件、`seed-ids.json`。
  - 快照退出回执 `logs/snapshot-loop.exit.txt`：`6ea8cf48062f04c5cb1c89a70416bd07f503bdd5142ce10c34eea226f83e66a8`，159 B，1 行，内容 `exit=0 rows=81 …`；其所指 `snapshot.tsv`（未入库）实际 81 行（`Get-Content | measure -Line`），哈希见 §6。
  - 干跑收据 `logs/account-receipt-dry.txt`：`3e4c285484626180edc85815f60b3cc485bbd9c4c5a172ce89ba51cd57f5b18c`，958 B（不是证据）。
  - 两份 `slot-run-summary` 已把第 25 行的 app worktree 路径替换为 `<app>`，清单中的哈希随之更新。
- 全量干跑：exit 0、`capture done shots=74`，账套回执 `logs/account-receipt-dry.txt`。**干跑不是证据**，干跑截图不入库。
- 正式运行（UTC 18:28:48Z–18:36:25Z，摘要 `logs/slot-run-summary.log`，已去掉其他进程的 `excluded` 明细与 `PSModulePath`，本机路径换成 `<app>` / `<tool>` / `<window>` / `<temp>` / `<home>` / `<evidence>`）：runner head = `e352cc57`、tooling head = base head = `db0ba1ad`，`status=[]`；静态预检 head / base 均 exit 0（new-keys=0 reduced-keys=0）；预检连续 6 次 counted=0；`step demo-v0.36.0 exit=0 counted-after=0`；`runner done … status=[]`；slot-run 自带快照 8 次、42 行、0 错误、`timedOut=false`、exit 0。
- `logs/runner-formal.out.log`：`saved order PO-DEMO35`、`saved quote QT-DEMO35`、`capture done shots=74`、`capture exit 0`、账套回执 8 个文件（`logs/account-receipt-formal.txt`）、`demo-account removed (try 1)`、`port 4391 released`；`.err.log` 为 0 字节。

## 4. 场景（74 张 = 36 个场景 × 中文红 / 英文绿，1440 px，外加 28 的两张 `-scrolled` 补拍）
01 目录 **29 行**（v0.35.0 是 27 行；新增 FA-14 与成本结转过账入口等）；02–25 沿用；26–31 沿用 v0.35.0；**32 FA-12 权益法（补 v0.35.0 缺口，D1045）；33 FA-13 合并抵销；34 FA-14 租赁负债；35 成本结转过账预览 ✦；36 成本结转过账、冲销**。`shots/capture-log.json` 记录语言、主题、教学开关与应用栏检查。

脚本在截图前后各核对一次判据（D941a），任一项缺失、被遮挡或不符即失败；本次全部通过。

**A4（S48 回顾改进项 A4）**：28（MA-14）宽表在 `.grid-wrap` 内横向滚动，常规截图后各补拍一张 `-scrolled`。计划只预期英文补拍；实际中文也溢出，补拍了 `28-…-zh-red-1440-scrolled.png`，所以是 74 张而不是 73 张。补拍断言（最后一列列头在可视区内）通过。

人工抽看了 8 张：01（en）、28（en，`-scrolled`）、32（zh）、33（en）、34（zh）、35（zh）、36（zh）、36（en）；其余 66 张只由脚本判据覆盖，未逐张人工检查。
- 01（en）：目录共 29 行，✦ 面板与徽标可见；目录未被裁切。
- 28（en，`-scrolled`）：滚动框已到最右，“买方”“结果”列完整可读，可接受区间 38.00–50.00 与目标不一致提示可见，✦ 解读引用 38.00、50.00。
- 32（zh）：权益法对照表与分录预览同屏，期末账面价值 4,110,000.00；✦ 解读引用 3,600,000.00、600,000.00、150,000.00、4,110,000.00，与表一致。
- 33（en）：六笔抵销分录与“合并净利润 4,380,000.00 / 归属母公司 4,080,000.00 / 少数股东 300,000.00”同屏；✦ 解读与之一致。
- 34（zh）：摊销表与租赁分录同屏；✦ 解读引用租赁负债 432,947.67、使用权资产 442,947.67、合计利息 67,052.33，与页面一致。
- 35（zh）：分批成本单合计 182,500.00、制造费用“少分配 2,000.00 → 转入销售成本 → 调整后销售成本 102,000.00”与六行凭证预览同屏；✦ 解读只给类别、不含科目编码。
- 36（zh / en）：运行详情显示“已冲销 / Reversed”及过账凭证、冲销凭证两个链接。
- 32–35 及抽看的 01、28 在 ✦ 面板里都有“演示 AI · 脚本输出，非模型”徽标。

## 5. 与 v0.35.0 的对照
目录 27 → 29 行；新增 32–36 五个场景（FA-12 补演、FA-13、FA-14、成本结转预览、成本结转过账与冲销）；28 加 A4 补拍；v0.35.0 披露的“FAMA-30 未演示”已补齐。FAMA-33（FA-15）不在 v0.36.0 范围，本版不演示。

## 6. 偏差、前几次尝试与观察
- **场景 36 两张截图没有 ✦ 面板（一次性豁免，D1061 缺口）**：成本运行详情页（`RunView`）在 `e352cc57` 上没有 AI 入口。用户要求 Demo 始终能看到 AI；#807 先尝试改取景到冲销凭证页的 ✦ 解读，TL 与评审最后确认的做法是对 36 的这两张豁免徽标判据（`noBadge`），原因即运行详情页缺 AI，已作为 D1061 缺口登记（#808），排进 S52（S52 的 #817 已为运行详情加 ✦，属于 v0.37.0，不在本版）。**36 的两张截图因此不满足“AI 全程可见”，请评审与 TL 明确接受。** 其余 72 张均通过徽标判据。
- **门 2 前 7 次真实浏览器预演失败，第 8 次起通过**；失败都在窗口外被拦下，没有放宽视口或徽标断言：FA-12 / FA-13 的结果与分录在视口外（加 `revealTop` / `revealBottom`，FA-13 六笔分录页高 1288 px，用按高度的视口）；场景 35 的预览行在视口外；场景 35 的真实按钮是“✦ 解读 / ✦ Explain”，不是“AI 解读”；场景 36 的“已冲销”文字同时出现在标题上方的提示条里，改为限定在运行详情区；场景 36 的运行详情页无 AI 入口（见上）。修复在 [#807](https://github.com/lingshf/ai-native-erp/pull/807)。**教训**：新场景的选择器必须在真实浏览器里至少跑过一次；替身页只证明接线。
- **第一次窗口失败并中止（不作证据）**：2026-12-08 10:07:10–10:19:40 -08:00，同样的入口、参数与哈希（tool `db0ba1ad`、app `e352cc57`）。build exit 0；browser-dry exit 0（74 张）；slot-run 在 18:19:39Z 记录 `ABORT: external counted process during demo-v0.36.0 (counted=3)` 后 exit 2，`failed=slot-run`。计数到的是**另一个会话（评审会话的另一个 worktree）** 在本机上运行的 vitest 及其 node 子进程（`processes.tsv` 18:19:39Z 一行，SR-C2）。该次 slot-run 实际执行了：静态预检 head / base 各 exit 0、预检 6 次 counted=0、再启动 `run-v0.36.0.ps1`（起临时账套 `erp-demo-acbc…`、seed、监听 4391、capture 进行到 `saved quote QT-DEMO35` 之后），被中止时 `demo-v0.36.0.out.log` 没有 `capture done`、账套回执与 `demo-account removed`。中止后 4391 无监听、4173 一直未碰；残留的临时账套目录（`demo.sqlite` 4,898,816 B、`-wal`、`-shm`、`seed-ids.json` 和 4 个 0 字节文件）在第二次窗口前后由我手动删除（先于证据 PR）。该次的 `window.log`、`evidence-index`、`slot-run` 摘要与 `.exit` 以 `logs/failed-window1-*` 入库；`processes.tsv`、`snapshot.tsv` 只留哈希。
- **TL 对第二次窗口的处理**：不放宽计数规则；通知开发与评审会话约 20 分钟内不在本机开重进程；开跑前我检查重进程 2 次（10:20 有 3 个 vitest / node 进程，10:22 为 0），第二次 slot-run 预检连续 6 次 counted=0，全程无 ABORT。
- **入口自测的时序脆弱点**：`window-commands.selftest.mjs` 的 3 秒时序断言在忙碌机器上偶发失败，与本版无关，未作为窗口门；本次在窗口前于未改动的树上 exit 0。
- **窗口内快照覆盖（D507）**：自建循环覆盖 10:22:33–10:36:26（rows=81，回执完整）；slot-run 自带快照另有 8 次。逐行核对进程归属未做，只留哈希。
- `-SkipCapture` 与替身不验证 DOM；DOM 只靠门 2 预演与窗口内干跑、正式 capture 判据。
- **未入库产物（D492，仅留哈希；列：名称 / SHA-256 / 字节）**：
  - `build.log` `e4bc73ce44e5e555a5cf31c19bdb398c85386356fe5c12e95739b11b9a51ee2f` 14582；
  - `snapshot.tsv` `9b3188bd9f339dbffbfd3220e44f4c5c8f3a71385cbe851d7f2957aee7370cf6` 24771；
  - `slot/build.log` `725b1557e98c7225d54a8f6b1a287543a4e85a72137a4908ff8ebcf86cabd9b9` 14527；
  - `slot/excluded.tsv` `c66b1bcfcc5ed332f9f1ba60c2ef896ad912aaac3def98b922dd4402e3ebb8a1` 314490；
  - `slot/processes.tsv` `41c6875474262c9d0f2b97ed1572b5576dda63f2ba19a3c1ebaf6e22c942514e` 2278；
  - `slot/gate-snapshot-20261208T182849542Z.tsv` `8aab2227bbf58fe72ad7a273aa7656e2d5cb459d597a0f4a8f4b6702ba8a7cf6` 11452；
  - 第一次窗口 `slot/processes.tsv` `50b49ec9acf4680aff3ca5a38096fb0472d0c964840fdd25d2f40754edc5c663` 2758；`snapshot.tsv` `79b7671718fd5eafe0b6009f6003d9ba2ac063598e8a51d4b575da72e216725a` 48053。

  因 `.gitignore` 忽略 `*.log`，入库的 `logs/*.log` 用 `git add -f`；它们是原件的脱敏拷贝。
- 入库文件（`shots/`、`logs/`）的 SHA-256 与字节见 [`evidence-sha256.txt`](evidence-sha256.txt)。
