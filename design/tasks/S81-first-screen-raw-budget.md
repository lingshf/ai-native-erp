# S81 ③：bundle-measure 自动判定首屏原始增量（D1324）

- **来源**：[S81](S81.md) 有序 Backlog ③（D1325）；口径 D1324（TL 已批准，见 [S81 决定](S81.md#决定)）；来由 Backlog 35（[S80 评审](S80.md#sprint-评审与回顾s80)）。
- **基线**：main `034e646`（`034e64641527d580f28f6a831b19414ec320fb63`）。
  - 凡描述现有代码的句子，都附 `034e646` 上核对过的 `path:line`（规则 18）。
  - 开工与 rebase 时在实际 base 上重核；不符时停下报 PO。
- **PR 正文第一行**：“任务书：`design/tasks/S81-first-screen-raw-budget.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)。
- **本地测试**：只用 `npm run test:local` 或 `test:changed`；Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- **改动性质**：只改度量工具。不改业务代码、页面、契约、迁移、`docs/demo/**`。
- **独立 QA**：不需要（无用户可见变化）；评审按下文验收逐条核对。
- **排序**：S81 中**先于页面项合并**（TL 裁定）。它合并之前，页面项在 PR 正文人工核对原始增量；它合并之后，后续页面项的预算串在 `--first-screen +200` 之后紧接着加 `--first-screen-raw +600`。

## 来由

- D1324：页面项首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变。
- 现在工具只按 gzip 判定：`scripts/measure/bundle-budgets.mjs:35`–`:36` 注明 “base / head are masked gzip-9 (budgets decide on them); rawBase / rawHead are for reference”；`checkBudgets` 用 `item.head - item.base`（`:76`），即 gzip。原始字节已经在每行里（`:43`），报告也已打印（`scripts/measure/bundle-report.mjs:45`），只是不参与判定。
- 原始增量不受压缩上下文影响：同一个 MA-38，rebase 前后原始 +386 → +380，gzip 却 +118 → +150（run [51185728173](https://github.com/lingshf/ai-native-erp/actions/runs/51185728173)、[51212956663](https://github.com/lingshf/ai-native-erp/actions/runs/51212956663)）。所以 D1324 用原始一项抓真实增长。

## 做法

1. **新旗标** `--first-screen-raw <limit>`：limit 语法同其他旗标（`parseLimit`，`bundle-budgets.mjs:61`–`:66`）。
2. **新判定项**：只在写了本旗标时，`budgetItems` 的结果多一行 `kind: "first-screen-raw"`、`key: "first-screen-raw"`，其 `base`/`head` 取首屏一行的 `rawBase`/`rawHead`（`:43`–`:44`、`:54`），`rawBase`/`rawHead` 同值。没写本旗标时**不出这一行**，现有预算串与报告逐字不变。
3. **判定**：照 `checkBudgets`（`:69`–`:83`），默认额度不适用（只在写了旗标时才有这一行）。`--d454` 的豁免只作用于 `kind === "first-screen"`（`:80`），原始一项**不豁免**；D454 本身要求原始 ±0（`scripts/measure/README.md:115`），两者不冲突。
4. **解析与白名单**：
   - `BUDGET_FLAGS` 加一项（`bundle-budgets.mjs:85`–`:93`），`parseBudgetArgs` 的 `budgets` 加 `"first-screen-raw": new Map()`（`:139`–`:145`，照 `:142`）；
   - `--budget-input` 路径：`budgetInputItem` 对无键旗标直接返回旗标本身（`:112`），本旗标照 `--first-screen` 处理；重复给出仍报“given twice”（`:131`）。
   - `README.md:50` 的“脚本只接受 …”一句与旗标表（`:80`–`:84`）各加本旗标；`bundle-measure.yml:20` 的示例不改（示例仍有效）。
5. **报告**：照现有行格式（`bundle-report.mjs:45`）输出；原始一行的 raw 列与 gzip 列都填原始字节，避免读者误以为是 gzip。若开发认为另起一节更清楚，可以，但须在 PR 正文贴出一段实测报告。

## 验收

| # | 条件 | 证据 |
| --- | --- | --- |
| 1 | 写 `--first-screen-raw +600`：原始 Δ = +601 时 FAIL、+600 时 PASS、负数时 PASS | `packages/infra/test/tooling/bundle-compare.test.ts` 新用例（照该文件现有 B/MO 系列命名，`:287`、`:348`） |
| 2 | 不写本旗标：结果里没有 `first-screen-raw` 一行；现有用例全部不改即通过 | 同上；CI |
| 3 | `--d454` 通过时 gzip 一项豁免、原始一项照常判定 | 同上 |
| 4 | `--budget-input` 中给两次本旗标报用法错误（退出码 2）；与直接旗标同时给出照 B4（`:287`）报错 | 同上 |
| 5 | 一次真实 Bundle measure：`--first-screen +200 --first-screen-raw +600`，base = PR 的 base，head = PR head；报告有原始一行且 PASS（本 PR 不改页面，应为 0） | PR 正文贴 run 链接与该行 |
| 6 | README 旗标表与“只接受”一句更新 | diff |
| 7 | `npm run check`、`npm run typecheck`、`node scripts/slot/preflight.mjs --root .` 通过 | CI |

- 若新增测试文件（不建议，放进 `bundle-compare.test.ts` 即可），须加分片权重键（D821，`node scripts/ci.ts weights-check`）。

## 冲突域

- 只改 `scripts/measure/bundle-budgets.mjs`、`bundle-report.mjs`（如需要）、`scripts/measure/README.md`、`packages/infra/test/tooling/bundle-compare.test.ts`。
- 与 S81 ①②（页面）、④（瘦身调查，只加证据文件）、⑤（Backlog 34）都不相交，可与 ①② 并行开发。不加迁移，不占新决定号（口径已由 D1324 定）。

## 可读性

- 新代码照该文件现有写法：小函数、英文注释只写“为什么”，注明 D1324；不复制 `parseLimit`、`splitKeyedLimit` 的逻辑。
- 原始一行与 gzip 一行的关系在 README 写一句话说明，读者不需要读代码就能懂。
