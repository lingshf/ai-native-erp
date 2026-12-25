# 决定索引

D1 起的全部决定编号各占一行，列出它记录在仓库哪里（D562，KDOC-03）。本页只是索引：决定的原文与生效范围以“位置”列链接的记录为准，本页不复述、不改写。下一个可用编号只在当前 Sprint 文件（`design/tasks/S<n>.md`）的决定表下写一处（MCF-16，D584），本页不写。

本页表体由 [`scripts/gen-decisions-index.mjs`](../scripts/gen-decisions-index.mjs) 生成（MCF-14），不要手改：在仓库根目录运行 `node scripts/gen-decisions-index.mjs` 重新生成（默认到有表行或条目的最大编号，也可在命令后加编号）；加 `--check` 只核对不写，与已提交内容不一致时退出码为 1。源文件中有形似决定记录、却不符合下述精确格式的行时，脚本逐行列出“文件:行”并以退出码 2 结束，不写本页（MCF-21，D593）。下文的分类、摘要与排序规则就是脚本的规则。新增决定的 PR 合并前应重新生成。

## 怎么读

| 类型 | 含义 | 摘要列 |
| --- | --- | --- |
| 表 | 在某张决定表里有以该编号开头的一行（路线图 §6、`reviews/M0.md`、各 Sprint 计划或评审的决定表，以及 Demo 运行记录表）。编号指针行只认精确格式 `\| Dn \| …下一个可用编号… \| — \| — \|`（首格也可写 `Dn 起`），不收；其他以编号开头、含“下一个可用编号”或不足两格的表行退出码 2 | 取该行第一段文字，过长时截到第一个“；”或“。”，否则截断加“…” |
| 条目 | 没有表行，但 `design/` 下有以加粗文字开头、加粗或其后括号里含该编号的列表项（多为回顾行动、流程规则、评审核对）；`docs/` 与 `CHANGELOG.md` 里同形的列表项是引用，算提及。括号里的编号须自成一项：以“，、；/：”分隔后整项就是 `Dn`、`Dn–Dm` 或 `Dn → Dm`（如 `（SEC-02，D568）`、`（追加：D451）`）；编号嵌在括号文字里的（如 `（…，起因见 D571）`）退出码 2 | 不自动摘取，按位置阅读 |
| 提及 | 只在正文中被引用，没有专门的记录行 | 空；规则原文只写在正文里的编号（目前是 D20、D21），由脚本指定原文位置排在第一处并给出摘要 |
| 无 | 仓库内没有任何记录。多为协调者在会话中作出、未写入仓库的决定（如独占时段的逐次批准） | 空 |

- “位置”列按表行、条目的顺序列出最多 3 处，各类型都是 `design/` 先于 `docs/` 与 `CHANGELOG.md`，再按文件名与行号；超过 3 处写总数。“提及”类只列文件、不列行号，同一文件多次引用只算一处，指定了原文位置的文件排第一（MCF-21，D591）；因此文件内移动文字不改本页。表行、条目的行号对应本页所在的提交，之后的改动可能使行号漂移，以文件内搜索编号为准（`git grep -n -w D123 -- design docs CHANGELOG.md`）。
- 同名但不是决定的编号已排除：[S12 计划](tasks/S12.md) 中 UI 文案任务的验收项 D1–D6，以及 [KDOC 待办](tasks/backlog/KDOC.md)、[`docs/README.md`](../docs/README.md) 中 KDOC 缺口编号 D1–D5（重复项）。D11 及以下只认表行与条目，不收正文提及。
- 本页只由上文的生成脚本更新（KDOC-03 首次生成时脚本附在 PR 正文中，MCF-14 起入库）；记录新决定的 PR 重新运行脚本，不手工增删行。

## 主要决定表

- [路线图 §6](roadmap.md#6-决定记录)：D1–D3、D9、D10、D25、D26、D30、D51、D234、D338 共 11 条跨 Sprint 决定。
- [M0 评审](reviews/M0.md)：D1–D8 的落实情况。
- [M0 决定补记](reviews/M0-decisions.md)：D5–D8 的摘要、规则原文与最早出处（KGAP-03）。
- Sprint 计划的决定表：[S13](tasks/S13.md)–[S24](tasks/S24.md)（`design/tasks/S<n>.md`）。
- Sprint 评审中的决定表：[S5](reviews/S5.md)、[S8](reviews/S8.md)–[S12](reviews/S12.md)、[S15](reviews/S15.md)–[S19](reviews/S19.md)、[S22 评审](reviews/S22-review.md)。
- 流程规则（DoD、时段、评审计数等）多以“条目”形式写在[路线图 §4、§5](roadmap.md#5-团队流程)，并标注来源决定编号。

## 索引

| 编号 | 类型 | 摘要（仅表行） | 位置 |
| --- | --- | --- | --- |
| D1 | 表 | 一个总账模型，结账方式作为公司设置 | [design/reviews/M0.md:35](reviews/M0.md)；[design/roadmap.md:202](roadmap.md)；[design/roadmap.md:222](roadmap.md) 等 6 处 |
| D2 | 表 | Dependabot | [design/reviews/M0.md:36](reviews/M0.md)；[design/roadmap.md:203](roadmap.md)；[design/roadmap.md:223](roadmap.md) 等 5 处 |
| D3 | 表 | 4173 原账套不动 | [design/reviews/M0.md:37](reviews/M0.md)；[design/roadmap.md:204](roadmap.md)；[design/roadmap.md:224](roadmap.md) 等 5 处 |
| D4 | 表 | 存储与迁移版本 | [design/reviews/M0.md:38](reviews/M0.md) |
| D5 | 表 | 维度组合统一采用 subset 口径：组合未列的维度不限制，必填、禁止仍独立校验 | [design/reviews/M0-decisions.md:11](reviews/M0-decisions.md)；[design/reviews/M0.md:39](reviews/M0.md) |
| D6 | 表 | 历史反向逐行精确镜像同公司原已过账行，不按当前配置重跑默认或派生 | [design/reviews/M0-decisions.md:12](reviews/M0-decisions.md)；[design/reviews/M0.md:40](reviews/M0.md) |
| D7 | 表 | 业务事件待转：转入时在写事务内按当前配置重算预览并比对指纹，指纹过期返回冲突，Web 只用原命令重试确认 | [design/reviews/M0-decisions.md:13](reviews/M0-decisions.md)；[design/reviews/M0.md:41](reviews/M0.md) |
| D8 | 表 | 报表水位为二元组：凭证 MAX(sequence) 与同公司科目 SUM(revision)，两者分别比较，不相加 | [design/reviews/M0-decisions.md:14](reviews/M0-decisions.md)；[design/reviews/M0.md:42](reviews/M0.md) |
| D9 | 表 | M0-R4 的 Windows `INVALID_SNAPSHOT` 无法复现时怎么结案（开发 5 在 main b0d… | [design/roadmap.md:205](roadmap.md) |
| D10 | 表 | M2 草案评审第三轮的两项分歧 | [design/roadmap.md:206](roadmap.md)；[docs/tradeoffs.md:39](../docs/tradeoffs.md)；[design/tasks/M2-04-legacy-reconciliation.md:18](tasks/M2-04-legacy-reconciliation.md) |
| D11 | 条目 |  | [design/reviews/S11.md:53](reviews/S11.md)；[design/reviews/S12.md:67](reviews/S12.md)；[design/reviews/S13.md:67](reviews/S13.md) 等 18 处 |
| D12 | 提及 | | [design/tasks/M0-R2-test-speedup.md](tasks/M0-R2-test-speedup.md) |
| D13 | 提及 | | [design/reviews/S4-retro.md](reviews/S4-retro.md)；[design/reviews/S4.md](reviews/S4.md)；[design/reviews/S5.md](reviews/S5.md) 等 9 处 |
| D14 | 无 | | |
| D15 | 提及 | | [design/reviews/M1.md](reviews/M1.md)；[design/reviews/S4-retro.md](reviews/S4-retro.md)；[design/reviews/S4.md](reviews/S4.md) 等 26 处 |
| D16 | 无 | | |
| D17 | 无 | | |
| D18 | 提及 | | [design/reviews/M1.md](reviews/M1.md)；[design/reviews/S25-retro.md](reviews/S25-retro.md)；[design/tasks/M1-R3-trade-report-capacity.md](tasks/M1-R3-trade-report-capacity.md) 等 7 处 |
| D19 | 无 | | |
| D20 | 提及 | SemVer，tag 写作 `vX.Y.Z`，修复用 Z 位；“按里程碑划分 Sprint”已由 D555 取代（同页第 5 行） | [docs/release/README.md](../docs/release/README.md)；[design/reviews/S25-retro.md](reviews/S25-retro.md)；[design/reviews/S25-review.md](reviews/S25-review.md) 等 7 处 |
| D21 | 条目 |  | [design/tasks/S43.md:118](tasks/S43.md) |
| D22 | 无 | | |
| D23 | 无 | | |
| D24 | 无 | | |
| D25 | 表 | 旧账 AP/AR 控制科目余额迁入后没有未结项，贸易子账与 GL 不一致（M1-R 提出） | [design/roadmap.md:207](roadmap.md)；[docs/tradeoffs.md:40](../docs/tradeoffs.md)；[design/tasks/M2-04-legacy-reconciliation.md:41](tasks/M2-04-legacy-reconciliation.md) |
| D26 | 表 | M2-04 是否要等 M2-03b 才能交付 | [design/roadmap.md:208](roadmap.md)；[docs/tradeoffs.md:41](../docs/tradeoffs.md)；[design/tasks/M2-03b-legacy-opening-open-items.md:6](tasks/M2-03b-legacy-opening-open-items.md) 等 5 处 |
| D27 | 无 | | |
| D28 | 无 | | |
| D29 | 无 | | |
| D30 | 表 | M2-03b 规范与 M1 模型的六处冲突/空白（不新增迁移） | [design/roadmap.md:209](roadmap.md)；[design/tasks/M2-03b-legacy-opening-open-items.md:8](tasks/M2-03b-legacy-opening-open-items.md)；[design/tasks/M2-03b-legacy-opening-open-items.md:115](tasks/M2-03b-legacy-opening-open-items.md) 等 4 处 |
| D31 | 提及 | | [design/tasks/REFAC-31-business-event-compute-split.md](tasks/REFAC-31-business-event-compute-split.md) |
| D32 | 提及 | | [design/tasks/REFAC-31-business-event-compute-split.md](tasks/REFAC-31-business-event-compute-split.md) |
| D33 | 无 | | |
| D34 | 无 | | |
| D35 | 无 | | |
| D36 | 无 | | |
| D37 | 无 | | |
| D38 | 提及 | | [design/roadmap.md](roadmap.md)；[docs/release/v0.3.0-retrospective.md](../docs/release/v0.3.0-retrospective.md) |
| D39 | 无 | | |
| D40 | 无 | | |
| D41 | 无 | | |
| D42 | 无 | | |
| D43 | 无 | | |
| D44 | 无 | | |
| D45 | 无 | | |
| D46 | 无 | | |
| D47 | 无 | | |
| D48 | 无 | | |
| D49 | 无 | | |
| D50 | 无 | | |
| D51 | 表 | M1-R3 带核销/调整历史和并发后，账龄、余额和对账报表超出 D18 预算，是否允许新增迁移 | [design/roadmap.md:210](roadmap.md)；[design/roadmap.md:225](roadmap.md) |
| D52 | 无 | | |
| D53 | 无 | | |
| D54 | 无 | | |
| D55 | 无 | | |
| D56 | 无 | | |
| D57 | 无 | | |
| D58 | 无 | | |
| D59 | 无 | | |
| D60 | 无 | | |
| D61 | 无 | | |
| D62 | 无 | | |
| D63 | 无 | | |
| D64 | 无 | | |
| D65 | 无 | | |
| D66 | 提及 | | [CHANGELOG.md](../CHANGELOG.md)；[docs/release/v0.3.0-release-notes.md](../docs/release/v0.3.0-release-notes.md) |
| D67 | 无 | | |
| D68 | 无 | | |
| D69 | 无 | | |
| D70 | 无 | | |
| D71 | 无 | | |
| D72 | 无 | | |
| D73 | 无 | | |
| D74 | 无 | | |
| D75 | 无 | | |
| D76 | 无 | | |
| D77 | 提及 | | [design/reviews/S5.md](reviews/S5.md)；[design/tasks/S5-i-grid-table-component-rules.md](tasks/S5-i-grid-table-component-rules.md)；[design/tasks/UI-11b-s5g-leftover-button-checkbox.md](tasks/UI-11b-s5g-leftover-button-checkbox.md) |
| D78 | 无 | | |
| D79 | 提及 | | [design/reviews/S4.md](reviews/S4.md)；[CHANGELOG.md](../CHANGELOG.md)；[docs/release/v0.4.0-release-notes.md](../docs/release/v0.4.0-release-notes.md) |
| D80 | 无 | | |
| D81 | 无 | | |
| D82 | 无 | | |
| D83 | 无 | | |
| D84 | 无 | | |
| D85 | 无 | | |
| D86 | 无 | | |
| D87 | 无 | | |
| D88 | 无 | | |
| D89 | 无 | | |
| D90 | 条目 |  | [design/roadmap.md:136](roadmap.md) |
| D91 | 无 | | |
| D92 | 条目 |  | [design/roadmap.md:137](roadmap.md) |
| D93 | 无 | | |
| D94 | 无 | | |
| D95 | 无 | | |
| D96 | 无 | | |
| D97 | 无 | | |
| D98 | 无 | | |
| D99 | 无 | | |
| D100 | 无 | | |
| D101 | 无 | | |
| D102 | 提及 | | [CHANGELOG.md](../CHANGELOG.md)；[docs/release/v0.4.0-release-notes.md](../docs/release/v0.4.0-release-notes.md) |
| D103 | 无 | | |
| D104 | 无 | | |
| D105 | 无 | | |
| D106 | 无 | | |
| D107 | 无 | | |
| D108 | 无 | | |
| D109 | 无 | | |
| D110 | 提及 | | [design/tasks/S5-f-shell-components-global-rules.md](tasks/S5-f-shell-components-global-rules.md)；[design/tasks/S5-i-grid-table-component-rules.md](tasks/S5-i-grid-table-component-rules.md) |
| D111 | 无 | | |
| D112 | 提及 | | [design/reviews/S5.md](reviews/S5.md)；[design/tasks/README.md](tasks/README.md)；[design/tasks/S5-g-delete-global-element-rules.md](tasks/S5-g-delete-global-element-rules.md) 等 5 处 |
| D113 | 无 | | |
| D114 | 无 | | |
| D115 | 条目 |  | [design/roadmap.md:142](roadmap.md) |
| D116 | 条目 |  | [design/tasks/S5-i-grid-table-component-rules.md:35](tasks/S5-i-grid-table-component-rules.md) |
| D117 | 无 | | |
| D118 | 条目 |  | [design/roadmap.md:142](roadmap.md) |
| D119 | 无 | | |
| D120 | 无 | | |
| D121 | 无 | | |
| D122 | 无 | | |
| D123 | 无 | | |
| D124 | 无 | | |
| D125 | 无 | | |
| D126 | 条目 |  | [design/roadmap.md:139](roadmap.md) |
| D127 | 无 | | |
| D128 | 无 | | |
| D129 | 无 | | |
| D130 | 无 | | |
| D131 | 表 | 改为 D133；S5 累计 CSS gzip +413 B | [design/reviews/S5.md:50](reviews/S5.md)；[design/roadmap.md:80](roadmap.md)；[design/tasks/README.md:303](tasks/README.md) |
| D132 | 无 | | |
| D133 | 条目 |  | [design/roadmap.md:80](roadmap.md)；[design/tasks/README.md:303](tasks/README.md) |
| D134 | 无 | | |
| D135 | 无 | | |
| D136 | 提及 | | [docs/release/v0.5.0-release-notes.md](../docs/release/v0.5.0-release-notes.md) |
| D137 | 无 | | |
| D138 | 无 | | |
| D139 | 无 | | |
| D140 | 提及 | | [design/reviews/S5.md](reviews/S5.md)；[design/tasks/README.md](tasks/README.md) |
| D141 | 无 | | |
| D142 | 无 | | |
| D143 | 无 | | |
| D144 | 无 | | |
| D145 | 无 | | |
| D146 | 提及 | | [docs/performance/e2e-01-concurrent-e2e.md](../docs/performance/e2e-01-concurrent-e2e.md) |
| D147 | 无 | | |
| D148 | 无 | | |
| D149 | 无 | | |
| D150 | 提及 | | [docs/performance/e2e-01-concurrent-e2e.md](../docs/performance/e2e-01-concurrent-e2e.md) |
| D151 | 无 | | |
| D152 | 无 | | |
| D153 | 无 | | |
| D154 | 无 | | |
| D155 | 无 | | |
| D156 | 无 | | |
| D157 | 无 | | |
| D158 | 无 | | |
| D159 | 无 | | |
| D160 | 无 | | |
| D161 | 无 | | |
| D162 | 无 | | |
| D163 | 无 | | |
| D164 | 无 | | |
| D165 | 无 | | |
| D166 | 无 | | |
| D167 | 无 | | |
| D168 | 提及 | | [docs/performance/e2e-01-concurrent-e2e.md](../docs/performance/e2e-01-concurrent-e2e.md) |
| D169 | 无 | | |
| D170 | 提及 | | [docs/performance/e2e-01-concurrent-e2e.md](../docs/performance/e2e-01-concurrent-e2e.md) |
| D171 | 无 | | |
| D172 | 提及 | | [docs/performance/e2e-01-concurrent-e2e.md](../docs/performance/e2e-01-concurrent-e2e.md) |
| D173 | 无 | | |
| D174 | 无 | | |
| D175 | 无 | | |
| D176 | 无 | | |
| D177 | 无 | | |
| D178 | 无 | | |
| D179 | 无 | | |
| D180 | 无 | | |
| D181 | 无 | | |
| D182 | 无 | | |
| D183 | 无 | | |
| D184 | 无 | | |
| D185 | 无 | | |
| D186 | 无 | | |
| D187 | 无 | | |
| D188 | 无 | | |
| D189 | 提及 | | [design/tasks/FLAKE-05-legacy-cli-tests-under-full-load.md](tasks/FLAKE-05-legacy-cli-tests-under-full-load.md)；[design/tasks/README.md](tasks/README.md) |
| D190 | 无 | | |
| D191 | 无 | | |
| D192 | 无 | | |
| D193 | 无 | | |
| D194 | 提及 | | [design/tasks/FLAKE-05-legacy-cli-tests-under-full-load.md](tasks/FLAKE-05-legacy-cli-tests-under-full-load.md) |
| D195 | 无 | | |
| D196 | 无 | | |
| D197 | 无 | | |
| D198 | 无 | | |
| D199 | 条目 |  | [design/tasks/CI-01-shard-weight-guard-and-wallclock.md:12](tasks/CI-01-shard-weight-guard-and-wallclock.md)；[design/tasks/CI-01-shard-weight-guard-and-wallclock.md:33](tasks/CI-01-shard-weight-guard-and-wallclock.md) |
| D200 | 无 | | |
| D201 | 无 | | |
| D202 | 无 | | |
| D203 | 无 | | |
| D204 | 条目 |  | [design/tasks/CI-01-shard-weight-guard-and-wallclock.md:10](tasks/CI-01-shard-weight-guard-and-wallclock.md)；[design/tasks/CI-01-shard-weight-guard-and-wallclock.md:27](tasks/CI-01-shard-weight-guard-and-wallclock.md) |
| D205 | 无 | | |
| D206 | 无 | | |
| D207 | 提及 | | [docs/demo/v0.6.0/run-through.md](../docs/demo/v0.6.0/run-through.md)；[docs/release/v0.6.0-retro.md](../docs/release/v0.6.0-retro.md)；[docs/release/v0.6.0-sprint-review.md](../docs/release/v0.6.0-sprint-review.md) |
| D208 | 提及 | | [docs/demo/v0.6.0/run-through.md](../docs/demo/v0.6.0/run-through.md)；[docs/demo/v0.7.0/run-through.md](../docs/demo/v0.7.0/run-through.md) |
| D209 | 无 | | |
| D210 | 无 | | |
| D211 | 无 | | |
| D212 | 无 | | |
| D213 | 无 | | |
| D214 | 无 | | |
| D215 | 无 | | |
| D216 | 提及 | | [design/reviews/S7-retro.md](reviews/S7-retro.md) |
| D217 | 提及 | | [design/reviews/S7-retro.md](reviews/S7-retro.md)；[design/reviews/S8.md](reviews/S8.md)；[design/reviews/S9.md](reviews/S9.md) 等 6 处 |
| D218 | 无 | | |
| D219 | 无 | | |
| D220 | 无 | | |
| D221 | 无 | | |
| D222 | 无 | | |
| D223 | 无 | | |
| D224 | 无 | | |
| D225 | 无 | | |
| D226 | 无 | | |
| D227 | 提及 | | [design/reviews/S7-retro.md](reviews/S7-retro.md)；[design/reviews/S7.md](reviews/S7.md)；[design/tasks/PROC-04-demo-stub-write-scripts-and-dry-run.md](tasks/PROC-04-demo-stub-write-scripts-and-dry-run.md) 等 4 处 |
| D228 | 提及 | | [design/reviews/S7-retro.md](reviews/S7-retro.md)；[design/reviews/S7.md](reviews/S7.md)；[design/tasks/PROC-04-demo-stub-write-scripts-and-dry-run.md](tasks/PROC-04-demo-stub-write-scripts-and-dry-run.md) 等 4 处 |
| D229 | 提及 | | [design/reviews/S7.md](reviews/S7.md)；[docs/demo/v0.7.0/run-through.md](../docs/demo/v0.7.0/run-through.md) |
| D230 | 提及 | | [design/reviews/S7-retro.md](reviews/S7-retro.md)；[design/reviews/S7.md](reviews/S7.md)；[docs/demo/v0.7.0/run-through.md](../docs/demo/v0.7.0/run-through.md) |
| D231 | 无 | | |
| D232 | 无 | | |
| D233 | 提及 | | [design/reviews/S8.md](reviews/S8.md)；[design/reviews/S9.md](reviews/S9.md) |
| D234 | 表 | S7 回顾行动项如何采纳 | [design/roadmap.md:211](roadmap.md)；[design/roadmap.md:143](roadmap.md)；[design/roadmap.md:148](roadmap.md) |
| D235 | 无 | | |
| D236 | 无 | | |
| D237 | 无 | | |
| D238 | 无 | | |
| D239 | 无 | | |
| D240 | 无 | | |
| D241 | 无 | | |
| D242 | 表 | TINV-01 | [design/reviews/S8.md:86](reviews/S8.md) |
| D243 | 提及 | | [design/reviews/S8.md](reviews/S8.md)；[design/tasks/README.md](tasks/README.md)；[docs/demo/v0.26.0/run-through.md](../docs/demo/v0.26.0/run-through.md) |
| D244 | 条目 |  | [design/reviews/S8.md:50](reviews/S8.md) |
| D245 | 提及 | | [design/reviews/S8.md](reviews/S8.md) |
| D246 | 无 | | |
| D247 | 表 | TINV-02 | [design/reviews/S8.md:87](reviews/S8.md) |
| D248 | 表 | TINV-02 | [design/reviews/S8.md:88](reviews/S8.md) |
| D249 | 提及 | | [design/reviews/S8-retro.md](reviews/S8-retro.md)；[design/reviews/S8.md](reviews/S8.md)；[design/tasks/README.md](tasks/README.md) |
| D250 | 条目 |  | [design/reviews/S8.md:52](reviews/S8.md) |
| D251 | 无 | | |
| D252 | 无 | | |
| D253 | 提及 | | [design/reviews/S8-retro.md](reviews/S8-retro.md)；[design/reviews/S8.md](reviews/S8.md)；[docs/demo/v0.8.0/run-through.md](../docs/demo/v0.8.0/run-through.md) |
| D254 | 表 | Demo | [design/reviews/S8.md:89](reviews/S8.md)；[docs/demo/v0.8.0/run-through.md:68](../docs/demo/v0.8.0/run-through.md) |
| D255 | 表 | Demo | [design/reviews/S8.md:90](reviews/S8.md)；[docs/demo/v0.8.0/run-through.md:69](../docs/demo/v0.8.0/run-through.md) |
| D256 | 表 | Demo | [design/reviews/S8.md:91](reviews/S8.md)；[docs/demo/v0.8.0/run-through.md:70](../docs/demo/v0.8.0/run-through.md) |
| D257 | 表 | `cc2aae8` | [docs/demo/v0.8.0/run-through.md:71](../docs/demo/v0.8.0/run-through.md) |
| D258 | 条目 |  | [design/roadmap.md:176](roadmap.md)；[design/roadmap.md:187](roadmap.md) |
| D259 | 提及 | | [design/reviews/S8.md](reviews/S8.md) |
| D260 | 无 | | |
| D261 | 无 | | |
| D262 | 无 | | |
| D263 | 条目 |  | [design/tasks/README.md:538](tasks/README.md)；[design/tasks/S10.md:17](tasks/S10.md)；[design/tasks/S11.md:19](tasks/S11.md) |
| D264 | 条目 |  | [design/tasks/TINV-04-invoice-list-source-order.md:36](tasks/TINV-04-invoice-list-source-order.md) |
| D265 | 无 | | |
| D266 | 条目 |  | [design/reviews/S9.md:59](reviews/S9.md) |
| D267 | 表 | TINV-03 | [design/reviews/S9.md:115](reviews/S9.md) |
| D268 | 提及 | | [design/reviews/S9.md](reviews/S9.md)；[design/tasks/README.md](tasks/README.md) |
| D269 | 条目 |  | [design/reviews/S9.md:55](reviews/S9.md) |
| D270 | 条目 |  | [design/reviews/S9.md:56](reviews/S9.md) |
| D271 | 无 | | |
| D272 | 提及 | | [design/reviews/S9-retro.md](reviews/S9-retro.md) |
| D273 | 无 | | |
| D274 | 提及 | | [design/reviews/S9-retro.md](reviews/S9-retro.md) |
| D275 | 条目 |  | [design/reviews/S9.md:57](reviews/S9.md)；[design/tasks/S16.md:19](tasks/S16.md)；[design/tasks/S17.md:19](tasks/S17.md) 等 5 处 |
| D276 | 条目 |  | [design/reviews/S9.md:58](reviews/S9.md) |
| D277 | 提及 | | [design/reviews/S9.md](reviews/S9.md) |
| D278 | 无 | | |
| D279 | 无 | | |
| D280 | 条目 |  | [design/tasks/GATE-01-minimal-resident-gate.md:72](tasks/GATE-01-minimal-resident-gate.md) |
| D281 | 无 | | |
| D282 | 条目 |  | [design/tasks/GATE-01-minimal-resident-gate.md:72](tasks/GATE-01-minimal-resident-gate.md) |
| D283 | 提及 | | [design/reviews/S9.md](reviews/S9.md) |
| D284 | 条目 |  | [design/reviews/S9.md:60](reviews/S9.md) |
| D285 | 表 | TINV-04 | [design/reviews/S9.md:116](reviews/S9.md) |
| D286 | 无 | | |
| D287 | 条目 |  | [design/reviews/S9.md:61](reviews/S9.md) |
| D288 | 表 | TINV-04 | [design/reviews/S9.md:117](reviews/S9.md) |
| D289 | 提及 | | [design/reviews/S9-retro.md](reviews/S9-retro.md)；[design/reviews/S9.md](reviews/S9.md) |
| D290 | 提及 | | [design/reviews/S10-retro.md](reviews/S10-retro.md)；[design/reviews/S9-retro.md](reviews/S9-retro.md)；[design/roadmap.md](roadmap.md) 等 5 处 |
| D291 | 表 | TINV-04 | [design/reviews/S9.md:118](reviews/S9.md) |
| D292 | 表 | TINV-04 | [design/reviews/S9.md:119](reviews/S9.md) |
| D293 | 提及 | | [design/reviews/S9-retro.md](reviews/S9-retro.md)；[design/reviews/S9.md](reviews/S9.md)；[design/tasks/CSS-02-tinv-source-min-width.md](tasks/CSS-02-tinv-source-min-width.md) |
| D294 | 提及 | | [design/reviews/S9-retro.md](reviews/S9-retro.md)；[design/reviews/S9.md](reviews/S9.md)；[design/tasks/GATE-01-minimal-resident-gate.md](tasks/GATE-01-minimal-resident-gate.md) 等 4 处 |
| D295 | 条目 |  | [design/reviews/S9.md:62](reviews/S9.md) |
| D296 | 无 | | |
| D297 | 无 | | |
| D298 | 表 | Demo | [design/reviews/S9.md:120](reviews/S9.md)；[docs/demo/v0.9.0/run-through.md:19](../docs/demo/v0.9.0/run-through.md) |
| D299 | 表 | Demo | [design/reviews/S9.md:121](reviews/S9.md)；[docs/demo/v0.9.0/run-through.md:20](../docs/demo/v0.9.0/run-through.md) |
| D300 | 表 | 22:00:46–22:02:48 | [docs/demo/v0.9.0/run-through.md:21](../docs/demo/v0.9.0/run-through.md) |
| D301 | 无 | | |
| D302 | 提及 | | [design/reviews/S10.md](reviews/S10.md)；[design/reviews/S9-retro.md](reviews/S9-retro.md)；[design/reviews/S9.md](reviews/S9.md) 等 8 处 |
| D303 | 无 | | |
| D304 | 无 | | |
| D305 | 提及 | | [design/reviews/S10.md](reviews/S10.md)；[design/tasks/README.md](tasks/README.md)；[design/tasks/S10.md](tasks/S10.md) |
| D306 | 无 | | |
| D307 | 条目 |  | [design/reviews/S10.md:58](reviews/S10.md) |
| D308 | 表 | （slot-1） | [design/reviews/S10.md:113](reviews/S10.md) |
| D309 | 无 | | |
| D310 | 表 | （slot-2） | [design/reviews/S10.md:114](reviews/S10.md) |
| D311 | 提及 | | [design/reviews/S10-retro.md](reviews/S10-retro.md)；[design/reviews/S10.md](reviews/S10.md)；[design/roadmap.md](roadmap.md) |
| D312 | 表 | （slot-3） | [design/reviews/S10.md:115](reviews/S10.md)；[design/reviews/S10.md:60](reviews/S10.md) |
| D313 | 无 | | |
| D314 | 提及 | | [design/reviews/S10-retro.md](reviews/S10-retro.md)；[design/roadmap.md](roadmap.md) |
| D315 | 提及 | | [design/reviews/S10-retro.md](reviews/S10-retro.md)；[design/reviews/S10.md](reviews/S10.md)；[design/roadmap.md](roadmap.md) |
| D316 | 提及 | | [design/reviews/S10-retro.md](reviews/S10-retro.md)；[design/roadmap.md](roadmap.md)；[design/tasks/S11.md](tasks/S11.md) 等 6 处 |
| D317 | 表 | （slot-4） | [design/reviews/S10.md:116](reviews/S10.md) |
| D318 | 条目 |  | [design/reviews/S10.md:61](reviews/S10.md) |
| D319 | 表 | （slot-5） | [design/reviews/S10.md:117](reviews/S10.md) |
| D320 | 条目 |  | [design/reviews/S10.md:62](reviews/S10.md) |
| D321 | 表 | （slot-1） | [design/reviews/S10.md:118](reviews/S10.md) |
| D322 | 表 | （slot-2） | [design/reviews/S10.md:119](reviews/S10.md) |
| D323 | 表 | （slot-3） | [design/reviews/S10.md:120](reviews/S10.md)；[design/reviews/S10.md:59](reviews/S10.md) |
| D324 | 表 | CSS-02 | [design/reviews/S10.md:121](reviews/S10.md) |
| D325 | 条目 |  | [design/reviews/S10.md:63](reviews/S10.md) |
| D326 | 无 | | |
| D327 | 条目 |  | [design/reviews/S10.md:64](reviews/S10.md) |
| D328 | 条目 |  | [design/reviews/S10.md:64](reviews/S10.md) |
| D329 | 无 | | |
| D330 | 表 | / D332 / D333 | [design/reviews/S10.md:122](reviews/S10.md) |
| D331 | 提及 | | [docs/demo/v0.10.0/run-through.md](../docs/demo/v0.10.0/run-through.md) |
| D332 | 提及 | | [design/reviews/S10-retro.md](reviews/S10-retro.md)；[design/reviews/S10.md](reviews/S10.md)；[docs/demo/v0.10.0/README.md](../docs/demo/v0.10.0/README.md) 等 4 处 |
| D333 | 提及 | | [design/reviews/S10-retro.md](reviews/S10-retro.md)；[design/reviews/S10.md](reviews/S10.md)；[docs/demo/v0.10.0/run-through.md](../docs/demo/v0.10.0/run-through.md) |
| D334 | 提及 | | [design/reviews/S10-retro.md](reviews/S10-retro.md)；[design/tasks/PROC-08-s10-retro-actions.md](tasks/PROC-08-s10-retro-actions.md)；[docs/demo/TEMPLATE.md](../docs/demo/TEMPLATE.md) |
| D335 | 提及 | | [design/reviews/S10.md](reviews/S10.md)；[CHANGELOG.md](../CHANGELOG.md)；[docs/release/README.md](../docs/release/README.md) 等 4 处 |
| D336 | 提及 | | [design/reviews/S10.md](reviews/S10.md)；[design/tasks/README.md](tasks/README.md)；[design/tasks/S11.md](tasks/S11.md) |
| D337 | 无 | | |
| D338 | 表 | S10 回顾行动项如何采纳；S11 第三个开发名额与版本号 | [design/roadmap.md:212](roadmap.md)；[design/roadmap.md:150](roadmap.md)；[design/roadmap.md:190](roadmap.md) 等 5 处 |
| D339 | 提及 | | [design/reviews/S10-retro.md](reviews/S10-retro.md)；[design/reviews/S10.md](reviews/S10.md)；[design/reviews/S11.md](reviews/S11.md) 等 9 处 |
| D340 | 条目 |  | [design/tasks/WEIGHT-01-shard-weight-calibration.md:12](tasks/WEIGHT-01-shard-weight-calibration.md) |
| D341 | 条目 |  | [design/tasks/WEIGHT-01-shard-weight-calibration.md:22](tasks/WEIGHT-01-shard-weight-calibration.md) |
| D342 | 无 | | |
| D343 | 条目 |  | [design/reviews/S11.md:64](reviews/S11.md) |
| D344 | 条目 |  | [design/reviews/S11.md:64](reviews/S11.md) |
| D345 | 表 | （slot-1） | [design/reviews/S11.md:132](reviews/S11.md) |
| D346 | 无 | | |
| D347 | 条目 |  | [design/reviews/S11.md:66](reviews/S11.md) |
| D348 | 表 | （slot-2） | [design/reviews/S11.md:133](reviews/S11.md)；[design/reviews/S11.md:65](reviews/S11.md) |
| D349 | 表 | TINV-06 | [design/reviews/S11.md:134](reviews/S11.md) |
| D350 | 条目 |  | [design/reviews/S11.md:67](reviews/S11.md) |
| D351 | 表 | / D355 | [design/reviews/S11.md:137](reviews/S11.md) |
| D352 | 无 | | |
| D353 | 表 | TINV-06 | [design/reviews/S11.md:135](reviews/S11.md) |
| D354 | 条目 |  | [design/reviews/S11.md:66](reviews/S11.md) |
| D355 | 无 | | |
| D356 | 无 | | |
| D357 | 无 | | |
| D358 | 条目 |  | [design/reviews/S11.md:67](reviews/S11.md) |
| D359 | 表 | TINV-06 | [design/reviews/S11.md:136](reviews/S11.md)；[design/reviews/S11.md:67](reviews/S11.md) |
| D360 | 无 | | |
| D361 | 无 | | |
| D362 | 条目 |  | [design/reviews/S11.md:68](reviews/S11.md) |
| D363 | 条目 |  | [design/reviews/S11.md:68](reviews/S11.md) |
| D364 | 条目 |  | [design/reviews/S11.md:69](reviews/S11.md) |
| D365 | 无 | | |
| D366 | 条目 |  | [design/reviews/S11.md:70](reviews/S11.md) |
| D367 | 条目 |  | [design/reviews/S11.md:70](reviews/S11.md) |
| D368 | 提及 | | [design/tasks/README.md](tasks/README.md)；[design/tasks/S12.md](tasks/S12.md) |
| D369 | 条目 |  | [design/tasks/S12.md:7](tasks/S12.md)；[design/tasks/S12.md:8](tasks/S12.md) |
| D370 | 提及 | | [design/reviews/S11.md](reviews/S11.md)；[design/reviews/S12.md](reviews/S12.md)；[design/tasks/README.md](tasks/README.md) 等 6 处 |
| D371 | 提及 | | [design/reviews/S11.md](reviews/S11.md)；[design/reviews/S12.md](reviews/S12.md)；[design/tasks/README.md](tasks/README.md) 等 5 处 |
| D372 | 提及 | | [docs/demo/v0.11.0/run-through.md](../docs/demo/v0.11.0/run-through.md) |
| D373 | 条目 |  | [design/reviews/S11.md:71](reviews/S11.md) |
| D374 | 无 | | |
| D375 | 条目 |  | [design/tasks/S12.md:205](tasks/S12.md)；[design/tasks/S12.md:230](tasks/S12.md)；[design/tasks/S12.md:262](tasks/S12.md) |
| D376 | 提及 | | [docs/demo/v0.11.0/README.md](../docs/demo/v0.11.0/README.md) |
| D377 | 条目 |  | [design/tasks/S12.md:10](tasks/S12.md)；[design/tasks/S12.md:230](tasks/S12.md)；[design/tasks/S12.md:262](tasks/S12.md) |
| D378 | 提及 | | [design/reviews/S12.md](reviews/S12.md)；[design/tasks/S12.md](tasks/S12.md) |
| D379 | 无 | | |
| D380 | 提及 | | [docs/demo/v0.11.0/README.md](../docs/demo/v0.11.0/README.md) |
| D381 | 表 | TORD-06 B8 | [design/reviews/S12.md:156](reviews/S12.md)；[design/reviews/S12.md:75](reviews/S12.md) |
| D382 | 表 | Demo | [design/reviews/S11.md:141](reviews/S11.md) |
| D383 | 提及 | | [docs/demo/v0.11.0/run-through.md](../docs/demo/v0.11.0/run-through.md) |
| D384 | 条目 |  | [design/tasks/S12.md:11](tasks/S12.md)；[design/tasks/S12.md:262](tasks/S12.md) |
| D385 | 表 | TINV-07 A7 | [design/reviews/S12.md:157](reviews/S12.md)；[design/reviews/S12.md:74](reviews/S12.md)；[design/tasks/S12.md:423](tasks/S12.md) |
| D386 | 表 | TINV-07 A7 | [design/reviews/S12.md:158](reviews/S12.md)；[design/reviews/S11-retro.md:39](reviews/S11-retro.md)；[design/reviews/S12.md:74](reviews/S12.md) |
| D387 | 表 | Demo | [design/reviews/S11.md:142](reviews/S11.md)；[design/tasks/S12.md:466](tasks/S12.md) |
| D388 | 提及 | | [design/reviews/S11-retro.md](reviews/S11-retro.md)；[design/reviews/S11.md](reviews/S11.md)；[design/tasks/README.md](tasks/README.md) 等 4 处 |
| D389 | 无 | | |
| D390 | 表 | TINV-07 A7 | [design/reviews/S12.md:159](reviews/S12.md)；[design/reviews/S12.md:74](reviews/S12.md) |
| D391 | 无 | | |
| D392 | 表 | Demo | [design/reviews/S11.md:143](reviews/S11.md) |
| D393 | 无 | | |
| D394 | 无 | | |
| D395 | 表 | Demo | [design/reviews/S11.md:144](reviews/S11.md) |
| D396 | 表 | TORD-06 B8 | [design/reviews/S12.md:160](reviews/S12.md)；[design/reviews/S12.md:75](reviews/S12.md) |
| D397 | 无 | | |
| D398 | 提及 | | [design/reviews/S11.md](reviews/S11.md)；[design/reviews/S12.md](reviews/S12.md)；[design/tasks/README.md](tasks/README.md) 等 9 处 |
| D399 | 表 | TINV-07 A7 | [design/reviews/S12.md:161](reviews/S12.md)；[design/reviews/S12.md:74](reviews/S12.md) |
| D400 | 条目 |  | [design/roadmap.md:149](roadmap.md)；[design/roadmap.md:179](roadmap.md) |
| D401 | 条目 |  | [design/reviews/S12.md:76](reviews/S12.md) |
| D402 | 表 | REFAC-01 F4 | [design/reviews/S12.md:162](reviews/S12.md)；[design/reviews/S12.md:77](reviews/S12.md) |
| D403 | 条目 |  | [design/reviews/S12.md:77](reviews/S12.md) |
| D404 | 条目 |  | [design/reviews/S12.md:77](reviews/S12.md) |
| D405 | 表 | REFAC-01 F4 | [design/reviews/S12.md:163](reviews/S12.md)；[design/reviews/S12.md:77](reviews/S12.md) |
| D406 | 条目 |  | [design/reviews/S12.md:78](reviews/S12.md)；[design/tasks/S12.md:14](tasks/S12.md) |
| D407 | 条目 |  | [design/reviews/S12.md:79](reviews/S12.md)；[design/tasks/S12.md:15](tasks/S12.md)；[design/tasks/S12.md:430](tasks/S12.md) |
| D408 | 条目 |  | [design/reviews/S12.md:79](reviews/S12.md)；[design/tasks/S12.md:365](tasks/S12.md)；[design/tasks/S12.md:430](tasks/S12.md) 等 5 处 |
| D409 | 条目 |  | [design/reviews/S12.md:78](reviews/S12.md)；[design/reviews/S12.md:100](reviews/S12.md) |
| D410 | 无 | | |
| D411 | 条目 |  | [design/reviews/S12.md:79](reviews/S12.md) |
| D412 | 条目 |  | [design/reviews/S12.md:79](reviews/S12.md) |
| D413 | 表 | （R2） | [design/reviews/S12.md:166](reviews/S12.md)；[design/reviews/S12.md:79](reviews/S12.md) |
| D414 | 条目 |  | [design/reviews/S12.md:80](reviews/S12.md) |
| D415 | 提及 | | [CHANGELOG.md](../CHANGELOG.md) |
| D416 | 提及 | | [design/roadmap.md](roadmap.md)；[design/tasks/README.md](tasks/README.md)；[design/tasks/S13.md](tasks/S13.md) |
| D417 | 条目 |  | [design/tasks/S13.md:7](tasks/S13.md) |
| D418 | 条目 |  | [design/tasks/S13.md:8](tasks/S13.md) |
| D419 | 条目 |  | [design/tasks/S13.md:9](tasks/S13.md) |
| D420 | 条目 |  | [design/reviews/S13.md:73](reviews/S13.md) |
| D421 | 条目 |  | [design/reviews/S13.md:73](reviews/S13.md)；[design/tasks/S13.md:246](tasks/S13.md) |
| D422 | 无 | | |
| D423 | 条目 |  | [design/reviews/S13.md:74](reviews/S13.md) |
| D424 | 条目 |  | [design/reviews/S13.md:78](reviews/S13.md) |
| D425 | 条目 |  | [design/reviews/S13.md:74](reviews/S13.md) |
| D426 | 提及 | | [design/reviews/S12-retro.md](reviews/S12-retro.md)；[design/reviews/S12.md](reviews/S12.md)；[docs/demo/v0.12.0/README.md](../docs/demo/v0.12.0/README.md) |
| D427 | 条目 |  | [design/reviews/S13.md:74](reviews/S13.md) |
| D428 | 条目 |  | [design/reviews/S13.md:78](reviews/S13.md) |
| D429 | 条目 |  | [design/reviews/S13.md:74](reviews/S13.md) |
| D430 | 条目 |  | [design/reviews/S13.md:83](reviews/S13.md) |
| D431 | 提及 | | [design/reviews/S13.md](reviews/S13.md)；[design/tasks/README.md](tasks/README.md)；[design/tasks/S13.md](tasks/S13.md) |
| D432 | 条目 |  | [design/reviews/S13.md:79](reviews/S13.md)；[design/tasks/REFAC-03b-company-journals-split.md:161](tasks/REFAC-03b-company-journals-split.md)；[design/tasks/REFAC-05b-order-workspace-split.md:115](tasks/REFAC-05b-order-workspace-split.md) 等 12 处 |
| D433 | 条目 |  | [design/reviews/S13.md:79](reviews/S13.md)；[design/tasks/S13.md:316](tasks/S13.md) |
| D434 | 条目 |  | [design/reviews/S13.md:83](reviews/S13.md)；[design/tasks/README.md:643](tasks/README.md)；[design/tasks/S13.md:41](tasks/S13.md) |
| D435 | 条目 |  | [design/reviews/S13.md:79](reviews/S13.md) |
| D436 | 条目 |  | [design/reviews/S13.md:87](reviews/S13.md) |
| D437 | 条目 |  | [design/reviews/S12-retro.md:60](reviews/S12-retro.md)；[design/reviews/S13.md:83](reviews/S13.md) |
| D438 | 条目 |  | [design/reviews/S13.md:88](reviews/S13.md)；[design/tasks/README.md:642](tasks/README.md)；[design/tasks/S13.md:40](tasks/S13.md) |
| D439 | 表 | REFAC-03b 的 P7 路由预算放宽：五个路由（凭证、业务事件、总账报表、期末结账、贸易报表）按同一口径（屏蔽哈希… | [design/tasks/S13.md:384](tasks/S13.md)；[design/reviews/S12-retro.md:61](reviews/S12-retro.md)；[design/reviews/S13.md:88](reviews/S13.md) 等 4 处 |
| D440 | 表 | DEMO-12 再给一次时段，不降级。“卡片标题与筛选栏间距 16 px”断言改为只记录实测值 | [design/tasks/S13.md:385](tasks/S13.md)；[design/reviews/S12.md:81](reviews/S12.md) |
| D441 | 表 | 上一次失败（准入徽标的正则把可访问名称中的 “trade” 当成原始键）按脚本问题处理，再给一次时段，排在 REFAC-… | [design/tasks/S13.md:386](tasks/S13.md)；[design/reviews/S12.md:81](reviews/S12.md) |
| D442 | 表 | 浏览器时段独占：本地 node / npm / vitest 只能在自己的修订轮次内运行 | [design/tasks/S13.md:387](tasks/S13.md)；[docs/demo/v0.30.0/run-through.md:62](../docs/demo/v0.30.0/run-through.md)；[docs/demo/v0.30.0/run-through.md:63](../docs/demo/v0.30.0/run-through.md) 等 22 处 |
| D443 | 表 | M2-05b 例外（方案 A）：允许新增 `packages/infra/test/legacy-opening-bat`… | [design/tasks/S13.md:388](tasks/S13.md)；[design/reviews/S12-retro.md:62](reviews/S12-retro.md)；[design/reviews/S13.md:89](reviews/S13.md) |
| D444 | 条目 |  | [design/reviews/S12.md:81](reviews/S12.md)；[design/roadmap.md:147](roadmap.md)；[design/tasks/S15.md:48](tasks/S15.md) 等 12 处 |
| D445 | 条目 |  | [design/tasks/README.md:623](tasks/README.md) |
| D446 | 条目 |  | [design/reviews/S12.md:81](reviews/S12.md)；[design/reviews/S13.md:90](reviews/S13.md) |
| D447 | 提及 | | [design/tasks/README.md](tasks/README.md)；[design/tasks/S14.md](tasks/S14.md) |
| D448 | 条目 |  | [design/reviews/S13.md:90](reviews/S13.md) |
| D449 | 条目 |  | [design/reviews/S13.md:90](reviews/S13.md) |
| D450 | 条目 |  | [design/reviews/S13.md:90](reviews/S13.md) |
| D451 | 表 | 认可 S12 回顾的 7 条行动项 | [design/tasks/S14.md:383](tasks/S14.md)；[design/reviews/S14.md:18](reviews/S14.md)；[design/reviews/S14.md:60](reviews/S14.md) 等 10 处 |
| D452 | 表 | 适用于 S14 各 REFAC 任务（REFAC-04 Q4a 及 REFAC-05、REFAC-06 的首屏条款）：首… | [design/tasks/S14.md:384](tasks/S14.md)；[design/reviews/S14.md:67](reviews/S14.md) |
| D453 | 表 | REFAC-04 修正 CSS 顺序的例外：① L2 只放宽一处：`journals/virtual-rows.tsx`… | [design/tasks/S14.md:385](tasks/S14.md)；[design/reviews/S14.md:68](reviews/S14.md) |
| D454 | 表 | 修订 D452（适用范围不变：S14 各 REFAC 任务的首屏条款） | [design/tasks/S14.md:386](tasks/S14.md)；[design/reviews/S14.md:69](reviews/S14.md)；[design/tasks/REFAC-05b-order-workspace-split.md:115](tasks/REFAC-05b-order-workspace-split.md) 等 9 处 |
| D455 | 表 | 用户文档与流程图中指向拆分前文件的 `file:line` 来源引用，逐条改到 `48ba245` 上的实际位置（5 个… | [design/tasks/S14.md:387](tasks/S14.md)；[design/reviews/S14.md:70](reviews/S14.md) |
| D456 | 表 | ① 认可 S13 回顾的 7 条行动项，落点写入 S15 计划 | [design/tasks/S14.md:388](tasks/S14.md)；[design/reviews/S14.md:71](reviews/S14.md)；[design/roadmap.md:97](roadmap.md) 等 18 处 |
| D457 | 表 | 接受 DEMO-14 的偏差，不重跑：① 时段前没有做 `slot-run -Stub` 桩演练与无浏览器演练 | [design/tasks/S14.md:389](tasks/S14.md)；[design/reviews/S14.md:72](reviews/S14.md)；[design/reviews/S14.md:80](reviews/S14.md) |
| D458 | 表 | （协调者，2026-11-23）v0.13.1 的日期 PR #246 同时更新 `docs/release/v0.13`… | [design/tasks/S14.md:390](tasks/S14.md)；[design/reviews/S14.md:73](reviews/S14.md) |
| D459 | 表 | 批准 S15 计划 | [design/tasks/S15.md:373](tasks/S15.md)；[design/reviews/S15.md:71](reviews/S15.md) |
| D460 | 表 | 行动项 | [design/reviews/S15.md:48](reviews/S15.md)；[design/tasks/S15.md:374](tasks/S15.md)；[design/reviews/S15.md:72](reviews/S15.md) 等 12 处 |
| D461 | 表 | REFAC-06c 的 P7 上限放宽：每个发票块路由的“路由新增”JS 由 ≤ +400 B 改为 ≤ **+900 … | [design/tasks/S15.md:375](tasks/S15.md)；[design/reviews/S15.md:73](reviews/S15.md)；[design/tasks/REFAC-05b-order-workspace-split.md:121](tasks/REFAC-05b-order-workspace-split.md) |
| D462 | 表 | REFAC-06b 的例外：发票路由 +220 B（屏蔽哈希后的 gzip-9）作为例外接受 | [design/tasks/S15.md:376](tasks/S15.md)；[design/reviews/S15.md:74](reviews/S15.md) |
| D463 | 表 | / D464 | [design/reviews/S15.md:51](reviews/S15.md)；[design/tasks/S15.md:377](tasks/S15.md)；[design/reviews/S15.md:75](reviews/S15.md) |
| D464 | 表 | JV-FIX-01 拉入 S15，作为泳道 D：凭证列表工具栏的刷新按钮改用独立的 `journal.refresh` … | [design/tasks/S15.md:378](tasks/S15.md)；[design/reviews/S15.md:76](reviews/S15.md) |
| D465 | 表 | –D467 | [design/reviews/S15.md:55](reviews/S15.md)；[design/tasks/S15.md:379](tasks/S15.md)；[design/reviews/S15.md:75](reviews/S15.md) |
| D466 | 表 | 测量之后到较新 main 之间的合并没有改到被测文件时，字节数不必在较新 main 上重测 | [design/tasks/S15.md:380](tasks/S15.md)；[design/reviews/S15.md:77](reviews/S15.md) |
| D467 | 表 | `run-main.ps1 -SkipCapture` | [design/reviews/S15.md:163](reviews/S15.md)；[design/tasks/S15.md:381](tasks/S15.md)；[design/reviews/S15.md:78](reviews/S15.md) |
| D468 | 表 | DEMO-15 的真实时段可以依靠 `slot-run` 自带的预检等待（连续 6 次 0，最长 15 分钟，不重试），… | [design/tasks/S16.md:368](tasks/S16.md)；[design/reviews/S15.md:79](reviews/S15.md) |
| D469 | 表 | `tradeGuiSmoke`（按 §5 计数 164 行）属存量超长函数。CI-03 获得例外：净增 ≤ 0 行 | [design/tasks/S16.md:369](tasks/S16.md)；[design/reviews/S16.md:70](reviews/S16.md)；[design/tasks/S17.md:10](tasks/S17.md) 等 4 处 |
| D470 | 表 | 协调者开全会话静默窗口：收到“resume”之前，各会话不启动本地 node / vitest / npm / 浏览器进… | [design/tasks/S16.md:370](tasks/S16.md)；[design/reviews/S15.md:79](reviews/S15.md) |
| D471 | 表 | DEMO-15 取图推迟，v0.14.0 的 tag 等 DEMO-15 完成 | [design/tasks/S16.md:371](tasks/S16.md)；[design/reviews/S15.md:79](reviews/S15.md) |
| D472 | 表 | S15 回顾 6 条行动项全部认可 | [design/tasks/S16.md:372](tasks/S16.md)；[design/reviews/S16.md:71](reviews/S16.md)；[design/tasks/S16.md:13](tasks/S16.md) |
| D473 | 表 | 取代 D472 的 tag 补充：v0.14.0 不在 main 上的任何合并提交打 tag | [design/tasks/S16.md:373](tasks/S16.md)；[design/reviews/S16.md:71](reviews/S16.md)；[design/tasks/S16.md:249](tasks/S16.md) 等 4 处 |
| D474 | 表 | 接受 SLOT-03 在冲突域外改 `scripts/slot/check-manifest.mjs` 一行：规则表的定… | [design/tasks/S16.md:374](tasks/S16.md)；[design/reviews/S16.md:72](reviews/S16.md)；[design/roadmap.md:194](roadmap.md) |
| D475 | 表 | 时段端口查询失败（提供程序报错或抛出异常）不算空闲：全量记录每条错误，exit 8，不重试 | [design/tasks/S16.md:375](tasks/S16.md)；[design/reviews/S16.md:73](reviews/S16.md)；[design/roadmap.md:194](roadmap.md) |
| D476 | 表 | REFAC-07 调整页路由“路由新增”JS（屏蔽哈希后的 gzip-9）沿用 D461 上限 **+900 B**，不… | [design/tasks/S17.md:275](tasks/S17.md) |
| D477 | 表 | 批准：TLIST-01 对存量超长函数 `OrderList`、`InvoiceList` 各给净增 ≤ 6 行的例外（… | [design/tasks/S17.md:276](tasks/S17.md) |
| D478 | 表 | DEMO-15 真实时段的静默窗口：收到“resume”前，所有会话不启动 node / npm / git / pws… | [design/tasks/S16.md:376](tasks/S16.md)；[design/reviews/S16.md:74](reviews/S16.md) |
| D479 | 表 | #264 在 `f325792` 获批后：重跑 D473 祖先检查（`072a575` → exit 0，`fe371b`… | [design/tasks/S16.md:377](tasks/S16.md)；[design/reviews/S16.md:74](reviews/S16.md) |
| D480 | 表 | DEMO-16 时段的静默窗口：所有开发停止本地 node / npm / vite / tsc / biome / v… | [design/tasks/S16.md:378](tasks/S16.md)；[design/reviews/S16.md:75](reviews/S16.md)；[design/reviews/S16.md:80](reviews/S16.md) 等 11 处 |
| D481 | 表 | 后干跑、`-SkipCapture` | [design/reviews/S16.md:159](reviews/S16.md)；[design/tasks/S16.md:379](tasks/S16.md)；[design/reviews/S16.md:75](reviews/S16.md) 等 5 处 |
| D482 | 表 | v0.15.0 的 tag 打在 `release/v0.15.0` 的 `e66ddd8`（tag 对象 `121ea`… | [design/tasks/S16.md:380](tasks/S16.md)；[design/reviews/S16.md:75](reviews/S16.md) |
| D483 | 表 | 发布分支分叉时，三点比较（`vA...vB`）从合并基开始比，会把已发布的文件再列一遍 | [design/tasks/S16.md:381](tasks/S16.md) |
| D484 | 表 | v0.16.0 的 tag 打在 `release/v0.16.0` 上审核通过的 RC head（`ac1c1d4`，… | [design/tasks/S17.md:277](tasks/S17.md)；[design/reviews/S17.md:71](reviews/S17.md) |
| D485 | 表 | FIX-TADJ-BUSY F2 第 5 步“账套选择可用”的断言移到第 7 步“清除草稿”之后：账套选择的禁用条件是 … | [design/tasks/S17.md:278](tasks/S17.md)；[design/reviews/S17.md:72](reviews/S17.md) |
| D486 | 表 | ：时段前演练没有执行新的取图脚本 | [design/reviews/S17.md:82](reviews/S17.md)；[design/tasks/S17.md:279](tasks/S17.md)；[design/reviews/S17.md:73](reviews/S17.md) 等 7 处 |
| D487 | 表 | S17 回顾行动 1、3 的发布 / Demo 细则：新增或改动的脚本各有演练证据（`run-main.ps1` 时段前… | [design/tasks/S18.md:118](tasks/S18.md)；[design/tasks/MEAS-01-bundle-measure-script.md:41](tasks/MEAS-01-bundle-measure-script.md)；[design/tasks/S18.md:72](tasks/S18.md) 等 12 处 |
| D488 | 表 | RUNMAIN-01 的验证占用了端口 4203：记为偏差，不重跑 | [design/tasks/S18.md:119](tasks/S18.md)；[design/reviews/S18.md:25](reviews/S18.md)；[design/reviews/S18.md:70](reviews/S18.md) |
| D489 | 表 | DEMO-18 第 0 步并入静默窗口内执行，但仍算作时段前门槛（不因并入而放宽） | [design/tasks/S18.md:120](tasks/S18.md)；[design/reviews/S18.md:71](reviews/S18.md) |
| D490 | 表 | 补上缺失的 `-Shots` 参数后重跑：属于修正调用，不算 D444 意义上的重试 | [design/tasks/S18.md:121](tasks/S18.md)；[design/reviews/S18.md:72](reviews/S18.md) |
| D491 | 表 | 允许一次性修正 `capture.mjs` 的选择器，并加一次干跑后再正式运行 | [design/tasks/S18.md:122](tasks/S18.md)；[design/reviews/S18.md:73](reviews/S18.md) |
| D492 | 表 | ：时段产物清理前没有记录哈希 | [design/reviews/S18.md:84](reviews/S18.md)；[design/tasks/S18.md:123](tasks/S18.md)；[design/reviews/S18.md:74](reviews/S18.md) 等 7 处 |
| D493 | 表 | ：`npm ci` 在窗口内运行；D489 / D490：窗口内步骤与演练命令不一致 | [design/reviews/S18.md:85](reviews/S18.md)；[design/tasks/S18.md:124](tasks/S18.md)；[design/reviews/S18.md:25](reviews/S18.md) 等 6 处 |
| D494 | 表 | 授权 v0.17.0 打 tag 并发布：做法同 D484，tag 打在 `release/v0.17.0` 上 #28… | [design/tasks/S18.md:125](tasks/S18.md)；[design/reviews/S18.md:76](reviews/S18.md) |
| D495 | 表 | 采纳 S18 回顾行动 3“RC 数字自查”：RC 文档（CHANGELOG、发布说明、Demo README、PR 正… | [design/tasks/S18.md:126](tasks/S18.md)；[design/reviews/S18-retro.md:46](reviews/S18-retro.md)；[design/reviews/S18.md:77](reviews/S18.md) 等 11 处 |
| D496 | 表 | / D498 / D499：窗口内步骤与演练命令仍不一致，`slot-run` 调用方式出错两次 | [design/reviews/S19.md:84](reviews/S19.md)；[design/tasks/S19.md:164](tasks/S19.md)；[design/reviews/S19.md:72](reviews/S19.md) 等 4 处 |
| D497 | 条目 |  | [design/reviews/S19.md:73](reviews/S19.md) |
| D498 | 条目 |  | [design/reviews/S19.md:74](reviews/S19.md)；[design/tasks/S20.md:96](tasks/S20.md) |
| D499 | 条目 |  | [design/reviews/S19.md:75](reviews/S19.md)；[design/tasks/S20.md:96](tasks/S20.md) |
| D500 | 表 | ：临时账套的实际路径没有记录 | [design/reviews/S19.md:86](reviews/S19.md)；[design/reviews/S19.md:76](reviews/S19.md)；[design/reviews/S20-retro.md:10](reviews/S20-retro.md) 等 5 处 |
| D501 | 表 | 授权发布 v0.18.0：建 `release/v0.18.0`，在已批准的 RC 头 `422d24b6c17c7cf`… | [design/tasks/S19.md:165](tasks/S19.md)；[design/reviews/S19.md:77](reviews/S19.md) |
| D502 | 表 | MEAS-01 M9 的哈希掩码口径统一用 #288 的 `-HASH` | [design/tasks/S20.md:181](tasks/S20.md) |
| D503 | 表 | 批准 DEMO-20 窗口：端口 `-Ports 4204` / `-Port 4204` | [design/tasks/S20.md:182](tasks/S20.md) |
| D504 | 表 | 包体积测量不在窗口内跑：窗口关闭、D500 清单与哈希保存后，单独跑一次 `bundle-measure.mjs`（钉 … | [design/tasks/S20.md:183](tasks/S20.md) |
| D505 | 表 | 门禁发现的 6 个长驻 node 服务与 ERP 无关，按“静默”放行，不停止、不终止 | [design/tasks/S20.md:184](tasks/S20.md) |
| D506 | 表 | 两处 `npm ci` 的控制台输出未保存，按 D500 先例接受、不重跑 | [design/tasks/S20.md:185](tasks/S20.md)；[design/tasks/S20.md:200](tasks/S20.md)；[design/tasks/S22.md:95](tasks/S22.md) 等 4 处 |
| D507 | 表 | PID 4056（`npx playwright test`）来源保持“无法判定”，不写成“与 ERP 无关” | [design/tasks/S20.md:186](tasks/S20.md)；[design/tasks/S20.md:197](tasks/S20.md)；[design/tasks/S22.md:14](tasks/S22.md) |
| D508 | 表 | 步骤 4 实际执行比批准原文多了 `\| Select -First 8` 管道：不重跑，接受这一偏差 | [design/tasks/S20.md:187](tasks/S20.md)；[design/tasks/S20.md:198](tasks/S20.md) |
| D509 | 表 | 开窗前没有跑新版 `-SkipCapture` | [design/tasks/S20.md:188](tasks/S20.md)；[design/tasks/S20.md:199](tasks/S20.md)；[design/tasks/S22.md:95](tasks/S22.md) 等 4 处 |
| D510 | 表 | 授权发布 v0.19.0：建 `release/v0.19.0`，在已批准的 RC head `10292ede0906`… | [design/tasks/S20.md:189](tasks/S20.md) |
| D511 | 表 | 采纳 S20 回顾行动 5 与行动 7：(5) 同一事实（步骤结果、退出码、计数）只写在 run-through，CHA… | [design/tasks/S20.md:190](tasks/S20.md)；[design/tasks/S22.md:68](tasks/S22.md) |
| D512 | 表 | 批准 SLOT-04 的 4c 在 `-Stub pass -Ports 4204` 下运行（不起服务、不造数、不开浏览… | [design/tasks/S21.md:165](tasks/S21.md)；[design/tasks/S21.md:166](tasks/S21.md) |
| D513 | 表 | 同步 #315 | [design/reviews/S22-review.md:51](reviews/S22-review.md)；[design/reviews/S22-review.md:75](reviews/S22-review.md)；[design/tasks/S22.md:176](tasks/S22.md) |
| D514 | 表 | S22 版本 v0.21.0 | [design/reviews/S22-review.md:76](reviews/S22-review.md)；[design/tasks/S22.md:177](tasks/S22.md) |
| D515 | 表 | –D517 | [design/reviews/S22-review.md:77](reviews/S22-review.md)；[design/tasks/S23.md:165](tasks/S23.md) |
| D516 | 表 | TSET-01：只在没有请求进行中（`!page.isFetching`）且未结项已加载、无下一页时判定 | [design/tasks/S23.md:166](tasks/S23.md)；[design/tasks/TSET-01-settlement-missing-selections.md:35](tasks/TSET-01-settlement-missing-selections.md) |
| D517 | 表 | SLOT-06：`slot-run.ps1` 在所有退出码 4 的检查之后、端口检查之前自动起 `gate-snapsh`… | [design/tasks/S23.md:167](tasks/S23.md) |
| D518 | 表 | TSET-01 焦点方案 | [design/reviews/S22-review.md:78](reviews/S22-review.md)；[design/tasks/S23.md:168](tasks/S23.md) |
| D519 | 表 | DEMO-22 体积例外 | [design/reviews/S22-review.md:79](reviews/S22-review.md)；[design/tasks/S23.md:169](tasks/S23.md) |
| D520 | 表 | TSET-01 N7 首屏预算口径 | [design/reviews/S22-review.md:80](reviews/S22-review.md)；[design/tasks/S23.md:170](tasks/S23.md)；[design/tasks/TEMPLATE.md:164](tasks/TEMPLATE.md) |
| D521 | 表 | DEMO-22 K2 金额断言作废，改由 TLIST-06 S3 证明 | [design/reviews/S22-review.md:81](reviews/S22-review.md)；[design/tasks/S23.md:171](tasks/S23.md)；[design/reviews/S22-retro.md:25](reviews/S22-retro.md) |
| D522 | 表 | SLOT-06 快照日志命名 `.stdout.log` / `.stderr.log` | [design/reviews/S22-review.md:82](reviews/S22-review.md)；[design/tasks/S23.md:172](tasks/S23.md) |
| D523 | 表 | TSET-01 测试行数超上限，接受 | [design/reviews/S22-review.md:83](reviews/S22-review.md)；[design/tasks/S23.md:173](tasks/S23.md) |
| D524 | 表 | SLOT-06 快照启动点不变；G6 只覆盖启动前的退出码 4 | [design/reviews/S22-review.md:84](reviews/S22-review.md)；[design/tasks/S23.md:174](tasks/S23.md) |
| D525 | 表 | REFAC-14 只改 `CompanyEvents` 的代码组织、不改行为：DOM、文案、请求顺序与焦点逐项不变 | [design/tasks/S24.md:166](tasks/S24.md) |
| D526 | 表 | REFAC-14 #326 中 `trade-orders.test.tsx` 的串行失败（导航用例超时）判为原有偶发，… | [design/tasks/S24.md:167](tasks/S24.md) |
| D527 | 表 | FLAKE-09 的原因推断与修法：证据支持的推断（未证明）是，web 测试的偶发失败来自 `isolate: fals`… | [design/tasks/S24.md:168](tasks/S24.md)；[design/tasks/FLAKE-09-web-async-wait.md:46](tasks/FLAKE-09-web-async-wait.md) |
| D528 | 表 | REFAC-15 只改 `CompanyReports` 的代码组织、不改行为：DOM、文案、URL 查询串写法、请求顺… | [design/tasks/S24.md:169](tasks/S24.md)；[design/tasks/REFAC-15-company-reports-split.md:83](tasks/REFAC-15-company-reports-split.md) |
| D529 | 表 | MEAS-02 只改 `scripts/measure/bundle-compare.mjs` 的代码组织、不改行为：同… | [design/tasks/S24.md:170](tasks/S24.md)；[design/tasks/MEAS-02-bundle-compare-split.md:47](tasks/MEAS-02-bundle-compare-split.md) |
| D530 | 表 | FLAKE-09 补充：高负载下，`setup.ts` 预加载路由的 `beforeAll` 会超过 15 s 的 ho… | [design/tasks/S24.md:171](tasks/S24.md)；[design/tasks/S24.md:13](tasks/S24.md) |
| D531 | 表 | FLAKE-09 补充：`asyncUtilTimeout` 由 3000 ms 提高到 5000 ms，R7 的预期失… | [design/tasks/S24.md:172](tasks/S24.md)；[design/tasks/S24.md:13](tasks/S24.md) |
| D532 | 表 | REFAC-16 只改 `RuleSettings` 的代码组织、不改行为：DOM、文案、请求顺序、查询键、锁定值序列与… | [design/tasks/S24.md:173](tasks/S24.md) |
| D533 | 表 | REFAC-17 只改 `prepareTradeAction` 的代码组织、不改行为：同样输入下返回值、错误（code… | [design/tasks/S24.md:174](tasks/S24.md) |
| D534 | 表 | REFAC-18 只改 `TradeEditor` 的代码组织、不改行为：DOM、文案、请求的 URL / 方法 / 请… | [design/tasks/S24.md:175](tasks/S24.md) |
| D535 | 表 | REFAC-19 只改 `reportRepository` 的代码组织、不改行为：对任何输入，每次 `db.query`… | [design/tasks/S24.md:176](tasks/S24.md) |
| D536 | 表 | REFAC-20 只改 `buildJournalPlan` 的代码组织、不改行为：对任何输入，返回的 `Journal`… | [design/tasks/S24.md:177](tasks/S24.md) |
| D537 | 表 | REFAC-18 R4 直接断言 4 改为 4a、4b（协调者代定）：原断言“付款条件 `dueDays` 为 `nul`… | [design/tasks/S24.md:178](tasks/S24.md) |
| D538 | 表 | `dueDays` / `discountDays` 前端空值映射 `null` 与契约不一致（#339 报告）的口径：… | [design/tasks/S24.md:179](tasks/S24.md)；[design/tasks/S24.md:21](tasks/S24.md)；[design/tasks/TMAS-01-trade-days-validation.md:67](tasks/TMAS-01-trade-days-validation.md) |
| D539 | 表 | TMAS-01 的口径（产品负责人，依据 D538）：付款条件 `dueDays` / `discountDays` 保… | [design/tasks/S24.md:180](tasks/S24.md) |
| D540 | 表 | REFAC-21 只改 `businessRepository` 的代码组织、不改行为：对任何输入，每次 `db.que`… | [design/tasks/S24.md:181](tasks/S24.md) |
| D541 | 表 | REFAC-22 只改 `AccountEditor` 的代码组织、不改行为：DOM（含属性顺序）、文案、请求的 URL… | [design/tasks/S24.md:182](tasks/S24.md) |
| D542 | 表 | REFAC-23 只改发票准备 `TradeDocumentService.prepare` 的代码组织、不改行为：返回… | [design/tasks/S24.md:183](tasks/S24.md) |
| D543 | 表 | REFAC-24 只改 `AiPanel` 的代码组织、不改行为：DOM（含属性顺序）、文案、请求的 URL / 方法 … | [design/tasks/S24.md:184](tasks/S24.md) |
| D544 | 表 | REFAC-25 只改 `journalRepository` 的代码组织、不改行为：SQL 文本（含空白与换行）、参数… | [design/tasks/S24.md:185](tasks/S24.md) |
| D545 | 表 | （协调者代定，REFAC-23 实施中）REFAC-23 R4 直接断言 1 改为：`gross = 0` 抛 `Dom`… | [design/tasks/S24.md:186](tasks/S24.md) |
| D546 | 表 | REFAC-26 只改 `tradeDocumentRepository` 的代码组织、不改行为：SQL 文本（含空白、… | [design/tasks/S24.md:187](tasks/S24.md) |
| D547 | 表 | REFAC-27 只改核销准备 `TradeDocumentService.prepareSettlement` 的代码… | [design/tasks/S24.md:188](tasks/S24.md) |
| D548 | 表 | REFAC-28 只改期末结账向导 `CloseWizard` 的代码组织、不改行为：DOM（含属性顺序）、请求 URL… | [design/tasks/S24.md:189](tasks/S24.md) |
| D549 | 表 | REFAC-29 只改期末结账页 `PeriodClose` 的代码组织、不改行为：DOM（含属性顺序）、请求 URL（… | [design/tasks/S24.md:190](tasks/S24.md) |
| D550 | 表 | REFAC-30 只改贸易计算器 `calculateTrade` 的代码组织、不改行为：返回值（键、值、键顺序、数组顺… | [design/tasks/S24.md:191](tasks/S24.md) |
| D551 | 表 | REFAC-31 只改业务事件预览计算 `compute` 的代码组织、不改行为：返回值（键、值、键顺序、`finger`… | [design/tasks/S24.md:192](tasks/S24.md) |
| D552 | 表 | REFAC-32 只改 AI 适配器 `CopilotAiAdapter.complete` 的代码组织、不改行为：结果… | [design/tasks/S24.md:193](tasks/S24.md) |
| D553 | 表 | REFAC-33 只改总账报表页 `LedgerReports.tsx` 的代码组织、不改行为：DOM（含属性顺序）、请… | [design/tasks/S24.md:194](tasks/S24.md) |
| D554 | 表 | REFAC-34 只改贸易单据路由 `registerTradeDocumentRoutes` 的代码组织、不改行为：每… | [design/tasks/S24.md:195](tasks/S24.md) |
| D555 | 表 | 团队迁移到 agile-ai-team `unified-agile-v1`：角色绑定、唯一待办（`design/tas`… | [design/tasks/S24.md:196](tasks/S24.md) |
| D556 | 表 | 知识待办 KDOC-01..11 的排序（排在 REFAC 之后，P3） | [design/tasks/S24.md:197](tasks/S24.md) |
| D557 | 表 | 设计阶段质量项的适用规则：纯重构只有不触及页面、也不触及有性能预算的路径时，才可把 UI / 性能标 `not_appl`… | [design/tasks/S24.md:198](tasks/S24.md)；[design/team-charter.md:94](team-charter.md) |
| D558 | 表 | KDOC 修正：KDOC-05 与 KDOC-07 共用 `docs/user/backup-and-legacy.md`… | [design/tasks/S24.md:199](tasks/S24.md) |
| D559 | 表 | #365 文档入口的证据口径：覆盖矩阵中每个标为“已覆盖”的格都要引用完整 SHA 与具体文件，否则降级为 partia… | [design/tasks/S24.md:200](tasks/S24.md) |
| D560 | 表 | KDOC-01、KDOC-02、KDOC-11 落地：新增 ADR-LOCAL-001（保持 SQLite 本机单用户，… | [design/tasks/S24.md:201](tasks/S24.md) |
| D561 | 表 | KDOC 文档页的钉版本口径：在 KDOC PR 中，本 PR 改动的页在 `docs/README.md` 覆盖矩阵中… | [design/tasks/S24.md:202](tasks/S24.md) |
| D562 | 表 | KDOC-03 落地：新增决定索引，用脚本从 `design/`、`docs/` 与 `CHANGELOG.md` 生成… | [design/tasks/S24.md:203](tasks/S24.md) |
| D563 | 表 | AI 讲解与教学模式（#372 §6b）：服务端**不**按教学模式拦截 `/api/v1/ai/explain`，界面… | [design/tasks/S24.md:204](tasks/S24.md) |
| D564 | 表 | KDOC-09 核对（#377）：D1、D2、D3、D51 原记录缺备选、代价、失效条件，由设计角色补记到路线图 §6.… | [design/tasks/S24.md:205](tasks/S24.md) |
| D565 | 表 | 重构 PR 中登记的现存缺陷立为候选：BUG-01（#371 孤立 `value`）、BUG-02a–d（#364 AI… | [design/tasks/S24.md:206](tasks/S24.md) |
| D566 | 表 | 用户要求（四个团队）：里程碑收尾时做一次合并的结果对目标检查与回顾，补充而不取代 Sprint 评审与回顾 | [design/tasks/S24.md:207](tasks/S24.md)；[design/tasks/MCF-16-tasks-readme-split.md:26](tasks/MCF-16-tasks-readme-split.md) |
| D567 | 表 | KDOC-01..11 全部合并或并入后，把 Knowledge Lead 报告的剩余文档缺口登记为候选 KGAP-01… | [design/tasks/S24.md:208](tasks/S24.md) |
| D568 | 表 | 接受 SEC-01 安全评审结论（#364 评论 7148351359），SEC-01 改为 done | [design/tasks/S24.md:209](tasks/S24.md) |
| D569 | 表 | KGAP-04 记为 done，状态格写明交付范围：#386（`13a437b`）交付 SEC-01 结论引用与官方负责… | [design/tasks/S24.md:210](tasks/S24.md) |
| D570 | 表 | SEC-02 Windows R6a：接受由同机同 Node 版本 `env: {}` 对照 spawn 实测证实的平台… | [design/tasks/S24.md:211](tasks/S24.md) |
| D571 | 表 | SEC-02 R6b：Windows 防火墙下的运行不计入验收，只记为流程偏差 | [design/tasks/S24.md:212](tasks/S24.md) |
| D572 | 表 | MCLOSE-01 R1：Delivery/Release 用一个只改文档的 PR 补齐 CHANGELOG `[Unr`… | [design/tasks/S24.md:213](tasks/S24.md) |
| D573 | 表 | MCLOSE-01 R2：v0.22.0 改基于从当前 main 新切的 RC，DEMO-23 RC `3566ddb`… | [design/tasks/S24.md:214](tasks/S24.md) |
| D574 | 表 | MCLOSE-01 K3：修订 D561，钉版本在同一 PR 的下一轮完成，或每个里程碑批量钉 | [design/tasks/S24.md:215](tasks/S24.md)；[design/tasks/TEMPLATE.md:170](tasks/TEMPLATE.md) |
| D575 | 表 | MCLOSE-01：其余 P2/P3 发现转为 Backlog 候选，各带负责人、优先级、验收标准与目标里程碑 | [design/tasks/S24.md:216](tasks/S24.md) |
| D576 | 表 | MCLOSE-01 R8b：REFAC-31、REFAC-34 的 R8b 不用 main Full 绿灯补记，记为“未… | [design/tasks/S24.md:217](tasks/S24.md) |
| D577 | 表 | MCLOSE-01：Backlog 中 SEC-01 的“现在只去掉……”改为历史基线措辞，由设计在收尾 PR 中修改 | [design/tasks/S24.md:218](tasks/S24.md) |
| D578 | 表 | MCLOSE-01：KGAP-01 的 QA 措辞作为候选（Knowledge Lead，P2）：#365、#368、#… | [design/tasks/S24.md:219](tasks/S24.md) |
| D579 | 表 | MCLOSE-01 目标里程碑：MCF 中未定里程碑的 P1/P2 项定为 S25，P3 项定为“Backlog（S25… | [design/tasks/S24.md:220](tasks/S24.md) |
| D580 | 表 | 接受 S25 计划：目标为 v0.22.0 基于当前 main 新切 RC 且 CHANGELOG 完整，并补齐 MCL… | [design/tasks/S25.md:49](tasks/S25.md) |
| D581 | 表 | MCF-01（#396）覆盖 v0.21.0 以来所有缺 CHANGELOG 条目的 PR，不限于收尾 R1 列出的几项 | [design/tasks/S25.md:50](tasks/S25.md) |
| D582 | 表 | MCF-17 结案：REFAC-34 的 R8b 已确认 | [design/tasks/S25.md:51](tasks/S25.md) |
| D583 | 表 | v0.22.0 RC2（#401，MCF-02）的 Demo 范围为 TSET-01、TMAS-01、BUG-01，BU… | [design/tasks/S25.md:52](tasks/S25.md) |
| D584 | 表 | 接受 MCF-16 拆分方案（MCF-16-tasks-readme-split.md）原文：目录 `design/ta`… | [design/tasks/S25.md:53](tasks/S25.md) |
| D585 | 表 | MCF-13、MCF-18a、MCF-18b 的规则按 #404 原文落入团队章程 §3 第 7、8 项：Reviewe… | [design/tasks/S25.md:54](tasks/S25.md) |
| D586 | 表 | #401（MCF-02）Demo 时段直接运行 `run-main.ps1`、未经 slot-run，且试运行 1–9 … | [design/tasks/S25.md:55](tasks/S25.md) |
| D587 | 表 | D7（业务事件待转）缺备选，与 D5、D6、D8 同类，并入 KGAP-03 的范围 | [design/tasks/S25.md:56](tasks/S25.md) |
| D588 | 表 | M1 之后的贸易设计（订单 TORD、从订单开票 TINV、TSET-01 等）散在各 Sprint 任务书，没有一页汇… | [design/tasks/S25.md:57](tasks/S25.md) |
| D589 | 表 | 关闭 C1（ADR-SME-001 等历史页与现行架构冲突）：这些页已有 D560 的“已取代”页首 | [design/tasks/S25.md:58](tasks/S25.md) |
| D590 | 表 | 授权 Release + Knowledge Lead（同一会话，以 KL 身份落文）为 MCF-12 修改根 `REA`… | [design/tasks/S25.md:59](tasks/S25.md) |
| D591 | 表 | 采纳 S25 回顾的三条行动：行动 3（生成器对“提及”只记文件、不记行号）并入 MCF-21 | [design/tasks/S25.md:60](tasks/S25.md)；[design/tasks/TEMPLATE.md:169](tasks/TEMPLATE.md)；[design/tasks/TEMPLATE.md:170](tasks/TEMPLATE.md) |
| D592 | 表 | 接受 S26 计划：目标、范围顺序、A–D 泳道与开发名额按本文件 | [design/tasks/S26.md:59](tasks/S26.md) |
| D593 | 表 | MCF-21 统一采用严格规则：不设豁免表，不改验收口径 | [design/tasks/S26.md:60](tasks/S26.md) |
| D594 | 表 | MCF-20 PR 照常评审，不在该 PR 内修统计预览崩溃：验收 3 标为 partial（GUI 只验到预览请求），… | [design/tasks/S26.md:61](tasks/S26.md) |
| D595 | 表 | 采纳 S26 回顾三项行动：① 需要开发的任务书逐条验收写明 PR 正文证据计划（证据类型 → 命令或产物 → 取证位置… | [design/tasks/S26.md:62](tasks/S26.md)；[design/tasks/TEMPLATE.md:171](tasks/TEMPLATE.md)；[design/tasks/TEMPLATE.md:172](tasks/TEMPLATE.md) |
| D596 | 表 | 接受 S27 计划：目标、范围（KGAP-06 至 KGAP-09）、A–C 泳道与开发名额按本文件 | [design/tasks/S27.md:103](tasks/S27.md)；[design/reviews/S27-review.md:14](reviews/S27-review.md) |
| D597 | 表 | TORD-05 订单列表筛选（补登编号，规则不变）：`party`、`side`、订单日期 `from` / `to`（… | [design/tasks/S27.md:104](tasks/S27.md) |
| D598 | 表 | TINV-05 发票列表筛选（补登编号，规则不变）：`party`、`side`、记账日期 `from` / `to`（… | [design/tasks/S27.md:105](tasks/S27.md) |
| D599 | 表 | TLIST-02 主数据页“刷新列表”（补登编号，规则不变）：对当前查询键 `resetQueries`（`exact:`… | [design/tasks/S27.md:106](tasks/S27.md) |
| D600 | 表 | **事后补记**（同 D564 方式，补记不改变现行规则）：贸易订单只插入、不修改、不取消 | [design/tasks/S27.md:107](tasks/S27.md) |
| D601 | 表 | KGAP-09 按已交付的格记为 done（计划允许逐格交付）：发布复核 `ci.md`、`migration-runb`… | [design/tasks/S27.md:109](tasks/S27.md)；[design/reviews/S27-review.md:14](reviews/S27-review.md)；[design/reviews/S27-review.md:27](reviews/S27-review.md) 等 4 处 |
| D602 | 表 | 接受 S28 计划：目标、范围（KGAP-10 至 KGAP-15、BUG-05、任务总表状态同步）、排序、A–E 泳道… | [design/tasks/S28.md:206](tasks/S28.md)；[design/reviews/S28-review.md:14](reviews/S28-review.md) |
| D603 | 表 | KGAP-12 QA 结果处置：06、11 两处 FAIL 为计划预期写错（与已文档化的续跑 `CONFLICT` 保护… | [design/tasks/S28.md:207](tasks/S28.md)；[design/reviews/S28-retro.md:12](reviews/S28-retro.md) |
| D604 | 表 | S28 收尾处置：BUG-05 的代码、测试、QA 与 `design/trade-design.md:51` 已满足验… | [design/tasks/S28.md:209](tasks/S28.md)；[design/reviews/S28-review.md:14](reviews/S28-review.md)；[design/reviews/S28-review.md:28](reviews/S28-review.md) 等 5 处 |
| D605 | 表 | 接受 S29 计划：目标、范围（KGAP-16、KGAP-15 复查节奏、KDOC-12、KDOC-13、S28 回顾行… | [design/tasks/S29.md:129](tasks/S29.md)；[design/reviews/S29-review.md:14](reviews/S29-review.md) |
| D606 | 表 | KGAP-16 定范围：**改验收，不做输入路径** | [design/tasks/S29.md:130](tasks/S29.md)；[design/reviews/S29-retro.md:9](reviews/S29-retro.md) |
| D607 | 表 | KGAP-15 复查节奏：S29 不排定复查 | [design/tasks/S29.md:131](tasks/S29.md)；[design/reviews/S29-review.md:14](reviews/S29-review.md) |
| D608 | 表 | 接受 S30 计划：目标、范围（KDOC-14、REFAC-35..37、S29 回顾行动 1–3）、排序、泳道与开发名… | [design/tasks/S30.md:249](tasks/S30.md)；[design/reviews/S30-review.md:16](reviews/S30-review.md) |
| D609 | 表 | S30 开发泳道排 ② 存量拆分 REFAC-35（`Reports.tsx`）、REFAC-36（`masterDat`… | [design/tasks/S30.md:250](tasks/S30.md) |
| D610 | 表 | 多订单合并开票不进 S30：会加迁移 021、改变发票级 `orderId` 契约（S19.md:27）、须先有功能设计… | [design/tasks/S30.md:251](tasks/S30.md)；[design/reviews/S30-review.md:86](reviews/S30-review.md)；[design/tasks/S30.md:241](tasks/S30.md) |
| D611 | 表 | KDOC-14 的目标范围由 `:51–58` 改为 `:52–58`：按 S29 行动 2 打开 `34ec97c` … | [design/tasks/S30.md:252](tasks/S30.md) |
| D612 | 表 | REFAC-35 不改行为，只改 `Reports.tsx` 的代码组织（拆到新目录 `packages/web/src`… | [design/tasks/S30.md:253](tasks/S30.md) |
| D613 | 表 | REFAC-36 不改行为、SQL 文本与参数逐字节不变、调用序列等价，不跑 Bench | [design/tasks/S30.md:254](tasks/S30.md) |
| D614 | 表 | REFAC-37 不改行为与错误先后：只改 `dimensions.ts` 的代码组织（拆出同目录 `dimension`… | [design/tasks/S30.md:255](tasks/S30.md) |
| D615 | 表 | 三项 REFAC 的函数长度与嵌套深度统一用 S30 统一量法（`@babel/parser` 脚本，不具名函数体与无花… | [design/tasks/S30.md:256](tasks/S30.md)；[design/reviews/S30-retro.md:9](reviews/S30-retro.md) |
| D616 | 表 | REFAC-35 开放问题 3 采用默认方案：`4d296bf` 上 `Reports.tsx` 的 3 处阶段判定（``… | [design/tasks/S30.md:257](tasks/S30.md)；[design/reviews/S30-review.md:16](reviews/S30-review.md) |
| D617 | 表 | D610 定为方案 C：多订单合并开票暂缓，留在 Backlog 候选池，不立任务号 | [design/tasks/S31.md:165](tasks/S31.md)；[design/reviews/S31-review.md:16](reviews/S31-review.md) |
| D618 | 表 | 接受 S31 计划：目标、范围（KDOC-15、REFAC-38..40、S30 回顾行动 1–3）、排序、泳道与开发名… | [design/tasks/S31.md:166](tasks/S31.md) |
| D619 | 表 | S31 开发泳道排 ② 存量拆分 REFAC-38（`Dimensions.tsx`）、REFAC-39（`tradeR`… | [design/tasks/S31.md:167](tasks/S31.md) |
| D620 | 表 | KGAP-15 复查（D607，2026-11-26，限时 30 分钟内）：找到 GitHub Docs Hosting… | [design/tasks/S31.md:168](tasks/S31.md) |
| D621 | 表 | REFAC-38 任务书：`Dimensions.tsx` 只拆不改行为（DOM、请求、焦点、Hook 序列、组件边界与… | [design/tasks/S31.md:169](tasks/S31.md) |
| D622 | 表 | REFAC-39 任务书：`tradeReportingRepository` 只拆不改行为（SQL 文本与参数逐字节不… | [design/tasks/S31.md:170](tasks/S31.md) |
| D623 | 表 | REFAC-40 任务书：`buildReports` 只拆不改行为（导出与签名、公开推断类型、返回值含键序与 `-0`… | [design/tasks/S31.md:171](tasks/S31.md) |
| D624 | 表 | REFAC-38 的 R5a 例外：`DimensionEditor` 草稿 `useState` 的类型实参由 `Re`… | [design/tasks/S31.md:172](tasks/S31.md)；[design/reviews/S31-review.md:16](reviews/S31-review.md) |
| D625 | 表 | 接受 S32 计划：目标、范围（REFAC-41..43、S31 回顾行动 1）、排序、泳道与开发名额（占 3）按本文件… | [design/tasks/S32.md:242](tasks/S32.md)；[design/reviews/S32-review.md:16](reviews/S32-review.md) |
| D626 | 表 | S32 开发泳道排 ② 存量拆分 REFAC-41（`business-events/editors.tsx`）、REF… | [design/tasks/S32.md:243](tasks/S32.md)；[design/tasks/S33.md:35](tasks/S33.md) |
| D627 | 表 | REFAC-41 任务书：`editors.tsx` 只拆不改行为（DOM、请求、焦点、键盘含 Ctrl / ⌘ + E… | [design/tasks/S32.md:244](tasks/S32.md) |
| D628 | 表 | REFAC-42 任务书：`registerBusinessRoutes` 只拆不改行为（导出与签名、12 条路由的注册… | [design/tasks/S32.md:245](tasks/S32.md) |
| D629 | 表 | REFAC-43 任务书：`validateTradeConfig` 只拆不改行为（导出与签名含 `.length`、公… | [design/tasks/S32.md:246](tasks/S32.md) |
| D630 | 表 | Node 响应头 `date` 不受冻结 `Date` 影响：探针侧经 `registerTestRoutes` 的 ``… | [design/tasks/S32.md:247](tasks/S32.md) |
| D631 | 表 | REFAC-42 的 R4 规则 1（grep 无 `randomUUID`）与规则 2（mock 替换）冲突：驱动拆成… | [design/tasks/S32.md:248](tasks/S32.md) |
| D632 | 表 | REFAC-41 的 R4 第 1 项 grep 与第 2 项 spyOn 冲突，与 D631 同口径：grep 覆盖驱… | [design/tasks/S32.md:249](tasks/S32.md)；[design/reviews/S32-review.md:16](reviews/S32-review.md) |
| D633 | 表 | 用户授权（“按建议”）：a 授权决定 A，对 4173 私有副本取快照并隔离演练 | [design/tasks/S33.md:149](tasks/S33.md) |
| D634 | 表 | 接受 S33 计划：目标、排序、泳道（开发名额占 2）、砍项按本文件执行；承诺 v0.22.0 | [design/tasks/S33.md:150](tasks/S33.md) |
| D635 | 表 | M2-05 真实演练的执行规则：前置输入 P1–P7 由用户提供，缺项即停在对应步骤之前 | [design/tasks/S33.md:151](tasks/S33.md) |
| D636 | 表 | v0.22.0 改为从**本计划合并后**的 main 新切 RC（取代固定在 `13a4199` 的 RC2） | [design/tasks/S33.md:152](tasks/S33.md) |
| D637 | 表 | Dependabot 分两个阶段 | [design/tasks/S33.md:153](tasks/S33.md) |
| D638 | 表 | P12 已决（D633 d）：不采用本机模型。路线图 §6.1 AI 补记行 ④ 改为已决 | [design/tasks/S33.md:154](tasks/S33.md) |
| D639 | 表 | KGAP-15 复查（D620，2026-11-27，限时 30 分钟内）：GitHub Docs 的 security… | [design/tasks/S33.md:155](tasks/S33.md) |
| D640 | 表 | S33 不排 ② 存量拆分，第 3 个开发名额空着：演练、发布、依赖升级都要求 main 稳定 | [design/tasks/S33.md:156](tasks/S33.md) |
| D641 | 表 | 新功能候选按序写入 backlog/FEAT.md：FEAT-01 库存与成本（OQ-01 下一项，S34 先出设计与切… | [design/tasks/S33.md:157](tasks/S33.md) |
| D642 | 表 | #390 的替代 PR 继承 #390 的顺位与门禁（D637） | [design/tasks/S33.md:158](tasks/S33.md) |
| D643 | 表 | 库存成本方法定为 FIFO，按法人 × 库存商品一个成本池 | [design/inventory-design.md:276](inventory-design.md)；[design/reviews/S34-review.md:16](reviews/S34-review.md) |
| D644 | 表 | 库存商品是 `trade_products` 的第三种类型 `stock`，必填存货科目（INVENTORY 控制科目）… | [design/inventory-design.md:277](inventory-design.md) |
| D645 | 表 | INV-A 采用“开票即收发”：采购发票过账即入库，销售发票过账即出库；物理收发分离与暂估留到 INV-E | [design/inventory-design.md:278](inventory-design.md) |
| D646 | 表 | 日期链：商品的日期高水位取其全部移动（含冲回）的最大记账日期 | [design/inventory-design.md:279](inventory-design.md) |
| D647 | 表 | 取消按发票组：一张发票只有在它涉及的每个商品的有效序列（未取消的发票组）中都是最后一组时才可取消，可连续逆序取消 | [design/inventory-design.md:280](inventory-design.md) |
| D648 | 表 | 库存与发票在同一事务、同一张凭证中过账 | [design/inventory-design.md:281](inventory-design.md)；[design/tasks/INV-04-sales-issue-cogs.md:24](tasks/INV-04-sales-issue-cogs.md) |
| D649 | 表 | 存货控制科目用与 AP/AR 相同的核对公式与报表行，INV-A 的 `openingGlMinor` 为 0 | [design/inventory-design.md:282](inventory-design.md)；[design/tasks/INV-05-inventory-reconciliation.md:29](tasks/INV-05-inventory-reconciliation.md) |
| D650 | 表 | FIFO 层内成本：未扣完时按剩余成本 × 消耗量 / 剩余量 half-up 舍入，层的最后一次消耗吃尽尾差 | [design/inventory-design.md:283](inventory-design.md) |
| D651 | 表 | 界面流程：主数据加库存商品类型 | [design/inventory-design.md:284](inventory-design.md) |
| D652 | 表 | 性能工作量假设为每法人 2,000 库存商品、200,000 移动、≤ 20,000 剩余层，叠加 100 万 GL 行 | [design/inventory-design.md:285](inventory-design.md) |
| D653 | 表 | INV-A 切成 INV-01a、01b、02–08 九片，按冲突域并行（01a 与 02 先行 | [design/inventory-design.md:286](inventory-design.md) |
| D654 | 表 | 销售报价单（FEAT-02）可作为 S34 第一个开发切片 QUO-01，与本设计评审并行 | [design/inventory-design.md:287](inventory-design.md)；[design/tasks/INV-01a-inventory-migration-storage.md:29](tasks/INV-01a-inventory-migration-storage.md) |
| D655 | 表 | 存货科目在入库时固化到成本层 | [design/inventory-design.md:288](inventory-design.md)；[design/tasks/INV-01b-inventory-item-master.md:24](tasks/INV-01b-inventory-item-master.md)；[design/tasks/INV-05-inventory-reconciliation.md:28](tasks/INV-05-inventory-reconciliation.md) |
| D656 | 表 | 同一事务内先写父记录（发票、凭证、未结项与状态）再写库存，普通外键，不用延迟外键 | [design/inventory-design.md:289](inventory-design.md)；[design/tasks/INV-03-purchase-receipt-posting.md:31](tasks/INV-03-purchase-receipt-posting.md)；[design/tasks/INV-04-sales-issue-cogs.md:30](tasks/INV-04-sales-issue-cogs.md) |
| D657 | 表 | 库存迁移与报价迁移谁后合并，谁按实际前序出迁移证据：从 020 起的全链升级（经过先合并的迁移）与从实际 base 最新… | [design/inventory-design.md:290](inventory-design.md)；[design/inventory-design.md:166](inventory-design.md)；[design/inventory-design.md:267](inventory-design.md) 等 5 处 |
| D658 | 表 | Dependabot 泳道排序：先处理 #11，再处理 #489（#489 替代 #390） | [design/tasks/S34.md:37](tasks/S34.md) |
| D659 | 表 | 新建报价与转订单表单的日期默认取服务器业务日（`GET /api/v1/trade/business-day`），不用浏… | [design/tasks/S34.md:38](tasks/S34.md)；[design/tasks/QUO-01-sales-quote.md:41](tasks/QUO-01-sales-quote.md) |
| D660 | 表 | INV-06 再跑一次 R3（4207 时段，`b119a4e`），只跑一次，并披露第一次失败（焦点竞争） | [design/tasks/S34.md:39](tasks/S34.md) |
| D661 | 表 | INV-06 第三次 R3（`b119a4e`），先预检外部计数进程；结果 48/48 通过 | [design/tasks/S34.md:40](tasks/S34.md) |
| D662 | 表 | 销货成本与存货的分录按科目与必要维度（发票行显式维度与主数据默认维度）合计，每张发票每组一行，不按发票行或成本层分行 | [design/inventory-design.md:291](inventory-design.md)；[design/reviews/S34-review.md:13](reviews/S34-review.md)；[design/tasks/INV-04-sales-issue-cogs.md:26](tasks/INV-04-sales-issue-cogs.md) |
| D663 | 表 | INV-07 的范围扩到 `trade-adjustments/action-commands.ts` 的 `repor`… | [design/tasks/S34.md:41](tasks/S34.md)；[design/tasks/INV-07-invoice-inventory-display.md:10](tasks/INV-07-invoice-inventory-display.md) |
| D664 | 表 | 批准 INV-05 一次 R3（4207 时段）：构建、预演、正式各一次 | [design/tasks/S34.md:42](tasks/S34.md) |
| D665 | 表 | INV-05 界面文案改动后，批准对受影响截图在 `9ec9249` 重拍一次；结果 16/16 通过 | [design/tasks/S34.md:43](tasks/S34.md) |
| D666 | 表 | INV-07 一次 R3（`6c6902c`），按标准三步 | [design/tasks/S34.md:44](tasks/S34.md) |
| D667 | 表 | INV-05 释放时段后，INV-07 在推送后的最终 head `8dad570` 上再预演并正式运行一次 | [design/tasks/S34.md:45](tasks/S34.md) |
| D668 | 表 | D663 的挂接点再扩到 `use-action-entry.ts` 与 `action-messages.tsx`，只… | [design/tasks/S34.md:46](tasks/S34.md) |
| D669 | 表 | INV-07 最后一次额外运行（由 `bfcb5a5` 改到 `418dcfa`） | [design/tasks/S34.md:47](tasks/S34.md)；[design/tasks/TEMPLATE.md:46](tasks/TEMPLATE.md) |
| D670 | 表 | 修两处脚本（链接跳转放最后、显式 15 秒超时）后做最终一次运行 | [design/tasks/S34.md:48](tasks/S34.md) |
| D671 | 表 | 改用 Router `Link` 修复后，在新的最终 head `96a8637` 上做一次正式 R3 | [design/tasks/S34.md:49](tasks/S34.md) |
| D672 | 表 | INV-08 修复后，在最终完整 SHA 上手动触发一次每晚 Bench（基线为空，`sweep=false`），作为 … | [design/tasks/S34.md:50](tasks/S34.md) |
| D673 | 表 | v0.23.0 RC1 的 Demo 单次实跑，不走完整时段流程 | [design/tasks/S34.md:51](tasks/S34.md) |
| D674 | 表 | Demo 依赖安装失败时，用 `npm ci --registry=https://registry.npmjs.org`… | [design/tasks/S34.md:52](tasks/S34.md)；[design/reviews/S34-review.md:16](reviews/S34-review.md) |
| D675 | 表 | 接受 S35 计划：选 TORD-09（FEAT-04）与 S34 回顾行动 1–4（CI-04、PROC-10、CI-… | [design/tasks/S35.md:181](tasks/S35.md)；[design/reviews/S35-review.md:22](reviews/S35-review.md) |
| D676 | 表 | 订单与报价支持库存商品：采购建议列费用与库存商品，销售订单与报价建议列服务与库存商品 | [design/tasks/S35.md:182](tasks/S35.md)；[design/tasks/TORD-09-order-stock-items.md:41](tasks/TORD-09-order-stock-items.md) |
| D677 | 表 | 界面内跳转一律用路由器的 `Link` 或 `navigate`，不用原生 `href="#/…"` | [design/tasks/S35.md:183](tasks/S35.md)；[design/tasks/TORD-09-order-stock-items.md:43](tasks/TORD-09-order-stock-items.md) |
| D678 | 表 | R3 取证的对话框一律经共用模块按步骤处理：每步写明期待的类型、次数、处理方式与超时上限 | [design/tasks/S35.md:184](tasks/S35.md) |
| D679 | 表 | 夹具的确定性规则只管“写进账套、之后要比较的数据”：这类数据的时钟与 ID 一律由参数注入，PR 附两次生成结果的哈希 | [design/tasks/S35.md:185](tasks/S35.md) |
| D680 | 表 | 决定索引检查进 CI：PR 的 `verify` 作业（单作业）每次运行一次 `node scripts/gen-dec`… | [design/tasks/S35.md:186](tasks/S35.md) |
| D681 | 表 | Demo 默认用 CI 在 Windows 上按锁文件构建的依赖包（工件附清单 | [design/tasks/S35.md:187](tasks/S35.md) |
| D682 | 表 | Demo 依赖包打包时排除含非 ASCII 字符的路径，逐条列入清单字段 `excludedNonAscii`，CI 日… | [design/tasks/S35.md:188](tasks/S35.md) |
| D683 | 表 | TORD-09 首屏 gzip ±0 已满足 | [design/tasks/S35.md:189](tasks/S35.md)；[design/reviews/S35-review.md:18](reviews/S35-review.md)；[design/reviews/S35-review.md:22](reviews/S35-review.md) |
| D684 | 表 | 接受 S36 计划：INV-B 做设计并开发 | [design/tasks/S36.md:178](tasks/S36.md) |
| D685 | 表 | 本 Sprint 最多加一个迁移，只能由 INV-B 的一个切片加，占用 023 | [design/tasks/S36.md:179](tasks/S36.md) |
| D686 | 表 | 设计的落点与门禁：INV-B、INV-C 写成 `design/inventory-design.md` 的续篇章节（I… | [design/tasks/S36.md:180](tasks/S36.md) |
| D687 | 表 | 税的第一块选月度税结算：按税期汇总进项、销项，生成结算凭证，处理留抵与税款支付，迟到的更正按 OQ-05 归期 | [design/tasks/S36.md:181](tasks/S36.md) |
| D688 | 表 | ② 存量本 Sprint 拆 `MasterSettings`（175 行）与 `TradePeriodAdmissio`… | [design/tasks/S36.md:182](tasks/S36.md) |
| D689 | 表 | S35 回顾行动 2、3 由 PROC-11 写入模板 | [design/tasks/S36.md:183](tasks/S36.md)；[design/tasks/TEMPLATE.md:104](tasks/TEMPLATE.md) |
| D690 | 表 | v0.24.0 Demo 的步骤 7–9 与 390 宽缺口按偏差接受，不补跑。理由：步骤 7 已到发票预览 | [design/tasks/S36.md:184](tasks/S36.md) |
| D691 | 表 | v0.24.0 Demo 的过程偏差接受，不追溯补证：没做 12(a)/(b) 核对、命令不是逐字原文、截图没断言教学开… | [design/tasks/S36.md:185](tasks/S36.md) |
| D692 | 表 | 经用户授权，v0.23.0（tag 指向 `7ac5841`）与 v0.24.0（tag 指向 `8e09e29`，La… | [design/tasks/S36.md:186](tasks/S36.md) |
| D693 | 表 | 因 Actions 账单问题，按用户指示把仓库临时改为 public，让 CI 能运行 | [design/tasks/S36.md:187](tasks/S36.md) |
| D694 | 表 | REFAC-45 占用 D442 本机时段 1，实跑任务书 R3、R4、R6、R7 的 node 驱动、测量和构建 | [design/tasks/S36.md:188](tasks/S36.md) |
| D695 | 表 | R7 不调用 bundle-measure.mjs 本体，因为它的 buildSide 会无条件执行 npm ci | [design/tasks/S36.md:189](tasks/S36.md)；[design/tasks/INV-17b-stocktake-http.md:82](tasks/INV-17b-stocktake-http.md) |
| D696 | 表 | 贷项行加可选 `movement:"return"` | [design/inventory-design.md:672](inventory-design.md) |
| D697 | 表 | 采购退货 `purchase_return` 只扣源入库层，按 D650 舍入 | [design/inventory-design.md:673](inventory-design.md) |
| D698 | 表 | 销售退货 `sales_return` 按消耗逆序、累计配额舍入取成本 | [design/inventory-design.md:674](inventory-design.md) |
| D699 | 表 | 移动加四种种类与 `credit_id`、`source_sequence` 两列及配套检查、触发器、部分索引 | [design/inventory-design.md:675](inventory-design.md) |
| D700 | 表 | 迁移 023 以 12 步重建移动表，层与消耗只换触发器；按 D657 出 020 全链与 022 紧邻两条证据 | [design/inventory-design.md:676](inventory-design.md) |
| D701 | 表 | 退货记在贷项日、按 R2 校验；退货冲回按 R4 | [design/inventory-design.md:677](inventory-design.md) |
| D702 | 表 | 贷项取消按 `credit_id` 冲回退货 | [design/inventory-design.md:678](inventory-design.md) |
| D703 | 表 | 退货成本进同一张贷项凭证：采购贷存货、尾差记销货成本；销售借存货、贷销货成本；按 D662 分组，零行不写 | [design/inventory-design.md:679](inventory-design.md) |
| D704 | 表 | 退货计划进指纹与预览；C1 成功、C2 过期、C3 先报层不足 | [design/inventory-design.md:680](inventory-design.md) |
| D705 | 表 | 子账查询纳入新种类，核对公式不变，守恒不变式覆盖退货 | [design/inventory-design.md:681](inventory-design.md) |
| D706 | 表 | 不支持情形：仅价格贷项、非库存行带 `movement`、期初项、已取消发票，各有验收 | [design/inventory-design.md:682](inventory-design.md) |
| D707 | 表 | 界面沿用调整页：库存行由未结项响应的 `stockLines` 识别（不加请求） | [design/inventory-design.md:683](inventory-design.md) |
| D708 | 表 | QA 独立实跑用本机时段 3（时段 2 释放后），覆盖 #518 的 R3/R4 和 #516 | [design/tasks/S36.md:190](tasks/S36.md) |
| D709 | 表 | D724 待决项缺省：税制采用中性命名 | [design/tasks/S36.md:191](tasks/S36.md) |
| D710 | 表 | 结算对象为法人 × 税期（`tax_date` 所在月）；按（税科目，维度）分组，不按税码或税率；税期与会计期间不绑定 | [design/tax-design.md:376](tax-design.md) |
| D711 | 表 | 明细 = 来源 `TRADE`、`TAX` 控制科目（结算科目除外）的凭证行，身份（`entry_id`，`line_n`… | [design/tax-design.md:377](tax-design.md) |
| D712 | 表 | 新增版本化设置：结算科目（负债、控制 `TAX`、`taxLiabilities`、非税码科目）与支付科目（现金） | [design/tax-design.md:378](tax-design.md) |
| D713 | 表 | 结算凭证按 R6；新适配器 `TAX`，期间模块 `tax`；会计日期 ≥ 税期末日；指纹防过期；> 500 行拒绝 | [design/tax-design.md:379](tax-design.md) |
| D714 | 表 | 头寸由事件顺序算出（纯函数）：负结算先冲现有应缴，超出部分才建批次；批次按产生顺序先进先出，来源税期只作追溯 | [design/tax-design.md:380](tax-design.md) |
| D715 | 表 | 税款支付是本模块的新动作，不走贸易付款或业务事件 | [design/tax-design.md:381](tax-design.md) |
| D716 | 表 | 重复运行只处理未认领明细；无则不写；有则生成更正，税期不变，会计日期由用户选 | [design/tax-design.md:382](tax-design.md) |
| D717 | 表 | 更早税期有未结算明细时只提醒 | [design/tax-design.md:383](tax-design.md) |
| D718 | 表 | 需要 `tax` 模块准入；不作为期间关闭前置；只能取消最后一个有效事件 | [design/tax-design.md:384](tax-design.md) |
| D719 | 表 | 核对式按 §6，按当前过账，不按日期截止 | [design/tax-design.md:385](tax-design.md) |
| D720 | 表 | 迁移按 §9：一个索引、五张表、不可变触发器、认领表可在取消后删除 | [design/tax-design.md:386](tax-design.md) |
| D721 | 表 | 独立懒加载页面 `/tax-settlements`，导航在“总账”组；设置放在本页 | [design/tax-design.md:387](tax-design.md) |
| D722 | 表 | 性能按 §8：读与支付按指南，1,000/10,000 条明细的结算待实测 | [design/tax-design.md:388](tax-design.md) |
| D723 | 表 | 五个切片按 §11；只有 TAX-02 加迁移 | [design/tax-design.md:389](tax-design.md) |
| D724 | 表 | 待决（不阻塞中性规则）：辖区相关科目命名与申报表格式（用户） | [design/tax-design.md:390](tax-design.md) |
| D725 | 提及 | | [design/tasks/S36.md](tasks/S36.md)；[design/tax-design.md](tax-design.md) |
| D726 | 无 | | |
| D727 | 无 | | |
| D728 | 无 | | |
| D729 | 提及 | | [design/tasks/S36.md](tasks/S36.md)；[design/tax-design.md](tax-design.md) |
| D730 | 表 | 范围按 §1：一个法人一个会计币 | [design/fx-design.md:671](fx-design.md) |
| D731 | 表 | 新增 `currencies`，会计币一行由迁移写入且不可停用 | [design/fx-design.md:672](fx-design.md) |
| D732 | 表 | `fx_rates`：即期与期末两类，直接标价，汇率 × 10^8 整数，换算因子，版本只增 | [design/fx-design.md:673](fx-design.md) |
| D733 | 表 | 单据、结算、重估都存汇率快照（主键与值），历史按快照重算 | [design/fx-design.md:674](fx-design.md) |
| D734 | 表 | 先在原币用共享计算器算，再逐行逐构成换算，合计为行之和；half-up 精确整数 | [design/fx-design.md:675](fx-design.md) |
| D735 | 表 | 现有金额列保持原币 | [design/fx-design.md:676](fx-design.md) |
| D736 | 表 | 部分结算按累计配额取 H 份额（减去已消耗，含贷项）、各 U 桶按比例取份额，尾次吃尽 | [design/fx-design.md:677](fx-design.md) |
| D737 | 表 | 贷项继承原发票汇率 | [design/fx-design.md:678](fx-design.md) |
| D738 | 表 | 重估：标准方法、按增量连续、三范围（items、cash、gl）分开 | [design/fx-design.md:679](fx-design.md) |
| D739 | 表 | 新增版本化 `fx_settings`：已实现与未实现的收益、损失四个科目；缺设置拒绝 | [design/fx-design.md:680](fx-design.md) |
| D740 | 表 | 新适配器 `FX: ["AP","AR"]`，期间模块 `trade` | [design/fx-design.md:681](fx-design.md) |
| D741 | 表 | 核对：子账 = 截至 cutoff 的 H 剩余 + U | [design/fx-design.md:682](fx-design.md) |
| D742 | 表 | 入库成本 = 发票行会计币进费用部分；存货只用会计币，不重估；退货与盘点不涉汇率 | [design/fx-design.md:683](fx-design.md) |
| D743 | 表 | 报告币存储在旁表，过账时由原币独立换算，尾差给最大行 | [design/fx-design.md:684](fx-design.md) |
| D744 | 表 | 界面按 §11：汇率页在主数据组，重估页在总账组，单据上显示币种、汇率、会计币；账龄按原币分组 | [design/fx-design.md:685](fx-design.md) |
| D745 | 表 | 性能按 §12：读与 ≤ 100 行动作按指南；重估 10 万未结项待实测；现有基准预算不变 | [design/fx-design.md:686](fx-design.md) |
| D746 | 表 | 四个迁移 A–D 串行，与其他加迁移任务也不同时在途（D685） | [design/fx-design.md:687](fx-design.md) |
| D747 | 表 | 切片按 §15，先汇率后单据；FX-05/06 改贸易热点，每 PR 净增 ≤ 100 行 | [design/fx-design.md:688](fx-design.md) |
| D748 | 表 | 待决项按 §16 登记，各有负责人；本设计中的规则不等待它们 | [design/fx-design.md:689](fx-design.md) |
| D749 | 表 | 重估按截至重估日的余额计算，日终生效 | [design/fx-design.md:690](fx-design.md) |
| D750 | 表 | 只设一种盘点单（1–2,000 行，商品不重复，录入实盘）；报损报溢也用它；单号 `SC-` 加 6 位按公司顺序 | [design/inventory-design.md:1191](inventory-design.md) |
| D751 | 表 | 状态由不可变事件推出：草稿（浏览器）→ 待批准 →（批准即过账）已过账 → 已取消，或 → 已退回 | [design/inventory-design.md:1192](inventory-design.md) |
| D752 | 表 | 批准是模拟角色：制单 `simulated-preparer`、批准 `simulated-approver`、`act`… | [design/inventory-design.md:1193](inventory-design.md) |
| D753 | 表 | 提交时按盘点日固化账面快照 | [design/inventory-design.md:1194](inventory-design.md) |
| D754 | 表 | 盘亏按 FIFO 调用 `consume` 从最早层扣减，不许指定层 | [design/inventory-design.md:1195](inventory-design.md) |
| D755 | 表 | 盘盈建新层 | [design/inventory-design.md:1196](inventory-design.md) |
| D756 | 表 | 盘盈、盘亏科目放在商品上（新两列，复合外键，仅库存商品） | [design/inventory-design.md:1197](inventory-design.md) |
| D757 | 表 | 移动加四种盘点种类、`count_id`/`count_line_no`，发票列改可空并双向 CHECK | [design/inventory-design.md:1198](inventory-design.md) |
| D758 | 表 | 迁移 0NN 同时重建 `trade_products`（021 做法）与 `inventory_movements`（… | [design/inventory-design.md:1199](inventory-design.md) |
| D759 | 表 | 取消按盘点冲回（盘亏加回层、盘盈清零） | [design/inventory-design.md:1200](inventory-design.md) |
| D760 | 表 | 批准、取消各一张 `TRADE` 凭证，按 D662 分组，零行不写 | [design/inventory-design.md:1201](inventory-design.md) |
| D761 | 表 | 子账、库存页符号与移动分页纳入新种类（分页改左连接）；核对公式不变；守恒与重放覆盖盘点 | [design/inventory-design.md:1202](inventory-design.md) |
| D762 | 表 | 期间准入沿用 `TRADE` 的 `trade`、`tax` 模块，不新增期间模块；提交与退回不受期间约束 | [design/inventory-design.md:1203](inventory-design.md) |
| D763 | 表 | 界面放在库存页内（`view=counts`，懒加载子 chunk，不改 `App.tsx`） | [design/inventory-design.md:1204](inventory-design.md) |
| D764 | 表 | 性能：100 行的提交、批准预览与确认、取消各 p95 ≤ 2 秒，列表与详情首页 ≤ 1 秒（指南） | [design/inventory-design.md:1205](inventory-design.md) |
| D765 | 表 | 切片 INV-14–INV-19，只有 INV-14 加迁移（例外：INV-17a 加 029，D809） | [design/inventory-design.md:1206](inventory-design.md) |
| D766 | 提及 | | [design/inventory-design.md](inventory-design.md) |
| D767 | 无 | | |
| D768 | 无 | | |
| D769 | 提及 | | [design/inventory-design.md](inventory-design.md)；[design/tasks/S36.md](tasks/S36.md) |
| D770 | 表 | 未结项 U 按（未实现损益科目，维度键）分桶记流水 | [design/fx-design.md:691](fx-design.md) |
| D771 | 表 | `fx_settings` 每个修订带业务生效日 | [design/fx-design.md:692](fx-design.md) |
| D772 | 表 | 重估分批单元 = 控制键 + 其全部对方分录；控制行为净额、对方行按损益科目分别保留，净额为零时只出对方行；单元不拆分 | [design/fx-design.md:693](fx-design.md) |
| D773 | 提及 | | [design/tasks/S36.md](tasks/S36.md) |
| D774 | 提及 | | [design/tasks/S36.md](tasks/S36.md) |
| D775 | 表 | INV-09 迁移 023 在 200k 规模下冷启动 migrate() 实测 10,321 ms，略超 10 s 预… | [design/tasks/S36.md:192](tasks/S36.md) |
| D776 | 表 | 外币 H 的释放，所有动作（结算、核销、原发票贷项）一律按累计舍入式取份额：round(H₀×累计消耗/G) − 已消耗 | [design/tasks/S36.md:193](tasks/S36.md) |
| D777 | 表 | 不新增跨法人的全局币种精度约束 | [design/tasks/S36.md:194](tasks/S36.md) |
| D778 | 表 | FX-05 处理账龄合计跨币种相加的风险：账龄 API 的 `totals` 改为按币种分组的数组（会计币组总在第一、外… | [design/tasks/S36.md:195](tasks/S36.md) |
| D779 | 表 | INV-12 的 INV-AC-28 接受实测：TradeAdjustments 路由 chunk +1399 B gz… | [design/tasks/S36.md:196](tasks/S36.md) |
| D780 | 表 | 取消头寸事件（结算或支付）的会计日期：除 R13 引用的 R6（期间 `open` 且已准入 `tax` | [design/tasks/S36.md:197](tasks/S36.md) |
| D781 | 表 | FX-03 汇率页路由 chunk 预算由 ≤ 5 KB 改为 ≤ 7 KB gzip（以 CI 的 R7 实测为准，本… | [design/tasks/S36.md:198](tasks/S36.md) |
| D782 | 表 | FX-03 新增入口导出会使压缩后的导出别名重排（如 `import{$t as e…}` → `import{Ct a`… | [design/tasks/S36.md:199](tasks/S36.md) |
| D783 | 表 | FX-05 验收 1 与验收 5 冲突时以验收 1 为准：`packages/infra/test/applicatio`… | [design/tasks/S36.md:200](tasks/S36.md) |
| D784 | 表 | FX-05 #542 的 D695 bundle 增量一次性放行，仅限这一对提交 97e0941 → 7486778（W… | [design/tasks/S36.md:201](tasks/S36.md) |
| D785 | 表 | TAX-04 不扩展 TAX-03 的预览契约：页面只显示 TAX-03 结算预览返回的字段（`taxStatement`… | [design/tasks/S36.md:202](tasks/S36.md) |
| D786 | 表 | INV-14 允许有界的外溢到 infra 之外：类型，加运行时 schema 与显示的兼容改动，因为它需要的行类型与 … | [design/tasks/S36.md:203](tasks/S36.md) |
| D787 | 表 | TAX-04 #544 的 D695 一次性放行：现有 chunk 允许至多 ±50 B（masked gzip-9）的… | [design/tasks/S36.md:204](tasks/S36.md) |
| D788 | 表 | INV-14 #547 两项：（a）D695 一次性放行，只适用于 #547 对其确切合并基的比较（masked gzi… | [design/tasks/S36.md:205](tasks/S36.md) |
| D789 | 表 | INV-14 验收 4 的“合计固定 4 条查询”是上限：`bookAsOf` 与 `latestLayers` 合计查… | [design/tasks/S36.md:206](tasks/S36.md) |
| D790 | 表 | TAX-06 #548 的 D695 一次性放行，只适用于 #548 对其确切合并基的比较（masked gzip-9）… | [design/tasks/S36.md:207](tasks/S36.md) |
| D791 | 表 | 修订 D788（a）：#547 的首屏上限由 +50 B 改为 +54 B，多出的 4 B 是协调者要求的兼容旧数据的 … | [design/tasks/S36.md:208](tasks/S36.md) |
| D792 | 表 | INV-16 接手原属 INV-18 的商品表单两个字段（盘亏科目、盘盈科目，科目选择器过滤与中英文案）及商品主数据 c… | [design/tasks/S36.md:209](tasks/S36.md)；[design/tasks/INV-16-stocktake-accounts.md:28](tasks/INV-16-stocktake-accounts.md)；[design/tasks/INV-16-stocktake-accounts.md:38](tasks/INV-16-stocktake-accounts.md) |
| D793 | 表 | FX-07 落地细节：（a）重估范围内每个对象都写 `fx_revaluation_lines`，增量为 0 的也写 | [design/tasks/S36.md:210](tasks/S36.md)；[design/tasks/FX-07-fx-revaluation.md:71](tasks/FX-07-fx-revaluation.md)；[design/tasks/FX-07-fx-revaluation.md:75](tasks/FX-07-fx-revaluation.md) 等 4 处 |
| D794 | 表 | FX-10 分两个 PR：FX-10a（F1、F2、F5，依赖已全部合并，现在可派）与 FX-10b（F3、F4，待 F… | [design/tasks/S36.md:211](tasks/S36.md)；[design/tasks/FX-10-fx-bench.md:4](tasks/FX-10-fx-bench.md) |
| D795 | 表 | INV-16 两个商品字段的文案留在 `trade-labels.ts`（与现有商品字段文案同处，表单按 `trade.`… | [design/tasks/S36.md:212](tasks/S36.md)；[design/tasks/INV-16-stocktake-accounts.md:90](tasks/INV-16-stocktake-accounts.md) |
| D796 | 表 | FX-07 空计划：预览无对象时（含 `gl` 范围）照样返回指纹，覆盖范围、重估日、设置修订号、空对象集与空汇率键 | [design/tasks/S36.md:213](tasks/S36.md)；[design/tasks/FX-07-fx-revaluation.md:64](tasks/FX-07-fx-revaluation.md) |
| D797 | 表 | FX-10b 的 F4 凭证张数按 D772 打包器判定：100,000 个同向收益的单段对象分到 1,000 个维度键… | [design/tasks/S36.md:214](tasks/S36.md)；[design/tasks/FX-10-fx-bench.md:35](tasks/FX-10-fx-bench.md) |
| D798 | 表 | FX-06 PR 的一次性 D695 额度，按确切合并基测量（masked gzip-9）：含 `fx-interim-`… | [design/tasks/S36.md:215](tasks/S36.md) |
| D799 | 表 | INV-16 #553 的一次性 D695 额度，只对确切 head `f212e3f`、合并基 `8b3cfa9` 生… | [design/tasks/S36.md:216](tasks/S36.md) |
| D800 | 表 | REFAC-46（协调者立项，契约 barrel 移出 Web 入口）分两个 PR：46a 把 `health`/`er`… | [design/tasks/S36.md:217](tasks/S36.md) |
| D801 | 表 | FX-06 #555 的一次性 D695 额度，只对确切 head `536a319`、合并基 `8b3cfa9` 生效… | [design/tasks/S36.md:218](tasks/S36.md) |
| D802 | 表 | INV-17 拆为两个 PR：17a 应用层编排与凭证，不改契约、不加 HTTP、不改 `application/ind`… | [design/tasks/S36.md:219](tasks/S36.md)；[design/tasks/INV-17a-stocktake-application-core.md:44](tasks/INV-17a-stocktake-application-core.md) |
| D803 | 表 | INV-17 拆分细则：① `./application/inventory-counts` 只供服务端使用，不适用“``… | [design/tasks/S36.md:220](tasks/S36.md)；[design/tasks/INV-17a-stocktake-application-core.md:44](tasks/INV-17a-stocktake-application-core.md) |
| D804 | 表 | FX-07 #560 的 `packages/core/src/application/fx-errors.ts` 物理… | [design/tasks/S36.md:221](tasks/S36.md) |
| D805 | 表 | FX-07 #560 的一次性 D695 额度，只对 #560 生效，对比合并基 `81a7bce`：首屏 +921 B… | [design/tasks/S36.md:222](tasks/S36.md) |
| D806 | 表 | INV-17a 的盘点端口共享主数据 store 的事务：core 在 17a 的新端口文件中定义 `Inventory`… | [design/tasks/S36.md:223](tasks/S36.md) |
| D807 | 表 | 扩展 D805，只对 FX-07 #560 生效，对比合并基 `81a7bce`：首屏最多 +921 B masked … | [design/tasks/S36.md:224](tasks/S36.md) |
| D808 | 表 | INV-17a 新增两个 core 文件 `application/inventory-count-writes.ts`… | [design/tasks/S36.md:225](tasks/S36.md) |
| D809 | 表 | 盘点零成本批准（#566 评审 | [design/tasks/S36.md:226](tasks/S36.md) |
| D810 | 表 | FX-10b 只交 F3：它在本机实测 F4（D797 规模，100,000 个外币未结项）预览 p50 12.5 s、… | [design/tasks/S36.md:227](tasks/S36.md)；[design/tasks/FX-10-fx-bench.md:32](tasks/FX-10-fx-bench.md)；[design/tasks/FX-11-fx-revaluation-performance.md:4](tasks/FX-11-fx-revaluation-performance.md) 等 4 处 |
| D811 | 表 | REFAC-46a #570 验收 6 的一次性 D695 额度（只限 #570）：head 构建新增一个不在首屏内的 … | [design/tasks/S36.md:228](tasks/S36.md) |
| D812 | 表 | 修订 D811（REFAC-46a #570 验收 6，D695 | [design/tasks/S36.md:229](tasks/S36.md) |
| D813 | 表 | REFAC-46a #570（精确 head `7270db0`，D695）：TL 一次性豁免 D811、D812 要求… | [design/tasks/S36.md:230](tasks/S36.md) |
| D814 | 表 | INV-17b（#573）：新的盘点契约 schema 只经专用子路径 `@erp/core/contracts/inv`… | [design/tasks/S36.md:231](tasks/S36.md) |
| D815 | 表 | D695 的 Linux 打包证据在以下情形不再要求：精确 head 的 Windows 实测显示每个产出 chunk … | [design/tasks/S36.md:232](tasks/S36.md) |
| D816 | 表 | FX-11 拆分：FX-11 只交预览优化（一次分组的对象扫描，D797 规模预览 p95 ≤ 2,000 ms，无迁移… | [design/tasks/S36.md:233](tasks/S36.md)；[design/tasks/FX-11-fx-revaluation-performance.md:5](tasks/FX-11-fx-revaluation-performance.md)；[design/tasks/FX-12-fx-unrealized-storage.md:4](tasks/FX-12-fx-unrealized-storage.md) |
| D817 | 表 | REFAC-46b #576（`9f5614f`）AC8 首屏 +84 B（掩码 gzip-9 | [design/tasks/S36.md:234](tasks/S36.md) |
| D818 | 表 | **新增**的 `workflow_dispatch` 工作流（默认分支上还没有该文件）在合并前无法触发 | [design/tasks/S36.md:235](tasks/S36.md) |
| D819 | 表 | (a) **“不慢于改前”判定**（只用于相对 base 的“不慢于改前”验收，如 FX-11 验收 8 | [design/tasks/S36.md:236](tasks/S36.md) |
| D820 | 表 | FX-12 触发“性能考虑”的停止条件：在设计决定 1–4 与冲突域内，F4 确认 ≤ 2,000 ms 不可达 | [design/tasks/S36.md:237](tasks/S36.md)；[design/tasks/FX-12-fx-unrealized-storage.md:45](tasks/FX-12-fx-unrealized-storage.md) |
| D821 | 表 | FX-08 任务书：① 拆为三片——FX-08a 外币金额显示与外币未结项动作（撤掉 FX-05 过渡显示与动作门）、F… | [design/tasks/S36.md:238](tasks/S36.md) |
| D822 | 表 | INV-18 bundle 预算（INV-AC-44）超出后的唯一一次调整：盘点 chunk ≤ 7.3 KB gzip | [design/tasks/S36.md:239](tasks/S36.md) |
| D823 | 表 | INV-18 盘点批准、作废确认框分列盘亏、盘盈两侧的行数与成本：预览响应新增 `summary {shortage, `… | [design/tasks/S36.md:240](tasks/S36.md) |
| D824 | 表 | FX-08a #587 的 D695 一次性放行，按确切基线 a8d4527 测量（masked gzip-9）：首屏 … | [design/tasks/S36.md:241](tasks/S36.md) |
| D825 | 表 | INV-18 慢速浏览器测试的证据：`full.yml` 只在 main 推送和定时任务时运行 `*.slow.test`… | [design/tasks/S36.md:242](tasks/S36.md) |
| D826 | 表 | FX-08c 开发中自定的实现细节：① `GET /companies/{company}/account-curren`… | [design/tasks/S36.md:243](tasks/S36.md) |
| D827 | 表 | FX-08c 的 D695 一次性放行，按确切基线 f4882f8 测量（masked gzip-9）：首屏 ≤ +12… | [design/tasks/S36.md:244](tasks/S36.md) |
| D828 | 表 | FX-13 任务书：① 拆为两片——FX-13a 账龄（行加 `remainingAccGrossMinor`、按币种合… | [design/tasks/S36.md:245](tasks/S36.md) |
| D829 | 提及 | | [design/tasks/S36.md](tasks/S36.md) |
| D830 | 表 | FX-08b 包体与实现取舍（TL 定方案 C，先 B 后 C）：① 先瘦身——币种列表、汇率行、外币文案与外币金额展示… | [design/tasks/S37.md:27](tasks/S37.md) |
| D831 | 表 | S37 目标顺序：① AI-native | [design/tasks/S37.md:28](tasks/S37.md) |
| D832 | 表 | AI 共同安全边界，适用于每个 AI 切片：只给候选、零业务写入 | [design/tasks/S37.md:29](tasks/S37.md) |
| D833 | 表 | 演示适配器 `AI_PROVIDER=demo`：确定性脚本输出、不需 `AI_MODEL`、不访问网络、常驻“演示 A… | [design/tasks/S37.md:30](tasks/S37.md) |
| D834 | 表 | 意图端点 `POST /api/v1/ai/intent` 与起草端点分开：结果为 `candidate`、`inval`… | [design/tasks/S37.md:31](tasks/S37.md) |
| D835 | 表 | 候选跨页填入表单只经内存模块 `web/src/ai-handoff.ts`（AI-02 引入），单次取用、带公司代码，… | [design/tasks/S37.md:32](tasks/S37.md) |
| D836 | 表 | 新的“AI 解读”是业务功能，教学模式关闭时仍可用，开启时多一段会计原理；凭证面板原有“解释”仍按 D563 | [design/tasks/S37.md:33](tasks/S37.md) |
| D837 | 表 | AI 界面一律懒加载 | [design/tasks/S37.md:34](tasks/S37.md) |
| D838 | 表 | AI 与教学样例界面的 R3 截图矩阵：zh-red 1440、en-green 1440、zh-red 390，涉及解… | [design/tasks/S37.md:35](tasks/S37.md) |
| D839 | 表 | 首页洞见由确定性查询计算，不调用 AI；AI 只对单条洞见做解读，且只发送该条的数字与类别 | [design/tasks/S37.md:36](tasks/S37.md) |
| D840 | 表 | 教学样例依据：OpenStax 财务会计、管理会计两卷（CC BY-NC-SA 4.0）、《初级会计实务》、注册会计师《… | [design/tasks/S37.md:37](tasks/S37.md) |
| D841 | 表 | 样例数据放在 `@erp/core/textbook`（只供服务端），一份数据同时供端到端测试与样例生成器使用 | [design/tasks/S37.md:38](tasks/S37.md) |
| D842 | 表 | 实体：公司加 `sandbox` 标记（迁移 031） | [design/tasks/S37.md:39](tasks/S37.md) |
| D843 | 表 | 现金流量表直接法（基础）：科目可选覆盖分类（迁移 032），为空时按 `reportGroup` 默认（固定资产 → 投… | [design/tasks/S37.md:40](tasks/S37.md) |
| D844 | 表 | 管理会计计算（本量利、标准成本差异、分摊）是只读端点、不保存 | [design/tasks/S37.md:41](tasks/S37.md) |
| D845 | 表 | 分摊尾差按最大余数法，并列时给最后一行；按维度损益另列“未分配”，各列合计等于总利润 | [design/tasks/S37.md:42](tasks/S37.md) |
| D846 | 表 | 预算按公司 × 月 × 科目存储（迁移 033，修订号乐观锁） | [design/tasks/S37.md:43](tasks/S37.md) |
| D847 | 表 | 本 Sprint 迁移顺序：031（FAMA-02 公司沙盒）→ 032（FAMA-04 现金流量分类）→ 033（FA… | [design/tasks/S37.md:44](tasks/S37.md) |
| D848 | 表 | 每个教学样例切片必须有一个界面上的 AI 触点（见 FAMA 切片表），并有演示模式下的慢测试证明 | [design/tasks/S37.md:45](tasks/S37.md)；[design/tasks/FAMA-11-13-teaching-samples-2.md:22](tasks/FAMA-11-13-teaching-samples-2.md) |
| D849 | 表 | AI-01 实现取舍：① `AI_PROVIDER` 省略、空或 `copilot` 为 Copilot，`demo` … | [design/tasks/S37.md:46](tasks/S37.md) |
| D850 | 表 | FAMA-02a 实现取舍：① `ledger_companies.sandbox` 为 0/1 整数，默认 0（迁移 … | [design/tasks/S37.md:47](tasks/S37.md) |
| D851 | 表 | AI-02 实现取舍：① 发票候选的 `externalInvoice` 取 `AI-<文档 id>`（规格写空串，但发… | [design/tasks/S37.md:48](tasks/S37.md) |
| D852 | 表 | AI-04 实现取舍：① “✦ AI 解读”挂在总账报表页（`/ledger-reports`）筛选栏“刷新”旁，而非 … | [design/tasks/S37.md:49](tasks/S37.md) |
| D853 | 表 | AI-03 实现取舍：① 意图窄结构的发票可带可选 `currency`（三位大写字母），须在上下文 `currenci`… | [design/tasks/S37.md:50](tasks/S37.md) |
| D854 | 表 | FAMA-04 实现取舍：① 覆盖分类存为 `accounts.cash_flow_class`（迁移 032，TEXT… | [design/tasks/S37.md:51](tasks/S37.md) |
| D855 | 表 | AI-LAZY 实现取舍：① 凭证页经 `journals/ai-panel-slot.tsx` 动态导入 `src/A`… | [design/tasks/S37.md:52](tasks/S37.md) |
| D856 | 表 | FAMA-02b 实现取舍：① 生成器每次新建一家沙盒公司，代码取已有 `TBnn` 最大编号加一（`TB01`、`TB`… | [design/tasks/S37.md:53](tasks/S37.md) |
| D857 | 表 | FAMA-03 实现取舍：① 契约为子路径导出 `@erp/core/contracts/management-acco`… | [design/tasks/S37.md:54](tasks/S37.md) |
| D858 | 表 | FAMA-02c 实现取舍：① 应用栏“当前公司”切换框 `AppCompanySwitch`（`web/src/com`… | [design/tasks/S37.md:55](tasks/S37.md) |
| D859 | 表 | FAMA-05 范围与派发：① FA-2 样例只写样例数据、端到端测试与慢测试，不加进一键生成器的 `textbookS`… | [design/tasks/S37.md:56](tasks/S37.md) |
| D860 | 表 | AI-05 实现取舍：① 契约为子路径导出 `@erp/core/contracts/insights`（不进首屏） | [design/tasks/S37.md:57](tasks/S37.md)；[design/tasks/PERF-AGE-trade-ageing-cache.md:4](tasks/PERF-AGE-trade-ageing-cache.md) |
| D861 | 表 | FAMA-08 细化：① 迁移 033 建 `ma_budget_months`（修订号）与 `ma_budget_li`… | [design/tasks/S37.md:58](tasks/S37.md) |
| D862 | 表 | FAMA-06 细化：① 部门损益列集合 = 启用值 ∪ 当月有发生额的已停用值（历史列标“已停用”），另加“未分配”，… | [design/tasks/S37.md:59](tasks/S37.md) |
| D863 | 表 | FAMA-07 细化：① 新子路径 `@erp/core/contracts/variance`，纯计算 `domain`… | [design/tasks/S37.md:60](tasks/S37.md) |
| D864 | 表 | AI-06 范围：① 三个新解读范围 `ageing`（可选 `side`）、`reconciliation`、`tra`… | [design/tasks/S37.md:61](tasks/S37.md) |
| D865 | 表 | AI-07 范围：① 意图加 `order`（AP / AR）与 `quote`（只 AR），载荷与 AI-02 完全相… | [design/tasks/S37.md:62](tasks/S37.md) |
| D866 | 表 | AI-08 范围：① 新模式 `match` 与只读端点 `POST /api/v1/ai/settlement-sug`… | [design/tasks/S37.md:63](tasks/S37.md) |
| D867 | 表 | AI-09 范围：① 确定性清单纯函数 `closeChecklist`，按 `priorPeriods` → `dra`… | [design/tasks/S37.md:64](tasks/S37.md) |
| D868 | 表 | PERF-SCHEMA：每次存储事务的结构检查（`inspectSchema`）不再每次重读、重算迁移文件——① 迁移文… | [design/tasks/S37.md:65](tasks/S37.md) |
| D869 | 表 | OPS-02：`full.yml` 加 `workflow_dispatch`，必填输入 `ref`（优先用完整 SHA… | [design/tasks/S37.md:66](tasks/S37.md) |
| D870 | 表 | AI-10 AI 来源标记：① 范围为凭证（含草稿与分摊、差异候选的交接）、AP/AR 发票、AP/AR 订单、AR 报… | [design/tasks/S37.md:67](tasks/S37.md) |
| D871 | 表 | PERF-AGE 往来账龄缓存：① 新派生表 `open_item_month_balances` 存每项截至各月末的累… | [design/tasks/S37.md:68](tasks/S37.md)；[design/tasks/PERF-AGE-2-trade-read-aggregates.md:15](tasks/PERF-AGE-2-trade-read-aggregates.md) |
| D872 | 表 | AI-10 实现补充（D870 的落地细节，不改范围）：① “✦ AI 起草”徽标与列表 ✦ 的中英文文字放在懒加载的 … | [design/tasks/S37.md:69](tasks/S37.md) |
| D873 | 表 | AI-10 trade-http 相对闸复跑口径（门槛负责人 TL 定于复评 6173784602 之后、复跑之前 | [design/tasks/S37.md:70](tasks/S37.md) |
| D874 | 表 | PERF-AGE 实现补充与 AC6 改述（Team Leader 决定）：① 迁移号 035 | [design/tasks/S37.md:71](tasks/S37.md) |
| D875 | 表 | PERF-AGE-2 任务书：① 两阶段，先在 PERF-AGE 合并后的 main 上剖析（每条 SQL 的查询计划、… | [design/tasks/S38.md:42](tasks/S38.md) |
| D876 | 表 | S38 Backlog 顺序与范围：① 教学样例缺口优先，FAMA-09 一键样例公司生成全部样例、FAMA-10 从样… | [design/tasks/S38.md:43](tasks/S38.md) |
| D877 | 表 | FX-13b 运行列表合计：`GET /fx-revaluations` 每条运行新增 `objectCount`、`g`… | [design/tasks/S38.md:44](tasks/S38.md) |
| D878 | 表 | FX-13b 预览翻页：`POST /fx-revaluations/preview` 接受可选 `cursor`（上一… | [design/tasks/S38.md:45](tasks/S38.md) |
| D879 | 表 | FX-13b 的 D873 相对闸用独立运行器：完整 FX bench 单次约 13 min，ABAB 一轮 12 次超… | [design/tasks/S38.md:46](tasks/S38.md) |
| D880 | 表 | FAMA-09 任务书：① 一次生成三家连号 `TBnn` 沙盒公司：FA-1 公司承载 FA-1、FA-3、MA-4（… | [design/tasks/S38.md:47](tasks/S38.md) |
| D881 | 表 | AI-11 任务书：① 意图端点加 `count` 候选，载荷不变，模型只给 1–20 行 `{ product, co`… | [design/tasks/S38.md:48](tasks/S38.md) |
| D882 | 表 | PERF-AGE 写开销 ABAB 移到 GitHub 托管 runner（本机两轮因主机后台负载各只得 5、4 个有效… | [design/tasks/S37.md:72](tasks/S37.md) |
| D883 | 表 | FAMA-09 FA-2 的来源标记：FA-2 步骤 1–6 走贸易应用服务，过账凭证的来源由贸易模块自己定（`TRAD`… | [design/tasks/S38.md:49](tasks/S38.md) |
| D884 | 表 | FAMA-09 文件拆分：生成器按职责拆为 `textbook-generator.ts`（清单、建公司、承载推导）、``… | [design/tasks/S38.md:50](tasks/S38.md) |
| D885 | 表 | FAMA-09 部分失败参数：错误参数只能是字符串，`params.completedCompanies` 为逗号连接的… | [design/tasks/S38.md:51](tasks/S38.md) |
| D886 | 表 | FAMA-09 承载推导与讲解数字：① 清单只看沙盒且代码为 `TBnn` 的公司（按代码倒序，最多 200 家），按 … | [design/tasks/S38.md:52](tasks/S38.md) |
| D887 | 表 | AI-11 共用检查与问题参数：① 从 `submitCount` 抽出 `checkCountLines`（商品存在、… | [design/tasks/S38.md:53](tasks/S38.md) |
| D888 | 表 | AI-11 盘点日取所选月份的最后一天（如 2026-01 → 2026-01-31，闰年 2 月取 29 日），不取意… | [design/tasks/S38.md:54](tasks/S38.md) |
| D889 | 表 | AI-11 范围补充：① 任务书文件清单外另改 `demo-ai-intent-trade.ts`（去掉原盘点重定向脚本… | [design/tasks/S38.md:55](tasks/S38.md) |
| D890 | 表 | AI-11 盘点页接收：① 盘点页的交接接收 `CountAiFill` 懒加载，不进首屏 | [design/tasks/S38.md:56](tasks/S38.md) |
| D891 | 表 | FAMA-10 任务书：① 新慢测文件 `textbook-walkthrough-gui.slow.test.ts`，… | [design/tasks/S38.md:57](tasks/S38.md) |
| D892 | 表 | FAMA-10 演示文字：`statements`、`cvp`、`segment`、`budget` 四个解读范围的演示… | [design/tasks/S38.md:58](tasks/S38.md) |
| D893 | 表 | AI-12 任务书：① 解读登记表加 `taxStatement`（请求月份即税期，会计日期取税期末日）与 `fxRev`… | [design/tasks/S38.md:59](tasks/S38.md) |
| D894 | 表 | AI-12 界面与预算：税页结算区与重估页历史区各一个 ✦ 按钮（未选税期时禁用并说明） | [design/tasks/S38.md:60](tasks/S38.md) |
| D895 | 表 | FX-14 方向标记：项目份额 `fxItemShare` 加必填 `realizedEffect`（`gain`/`l`… | [design/tasks/S38.md:61](tasks/S38.md) |
| D896 | 表 | FX-14 页面：已实现 KPI 按 `realizedEffect` 分列“已实现收益”“已实现损失”（各为绝对值之和… | [design/tasks/S38.md:62](tasks/S38.md) |
| D897 | 表 | PERF-AGE-2 按方向 A 实现（TL 确认，不加迁移）：① 合计、账龄与首页的聚合形状在读一次屏障（`once`… | [design/tasks/S38.md:63](tasks/S38.md) |
| D898 | 表 | AI-12 打包一次性例外（TL 批准方案 A）：bundle-measure run 47394185770（base… | [design/tasks/S38.md:64](tasks/S38.md) |
| D899 | 表 | FX-14 打包例外（TL 批准）：bundle-measure run 47397365678（base 797db5… | [design/tasks/S38.md:65](tasks/S38.md) |
| D900 | 表 | PROC-11 模板条款：① “入口参数与异常”加“工具输入边界”，命令行工具与脚本按 S35 回顾行动 2 逐个参数列… | [design/tasks/S38.md:66](tasks/S38.md)；[design/tasks/AI-NATIVE-epic.md:620](tasks/AI-NATIVE-epic.md)；[design/tasks/FAMA-36-expected-credit-loss.md:209](tasks/FAMA-36-expected-credit-loss.md) 等 6 处 |
| D901 | 表 | S39 目标、顺序与范围：① 教学样例缺口优先，从 FAMA §1 “以后再做”中选不需用户决定、不加迁移、能用现有数据… | [design/tasks/S39.md:94](tasks/S39.md) |
| D902 | 表 | FAMA-11 间接法：① 不加迁移、不加“非现金”标记，由科目现有现金流量类别推出，规则唯一 | [design/tasks/S39.md:95](tasks/S39.md) |
| D903 | 表 | FAMA-12 弹性预算与制造费用差异：① 浏览器内纯计算（BigInt），无计算端点、不生成凭证——与本量利不同（本量… | [design/tasks/S39.md:96](tasks/S39.md) |
| D904 | 表 | FAMA-13 资本预算：① 浏览器内纯计算，BigInt 精确有理数，位置同 D903 ①（`contracts/ca`… | [design/tasks/S39.md:97](tasks/S39.md) |
| D905 | 表 | FAMA-11..13 共同规则：样例在 `core/src/textbook/` 各加一个文件并在目录、手算常数与导出… | [design/tasks/S39.md:98](tasks/S39.md) |
| D906 | 表 | AI-13 付款与收款意图：① 载荷与 AI-02 相同，模型只给方向、往来单位、可选币种、金额与 ≤ 10 个单号 | [design/tasks/S39.md:99](tasks/S39.md) |
| D907 | 表 | FOCUS-03 焦点规则：发送后焦点到“取消”并给面板 `aria-busy` | [design/tasks/S39.md:100](tasks/S39.md)；[design/tasks/S38.md:36](tasks/S38.md) |
| D908 | 表 | AI-13 预览正对照（AC2）：交接用新 UUID `paymentId`，所以候选预览与核销页预览不可能整体相等 | [design/tasks/S39.md:101](tasks/S39.md)；[design/tasks/AI-NATIVE-epic.md:646](tasks/AI-NATIVE-epic.md) |
| D909 | 表 | v0.26.0 Demo 正式跑偏差接受（协调者在正式跑完成之后决定，不是执行前决定）：接受 ① 时段内删除 app 树… | [design/tasks/S38.md:67](tasks/S38.md) |
| D910 | 表 | FAMA-12 一次性打包额度与零差异措辞：① 新页复用 `management/company-page.tsx` 与… | [design/tasks/S39.md:102](tasks/S39.md) |
| D911 | 表 | FAMA-12 评审 6196887673 的两处修正：① 输入上限按文本比较，不经 `Number`（`1000000`… | [design/tasks/S39.md:103](tasks/S39.md) |
| D912 | 表 | FAMA-13 年数上限与输入边界的分层：① 年数 1–30 由计算函数 `calculateCapitalBudget`… | [design/tasks/S39.md:104](tasks/S39.md) |
| D913 | 表 | FAMA-11 非现金投资、筹资项目的取数：不加查询 | [design/tasks/S39.md:105](tasks/S39.md) |
| D914 | 表 | AI-13 核销日期：D906 ④ 的“意图日期”取意图月份的最后一天（与盘点 D888 相同），使该月入账的未结项都可… | [design/tasks/S39.md:106](tasks/S39.md) |
| D915 | 表 | AI-13 候选与拒绝的形状：① 候选含不带 `paymentId` 的核销命令（`previewOnly: ["pay`… | [design/tasks/S39.md:107](tasks/S39.md) |
| D916 | 表 | AI-13 命令栏块预算：D906 ⑧ 的命令栏 ≤ +700 B 修订为 ≤ +900 B，仅限 AI-13 本次（实… | [design/tasks/S39.md:108](tasks/S39.md) |
| D917 | 表 | FOCUS-03 组件测试不加 `@testing-library/user-event` 与 jest-dom：验收 … | [design/tasks/S39.md:109](tasks/S39.md) |
| D918 | 表 | FOCUS-03 共用面板块一次性打包例外：`interpret-panel.tsx` 块 masked gzip-9 … | [design/tasks/S39.md:110](tasks/S39.md) |
| D919 | 表 | v0.27.0 Demo 正式跑偏差接受（协调者在正式跑完成之后决定，不是执行前决定）：接受 ① capture 脚本在… | [design/tasks/S39.md:111](tasks/S39.md) |
| D920 | 表 | FLAKE-10 根因与修法：① 已证明：`company-empty-param.test.tsx` 的 `/trad`… | [design/tasks/FLAKE-10-fx-entry-settlement-cross-file-leak.md:90](tasks/FLAKE-10-fx-entry-settlement-cross-file-leak.md) |
| D921 | 表 | S40 目标、顺序与范围：① 财务 / 管理会计端到端缺口优先：FAMA-14 财务报表分析（FA-5）补财务主线“读报… | [design/tasks/S40.md:55](tasks/S40.md) |
| D922 | 表 | FAMA-14 财务报表分析：① 账簿报表页新视图 `ratios`，取数同资产负债表（`balance-sheet` … | [design/tasks/S40.md:56](tasks/S40.md)；[design/tasks/FAMA-14-15-teaching-samples-3.md:13](tasks/FAMA-14-15-teaching-samples-3.md) |
| D923 | 表 | FAMA-15 作业成本法：① 只做计算器，不接入账簿、不生成凭证、不加迁移 | [design/tasks/S40.md:57](tasks/S40.md) |
| D924 | 表 | FAMA-14..15 共同规则：沿用 D905——样例在 `core/src/textbook/` 各加一个文件并只追… | [design/tasks/S40.md:58](tasks/S40.md) |
| D925 | 表 | FLAKE-11：① 先给耗时分解与成因（H1–H3 逐条证实或排除） | [design/tasks/S40.md:59](tasks/S40.md) |
| D926 | 表 | FAMA-14 实现：① 精确比率的展示复用 MA-6 的 `fixed`/`roundedUnits`，两者从 `co`… | [design/tasks/S40.md:60](tasks/S40.md) |
| D927 | 无 | | |
| D928 | 无 | | |
| D929 | 无 | | |
| D930 | 表 | FLAKE-11 修法 A + C（第二轮评审后修订）：① A：`SqliteExecutor.create` 让写 w… | [design/tasks/FLAKE-11-ma3-allocation-timeout.md:74](tasks/FLAKE-11-ma3-allocation-timeout.md) |
| D931 | 表 | C 已采纳，在 FLAKE-11 中落地：① 用仓内 `SqliteHandle` 替换 Kysely，并删除 `kys`… | [design/tasks/FLAKE-11-ma3-allocation-timeout.md:75](tasks/FLAKE-11-ma3-allocation-timeout.md) |
| D932 | 表 | FLAKE-11 并行目标：锁定分片并行时 MA-3 最大耗时 ≤ 7 s，即相对 10 s 超时余量 ≥ 3 s（原 … | [design/tasks/FLAKE-11-ma3-allocation-timeout.md:76](tasks/FLAKE-11-ma3-allocation-timeout.md)；[design/tasks/FLAKE-11-ma3-allocation-timeout.md:67](tasks/FLAKE-11-ma3-allocation-timeout.md)；[design/tasks/S41.md:15](tasks/S41.md) |
| D933 | 表 | FAMA-15 实现：① 动因量 `usage` 是与产品表逐位对齐的数组 | [design/tasks/S40.md:61](tasks/S40.md) |
| D934 | 表 | S41 目标、顺序与范围：① 财务 / 管理会计基础章缺口优先：FAMA-16 银行存款余额调节表（FA-6，含 FA-… | [design/tasks/S41.md:58](tasks/S41.md) |
| D935 | 表 | FAMA-16 银行存款余额调节表（FA-6）：① 只做计算器，新路由 `/bank-reconciliation`，导… | [design/tasks/S41.md:59](tasks/S41.md) |
| D936 | 表 | FA-3、FA-4 直达与 FA-4 纯键盘走查：① 契约 `view` 枚举追加 `cash-flow`，FA-3、F… | [design/tasks/S41.md:60](tasks/S41.md) |
| D937 | 表 | FAMA-17 分步法（MA-8）：① 只做计算器，新路由 `/management/process-costing`，… | [design/tasks/S41.md:61](tasks/S41.md) |
| D938 | 表 | FAMA-16..17 共同规则：沿用 D924——样例在 `core/src/textbook/` 各加一个文件并只追… | [design/tasks/S41.md:62](tasks/S41.md) |
| D939 | 表 | FLAKE-12：① 目标是结构性的：在新线程中加载 `workers/entry.ts` 与 `workers/mig`… | [design/tasks/S41.md:63](tasks/S41.md) |
| D940 | 表 | #667 评审 6200953263 的补充：① MA-8 的两种单位成本分两行——约当产量单位成本 `unitCost`… | [design/tasks/S41.md:64](tasks/S41.md)；[design/tasks/FAMA-59-debt-restructuring.md:294](tasks/FAMA-59-debt-restructuring.md)；[design/tasks/FAMA-60-credit-policy.md:269](tasks/FAMA-60-credit-policy.md) 等 7 处 |
| D941 | 表 | v0.28.0 Demo 首跑失败与重跑（TL 决定，格式参照 D919）：① 首跑（c72580d，端口 4463，d… | [design/tasks/S40.md:62](tasks/S40.md)；[design/tasks/S40.md:63](tasks/S40.md) |
| D942 | 表 | #669（FLAKE-12）AC4 改判：① AC4 改为**相对 base 判无回归**——在锁定的 base 与 h… | [design/tasks/S41.md:65](tasks/S41.md) |
| D943 | 表 | S42 目标、顺序与范围：① 教材缺口优先：FAMA-18 坏账准备（FA-7）排第 1，FAMA-19 特殊订单决策（… | [design/tasks/S42.md:95](tasks/S42.md) |
| D944 | 表 | FAMA-18 应收款项坏账准备（FA-7）：① 只做计算器，新路由 `/bad-debt-allowance`，导航放… | [design/tasks/S42.md:96](tasks/S42.md) |
| D945 | 表 | FAMA-19 特殊订单决策（MA-9）：① 只做计算器，新路由 `/management/special-order`… | [design/tasks/S42.md:97](tasks/S42.md) |
| D946 | 表 | FAMA-18..19 共同规则：沿用 D924、D938——样例各加一个文件、只追加目录与手算常数 | [design/tasks/S42.md:98](tasks/S42.md) |
| D947 | 表 | PANEL-01 解读面板不遮挡数值列：① 视口 ≥ 1180 px 时，面板打开期间主内容右侧让出面板宽度（420 p… | [design/tasks/S42.md:99](tasks/S42.md) |
| D948 | 表 | S42 派发与 FLAKE 排期：① 第一批 FAMA-18、PANEL-01、FLAKE-13 并行 | [design/tasks/S42.md:100](tasks/S42.md) |
| D949 | 表 | FAMA-19 首屏预算预先核定（取代 D945 ⑧ 中的首屏一项）：① 首屏只允许新增懒加载注册一行（页面默认导出）、… | [design/tasks/S42.md:101](tasks/S42.md)；[design/tasks/FAMA-20-21-teaching-samples-6.md:30](tasks/FAMA-20-21-teaching-samples-6.md)；[design/tasks/S43.md:65](tasks/S43.md) |
| D950 | 表 | v0.29.0 Demo 一次性接受三项流程偏差：D681（两个工作树用本机 `npm ci`，未用 `fetch-de`… | [design/tasks/S42.md:102](tasks/S42.md) |
| D951 | 表 | FLAKE-15 提入 S42（TL 决定）：① `bank-reconciliation-keys.test.tsx`… | [design/tasks/S42.md:103](tasks/S42.md)；[design/tasks/S42.md:56](tasks/S42.md) |
| D952 | 表 | FLAKE-14 方案与验收（TL 决定）：① 采用当前方案——writer 在发 ready 之前加载 service… | [design/tasks/S42.md:104](tasks/S42.md)；[design/tasks/FLAKE-13-14-test-timeouts.md:55](tasks/FLAKE-13-14-test-timeouts.md)；[design/tasks/S42.md:80](tasks/S42.md) 等 4 处 |
| D953 | 表 | #687 遗留焦点缺陷并入 FLAKE-14（TL 决定）：① 现象：da148fe 的 Full 在 unit sha… | [design/tasks/S42.md:105](tasks/S42.md)；[design/tasks/FLAKE-13-14-test-timeouts.md:56](tasks/FLAKE-13-14-test-timeouts.md)；[design/tasks/FLAKE-16-prefill-focus-fa7-ma.md:24](tasks/FLAKE-16-prefill-focus-fa7-ma.md) |
| D954 | 表 | S43 有序 Backlog（PO 起草，TL 确认）：① FAMA-20（FA-8 存货发出计价）、② FAMA-21… | [design/tasks/S43.md:87](tasks/S43.md) |
| D955 | 表 | S43 两项新教材场景：① FA-8 存货发出计价，三法对照（先进先出、月末一次加权平均、移动加权平均），只做计算器，显… | [design/tasks/S43.md:88](tasks/S43.md) |
| D956 | 表 | S43 并行与派发：第一批 FAMA-20、TBLINK-01、TAXORDER-01 | [design/tasks/S43.md:89](tasks/S43.md)；[design/tasks/FAMA-20-21-teaching-samples-6.md:30](tasks/FAMA-20-21-teaching-samples-6.md) |
| D957 | 表 | FAMA-20..21 共同规则：沿用 D946 全部条款 | [design/tasks/S43.md:90](tasks/S43.md) |
| D958 | 表 | FA-8 存货计价：计算器 `/inventory-costing`，期初加 1–20 行收发（按发生顺序）与本月销售收… | [design/tasks/S43.md:91](tasks/S43.md) |
| D959 | 表 | MA-10 自制或外购：计算器 `/management/make-or-buy`，八个固定字段 | [design/tasks/S43.md:92](tasks/S43.md) |
| D960 | 表 | TBLINK-01：目标公司未确定前不生成“打开”链接 | [design/tasks/S43.md:93](tasks/S43.md) |
| D961 | 表 | TAXORDER-01：先以固定 seed 复现并给出最小组合，再让每个用例的 id 序列与数据库状态只取决于自身 | [design/tasks/S43.md:94](tasks/S43.md) |
| D962 | 表 | FLAKE-16：FA-7 与列出的 MA 页面统一两条规则——深链预填是初始状态（FLAKE-15 方向 1），加行焦… | [design/tasks/S43.md:95](tasks/S43.md) |
| D963 | 表 | （数值已由 D965 取代）TBLINK-01 打包预算：公司页路由增量由 ≤ +128 B 放宽为按实际 base ≤… | [design/tasks/S43.md:96](tasks/S43.md) |
| D964 | 提及 | | [design/tasks/S42.md](tasks/S42.md)；[CHANGELOG.md](../CHANGELOG.md)；[docs/demo/v0.30.0/README.md](../docs/demo/v0.30.0/README.md) 等 5 处 |
| D965 | 表 | TBLINK-01 打包预算（取代 D963 的数值）：公司页路由增量按实际 base ≤ +768 B | [design/tasks/S43.md:97](tasks/S43.md) |
| D966 | 表 | COMPANY-SWITCHER-01：`?company=` 的三种状态只判定一次（找到 / `unlisted` 还… | [design/tasks/S43.md:98](tasks/S43.md)；[design/tasks/S76.md:231](tasks/S76.md) |
| D967 | 表 | FLAKE-16：`useFocusAfterChange` 暂不合并成共用 hook，各页（银行页、FA-7）内联，采… | [design/tasks/S43.md:99](tasks/S43.md) |
| D968 | 表 | LAYOUT-01：中等宽度横溢的根因在应用栏，不在表格容器（比率表到视口每一层都有 `min-width: 0` 或滚… | [design/tasks/S43.md:100](tasks/S43.md)；[design/tasks/LAYOUT-01-appbar-mid-width.md:114](tasks/LAYOUT-01-appbar-mid-width.md) |
| D969 | 表 | COMPANY-SWITCHER-01 打包预算（只对五条路由取代 D966 的单路由数值）：首屏须同时满足 D454 … | [design/tasks/S43.md:101](tasks/S43.md) |
| D970 | 表 | FLAKE-17：c6 偶发失败的待证假设 H1——`isolate: false` 下较早文件的 `back()`/``… | [design/tasks/S43.md:102](tasks/S43.md) |
| D971 | 表 | FLAKE-18：先以让 hand-off 用例先跑的 shuffle seed 复现 | [design/tasks/S43.md:103](tasks/S43.md) |
| D972 | 表 | FLAKE-17/18 共同规则：不加迁移、不需要 R3、不新增测试文件 | [design/tasks/S43.md:104](tasks/S43.md) |
| D973 | 表 | LAUNCHER-SLOW-01 修复路线：先试方案 B（缩短启动器的导入路径），再做方案 A | [design/tasks/S43.md:105](tasks/S43.md) |
| D974 | 表 | CHUNK-01：`useFocusAfterChange` 合并为共用源 `web/src/ui/use-focus-`… | [design/tasks/S43.md:106](tasks/S43.md) |
| D975 | 表 | WORKER-READY-01：writer 改为先做 schema 校验、发 ready，再与 reader 一样在后… | [design/tasks/S43.md:107](tasks/S43.md) |
| D976 | 表 | S44 有序 Backlog（PO 起草，TL 确认）：⓪ SPLIT-S44（共用文件纯搬移腾行，前置）、① FAMA… | [design/tasks/S44.md:90](tasks/S44.md) |
| D977 | 表 | S44 并行与派发：同时最多 3 个开发 | [design/tasks/S44.md:91](tasks/S44.md) |
| D978 | 表 | FAMA-22..23 共同规则：沿用 D957 与 D946 全部条款 | [design/tasks/S44.md:92](tasks/S44.md) |
| D979 | 表 | FA-9 存货跌价准备：计算器 `/inventory-write-down`，1–8 个存货项目（名称、成本、估计售价… | [design/tasks/S44.md:93](tasks/S44.md) |
| D980 | 表 | MA-11 亏损产品是否停产：计算器 `/management/keep-or-drop`，六个固定字段（收入、变动成本… | [design/tasks/S44.md:94](tasks/S44.md) |
| D981 | 表 | AI-14 已过账凭证解读：新范围 `{kind: "journalEntry", journalId}`，id 用 ``… | [design/tasks/S44.md:95](tasks/S44.md) |
| D982 | 表 | UI-15 管理会计导航分组：“只读报表”组只留试算表，其后新增 `shell.nav.management`“管理会计… | [design/tasks/S44.md:96](tasks/S44.md) |
| D983 | 表 | AI-14 实现中的两处例外（TL 裁定，PO 登记）：① `web/src/journals/company-jour`… | [design/tasks/S44.md:97](tasks/S44.md) |
| D984 | 提及 | | [design/tasks/S45.md](tasks/S45.md) |
| D985 | 无 | | |
| D986 | 表 | LEGACY-LOAD-01 修复路线：(A) 同步子进程——产品侧把旧账 CLI、storage-admin back… | [design/tasks/S44.md:98](tasks/S44.md) |
| D987 | 表 | S45 有序 Backlog（PO 起草，待 TL 确认）：⓪ AI-LEN-01（演示解读回答长度表测，前置）、① A… | [design/tasks/S45.md:187](tasks/S45.md) |
| D988 | 表 | S45 并行与派发：同时最多 3 个开发（含仍在岗的 LEGACY-LOAD-01） | [design/tasks/S45.md:188](tasks/S45.md)；[design/tasks/S45.md:273](tasks/S45.md) |
| D989 | 表 | 常设规则：**PR 保留 QA 证据原件**（S43 回顾第 1 条，S44 回顾重提） | [design/tasks/S45.md:189](tasks/S45.md)；[design/roadmap.md:98](roadmap.md)；[design/roadmap.md:123](roadmap.md) 等 5 处 |
| D990 | 表 | 常设规则：**演示 AI 回答有长度上限测试**（S43 回顾第 2 条） | [design/tasks/S45.md:190](tasks/S45.md)；[design/roadmap.md:99](roadmap.md)；[design/tasks/AUDIT-12-premise-absent-fa-ma-p2c.md:70](tasks/AUDIT-12-premise-absent-fa-ma-p2c.md) 等 72 处 |
| D991 | 表 | APP-ROUTES-01 `App.tsx` 纯重构：懒加载注册、路由表与侧栏导航分组改为数据模块，各路由的 `Sus`… | [design/tasks/S45.md:191](tasks/S45.md) |
| D992 | 表 | FAMA-24..25 共同规则：沿用 D978、D957 与 D946 全部条款 | [design/tasks/S45.md:192](tasks/S45.md) |
| D993 | 表 | MA-12 限制资源下的产品组合：计算器 `/management/product-mix`，1–8 个产品（名称、单价… | [design/tasks/S45.md:193](tasks/S45.md) |
| D994 | 表 | FA-10 利润分配与留存收益：计算器 `/profit-appropriation`，八个固定字段（期初未分配利润、本… | [design/tasks/S45.md:194](tasks/S45.md) |
| D995 | 表 | AI-15 库存台账存货明细解读：新范围 `{kind: "inventoryItem", product, asOf?`… | [design/tasks/S45.md:195](tasks/S45.md) |
| D996 | 表 | UI-16 应用栏不折行：分两种模式验收 | [design/tasks/S45.md:196](tasks/S45.md) |
| D997 | 表 | APP-ROUTES-01 首屏单项预算由 +64 B 放宽为 ≤ +160 B（允许减少） | [design/tasks/S45.md:197](tasks/S45.md) |
| D998 | 表 | R3-CHROME-CLOSE-01 诊断结论：满负载下 r3-dialogs `afterAll` 中 Chrome … | [design/tasks/S45.md:198](tasks/S45.md) |
| D999 | 表 | AI-LEN-01 列表截断（偏离冲突域“只改字符串”，TL 批准）：budget 行、segment 列、reconc… | [design/tasks/S45.md:199](tasks/S45.md) |
| D1000 | 表 | AI-15 打包偏离（TL 批准，沿用 D983 先例）：盘点两个路由 `src/inventory/counts/co`… | [design/tasks/S45.md:200](tasks/S45.md) |
| D1001 | 表 | UI-16 路由预算放宽（TL 批准）：保留公司选择框完整标题（D996 验收不变）会改动共享懒块，故本项各路由与块 m… | [design/tasks/S45.md:201](tasks/S45.md) |
| D1002 | 表 | IMPORT-RSS-01 列为 S46 第 0 项（P1）：迁移演练导入峰值 RSS 在 421–524 MiB 间波… | [design/tasks/S45.md:202](tasks/S45.md)；[design/tasks/S45.md:255](tasks/S45.md) |
| D1003 | 表 | IMPORT-RSS-01 选修法 A：核对阶段重放导入计划时不再指定 `batchSize: 5000`，改用计划默认… | [design/tasks/S45.md:203](tasks/S45.md) |
| D1004 | 表 | IMPORT-RSS-01 下一步实验（TL 决定，PO 无异议 | [design/tasks/S45.md:204](tasks/S45.md)；[design/tasks/S45.md:255](tasks/S45.md) |
| D1005 | 表 | S46 有序 Backlog（PO 起草，待 TL 确认）：⓪ CHECK-BOUND-01（`check-bounda`… | [design/tasks/S46.md:84](tasks/S46.md) |
| D1006 | 表 | S46 并行与派发：同时最多 3 个开发，三项同时开工 | [design/tasks/S46.md:85](tasks/S46.md) |
| D1007 | 表 | MA-13 投资中心业绩评价：计算器 `/management/investment-center`，输入销售收入、营业… | [design/tasks/S46.md:86](tasks/S46.md) |
| D1008 | 表 | AI-16 订单解读：新范围 `{kind: "tradeOrder", orderId}`，`orderId` 用 ``… | [design/tasks/S46.md:87](tasks/S46.md) |
| D1009 | 表 | CHECK-BOUND-01：`scripts/check-boundaries.mjs`（277 行）纯拆分为数据模块… | [design/tasks/S46.md:88](tasks/S46.md) |
| D1010 | 表 | S45 回顾转为常设规则：① **决定号由 TL 统一分配**：PO 与开发登记决定前先向 TL 领号，PR 里只用领到… | [design/tasks/S46.md:89](tasks/S46.md)；[design/tasks/S46.md:108](tasks/S46.md) |
| D1011 | 表 | S47 有序候选 Backlog（PO 起草，待 TL 确认）：⓪ AI-17 报价详情 ✦（可马上派发，与 S46 并… | [design/tasks/S47.md:38](tasks/S47.md) |
| D1012 | 表 | AI-17 设计：范围 `{ kind: "tradeQuote", quoteId }`，未知与他公司 404 | [design/tasks/S47.md:39](tasks/S47.md) |
| D1013 | 表 | AI-17 与 S46 在途项并行规则：专属文件与 AI-16、FAMA-26 不相交，共同文件只追加，AI-17 的少… | [design/tasks/S47.md:40](tasks/S47.md) |
| D1014 | 表 | AI-16 订单解读的查询预算（TL 决定，用于 #747）：一次解读允许 2–3 次元数据点查，前提是：① 次数固定、… | [design/tasks/S46.md:90](tasks/S46.md) |
| D1015 | 表 | AI-17 打包偏离（TL 批准，沿用 D1000 先例）：`src/trade-quotes/quote-ai-fil`… | [design/tasks/S47.md:41](tasks/S47.md) |
| D1016 | 表 | AI-17 报价解读的查询预算（TL 批准，比照 D1014）：一次解读在报价与 AI 来源两次读取之外，另有公司点查，… | [design/tasks/S47.md:42](tasks/S47.md) |
| D1017 | 表 | FAMA-27 MA-14 转移定价设计与 S47 首屏口径：新页面 `/management/transfer-pri`… | [design/tasks/FAMA-27-transfer-pricing.md:283](tasks/FAMA-27-transfer-pricing.md) |
| D1018 | 表 | v0.33.0 Demo 的一次性豁免：本次不单独做开窗前替身（stub）演练（TEMPLATE 第 9–12 条），沿… | [design/tasks/S47.md:43](tasks/S47.md) |
| D1019 | 表 | v0.33.0 Demo 两项缺件披露并接受：① 预演、干跑、正式三次运行的临时账套在 runner 清理前没有记录清单… | [design/tasks/S47.md:44](tasks/S47.md) |
| D1020 | 表 | v0.33.0 tag 打在 `d05e2d6` | [design/tasks/S47.md:45](tasks/S47.md) |
| D1021 | 表 | AI-18 设计：范围 `{ kind: "tradeInvoiceList", party?, side?, from`… | [design/tasks/S47.md:46](tasks/S47.md)；[design/tasks/AI-19-trade-order-list-interpret.md:67](tasks/AI-19-trade-order-list-interpret.md) |
| D1022 | 表 | S46 回顾转为常设规则，执行入口为 Demo 模板硬性要求 27 与发布流程：① **写入防护的拒绝分支在开窗前用隔离… | [design/tasks/S46.md:91](tasks/S46.md) |
| D1023 | 表 | AI-18 打包偏离（TL 批准，沿用 D1015 措辞）：`src/trade-invoices/invoice-ai`… | [design/tasks/S47.md:47](tasks/S47.md) |
| D1024 | 表 | S48 有序候选 Backlog（PO 起草，待 TL 确认）：⓪ FAMA-28 FA-11 所得税费用与递延所得税（… | [design/tasks/S48.md:73](tasks/S48.md) |
| D1025 | 表 | FAMA-28 FA-11 所得税费用与递延所得税设计：新页面 `/deferred-tax`（“总账与结账”组、利润分… | [design/tasks/FAMA-28-deferred-income-tax.md:269](tasks/FAMA-28-deferred-income-tax.md) |
| D1026 | 表 | AI-19 设计：范围 `{ kind: "tradeOrderList", party?, side?, from?,`… | [design/tasks/S48.md:74](tasks/S48.md) |
| D1027 | 表 | S48 并行与首屏规则：不加迁移的项都可与 Demo 并行（D1022 ③），并行不取消 D480 的本机安静时段，窗口… | [design/tasks/S48.md:75](tasks/S48.md) |
| D1028 | 表 | v0.34.0 Demo 不补 MA-14 截图场景：MA-14 转移定价（#761）无截图场景，下个 Demo 补，在… | [design/tasks/S47.md:48](tasks/S47.md) |
| D1029 | 无 | | |
| D1030 | 表 | v0.34.0 纳入 AI-19 订单列表 ✦ 解读（#767，`e797ad8`），产品代码终点由 #762（`704`… | [design/tasks/S47.md:49](tasks/S47.md) |
| D1031 | 表 | FAMA-29 MA-15 分批法设计：新页面 `/management/job-costing`（“管理会计”组、分步… | [design/tasks/FAMA-29-job-order-costing.md:240](tasks/FAMA-29-job-order-costing.md) |
| D1032 | 表 | AI-20 报价列表 ✦ 解读设计：范围 `{ kind: "tradeQuoteList" }` 不带任何筛选或分页键… | [design/tasks/AI-20-trade-quote-list-interpret.md:222](tasks/AI-20-trade-quote-list-interpret.md) |
| D1033 | 表 | AI-20 打包偏离（TL 预先批准，沿用 D1015 先例，有条件）：规则为仅限 `src/trade-quotes/`… | [design/tasks/S48.md:76](tasks/S48.md) |
| D1034 | 表 | v0.34.0 Demo 的 D508 证据偏差（#775，TL 裁定）：接受 | [design/tasks/S47.md:50](tasks/S47.md) |
| D1035 | 表 | v0.32.0、v0.33.0、v0.34.0 的 tag 都是 lightweight（`gh api repos/l`… | [design/tasks/S47.md:51](tasks/S47.md) |
| D1036 | 表 | S47 回顾转为常设规则（PO 起草，TL 已确认编号与 ①–④）：① **capture 改动开窗前须真实浏览器预演*… | [design/reviews/S47-retro.md:80](reviews/S47-retro.md) |
| D1037 | 表 | SPLIT-INVD-01（#781）打包例外（TL 批准，已在 #781 正文与评审中引用）：条件为最终候选 head… | [design/tasks/S48.md:77](tasks/S48.md) |
| D1038 | 表 | AI-21 发票详情 ✦ 解读设计：范围 `{ kind: "tradeInvoice", documentId }`，… | [design/tasks/AI-21-trade-invoice-interpret.md:136](tasks/AI-21-trade-invoice-interpret.md) |
| D1039 | 表 | AI-21（#784）偏离任务书四项，TL 裁定全部接受：① `use-invoice-detail-dialog.ts`… | [design/tasks/S48.md:78](tasks/S48.md) |
| D1040 | 表 | S49 有序 Backlog（PO 起草，TL 已确认）：⓪ FAMA-30 FA-12 长期股权投资（权益法计算器，可… | [design/tasks/S49.md:80](tasks/S49.md) |
| D1041 | 表 | S49 人员、并行与首屏：开发同时在岗最多 3 人，分甲（FA 共享面，⓪ → ② → ③）、乙（迁移，①）、丙（② 或… | [design/tasks/S49.md:81](tasks/S49.md) |
| D1042 | 表 | FAMA-30 FA-12 长期股权投资（权益法）设计：新页面 `/equity-method`（“总账与结账”组、递延… | [design/tasks/FAMA-30-equity-method.md:256](tasks/FAMA-30-equity-method.md) |
| D1043 | 表 | GL-COST-01 设计方向（任务书据此展开，细节在任务书另定）：① 只接分批法，输入沿用 MA-15 的字段规则与 … | [design/tasks/S49.md:82](tasks/S49.md) |
| D1044 | 表 | FAMA-30 实现：`equity-method-calc.ts` 本地定义 `hundredths`，不从 defe… | [design/tasks/S49.md:83](tasks/S49.md) |
| D1045 | 表 | v0.35.0 纳入 FAMA-30，但本版不新增 Demo 场景，FA-12 的 Demo 留到 v0.36.0 | [design/tasks/S49.md:84](tasks/S49.md) |
| D1046 | 表 | FAMA-31 FA-13 合并抵销（工作底稿）设计：新页面 `/consolidation-elimination`（… | [design/tasks/FAMA-31-consolidation-elimination.md:265](tasks/FAMA-31-consolidation-elimination.md) |
| D1047 | 表 | FAMA-32 FA-14 承租人租赁负债设计：新页面 `/lease-liability`（“总账与结账”组、合并抵销… | [design/tasks/FAMA-32-lease-liability.md:224](tasks/FAMA-32-lease-liability.md) |
| D1048 | 表 | S49 ② ③ 首屏额度（PO 提议，TL 已批准）：FAMA-30 合并后首屏推算 154,046 B（#788 在 … | [design/tasks/S49.md:85](tasks/S49.md) |
| D1049 | 表 | GL-COST-01 设计（细化 D1043）：<br>① 新页面 `/costing-postings`，计算器页不改 | [design/tasks/GL-COST-01-job-costing-posting.md:424](tasks/GL-COST-01-job-costing-posting.md)；[design/tasks/S50.md:18](tasks/S50.md) |
| D1050 | 表 | S49 ① GL-COST-01 首屏额度（PO 提议，TL 已批准）：单项 ≤ +150 B，首屏绝对值上限 154,… | [design/tasks/S49.md:86](tasks/S49.md) |
| D1051 | 表 | GL-COST-01 ✦ `costingPosting` 白名单例外（TL 裁定）：D1043 ⑤ 白名单之外，允许加… | [design/tasks/S49.md:87](tasks/S49.md) |
| D1052 | 表 | FAMA-31 共用解读面板 chunk 预算由 ≤ +400 B 放宽到 ≤ +450 B（本地实测 14,510 →… | [design/tasks/S49.md:88](tasks/S49.md) |
| D1053 | 表 | GL-COST-01 首屏单项额度由 ≤ +150 B 放宽到 ≤ +170 B（实测 +163 B），首屏绝对值上限仍… | [design/tasks/S49.md:89](tasks/S49.md) |
| D1054 | 表 | 金融工具范围拆分（S49 ④ FIN-SCOPE）：<br>• 拆成五个计算器片，顺序 FIN-1 债权投资摊余成本（F… | [design/tasks/FIN-SCOPE-financial-instruments.md:86](tasks/FIN-SCOPE-financial-instruments.md)；[design/tasks/S49.md:90](tasks/S49.md)；[design/tasks/FIN-SCOPE-financial-instruments.md:38](tasks/FIN-SCOPE-financial-instruments.md) |
| D1055 | 表 | FAMA-33 FA-15 债权投资摊余成本设计（FIN-1）：<br>• 新页面 `/debt-investment`… | [design/tasks/FAMA-33-debt-investment-amortised-cost.md:308](tasks/FAMA-33-debt-investment-amortised-cost.md)；[design/tasks/S49.md:91](tasks/S49.md) |
| D1056 | 表 | S50 首屏绝对值上限定为 154,600 B。基线是 GL-COST-01（#799）实测的 154,418 B | [design/tasks/S49.md:92](tasks/S49.md) |
| D1057 | 表 | S50 并行项与 GL-COST-02 设计（照 D1043 / D1049 追加分步法，不加迁移）：<br>⓪ S50… | [design/tasks/GL-COST-02-process-costing-posting.md:263](tasks/GL-COST-02-process-costing-posting.md) |
| D1058 | 表 | S51 范围与首屏：<br>① 两项两线：甲 FAMA-34（FIN-2，FA-16，`/fvoci-debt`，✦ ``… | [design/tasks/S51.md:80](tasks/S51.md)；[design/tasks/S51.md:43](tasks/S51.md)；[design/tasks/S51.md:73](tasks/S51.md) |
| D1059 | 表 | FAMA-34 / FIN-2 设计：<br>① 新页面 `/fvoci-debt`、样例 FA-16、范围 `fvoc`… | [design/tasks/FAMA-34-fvoci-debt-investment.md:304](tasks/FAMA-34-fvoci-debt-investment.md) |
| D1060 | 表 | GL-COST-03 作业成本法过账设计（照 D1049 / D1057 追加第三种来源，不加迁移）：<br>① 沿用 … | [design/tasks/GL-COST-03-activity-costing-posting.md:212](tasks/GL-COST-03-activity-costing-posting.md) |
| D1061 | 表 | S52 候选（高优先级）：成本结转运行详情页补 ✦ 解读入口（带 Demo AI 徽标 | [design/tasks/S51.md:81](tasks/S51.md)；[design/tasks/S51.md:44](tasks/S51.md) |
| D1062 | 表 | FAMA-34 #809 的 `/debt-investment` 懒加载路由 chunk 净增 +238 B，接受：增… | [design/tasks/S51.md:82](tasks/S51.md) |
| D1063 | 表 | 懒加载路由共享 chunk 通则（补充 D1036 ④）：增量来自把未改动的纯函数抽成共享 chunk 时，每个路由最多… | [design/tasks/S51.md:83](tasks/S51.md) |
| D1064 | 表 | 单次例外，只适用于 GL-COST-03 #810：接受 ActivityCosting 路由净 +448 B | [design/tasks/S51.md:84](tasks/S51.md) |
| D1065 | 表 | S52 范围、顺序与首屏规则：<br>① **文案移出入口的预算口径**（新增，只适用于把入口词典的键移到路由本地、文案… | [design/tasks/S52.md:92](tasks/S52.md) |
| D1066 | 表 | REFAC-47 首屏瘦身设计：<br>① `trpt`、`dim` 两个词典除侧栏与其他路由用到的五个键外，移到路由本… | [design/tasks/REFAC-47-first-screen-label-split.md:130](tasks/REFAC-47-first-screen-label-split.md) |
| D1067 | 表 | AI-22 成本结转运行详情 ✦ 设计：<br>① 新范围 `{ kind: "costingRun", runId }`… | [design/tasks/AI-22-costing-run-interpret.md:153](tasks/AI-22-costing-run-interpret.md) |
| D1068 | 表 | FAMA-35 / FIN-3 设计：<br>① 新页面 `/fair-value-investment`、样例 FA-… | [design/tasks/FAMA-35-fair-value-investment.md:281](tasks/FAMA-35-fair-value-investment.md) |
| D1069 | 表 | S53 范围、顺序与人员：<br>① 三项三线：甲 FAMA-36（FIN-4，FA-18，`/expected-cre`… | [design/tasks/S53.md:93](tasks/S53.md) |
| D1070 | 表 | FAMA-36 / FIN-4 设计：<br>① 新页面 `/expected-credit-loss`、样例 FA-1… | [design/tasks/FAMA-36-expected-credit-loss.md:298](tasks/FAMA-36-expected-credit-loss.md) |
| D1071 | 表 | FLAKE-19 设计：<br>① 菜单进入的地址不带 `month`，挂载请求不可能含 2026-01，故不以“挂载请… | [design/tasks/FLAKE-19-trade-report-open-items-wait.md:69](tasks/FLAKE-19-trade-report-open-items-wait.md) |
| D1072 | 表 | AI-23 核销预览 ✦ 设计：<br>① 新范围 `{ kind: "tradeSettlement", comman`… | [design/tasks/AI-23-trade-settlement-interpret.md:153](tasks/AI-23-trade-settlement-interpret.md) |
| D1073 | 表 | AI-23 共享解读按钮的包体例外（TL 裁定，D1036 ④ 例外）：<br>① AI-23 对共享 `_interp`… | [design/tasks/S53.md:94](tasks/S53.md) |
| D1074 | 表 | AI-23 AC7 的包体增量归属（TL 裁定）：<br>① 某路由自身 chunk ±0，且其闭包增量全部来自一个已有… | [design/tasks/S53.md:95](tasks/S53.md) |
| D1075 | 表 | FAMA-36（#823）包体专项例外（TL 裁定）：<br>① 首屏单项增量上限由 +120 B 放宽到 +130 B… | [design/tasks/S53.md:96](tasks/S53.md) |
| D1076 | 表 | S54 范围、顺序与人员：<br>① 三项三线：甲 FAMA-37（FIN-5，FA-19 可转换公司债券发行方，`/b`… | [design/tasks/S54.md:101](tasks/S54.md)；[design/tasks/NAV-01s-first-screen-slimming.md:13](tasks/NAV-01s-first-screen-slimming.md) |
| D1077 | 表 | FAMA-37 / FIN-5 设计：<br>① 新页面 `/bond-payable`、样例 FA-19、范围 `bo`… | [design/tasks/FAMA-37-bond-payable.md:311](tasks/FAMA-37-bond-payable.md) |
| D1078 | 表 | GL-COST-04 设计：<br>① 分步法与作业成本法的过账预览增加可选 `glCheck`，在同一次只读预览内调用… | [design/tasks/GL-COST-04-costing-gl-check.md:160](tasks/GL-COST-04-costing-gl-check.md) |
| D1079 | 表 | AI-24 设计：<br>① 新范围 `{ kind: "tradeAction", command, fingerpr`… | [design/tasks/AI-24-trade-action-interpret.md:187](tasks/AI-24-trade-action-interpret.md) |
| D1080 | 表 | AI-24 AC2 外币用例修正：<br>① 外币冲抵的差额由 `nettingShares`（`domain/fx-s`… | [design/tasks/S54.md:102](tasks/S54.md) |
| D1081 | 表 | GL-COST-04 AC8 打包预算专项例外（只适用本任务，不作通则）：<br>① `CostingPostings`… | [design/tasks/S54.md:103](tasks/S54.md) |
| D1082 | 表 | 更正 D1079 与 AI-24 §3 说明文本中的外币汇率措辞：<br>① 预付 / 预收的本位币金额按记账日的汇率折… | [design/tasks/S54.md:104](tasks/S54.md) |
| D1083 | 表 | GL-COST-04 专项（不作通则）：为修复 390 px 英文“项目”列单词被逐字母断行，`CostingPosti`… | [design/tasks/S54.md:105](tasks/S54.md) |
| D1084 | 表 | 任务书中“手工走一遍”类证据（例如 AI-24 AC10）的含义：<br>① 由独立 QA 本人在真实 Windows … | [design/tasks/S54.md:106](tasks/S54.md)；[design/tasks/S55.md:88](tasks/S55.md)；[design/tasks/S56.md:97](tasks/S56.md) 等 4 处 |
| D1085 | 表 | S55 范围、顺序与人员：<br>① 三项三线：甲 FAMA-38（FA-20 固定资产折旧方法计算器，`/fixed-`… | [design/tasks/S55.md:105](tasks/S55.md)；[design/tasks/S55.md:141](tasks/S55.md) |
| D1086 | 表 | FAMA-38 / FA-20 设计：<br>① 新页面 `/fixed-asset-depreciation`、样例 … | [design/tasks/FAMA-38-fixed-asset-depreciation.md:237](tasks/FAMA-38-fixed-asset-depreciation.md) |
| D1087 | 表 | GL-COST-05 设计：<br>⓪ 前置：`9107bd5` main Full 的 390 px 横向溢出由 TL… | [design/tasks/GL-COST-05-job-costing-gl-check.md:155](tasks/GL-COST-05-job-costing-gl-check.md) |
| D1088 | 表 | AI-25 设计：<br>① 新解读范围 `ledgerAccount`，请求必带 `watermark` 与 `acc`… | [design/tasks/AI-25-ledger-interpret.md:128](tasks/AI-25-ledger-interpret.md) |
| D1089 | 表 | S56 范围、顺序与人员：<br>① 三项三线：甲 FAMA-39（MA-16 变动成本法与完全成本法，`/manage`… | [design/tasks/S56.md:118](tasks/S56.md) |
| D1090 | 表 | FAMA-39 / MA-16 设计：<br>① 新页面 `/management/variable-costing`、… | [design/tasks/FAMA-39-variable-costing.md:150](tasks/FAMA-39-variable-costing.md) |
| D1091 | 表 | FAMA-40 设计：<br>① FA-20 页 `method` 加 `unitsOfProduction`，不加样例… | [design/tasks/FAMA-40-units-of-production.md:116](tasks/FAMA-40-units-of-production.md) |
| D1092 | 表 | AI-26 设计：<br>① 新范围 `businessEvent`，请求只带 `eventId` | [design/tasks/AI-26-business-event-interpret.md:113](tasks/AI-26-business-event-interpret.md) |
| D1093 | 表 | `window-commands.selftest.mjs` 的独占表头用例在 main 与 v0.36.0 上都失败（… | [design/tasks/S56.md:185](tasks/S56.md) |
| D1094 | 表 | 补充 D1091：评审发现面板披露未列工作量法另发的字段、切回按年未标“结果已更新” | [design/tasks/FAMA-40-units-of-production.md:117](tasks/FAMA-40-units-of-production.md) |
| D1095 | 表 | 补充 D1090 ⑤：字段规则复用优先于复制 | [design/tasks/FAMA-39-variable-costing.md:151](tasks/FAMA-39-variable-costing.md) |
| D1096 | 表 | AI-26 预算修订（补充 D1092 ⑤）：会计事件路由放宽到 ≤ +1,160 B，chunk、面板、首屏与其余预算… | [design/tasks/AI-26-business-event-interpret.md:114](tasks/AI-26-business-event-interpret.md) |
| D1097 | 表 | v0.37.0 RC（#839）的 PROC-05 项 1（空目录 / 删光）与项 3（账套收据不可读）：相对 v0.3… | [design/tasks/S56.md:186](tasks/S56.md) |
| D1098 | 表 | 补充 D1094：第二轮评审要求成功重发后清除“结果已更新”、失败保留（页面侧，不改共用面板 | [design/tasks/FAMA-40-units-of-production.md:118](tasks/FAMA-40-units-of-production.md) |
| D1099 | 表 | 补充 D1098：第四轮评审要求只有当前方法与输入下的最新请求能写入结果、清除提示 | [design/tasks/FAMA-40-units-of-production.md:119](tasks/FAMA-40-units-of-production.md) |
| D1100 | 表 | v0.37.0 的 Demo 用 `7cf6eef3`（S55 全部合并后），tag 打在 `737306ed`（RC … | [design/tasks/S56.md:187](tasks/S56.md) |
| D1101 | 表 | S57 范围、顺序与人员：<br>① 三项三线：甲 FAMA-41（FA-21 收入五步法，`/revenue-reco`… | [design/tasks/S57.md:126](tasks/S57.md) |
| D1102 | 表 | S56 回顾的改进写成规则 9–12，自 S57 起对所有开发任务书生效：<br>⑨ 预算按组成预估（功能、中英文字、披… | [design/tasks/S57.md:127](tasks/S57.md) |
| D1103 | 表 | FAMA-41 / FA-21 设计：<br>① 新页面（建议 `/revenue-recognition`）、样例 F… | [design/tasks/FAMA-41-revenue-recognition.md:162](tasks/FAMA-41-revenue-recognition.md) |
| D1104 | 表 | AI-27 设计：<br>① 新范围 `chartAccount`，请求 `{code, revision}`，✦ 在科… | [design/tasks/AI-27-account-interpret.md:136](tasks/AI-27-account-interpret.md) |
| D1105 | 表 | AI-28 设计：<br>① 新范围 `fxRate`，请求 `{type, currency, validFrom, `… | [design/tasks/AI-28-fx-rate-interpret.md:136](tasks/AI-28-fx-rate-interpret.md) |
| D1106 | 表 | AI-27a：共用解读的面板状态回调 | [design/tasks/S57.md:128](tasks/S57.md) |
| D1107 | 表 | 批准 v0.37.0 首次正式 Demo 窗口：用 `window-commands.ps1` 一体入口（app `7c`… | [design/tasks/S57.md:129](tasks/S57.md) |
| D1108 | 表 | v0.37.0 Demo 窗口脚本：snapshot 起始步期限由 30 s 改为 90 s（依据窗口 1 冷启动时在该… | [design/tasks/S57.md:130](tasks/S57.md) |
| D1109 | 表 | AI-27a（#850）体积放行：静态引用 `_interpret-button.js` 的路由，每个的增量须恰等于该共… | [design/tasks/S57.md:131](tasks/S57.md) |
| D1110 | 表 | AI-27a（#850）在 `InterpretButton` 再追加两个可选属性（丙线提出，供 AI-27、AI-28… | [design/tasks/S57.md:132](tasks/S57.md) |
| D1111 | 表 | D1108 合并后批准重开 v0.37.0 Demo 窗口：工具树 demo37-tool2 = main `2b89b`… | [design/tasks/S57.md:133](tasks/S57.md) |
| D1112 | 表 | AI-27a（#850）面板体积补放宽（规则 9 唯一一次）：评审要求的 `invalid` 回复按失败处理（D1106… | [design/tasks/S57.md:134](tasks/S57.md) |
| D1113 | 表 | 页面首次静态引用 ✦ 时的体积计入（AI-28 提出，同样适用 AI-27 科目页）：<br>① 路由上限 = 该页 c… | [design/tasks/S57.md:135](tasks/S57.md) |
| D1114 | 表 | v0.37.0 Demo 窗口期静默：从 TL 通知开始到通知解除，本机不得启动任何 node / npm / npx … | [design/tasks/S57.md:136](tasks/S57.md) |
| D1115 | 表 | `InterpretButton` 追加可选属性 `onToggle?: (open: boolean) => void`… | [design/tasks/S57.md:137](tasks/S57.md) |
| D1116 | 表 | AI-28 成功路径读取预算更正为固定 5 次：公司（本币小数位）、币种（外币小数位）、该行、当日最高版本、上一生效日 | [design/tasks/S57.md:138](tasks/S57.md) |
| D1117 | 表 | **已作废：#851 最终严格保序，本放行未使用**（#851 在 03e7075 严格只插入 24，入口 mapDep… | [design/tasks/S57.md:139](tasks/S57.md) |
| D1118 | 表 | S58 范围、顺序与人员：<br>① 三项三线：甲 FAMA-42（MA-17 辅助生产费用分配，`/managemen`… | [design/tasks/S58.md:121](tasks/S58.md) |
| D1119 | 表 | S57 回顾的改进写成规则 13–16，自 S58 起对所有开发任务书生效，写入 DoD：<br>⑬ 异步事件表新增第 … | [design/tasks/S58.md:122](tasks/S58.md) |
| D1120 | 表 | FAMA-42 / MA-17 设计：<br>① 新页面 `/management/support-allocation`… | [design/tasks/FAMA-42-support-allocation.md:160](tasks/FAMA-42-support-allocation.md) |
| D1121 | 表 | AI-29 设计：<br>① 新范围 `dimensionConfig`，请求 `{configKind, code, `… | [design/tasks/AI-29-dimension-interpret.md:165](tasks/AI-29-dimension-interpret.md) |
| D1122 | 表 | AI-30 设计：<br>① 行为等价 = 现有测试与断言一个不改 | [design/tasks/AI-30-onpanel-migration.md:142](tasks/AI-30-onpanel-migration.md)；[design/tasks/AI-30-onpanel-migration.md:30](tasks/AI-30-onpanel-migration.md)；[design/tasks/AI-30-onpanel-migration.md:75](tasks/AI-30-onpanel-migration.md) |
| D1123 | 表 | AI-29 复用 AI-27 行面板（TL 决定）：<br>① `useRowPanel`、`keepRow`、`win`… | [design/tasks/AI-29-dimension-interpret.md:166](tasks/AI-29-dimension-interpret.md) |
| D1124 | 表 | 共用按钮加可选属性 `abortKey`：<br>① 值变化（首次挂载不算）时面板在同一次提交内执行与“取消”按钮相同的… | [design/tasks/AI-30-onpanel-migration.md:143](tasks/AI-30-onpanel-migration.md)；[design/tasks/AI-30-onpanel-migration.md:75](tasks/AI-30-onpanel-migration.md) |
| D1125 | 表 | AI-29 一次性预算放宽（依据 D1123 拆出的共用 chunk，构建名随 Rollup 取模块名，评审时为 `_p`… | [design/tasks/AI-29-dimension-interpret.md:167](tasks/AI-29-dimension-interpret.md) |
| D1126 | 表 | 补充 D1120 ⑥：分摊复用优先于复制 | [design/tasks/FAMA-42-support-allocation.md:161](tasks/FAMA-42-support-allocation.md) |
| D1127 | 表 | S59 范围、顺序与人员：<br>① 三项三线：甲 FAMA-43（FA-22 无形资产与研发支出，`/intangib`… | [design/tasks/S59.md:152](tasks/S59.md) |
| D1128 | 表 | S58 回顾的改进写成规则 17–21，自 S59 起对所有开发任务书生效，写入 DoD：<br>⑰ 开发 PR 不写决… | [design/tasks/S59.md:153](tasks/S59.md) |
| D1129 | 表 | FAMA-43 / FA-22 设计：<br>① 新页面 `/intangible-assets`、样例 FA-22（M… | [design/tasks/FAMA-43-intangible-assets.md:178](tasks/FAMA-43-intangible-assets.md) |
| D1130 | 表 | FAMA-44 / MA-18 设计：<br>① 新页面 `/management/joint-products`、样例… | [design/tasks/FAMA-44-joint-products.md:172](tasks/FAMA-44-joint-products.md) |
| D1131 | 表 | PROC-12 设计：<br>① 新增共用 `scripts/demo/assert-cleanup.ps1`，删除要有… | [design/tasks/PROC-12-demo-runner-fail-closed.md:194](tasks/PROC-12-demo-runner-fail-closed.md) |
| D1132 | 表 | S60 范围、顺序与人员：<br>① 四项三线：甲先做 FAMA-45（样例上限 40 → 60、去掉写死样例数、只拆 … | [design/tasks/S60.md:160](tasks/S60.md) |
| D1133 | 表 | S59 回顾的改进写成规则 22–25，自 S60 起对所有开发任务书生效，写入 DoD：<br>㉒ 开发 PR 正文第… | [design/tasks/S60.md:161](tasks/S60.md) |
| D1134 | 表 | FAMA-45 教材样例容量：<br>① 教材目录响应契约的样例上限 40 → 60，注释写明它是响应体大小的防护、到 … | [design/tasks/FAMA-45-textbook-capacity.md:63](tasks/FAMA-45-textbook-capacity.md) |
| D1135 | 表 | FAMA-46 / FA-23 设计：<br>① 新页面 `/earnings-per-share`、样例 FA-23（… | [design/tasks/FAMA-46-earnings-per-share.md:170](tasks/FAMA-46-earnings-per-share.md) |
| D1136 | 表 | FAMA-47 / MA-19 设计：<br>① 新页面 `/management/cash-budget`、样例 MA… | [design/tasks/FAMA-47-cash-budget.md:177](tasks/FAMA-47-cash-budget.md) |
| D1137 | 表 | FLAKY-01 裁定“修”（修法 ①）：<br>① 根因：托管 runner 的磁盘是懒加载的，冷 Chrome 首次… | [design/tasks/S60.md:162](tasks/S60.md) |
| D1138 | 表 | FAMA-45（#879）规则 18 处理确认，并补任务书模板自查第 28 条：<br>① 确认 #879 的四处处理：… | [design/tasks/S60.md:163](tasks/S60.md)；[design/tasks/S61.md:217](tasks/S61.md) |
| D1139 | 表 | S61 范围、顺序与人员：<br>① 三项三线：甲 FAMA-48（FA-24 预计负债，`/provisions`，✦… | [design/tasks/S61.md:133](tasks/S61.md) |
| D1140 | 表 | S60 回顾的改进写成规则 26–28，自 S61 起对所有开发任务书生效，写入 DoD，并补 `design/task`… | [design/tasks/S61.md:134](tasks/S61.md) |
| D1141 | 表 | FAMA-48 / FA-24 设计：<br>① 新页面 `/provisions`、样例 FA-24（MA-19 之后… | [design/tasks/FAMA-48-provisions.md:203](tasks/FAMA-48-provisions.md) |
| D1142 | 表 | FAMA-49 / MA-20 设计：<br>① 新页面 `/management/economic-order-qua`… | [design/tasks/FAMA-49-economic-order-quantity.md:199](tasks/FAMA-49-economic-order-quantity.md) |
| D1143 | 表 | AUDIT-01 设计：<br>① 盘点现有 35 个计算器样例页结果区中依赖结果数据的条件文案，PR 正文第一节给出可… | [design/tasks/AUDIT-01-page-claim-copy.md:79](tasks/AUDIT-01-page-claim-copy.md) |
| D1144 | 表 | AUDIT-02（AUDIT-01 后续 1）设计：<br>① 处理清单中 FA-23、MA-19、MA-9、MA-12… | [design/tasks/AUDIT-02-claims-to-contracts.md:106](tasks/AUDIT-02-claims-to-contracts.md) |
| D1145 | 表 | AUDIT-03（AUDIT-01 后续 2）设计，以及清单顺带发现的裁定：<br>① 处理清单中 FA-8、FA-9、… | [design/tasks/AUDIT-03-claims-unify-fa.md:140](tasks/AUDIT-03-claims-unify-fa.md) |
| D1146 | 表 | S62 范围、顺序、人员与发布候选：<br>① 三项三线：甲 FAMA-50（FA-25 借款费用资本化，`/borro`… | [design/tasks/S62.md:190](tasks/S62.md) |
| D1147 | 表 | S61 回顾的改进写成规则 29–31，自 S62 起对所有开发任务书生效，写入 DoD，并补 `design/task`… | [design/tasks/S62.md:191](tasks/S62.md) |
| D1148 | 表 | FA-19-FIX 设计：`packages/infra/src/demo-ai-bond-payable.ts:81`… | [design/tasks/S62.md:192](tasks/S62.md) |
| D1149 | 表 | FAMA-50 / FA-25 设计：<br>① 新页面 `/borrowing-costs`、样例 FA-25（MA-… | [design/tasks/FAMA-50-borrowing-costs.md:261](tasks/FAMA-50-borrowing-costs.md) |
| D1150 | 表 | AUDIT-04 设计：<br>① 只交清单：盘点全部计算器样例（`c9970e3` 37 个）的 ✦ 范围在 Copi… | [design/tasks/AUDIT-04-premise-absent-claims.md:115](tasks/AUDIT-04-premise-absent-claims.md) |
| D1151 | 表 | AUDIT-04 清单后续的 Backlog 顺序（S63 候选 Backlog）：<br>① 按清单第六节拆为 8 项… | [design/tasks/S62.md:193](tasks/S62.md)；[design/tasks/AUDIT-11-premise-absent-fa-p2b.md:6](tasks/AUDIT-11-premise-absent-fa-p2b.md)；[design/tasks/AUDIT-12-premise-absent-fa-ma-p2c.md:6](tasks/AUDIT-12-premise-absent-fa-ma-p2c.md) |
| D1152 | 表 | AUDIT-05（AUDIT-04 P1-甲）设计：<br>① 修 FA7-1、FA8-2、FA9-1、FA10-2、F… | [design/tasks/AUDIT-05-premise-absent-fa-a.md:118](tasks/AUDIT-05-premise-absent-fa-a.md) |
| D1153 | 表 | 补充 D1149 ⑥：新路由 `src/borrowing-costs/BorrowingCosts.tsx` 的预算放… | [design/tasks/FAMA-50-borrowing-costs.md:262](tasks/FAMA-50-borrowing-costs.md) |
| D1154 | 表 | AUDIT-06（AUDIT-04 P1-乙）设计：<br>① 修 FA14-3、FA14-6、FA15-2、FA15-… | [design/tasks/AUDIT-06-premise-absent-fa-b.md:121](tasks/AUDIT-06-premise-absent-fa-b.md) |
| D1155 | 表 | AUDIT-09（AUDIT-04 P1-戊）设计：<br>① 修 MA14-5、MA15-2、MA15-3、MA16-… | [design/tasks/AUDIT-09-premise-absent-ma-b.md:117](tasks/AUDIT-09-premise-absent-ma-b.md) |
| D1156 | 表 | AUDIT-05 任务书勘误（补充 D1152 ⑤⑥）：FA-11 主样例的 `deferredEffect` 实为 ``… | [design/tasks/AUDIT-05-premise-absent-fa-a.md:119](tasks/AUDIT-05-premise-absent-fa-a.md) |
| D1157 | 表 | AUDIT-07（AUDIT-04 P1-丙）设计：<br>① 修 FA23-1、FA24-2、FA24-6、MA1-1… | [design/tasks/AUDIT-07-premise-absent-fa-ma.md:159](tasks/AUDIT-07-premise-absent-fa-ma.md) |
| D1158 | 表 | AUDIT-08（AUDIT-04 P1-丁）设计：<br>① 修 MA8-1、MA8-2、MA8-3、MA9-3、MA… | [design/tasks/AUDIT-08-premise-absent-ma-a.md:153](tasks/AUDIT-08-premise-absent-ma-a.md) |
| D1159 | 表 | AUDIT-10（AUDIT-04 P2-甲）设计：<br>① 修 FA6-1、FA7-2、FA7-4、FA8-1、FA… | [design/tasks/AUDIT-10-premise-absent-fa-p2.md:133](tasks/AUDIT-10-premise-absent-fa-p2.md) |
| D1160 | 表 | AUDIT-11（P2-乙，7 行）的修正口径：<br>① 只在被点名的状态下加分支，原句保留 | [design/tasks/AUDIT-11-premise-absent-fa-p2b.md:139](tasks/AUDIT-11-premise-absent-fa-p2b.md) |
| D1161 | 表 | AUDIT-12（P2-丙，7 行加 1 个观察项）的修正口径：<br>① 只在被点名的状态下加分支，原句保留 | [design/tasks/AUDIT-12-premise-absent-fa-ma-p2c.md:143](tasks/AUDIT-12-premise-absent-fa-ma-p2c.md) |
| D1162 | 表 | AI-LEN-02（MA-5 英文 ✦ 演示回答长度）：<br>① 以结构上界证明所有合法输入 ≤ 1200：7 个金额… | [design/tasks/AI-LEN-02-ma5-en-length.md:140](tasks/AI-LEN-02-ma5-en-length.md) |
| D1163 | 表 | S63 范围、顺序、人员与观察项：<br>① 三项三线、无合并顺序：甲 AUDIT-13（D990 保留论断搜索 + F… | [design/tasks/S63.md:141](tasks/S63.md) |
| D1164 | 表 | S62 回顾的改进写成规则 32–34，自 S63 起对所有开发任务书生效，写入 DoD，并补 `design/task`… | [design/tasks/S63.md:142](tasks/S63.md) |
| D1165 | 表 | AUDIT-13 设计：<br>① 新增测试支持文件 `demo-answer-search.ts`：对每个由输入重算的… | [design/tasks/AUDIT-13-d990-claim-preserving-search.md:111](tasks/AUDIT-13-d990-claim-preserving-search.md) |
| D1166 | 表 | FAMA-51 设计：新增 MA-21 高低点法计算器 `/management/high-low`（导航 MA 组经济… | [design/tasks/FAMA-51-high-low.md:227](tasks/FAMA-51-high-low.md) |
| D1167 | 表 | AI-31 设计：`/trade` 五类主数据每行加 ✦，新范围 `tradeConfig` | [design/tasks/AI-31-trade-master-interpret.md:130](tasks/AI-31-trade-master-interpret.md) |
| D1168 | 表 | AI-31 `TradeMaster` 路由合计 +2,520 B 接受：路由自身 chunk +577 B，在 D11… | [design/tasks/AI-31-trade-master-interpret.md:131](tasks/AI-31-trade-master-interpret.md) |
| D1169 | 表 | AI-31 入口 mapDeps 接受：`TradeMaster` 预加载 +2 项，其后下标顺移与依赖表调整 | [design/tasks/AI-31-trade-master-interpret.md:132](tasks/AI-31-trade-master-interpret.md) |
| D1170 | 表 | AUDIT-13 标准 8 的单文件 15 s 预算不放宽 | [design/tasks/AUDIT-13-d990-claim-preserving-search.md:112](tasks/AUDIT-13-d990-claim-preserving-search.md) |
| D1171 | 表 | S64 范围、顺序与人员：<br>① 三项、无合并顺序：FA11-SIGN（FA-11 ✦ 方向措辞，AUDIT-13 … | [design/tasks/S64.md:130](tasks/S64.md) |
| D1172 | 表 | FA11-SIGN 设计：FA-11 ✦ 回答与 Copilot 外发指令不再比较带符号的“本期变动”，改说每边合计的方… | [design/tasks/FA11-SIGN-signed-movement-wording.md:149](tasks/FA11-SIGN-signed-movement-wording.md) |
| D1173 | 表 | FAMA-52 设计：新增 FA-26 与资产相关的政府补助计算器 `/government-grants`（导航“总账… | [design/tasks/FAMA-52-government-grants.md:185](tasks/FAMA-52-government-grants.md) |
| D1174 | 表 | FAMA-53 设计：新增 MA-22 多产品本量利计算器 `/management/sales-mix`（导航 MA … | [design/tasks/FAMA-53-sales-mix-cvp.md:202](tasks/FAMA-53-sales-mix-cvp.md) |
| D1175 | 提及 | | [design/tasks/S63.md](tasks/S63.md)；[design/tasks/S64.md](tasks/S64.md) |
| D1176 | 表 | D1170 的补充：AUDIT-13 单文件 15 s 预算不变 | [design/tasks/AUDIT-13-d990-claim-preserving-search.md:113](tasks/AUDIT-13-d990-claim-preserving-search.md) |
| D1177 | 表 | FG-26 设计：<br>① 分 FG26-A（银行账户 + 规范 CSV v1 导入，迁移 037 一次建全部表）、B… | [design/tasks/FG26-bank-statement-reconciliation.md:350](tasks/FG26-bank-statement-reconciliation.md) |
| D1178 | 表 | S65 迁移线范围：FG26-A → B → C 串行占一条开发线，迁移 037 只在 A | [design/tasks/FG26-bank-statement-reconciliation.md:351](tasks/FG26-bank-statement-reconciliation.md) |
| D1179 | 表 | D1176 的细化：单文件耗时只在**有效样本**上判定 | [design/tasks/AUDIT-13-d990-claim-preserving-search.md:114](tasks/AUDIT-13-d990-claim-preserving-search.md) |
| D1180 | 表 | S63 回顾的改进写成规则 35–37，自 S65 起对所有开发任务书生效（S64 已派发的任务书不追溯），写入 DoD… | [design/tasks/S63.md:143](tasks/S63.md) |
| D1181 | 表 | S65 范围、顺序与人员：<br>① 线甲 FG-26 三片 FG26-A → B → C 串行（D1177、D1178… | [design/tasks/S65.md:197](tasks/S65.md) |
| D1182 | 表 | AI-32 规格：`demo-ai-investment-center.ts:51` 英文 `breaksEven` 句… | [design/tasks/S65.md:198](tasks/S65.md) |
| D1183 | 表 | FAMA-54 设计：新增 FA-27 投资性房地产计算器 `/investment-property`（导航“总账与结… | [design/tasks/FAMA-54-investment-property.md:188](tasks/FAMA-54-investment-property.md) |
| D1184 | 表 | FG26-A bundle 豁免：Rollup 导入重排造成的 ±1 B 噪声（原始字节不变、gzip +1 B），覆盖… | [design/tasks/FG26-bank-statement-reconciliation.md:352](tasks/FG26-bank-statement-reconciliation.md) |
| D1185 | 表 | FG27-A 设计：只读现金预测 `/cash-forecast`（导航“贸易”组未结项报表之后） | [design/tasks/FG27-cash-forecast.md:174](tasks/FG27-cash-forecast.md) |
| D1186 | 表 | 共用 HTTP 错误码 422 `UNPROCESSABLE`（由 FG26-B 与 FG27-A 中先合并者带入，见 … | [design/tasks/FG27-cash-forecast.md:175](tasks/FG27-cash-forecast.md) |
| D1187 | 表 | v0.42.0 的 app 树取 `365fa19035daae7f0424c12995aa5be2468e7d00`（… | [design/tasks/S65.md:199](tasks/S65.md) |
| D1188 | 表 | D1186 的共用 422 `UNPROCESSABLE` 错误码与标签 `api.error.unprocessabl`… | [design/tasks/FG27-cash-forecast.md:176](tasks/FG27-cash-forecast.md) |
| D1189 | 表 | FG27-A 新路由预算（≤ 16,384 B）的计量口径：计入本路由自己的 JS chunk 及其 CSS | [design/tasks/FG27-cash-forecast.md:177](tasks/FG27-cash-forecast.md) |
| D1190 | 表 | 现金预测金额上限按最小单位定义：每个渲染槽的绝对值 ≤ 99,999,999,999,999 最小单位，本位币小数位 0… | [design/tasks/FG27-cash-forecast.md:178](tasks/FG27-cash-forecast.md) |
| D1191 | 表 | FG26-B bundle 别名噪声：B 新增 zod 导出使首屏 index chunk 的导出由 61 增至 63，… | [design/tasks/FG26-bank-statement-reconciliation.md:353](tasks/FG26-bank-statement-reconciliation.md) |
| D1192 | 表 | FAMA-55 设计：新增 FA-28 资产组减值计算器 `/asset-group-impairment`（导航“总账… | [design/tasks/FAMA-55-asset-group-impairment.md:222](tasks/FAMA-55-asset-group-impairment.md) |
| D1193 | 表 | FG26-B 首屏 +4 B：FG27-A 先合并并带入 D1186 的 422 码与标签，B 的首屏预算按 D1188… | [design/tasks/FG26-bank-statement-reconciliation.md:354](tasks/FG26-bank-statement-reconciliation.md) |
| D1194 | 表 | FG26-C 任务书修正（§6 BANK 凭证 `sourceRef`）：`receipts_source` 为 UNI… | [design/tasks/FG26-bank-statement-reconciliation.md:355](tasks/FG26-bank-statement-reconciliation.md) |
| D1195 | 表 | FAMA-56 设计：新增 MA-23 加权平均资本成本计算器 `/management/cost-of-capital`… | [design/tasks/FAMA-56-cost-of-capital.md:220](tasks/FAMA-56-cost-of-capital.md) |
| D1196 | 表 | FG26-C 首屏 +3 B：C 的首屏预算为 ±0 | [design/tasks/FG26-bank-statement-reconciliation.md:356](tasks/FG26-bank-statement-reconciliation.md) |
| D1197 | 表 | FG32-A 设计：<br>① FG-32 先做预付费用与递延收益摊销计划（FG32-A），应计与自动冲回留 FG32-… | [design/tasks/FG32-A-deferral-schedules.md:296](tasks/FG32-A-deferral-schedules.md) |
| D1198 | 表 | FG32-A `DeferralSchedules` 路由预算由 ≤ 20,480 B 上调为 ≤ 22,528 B：原… | [design/tasks/FG32-A-deferral-schedules.md:297](tasks/FG32-A-deferral-schedules.md) |
| D1199 | 表 | NAV-01 左侧主菜单信息架构：<br>① 按任务分为 无标题（运行状态）/ 日常记账 / 采购与销售 / 期末处理 … | [design/tasks/NAV-01-main-menu-ia.md:453](tasks/NAV-01-main-menu-ia.md) |
| D1200 | 表 | CI-06 采用方案 B：`all=true` 时把 PR verify 的测试拆成按权重的并行分片 job，由汇总 j… | [design/tasks/CI-06-verify-timeout.md:77](tasks/CI-06-verify-timeout.md) |
| D1201 | 表 | S65 评审与回顾：<br>① 计划目标 1–3 全部达成：FG26-A/B/C（#955、#964、#973，迁移 0… | [design/tasks/S65.md:200](tasks/S65.md) |
| D1202 | 表 | S64 评审与回顾（评审在 v0.42.0 Demo 之后补写）：<br>① 计划目标 ①–③ 全部达成：FA11-SI… | [design/tasks/S64.md:131](tasks/S64.md) |
| D1203 | 表 | NAV-01b 首屏预算由 +400 B 调为 +700 B（#993 Linux Bundle 49320557571… | [design/tasks/NAV-01-main-menu-ia.md:454](tasks/NAV-01-main-menu-ia.md)；[design/tasks/NAV-01-main-menu-ia.md:390](tasks/NAV-01-main-menu-ia.md) |
| D1204 | 表 | NAV-01c 首屏预算由 +200 B 调为 +420 B，其中 `assets/index.css` ≤ +100 … | [design/tasks/NAV-01-main-menu-ia.md:455](tasks/NAV-01-main-menu-ia.md)；[design/tasks/NAV-01-main-menu-ia.md:391](tasks/NAV-01-main-menu-ia.md) |
| D1205 | 表 | S66 范围、顺序、人员与 NAV-01s 下降目标：<br>① 顺序：FLAKY-06（开发 fedb845a，#10… | [design/tasks/S66.md:124](tasks/S66.md)；[design/tasks/FLAKY-06-costing-reversal-timeout.md:8](tasks/FLAKY-06-costing-reversal-timeout.md)；[design/tasks/NAV-01-main-menu-ia.md:403](tasks/NAV-01-main-menu-ia.md) |
| D1206 | 表 | NAV-01d 首屏预算由 +300 B 调为 +380 B（开发会话在 head `bc5e178`、base 首屏 … | [design/tasks/NAV-01-main-menu-ia.md:456](tasks/NAV-01-main-menu-ia.md)；[design/tasks/NAV-01-main-menu-ia.md:404](tasks/NAV-01-main-menu-ia.md) |
| D1207 | 表 | NAV-01d 的 `assets/index.css` 增长 ≤ +20 B（#1006 实际 +17 B，来自修复 … | [design/tasks/NAV-01-main-menu-ia.md:457](tasks/NAV-01-main-menu-ia.md) |
| D1208 | 表 | FG32-B 设计：<br>① 单笔应计，`kind` 为 expense / revenue，必填无默认 | [design/tasks/FG32-B-accruals.md:317](tasks/FG32-B-accruals.md) |
| D1209 | 表 | FG32-B 待冲回的了结（TL 裁定）：<br>① 漏冲控制：存在冲回日落在 M+1、仍待冲回的应计时，关闭 M+1 … | [design/tasks/FG32-B-accruals.md:318](tasks/FG32-B-accruals.md) |
| D1210 | 表 | FG32-B 周转容量预留（TL 裁定，补充 D1209）：<br>① 确认 A 时在同一事务内为 R 预留容量，容量域… | [design/tasks/FG32-B-accruals.md:319](tasks/FG32-B-accruals.md)；[design/tasks/FG32-B-accruals.md:99](tasks/FG32-B-accruals.md) |
| D1211 | 表 | FG32-B 首屏与路由预算（TL 裁定）：<br>① 首屏实测 −1 B gzip / +13 B raw，原因是应计… | [design/tasks/FG32-B-accruals.md:320](tasks/FG32-B-accruals.md)；[design/tasks/S66.md:159](tasks/S66.md) |
| D1212 | 表 | S67 范围、顺序、人员、首屏目标与 S66 回顾改进项：<br>① **顺序**：NAV-01t（首屏瘦身，必做）→ … | [design/tasks/S67.md:149](tasks/S67.md)；[design/tasks/FAMA-57-economic-value-added.md:269](tasks/FAMA-57-economic-value-added.md)；[design/tasks/FAMA-58-share-based-payment.md:265](tasks/FAMA-58-share-based-payment.md) |
| D1213 | 表 | FAMA-57 设计：新增 MA-24 经济增加值计算器 `/management/economic-value-add`… | [design/tasks/FAMA-57-economic-value-added.md:475](tasks/FAMA-57-economic-value-added.md) |
| D1214 | 表 | NAV-01t 偏离任务书候选（TL 裁定）：<br>① 候选 3 试测“把 22 个 `migration.*` 键移… | [design/tasks/NAV-01t-first-screen-slimming.md:117](tasks/NAV-01t-first-screen-slimming.md) |
| D1215 | 表 | FAMA-57 nav-search 预算补列（TL 裁定）：<br>① 任务书要求的菜单别名迁移（“EVA”“NOPA… | [design/tasks/FAMA-57-economic-value-added.md:476](tasks/FAMA-57-economic-value-added.md) |
| D1216 | 表 | S68 范围、顺序、人员与首屏 / bundle 预算：<br>① **顺序**：FAMA-58（FA-29 股份支付，… | [design/tasks/S68.md:191](tasks/S68.md) |
| D1217 | 表 | FAMA-58 设计：新增 FA-29 股份支付计算器 `/share-based-payment`（导航“财务会计专题… | [design/tasks/FAMA-58-share-based-payment.md:425](tasks/FAMA-58-share-based-payment.md) |
| D1218 | 表 | NAV-01e 设计：Ctrl+K 命令栏增加“页面”本地匹配 | [design/tasks/NAV-01e-command-bar-page-jump.md:147](tasks/NAV-01e-command-bar-page-jump.md) |
| D1219 | 表 | FAMA-58 ✦ 回答长度（TL 裁定，修订 D1217 回答顺序）：按 D1217 原顺序，英文 + 教学下 w3 … | [design/tasks/FAMA-58-share-based-payment.md:426](tasks/FAMA-58-share-based-payment.md)；[design/tasks/FAMA-58-share-based-payment.md:242](tasks/FAMA-58-share-based-payment.md) |
| D1220 | 表 | NAV-01e bundle（TL 裁定，补充 D1218 验收 e9）：非 ±0 项的漂移来自懒加载命令栏导入 `li`… | [design/tasks/NAV-01e-command-bar-page-jump.md:148](tasks/NAV-01e-command-bar-page-jump.md) |
| D1221 | 表 | 关账命令的缓存失效（TL 裁定，PO 记录）：v0.44.0 门 2 第 5 次运行在场景 91e 发现 | [design/tasks/S68.md:192](tasks/S68.md) |
| D1222 | 表 | v0.44.0 候选应用树（TL 裁定，PO 记录）：<br>① 应用树由 `bfee80d`（S66 终点，原候选）移… | [design/tasks/S68.md:193](tasks/S68.md)；[design/tasks/S68.md:288](tasks/S68.md) |
| D1223 | 表 | 采纳 S68 回顾的 4 项改进（TL 裁定，PO 记录）：<br>① **门 2 前的捕获脚本静态清扫**：候选应用树… | [design/tasks/S69.md:267](tasks/S69.md)；[design/tasks/S69.md:5](tasks/S69.md) |
| D1224 | 表 | S69 范围与顺序（TL 裁定，PO 记录）：<br>① **顺序**：FLAKY-07（#1041）→ FAMA-59… | [design/tasks/S69.md:268](tasks/S69.md)；[design/tasks/S69.md:6](tasks/S69.md) |
| D1225 | 表 | FAMA-59 设计：新增 FA-30 债务重组计算器 `/debt-restructuring`（导航“财务会计专题”… | [design/tasks/FAMA-59-debt-restructuring.md:334](tasks/FAMA-59-debt-restructuring.md) |
| D1226 | 表 | UI-18 第 1 步的范围（PO 提议，TL 授权决定号）：<br>① **页面族**：“财务会计专题”的“资产”子组… | [design/tasks/S69.md:269](tasks/S69.md) |
| D1227 | 表 | S70 范围与顺序（PO 提议，TL 裁定采纳）：<br>① **顺序**：FLAKY-08（#1046）→ FAMA-… | [design/tasks/S70.md:154](tasks/S70.md) |
| D1228 | 表 | 走查金额按精确十进制比较：共享 `textbook-walkthrough.ts` 的 `money()` 改为十进制字… | [design/tasks/S70.md:155](tasks/S70.md)；[design/tasks/FAMA-60-credit-policy.md:238](tasks/FAMA-60-credit-policy.md)；[design/tasks/FAMA-61-optimal-cash.md:243](tasks/FAMA-61-optimal-cash.md) 等 7 处 |
| D1229 | 表 | bundle-measure 接受预算：工作流增加预算输入（或读取 PR 中的预算文件），按任务书的单项上限判定，未列项… | [design/tasks/S70.md:156](tasks/S70.md) |
| D1230 | 表 | 合并前更新 PR 正文：DoD 加一条，请求合并前 PR 正文的 DoD 勾选与 QA / 评审状态与实际回执一致 | [design/tasks/S70.md:157](tasks/S70.md) |
| D1231 | 表 | 任务书的重复选择器按完整选择器统计：PO 的复算脚本按完整选择器（含后代、子代组合）统计，命令写进任务书，评审复算 | [design/tasks/S70.md:158](tasks/S70.md) |
| D1232 | 表 | FAMA-60 设计：新增 MA-25 信用政策决策计算器 `/management/credit-policy`（导航… | [design/tasks/FAMA-60-credit-policy.md:295](tasks/FAMA-60-credit-policy.md) |
| D1233 | 表 | FAMA-61 设计：新增 MA-26 最佳现金持有量计算器 `/management/optimal-cash-bal`… | [design/tasks/FAMA-61-optimal-cash.md:337](tasks/FAMA-61-optimal-cash.md)；[design/tasks/FAMA-65-financial-leverage.md:54](tasks/FAMA-65-financial-leverage.md) |
| D1234 | 表 | UI-18 第 2 步的范围（PO 提议，TL 授权决定号）：<br>① **页面族**：“财务会计专题”的“金融工具”… | [design/tasks/UI-18-step2-financial-instruments.md:284](tasks/UI-18-step2-financial-instruments.md)；[design/tasks/FAMA-61-optimal-cash.md:281](tasks/FAMA-61-optimal-cash.md) |
| D1235 | 表 | FLAKY-08 成本过账 GUI 过账后跳转（TL 预留，PO 设计）：<br>① **口径**：Vitest `ex`… | [design/tasks/FLAKY-08-costing-post-redirect.md:110](tasks/FLAKY-08-costing-post-redirect.md) |
| D1236 | 表 | MA-20 与 MA-26 共用独立模块 `integer-square-root.ts` | [design/tasks/FAMA-61-optimal-cash.md:338](tasks/FAMA-61-optimal-cash.md) |
| D1237 | 表 | v0.45.0 范围选项 A（TL 裁定）：<br>① **范围**：应用树 f1b29d5cb902b2e40a26b… | [design/tasks/S70.md:159](tasks/S70.md) |
| D1238 | 表 | S70 增补（PO 提议，TL 授权决定号）：<br>⓪ v0.45.0 冻结期间（D1237）两项只在分支开发，证据 … | [design/tasks/S70.md:160](tasks/S70.md) |
| D1239 | 表 | OPS-03 Bundle measure 工作流接受预算（D1229 的实现，PO 提议，TL 授权决定号）：<br>… | [design/tasks/OPS-03-bundle-measure-budgets.md:109](tasks/OPS-03-bundle-measure-budgets.md) |
| D1240 | 表 | FAMA-62 设计：新增 FA-31 非货币性资产交换计算器 `/nonmonetary-exchange`（导航“财… | [design/tasks/FAMA-62-nonmonetary-exchange.md:455](tasks/FAMA-62-nonmonetary-exchange.md) |
| D1241 | 无 | | |
| D1242 | 无 | | |
| D1243 | 无 | | |
| D1244 | 无 | | |
| D1245 | 无 | | |
| D1246 | 无 | | |
| D1247 | 无 | | |
| D1248 | 无 | | |
| D1249 | 无 | | |
| D1250 | 表 | S70 增补二（PO 提议，TL 授权决定号）：<br>① ⑥ ⑦ 已合并，冻结解除，两个开发位空出 | [design/tasks/S70.md:161](tasks/S70.md) |
| D1251 | 表 | FAMA-63 设计：新增 FA-32 外币报表折算计算器 `/fx-statement-translation`（导航… | [design/tasks/FAMA-63-fx-statement-translation.md:505](tasks/FAMA-63-fx-statement-translation.md) |
| D1252 | 表 | UI-18 第 3 步的范围（PO 决定，TL 预留决定号）：<br>① **页面族**：“财务会计专题”的“负债”子组… | [design/tasks/UI-18-step3-liabilities.md:292](tasks/UI-18-step3-liabilities.md) |
| D1253 | 表 | S70 回顾改进（PO 提议，TL 已裁定，照提议通过）：<br>① **真实 Chrome 自查进 DoD**：只适用… | [design/tasks/S71.md:124](tasks/S71.md)；[design/tasks/UI-19-company-round-trip-reset.md:135](tasks/UI-19-company-round-trip-reset.md) |
| D1254 | 表 | S71 范围与顺序（PO 提议，TL 已裁定，照提议通过）：<br>① **顺序**：UI-19 → FAMA-64 F… | [design/tasks/S71.md:125](tasks/S71.md) |
| D1255 | 表 | UI-19 设计（PO 提议，TL 授权决定号）：<br>① **先复现后定范围**：真实 Chrome 对 21 个候… | [design/tasks/UI-19-company-round-trip-reset.md:163](tasks/UI-19-company-round-trip-reset.md)；[design/tasks/FAMA-64-held-for-sale.md:373](tasks/FAMA-64-held-for-sale.md) |
| D1256 | 表 | FAMA-64 设计：新增 FA-33 持有待售资产计算器 `/held-for-sale`（导航“财务会计专题”组“资… | [design/tasks/FAMA-64-held-for-sale.md:464](tasks/FAMA-64-held-for-sale.md) |
| D1257 | 表 | UI-20 教材样例目录分组（PO 提议，TL 已裁定，照提议通过）：<br>① **规则唯一**：契约子路径 `dem`… | [design/tasks/UI-20-textbook-grouping.md:186](tasks/UI-20-textbook-grouping.md) |
| D1258 | 表 | FAMA-65 设计：新增 MA-27 财务杠杆、总杠杆与每股收益无差别点计算器 `/management/financ`… | [design/tasks/FAMA-65-financial-leverage.md:607](tasks/FAMA-65-financial-leverage.md) |
| D1259 | 表 | UI-18 第 4 步的范围（PO 提议，TL 已裁定，照提议通过）：<br>① **页面族**：“财务会计专题”的“收… | [design/tasks/UI-18-step4-revenue-tax.md:276](tasks/UI-18-step4-revenue-tax.md) |
| D1260 | 表 | S72 范围与顺序（PO 提议，TL 已裁定，照提议通过）：<br>① **顺序**：FAMA-66 FA-34 资产负… | [design/tasks/S72.md:130](tasks/S72.md) |
| D1261 | 表 | FAMA-66 设计：新增 FA-34 资产负债表日后调整事项计算器 `/subsequent-events`（导航“财… | [design/tasks/FAMA-66-subsequent-events.md:306](tasks/FAMA-66-subsequent-events.md) |
| D1262 | 表 | UI-18 第 5 步（PO 提议，TL 已裁定，照提议通过）：① “决策”子组中仍手写阻断 ✦ 的 4 页（特殊订单、… | [design/tasks/UI-18-step5-decisions.md:226](tasks/UI-18-step5-decisions.md)；[design/tasks/FAMA-66-subsequent-events.md:232](tasks/FAMA-66-subsequent-events.md) |
| D1263 | 表 | FAMA-67 设计：新增 FA-35 前期差错更正计算器 `/error-correction`（导航“财务会计专题”… | [design/tasks/FAMA-67-error-correction.md:318](tasks/FAMA-67-error-correction.md) |
| D1264 | 表 | UI-18 第 6 步（PO 提议，TL 已裁定，照提议通过）：① “成本核算”子组中仍手写阻断 ✦ 的 4 页（作业成… | [design/tasks/UI-18-step6-costing.md:259](tasks/UI-18-step6-costing.md)；[design/tasks/FAMA-68-dividend-policy.md:256](tasks/FAMA-68-dividend-policy.md) |
| D1265 | 表 | FAMA-68 设计：新增 MA-28 股利政策计算器 `/management/dividend-policy`（导航… | [design/tasks/FAMA-68-dividend-policy.md:332](tasks/FAMA-68-dividend-policy.md) |
| D1266 | 表 | S72 期间新增 Backlog 项的处理（PO 排序，TL 已裁定）：<br>① **✦ 列被裁**拉入 S72 作为… | [design/tasks/S72.md:131](tasks/S72.md) |
| D1267 | 表 | UI-21 设计（PO 提议，TL 已裁定，照提议通过）：<br>① 根因：`.grid-wrap` 可以滚动但没有提示… | [design/tasks/UI-21-textbook-star-column.md:195](tasks/UI-21-textbook-star-column.md) |
| D1268 | 表 | S73 范围与顺序（TL 已裁定，照提议通过）：<br>① **范围**：UI-22 AI 面板标题常驻（N2）、FAM… | [design/tasks/S73.md:192](tasks/S73.md) |
| D1269 | 表 | S72 末新增 Backlog 项的排序（TL 已裁定，照提议通过 | [design/tasks/S73.md:193](tasks/S73.md) |
| D1270 | 表 | UI-22 设计（TL 已裁定，照提议通过，含懒加载 chunk 预算）：<br>① 根因：面板 `aside` 是唯一… | [design/tasks/UI-22-panel-title-sticky.md:195](tasks/UI-22-panel-title-sticky.md) |
| D1271 | 表 | FAMA-69 设计：新增 FA-36 会计政策变更计算器 `/accounting-policy-change`（导航… | [design/tasks/FAMA-69-accounting-policy-change.md:413](tasks/FAMA-69-accounting-policy-change.md) |
| D1272 | 表 | UI-18 第 7 步（TL 已裁定，照提议通过 | [design/tasks/UI-18-step7-performance-evaluation.md:272](tasks/UI-18-step7-performance-evaluation.md)；[design/tasks/UI-18-step7-performance-evaluation.md:11](tasks/UI-18-step7-performance-evaluation.md) |
| D1273 | 表 | S73 ④ UI 收尾（TL 已裁定，照提议通过 | [design/tasks/UI-wrapup-S73.md:416](tasks/UI-wrapup-S73.md)；[design/tasks/UI-wrapup-S73.md:222](tasks/UI-wrapup-S73.md) |
| D1274 | 表 | S74 范围与顺序（TL 裁定：照提议通过，⑥ 改为位 3 并行）：<br>① **范围**：首屏余量回收（首项，目标首… | [design/tasks/S74.md:166](tasks/S74.md) |
| D1275 | 表 | S73 末新增 Backlog 项的排序（TL 已裁定，照提议通过）：<br>① **Demo 自测不在 CI**（#1… | [design/tasks/S74.md:167](tasks/S74.md) |
| D1276 | 表 | S74 ① 首屏余量回收：<br>① **目标**：净回收 ≥ 266 B（Sprint 末 ≤ 153,416 B） | [design/tasks/S74-first-screen-recovery.md:152](tasks/S74-first-screen-recovery.md) |
| D1277 | 表 | UI-18 第 8 步（S74 ②）：<br>① 银行对账与公司页教学表格的被阻断 ✦ 统一为 `InterpretBu`… | [design/tasks/UI-18-step8-bank-textbook.md:369](tasks/UI-18-step8-bank-textbook.md) |
| D1278 | 表 | FAMA-70 设计：新增 MA-29 资金需要量预测（销售百分比法）计算器 `/management/funding-`… | [design/tasks/FAMA-70-funding-need-forecast.md:388](tasks/FAMA-70-funding-need-forecast.md) |
| D1279 | 表 | S74 ④ 窄屏长公司名（Backlog 15）：<br>① ≤ 760 px 语言与主题下拉框保持 max-conte… | [design/tasks/S74-narrow-appbar-company.md:199](tasks/S74-narrow-appbar-company.md) |
| D1280 | 表 | S74 ③ FA-36 与外币折算输入小项（S73 Backlog 11–13）：<br>① 下限为负的金额字段用 `i`… | [design/tasks/S74-input-items.md:182](tasks/S74-input-items.md)；[design/tasks/S74-input-items.md:141](tasks/S74-input-items.md) |
| D1281 | 表 | S74 ④ 两行顶栏断点上移：取代 D1279 ② ③ 的断点，≤ 679 px 顶栏两行，680–760 px 一行（… | [design/tasks/S74-narrow-appbar-company.md:200](tasks/S74-narrow-appbar-company.md) |
| D1282 | 表 | S74 ⑤ Demo 自测进 CI、FA 走查分片权重（Backlog 16、14）：<br>① CI 只跑**当前版本… | [design/tasks/S74-demo-selftest-ci.md:117](tasks/S74-demo-selftest-ci.md) |
| D1283 | 表 | S75 范围与顺序（TL 已裁定，照提议通过 | [design/tasks/S75.md:165](tasks/S75.md) |
| D1284 | 表 | S75 ① 滚动定位不再停在顶栏下（Backlog 22）：<br>① 在 `theme/base.css` 既有 `h`… | [design/tasks/S75-scroll-padding.md:147](tasks/S75-scroll-padding.md) |
| D1285 | 表 | FAMA-71 MA-30 债券价值评估（S75 ②）：<br>① **范围**：每年付息、到期还本的固定利率债券，整数… | [design/tasks/FAMA-71-bond-valuation.md:378](tasks/FAMA-71-bond-valuation.md) |
| D1286 | 表 | S75 期间新增 Backlog 23（窄屏粘顶导航带遮挡滚入目标，TL 裁定 D1284 ⑦ 时提出）：<br>① P… | [design/tasks/S75.md:164](tasks/S75.md) |
| D1287 | 表 | 新页面路由预算的通则（S74 回顾行动项 4，TL 裁定）：<br>① 自 #1120 / D1276 起每个懒加载路由… | [design/tasks/S75.md:163](tasks/S75.md) |
| D1288 | 表 | S75 ④ FAMA-70 两处教学措辞（Backlog 19、20）：<br>① **新论断** `offsets`（… | [design/tasks/S75-fama70-wording.md:202](tasks/S75-fama70-wording.md)；[design/tasks/S75.md:162](tasks/S75.md) |
| D1289 | 表 | S75 ⑤ 有符号字段手机键盘：① `ec52483` 上清扫出 11 页（S74 已修 3 页除外），按 D1283 … | [design/tasks/S75-signed-inputmode.md:139](tasks/S75-signed-inputmode.md)；[design/tasks/S75.md:161](tasks/S75.md) |
| D1290 | 表 | FAMA-72 MA-31 股票价值评估（S75 ③）：<br>① **范围**：股利零增长或固定增长、永续持有的普通股 | [design/tasks/FAMA-72-stock-valuation.md:381](tasks/FAMA-72-stock-valuation.md)；[design/tasks/S75.md:160](tasks/S75.md) |
| D1291 | 表 | PR CI 的 Affected tests 超时的过渡处理（TL 裁定，Backlog 26 修好之前有效）：<br>… | [design/tasks/S75.md:159](tasks/S75.md)；[design/tasks/S76.md:207](tasks/S76.md) |
| D1292 | 表 | UI-23 站点图标与菜单图标（PO 提议 | [design/tasks/UI-23-site-and-nav-icons.md:433](tasks/UI-23-site-and-nav-icons.md) |
| D1293 | 表 | UI-23b 预算与 favicon（TL 代定，PO 记录）：<br>① 23b 首屏预算由 +300 改为 **+4… | [design/tasks/UI-23-site-and-nav-icons.md:432](tasks/UI-23-site-and-nav-icons.md) |
| D1294 | 表 | UI-23c 七个图标重绘与盲认验收（TL 裁定，PO 记录）：<br>① 重画 `/bad-debt-allowanc`… | [design/tasks/UI-23-site-and-nav-icons.md:431](tasks/UI-23-site-and-nav-icons.md) |
| D1295 | 表 | UI-23c 盲认改为组内判定（TL 裁定，PO 记录）：<br>① 验收 c5 改为组内盲认：测试者只拿到该图标所在分… | [design/tasks/UI-23-site-and-nav-icons.md:430](tasks/UI-23-site-and-nav-icons.md) |
| D1296 | 表 | UI-23c 结论（TL 裁定，PO 记录）：#1148 关闭，现行图标保留，进一步改进归 Backlog 28，用真实… | [design/tasks/S76.md:266](tasks/S76.md)；[design/tasks/UI-23-site-and-nav-icons.md:429](tasks/UI-23-site-and-nav-icons.md) |
| D1297 | 表 | S76 目标、范围与顺序（TL 已裁定 | [design/tasks/S76.md:265](tasks/S76.md) |
| D1298 | 表 | S76 ①a MA 计算器骨架 helper（TL 已批准）：<br>① 新模块 `packages/web/src/m`… | [design/tasks/S76-ma-calculator-skeleton.md:186](tasks/S76-ma-calculator-skeleton.md)；[design/tasks/S76.md:264](tasks/S76.md) |
| D1299 | 表 | FAMA-73 MA-32 企业价值评估（S76 ①）（TL 已批准）：<br>① **范围**：实体现金流量折现模型，… | [design/tasks/FAMA-73-enterprise-valuation.md:412](tasks/FAMA-73-enterprise-valuation.md)；[design/tasks/S76.md:263](tasks/S76.md) |
| D1300 | 表 | ② FA-37 职工薪酬的范围（TL 已批准）：<br>① **章**：财务会计“职工薪酬”，接在现有 FA 样例之后 | [design/tasks/S76.md:262](tasks/S76.md) |
| D1301 | 表 | S76 ④ 窄屏导航带不再粘顶（Backlog 23）：<br>① ≤ 760 px 时 `.sidebar` 改为 ``… | [design/tasks/S76-narrow-nav-band.md:158](tasks/S76-narrow-nav-band.md) |
| D1302 | 表 | FAMA-73 实现中的“不改”例外（TL 授权，PO 记录）：#1156 评审 N1 后，`packages/web/`… | [design/tasks/FAMA-73-enterprise-valuation.md:413](tasks/FAMA-73-enterprise-valuation.md) |
| D1303 | 表 | S76 ⑤ 剩余 5 页有符号字段手机键盘（Backlog 25）：① 范围为 S75 ⑤ 清扫的 #7–#11：业务事… | [design/tasks/S76-signed-inputmode-rest.md:145](tasks/S76-signed-inputmode-rest.md) |
| D1304 | 表 | ② FA-37 职工薪酬任务书（PO 提议，随 #1158 评审合并 | [design/tasks/FA-37-employee-compensation.md:239](tasks/FA-37-employee-compensation.md) |
| D1305 | 表 | S75 Demo 中工具问题的改进（S75 回顾，Demo 后补）：<br>① v0.50.0 Demo 第 1–6c … | [design/tasks/S76.md:261](tasks/S76.md) |
| D1306 | 表 | S76 ③ PR CI 的 Affected tests 超时（Backlog 26）：① 采用修法 (a)：`plan`… | [design/tasks/S76-affected-tests-timeout.md:123](tasks/S76-affected-tests-timeout.md) |
| D1307 | 表 | S76 ⑥ 公司页 CSS 重复选择器（Backlog 17）：① PO 提议本 Sprint 排入，**改变 D129… | [design/tasks/S76-companies-css-duplicates.md:92](tasks/S76-companies-css-duplicates.md) |
| D1308 | 表 | S76 ⑦ 分片权重重标（Backlog 29，TL 提出）：① 按 Full 50764510944（Tested c… | [design/tasks/S76-shard-weights-recalibration.md:83](tasks/S76-shard-weights-recalibration.md) |
| D1309 | 表 | FAMA-75 FA-38 出租人租赁（S77 ①）（TL 已批准）：<br>① **范围**：出租人对期末等额收租的租… | [design/tasks/FAMA-75-lessor-lease.md:416](tasks/FAMA-75-lessor-lease.md) |
| D1310 | 表 | FAMA-76 MA-33 产品定价（S77 ②）（TL 已批准）：<br>① **范围**：一种产品的完全成本加成、变… | [design/tasks/FAMA-76-product-pricing.md:395](tasks/FAMA-76-product-pricing.md) |
| D1311 | 表 | FAMA-77 MA-34 租赁或购买决策（S78 ①）（TL 已批准 | [design/tasks/FAMA-77-lease-or-buy.md:417](tasks/FAMA-77-lease-or-buy.md) |
| D1312 | 表 | FAMA-78 MA-35 期权价值评估：单期二叉树（S78 ②）（TL 已批准 | [design/tasks/FAMA-78-option-valuation.md:369](tasks/FAMA-78-option-valuation.md) |
| D1313 | 表 | B30 计算器结果区标题（S78 ③）（TL 已批准 | [design/tasks/B30-results-heading.md:126](tasks/B30-results-heading.md) |
| D1314 | 表 | S79 目标、范围与顺序（TL 已批准）：① FA-39 企业合并（D1315）与 ② MA-36 可持续增长率（D13… | [design/tasks/S79.md:130](tasks/S79.md) |
| D1315 | 表 | FAMA-79 FA-39 企业合并：合并成本、商誉与同一控制下的初始投资成本（S79 ①）（TL 已批准）：<br>①… | [design/tasks/FAMA-79-business-combination.md:398](tasks/FAMA-79-business-combination.md) |
| D1316 | 表 | FAMA-80 MA-36 可持续增长率：期末权益口径与计划增长的差距（S79 ②）（TL 已批准）：<br>① **范… | [design/tasks/FAMA-80-sustainable-growth.md:355](tasks/FAMA-80-sustainable-growth.md) |
| D1317 | 表 | S79 ④ 分片权重全表重标的方法（TL 预授编号，方法随本 PR 评审）：① 样本为 ①② 都合并后 main 上两次… | [design/tasks/S79.md:131](tasks/S79.md) |
| D1318 | 表 | Backlog 32 不稳定权重键重标（TL 已分配编号）：④ #1185 后仍有 604 个两次相差超过 25% 的键… | [design/tasks/S79.md:132](tasks/S79.md)；[design/tasks/S79.md:90](tasks/S79.md) |
| D1319 | 表 | FAMA-81 MA-37 短期筹资：放弃现金折扣的成本与短期借款实际利率（S79 ⑤）（TL 分配编号 | [design/tasks/FAMA-81-short-term-financing.md:355](tasks/FAMA-81-short-term-financing.md) |
| D1320 | 表 | S80 目标、范围与顺序（#1189 合并）：① FA-40 公允价值计量（D1321）、② MA-38 投资组合的风险… | [design/tasks/S80.md:87](tasks/S80.md) |
| D1321 | 表 | FAMA-82 FA-40 公允价值计量：主要市场与最有利市场（S80 ①）（待评审）：<br>① **范围**：一项资… | [design/tasks/FAMA-82-fair-value-measurement.md:383](tasks/FAMA-82-fair-value-measurement.md) |
| D1322 | 表 | FAMA-83 MA-38 投资组合的风险与报酬：两种证券组合的预期报酬率、标准差与风险分散（S80 ②）（TL 分配编… | [design/tasks/FAMA-83-portfolio-risk.md:371](tasks/FAMA-83-portfolio-risk.md) |
| D1323 | 表 | 月份一律按浏览器本地日期取“本月” | [design/tasks/S81.md:86](tasks/S81.md) |
| D1324 | 表 | 首屏单项预算：每个页面项 gzip Δ ≤ +200 B 且原始 Δ ≤ +600 B | [design/tasks/S81.md:87](tasks/S81.md)；[design/tasks/FAMA-94-sales-with-right-of-return.md:362](tasks/FAMA-94-sales-with-right-of-return.md)；[design/tasks/FAMA-96-contract-costs.md:363](tasks/FAMA-96-contract-costs.md) 等 6 处 |
| D1325 | 表 | S81 目标、范围与顺序：① FA-41 设定受益计划（D1326）∥ ② MA-39 可转换债券筹资（D1327）∥ … | [design/tasks/S81.md:88](tasks/S81.md)；[design/tasks/FAMA-84-defined-benefit-plan.md:341](tasks/FAMA-84-defined-benefit-plan.md) |
| D1326 | 表 | FAMA-84 FA-41 设定受益计划（S81 ①）（TL 分配编号 | [design/tasks/FAMA-84-defined-benefit-plan.md:414](tasks/FAMA-84-defined-benefit-plan.md) |
| D1327 | 表 | FAMA-85 MA-39 可转换债券筹资：底线价值、转换或赎回与税前筹资成本的可接受区间（S81 ②）（TL 分配编号 | [design/tasks/FAMA-85-convertible-bond.md:433](tasks/FAMA-85-convertible-bond.md)；[design/tasks/FAMA-84-defined-benefit-plan.md:340](tasks/FAMA-84-defined-benefit-plan.md) |
| D1328 | 表 | FAMA-85 MA-39 预算放宽（S81 ②，#1199）（TL 代定）：<br>① **放宽项**：`interp`… | [design/tasks/FAMA-85-convertible-bond.md:434](tasks/FAMA-85-convertible-bond.md) |
| D1329 | 表 | “今天”一律取浏览器本地日期：共享函数与 `thisMonth` 放在同一处（`packages/web/src/ui/`… | [design/tasks/S82.md:105](tasks/S82.md) |
| D1330 | 表 | S82 目标、范围与顺序：① FA-42 权益法转换（D1331）∥ ② MA-40 投资项目敏感分析（D1332）∥ … | [design/tasks/S82.md:106](tasks/S82.md) |
| D1331 | 表 | FAMA-86 FA-42 成本法转为权益法（S82 ①，位 B）（TL 分配编号 | [design/tasks/FAMA-86-equity-method-transition.md:691](tasks/FAMA-86-equity-method-transition.md) |
| D1332 | 表 | FAMA-87 MA-40 投资项目敏感分析：最大最小法的临界值与敏感系数（S82 ②）（TL 分配编号 | [design/tasks/FAMA-87-project-sensitivity.md:459](tasks/FAMA-87-project-sensitivity.md)；[design/tasks/FAMA-86-equity-method-transition.md:597](tasks/FAMA-86-equity-method-transition.md) |
| D1333 | 表 | MA-39 逐年表的年份行头不受 8rem 最窄宽度约束 | [design/tasks/S82.md:107](tasks/S82.md) |
| D1334 | 表 | MA-40（#1207）的 ✦ 披露恢复原措辞，不为压进预算而缩短文案 | [design/tasks/S82.md:108](tasks/S82.md) |
| D1335 | 表 | S83 目标、范围与顺序：首位为测试可信——③ Backlog 39 拆分 demo-answer `slow` 搜索文… | [design/tasks/S83.md:123](tasks/S83.md) |
| D1336 | 表 | FAMA-88 FA-43 售后租回（S83 ①，位 B）（TL 分配编号 | [design/tasks/FAMA-88-sale-leaseback.md:857](tasks/FAMA-88-sale-leaseback.md) |
| D1337 | 表 | FAMA-89 MA-41 管理用财务报表分析：改进的杜邦分析体系与连环替代（S83 ②）（TL 分配编号 | [design/tasks/FAMA-89-managerial-statement-analysis.md:494](tasks/FAMA-89-managerial-statement-analysis.md) |
| D1338 | 表 | MA-41（#1221）的 interpret-panel 预算（TL 裁定）：route 与 chunk 各 ≤ +2… | [design/tasks/S83.md:124](tasks/S83.md) |
| D1339 | 表 | S84 目标、范围与顺序：首位为教材场景——① FA-44 可变对价 ∥ ② MA-42 营运资本筹资策略，任务书另开、… | [design/tasks/S84.md:111](tasks/S84.md) |
| D1340 | 表 | FAMA-90 FA-44 可变对价：期望值法、最可能发生金额法与限制（S84 ①）（TL 分配编号 | [design/tasks/FAMA-90-variable-consideration.md:460](tasks/FAMA-90-variable-consideration.md) |
| D1341 | 表 | FAMA-91 MA-42 营运资本筹资策略：易变现率与配合型、保守型、激进型（S84 ②）（TL 分配编号 | [design/tasks/FAMA-91-working-capital-financing.md:462](tasks/FAMA-91-working-capital-financing.md) |
| D1342 | 表 | 修订 D1339 的 ✦ 搜索文件（TL 决定）：按 `demo-answer-search-scopes.ts:775`… | [design/tasks/S84.md:112](tasks/S84.md) |
| D1343 | 表 | 修订 D1340 ⑦ 中 FA-44 结果表在 390 px 下的宽度（TL 代定）：列头可在词间换行，值单元格 `no`… | [design/tasks/S84.md:113](tasks/S84.md) |
| D1344 | 表 | 修订 D1341 ⑦ 中 MA-42 在 390 px 下的宽度（TL 代定），与 D1343 是同一条通用规则，D13… | [design/tasks/S84.md:114](tasks/S84.md) |
| D1345 | 表 | v0.54.0 的 tag 目标（TL 代 PO 决定）：为 #1230 head `102d7f41c9edaead5`… | [design/tasks/S84.md:115](tasks/S84.md) |
| D1346 | 表 | S85 范围（TL 代 PO 决定，依据本文“S85 候选”）：① FA-45 客户额外购买选择权（奖励积分）的交易价格… | [design/tasks/S84.md:116](tasks/S84.md) |
| D1347 | 表 | FAMA-92 FA-45 客户额外购买选择权（奖励积分）：交易价格分摊与积分收入（S85 ①）（TL 分配编号 | [design/tasks/FAMA-92-customer-loyalty-points.md:481](tasks/FAMA-92-customer-loyalty-points.md) |
| D1348 | 表 | FAMA-93 MA-43 保险储备：缺货成本与储存成本的权衡（S85 ②）（TL 分配编号 | [design/tasks/FAMA-93-safety-stock.md:495](tasks/FAMA-93-safety-stock.md) |
| D1349 | 表 | Backlog 45 的打包预算（TL 代 PO 决定，取代本书“性能·预算”原定的“迁移页 route 与 chunk… | [design/tasks/BL-45-interpret-page-skeleton.md:248](tasks/BL-45-interpret-page-skeleton.md)；[design/tasks/FAMA-94-sales-with-right-of-return.md:11](tasks/FAMA-94-sales-with-right-of-return.md)；[design/tasks/FAMA-95-gradual-supply-eoq.md:13](tasks/FAMA-95-gradual-supply-eoq.md) 等 7 处 |
| D1350 | 表 | 追认 FA-45 分摊表的窄屏内边距（TL 代 PO 决定）：`.grid.clp-allocation` 的单元格左右… | [design/tasks/S85.md:28](tasks/S85.md) |
| D1351 | 表 | S86 目标、范围与顺序（TL 代 PO 定号）：首位为教材场景——① FA-46 附有销售退回条款的销售（FAMA-9… | [design/tasks/S86.md:89](tasks/S86.md) |
| D1352 | 表 | FAMA-94 FA-46 附有销售退回条款的销售：应付退货款、应收退货成本与退货结算（S86 ①）（TL 分配编号 | [design/tasks/FAMA-94-sales-with-right-of-return.md:401](tasks/FAMA-94-sales-with-right-of-return.md) |
| D1353 | 表 | FAMA-95 MA-44 陆续供应和使用的经济订货量与自制外购（S86 ②）（TL 分配编号 | [design/tasks/FAMA-95-gradual-supply-eoq.md:484](tasks/FAMA-95-gradual-supply-eoq.md) |
| D1354 | 表 | Backlog 47 改为新增两个慢搜索文件（TL 决定，修订 D1351 ③）：新增 `slow-5`、`slow-6`… | [design/tasks/S86.md:90](tasks/S86.md) |
| D1355 | 表 | Backlog 47 门槛改为 ≤ 10 s（TL 决定，修订 D1354）：保留 6 个文件 | [design/tasks/S86.md:91](tasks/S86.md) |
| D1356 | 表 | Backlog 47 门槛改为 ≤ 12 s（TL 决定，取代 D1354 的 8 s 门槛与 D1355 的 10 s… | [design/tasks/S86.md:92](tasks/S86.md) |
| D1357 | 表 | v0.55.0 发布候选 #1239 的 Demo 结论（TL 决定）：接受 selftest 与真 Chrome br… | [design/tasks/S86.md:93](tasks/S86.md) |
| D1358 | 表 | MA-44 ✦ 披露 `summary`（中英，页面隐私段逐字同步）按 MA-43 的写法归类概括为“发送给 AI：发送… | [design/tasks/S86.md:94](tasks/S86.md) |
| D1359 | 表 | FA-46 样例表按 D1350 同样处理（TL 批准，修订 D1352 ⑦ 与 AC 13）：`.grid.swr-t`… | [design/tasks/S86.md:95](tasks/S86.md)；[design/tasks/FAMA-94-sales-with-right-of-return.md:175](tasks/FAMA-94-sales-with-right-of-return.md) |
| D1360 | 表 | S87 计划（TL 批准，不做替换）：① FA-47 合同取得成本与合同履约成本（D1361，`FAMA-96-cont`… | [design/tasks/S87.md:117](tasks/S87.md)；[design/tasks/S87.md:6](tasks/S87.md) |
| D1361 | 表 | FAMA-96 FA-47 合同取得成本与合同履约成本：资本化、摊销与减值测试（S87 ①）（TL 分配编号 | [design/tasks/FAMA-96-contract-costs.md:403](tasks/FAMA-96-contract-costs.md)；[design/tasks/S87.md:7](tasks/S87.md) |
| D1362 | 表 | FAMA-97 MA-45 寿命期不同的互斥项目：共同年限法与等额年金法（S87 ②）（TL 分配编号 | [design/tasks/FAMA-97-unequal-life-projects.md:393](tasks/FAMA-97-unequal-life-projects.md)；[design/tasks/S87.md:8](tasks/S87.md) |
| D1363 | 表 | S88 计划（TL 批准）：① FA-48 合同中存在的重大融资成分（D1364，`FAMA-98-significan`… | [design/tasks/S88.md:113](tasks/S88.md)；[design/tasks/S88.md:6](tasks/S88.md) |
| D1364 | 表 | FAMA-98 FA-48 合同中存在的重大融资成分：交易价格与实际利率法（S88 ①）（TL 分配编号 | [design/tasks/FAMA-98-significant-financing.md:515](tasks/FAMA-98-significant-financing.md)；[design/tasks/S88.md:7](tasks/S88.md) |
| D1365 | 表 | FAMA-99 MA-46 资本结构决策：资本成本比较法与企业价值比较法（S88 ②）（TL 分配编号 | [design/tasks/FAMA-99-capital-structure.md:411](tasks/FAMA-99-capital-structure.md)；[design/tasks/S88.md:8](tasks/S88.md) |
| D1366 | 表 | Demo 脚本 stderr 容错（TL 决定）：`window-commands.ps1` 的三个原生步骤（build… | [design/tasks/S86.md:96](tasks/S86.md) |
| D1367 | 表 | FA-48 表 2 横向内边距个案（TL 裁定，批准 A）：Full 51807280623 中，CI 字体（Linux… | [design/tasks/S88.md:114](tasks/S88.md) |
