# S74 ③：FA-36 与外币折算的输入小项（负号、点名字段的阻断理由、字段问题只算一次）

- **来源**：[S74](S74.md) 有序 Backlog ③（D1274），即 [S73 Backlog 11–13](S73.md#s72-末及-s73-期间新增的-backlog-项d1269)（#1102 评审 N1–N3、QA N7）；设计决定 D1280。
- **冲突域**：
  - 改：`packages/web/src/accounting-policy-change/` 与 `packages/web/src/fx-statement-translation/` 下的输入组件、页面组件、表单模块、钩子与中英文案；对应的 `packages/web/test/accounting-policy-change*.tsx`、`fx-statement-translation*.tsx`；`docs/user/ai.md` 两行（`:97`、`:103`）。
  - 不改：`packages/core/**`（字段规则、计算、契约）；`ai-interpret/**`（含 `interpret-button.tsx`）；两页 CSS；`docs/demo/**`；其他页面。
  - 与 S74 其他项：①、②、⑥ 已合并；④ 只改 `theme/shell.css` 与顶栏 GUI 测试，冲突域不相交。
- **基线**：main `87975f5`（#1123 合并后）。
  - 凡描述现有代码的句子，都附 `87975f5` 上核对过的 `path:line`（规则 18）。
  - **开工与 rebase 时在实际 base 上重核**；不符时停下报 PO。
- **PR 正文第一行**（开工前写好）：“任务书：`design/tasks/S74-input-items.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)，含 D1223 ②③④、D1230、D1231、D1253 ①（往返适用，见“真实 Chrome 自查”）。
- **本地测试**：只用 `npm run test:local` 或 `test:changed`。Web Vitest 为 `isolate: false`，不得 `vi.mock` web 模块（改用注入或纯函数测试）。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- **改动性质**：只改两页的 Web 组件、文案与测试。不加迁移，不改契约、计算、✦ 请求与面板逻辑。
- **独立 QA**：**不需要**（S74 ③ 已定：组件测试 + 评审；12 的中英文字由评审逐条对照）。
- **开工顺序**：S74 位 2，② 之后（`S74.md:61`）。先 plan 模式。

## 来由

`87975f5` 上两页（FA-36 会计政策变更、FA-32 外币报表折算）是同一模式，问题也相同：

| Backlog | 现状 | 位置 |
| --- | --- | --- |
| 11 负号 | 带符号金额（FA-36 三个差异，下限 −999,999,999.99；FA-32 本年净利润、期初留存收益、期初折算差额）与无符号字段一样用 `inputMode="decimal"`。iOS 的十进制键盘没有负号，手机上无法输入负数 | `accounting-policy-change-inputs.tsx:91`（下限见 `:43`）；`fx-statement-translation-inputs.tsx:71`（`bounds` 见 `:23`–`:33`） |
| 12 阻断理由 | 无结果时 ✦ 的理由只有泛化的“先修正输入”或“填完全部输入即显示结果。”，不说是哪个字段；FA-36 有 6 个字段、FA-32 有 9 个，用户要逐个找 | `AccountingPolicyChange.tsx:61`–`:69`；`FxStatementTranslation.tsx:61`–`:69`；文案 `accounting-policy-change-labels.ts:43`–`:44`、`-labels-en.ts:38`–`:39`，`fx-statement-translation-labels.ts:41`–`:42`、`-labels-en.ts:37`–`:38` |
| 13 重复计算 | 每次渲染当前表单的字段问题算两次：钩子里 `issuesByField(form)` 调 core 的计算（计算内部先算字段问题，core `accounting-policy-change.ts:29`–`:33`、`fx-statement-translation.ts:28`–`:32`），页面判断“答案是否过期”时 `businessKey(company, state.form)` 又调一次字段规则 | `accounting-policy-change-form.ts:50`–`:51`、`use-accounting-policy-change.ts:24`、`AccountingPolicyChange.tsx:92`；`fx-statement-translation-form.ts:52`–`:54`、`use-fx-statement-translation.ts:23`、`FxStatementTranslation.tsx:91` |

**12 扩到 FA-32**：S74 ③ 原文只写 FA-36（S73 Backlog 12 来自 #1102）。FA-32 的 `blockedReason` 与文案逐字相同（见上表），11、13 本就改两页；只改一页会让两个同类计算器的阻断理由口径不一。本书把 12 扩到两页（D1280 ②），不增冲突域。

## 要求

### 11：带符号金额能输入负号

1. 下限为负的字段改用 `inputMode="text"`（手机弹出完整键盘，含负号）；下限 ≥ 0 的字段保持 `inputMode="decimal"`。
   - FA-36：`earlierDifference`、`priorDifference`、`currentDifference` 为 `text`；`taxRate`、`reserveRate` 为 `decimal`。
   - FA-32：`netProfit`、`openingRetainedEarnings`、`openingTranslationDifference` 为 `text`；其余 6 个为 `decimal`。
2. 是否带符号**由各页已有的下限推出**，不另立一张名单：FA-32 读 `bounds[field][0]` 是否以 `-` 开头；FA-36 用已有的 `isRate`（非税率即带符号，与 `issueText` 的下限同源，`:35`、`:43`）。
3. 不改字段规则：`-0`、前导零、千分位等的接受与否仍由 core 判定；`state.set` 的去空格（`use-accounting-policy-change.ts:30`–`:34`）不变。
4. 不改 `aria-*`、`id` 与 Tab 顺序。

**为什么不用 `decimal` + `pattern` 或自定义负号按钮**：`pattern` 不影响手机键盘；自定义按钮多一个 Tab 停靠点、多一套文案，且其他页面没有先例。`text` 是本仓库已有做法（`bank/bank-reconciliation-inputs.tsx:37` 按字段在 `decimal` 与 `text` 间切换）。

### 12：阻断理由点名第一个字段

规则（两页相同；`pending` 仍最先，有结果仍为 `undefined`）：

| 顺序 | 条件 | 理由（中 / 英） |
| --- | --- | --- |
| 1 | 面板等待中 | 不变：`apc.pending` / `fst.pending` |
| 2 | 有结果 | 不变：无理由 |
| 3 | 有字段被标出（`invalid`、`out_of_range`，即页面已标红的字段；空字段的 `required` 不算） | 新键 `apc.fixField` / `fst.fixField`：`先修正“{field}”。` / `Fix “{field}” first.` |
| 4 | 否则（只有空字段） | 新键 `apc.missingField` / `fst.missingField`：`还缺“{field}”，填完全部输入即显示结果。` / `“{field}” is missing; fill in every input to see the result.` |

表中文案以代码格式给出原文；中英文案的标签引号都用弯引号 `“”`。

1. `{field}` 为该字段的可见标签（`t(\`apc.${field}\`)`、`t(\`fst.${field}\`)`），按 **Tab 顺序**取第一个：FA-36 为 `accountingPolicyChangeFields`（core `accounting-policy-change-fields.ts:11`–`:18`），FA-32 为 `fxStatementTranslationFields`（`fx-statement-translation-fields.ts:9`–`:19`），两者注释均写明即页面 Tab 顺序；开工时对照输入组件的 `groups` 重核。
2. 被标出的字段优先于空字段：先修错，再补空，与现行“有标出即‘先修正输入’”的优先级相同（`AccountingPolicyChange.tsx:68`）。
3. “还缺”而不写“填写”：FA-36 的第一个字段是下拉框（`practicable`），中文“填写”不贴切。
4. 无结果时 core 必返回 `fieldIssues`（无整体规则，`accounting-policy-change.ts:33`、`fx-statement-translation.ts:32`），所以第 3、4 行必能找到字段。**删除** `apc.fixFields`、`apc.incomplete`、`fst.fixFields`、`fst.incomplete` 四个键（中英共 8 行），不保留泛化文案作兜底；类型上用 core 返回的字段问题数组取第一项，不写不可达分支。
5. ✦ 的 `title` 与页面说明逐字相同：两者今天已取同一个 `blocked` 字符串（`AccountingPolicyChange.tsx:112`、`:115`；`FxStatementTranslation.tsx:111`、`:114`），改后保持同源，不各拼一份。
6. 更新 `docs/user/ai.md:97`、`:103` 中引用旧文案的括号，改为新规则的描述（如“说明第一个需修正或尚缺的字段”）。

### 13：每次渲染只算一次字段问题

1. 钩子返回 core 计算给出的**全部**字段问题（含 `required`），例如 `codes: Map<Field, Code>`；页面标出用的 `issues`（不含 `required`）由它派生，含义不变。
2. `businessKey` 改为接收已算好的字段问题（例如 `businessKey(company, input, codes)`），不再自己调 `…FieldIssues(input)`；`Workspace` 对当前表单传钩子里的结果。
3. `answeredKey` 对**已回答的输入**（与当前表单不同）计算一次字段问题是必要的，不属于重复；它只在有答案时算，可保留现写法（自行调字段规则后传入 `businessKey`）。
4. 12 的第一个字段也从同一份字段问题取，不再另算。
5. 改后在 `87975f5` 的意义下，“当前表单的字段规则每次渲染调用 1 次”；评审对照代码核对，PR 正文列出每次渲染的调用点。

## 面板与焦点：改前 / 改后（S74“防止打回”）

本步只改理由的**文字**，不改是否阻断。`interpret-button.tsx:51` 只看 `Boolean(blocked)` 决定关面板，`:67`–`:70` 只看是否为空；理由从一个字段换到另一个字段时，`blocked` 仍非空，不触发关闭或焦点移动。

| 状态 | 改前 | 改后 |
| --- | --- | --- |
| 等待中（pending） | 理由“解读中…”（`apc.pending`）；页面说明不显示；面板保持打开 | 不变 |
| 取消 | 面板关闭，焦点回 ✦（D1273 ⑩）；之后若无结果，理由为泛化文案 | 关闭与焦点不变；理由点名字段 |
| 输入失效（面板开着时） | 面板关闭，焦点留在输入框（D1273 ②）；理由为泛化文案 | 关闭与焦点不变；理由点名字段 |
| 已阻断时换了出错字段 | 理由不变（都是“先修正输入”） | 理由换成新字段；不关面板（已关）、不移焦点 |

## 测试

在既有测试文件中改写或新增，不另建文件（分片权重因此不变）：

| 用例 | 文件 | 断言 |
| --- | --- | --- |
| t1 输入模式 | `accounting-policy-change.test.tsx`、`fx-statement-translation.test.tsx` | 逐字段：带符号字段 `inputMode="text"`，其余 `decimal`（期望值从 core 字段表与下限推出，不手抄名单） |
| t2 点名空字段 | 同上 | 空表单 → 第一个字段（FA-36“累积影响数能否切实可行地确定”，FA-32“资产总计 A”）；依次填好前几个后，理由换成下一个空字段；`title` = 页面说明 |
| t3 点名出错字段 | 同上 | 前面有空字段、后面有错字段时，理由点名**错字段**；两个错字段时点名 Tab 顺序在前者 |
| t4 英文 | 同上 | 英文界面至少一例 `fixField` 与一例 `missingField`，插值为英文标签 |
| t5 既有断言 | 两页的页面测试、`*-state`、`*-races`、`*-loading` 与 `*-support.tsx` | 原来期望 `zh["apc.fixFields"]` / `zh["apc.incomplete"]`（及 `fst`）的 18 行（FA-36 10 行、FA-32 8 行；`git grep -n -E "(apc\|fst)\.(fixFields\|incomplete)" 87975f5 -- packages/web/test`）改为期望具体字段的理由；`expectReblocked`、`expectNoResult` 的默认参数随之去掉或改为必填，不留指向已删键的默认值 |
| t6 businessKey | 两页的表单测试所在文件（无则放页面测试） | 对样例、空表单与含错字段的表单，`businessKey(company, input, codes)`（`codes` 为已算好的字段问题）与改前的 `businessKey(company, input)` 结果逐字相同（改前的值以字面量写进测试，或由 core 字段规则现算后比较） |

- 不用 `vi.mock` 统计调用次数（`isolate: false`）；13 的“只算一次”由代码评审与 PR 正文的调用点清单证明，t6 证明行为不变。
- 新断言须在 base 上失败、在 head 上通过（t1–t4）；PR 正文贴 base 上 t2 的失败信息一次即可。

## 真实 Chrome 自查（D1253 ①）

**窄屏：不适用**（不改布局与 CSS）。

**往返：适用**（理由文字会随输入变化）。两页各一次，中英各一次：
- 空表单 → 逐个填，看 ✦ 的 `title` 与页面说明一起换成下一个缺的字段，最后出结果、理由消失；
- 打开 ✦ → 改坏一个字段 → 面板关闭、理由点名该字段 → 改好 → ✦ 可用；
- DevTools 设备模式（iPhone）下点带符号字段，确认弹出的是含负号的键盘（模拟器能看到 `inputmode`；真机可选）。

结果写进 PR 正文（一句结论 + 必要截图）。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| v1 | 两页带符号字段 `inputMode="text"`、其余 `decimal`，期望由下限推出 | t1 |
| v2 | 无结果时理由点名 Tab 顺序第一个出错字段，无出错字段时点名第一个空字段；中英插值为可见标签 | t2–t4 |
| v3 | ✦ `title` 与页面说明逐字相同；pending 理由与有结果时无理由不变 | t2、既有 `*-races`、`*-loading` |
| v4 | 四个泛化键中英共 8 行删除，`git grep -n -E "(apc\|fst)\.(fixFields\|incomplete)"` 在 head 的 `packages/` 无结果；`docs/user/ai.md:97`、`:103` 已更新 | grep 输出 |
| v5 | 当前表单的字段规则每次渲染只调用 1 次；`businessKey` 结果不变 | t6 + 评审 + PR 调用点清单 |
| v6 | 面板关闭与焦点行为不变（上节改前 / 改后表） | 既有 `*-state`、`*-races` 通过 |
| v7 | bundle：按下节 `budgets` 运行 `Bundle measure`，作业成功 | run 链接 |
| v8 | 请求评审前，最终 head 的 CI（含 preflight）与手动 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| v9 | DoD 逐条勾选；“可读性”量测与 D1253 ① 自查写进 PR 正文；勾选与评审状态一致（D1230） | PR 正文 |
| v10 | 评审对照中英：理由句式两页一致、标签引号一致、英文语法通顺 | 评审结论 |

**独立 QA 不需要的理由**：只改两页的文字、`inputMode` 与内部调用；不改布局、计算与 ✦ 开关；组件测试覆盖全部分支，评审对照中英文字。**给版本管理（Demo）**：v0.49.0 起两页被阻断 ✦ 的 `title` 与页面说明改为点名字段，捕获脚本若断言旧文案须更新。`87975f5` 上 `docs/demo/v0.48.0/scripts/` 的 FA-36 场景 116d 用 `uiBlocked`（`capture/blocked-states.mjs:30`–`:33`）只比对 `title` 与可见说明相等，不比对固定文案，预计无需改脚本；但 116d 截图中的说明文字会变，`capture/labels.mjs:152` 的 `fixFields` 在脚本中未被引用。开窗前静态清扫复核（D1223 ①）。

## 首屏与 bundle

| 项 | 预算 |
| --- | --- |
| 首屏 JS | **±0**（两页均为懒加载路由，`app/lazy-pages.ts:170`、`:176`；文案只在本页 `*-labels*.ts`，不进 `ui/labels.ts`） |
| `src/accounting-policy-change/AccountingPolicyChange.tsx` 路由与 chunk | **≤ +128 B**（新增取首字段的几行与两条插值文案，减去删掉的两条文案；计划阶段实测 +90） |
| `src/fx-statement-translation/FxStatementTranslation.tsx` 路由与 chunk | **≤ +128 B**（同上；计划阶段实测 +110） |
| 其他路由、chunk 与 CSS | ±0 |

本步的 `budgets`（整串原样填入，语法见 `scripts/measure/README.md`）：

```text
--first-screen 0 --route src/accounting-policy-change/AccountingPolicyChange.tsx=+128 --chunk src/accounting-policy-change/AccountingPolicyChange.tsx=+128 --route src/fx-statement-translation/FxStatementTranslation.tsx=+128 --chunk src/fx-statement-translation/FxStatementTranslation.tsx=+128
```

- **计划阶段实测（D1280 ⑤）**：原定 +64 B 放不下。`Bundle measure` 对同一 base 测了四种写法（首屏与其他各项均 ±0）：两个 Map + 分支取理由 +90 / +110（run [50197618538](https://github.com/lingshf/ai-native-erp/actions/runs/50197618538)）；数组 + `find` +115 / +117（[50197945625](https://github.com/lingshf/ai-native-erp/actions/runs/50197945625)）；前者改一行三元 +91 / +113（[50198205062](https://github.com/lingshf/ai-native-erp/actions/runs/50198205062)）；只改文案与 `inputMode` 的下限 +33 / +43（[50198209531](https://github.com/lingshf/ai-native-erp/actions/runs/50198209531)）（FA-36 / FA-32）。TL 裁定两页路由与 chunk 各 ≤ +128 B，按第一种写法实现，目标约 +90 / +110；任一页超过 +128 仍停下报 TL。
- **键名已核对**：`Bundle measure` run [50187090011](https://github.com/lingshf/ai-native-erp/actions/runs/50187090011) 的日志中两页的路由键为 `src/accounting-policy-change/AccountingPolicyChange.tsx` 与 `src/fx-statement-translation/FxStatementTranslation.tsx`，产物为 `AccountingPolicyChange-*.js`、`FxStatementTranslation-*.js`。
- 若两页的文案或表单模块被拆进独立共用 chunk，未列项会报变化：停下报 PO，不自行加键。
- 任何一项超出：停下报 PO 与 TL，不自行放宽。PR 正文附 run 链接、`budgets:` 行与 `RESULT` 行。

## AI 能力在界面上的体现

1. **✦ 为什么不能点，一眼可知**：被阻断的 ✦ 的 `title` 与结果区说明点名“先修正哪个字段”或“还缺哪个字段”，用户不必逐个找；改好那一个字段后理由自动换成下一个，直到 ✦ 可用。
2. **✦ 位置与状态规则不变**：仍在结果区标题旁，被阻断时可聚焦、`aria-disabled`（UI-18 规则）；本步只让理由更具体。
3. **负号可输入**：手机上能填负的差异与净利润，才能得到负值情形的结果与 ✦ 解读——这是两页教学中常见的情形（亏损、追溯调减）。
4. **不涉及**：不改 AI 请求、scope、答案长度（D990）与 claim 文字（规则 31）；“答案已过期”的判定结果不变（v5）。

## 可读性

S74 要求每个开发任务书写明代码可读性要求（TL 裁定）。前 3 条是界面，后 3 条是代码。

1. **理由说人话**：理由句式两页一致，只插入可见标签，不出现字段代码（如 `earlierDifference`）；中英句末标点各按本语言（v2、v10）。
2. **不被截断**：理由与说明同在 `apc-note` / `fst-note` 段落中自然换行；最长的 FA-36 英文标签（“Profit before tax difference, earlier years (new − old)”）在 390 px 下的说明段落不横溢，自查时看一眼。
3. **键盘**：Tab 顺序不变；被阻断的 ✦ 可聚焦，`title` 即理由。
4. **函数与文件长度**：
   - 新增与改动的函数各 ≤ 80 行、嵌套 ≤ 3 层；取第一个字段的逻辑写成一个具名小函数（如 `firstFieldReason`），`blockedReason` 保持 ≤ 15 行。
   - 文件改后：页面组件 ≤ 150 行（今 131、130）；表单模块 ≤ 90 行（今 72、74）；钩子 ≤ 50 行（今 39、34）；输入组件 ≤ 140 行（今 134、114）。超出时停下说明原因，不拆出新文件凑数。
   - PR 列出改动文件中最长的三个函数及其行数。
5. **重复**：
   - 两页各自实现同一规则（两页目录互不导入，D1251、D1271 的页面边界）；**不**为此新建跨页共用模块。每页内“第一个字段”“带符号与否”各只有一处实现。
   - 测试中“填到第 n 个字段”的步骤写成本页 `*-support.tsx` 里的一个辅助函数，不在多个用例内联。
   - PR 正文写明“新增重复 0 处”（两页之间的平行实现按上条约定不计）。
6. **命名**：新键名 `fixField`、`missingField` 用单数，与被删的复数 `fixFields` 区分；新函数与参数名说清含义（如 `codes` 指含 `required` 的全部字段问题，`issues` 仍指页面标出的问题），各带一行文档注释注明 D1280。评审逐条核对。

## 防止打回

- 理由文字不得硬编码字段名，一律经 `t()` 取可见标签。
- 删键后 `expectReblocked`、`expectNoResult` 不得保留指向已删键的默认参数（会在 typecheck 才报错，preflight 与 `npm run typecheck` 都要跑）。
- 不改 `interpret-button.tsx`：若发现理由文字变化会触发关闭或焦点移动，停下报 PO（`87975f5` 上不会，见“面板与焦点”）。
- 带符号判定不得手抄字段名单；新增字段时下限即决定键盘。
- 实测与本书不符（例如 core 字段顺序与 Tab 顺序不同）：停下报 PO。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1280 | S74 ③ FA-36 与外币折算输入小项（S73 Backlog 11–13）：<br>① 下限为负的金额字段用 `inputMode="text"`（手机完整键盘含负号），其余保持 `decimal`；带符号与否由各页既有下限推出，不另立名单；不改字段规则；<br>② 无结果时 ✦ 理由点名 Tab 顺序第一个字段：有标出的错误时 `先修正“{field}”。`（`fixField`），否则 `还缺“{field}”，填完全部输入即显示结果。`（`missingField`）；pending 优先、有结果无理由不变；**扩到 FA-32**，两页口径一致；删除 `apc`/`fst` 的 `fixFields`、`incomplete` 四键，不留兜底；✦ `title` 与页面说明同源；同步 `docs/user/ai.md:97`、`:103`；<br>③ 当前表单的字段问题每次渲染只由 core 计算一次，`businessKey` 改为接收已算好的字段问题，结果不变；`answeredKey` 对已回答输入的那次计算保留；<br>④ 只改理由文字，面板关闭与焦点不变（改前 / 改后表）；<br>⑤ 预算：首屏 ±0；两页路由与 chunk 各 ≤ +128 B（计划阶段实测 +64 B 放不下，TL 裁定），其余 ±0；<br>⑥ 独立 QA 不需要（组件测试 + 评审对照中英）；D1253 ① 往返适用、窄屏不适用；<br>⑦ 其他页面带符号字段的 `inputMode` 不在本步，记入 S74 Backlog 21 | 可用性、可读性 | S74 ③、`S74.md:44`、`:72`；S73 Backlog 11–13；D1110、D1251、D1271、D1273 ②⑩、D1274 |
