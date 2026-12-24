# BL-48：S86 评审 nit 清扫（S87 ③）

- Sprint：S87 ③（`design/tasks/S87.md`，D1360）。照 S82 ④、S83 ③–⑥、S84 ③、S86 ③ 的先例，**不另占决定号**。
- 基线：main `5c2e5a22`（S86 ①②③ 全部合并）。下文的 `path:line` 都在 `5c2e5a22` 上核对（规则 18）；开工时在实际 base 上重核，不符时停下报 PO。
- 只改注释、测试注释与证据截图，外加一处设计文档加注；页面行为、✦ 原文、现有断言都不变；不加迁移；首屏 +0；**不搬测试、不改 `splitSearchScopes`**。
- 一个 PR 完成；PR 正文第一行写“任务书：`design/tasks/BL-48-s86-nit-sweep.md` @ `<main 上的提交>`”（规则 22）。独立 QA：不需要。
- 本地进程遵守规则 16：别的会话持有本地窗口时不起任何 node 进程；48-3 的截图须在 TL 授予的窗口内拍。

## 条目

| # | 来源 | 内容 | 处理 |
| --- | --- | --- | --- |
| 48-1 | #1244 N1 | FA-46 的 CSS 注释与 D1359 引用的 Full [51506757946](https://github.com/lingshf/ai-native-erp/actions/runs/51506757946) 测的是 rebase 前的 `90b959fb`，且该 run 结论为 failure（unit shard 3）；应引用 rebase 后的 Full [51510128336](https://github.com/lingshf/ai-native-erp/actions/runs/51510128336)（success） | ① `packages/web/src/sales-with-right-of-return/sales-with-right-of-return.css:77` 的 URL 中 `51506757946` 改为 `51510128336`（`:75`–`:77` 其余文字不变；两个 run 号同长，行宽仍为 95 列）；② `design/tasks/FAMA-94-sales-with-right-of-return.md:175` 中“Full 51506757946”改为“Full 51510128336”；③ **D1359 原文不改**（TL 定）：`design/tasks/S86.md:95` 的 D1359 行“依据”列末尾的更正加注**已随 S87 计划 PR 入库**，本项只核对，不再改 S86.md |
| 48-2 | #1244 N2 | FA-46 加入后 `slow-1` 由 3.9 s 升到 10.6 s，`slow-2` 曾到 12,203 ms | **只记录，不搬测试**。在开工时最近两个 D1179 有效样本（`ci.yml` test shards，每个 shard Duration ≤ 360 s）上读出 `slow-1`–`slow-6` 与 `slower`、`slowest` 各文件耗时，写进 PR 正文的耗时表（run 链接、套件总耗时、是否有效）。按 D1356，**12 s 是报告线，不是硬门槛**：超过 12 s 的文件在表中标出并报 TL，由 TL 决定；本项不改 `splitSearchScopes`，不调权重 |
| 48-3 | #1244 N3 | FA-46 没有 QA 截图（`design/tasks/FAMA-94-evidence/` 只有复算脚本与输出），390 px 只靠守卫测试 | 在 main（开工 base）上用样例拍 390 px 截图：`sample-zh-red.png`、`sample-en-green.png`，另拍 ✦ 面板已作答的 `sample-panel-zh-red.png`、`sample-panel-en-green.png`，放入 `design/tasks/FAMA-94-evidence/`；PR 正文写拍摄提交号、浏览器与字体（照 `design/tasks/FAMA-95-evidence/` 的命名与写法）。不改代码、不改复算脚本 |
| 48-4 | #1242 | `packages/core/test/application/gradual-supply-interpret.test.ts:4` 注释行 133 列，超过 100 列 | 把 `:1`–`:6` 的注释重新折行，每行 ≤ 100 列，文字逐字不变（只改换行位置） |
| 48-5 | #1243 | `packages/core/src/contracts/safety-stock-calc.ts:134` 的注释“the points are NonEmpty”措辞不准：`reduce` 不带初值之所以安全，是因为 `exact`（`:133`，由 `reorderPoints` 映射而来）非空 | 注释改为直接说明 `exact` 非空的来由（例如 “No seed is needed: exact maps reorderPoints, which is NonEmpty.”），≤ 100 列；代码不变。#1243 正文把该行写成 `:86`、实为 `:87` 的笔误，**只在本 PR 正文中更正**，不改 #1243 |

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| 48-A | 48-1：CSS 与 FAMA-94 改引 51510128336；D1359 原文逐字不变（加注已在 S87 计划 PR） | `git diff` |
| 48-B | 48-2 的耗时表覆盖 8 个慢搜索文件、两个有效样本，run 链接与有效性齐全；超 12 s 的文件已报 TL（附 TL 答复），代码无改动 | PR 正文 |
| 48-C | 48-3 四张截图在 main 上拍，390 px 下样例两张表无横向滚动、页面不溢出；评审看图 | PR 正文、截图 |
| 48-D | 48-4、48-5 只改注释，`git diff` 中无代码行改动，注释行都 ≤ 100 列；CI 通过 | `git diff`；CI run |
| 48-E | 页面行为与 ✦ 原文不变；首屏 +0；`git diff --stat` 只含上表所列文件与新截图 | `git diff --stat` |

## 冲突域

- 改动文件：`sales-with-right-of-return.css`、`FAMA-94-sales-with-right-of-return.md`、`FAMA-94-evidence/*.png`（新）、`gradual-supply-interpret.test.ts`、`safety-stock-calc.ts`。与 S87 ①②（`contract-costs/`、`unequal-life-projects/` 及共用登记文件的追加）不相交；不改决定行，不需跑 `gen-decisions-index`。
- **rebase 自查**（S84 行动项 1、6）：rebase 后对每个共用文件 `git diff <base> -- <file>`，检查接缝处没有丢行。

## 不在范围

- 搬动慢搜索范围、增删搜索文件、调整分片权重（D1356：12 s 只是报告线）；Backlog 32 的权重重标。
- 修改 D1359 的决定内容；重算 FA-46 样例或改 FAMA-94 的设计。
- 改 #1243、#1244 的 PR 正文。
