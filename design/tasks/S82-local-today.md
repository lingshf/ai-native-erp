# S82 ③：“今天”按本地日期，只定义一次（Backlog 38，D1329）

- **来源**：[S82](S82.md) 有序 Backlog ③（D1330）；Backlog 38（P2，[S81 评审](S81.md#sprint-评审与回顾s81)，#1202 作者报告）；决定 D1329（TL 分配并批准，见 [S82 决定](S82.md#决定)）。D1323（月份按本地日期）的推广。
- **基线**：main `c287ae1e`（`c287ae1e` 为 S81 ⑤ #1202 的合并提交）。下文行号与计数都在该提交上核对过（规则 18）；开工与 rebase 时在实际 base 上重核，不符时停下报 PO。
- **PR 正文第一行**：“任务书：`design/tasks/S82-local-today.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)。本地只用 `npm run test:local` 或 `test:changed`；Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- **改动性质**：缺陷修正（8 处 UTC 写法）+ 可读性（4 处本地写法的副本收为一处）。不加迁移、不改契约、不改服务端、不改 `docs/demo/**`。
- **开发位**：[S82](S82.md) 位 A，与 ①（FAMA-86）、②（FAMA-87）**并行**。本项**独占** `packages/web/src/ui/this-month.ts`；位 B、C 不得改这个文件（TL 裁定）。
- **独立 QA**：需要，只核对“行为变化”一节。

## 现状（`c287ae1e`）

`git --no-pager grep -n "toISOString" c287ae1e -- packages/web/src` 恰好 8 行，全部是“用 UTC 取今天”；另有 4 处已按本地日期、但各自定义了一份。

### A. UTC 取月份（D1323 已定口径，直接修）

| # | 位置 | 写法 | 用途 |
| --- | --- | --- | --- |
| A1 | `packages/web/src/trade-invoices/invoice-list-interpret-button.tsx:19` | `(filter.to \|\| new Date().toISOString().slice(0, 10)).slice(0, 7)` | 发票列表 ✦ 请求里的 `month`：“到”日期留空时取今天所在月 |
| A2 | `packages/web/src/trade-orders/order-list-interpret-button.tsx:19` | 同上 | 订单列表 ✦ 请求里的 `month` |

### B. UTC 取“今天”（D1329，修）

| # | 位置 | 写法 | 用途 |
| --- | --- | --- | --- |
| B1 | `packages/web/src/inventory/counts/count-draft.ts:15` | `export const today = () => new Date().toISOString().slice(0, 10);` | 盘点草稿的默认盘点日（`:18` `newDraft`）；`count-dialogs.tsx:10` 导入、`:108` 作过账对话框的默认记账日 |
| B2 | `packages/web/src/inventory/inventory-interpret-button.tsx:25` | `asOf \|\| new Date().toISOString().slice(0, 10)` | 库存 ✦ 在“截至日”留空时的日期 |
| B3 | `packages/web/src/fx/rate-entry.tsx:11` | `const today = () => …toISOString().slice(0, 10);` | 汇率录入的默认生效日（`:24`） |
| B4 | `packages/web/src/trade-settlements/settlement-storage.ts:8` | `const day = () => …toISOString().slice(0, 10);` | 新付款/收款草稿的记账日、单据日与税务日默认值（`:11`–`:23`） |
| B5 | `packages/web/src/trade-adjustments/action-draft.ts:45` | `const day = new Date().toISOString().slice(0, 10);` | 新预付/调整动作草稿的记账日与单据日默认值（`:44`–`:53`） |
| B6 | `packages/web/src/trade-invoices/invoice-model.ts:60` | `const today = () => …toISOString().slice(0, 10);` | 新发票草稿的默认日期（`:71`–`:72` 起） |

### C. 已按本地日期、但各写一份（只收为一处，行为不变）

| # | 位置 | 写法 |
| --- | --- | --- |
| C1 | `packages/web/src/FxRevaluations.tsx:19`–`:23` | `function localToday()`，`getFullYear()`/`getMonth()`/`getDate()` 拼接；`:38` 使用 |
| C2 | `packages/web/src/trade-orders/order-draft.ts:51`–`:56` | `export const localToday = () => …`（同上写法）；`:62` 使用 |
| C3 | `packages/web/src/costing-posting/use-posting-form.ts:39` | `const today = () => new Date().toLocaleDateString("sv-SE");`；`:101` 使用 |
| C4 | `packages/web/src/management/Variance.tsx:64` | 同 C3；`:80` 使用 |

### 共享位置

- `packages/web/src/ui/this-month.ts:1`–`:5`：`thisMonth(now = new Date())`，用 `toLocaleDateString("sv-SE").slice(0, 7)` 取本地年月（D1323）。
- 该文件在 `packages/web/vite.config.ts:18` 的 `copyPerImporter` 中（CHUNK-01，D974）：每个导入方各得一份副本，不拆出共享 chunk。

### 例外核对（D1329 ③）

- 上述 8 处都是**给用户看的默认日期或月份**，用户可以改。它们不是存储键，也不是要与服务端对齐的时间戳，所以**没有例外**。
- B4 的草稿写进 `sessionStorage`，但键是 `erp.tradeSettlements.v1.<公司>`（`settlement-storage.ts:9`），与日期无关；草稿里的日期仍是用户可改的默认值。
- 开工时若发现别的 `toISOString()` 用法（例如 rebase 后新增），逐处判断。确属存储键或服务端时间戳的，在 PR 正文列为例外并写明理由，不改；其余照本书改。
- **不在范围**：`packages/web/test`、`packages/infra/test` 中用 `Date.UTC(…)` 构造再 `toISOString()` 的日期算术，例如 `packages/web/test/fx-rates-view.test.tsx:21`。它们取的是固定日期，不是“今天”，不改。

## 行为变化（D1329）

- **“今天”一律取浏览器本地日期**。受影响的是 A1–A2 两处 ✦ 默认月份与 B1–B6 六处默认日期。
- 在 UTC 以东的时区（如中国 UTC+8），本地 00:00–07:59 之间旧写法取到**昨天**（每月 1 日则是上个月）；修正后取今天。在 UTC 以西的时区，本地最后几小时旧写法取到**明天**；修正后取今天。
- 用户可见的地方：
  - 新建发票、付款/收款、预付/调整动作与盘点时，默认记账日（及单据日、税务日）；
  - 汇率录入的默认生效日；
  - 库存、发票列表、订单列表 ✦ 在日期留空时所取的日期或月份。
- C1–C4 行为不变。
- 用户文档：在 `docs/user/` 中搜这几处“默认今天/本月”的说明。写的是“今天”或“本月”的不用改；写了 UTC 或别的口径的，改为“本地日期的今天”。CHANGELOG 由版本管理在发布时写；本 PR 正文写一行：“修正：新建单据与汇率的默认日期、库存与发票/订单列表解读的日期在凌晨与深夜按本地日期取今天（D1329）”。

## 做法

1. **共享函数**：在 `packages/web/src/ui/this-month.ts` 新增导出 `localToday(now = new Date()): string`，返回本地日期 `YYYY-MM-DD`。
   - 写法与 `thisMonth` 同源，即 `toLocaleDateString("sv-SE")`；`thisMonth` 可改为 `localToday(now).slice(0, 7)`，由开发定。
   - 注释写明“本地日期，D1329”。
   - **不改文件名**：改名要动 74 个 `thisMonth` 导入方，会与位 B、C 的新页面冲突。文件仍在 `copyPerImporter` 中，不改 `vite.config.ts`。
2. **A1、A2**：改为 `filter.to ? filter.to.slice(0, 7) : thisMonth()`，或等价写法；`filter.to` 有值时行为不变。
3. **B1–B6**：删去本地定义，改为导入 `localToday`。
   - B1 的导出 `today` 删掉，`count-dialogs.tsx` 改为从 `ui/this-month.ts` 导入；
   - B2、B5 的内联写法改为调用 `localToday()`。
4. **C1–C4**：删去本地定义，改为导入 `localToday`；C2 的导出删掉，若有其他导入方一并改。
5. **测试**：
   - 现有测试里凡按 UTC 计算“今天”期望值的，改为导入同一个 `localToday`。开工时用 `git grep -n -e "toISOString" -- packages/web/test` 逐处判断，只改“今天”，不改 `Date.UTC` 日期算术。
   - **新增边界用例**：放进 `packages/web/test/budget.test.tsx` 的 `describe("this month by the local date (D1323)")` 区域（`:162`–`:196`），复用其 `inZone`（`:151`–`:160`），不新建测试文件。若必须新建测试文件，加分片权重键（`node scripts/ci.ts weights-check`，Demo 窗口内不在本地跑，看 CI）。
     - `localToday`：上海 `2026-02-01T00:30` 得 `"2026-02-01"`，`2026-01-31T23:30` 得 `"2026-01-31"`；洛杉矶 `2026-01-31T23:30` 得 `"2026-01-31"`，`2026-02-01T00:30` 得 `"2026-02-01"`；
     - 每组先断言 `toISOString().slice(0, 10)` 在该时刻与期望**不同**，证明用例能抓到旧写法（照 `:173`）；
     - 一条页面级用例：上海时区 `vi.setSystemTime(new Date("2026-02-01T00:30"))`（照 `:179`–`:195`），新建发票草稿（B6）的默认日期为 `2026-02-01`；
     - 一条 ✦ 用例：同一时刻、“到”日期留空时，发票列表 ✦（A1）请求里的 `month` 为 `2026-02`。放在 `packages/web/test/trade-invoice-list-interpret.test.tsx`。
6. **不做**：不改服务端日期；不改 `Date.UTC` 测试算术；不把 `thisMonth`/`localToday` 换成别的库；不改 `this-month.ts` 文件名。

## 打包预算

- **首屏**：+0（`--first-screen +0 --first-screen-raw +0`）。`this-month.ts` 是 `copyPerImporter`，本项改到的页面都是惰性路由。若首屏有变化，先查原因，不得超过 +0。
- **路由与 chunk**：先跑一次不带预算的读键 run，把每个有变化的路由与 chunk 逐项列为 `--route <键>=+N --chunk <键>=+N`（N = max(Δ, 0)）。未列项须 ±0（`scripts/measure/README.md:87`），缩小的也要列 `+0`。照 S81 ⑤（#1202 的 run 51241005017）。
- 预计变化：`ui/this-month.ts` 的每个导入方多约 100 B 原始字节。这包括所有导入 `thisMonth` 的页面（74 个文件），因为 `localToday` 进了同一文件；若打包器做了按导出摇树，则只有新导入方变化。所以变化可能波及几十个路由，以读键 run 为准，PR 正文说明。若**单个**路由 gzip 增量超过 +200 B，停下报 PO。

## 验收

| # | 条件 | 证据 |
| --- | --- | --- |
| 1 | `git grep -n "toISOString" -- packages/web/src` 0 行（或只剩 PR 正文列明理由的例外） | PR 正文贴输出 |
| 2 | `git grep -n -E "const (today\|localToday\|day) = \\(\\) =>\|function localToday" -- packages/web/src` 0 行；`localToday` 只在 `ui/this-month.ts` 定义一次 | 同上 |
| 3 | 边界用例在上海、洛杉矶两个时区都通过，且断言了旧写法在该时刻会错 | CI |
| 4 | 新建发票默认日期用例、发票列表 ✦ 月份用例通过 | CI |
| 5 | 现有测试只改“今天”期望值的来源，断言不改 | diff |
| 6 | 打包预算全过，首屏 ±0 | Bundle measure run 链接 |
| 7 | QA **不改共享主机的系统时钟**：真实 Chrome 里用 CDP `Emulation.setTimezoneOverride`（`timezoneId: "Asia/Shanghai"`）覆盖时区，再用固定时钟（Playwright `page.clock.setFixedTime`，写法照 `packages/infra/test/http/fx-revaluation-gui.slow.test.ts:82`）定到上海时间 2026-02-01 00:30。此时新建发票、新建付款与汇率录入的默认日期都是 2026-02-01，发票列表 ✦（“到”留空）的月份是 2026-02 | QA 截图（`design/tasks/S82-local-today-evidence/`，不放 `docs/demo/**`） |
| 8 | `npm run check`、`npm run typecheck`、`node scripts/slot/preflight.mjs --root .` 通过 | CI |

## 冲突域

- 本项只改 A1–A2、B1–B6、C1–C4 共 12 个文件、`count-dialogs.tsx`（B1 的导入方）、`ui/this-month.ts`、相关测试与可能的 `docs/user/` 一两行。
- **与 ①、② 不冲突**：两项只加新页面目录，共用文件只追加，不碰上述文件。**位 B、C 不得改 `packages/web/src/ui/this-month.ts`**；新页面若需要本月或今天，只**导入** `thisMonth`/`localToday`（`localToday` 在本项合并后才有）。
- **与 ④ 不冲突**：④ 只改 `defined-benefit-plan/`、`convertible-bond/` 两个页面目录及其测试。位 A 先做本项、再做 ④，两项分两个 PR。
- 若 ①② 先合并，本项 rebase 后重跑第 1、2 条命令，把新增的 UTC 写法一并收掉。

## 可读性

- `localToday` 一句注释：用途，以及“本地日期，D1329”。
- 每个文件只删定义、加导入，不顺手改别的。
