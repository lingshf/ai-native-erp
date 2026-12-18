# S74 ①：首屏余量回收（D1276）

- **来源**：[S74](S74.md) 有序 Backlog ①（D1274）；设计决定 D1276。结构照 [NAV-01s](NAV-01s-first-screen-slimming.md)（D1205）。
- **基线**：main `ed74951`（`ed7495136946026d166f4909361d529a79a301bd`）。
  - 凡描述现有代码的句子，都附 `ed74951` 上核对过的 `path:line`（规则 18）。
  - 开工与 rebase 时在实际 base 上重核；不符时停下报 PO。
- **PR 正文第一行**：“任务书：`design/tasks/S74-first-screen-recovery.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)，含 D1223 ②③④、D1230、D1253 ①。
- **本地测试**：只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑。Demo 窗口内不在本地跑任何 Vitest（规则 16）。本地 `vite build` 不受规则 16 限制。
- **改动性质**：只改首屏加载方式。不加迁移，不改契约内容、API、文案键、解读范围与计算。
- **独立 QA**：**需要**（S74 ①），范围见“验收”。
- **开工顺序**：S74 位 1 首项；完成后位 1 接 ④。分两段：**甲段调查**无须等任何裁定；**乙段实施**按 TL 已裁定的口径（D1276 ⑤）（见“路由预算口径”）。

## 来由与目标

- 首屏 **153,550 B**（Bundle measure run [50007424336](https://github.com/lingshf/ai-native-erp/actions/runs/50007424336)，base `88f717f`，`first-screen` 行），硬上限 154,700 B，余量 1,150 B。
- D1076 ④：Sprint 后余量 < 1,024 B 就要瘦身。S74 ⑥ ≤ +100 B、④ ≤ +32 B 后余量只剩约 1,018 B。
- **目标（S74 ①）**：Sprint 末首屏 ≤ **153,416 B**，即 ① 净回收 ≥ **266 B**（153,550 + 32 + 100 − 153,416）。
- **合并条件**：合并 head 实测首屏 F₁ ≤ F₀ − 266（F₀ 为 PR 实际 base 的实测首屏）。达不到时停下报 PO，写明可达上限，不放宽目标。

### 更正 S74 ① 对候选范围的假设

- S74 ① 把“`main.tsx` 引入的 CSS”列为候选。但首屏指标**只计 JS**：入口 `<script src>` 与 `modulepreload` 引用的 `assets/*.js` 及其静态闭包（`scripts/measure/README.md:92–94`）。CSS 文件按 `--chunk assets/index.css` 单列（`:82`）。
- run 50007424336 的首屏原始字节 500,477 正是 `index-*.js` 一个文件（同一日志中 `dist/assets/index-DmSFYbYQ.js 500.47 kB`）；`index.html` 没有 `modulepreload`。
- 所以**改 CSS 回收不了首屏字节**。同理，S74 ④ 的 ≤ +32 B 若只改 `theme/shell.css`，应记在 `--chunk assets/index.css`，不在首屏；④ 的任务书据此写预算。

## 甲段：首屏构成（PO 已在 `ed74951` 上测过，开工时在实际 base 上重跑）

- 脚本：[`S74-first-screen-evidence/first-screen-attr.cjs`](S74-first-screen-evidence/first-screen-attr.cjs)。用 source map 把入口 chunk 的字节归到源模块，并估算“去掉这一组能省多少 gzip-9”。
- 输出：[`first-screen-attr.ed74951.out.txt`](S74-first-screen-evidence/first-screen-attr.ed74951.out.txt)。
- 运行：

  ```powershell
  cd packages/web; npx vite build --sourcemap --outDir $env:TEMP\fs --emptyOutDir; cd ../..
  node design/tasks/S74-first-screen-evidence/first-screen-attr.cjs $env:TEMP\fs
  ```

- 本地构建的入口文件名与 CI 相同（`index-DmSFYbYQ.js`），可作同一构建。“去掉能省”是估算，以 `bundle-measure` 实测为准。

`ed74951` 的前几项（“原始 B”为 UTF-8 字节，`Buffer.byteLength`）。入口原始 500,520 B（485,461 个 UTF-16 字符，差额是中文文案的多字节）；比 CI 的 500,477 B 多 43 B，正是本地 `--sourcemap` 构建追加的 `sourceMappingURL` 注释：

| 组 | 原始 B | 占比 | 去掉能省（gzip-9，估） | 为什么在首屏 |
| --- | ---: | ---: | ---: | --- |
| react-dom | 206,987 | 41.4% | 63,325 | 框架，必需 |
| **zod** | 94,763 | 18.9% | **26,736** | **只因 `health.ts:2` 静态导入 `@erp/core/contracts/shell`**（首屏源模块中唯一的 contracts 文件） |
| `ui/*labels.ts`（11 个文件） | 86,099 | 17.2% | 29,481 | `ui/labels.ts:1–11` 把各业务域文案并进同一 `zh`/`en` 字典 |
| react-router | 38,084 | 7.6% | 13,427 | 路由，必需 |
| @tanstack/query-core | 25,039 | 5.0% | 6,992 | 首屏数据读取 |
| `app/lazy-pages.ts` | 8,707 | 1.7% | 2,109 | 86 处 `lazy(` 懒加载入口 |
| 其余（`react`、`Overview.tsx`、`navigation.ts`、`routes.ts` 等） | 各 < 8,200 | 各 < 1.7% | 各 < 2,400 | 框架与外壳 |

结论：
- **zod 是唯一一项“大、可单独移出、无用户可见代价”的候选**。首屏只用它校验 `/api/v1/health` 的应答（`health.ts:37`、`:43`）。
- 文案字典（≈ 29 KB）更大，但拆分要改所有页面取文案的方式，跨上百个文件，不在本 Sprint。记入 S74 Backlog 18（P2），注明本表数字。
- 其余各项“去掉能省”都 < 2.4 KB，单项凑够 266 B 也要改外壳，代价不比移出 zod 小。

## 乙段：把健康检查的契约改为按需加载（候选 A，PO 推荐）

### 做法

`web/src/health.ts`（`ed74951`，52 行）：

- `:2` 的值导入改为只导入类型：`import type { HealthResponse } from "@erp/core/contracts/shell"`。
- 在 effect 内、`fetch`（`:23`）**之前**发起 `import("@erp/core/contracts/shell")`，使契约 chunk 与健康请求**并行**下载；在第一次用到 `errorSchema`（`:37`）或 `healthSchema`（`:43`）之前 `await`。
- 契约 chunk 加载失败时，状态为 `networkError`（与 `:25` 相同，主页已有“重试”）；不得让 effect 抛出未处理的拒绝而停在 `loading`。
- 组件卸载或重试时（`:46–49`），不得在卸载后 `update`（沿用 `active` 判断）。
- 不改 `core/src/contracts/shell.ts`，不手写第二份校验（契约仍是唯一来源，见“可读性”）。

### PO 原型实测（本地，未提交）

在 `ed74951` 上照上述做法改 `health.ts` 后 `vite build`：

| 产物 | 改前 | 改后 |
| --- | --- | --- |
| 入口 `index-*.js`（Vite 报告的 gzip） | 500.52 kB / 156.54 kB | 403.17 kB / **128.64 kB** |
| 新增懒加载 `shell-*.js` | — | 96.37 kB / 27.37 kB（zod + 契约） |

- 首屏约 **−27.9 KB**，远超 266 B 目标；首屏余量由 1,150 B 变为约 29 KB，D1076 ④ 在可见的将来不再触发。
- 总字节不变：zod 只是从首屏挪到一个懒加载 chunk。

### 用户可见代价：无（QA 核对）

- **首次绘制**：入口少约 28 KB gzip，解析与执行更快。
- **主页“运行状态”卡**：契约与健康请求并行加载，本地服务下两者都是毫秒级；“正在加载”的时长与改前在噪声内（q2）。
- **其他页面**：102 个懒加载入口本来就通过 `master-data-client.ts:2`、`reports-data.ts:10` 等引用 `contracts/shell`。从主页进入时契约 chunk 已被健康检查载入缓存；直接打开深链接时，它与路由 chunk 一起并行下载。

### 路由预算口径（TL 已裁定，D1276 ⑤）

- **背景**：`bundle-measure` 的“路由新增”= 路由静态闭包 − 首屏闭包（`scripts/measure/README.md:95–96`），未列出的路由按 ±0 判定。PO 原型的 manifest 显示，zod 离开首屏后，**116 个懒加载入口中 102 个**的闭包含 `shell-*.js`，各自“路由新增”约 +27 KB，而“首屏 + 路由”合计（`:98–99`）基本不变。逐个传 `--route`/`--chunk` 需要 200 多项，难审也易错。
- **TL 裁定**：采纳候选 A，并由 ① 在 `scripts/measure/` 增加 `--moved-off-first-screen <chunkKey>`：判定路由新增时，把该 chunk 视同首屏的一部分。条件如下，任一不满足即不得合并：
  - **(a) 只移一个 chunk**：被移出的只能是**一个**由所有引用它的路由共用的 chunk（zod + `contracts/shell`），不得拆成多份或在多个路由 chunk 中各带一份副本（PR 附 manifest 中引用它的入口数与 chunk 个数 = 1）。每个路由的“首屏 + 路由”合计 ≤ +64 B；**全部 chunk 字节总和**增长 ≤ +64 B。
  - **(b) 首次渲染不等 zod**：`health.ts` 的动态导入放在 effect 内，不得在模块加载时 `await`、不得用 Suspense 或顶层 `await` 让首屏等它。须证明首屏在 `shell-*.js` 加载完成之前已渲染：组件测试（契约导入挂起不放行时，外壳与主页健康卡的“正在加载”已在 DOM 中），以及 QA q1 的 Network 瀑布截图（入口 JS 执行、首屏绘制早于 `shell-*.js` 完成）。做不到不阻塞时，停下报 PO，改走候选 B。
  - **(c) 白名单**：选项只接受本书白名单中的 chunkKey，**白名单只有一项**：契约 chunk（键名在 ① 首次构建时读出，写进 `scripts/measure/` 的常量与 README，PR 正文写明）。传入其他键时 `bundle-measure` 报错退出（有测试）。扩充白名单须新的 TL 裁定，不得用作绕过预算的通道。
  - **(d) 文档**：`scripts/measure/README.md` 与 D1231 的预算说明同步写入新口径（定义、白名单、(a) 的两条上限），随 ① 同一 PR。
  - **(e) 不是空白支票**：合并后首屏余量变大（约 29 KB），但此后任何首屏增长仍按各任务原有的逐项预算判定（如 ④ ≤ +32 B、⑥ ≤ +100 B），不得以余量充裕为由放宽。

### 候选 B（仅当候选 A 的 (b) 做不到时）

在首屏内削减、不移出模块，例如 `lazy-pages.ts` 32 处 `.then((module) => ({ default: module.X }))` 改为共用小函数。先在本地构建上实测，回收 ≥ 266 B 才实施；不足时停下报 PO。

## 约束

- **行为不变**：主页健康卡的四种状态（加载中、就绪、请求失败、应答无效）与 HTTP 错误文案、重试、中英、红绿、教学模式开关下的首屏视觉不变。
- **测试**：既有断言不改。`App.test.tsx`、`home-insights.test.tsx`、`reports.test.tsx` 中模拟 `/api/v1/health` 的用例改后仍通过。
- **新增测试**（放进既有文件，不新增测试文件）：
  - 契约 chunk 加载失败 → `networkError`，按“重试”后恢复为就绪；
  - 健康应答先到、契约后到时仍得到正确状态。
  - 若测试环境无法模拟动态导入失败，写明理由，由 QA q3 覆盖。
- **其他 chunk**：除 `shell-*.js` 外，其余懒加载 chunk 与路由 ±0（按 D1276 ⑤ 的口径判定）。
- **共享面只追加**：不改 `navigation.ts`、`lazy-pages.ts`、`routes.ts` 与教材目录（⑥ 在这些文件追加一行）。若乙段走候选 B 必须改 `lazy-pages.ts`，与 ⑥ 先合并者为准、后合并者 rebase。
- 不改 API、迁移、✦ 解读范围、文案键与走查。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| s1 | 合并 head 首屏 F₁ ≤ F₀ − 266；PR 正文写 F₀、F₁、回收量，以及按实测 ④、⑥ 用量推得的 Sprint 末首屏 | 最终 head 的 Linux Bundle measure 原始数据（规则 8） |
| s2 | 路由与 chunk 按 D1276 ⑤ 口径通过：每个路由“首屏 + 路由”≤ +64 B，全部 chunk 总和 ≤ +64 B，被移出的 chunk 恰 1 个且白名单只 1 项；`shell-*.js` 的字节写进 PR | 同上 |
| s2b | 首次渲染不等 zod（(b)）：组件测试 + q1 瀑布截图；非白名单键报错的测试；`scripts/measure/README.md` 与 D1231 说明已更新 | 测试、PR 正文 |
| s3 | 甲段表格在实际 base 上重跑，附脚本输出 | PR 正文 |
| s4 | 健康卡四种状态与重试的既有测试原样通过；新增测试覆盖契约加载失败与先后顺序 | 组件测试 |
| s5 | 中英 × 红绿 × 教学模式开 / 关下，1440 px 主页首屏截图与改前一致 | PR 截图 |
| s6 | 最终 head 的 CI（含 preflight）与手动 Full 全绿，或在请求评审时写明仍在跑的项（D1223 ④） | run 链接 |
| s7 | DoD 逐条勾选；可读性量测写进 PR 正文（D1230） | PR 正文 |
| s8 | 独立 QA q1–q4 通过，给出 revision-bound 结论 | QA 报告 |

**QA 范围**（真实 Chrome，中英各一次）：
- **q1**：DevTools Network 中首屏只下载入口 JS，不含 zod；进入主页后 `shell-*.js` 与 `/api/v1/health` 并行；瀑布截图显示首屏绘制早于 `shell-*.js` 加载完成（D1276 ⑤ (b)）。
- **q2**：主页健康卡从加载到就绪的时间，改前改后各测 5 次取中位数，差 ≤ 50 ms。
- **q3**：Network 中阻止 `shell-*.js` → 健康卡显示请求失败与“重试”；解除阻止后按“重试”恢复。
- **q4**：直接打开一个深链接（如 `/#/journals`），页面正常加载与读取（回归）。

**D1253 ①**：
- 往返适用，同 q3 与 q4；
- 窄屏不适用：不改布局与 CSS。

## AI 能力在界面上的体现

本项不新增 ✦。它让已有 ✦ 更快可用：首屏少约 28 KB gzip，页面与其上的 ✦ 更早可交互；首屏余量由 1,150 B 变为约 29 KB，后续计算器（各带 ✦）不再受 D1076 ④ 的余量线阻挡（S74 “每个任务书必须写的两节”对 ① 的要求）。

## 可读性

1. **函数与文件长度**：`useHealth` 改后 ≤ 80 行、嵌套 ≤ 3 层（D940）；`health.ts` ≤ 250 行。若 effect 内异步段过长，把“取契约 + 校验”抽为具名函数。`scripts/measure/` 新增的选项，其函数同样 ≤ 80 行。PR 列出改动文件中最长的三个文件与三个函数及其行数。
2. **重复**：不手写第二份健康或错误校验，契约 `contracts/shell.ts` 仍是唯一来源；新增重复 0 处。
3. **命名**：动态导入的 Promise 用表意的名字（如 `shellContract`），并有一行注释说明为什么延迟加载（引 D1276）。
4. **测量脚本**：PO 的 `first-screen-attr.cjs` 是证据，不进 CI；开发若改进它，同步更新输出文件。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1276 | S74 ① 首屏余量回收：<br>① **目标**：净回收 ≥ 266 B（Sprint 末 ≤ 153,416 B）；达不到停下报 PO；<br>② **口径更正**：首屏只计入口 JS 闭包，CSS 按 `--chunk assets/index.css` 单列，改 CSS 不能回收首屏；S74 ④ 若只改 CSS，其 ≤ +32 B 记在 `assets/index.css`；<br>③ **构成**（`ed74951`，source map 归因）：react-dom 41.4%、zod 18.9%（只因 `health.ts:2`）、文案字典 17.2%（按 UTF-8 字节）；<br>④ **候选 A（PO 推荐）**：健康检查的契约改为与请求并行的动态导入，首屏原型实测约 −27.9 KB，总字节不变，无用户可见代价；契约仍是唯一校验来源；加载失败为 `networkError`；<br>⑤ **TL 裁定（口径）**：102 / 116 个懒加载入口的“路由新增”因此 +约 27 KB；采纳候选 A，`bundle-measure` 加 `--moved-off-first-screen <chunkKey>`，条件：(a) 只移一个共用 chunk、不拆不复制，每个路由“首屏 + 路由”≤ +64 B，全部 chunk 总和 ≤ +64 B；(b) 首次渲染不等 zod，须有测试或瀑布证据，做不到改走候选 B；(c) 只接受白名单（仅契约 chunk 一项）的键，其他键报错，扩充须新裁定；(d) 同步 [`scripts/measure/README.md`](../../scripts/measure/README.md)（原文“D1231”系笔误，TL 更正为只同步该 README）；(e) 余量变大后首屏增长仍按各任务逐项预算；<br>⑥ 候选 B（A 的 (b) 做不到时）：在首屏内削减，实测 ≥ 266 B 才实施；<br>⑦ 文案字典拆分不在本 Sprint，转 Backlog 18（P2）；<br>⑧ 独立 QA 需要（q1–q4） | 性能 | 本文；`S74-first-screen-evidence/`；S74 ①；D1076 ④；D1205；D432；D812；D817 |
