# S76 ⑥：公司页 CSS 重复选择器（Backlog 17）

- **来源**：[S74](S74.md) Backlog 17（`S74.md:99`，D1277 ③）。S74 ② 当时规定“不改公司页 CSS”，3 处重复留到“公司页下次改样式时顺带”。S76 的 D1297 ③ 定为“不排”。两个开发位空出、可开工的项已排完，PO 提议本 Sprint 排入，作为小项（**D1307**，TL 已批准）。
- **冲突域**：
  - 改：只改 `packages/web/src/companies/companies.css`，一个文件。
  - 不改：任何 TS/TSX、测试文件、`scripts/test-shard-weights.json`、`docs/demo/**`。
  - 与 S76 其他项：③ Backlog 26（[任务书](S76-affected-tests-timeout.md)）只改 `scripts/ci.ts`、`ci.yml`、`ci.test.ts`；⑦ Backlog 29（[任务书](S76-shard-weights-recalibration.md)）只改权重文件；② FA-37 已合并（#1160，`4817efd`），没有改 `companies.css`。文件不相交，可以并行。
- **基线**：main `4817efd`。下文 `path:line` 在 `03852f8` 上核对；`03852f8..4817efd` 没有改 `companies.css`（`git --no-pager diff --stat 03852f8 4817efd -- packages/web/src/companies/companies.css` 输出为空），所以行号在 `4817efd` 上同样成立。**开工与 rebase 时在实际 base 上重核**，不符时停下报 PO（规则 18）。
- **PR 正文第一行**：“任务书：`design/tasks/S76-companies-css-duplicates.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39、[S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)，以及 S76“防止打回”的两条新规（验收命令先在基线上跑、字节预算先做原型实测，都已由 PO 做完，见下文）。
- **本地测试**：只用 `npm run test:local` 或 `test:changed`。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- **独立 QA**：**不需要**。界面没有可见变化，证据见“验收”。
- **开工顺序**：S76 位 ⑥，小项。先进 plan 模式。

## 来由

`companies.css` 中有 3 个完整选择器各出现两次：一次在“分组规则”里，一次在单独的规则里。

| 选择器 | 分组规则 | 单独规则 |
| --- | --- | --- |
| `.companies .textbook-table th[scope="row"]` | `:36`–`:40`（与 `td` 同组：`vertical-align: top; white-space: normal`） | `:41`–`:45`（`min-width: 11rem; text-align: start; font-weight: normal`） |
| `.companies .textbook-table .badge` | `:62`–`:66`（与 `.btn` 同组：`white-space: normal; overflow-wrap: normal`） | `:67`–`:70`（`min-width: 7rem; border-radius: var(--radius-lg)`） |
| `.companies .textbook-table td:last-child > .btn` | `:62`–`:66`（同上） | `:71`–`:73`（`min-width: 10rem`） |

读者要看两处才能知道一个元素的全部样式。两处注释（`:34`–`:35` UI-21 前的换行说明、`:60`–`:61` UI-21 D1267 说明）解释的是“为什么换行”，与重复无关，**保留**。

## 要求

1. 每个完整选择器只出现在一条规则里。把分组规则拆开，并入单独的规则：
   - `.companies .textbook-table th[scope="row"]`：`vertical-align: top; white-space: normal; min-width: 11rem; text-align: start; font-weight: normal;`
   - `.companies .textbook-table td`：`vertical-align: top; white-space: normal;`
   - `.companies .textbook-table .badge`：`white-space: normal; overflow-wrap: normal; min-width: 7rem; border-radius: var(--radius-lg);`
   - `.companies .textbook-table td:last-child > .btn`：`white-space: normal; overflow-wrap: normal; min-width: 10rem;`
2. 声明的值逐字不变，不增不减。两处注释保留，分别放在拆开后的第一条规则前。
3. 层叠不变：这几条规则彼此相邻，针对的元素各不相同（`th` 与 `td`，`.badge` 与 `.btn`），特异性也不变；文件中其他规则与这些选择器的先后关系不变。
4. 文件其他部分不动。

## 测试

- **不新增测试**。界面没有可见变化，现有测试就是回归：
  - `packages/infra/test/http/companies-textbook-gui.slow.test.ts:272`（UI-21：1440 px 打开 AI 面板时，宿主与 ✦ 列仍在屏内；390 px 横向滚动）；
  - `packages/infra/test/http/scroll-padding-gui.slow.test.ts:75`。
- 只改 CSS 时，PR CI 的 `--changed` 多半选不到这两个 GUI slow 测试，所以证据要用 head 上的 Full（见验收 3）。

## 基线命令（PO 已在基线上跑）

```
git --no-pager grep -c -F -e 'textbook-table th[scope="row"]' -e "textbook-table .badge" -e "textbook-table td:last-child > .btn" -- packages/web/src/companies/companies.css
```

- 基线 `4817efd`：`packages/web/src/companies/companies.css:6`（3 个选择器各 2 次）。
- 改后应为 `:3`。

## 验收

1. 上面的基线命令输出 `:3`。`git --no-pager diff --stat` 只列出 `companies.css` 一个文件。
2. 字节（原型实测，见下节）：首屏 ±0；`--chunk assets/Companies.css=+0` 通过（即不增）；其他路由与 chunk ±0。PR 正文附 `bundle-compare` 的输出。
3. 用 `workflow_dispatch` 在 PR head 上跑一次 Full（`ref` 填 head），并核对日志里的 “Tested commit `<head>`” 行；验收 `companies-textbook-gui` 与 `scroll-padding-gui` 都通过。PR 正文附 run 链接。
4. PR CI 绿。
5. **用户可见变化**：无。

## 首屏与 bundle

PO 已在 `03852f8` 上按要求 1 做原型，构建后比较（原型已还原）：

- 命令：`npm run build --workspace @erp/web -- --manifest`（base 与 head 各一次，dist 另存），再运行 `node scripts/measure/bundle-compare.mjs <base-dist> <head-dist> --chunk assets/Companies.css=+0`。
- 结果：**PASS**。首屏 ±0；`assets/Companies.css` 原始 1,555 → 1,512 B，masked gzip-9 532 → 526 B（−6）；其他路由与 chunk ±0。
- 源文件 3,406 → 3,369 B。
- 不带 `--chunk` 时比较会 FAIL：工具把未列出的 chunk 当作精确 ±0，变小也算违反（[scripts/measure/README.md](../../scripts/measure/README.md)）。路由键 `src/companies/Companies.tsx` 本身不变，不需要 `--route`。
- **预算**：首屏 ±0；`assets/Companies.css` ≤ +0；其他 ±0。

## AI 能力在界面上的体现

不适用：只合并 CSS 规则，公司页的 ✦ 列与阻断理由（D1277 ①）不变。验收 3 中的 UI-21 测试同时覆盖 ✦ 列在 1440 px 打开面板时仍在屏内。

## 可读性

- 每个选择器只在一处定义，读一条规则就能知道一个元素的全部样式。
- 注释保留，解释“为什么换行”；不新增注释。
- 验收方式：基线命令 6 → 3。

## 防止打回

- 声明值逐字照搬，不顺手改值、改单位或改顺序以外的东西。
- 不要只看 PR CI：它多半不跑这两个 GUI 测试，必须附 head 上的 Full。
- bundle 比较带上 `--chunk assets/Companies.css=+0`，否则变小也会 FAIL。

## 决定

| 号 | 决定 |
| --- | --- |
| D1307 | S76 ⑥ 公司页 CSS 重复选择器（Backlog 17）：① PO 提议本 Sprint 排入，**改变 D1297 ③ 的“不排”**，TL 已批准。理由：两个开发位空出，可开工的项已排完；本项只改一个文件，与 ③、⑦ 不相交；② 做法：拆开两条分组规则，每个完整选择器只留一条规则，声明值逐字不变，注释保留；③ 预算按原型实测：首屏 ±0，`assets/Companies.css` ≤ +0（实测 −6 B），其他 ±0；④ 证据：基线命令 6 → 3，head 上 Full 的公司页 GUI 测试通过；不新增测试、不改权重、不需要独立 QA。 |
