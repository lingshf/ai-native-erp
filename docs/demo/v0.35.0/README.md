# v0.35.0 Demo 计划

> **状态：窗口已通过（2026-12-08，`1a46623e`，exit 0、62 张），记录见 [实跑记录](run-through.md)；下文的计划与步骤保留为当时的执行依据。** *（原状态：计划（发布候选阶段）。Demo 未跑，脚本与截图尚未产生；脚本、场景与替身演练在 RC 合并后的“Demo 更新 PR”里提交，窗口按 D442 向 TL 申请。）* 发布候选见 [v0.35.0 发布说明](../../release/v0.35.0-release-notes.md)。

## 规则（沿用 v0.34.0，加上 D1036）

- Demo 用自己新建的临时账套（`%TEMP%` 下），端口取时段批准的值，**不是 4173**；不碰真实旧账、`.bak`、用户主检出。
- **AI 全程可见**：每张截图须在视口内有“✦ 演示 AI”标识；目录不得被裁切。演示 AI 是脚本输出，不是模型。
- 服务端写入（seed）只在 runner 里，每步前校验监听归属；capture 只经 UI 写教学样例；`shoot` 沿用 D941a 钩子顺序，全部通过才记录，不吞错。
- 断言只用页面实际显示的数字；新增场景的选择器来自源码与测试。
- **D1036 ① 两道门，互不替代**：
  1. **capture 自测**：用独立的假 page 在 capture 自测里走完整个场景循环（含新增 26–31），随 Demo 更新 PR 合并。
  2. **申请正式窗口前的真实预演**：按 D480，用 TL 批准的时段、端口（不是 4173）和临时账套，对真实浏览器至少覆盖所有改动场景（26–31），exit 0；选择器在这里首次验证并修正。预演证据（命令、退出码、日志与 SHA-256）随窗口申请提交。
  3. 窗口内的干跑只是**复验**，不是第一次验证，也不是调试；不通过就停手上报，不在窗口内改脚本。
- **D1036 ② 单一入口按哈希审批**：窗口的全部步骤写进唯一入口 `window-commands.ps1`（随 Demo 更新 PR 提交），以其 SHA-256 申请批准，窗口内只执行该入口，不另敲命令。入口里每一步在同一进程内即时把退出值写入原始日志，**另**留含时区时间的 `.exit` 原件，记录其 mtime 与 SHA-256；后台快照循环照模板自写。
- **证据 PR 自查表**：run-through 证据 PR 正文按模板 §24、§27 与 D1022 ② 贴自查表，逐项写文件路径与 SHA-256（原件与入库 LF 版分开列）。
- **D1036 ③ 发布后核对由评审把关**：tag 用 `git tag -a`。两项检查在**推送 tag 之后、发布 Release 之前**执行（类型不是 `tag` 就不发布）；已发布标记 PR 的正文再贴这两条命令的**逐字原文和实际输出**，评审核对后才批准：
  - `gh api repos/lingshf/ai-native-erp/git/refs/tags/v0.35.0 --jq '.object | {type,sha}'`，`type` 须为 `tag`，`sha` 是 tag 对象 SHA；
  - `gh api repos/lingshf/ai-native-erp/git/tags/<上一条的 sha> --jq .object.sha` 须等于 tag 目标的 40 位 SHA。- D1019 回执（`account-receipt.txt`、快照 `.exit`）与 D1022 ⑤（解读类截图断言被解读对象可见）照旧；日志中的本机路径先脱敏。

## 场景（中文 / 红色、英文 / 绿色，1440 px）

场景 01–25 沿用 v0.34.0（01 的目录行数改为 **26**）。计划新增如下（共 31 × 2 = 62 张；数量与顺序以 Demo 更新 PR 为准）：

| # | 场景 | 覆盖 |
| --- | --- | --- |
| 26 | FA-11 所得税费用与递延所得税：打开样例，结果表与分录预览可见；解读含所得税费用 252,500.00 | FAMA-28 |
| 27 | MA-15 分批法：打开样例，分批成本单与差额可见；解读含少分配 2,000.00 | FAMA-29 |
| 28 | MA-14 转移定价：打开样例，协商区间可见（补 v0.34.0 缺口，D1028） | FAMA-27 |
| 29 | 订单列表 ✦：解读当前列表（补 v0.34.0 缺口，D1030） | AI-19 |
| 30 | 报价列表 ✦：解读全部报价，列表与解读张数一致 | AI-20 |
| 31 | 发票详情 ✦：已保存发票详情，解读与详情的状态一致；Esc 只关面板 | AI-21 |

预期数字取自样例与源码：目录 27 行（FA-12 本版不演示，D1045）；FA-11 与 MA-15 数字见 [教学样例](../../user/teaching-samples.md)；窗口内以页面为准。

## 已知缺口（计划内）

- 场景 26–31 的选择器与答案措辞来自源码，在 capture 自测的假 page 里走通，真实浏览器的核实在窗口前的预演（门 2）；`-SkipCapture` 与替身不启动浏览器，不验证 DOM。
- 若 Demo 更新 PR 没有把某场景补齐，则该场景在 run-through 里列为缺口，不默认接受。
- 390 px 窄屏与录像不在范围内。

## 开窗前证据（TEMPLATE 第 17、25、26 条，缺一项不批准）

1. **取包（D681）**：窗口 SHA 上建 app 树与 tooling 树两处 worktree，两处各手动运行 `demo-deps-windows.yml`，依次 `fetch-deps.ps1`，输出存文件，之后 `git status --porcelain` 为空；附运行号、manifest、退出码、lock 文件 blob。
2. **真实树 `-SkipCapture`（D509）**：用取包工件在窗口 SHA 上跑一次；附完整命令行、退出码 0、日志路径与 SHA-256。
3. **双端口快照**：`gate-snapshot.ps1 -Once`（批准端口与 4173 各一行 `pid=none`）。
4. **替身演练（D1022 ①②）**：runner 或 seed 有改动就重跑并留证。
5. **真实浏览器预演（D1036 ①，d 门 2）**的证据，以及**单一入口 `window-commands.ps1` 的 SHA-256（D1036 ②）**；capture 自测（门 1）已随 Demo 更新 PR 合并。
6. 缺任一项不开窗；窗口内 `npm ci` 或 `-SkipCapture` 属流程偏差，须另登记。

## tag 目标（D1022 ③；D1045 原选补文档 PR 的 squash，TL 2026-12-08 修订为窗口 SHA `1a46623e`）

```powershell
git diff --name-only <窗口 SHA> <比较提交> -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"
```

- **甲**：窗口 SHA 与 tag 目标提交之间无产品输入差异（输出为空）→ tag 打在该提交，Release 里的相对链接改写为 tag 链接。D1045 原选 #792 的 squash `ba5d6767`；**TL 于 2026-12-08 修订（记在 S49 D1045 条目下）：tag 目标为窗口 SHA `1a46623e235cfdcf0add7722efd59c185356126b`（#795 的 squash）**，使 tag 与实际演示的脚本一致；它相对 `ba5d6767` 只多 docs/demo 脚本修复，与 `85c1529` 的产品差异为空。tag 目标以 TL 授权时的 40 位 SHA 与本命令输出为准；选定目标不等于打 tag 或发 Release 的授权。
- **乙**：有差异 → tag 打在窗口 SHA；不在 tag 树中的材料用实际合并提交的 40 位 SHA 固定链接。
- 当前事实：产品终点是 FAMA-30（`85c1529`）合并后的 main，v0.35.0 含 FAMA-30（D1045）；S49 其后的产品 PR（如 FAMA-31/32）不属于 v0.35.0，若在 tag 前合入 main 则按乙处理，以实际差异输出为准。
- D483：tag 之后重算两点 / 三点的统计与合并基，CHANGELOG、发布说明、在线 Release 三处一致。

## D1022 ④ 全仓计数的硬编码位置（目录 27 行、范围总数 39）

- `scripts/capture-v0.35.0.mjs` 的目录行数常量与截图名；[scripts/README.md](scripts/README.md)（均在 Demo 更新 PR 中创建）。
- `docs/user/teaching-samples.md`（27 行）、`docs/user/ai.md`（范围 39）、CHANGELOG 与发布说明。
- 产品侧契约测试已由各产品 PR 更新；本计划不改产品代码，发现不一致只报告。
- grep 原文在日期 PR 正文里附上。

## FAMA-30 产品基线核对（窗口步骤，D1045；失败即停并报 TL，不自动走乙）

窗口与日期 PR 之前必须出示下列输出，**任一不符都停手上报 TL**，不自动选择乙分支：

1. 固定 #792 的实际 squash 提交：`gh pr view 792 --json mergeCommit --jq .mergeCommit.oid`，记 40 位 SHA（下称 S792）。
2. 窗口 SHA 与 S792 之间无产品输入差异：`git diff --name-only <窗口 SHA> <S792> -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"` 输出为空。
3. 产品范围仍恰为 FAMA-30 为止：`git diff --name-only 85c1529 <S792> -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"` 输出为空（#792 之前若有后续产品 PR 合入，这里会列出其文件）。
4. 有输出就停：不要把后续产品改动混入 v0.35.0，也不要自动改打在窗口 SHA。

## 步骤

1. RC 与本计划合并后，Demo 更新 PR 提交脚本与替身演练；冻结 `scripts/` 并记录 blob SHA；窗口 SHA = 其合并后的 main。
2. 开窗前完成上节证据，向 TL 申请窗口（端口、时段、窗口 SHA、`window-commands.ps1` 的 SHA-256）。
3. 窗口内只执行 `window-commands.ps1`，每步一次、不重试：重建 dist → 快照循环 → 浏览器干跑（**复验**，不通过就停手上报）→ 以 `slot-run.ps1` 正式运行；每步退出值即时写原始日志，另留 `.exit` 原件（含时区时间、mtime、SHA-256）。
4. 脱敏日志，写 `run-through.md`（产物路径、SHA-256、行数、偏差），证据另开 PR，正文含模板 §24、§27 与 D1022 ② 自查表。
5. 套用 tag 目标（D1045 经 TL 2026-12-08 修订为窗口 SHA `1a46623e`，仍须出示上述命令输出）；**打 tag 与发布 Release 须 TL 授权**。

## D1045：RC 之后并入 FAMA-30
v0.35.0 包含 FAMA-30（FA-12，#788），但本版 Demo 不新增场景、不改已批准脚本的窗口入口（哈希不变）；样例目录断言改为 27 行（CATALOGUE_ROWS），FA-12 场景留到 v0.36.0。首次真实预演在 941eb4a 上因目录为 27 行（脚本断言 26）而失败，据此修正。tag 目标按 D1022 ③ 在日期 PR 重算。
