# S74 ④：窄屏长公司名不再挤压语言与主题下拉框

- **来源**：[S74](S74.md) 有序 Backlog ④（D1274），即 [S73 Backlog 15](S73.md#s72-末及-s73-期间新增的-backlog-项d1269)（S73 ④a 发现，非回归）；设计决定 D1279。
- **冲突域**：
  - 改：`packages/web/src/theme/shell.css` 的顶栏规则；`packages/infra/test/http/appbar-layout-gui.slow.test.ts`；`packages/infra/test/support/appbar-fit.ts`。
  - 不改：`app/AppBar.tsx` 与 `companies/app-company-switch.tsx` 的结构（DOM 顺序即 Tab 顺序，不动）；`theme/tokens.css`（`--appbar-h` 只在 `shell.css` 的媒体查询中覆盖）；`ai-interpret/**`；文案；`docs/demo/**`。
  - 与 S74 其他项：② 已合并、③ 不碰外壳、⑥ 已合并，冲突域不相交。
- **基线**：main `a3213c7`（#1120 合并后，首屏 126,264 B）。
  - 凡描述现有代码的句子，都附 `a3213c7` 上核对过的 `path:line`（规则 18）。
  - **开工与 rebase 时在实际 base 上重核**；不符时停下报 PO。
- **PR 正文第一行**（开工前写好）：“任务书：`design/tasks/S74-narrow-appbar-company.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)，含 D1223 ②③④、D1230、D1231（重复选择器按完整选择器统计）、D1253 ①（窄屏适用，见“真实 Chrome 自查”）。
- **本地测试**：只用 `npm run test:local` 或 `test:changed`。GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。本书的量测脚本是独立 Node 脚本，不是 Vitest。
- **改动性质**：只改 CSS 与 GUI 测试。不加迁移，不改契约、文案、计算与 ✦ 行为。
- **独立 QA**：**需要**（顶栏出现在每一页，390 px 改为两行）。范围见“验收”后。
- **开工顺序**：S74 位 1，① 之后（`S74.md:60`）。先 plan 模式。

## 来由

S73 ④a 在 390 px 下只保证了偏好组放得下 44 px 复选框（`theme/shell.css:171`–`:174`），长公司名仍把语言与主题下拉框压到看不出当前值。

`a3213c7` 上的规则链（同一特异度，后者覆盖前者）：

| 位置 | 规则 | 对窄屏的作用 |
| --- | --- | --- |
| `shell.css:156`–`:178` | `@media (max-width: 760px), (pointer: coarse)`：控件 44 px，`.appbar-prefs` 最小宽 `calc(44px + 2 * var(--space-2))` | 偏好组只保证放得下复选框 |
| `shell.css:182`–`:206` | `@media (max-width: 1023px)`：`.appbar-prefs { flex-shrink: 1 }`，`.appbar-pref, .appbar-company select, .appbar-prefs select { min-width: 0 }`（`:189`–`:193`） | 两个偏好下拉框可被压到 0 |
| `shell.css:208`–`:213` | UI-16（D996）：仅 ≥ 761 px 公司名省略号；注释写“≤ 760 px 不变” | ≤ 760 px 公司名硬裁切（`clip`） |
| `shell.css:382`–`:386` | `@media (max-width: 760px)`：顶栏 `gap` 与 `padding` 为 `var(--space-3)` | — |

实测（`a3213c7` 的真实 CSS，Chromium，脚本与输出见 [`S74-narrow-appbar-evidence/`](S74-narrow-appbar-evidence/)；`base` 为现状）：

| 宽度、语言 | 公司下拉框 | 语言下拉框 / max-content | 主题下拉框 / max-content |
| --- | --- | --- | --- |
| 390 zh | 142（clip） | 12 / 76 | 12 / 74 |
| 390 en | 132（clip） | 12 / 76 | 12 / 147 |
| 640 en | 295（clip） | 33 / 76 | 64 / 147 |
| 760 en | 374（clip） | 47 / 76 | 91 / 147 |

现状在 390、639、640、700、760 px × 中英 × 红绿的 20 种组合全部 FAIL（宽文字夹具也是 20 / 20 FAIL）：公司名独占空间，两个偏好下拉框看不出当前值。

### S74 ④ 原验收口径需更正

`S74.md:45` 要求“语言与主题下拉框的当前值 `scrollWidth ≤ clientWidth + 1`”。原生 `<select>` 不报告文字的 scrollWidth，这一断言在现状下也会通过，测不出缺陷（既有 `appbar-fit.ts:72` 的注释已说明，故用探针量文字宽）。本书改用 **max-content 克隆口径**：把下拉框克隆一份、去掉宽度约束（`width: max-content; min-width: 0; max-width: none`）量宽，实际宽 ≥ 克隆宽 − 1 即“当前值完整可见”。克隆随当前选项与字体变化，不写死像素。

### 单行做不到（候选 A 否决）

只让偏好组按自然宽度不收缩（单行）时：390 px 英文顶栏横溢 73 px；中文公司下拉框剩 14 px。390 px 一行放不下“品牌 + ☆ + ✦ + 公司 + 两个完整下拉框 + 复选框”，必须让出一个维度。

### 候选 C：≤ 679 px 两行，680–760 px 一行（采用；断点经 D1281 由 639 / 640 上移）

> **D1281**：CI（Linux 字体）上宽文字英文 640 px 公司只有 114 px（< 120，Full run 50197016358），本机 Windows 为 139 px。两行断点上移到 679 / 680，一行时公司约随视口每 1 px 增 1 px，680 px 约 154 px，余量约 34 px。下文 639 / 640 的量测数字是 D1279 时的证据；规范性要求一律按 679 / 680。

脚本中的候选 C（`measure-appbar.cjs:18`–`:20` 的 `candidate(679)`；`candidate(639)` 即 D1279 的 `C-639` 组）：

```css
@media (max-width: 760px) {
  .appbar-prefs { flex-shrink: 0; }
  .appbar-prefs select { min-width: max-content; }
  .appbar-company select { text-overflow: ellipsis; }
}
@media (max-width: 679px) {
  :root { --appbar-h: 96px; }
  .appbar { flex-wrap: wrap; align-content: center; row-gap: var(--space-2); }
  .appbar-company { flex: 1 1 0; }
  .appbar-prefs { flex-basis: 100%; justify-content: flex-end; }
}
```

结果：20 种组合与宽文字夹具 20 种全部 PASS。PASS 指同时满足：页面宽 ≤ 视口；顶栏高 = `--appbar-h`（≤ 639 px 为 96，≥ 640 px 为 48）；公司下拉框 ≥ 120 px 且 `text-overflow: ellipsis`；两个偏好下拉框宽 ≥ max-content 克隆宽。最紧处：宽文字英文 640 px 公司 139 px；390 px 公司 214 px（第 1 行独占剩余宽度）。

断点取 639 / 640 的理由（D1279）：先试 599 / 600，宽文字英文 600 px 公司只剩 95 px（< 120），故上移；D1281 因 CI 字体再上移到 679 / 680。`row-gap` 取 `var(--space-2)`（8 px）使两行正好 44 + 8 + 44 = 96；取 12 时顶栏 100 px，与 `--appbar-h` 不符。

上面的 CSS 是证据，不是逐字要求：开发可调整写法，只要验收全过、预算不超，并守 TL 的最小规则条件（D1279 ⑥）：
- 不新增重复选择器：公司名省略号**并入** UI-16 规则（去掉 `:209` 的媒体条件），不在 ≤ 760 px 块里再写一次 `.appbar-company select`；
- 只有 `@media (max-width: 679px)` 一个媒体块承载两行布局（`--appbar-h`、`flex-wrap`、`row-gap`、`flex-basis`），不在其他宽度或其他文件复制。

## 要求

1. **≤ 760 px：偏好下拉框不截断**。语言与主题下拉框的宽度 ≥ 当前值的 max-content 宽（v1）；空间不足时由公司下拉框让出，公司名以省略号截断，完整名称仍在 `title` 与可访问名称中（v2）。
2. **≤ 679 px（D1281）：顶栏固定两行**。
   - 第 1 行：品牌、☆、✦、公司（公司占剩余宽度）；第 2 行：偏好组，右对齐。
   - `--appbar-h` 在此宽度改为 96 px，使粘顶侧栏（`shell.css:252`）、✦ 面板（`ai-interpret.css:17`）与 `shell.css:35` 的顶栏最小高度一起跟随；**不得**在别处写死 48 或 96。`a3213c7` 上 `--appbar-h` 的消费者只有这几处与 `shell.css:241`、`:255`，其余粘顶元素是 `top: 0`（相对各自滚动容器），开发开工时重核。
   - 所有页面统一两行，不论是否有公司切换（总览与迁移页没有公司下拉框），使顶栏高度可预期。
3. **680–760 px（D1281）：仍为一行**，公司 ≥ 120 px（含宽文字夹具）。
4. **≥ 761 px 不变**：UI-16 与 D968 规则保持；公司名省略号改为在所有宽度生效，这是对 D996“390 px 行为不变”一句（`shell.css:208` 注释写作“≤ 760 px 不变”，`S45.md:196`）的**取代**（TL 已批准，记入 D1279 ④），不是回归。761–1023 px 英文主题下拉框由 D968 的 64 px 下限截断，属既有设计，本步不改。
5. **粗指针 > 760 px**：`shell.css:156` 的 `(pointer: coarse)` 分支保留，S73 ④a 的最小宽度不删。
6. **Tab 顺序与可访问名称不变**：不改 DOM；两行时视觉顺序仍等于 DOM 顺序（品牌 → ☆ → ✦ → 公司 → 语言 → 主题 → 教学）。
7. **测试替换**：`appbar-fit.ts:100`–`:109` 的 `expectNarrowCompanyUnchanged`（断言 ≤ 760 px 为 `clip`）随 D996 那一句一起取代，改为断言省略号与下列新断言；不保留死代码。

## 测试

在 `appbar-layout-gui.slow.test.ts` 的长公司名用例（`:225`–`:253`）上扩展，不另建文件：

| 用例 | 宽度 × 语言 × 主题 | 断言 |
| --- | --- | --- |
| 既有 | 1024 zh red、1024 en green | 不变（`expectAppbarFits`、`expectAskAiFits`、`expectNamesEllipsized`） |
| 改 | 390 zh red | `expectNoOverflow`（`ai-interpret-layout.ts:77`）；顶栏高 = `--appbar-h` = 96；公司省略号且 `title` 完整；两个偏好下拉框 ≥ max-content 克隆宽 − 1；偏好组顶边 ≥ 公司底边（第 2 行）且右对齐（右边 = 顶栏内容右边 ± 1） |
| 新 | 390 en green、679 en green | 同上 |
| 新 | 680 en green、760 zh red | 一行：顶栏高 = 48；公司 ≥ `COMPANY_MIN`（`ai-interpret-layout.ts:151`）且省略号；两个偏好下拉框 ≥ max-content |
| 新 | 宽文字夹具（`WIDE_TEXT_SPACING`），en 680 与 en 390 | 同对应宽度 |
| 新 | 390 zh：打开 ✦ 面板 | 面板标题与按钮都在 96 px 之下（`expectPanelChrome` 读 `--appbar-h` 判定，`ai-interpret-layout.ts:104`–`:116`），另断言面板顶边 = `--appbar-h`；侧栏粘顶不被顶栏遮住 |

- 把“偏好下拉框不截断”的量法写成 `appbar-fit.ts` 里一个具名函数（如 `expectPrefsUnclipped`），与既有 `expectNamesEllipsized` 的探针并列，不在测试文件内联。
- 新断言须在 base 上失败、在 head 上通过（D968 的惯例）：PR 正文贴 base 上 390 en 的失败信息一次即可。
- 截图沿用既有命名 `appbar-layout-long-<语言>-<宽度>.png`。

## 真实 Chrome 自查（D1253 ①）

**窄屏：适用**。DevTools 设备模式 390、679、680、760 px，中英各一次：
- 长公司名公司（同测试的 `LONG`）选中时，读出两个偏好下拉框的当前值是否完整、公司名是否省略号；
- 390 px 滚动到页底，侧栏与页面标题不被两行顶栏遮住；打开 ✦ 面板，面板顶边在顶栏下方；
- Tab 一圈，焦点顺序与视觉顺序一致。

**往返：不适用**：不改 ✦ 状态与面板开关逻辑。

结果写进 PR 正文（截图 + 一句结论）。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| v1 | 390、679、680、760 px × 中英 × 红绿（测试覆盖“测试”表中的组合，其余由脚本复算），长公司名下语言与主题下拉框宽 ≥ max-content 克隆宽 − 1 | GUI 测试 + 复算脚本输出 |
| v2 | 同上组合，公司下拉框 `text-overflow: ellipsis`，`title` 与可访问名称为完整“代码 · 名称”；680–760 px 公司 ≥ 120 px（含宽文字夹具，D1281） | GUI 测试 |
| v3 | ≤ 679 px（D1281）顶栏两行，高 = `--appbar-h` = 96；≥ 680 px 一行，高 = 48；任何宽度页面不横向溢出 | GUI 测试 |
| v4 | 390 px：✦ 面板顶边 = 96，侧栏粘顶不被遮挡；Tab 顺序不变 | GUI 测试 + 自查 |
| v5 | ≥ 761 px 的既有用例（1024 zh / en、761 宽文字）不改断言且通过 | CI |
| v6 | 复算：在最终 head 上用 `node design/tasks/S74-narrow-appbar-evidence/measure-appbar.cjs`（`CHROME` 指向本机 Chrome）对 head 的 CSS 跑一次，新增 `head`、`head-wide` 两组 40 / 40 PASS；脚本如需加 head 变体，只追加，不改判定 | PR 正文贴输出 |
| v7 | bundle：按下节 `budgets` 运行 `Bundle measure`，作业成功 | run 链接 |
| v8 | 请求评审前，最终 head 的 CI（含 preflight）与手动 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| v9 | DoD 逐条勾选；“可读性”量测与 D1253 ① 自查写进 PR 正文；勾选与评审状态一致（D1230） | PR 正文 |
| v10 | 独立 QA 按 q1–q4 通过，给出 revision-bound 结论 | QA 报告 |

**独立 QA 需要的理由**：顶栏在每一页；≤ 679 px（D1281）改为两行会改变所有页面首屏的可见高度与 Demo 390 px 截图。

**给版本管理（Demo）**：v0.49.0 起，390 px 截图中顶栏由 48 px 变为 96 px 两行（偏好组在第 2 行），页面内容整体下移 48 px，这是 D1279 ② 的**预期变化**，不是回归。版本管理须按新版式更新 390 px 截图并核对捕获脚本中依赖顶栏高度或首屏可见区域的步骤（`S74.md:80`）；680 px 及以上截图不受影响（D1281）。

**QA 范围**（真实 Chrome）：
- **q1**：390 px 中英、红绿：长公司名、短公司名、无公司切换的总览页，各看顶栏两行、偏好值完整、无横溢。
- **q2**：680 与 760 px 中英：一行，公司省略号，偏好值完整。
- **q3**：390 px 打开 ✦ 面板、滚动侧栏与一张长表，顶栏不遮挡内容。
- **q4**：1024 与 1440 px 回归：顶栏与改前一致。

## 首屏与 bundle

| 项 | 预算 |
| --- | --- |
| 首屏 JS | **±0**，基线 126,264 B（只改 CSS；D1276 ②：首屏指标只计 JS） |
| `assets/index.css` | **≤ +96 B**（gzip，**TL 已批准**）。候选 C 独立估算 +66 B（规则去注释压缩后追加到 `tokens/base/components/shell.css` 上的 gzip-9 差）；去掉 `:209` 的媒体条件可再省数字节。D1274 ④ 原写 ≤ +32 B，是在未量测两行方案前的估计，D1279 ⑥ 取代。**PR 正文须报实测增量**；超过 +96 B 停下报 PO 与 TL，不自行放宽 |
| 各路由 JS 与 CSS chunk | ±0 |

本步的 `budgets`（整串原样填入，语法见 `scripts/measure/README.md`）：

```text
--first-screen 0 --chunk assets/index.css=+96
```

- **键名已核对**：`Bundle measure` run [50007424336](https://github.com/lingshf/ai-native-erp/actions/runs/50007424336) 的日志中有 `assets/index.css` 产物（`gh run view 50007424336 --log`）。
- 首屏基线取 ① 合并后：126,264 B（main `a3213c7`）。
- 任何一项超出：停下报 PO 与 TL，不自行放宽。PR 正文附 run 链接、`budgets:` 行与 `RESULT` 行。

## AI 能力在界面上的体现

1. **✦ 在哪里**：顶栏“✦ 问 AI / Ask AI”在所有宽度都在第 1 行，位置相对品牌与 ☆ 不变；本步不改按钮、快捷键与焦点。
2. **面板**：390 px 下 ✦ 面板从 96 px 顶栏下方开始（随 `--appbar-h`），不被顶栏遮住、也不遮住顶栏，用户仍能看到当前公司与语言——AI 解读所依据的上下文一直可见。
3. **语言下拉框值完整**：AI 回答的语言随界面语言；窄屏下用户能看清当前是中文还是英文，再按 ✦。
4. **不涉及**：不改 AI 请求、scope、答案长度（D990）与 claim 文字（规则 31）。

## 可读性

S74 要求每个开发任务书写明代码可读性要求（TL 裁定）。前 4 条是界面，后 3 条是代码。

1. **不截断**：偏好下拉框当前值完整（v1）；公司名截断时有省略号与完整 `title`（v2）。
2. **在视口内**：任何宽度页面不横溢（v3）；390 px 两行顶栏不遮挡侧栏与 ✦ 面板（v4）。
3. **中英、红绿**：v1–v3 覆盖四种组合；本步不写颜色值，只用既有 token。
4. **键盘**：Tab 顺序 = DOM 顺序 = 视觉顺序（v4）；44 px 触控目标保持。
5. **函数与文件长度**：
   - 新增与改动的测试函数各 ≤ 80 行、嵌套 ≤ 3 层（D940 的惯例）；长公司名用例若超 80 行，按宽度段拆成具名辅助函数。
   - `shell.css` 今 446 行，已超 250 行（D968 记“不拆分”）：本步有效行净增 ≤ +20 行，新规则放在 `:182` 紧凑顶栏块之后，紧邻 UI-16 规则，加一行注释指向 D1279。
   - `appbar-fit.ts` 今 110 行、`appbar-layout-gui.slow.test.ts` 今 254 行：改后测试文件不超过 300 行；超过时把新宽度的断言组合抽到 `appbar-fit.ts`。
   - PR 列出改动文件中最长的三个函数及其行数。
6. **重复**：
   - D1231 完整选择器重复：`.appbar-company select` 与 `.appbar-prefs` 在 `shell.css` 已多处出现，新规则只在新的媒体块中出现一次；公司名省略号必须并入既有 UI-16 规则（TL 条件），不新增重复完整选择器。
   - 量 max-content 的代码只在 `appbar-fit.ts` 一处；脚本中的同类代码是证据，不被产品测试引用。
   - PR 正文写明“新增重复 0 处”。
7. **命名**：新测试辅助函数用动词短语说明断言内容（如 `expectPrefsUnclipped`、`expectTwoRowAppbar`），带一行文档注释注明 D1279 与口径；CSS 注释写“D1279：”开头，说明为什么在 679 px 换行（D1281）。评审逐条核对。

## 防止打回

- 不用 `scrollWidth` 判定原生下拉框（见“S74 ④ 原验收口径需更正”）。
- 不在别处写死 48 / 96：所有偏移读 `--appbar-h`。
- 删除 `expectNarrowCompanyUnchanged` 时同步改 `shell.css:208` 的注释（去掉“≤ 760 px 不变”），否则注释与行为矛盾。
- 实测与本书数值不符（例如 CI Linux 字体下 640 px 宽文字公司 < 120）：停下报 PO，不自行改断点。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1279 | S74 ④ 窄屏长公司名（Backlog 15）：<br>① ≤ 760 px 语言与主题下拉框保持 max-content 宽，从不截断；空间由公司下拉框让出，以省略号截断，完整名称在 `title` 与可访问名称；<br>② ≤ 639 px 顶栏固定两行（第 1 行品牌、☆、✦、公司；第 2 行偏好组右对齐），`--appbar-h` 改为 96 px，侧栏、✦ 面板与外壳偏移随之；所有页面一致，不论有无公司切换；<br>③ 640–760 px 一行，公司 ≥ 120 px（含宽文字夹具）；单行方案在 390 px 不可行（横溢 73 px），否决；<br>④ ≥ 761 px 不变，公司名省略号改为所有宽度生效，**取代 D996“390 px 行为不变”一句（即 `shell.css:208` 注释的“≤ 760 px 不变”）**，D996 其余条款不变；`expectNarrowCompanyUnchanged` 随之删除（TL 已批准）；<br>⑤ 更正 S74 ④ 的 `scrollWidth ≤ clientWidth + 1` 口径为 max-content 克隆口径（原生下拉框不报告 scrollWidth）；<br>⑥ 预算：首屏 JS ±0（基线 126,264 B）；`assets/index.css` ≤ +96 B，取代 D1274 ④ 的 +32 B（候选 C 估算 +66 B）。TL 已批准，条件：首屏 JS 对 126,264 B 保持 ±0；PR 报实测 CSS 增量，超 +96 B 停下报告、不放宽；规则最小化——不新增重复选择器，两行布局只在 ≤ 639 px 一个媒体块中；<br>⑦ Tab 顺序与 DOM 不变；<br>⑧ ✦ 始终在第 1 行，面板从顶栏下方开始；<br>⑨ Demo 390 px 截图顶栏变高（48 → 96 px）为预期变化，版本管理据此更新 390 px 截图（见“验收”后的说明）；<br>⑩ 独立 QA 需要（q1–q4）；D1253 ① 窄屏适用、往返不适用 | 界面 | `S74-narrow-appbar-evidence/`；S74 ④、`S74.md:45`、`:73`；S73 Backlog 15；D968、D996、D1076、D1253、D1274、D1276 ② |
| D1281 | S74 ④ 两行顶栏断点上移：取代 D1279 ② ③ 的断点，≤ 679 px 顶栏两行，680–760 px 一行（公司 ≥ 120 px，含宽文字夹具）。理由：CI（Linux 字体）上宽文字英文 640 px 公司只有 114 px（< 120，Full run 50197016358；本机 Windows 139 px）；一行时公司约随视口每 1 px 增 1 px，680 px 约 154 px，余量约 34 px。D1279 其余条款不变（CSS ≤ +96 B、首屏 JS ±0、两行布局只在一个媒体块中）；Demo 截图中 640–679 px 也变为两行 | 界面 | #1125 Full run 50197016358；任务书“防止打回”末条；D1279 |
