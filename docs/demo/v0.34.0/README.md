# v0.34.0 Demo 计划

> **状态：已实跑（第三次窗口通过）。** 窗口 SHA `bdf95786b96cf5ede26dfe7d5bed653006f9e995`、端口 4494；全量浏览器干跑与正式 slot-run 均 exit 0，各 50 张。前两次窗口（`c7e0dfd`、`cdd25f4`）的干跑在场景 21 失败并按规则停手。实跑记录、命令、回执与偏差见 [run-through.md](run-through.md)，截图在 `shots/`，日志与哈希在 `logs/`、`evidence-sha256.txt`。下面是实跑前的计划，保留作对照。发布候选见 [v0.34.0 发布说明](../../release/v0.34.0-release-notes.md)（候选 PR #765，RC 修订 D1030）。

## 规则（沿用 v0.33.0，加上 D1019、D1022）

- Demo 用自己新建的临时账套（`%TEMP%` 下），端口取时段批准的值，**不是 4173**；不碰真实旧账、`.bak`、用户主检出。
- **AI 全程可见**：每张截图都须在视口内有“✦ 演示 AI”标识；目录不得被裁切（capture 在拍照前断言）。演示 AI 是脚本输出，不是模型。
- 所有服务端写入（seed）在 runner 里，每步前 `Assert-Owner` 校验监听归属；capture 只经 UI 写教学样例，如实记录。`shoot` 沿用 D941a 的钩子顺序：等加载态消失并稳定、场景检查、截图、截图后再检查，全部通过才记录；不吞错。
- **断言只用页面实际显示的数字**；本版新增场景的选择器与答案措辞来自源码与测试，**未经浏览器核实**，见“已知缺口”。
- **D1019（两个正式记录步骤）**：runner 在清理前把账套清单与 SHA-256 写入 `account-receipt.txt`（写不完整就保留账套并非零退出）；每分钟快照用 `snapshot-loop.ps1` 起，退出后留 `.exit` 回执（退出码、行数、TSV 的 SHA-256、起止时间）。
- **D1022 ⑤**：解读类截图除答案文字外，还断言被解读对象在视口内可见。
- 日志里的本机路径先脱敏；证据记录完整 SHA-256、脚本 blob SHA 与运行命令。

## 场景（中文 / 红色、英文 / 绿色，1440 px；共 25 × 2 = 50 张）

| # | 场景 | 覆盖 |
| --- | --- | --- |
| 01 | 一键生成教学样例公司，**24 行**样例目录（比 v0.33.0 多 MA-14）；解读面板使演示 AI 标识与目录同屏 | 目录 |
| 02–19 | 同 v0.33.0 | FAMA-11…25 等 |
| 20 | MA-13 投资中心业绩评价 | FAMA-26 |
| **21** | **订单 ✦（修订）：深链接打开已保存订单 PO-DEMO34，订单行表在视口内，解读含“尚未开票”** | AI-16（修 v0.33.0 缺陷） |
| **22** | **凭证 ✦：已过账凭证详情（AP-STOCK34 的凭证），分录表含 1310，演示解读的分录行数与该表一致** | **AI-14** |
| **23** | **存货明细 ✦：库存商品 STOCK 的明细对话框，流水行可见，解读的收发笔数与流水一致** | **AI-15** |
| **24** | **报价 ✦：报价详情 QT-DEMO34，解读含状态、有效期与行数** | **AI-17** |
| **25** | **发票列表 ✦：列表含四张发票（AP-DEMO、AP-DEMO2、AP-STOCK34、AR-STOCK34），解读的张数与之一致** | **AI-18** |

**格子判据**：01–19 沿用 v0.33.0 的结果格绑定；20 沿用 v0.33.0；21–25 按 D1022 ⑤ 断言“被解读对象可见 + 答案数字与该对象一致”；21–24 另断言答案不含订单号 / 报价号 / 往来单位（`WITHHELD`）。场景 25 的 `checkAnswer` 只核对张数，**不**断言答案不含发票号：“解读不含单据号与往来单位”是 AI-18 产品白名单的保证（由单元与 HTTP 测试覆盖），不是本镜头的断言；若要由截图验证，须先补断言并重走 D1022 ① 门禁（本版不做）。目录完整性（24 行、整表在视口内）在 01 的 `shoot({ check })` 里于截图前后各核对一次。

**预期数字**（来自 seed 与源码；窗口内以页面为准）：目录 24 行；订单 PO-DEMO34 两行；报价 QT-DEMO34 有效期 = 当天 + 30 天；发票列表 4 张。演示解读不超过 1,200 字（D990）。

## 已知缺口（计划内）

- **AI-19 订单列表 ✦ 无截图场景**（D1030，比照 D1028）：本版不补；场景 21 的订单页会出现新按钮“✦ AI 解读当前列表”，但脚本不解读它。补场景列为 S48 的 Demo 更新项。
- **MA-14 转移定价（#761）无截图场景，下个 Demo 补**（D1028，TL 裁定）：25 个场景只覆盖到 MA-13，目录行数断言为 24。本版不补；补场景（含改脚本、重走 D1022 ① 替身门槛）列为 S48 的 Demo 更新项。
- 场景 21–25 的选择器与答案措辞（见 [scripts/README.md](scripts/README.md) “未经干跑核实的点”）来自源码，由窗口内浏览器干跑首次验证；任一项不符则停手上报，不在窗口内放宽断言或改脚本。`-SkipCapture` 与替身都不启动浏览器，不验证 DOM。
- 订单只覆盖“未开票”；部分开票、含贷项的发票与已转订单的报价没有场景，由单元与 HTTP 测试覆盖。SPLIT-INV-01 无用户可见变化，不在 Demo 内。
- 390 px 窄屏与录像不在范围内。

## 开窗前证据（TEMPLATE 第 17、25、26 条；窗口申请必须附上，缺一项不批准）

1. **取包（D681）**：在窗口 SHA 上建 **app 树与 tooling 树两处 worktree**；两处各以自己的 HEAD 手动运行 `demo-deps-windows.yml`，在 tooling 树按顺序运行 `fetch-deps.ps1 -Worktree <树> -Run <运行号>`（一处结束并记录退出码 0 后再取另一处），输出存成文件，之后 `git status --porcelain` 为空。附：两处运行号、`demo-deps-manifest.json`、退出码、lock 文件 blob、`git status` 输出。
2. **真实树 `-SkipCapture`（D509）**：用取包得到的工件 dist（`assert-web-dist.ps1` 断言 dist 晚于 HEAD 提交时间）在窗口 SHA 上再跑一次，日志含端口释放行与 `account-receipt.txt`。#763 已有同类证据（[real-skipcapture.txt](real-skipcapture.txt) 及回执，当时的树，**不能代替窗口 SHA 上的这一次**）。
3. **双端口快照**：`gate-snapshot.ps1 -Once`（批准端口与 4173 各一行 `pid=none`，保存 TSV）。
4. **替身演练与模板 25 回执（D1022 ①②）**：#763 已留存替身演练（[stub-rehearsal.txt](stub-rehearsal.txt) 与 `rehearsal-evidence/`）：A 成功并核对回执、B 归属被取走时拒绝且 0 次写入、E 回执写不出时账套保留、F 无人监听同样拒绝、C 有状态替身的正反例、D 快照回执。runner 或 seed 在 #763 之后有任何改动，须在窗口前重跑并留存新证据。窗口申请附这些产物的路径、SHA-256、行数。**模板 25 与 27(b) 分开提交，互不替代**：模板 25 = 正式候选真实树上第 2 项 `-SkipCapture` 运行的**完整命令行**（形如 `run-v0.34.0.ps1 -SkipCapture -Port <批准端口> -Shots <目录>`）、**退出码 0**、日志路径及完整 SHA-256（日志含端口释放行）；27(b) = 账套清单与哈希样本（`account-receipt.txt`）和快照 `.exit` 回执样本。
5. 以上证据缺任一项或与窗口 SHA 对不上，不开窗；窗口内 `npm ci` 或 `-SkipCapture` 属流程偏差，须另登记 Dxxx。

## tag 目标（D1022 ③，预先二选一，开窗后只按事实套用，不再裁定）

比较命令（完整树差异，只排除已核实的纯文档 / 证据路径；根目录 `.npmrc` 等其他构建输入都计入产品输入）：

```powershell
git diff --name-only <窗口 SHA> <比较提交> -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"
```

- **甲**：窗口 SHA 与日期 PR 合并后的 squash 提交之间**无产品输入差异**（输出为空）→ tag 打在该 squash 提交（D21）。
- **乙**：有差异 → tag 打在**窗口 SHA**（D1020 先例）；不在 tag 树中的证据与发布文档，在 Release 正文里用**实际合并提交的 40 位 SHA** 固定链接。
- 日期 PR 送审时只记录策略、窗口 SHA、以 PR head 作比较的差异输出和候选来源（甲在送审时还没有 squash SHA，不填占位 SHA）；合并后解析实际 squash SHA、重跑差异，再固定最终 40 位 tag SHA。送审后若又有产品输入合入，按事实改用乙。
- 当前事实：窗口 SHA 是 RC 修订（#771，D1030）与本计划都合并后的 main（**须含 #771，开窗申请里写明实际合并 SHA**）；v0.33.0 之后的产品输入为 #754、#755、#761、#762、#767（均已在 main；D1030 起冻结，RC 修订合并后到 tag 前不再合入产品 PR），#763、#764、#768 与发布 PR 只改文档 / Demo 脚本，预计为情形甲。以窗口后实际差异输出为准。
- D483：tag 之后重算两点 / 三点的文件与增删统计和合并基，CHANGELOG、release-notes、在线 Release 三处一致。

## D1022 ④ 全仓计数的硬编码位置（样例目录 24 行）

- `scripts/capture-v0.34.0.mjs` 的常量 `CATALOGUE_ROWS`（两处断言与截图名 `01-catalogue-24-…`）。
- [scripts/README.md](scripts/README.md)；`docs/user/teaching-samples.md`（24 行）；CHANGELOG 与发布说明（23 → 24）。
- 产品侧：`demo-textbook` 契约测试与 `companies-textbook-gui.slow.test.ts`（PR verify 不跑的慢测）在 #761 中已按 24 行更新；本计划不改产品代码，如发现不一致只报告。
- 解读范围总数 34（30 → 34）：`docs/user/ai.md`（表内与限制处）、CHANGELOG、发布说明。
- 以上 grep 原文在日期 PR 正文里附上。

## 步骤（D442 窗口前后如何预演与正式运行）

1. 本计划与 RC（#765）合并后，冻结 `scripts/` 并记录脚本 blob SHA，窗口 SHA = 两者都合并后的 main。
2. **开窗前**：完成上节五项证据；向 TL 申请窗口（端口、时段、窗口 SHA）。
3. **窗口内（每步一次、不重试）**：
   1. 在 app 树 `npm run build`（工件 dist 会比 HEAD 旧，须重建并记原因）；
   2. 用 `snapshot-loop.ps1` 起每分钟快照（D1019），记录其退出码与回执；
   3. 用与正式相同的 slot-run 入口**浏览器干跑**一次并留证；干跑不是正式证据，不通过就停下上报，修脚本、重新合并，再申请新窗口（D1022 ①：新增的防护拒绝分支须先在替身中触发）；
   4. 正式运行：先 `Set-Location` 到窗口 SHA 的 **app 树**（cwd 等于 `-BaseRoot` 会按 SLOT-04 直接 exit 4），再用工具树的绝对路径调用（单次、不重试、不在途中改脚本）：

```powershell
$env:ERP_DEMO_PORT = "<端口>"
Set-Location <app 树>
pwsh -NoProfile -File <工具树>\scripts\slot\slot-run.ps1 `
  -OutDir <临时目录>\slot-demo34 `
  -StepsFile <工具树>\docs\demo\v0.34.0\scripts\steps-v0.34.0.ps1 `
  -BaseRoot <工具树> -Ports <端口>
```

4. 脱敏日志，记录 SHA-256、退出码与偏差，写 `run-through.md`：列出实际产物（路径、SHA-256、行数），含 `account-receipt.txt` 与快照 `.exit` 回执；缺件逐项作为偏差交 TL，不默认接受。证据另开 PR。
5. 按上节套用 tag 目标。**打 tag 与发布 Release 须 TL 授权**；Release 正文取 release notes（去掉“候选 / 草稿”字样），证据链接按上节 tag 目标的甲 / 乙规则：甲用 tag 链接；乙只对 tag 树中缺失的材料用实际合并提交的 40 位 SHA，树中已有的仍用 tag 链接。

脚本说明见 [scripts/README.md](scripts/README.md)。
