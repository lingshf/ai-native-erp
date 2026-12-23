# S81 ⑤：本月与面板关闭态各只定义一次（Backlog 34，D1323）

- **来源**：[S81](S81.md) 有序 Backlog ⑤（D1325），排在 ①② 页面项**都合并之后**（D1324）；Backlog 34（P2，[S80 评审](S80.md#sprint-评审与回顾s80)，S80 评审 N1）；决定 D1323（TL 已定，见 [S81 决定](S81.md#决定)）。
- **基线**：main `034e646`（`034e64641527d580f28f6a831b19414ec320fb63`）。下文计数都在该提交上数过；①② 合并后各页还会多 1～2 处，开工时在实际 base 上重数，PR 正文贴命令与结果。
- **PR 正文第一行**：“任务书：`design/tasks/S81-month-panel-constants.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)。
- **本地测试**：只用 `npm run test:local` 或 `test:changed`；Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- **改动性质**：可读性重构 + 一处缺陷修正（D1323）。不加迁移、不改契约、不改服务端、不改 `docs/demo/**`。
- **独立 QA**：需要，只核对“行为变化”一节（预算页在月初/月末的默认月份）。

## 现状（`034e646`）

1. **`thisMonth`** 定义 74 处：`packages/web/src` 71 处、`packages/web/test` 3 处。
   - 69 处是同一行 `const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);`（本地日期）；其中 `cash-forecast/use-cash-forecast.ts:23` 已 `export`。
   - `ai-command/use-intent.ts:10`–`:13` 用 `getFullYear()`/`getMonth()` 拼接，也是本地日期，结果相同。
   - **UTC（缺陷）**：`management/Budget.tsx:17` 用 `new Date().toISOString().slice(0, 7)`。
   - **UTC（缺陷，本任务书新发现，同一口径一并修）**：`trade-quotes/quote-list-interpret-button.tsx:15` 内联 `month: new Date().toISOString().slice(0, 7)`。
   - 测试里的 UTC 写法：`test/inventory-interpret.test.tsx:58`、`test/trade-invoice-list-interpret.test.tsx:104`、`test/trade-order-list-interpret.test.tsx:119`、`test/trade-quote-list-interpret.test.tsx:78`。
   - 数法：`rg -n "const thisMonth" packages/web`；`rg -n "toISOString\(\)\.slice\(0, ?7\)" packages/web`。
2. **`closed`**：`const closed: PanelState = { open: false, pending: false, answered: null, error: null };` 42 处，全在 `packages/web/src`。类型定义在 `ai-interpret/use-interpret.ts:19`–`:24`。数法：`rg -n "const closed: PanelState" packages/web`。

## 行为变化（D1323）

- **月份一律按本地日期**：当前月 = 浏览器本地时区的年月。
- 受影响的只有两处：
  - **预算页**（`#/management/budget`）的默认月份；
  - **报价单列表**的 ✦ 解读请求里的 `month`。
- 在 UTC 以东时区（如中国 UTC+8），本地每月 1 日 00:00–07:59 之间，旧写法会得到**上个月**；修正后得到本月。在 UTC 以西时区，月末最后几小时旧写法会得到**下个月**；修正后得到本月。
- 其他时间、其他页面行为不变。
- 用户文档：在 `docs/user/` 中搜“预算”页的月份说明；若写了“默认本月”，不用改；若写了 UTC 或别的口径，改为“本地日期的本月”。CHANGELOG 由版本管理在发布时写，本 PR 正文写一行“修正：预算页与报价单解读在月初/月末按本地日期取本月（D1323）”。

## 做法

1. **`thisMonth` 只定义一次**：
   - 放在一个不依赖 React、不引入其他模块的小文件里（例如 `packages/web/src/ui/this-month.ts`，名字由开发定），导出 `thisMonth()`；
   - 实现用本地年月（`getFullYear()`/`getMonth()` 或 `toLocaleDateString("sv-SE")` 二选一，写一句注释说明为什么是本地日期，注明 D1323）；
   - 可以接受一个可选的 `now: Date` 参数以便测试；
   - 71 处 src 定义全部删掉改为导入，包括 `use-cash-forecast.ts:23` 的导出（它的导入方改为从新文件导入）和 `use-intent.ts`；
   - `quote-list-interpret-button.tsx:15` 的内联写法改为调用 `thisMonth()`。
2. **`closed` 只定义一次**：在 `ai-interpret/use-interpret.ts` 紧跟 `PanelState` 导出 `closedPanel`（名字由开发定，`Readonly`，冻结与否由开发定），42 处改为导入。
3. **测试**：
   - 4 处测试里的 UTC 写法改为导入同一个 `thisMonth`（测试与产品用同一来源）；
   - **新增边界用例**（放进现有测试文件，例如 `packages/web/test/budget*.test.tsx` 或新函数所在区域的现有测试；若必须新建测试文件，加分片权重键，`node scripts/ci.ts weights-check`）：
     - 在用例里把 `process.env.TZ` 设为 `Asia/Shanghai`，`finally` 中恢复原值（web 测试 `isolate: false`，不能泄漏到别的文件）；
     - 本地 `2026-02-01 00:30` → `"2026-02"`；本地 `2026-01-31 23:30` → `"2026-01"`；
     - 再设 `America/Los_Angeles`：本地 `2026-01-31 23:30` → `"2026-01"`；本地 `2026-02-01 00:30` → `"2026-02"`；
     - 每组断言前先断言 `toISOString().slice(0, 7)` 与期望**不同**，证明用例在该时区下确实能抓到旧写法；
     - 预算页一条：用 `vi.setSystemTime` 定到上述上海时区的月初时刻，渲染预算页，默认月份是本月。
4. **不做**：日期（`slice(0, 10)`）的今日写法不在 D1323 范围；发现 UTC 的“今天”写法只在 PR 正文列出，交 PO 另记 Backlog。

## 打包预算

- 首屏：±0 或减少（`--first-screen +0`）。若新文件被首屏模块导入，首屏可能有几十字节变化：先查原因，不得超过 +0。
- 所有改动的路由 chunk 列 `--route <key>=+0` 与 `--chunk <key>=+0`（未列项须 ±0，`scripts/measure/README.md:87`）；新出现的共用 chunk 按实测列出，PR 正文说明它是什么。
- 若 S81 ③ 已合并，预算串在 `--first-screen …` 之后紧接着加 `--first-screen-raw +0`。

## 验收

| # | 条件 | 证据 |
| --- | --- | --- |
| 1 | `rg -n "const thisMonth" packages/web` 只剩 1 处（新文件） | PR 正文贴输出 |
| 2 | `rg -n "toISOString\(\)\.slice\(0, ?7\)" packages/web` 0 处 | 同上 |
| 3 | `rg -n "const closed: PanelState" packages/web` 0 处；新常量 1 处 | 同上 |
| 4 | 边界用例在上海、洛杉矶两个时区都通过，且断言了旧写法在该时刻会错 | CI |
| 5 | 预算页月初用例通过 | CI |
| 6 | 现有测试只改 4 处 UTC 写法的来源，断言不改 | diff |
| 7 | 打包预算全过 | Bundle measure run 链接 |
| 8 | QA **不改共享主机的系统时钟**：在浏览器里用 CDP `Emulation.setTimezoneOverride`（`timezoneId: "Asia/Shanghai"`）覆盖时区，再用固定时钟（Playwright `page.clock.setFixedTime`，写法照 `packages/infra/test/http/fx-revaluation-gui.slow.test.ts:82`）定到上海时间某月 1 日 00:30（即 UTC 上月最后一天 16:30）。此时预算页默认本月，报价单 ✦ 解读的月份也是本月 | QA 截图（`design/tasks/S81-month-evidence/`，不放 `docs/demo/**`） |
| 9 | `npm run check`、`npm run typecheck`、`node scripts/slot/preflight.mjs --root .` 通过 | CI |

## 冲突域

- 约 70 个页面文件加测试，**与任何改页面的项冲突**。所以排在 ①② 合并之后，一位开发单独做；开工前 rebase 到含 ①② 的 main，把 ①② 新增的副本一并收掉。
- 与 ③（只改 `scripts/measure/**`）、④（只加证据目录）不冲突。
- 本项进行中不要派新页面项；若 S81 有余力加页面，等本项合并后再开。

## 可读性

- 两个新导出各有一句注释说明用途；`thisMonth` 的注释写明“本地日期，D1323”。
- 每个页面只删定义、加导入，不顺手改别的。
