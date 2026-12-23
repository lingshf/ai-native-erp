# S82 ④：两处结果表可读性（Backlog 36 + 37）

- **来源**：[S82](S82.md) 有序 Backlog ④（D1330）。
  - Backlog 36（P3）：MA-39 的 QA 观察 N1（#1199，6fd2da4f）。390 px 英文样例下，逐年表的“Floor value”列要横滑才能看到。
  - Backlog 37（P3）：FA-41 的 QA 观察 N1（#1201，f954711f）。结果表“支付的福利”一行前没有“减：”，而样例表（`design/tasks/FAMA-84-defined-benefit-plan.md:97`）里有。
- **基线**：main `c287ae1e`。下文行号都在该提交上核对过（规则 18）；开工与 rebase 时在实际 base 上重核，不符时停下报 PO。
- **PR 正文第一行**：“任务书：`design/tasks/S82-result-table-readability.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)。本地只用 `npm run test:local` 或 `test:changed`；Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- **改动性质**：只改两页的文案与样式。不加迁移、不改契约、不改核心计算、不改 ✦ 范围、不改 `docs/demo/**`。
- **开发位**：[S82](S82.md) 位 A，排在 ③（[S82-local-today](S82-local-today.md)）之后，**单独一个 PR**。不得改 `packages/web/src/ui/this-month.ts`。
- **独立 QA**：需要，只核对验收第 4、5 条的截图。

## B37：FA-41“减：支付的福利”

### 现状（`c287ae1e`）

- 两张表共用一个键 `dbp.row.benefitsPaid`：
  - `packages/web/src/defined-benefit-plan/defined-benefit-plan-result.tsx:45`（设定受益义务表）
  - `packages/web/src/defined-benefit-plan/defined-benefit-plan-result.tsx:54`（计划资产表）
- 文案：
  - 中文 `defined-benefit-plan-labels.ts:54` 为“支付的福利”；
  - 英文 `defined-benefit-plan-labels-en.ts:50` 为 “Benefits paid”。
- 样例表（FAMA-84 :92–:100）两张表都写“减：支付的福利”，金额为正（60.00）。任务书 :226–:227 的行名漏了“减：”，开发照 :226 写。这是任务书自身不一致，不是开发偏离。
- 测试用 `t[key]` 取行名（`packages/web/test/defined-benefit-plan-support.tsx:142`–`:150`），不写死文字；只有规则文案在 `defined-benefit-plan-claims.test.tsx:189` 写死，与本项无关。

### 做法

1. 中文 `dbp.row.benefitsPaid` 改为“减：支付的福利”；英文改为 “Less: Benefits paid”。
   - 写法照全库已有的扣除行，例如 `packages/web/src/funding-need-forecast/funding-need-forecast-labels-en.ts:52` 的 “Less: available financial assets”。英文冒号后首词按本页其他行名大写。
2. 金额仍为正，不改计算，不改输入框标签 `dbp.benefitsPaid`（“计划支付的福利”）。
3. **只改这一个键**。
   - 全库惯例是只给扣除行加“减：”，不给加项加“加：”；样例表里的“加：”行不跟改。
   - 净负债表的行（缴存额、其他综合收益的符号读法）不在本项，不改。
4. **测试**：在 `packages/web/test/defined-benefit-plan.test.tsx` 现有的样例结果用例里，各加一条写死文字的断言，确认两张表的该行中文为“减：支付的福利”、英文为 “Less: Benefits paid”。不新建测试文件。

## B36：MA-39 逐年表在 390 px 英文下不横滑

### 现状（`c287ae1e`）

- `packages/web/src/convertible-bond/convertible-bond.css:48`–`:51`：`.cvb-table th, .cvb-table td { white-space: nowrap; }`。表头（thead `th`）也不换行。
- `:52`–`:56`：只有 tbody 的行名 `th` 可在词间换行，最窄 8rem。
- 英文表头 `convertible-bond-labels-en.ts:51`–`:54`：“Year end”、“Straight-bond value”、“Conversion value”、“Floor value”。中文 `convertible-bond-labels.ts:51`–`:54`：“年末”、“纯债券价值”、“转换价值”、“底线价值”。
- 390 px 英文样例下，四个不换行的表头撑宽了表格，最右的 “Floor value” 列要横滑。表本身符合规则 28（数字整段不断开、表在自身容器里横滑），所以这是可读性问题，不是缺陷。
- 现有的 390 px 守护：
  - jsdom：`packages/web/test/convertible-bond.test.tsx:194`–`:195`；
  - 真实 Chrome：`packages/infra/test/support/textbook-walkthrough-ma39.ts:83`–`:91`（`NARROW = 390`，`:40`）。

### 做法（按顺序，做到满足验收就停）

1. **表头可在词间换行**：给 `.cvb-table thead th` 设 `white-space: normal; overflow-wrap: normal;`，只在空格处换行，不把单词拆成字母（D1253 ①）。数字单元格仍 `nowrap`。
2. 若第 1 步后 390 px 英文样例仍要横滑，**缩短英文表头**，例如 “Year”、“Bond value”、“Conversion”、“Floor”。
   - 只改 `-labels-en.ts` 的四个值。若文案键在 ✦ 或别处复用，先查清再改。
   - PR 正文列出新旧文案。中文不改。
3. 若第 2 步后仍要横滑，**停下报 PO**。不删列、不缩字号、不改数字格式。
4. **不做**：不改融资成本表（`cvb.financing`）；不改规则 28 的“最宽合法值可横滑”口径。

### 测试

- `textbook-walkthrough-ma39.ts` 现有的 390 px 见证只有 wC（最宽转换价值）与 k10（`:45`–`:49`，`:83`–`:105`），**没有样例本身**。
  - 在 `expectNarrow` 的见证序列**最前面**加样例（`sample`）。中文、英文各一次。
  - 对样例加一条断言：逐年表外层 `.grid-wrap` 的 `scrollWidth <= clientWidth`（不横滑），表头单元格里没有被拆开的单词。照 `expectItemLayout`（`textbook-walkthrough-ma27-layout.ts`）的测量写法。
  - wC、k10 仍允许横滑，不加此断言。
  - 若慢测因此超出本文件的时长预算，在 PR 正文写明实测耗时，交 PO 定。
- 不新建测试文件。

## 打包预算

- **首屏**：+0（`--first-screen +0 --first-screen-raw +0`）。两页都是惰性路由。
- **路由与 chunk**：先跑一次不带预算的读键 run，再把 `defined-benefit-plan`、`convertible-bond` 两页有变化的路由与 chunk 逐项列为 `--route <键>=+N --chunk <键>=+N`，N = max(Δ, 0)。未列项须 ±0。预计每页 gzip 变化在 ±30 B 以内；超过 +100 B 停下报 PO。

## 验收

| # | 条件 | 证据 |
| --- | --- | --- |
| 1 | FA-41 样例的两张表里，该行中文为“减：支付的福利”、英文为 “Less: Benefits paid”，金额 60.00 不变 | CI（新断言） |
| 2 | 390 px 英文与中文 MA-39 样例：逐年表不横滑，表头只在词间换行 | CI（walkthrough 慢测新断言） |
| 3 | 现有 390 px 守护（`convertible-bond.test.tsx:195`、walkthrough k10）不改断言、仍通过 | CI / diff |
| 4 | QA 截图：390 px 英文 MA-39 样例逐年表，四列一屏可见 | `design/tasks/S82-readability-evidence/`（不放 `docs/demo/**`） |
| 5 | QA 截图：FA-41 样例中英两种语言的两张表各一张，该行带“减：” / “Less:” | 同上 |
| 6 | 打包预算全过，首屏 ±0 | Bundle measure run 链接 |
| 7 | `npm run check`、`npm run typecheck`、`node scripts/slot/preflight.mjs --root .` 通过 | CI |

## 冲突域

- 只改：
  - `packages/web/src/defined-benefit-plan/defined-benefit-plan-labels*.ts`；
  - `packages/web/src/convertible-bond/convertible-bond.css`，可能还有 `-labels-en.ts`；
  - 上述两个测试文件，以及 `packages/infra/test/support/textbook-walkthrough-ma39.ts`。
- 与 ①（FAMA-86）、②（FAMA-87）不冲突：两项只加新页面，不碰这两个目录。
- 与 ③ 不冲突，但同一位 A 先后做；③ 合并后 rebase 再开 PR。

## 可读性

- CSS 改动处补一句注释：表头在词间换行，以免 390 px 下横滑（Backlog 36）。
