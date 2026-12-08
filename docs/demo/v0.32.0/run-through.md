# v0.32.0 Demo 实跑记录

状态：**单次正式 capture 通过，38 张**（第二次 D442 窗口，目标 `d0141806`）。同一窗口内先 build，再用同一 slot-run 入口干跑一次（exit 0，不作证据），再正式运行一次（exit 0，不重试、运行中不改脚本）。第一次窗口在干跑阶段因 capture 脚本断言了页面不显示的数字而中止（§6），已由 [#740](https://github.com/lingshf/ai-native-erp/pull/740) 修正，那次落盘的 17 张截图全部作废。

## 1. SHA 角色
- 窗口 SHA（Demo app SHA 与 tooling SHA 相同）：`d0141806ec17f1591847d8fa97c623b5dbc17219`（[#740](https://github.com/lingshf/ai-native-erp/pull/740) 的 squash 提交；窗口前已存在，Full 运行 `47949815873` 已绿；TL 确认冻结）。证据 PR 不可能先于自己存在而成为被测 SHA。
- **v0.32.0 的 tag 目标**按 D21 是本证据 PR 的 squash 提交（由 TL 在合并后确认并授权）。它相对窗口 SHA 的差异只含文档与证据文件，不会为空：完整 `git diff --stat d0141806..<tag 目标>` 与产品路径比较 `git diff --stat d0141806..<tag 目标> -- packages`、`git log d0141806..<tag 目标> -- packages`（后两者应为空）在合并后核对，记入发布说明与给 TL 的报告。
- app 树（`demo32-app`）与 tool 树（`demo32-tool`）是同一 SHA 的两个独立工作树；tool 树提供脚本，slot-run 以 app 树为 cwd。runner 结束时 `status=[]`。
- 脚本 Git blob SHA（`git rev-parse HEAD:<path>`，d0141806）：`capture-v0.32.0.mjs` `f33712a4fb3fa1dffc90349e5c8f09ddae673dab`，`run-v0.32.0.ps1` `e3f1e8da66e01bf4e875a93ff0c06da4a7283cd3`，`shoot-guard.mjs` `6d88efdb07bcfe33027e29cdd6719229d689fcd1`，`steps-v0.32.0.ps1` `fdffeb2eb7c321530ef7c9f2faebacb1f35689ad`；`scripts/` 目录树 `612d8522266c7cfe1de9cd226d80934416aa1ca1`，与评审通过的 #740 一致。

## 2. 授权与端口
TL 批准在端口 4474 开窗（非 4173；4173 只是门禁核对端口）。两个窗口开窗前，评审与 IMPORT-RSS-01（`d22265b1`）都回复 quiet；AI-14、FAMA-22 会话已归档，按 quiet 处理（TL 确认）。窗口内没有外部 node 进程。账套是临时 `%TEMP%\erp-demo-<guid>`，不碰 4173、真实旧账与 `.bak`。

## 3. 命令与结果（时序，-08:00）
**开窗前（TEMPLATE 第 26 条；均在窗口前完成并留存原始证据）：**
1. `fetch-deps`：app 树运行 `47950263943`、tool 树运行 `47950282380`（`demo-deps-windows.yml`，目标 d0141806），各自 exit 0；先删除自己工作树里旧的 `node_modules` 与 `packages/web/dist`（第一次尝试因旧 `node_modules` 存在而 exit 2，删除后重跑通过）；之后两树 `git status --porcelain` 为空；不在本机 `npm ci`；`package-lock.json` git blob `0989623cdd7e34e90c7b155a34b9e1b968a4fbc4`。
2. 工件 dist 上 `run-v0.32.0.ps1 -SkipCapture -Port 4474`：exit 0，日志含 `demo-account removed (try 1)` 与 `port 4474 released`。**该步骤不验证 DOM**。
3. 双端口快照：窗口前（16:11:41）4474 与 4173 均 `pid=none`，node=0，exit 0。更早一次（16:07:10）因他人 node 未停而见到 2 个 node，已作废并仅留哈希。

**窗口（16:11:43–16:21:06）：**
1. app 树 `npm run build`（exit 0；工件 dist 比 HEAD 提交旧，须重建）。
2. **干跑**（slot-run，独立 OutDir，16:11:50–16:16:20）：exit 0，38 张，**不是证据**。
3. **正式运行**（16:16:28–16:21:06；slot-run 日志 UTC 00:16:28Z–00:21:06Z）：app 树内 `pwsh -NoProfile -File <tool-tree>\scripts\slot\slot-run.ps1 -OutDir <temp>\… -StepsFile <tool-tree>\docs\demo\v0.32.0\scripts\steps-v0.32.0.ps1 -BaseRoot <tool-tree> -Ports 4474`，环境变量 `ERP_DEMO_PORT=4474`。
   - 摘要日志（`logs/slot-run-summary.log`，已去掉其他进程的明细行；PSModulePath 与本机路径已脱敏为占位）：runner head = tooling head = base head = `d0141806`；`call location ok`；静态预检 head / base 均 exit 0；预检连续 6 次 counted=0；`step demo-v0.32.0 exit=0 counted-after=0`；`runner done … status=[]`。
   - **slot-run exit=0**；slot-run 自带快照 5 次，rows=24，errors=0，exit=0（`logs/gate-summary.txt`）。
   - `logs/run-formal.log`：`capture done shots=38`、`capture exit 0`、`demo-account removed (try 1)`、`port 4474 released`。
   - 结束后：无 node 进程；已通知评审与 IMPORT-RSS-01 可恢复本地运行。

## 4. 场景（38 张 = 19 个场景 × 中文红 / 英文绿，1440 px）
01 目录 **22 行**（v0.31.0 是 18 行）；02 弹性预算；03 资本预算；04 FA-4 间接法；05 付款候选；06 教学关闭；07 提问后焦点在回答上；08 FA-5 比率；09 MA-7 作业成本法；10 FA-6 银行存款余额调节表；11 MA-8 分步法对照；12 FA-7 坏账准备；13 MA-9 特殊订单；14 FA-8 存货计价；15 MA-10 自制或外购；**16 MA-11 保留或放弃产品；17 MA-12 产品组合；18 FA-9 存货跌价准备；19 FA-10 利润分配**。`shots/capture-log.json` 记录语言、主题、教学开关与应用栏检查结果。

脚本在截图前后各核对一次格子判据，任一格缺失、被遮挡或不等于期望值即失败；本次全部通过：
- 16（MA-11）：格子判据绑定合计行的分部利润 50,562.50；营业利润 −24,437.50 与决定“保留”未绑格子，只在截图里。
- 17（MA-12）：产量 C 500、A 240、B 0，边际贡献 22,000.00，利润 10,000.00，对照利润 5,000.00（格子判据绑定利润）。
- 18（FA-9）：无格子绑定；页面文本断言 57,000.00 / 28,163.55 / 25,900.00、7,836.45、2,836.45、101,163.55 全部出现（计划里的可变现净值合计 111,063.55 页面不显示，已更正）。
- 19（FA-10）：期末未分配利润 50,500.00（格子判据绑定最后一行金额）；页面文本含基数 130,000.00、法定 13,000.00、任意 6,500.00。同一场景断言 UI-16：应用栏“问 AI / Ask AI”按钮单行，文字 span 恰一个矩形且在按钮内，按钮未被裁切，页面无横向溢出。

人工抽看了 19（en）一张：应用栏“✦ Ask AI”单行完整；步骤表八行金额与上面一致；AI 面板在右侧，“Demo AI · scripted, not a model”徽标与“Text only; it never changes any data”提示可见。其余 37 张只由脚本判据覆盖，未逐张人工检查。AI-14（日记账解读）与 AI-15（库存明细解读）没有 Demo 场景，仍是已知缺口。

## 5. 与 v0.31.0 的对照
目录由 18 行变 22 行，新增 FA-9、MA-11、MA-12、FA-10 四个教学样例；场景 01–15 延续。应用栏“问 AI”按钮不再折行（UI-16）在场景 19 内核对。

## 6. 偏差与观察
- **第一次窗口失败记录（保留，不作证据）**：15:54–15:58，目标 `ef60ad37`，端口 4474。build exit 0；干跑 exit 1，场景 18（FA-9，中文/红）断言 `FA-9 numbers not on the page`。原因：脚本与 README 把页面不显示的可变现净值合计 111,063.55 当作应出现的数；页面逐项显示 57,000.00 / 28,163.55 / 25,900.00、应有准备 7,836.45、计提 2,836.45、期末账面价值 101,163.55。这是 capture 脚本缺陷，不是产品缺陷。修正为 [#740](https://github.com/lingshf/ai-native-erp/pull/740) → `d0141806`。未改脚本、未跑正式运行，关窗；那次干跑落盘 17 张截图，全部作废，不复用；日志与失败截图见 `logs/failed-dry/`。
- **tag 目标按 D21**：打在本证据 PR 的 squash 提交，不是窗口 SHA；两者产品代码相同，差异见 §1。
- **跳过独立替身（stub）演练**：TEMPLATE 第 9–12 条的开窗前替身门槛，经 TL 接受不单独做（沿用 v0.31.0 先例）。依据：runner 相对 v0.31.0 只改了 2 行（版本名），seed / prepare / slot 工具未变；新场景由窗口内干跑验证。这是偏差，不是等价证明。
- **窗口内快照覆盖（D507，TEMPLATE §23 每分钟）**：没有另跑独立的每分钟快照循环，覆盖来自 slot-run 自带的每 60 s 快照（原件 `gate-snapshot-*.tsv` 仍在，哈希见下表，takenAt 即证；第二窗口干跑的脱敏时间/计数摘录见 `logs/gate-summary.txt` 末段，来源是原始 `slot-summary.log`，其哈希见 `logs/discarded-receipts.txt`；干跑的 takenAt 时刻为作者对原件的转录，未入库原件，评审方无法独立核对）。第二窗口：干跑 5 次（16:11:52 / 12:52 / 13:52 / 14:52 / 15:53，slot-summary 记 snapshots=5 rows=24 errors=0 exit=0），正式 5 次（16:16:32 / 17:32 / 18:32 / 19:32 / 20:32，同样 5/24/0）。窗口 16:11:43–16:21:06 内**未被快照覆盖的片段**：16:11:43–16:11:52（build 与 slot 启动，约 9 s，紧邻 16:11:41 的窗口前快照）、16:15:53–16:16:32（干跑结束到正式首次快照，约 39 s，期间干跑结束于 16:16:20、正式 16:16:28 启动，端口释放见日志）、16:20:32–16:21:06（约 34 s 收尾）。原因：流程上只依赖 slot-run 自带快照，没有额外循环。影响：这些片段内没有他进程快照证据；窗口前、两次运行的相邻快照以及两次 `no node` 的 node 计数都为 0，正式 38 张哈希与入库一致、无重试，未发现他进程介入的迹象。**处置：TL 决定不补跑历史，该缺口不阻断本次发布**。第一窗口（15:54–15:58）干跑 3 次快照（15:54:59 / 15:55:59 / 15:57:00）后在失败处中止，该窗口作废。
- `-SkipCapture` 预演不验证 DOM，只验证编排与端口释放；DOM 只靠窗口内的干跑与正式 capture 的判据。
- 场景 16–19 的选择器第一次窗口只走到 18，第二次窗口干跑才首次整体验证；它们是源码推导，不是事先验证。
- 环境观察：`excluded.tsv` 里的条目是 cmd.exe 与 msedge.exe（SR-X2/3/5/6，与本仓库无关），不计入。
- **未入库产物的脱敏清单（D492）**：`excluded.tsv`、`processes.tsv`、快照 TSV、预检、build 与控制台日志含其他会话的命令行与本机路径，不入库、不上传，仅留哈希（列：运行 / 脱敏路径 / SHA-256 / 字节 / 行数）：

| 运行 | 路径 | SHA-256 | 字节 | 行数 |
| --- | --- | --- | --- | --- |
| 第二窗口·正式 | `<temp>\demo32-evidence2\slot-formal\build.log` | `22e76791239ea3eeef2f9cf6c8051797fe736fbfa857761bcd8d5f75a8b26ff5` | 11687 | 147 |
| 第二窗口·正式 | `<temp>\demo32-evidence2\slot-formal\demo-v0.32.0-end-rev.txt` | `0a11a4377c7c2039002b80ee48b36175ab53b46b872ddc4ceae27c37f6d3ce37` | 43 | 1 |
| 第二窗口·正式 | `<temp>\demo32-evidence2\slot-formal\demo-v0.32.0-start-rev.txt` | `0a11a4377c7c2039002b80ee48b36175ab53b46b872ddc4ceae27c37f6d3ce37` | 43 | 1 |
| 第二窗口·正式 | `<temp>\demo32-evidence2\slot-formal\excluded.tsv` | `5d8e63f85ca888b2b384a0ff238aa5e0dc5d294b5e13d0a996dd9e7e38611fc4` | 193920 | 261 |
| 第二窗口·正式 | `<temp>\demo32-evidence2\slot-formal\gate-snapshot-20261208T001630428Z.stderr.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 第二窗口·正式 | `<temp>\demo32-evidence2\slot-formal\gate-snapshot-20261208T001630428Z.stdout.log` | `dac3e2664f62945faf9e989ccab152354f475d0bbf41bf05a8e973dd8a698076` | 71 | 1 |
| 第二窗口·正式 | `<temp>\demo32-evidence2\slot-formal\gate-snapshot-20261208T001630428Z.stop` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 第二窗口·正式 | `<temp>\demo32-evidence2\slot-formal\gate-snapshot-20261208T001630428Z.tsv` | `3976b218643c989805befcd073afe1e2b22e00969a06369644b55015b4d87666` | 5704 | 25 |
| 第二窗口·正式 | `<temp>\demo32-evidence2\slot-formal\preflight-base.log` | `50b6697453ea91d0a383ef1dc353b3e84f13ac5d97ce9a19b281d0a27b49d748` | 393 | 5 |
| 第二窗口·正式 | `<temp>\demo32-evidence2\slot-formal\preflight-head.log` | `7d8cba772b56c2a89508a0cf40a10814ac1c7a7d48f8b9a745b7d5024437154e` | 390 | 5 |
| 第二窗口·正式 | `<temp>\demo32-evidence2\slot-formal\processes.tsv` | `1b8e26238d854ee6e2cbd3e6191631fba2499d41a1f6608f00c735c065edf1f5` | 1415 | 27 |
| 第二窗口·干跑 | `<temp>\demo32-evidence2\slot-dry\build.log` | `9b05b4c5011df95ffb70a34cd46d2aefdd4d9040759363bf21bc71a76c140a8e` | 11687 | 147 |
| 第二窗口·干跑 | `<temp>\demo32-evidence2\slot-dry\demo-v0.32.0-end-rev.txt` | `0a11a4377c7c2039002b80ee48b36175ab53b46b872ddc4ceae27c37f6d3ce37` | 43 | 1 |
| 第二窗口·干跑 | `<temp>\demo32-evidence2\slot-dry\demo-v0.32.0-start-rev.txt` | `0a11a4377c7c2039002b80ee48b36175ab53b46b872ddc4ceae27c37f6d3ce37` | 43 | 1 |
| 第二窗口·干跑 | `<temp>\demo32-evidence2\slot-dry\excluded.tsv` | `092f67cf47a860ff867a268435240992b1bd7cbd794844dbb322f47867852426` | 193920 | 261 |
| 第二窗口·干跑 | `<temp>\demo32-evidence2\slot-dry\gate-snapshot-20261208T001151451Z.stderr.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 第二窗口·干跑 | `<temp>\demo32-evidence2\slot-dry\gate-snapshot-20261208T001151451Z.stdout.log` | `dac3e2664f62945faf9e989ccab152354f475d0bbf41bf05a8e973dd8a698076` | 71 | 1 |
| 第二窗口·干跑 | `<temp>\demo32-evidence2\slot-dry\gate-snapshot-20261208T001151451Z.stop` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 第二窗口·干跑 | `<temp>\demo32-evidence2\slot-dry\gate-snapshot-20261208T001151451Z.tsv` | `cf032c4158d204605b4a7a131b672adfba1ecbfaf3765ead92b0eca330b25e32` | 5686 | 25 |
| 第二窗口·干跑 | `<temp>\demo32-evidence2\slot-dry\preflight-base.log` | `50b6697453ea91d0a383ef1dc353b3e84f13ac5d97ce9a19b281d0a27b49d748` | 393 | 5 |
| 第二窗口·干跑 | `<temp>\demo32-evidence2\slot-dry\preflight-head.log` | `7d8cba772b56c2a89508a0cf40a10814ac1c7a7d48f8b9a745b7d5024437154e` | 390 | 5 |
| 第二窗口·干跑 | `<temp>\demo32-evidence2\slot-dry\processes.tsv` | `4088e87a1b957dec5533a3d2531f22f7674bd4c42df4741b4a5dba0451fe94c1` | 1414 | 27 |
| 第一窗口·干跑（失败） | `<temp>\demo32-evidence\slot-dry\build.log` | `e21da3db6ad701859671ad49e23f97a577736cda4ca0039602dde6e513a15039` | 11687 | 147 |
| 第一窗口·干跑（失败） | `<temp>\demo32-evidence\slot-dry\demo-v0.32.0-end-rev.txt` | `4ff290795d11d2802fba92eed070e052fccc050953320fa9e9254404c27c1161` | 43 | 1 |
| 第一窗口·干跑（失败） | `<temp>\demo32-evidence\slot-dry\demo-v0.32.0-start-rev.txt` | `4ff290795d11d2802fba92eed070e052fccc050953320fa9e9254404c27c1161` | 43 | 1 |
| 第一窗口·干跑（失败） | `<temp>\demo32-evidence\slot-dry\excluded.tsv` | `b05e770ae59b8e4944695b5f71a24da239d02b97631fec45dfa7a0f0f079a139` | 119220 | 161 |
| 第一窗口·干跑（失败） | `<temp>\demo32-evidence\slot-dry\gate-snapshot-20261207T235458173Z.stderr.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 第一窗口·干跑（失败） | `<temp>\demo32-evidence\slot-dry\gate-snapshot-20261207T235458173Z.stdout.log` | `8bca8e8fa1753b3fd96bf249c248c6d65e8964e42a40d90b9a069c64125125bf` | 71 | 1 |
| 第一窗口·干跑（失败） | `<temp>\demo32-evidence\slot-dry\gate-snapshot-20261207T235458173Z.stop` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 第一窗口·干跑（失败） | `<temp>\demo32-evidence\slot-dry\gate-snapshot-20261207T235458173Z.tsv` | `dd7548470b7d4672e8482e2350878d1fe9f08227fb1026564cadd2fd8276b2f9` | 2213 | 13 |
| 第一窗口·干跑（失败） | `<temp>\demo32-evidence\slot-dry\preflight-base.log` | `50b6697453ea91d0a383ef1dc353b3e84f13ac5d97ce9a19b281d0a27b49d748` | 393 | 5 |
| 第一窗口·干跑（失败） | `<temp>\demo32-evidence\slot-dry\preflight-head.log` | `7d8cba772b56c2a89508a0cf40a10814ac1c7a7d48f8b9a745b7d5024437154e` | 390 | 5 |
| 第一窗口·干跑（失败） | `<temp>\demo32-evidence\slot-dry\processes.tsv` | `02488921f0f08c32c4b1566e108a917694d8e76addc6d099b03e0d745d25bd12` | 875 | 17 |
| 第二窗口·控制台 | `<temp>\demo32-evidence2\fetch-deps-app.log` | `35cfa7720515ec24237ecd8be2b834ebc82d3951b92672fe6d8692f3a9abaf3c` | 1397 | 13 |
| 第二窗口·控制台 | `<temp>\demo32-evidence2\fetch-deps-tool.log` | `c6b7924d4223b76953d8269956c6971fdf3d5e15a1c5ab05166f89ae2adc0b9d` | 1403 | 13 |
| 第二窗口·控制台 | `<temp>\demo32-evidence2\rehearsal.log` | `22175e104dc0361de82ab82f4bfdd7d85917202f7e37bdbcb62d064662fed733` | 671 | 11 |
| 第二窗口·控制台 | `<temp>\demo32-evidence2\gate-snapshot-window.tsv` | `a24c86cc9062d290fc1c81c9e6d64ce0c0e89751fe273fd642bb89f2c181b550` | 294 | 4 |
| 第二窗口·控制台 | `<temp>\demo32-evidence2\gate-snapshot-pre-busy.tsv` | `ae447a3a0e6a31c6fded5f3b4cdd5b39ef4671046cf1910c003d3bf445e67d04` | 4505 | 8 |
| 第二窗口·控制台 | `<temp>\demo32-evidence2\scripts-blob.txt` | `b0047bbdf07243821a65f37b2d06cd6e5711e64dc3cfe0c1ec073384d5a63d5e` | 42 | 1 |
| 第二窗口·控制台 | `<temp>\demo32-evidence2\build.log` | `b483130a2cc57ec08ec6c8a7964ef3d131f0df3c12c4fa74b347b39592086a81` | 11687 | 147 |
| 第二窗口·控制台 | `<temp>\demo32-evidence2\run-dry.log` | `72cf5182d036657277e7fe9574d09cb3eb8bf9ec0951552311d962d3fe02725c` | 12295 | 59 |
| 第二窗口·控制台 | `<temp>\demo32-evidence2\run-formal.log` | `80b950dc6734320bbee32a6331d750b2d79a23e5e2a11be689e6fe13047b6dad` | 12304 | 59 |
| 第一窗口·控制台 | `<temp>\demo32-evidence\fetch-deps-app.log` | `1305645a1cc237d586da0c8b302b0f2782c78241d55ac5d7148a73fff2863911` | 1397 | 13 |
| 第一窗口·控制台 | `<temp>\demo32-evidence\fetch-deps-tool.log` | `de469e11f233591f0e469edfc3ba4083ac4871f1df2993a030812f47b21e4549` | 1403 | 13 |
| 第一窗口·控制台 | `<temp>\demo32-evidence\rehearsal.log` | `66593c53fa4b3cd86712ac1ba6472d090b76af23d627802160ec6d77fcc37fdd` | 671 | 11 |
| 第一窗口·控制台 | `<temp>\demo32-evidence\gate-snapshot-pre.tsv` | `c571fe563200ff2e3b2e3d42554eed3d9e5399c2ee1d0473fa7e6d3d9df441d6` | 3501 | 8 |
| 第一窗口·控制台 | `<temp>\demo32-evidence\gate-snapshot-window.tsv` | `1e26d3c9b59267399ee3df658f980bb7f7fc75549670bb44eeaf8af944a2ade6` | 294 | 4 |
| 第一窗口·控制台 | `<temp>\demo32-evidence\build.log` | `a0ab21361817cf37d61e5ea49456db730c444563e9e1f99a83dd675116f5bd43` | 11687 | 147 |
| 第一窗口·控制台 | `<temp>\demo32-evidence\run-dry.log` | `592e003e073d6d7a9203188568c894dc8cac580cc446a2f48b88db51fa3e9923` | 11591 | 49 |

**补充（评审 #741 第 2 点）**：
- 两次干跑、第一窗口与正式运行的截图（第一窗口 18 张 PNG，含失败那张；第二窗口干跑 38 张；正式 38 张已入库）、`capture-log.json`、runner 的 `*.out.log` / `*.err.log` 与原始 `slot-summary.log`，逐文件回执（sha256、字节、行数、脱敏路径）在 [`logs/discarded-receipts.txt`](logs/discarded-receipts.txt)；这些文件不入库，保留理由：干跑不作证据，第一窗口作废，且未脱敏原件含本机路径。
- 入库的脱敏拷贝与原件：`logs/slot-run-summary.log` 是第二窗口正式运行 `slot-summary.log` 的拷贝，变换为删除其他进程明细行并把本机路径与 PSModulePath 换成占位；原件与入库 blob 的哈希都在回执末尾。`logs/failed-dry/` 下 3 个日志同样是已把路径换成 `<wt>` / `<temp>` 的拷贝，因 `.gitignore` 忽略 `*.log` 而用 `git add -f` 入库，哈希在 `evidence-sha256.txt`。
- **缺件**：两次运行与第一窗口的临时账套（`%TEMP%\erp-demo-<guid>\demo.sqlite` 及其 `-wal` / `-shm`）在运行结束时由 runner 删除（日志 `demo-account removed (try 1)`），**没有删除前的哈希与大小，回执缺失**，只剩第一窗口日志里的账套目录名 `erp-demo-3cfe98eb-…`。它们不含需保留的数据，不补做；TL 处置（原文）：“临时账套 sqlite 已被 runner 删除，清理前没有留下收据；作为缺件披露并接受，不补跑。正式 38 张哈希一致、过程无重试，不影响 v0.32.0 发布。今后在清理前先记录账套清单和哈希。”

入库文件（`shots/`、`logs/`）的 SHA-256 与字节见 `evidence-sha256.txt`。
