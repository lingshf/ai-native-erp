# BL-49：S87 评审 nit 清扫（S88 ③）

- Sprint：S88 ③（`design/tasks/S88.md`，D1363）。照 S82 ④、S83 ③–⑥、S84 ③、S86 ③、S87 ③ 的先例，**不另占决定号**。
- 基线：main `a4c10d45`（S87 ①②③ 全部合并）。下文的 `path:line` 都在 `a4c10d45` 上核对（规则 18）；开工时在实际 base 上重核，不符时停下报 PO。
- 只改测试注释与一句页面口径文字；计算、✦ 原文、现有断言都不变；不加迁移；首屏 +0；不搬测试、不改 `splitSearchScopes`。
- 一个 PR 完成；PR 正文第一行写“任务书：`design/tasks/BL-49-s87-nit-sweep.md` @ `<main 上的提交>`”（规则 22）。独立 QA：不需要。
- **先合并**：② MA-46（`design/tasks/FAMA-99-capital-structure.md`）也改 49-1 的文件头，本项合并后 ② 再 rebase（`design/tasks/S88.md` “冲突域与并行派发”）。
- 本地进程遵守规则 16：别的会话持有本地窗口时不起任何 node 进程。

## 条目

| # | 来源 | 内容 | 处理 |
| --- | --- | --- | --- |
| 49-1 | #1250 N2 | MA 走查第二个文件的头注释有 10 行超过 100 列（`packages/infra/test/http/textbook-walkthrough-ma-gui-2.slow.test.ts:4`–`:13`，141–178 列；`:14`–`:15` 的 FAMA-95 两行已折好） | 照 48-4 的做法把 `:4`–`:13` 在句、短语边界重新折行，每行 ≤ 100 列，续行照 `:14`–`:15` 的写法；去掉 `//` 与换行后文字与原文逐字相同（只改换行位置）。`:1`–`:3` 与 `:14` 起各行不动 |
| 49-2 | #1247 N-a | FA-47 结果区脚注 `ccs.rounding` 写“小计或累计”（`packages/web/src/contract-costs/contract-costs-labels.ts:60`），本页口径第 7 条 `ccs.scope.rounding` 写“小计或合计”（`:71`–`:72`） | **TL 裁定（#1247）统一为“累计”**，与 FA-46 的 `swr.rounding`、`swr.scope.rounding` 逐字一致（`packages/web/src/sales-with-right-of-return/sales-with-right-of-return-labels.ts:56`、`:63`–`:64`）：只把 `contract-costs-labels.ts:72` 的“小计或合计”改为“小计或累计”，改后整句与 `swr.scope.rounding` 中文逐字相同。脚注 `:60` 不动。英文两处（`contract-costs-labels-en.ts:58`–`:59`、`:72`–`:73`）已与 `swr` 英文逐字相同（`sales-with-right-of-return-labels-en.ts:51`–`:52`、`:63`–`:64`），不改。用户文档 `docs/user/ledger.md:446` 已写“小计或累计”，不改。`design/tasks/FAMA-96-contract-costs.md:55` 是任务书原文，不改（本书即更正记录） |
| 49-3 | #1248 N1 | P6 检索漏掉 `XxxWorkspace` 形式的薄包装组件 | **随 S88 计划落地，开发不做**：从 S88 起任务书的 P6 统一用 FAMA-97 放宽后的正则（`design/tasks/FAMA-97-unequal-life-projects.md:262`），已写入 `design/tasks/FAMA-98-significant-financing.md` 与 `design/tasks/FAMA-99-capital-structure.md`。不改名、不改代码 |

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| 49-A | 49-1：`:4`–`:13` 折行后每行 ≤ 100 列；把改前、改后两段注释各自去掉 `// ` 与换行后拼接，两串逐字相同（PR 附 Python 或 PowerShell 比较命令与输出） | `git diff`；PR 正文 |
| 49-B | 49-2：`git --no-pager grep -n -e "小计或合计" <head> -- packages docs/user` 为 0 行；`ccs.scope.rounding` 中文与 `swr.scope.rounding` 中文逐字相同；英文无改动 | 命令输出 |
| 49-C | 测试中若有断言口径第 7 条原文的，随文字一起改（`a4c10d45` 上 `git --no-pager grep -n -e "小计或合计" a4c10d45 -- packages` 只命中 `contract-costs-labels.ts:72`，预计无测试要改）；CI 通过 | CI run |
| 49-D | 计算与 ✦ 原文不变；首屏 +0：口径文字在 FA-47 路由 chunk 中，Bundle 按读键 run 列 `--route <key>=+0 --chunk <key>=+0`（中文“合”“累”同为 3 字节，raw 与 gzip 预计 ±0；若不为 0 照实写并报 TL） | Bundle run |
| 49-E | `git diff --stat` 只含 `textbook-walkthrough-ma-gui-2.slow.test.ts` 与 `contract-costs-labels.ts` 两个文件 | `git diff --stat` |

## 冲突域

- 改动文件：`textbook-walkthrough-ma-gui-2.slow.test.ts`（只改文件头 `:4`–`:13`）、`contract-costs-labels.ts`（`:72` 一处）。与 S88 ① 的 `significant-financing/` 不相交；与 ② 共用 `ma-gui-2` 文件头，本项先合并。不改决定行，不需跑 `gen-decisions-index`。
- **rebase 自查**（S84 行动项 1、6）：rebase 后对每个改动文件 `git diff <base> -- <file>`，检查接缝处没有丢行。

## 不在范围

- 改动 49-1 文件的用例内容、顺序或用例名；拆分文件。
- 改英文措辞、改 FA-46 文案、改 FAMA-96 任务书原文。
- #1247 N1–N3、#1248 N5–N7（只涉及 PR 正文与提交说明，TL 指示不进 Backlog）。
