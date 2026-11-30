# REFAC-44：拆分业务事件设置页的 `MasterSettings`（不改行为）

- Sprint：S36（[计划](S36.md)）
- 类型：重构（web 页面；业务事件 → 设置 → 服务 / 往来单位主数据）
- 优先级：P2
- 决定：[D688](S36.md#s36-期间决定)。不改行为：DOM、请求、焦点、键盘、Hook 序列、组件边界与 `key`、chunk 归属都不变；`MasterSettings` 拆到 ≤ 80 行，Hook 全部留在 `MasterSettings`，只把渲染区与提交流程抽出。详见“范围与决定”1–8。
- 建议分支：`refac-44-split-master-settings`
- 来源：[S36 任务与验收](S36.md#任务与验收)、② 存量；本任务书不放宽。
- 模板：[REFAC-41](REFAC-41-business-event-editor-split.md)（同目录、同测试文件、同路由 chunk 的页面拆分）。
- 迁移：**不加**。
- 浏览器时段：**不需要申请**。行为等价由 R3、R4 在 jsdom 中证明；R4 与构建在本机运行，D442 时段进行中须停下（[S36 泳道](S36.md#泳道按冲突域)）。
- 数据：只用虚构数据；不读取真实旧账、4173 账套或 `.bak` 文件。

## 为什么是它

- 按 [S30 统一量法](S30.md#s30-统一量法)（D615），`MasterSettings` **175** 行、3 层，是 web 中未拆过、且与 S36 功能任务写入域不相交的超标函数之一（[S36 选题依据](S36.md#选题依据可复现main-5794792)）。
- 职责可分：Hook 与状态、“新建”按钮、主数据列表、编辑表单、提交流程。拆分不需要移动 Hook。

## 现状（main `5794792`）

下文 `file:line` 都按 `5794792`（S35 收尾 [#511](https://github.com/lingshf/ai-native-erp/pull/511) 合并提交）。

- `packages/web/src/business-events/settings.tsx` 共 **239** 行，最后一次改动为 `affb8a3`（REFAC-16，[#334](https://github.com/lingshf/ai-native-erp/pull/334)）。
- **导出**只有 `BusinessSettings`（`:15-63`，49 行、2 层），由 `company-events.tsx:9` 导入、`:34` 渲染。`MasterSettings`（`:64-239`）不导出，只在 `:52-59` 渲染，`key={kind}`。路由 chunk 为 `src/BusinessEvents.tsx`（`App.tsx:56-57` 懒加载）。
- **`MasterSettings` 的 Hook 序列**（`usePage` 在调用处展开；`usePage` 只调 `useInfiniteQuery`，`list.tsx:11-30`）：
  1. `useInfiniteQuery`（`usePage(kind, company.code, businessMastersPageSchema)`，`:77`）
  2. `useQueryClient` `:78`
  3. `useRef`（`form`）`:79`
  4. `useState` ×4（`value`、`busy`、`error`、`saved`）`:80-83`
  5. `useRef`（`working`）、`useRef`（`alive`）`:84-85`
  6. `useEffect`（`alive`，依赖 `[]`）`:87-92`
  7. `useEffect`（`lock(editing || busy)`，依赖 `[editing, busy, lock]`）`:93-96`
  8. `useLayoutEffect`（编辑且不忙时聚焦第一个可用 `input`，依赖 `[editing, busy]`）`:98-101`，“为什么”注释在 `:97`
- **渲染结构**：
  - “新建”按钮 `:104-115`（`disabled={editing || busy}`；点击设空主数据并清 `error`、`saved`）。
  - `PageTable` `:116-144`，每行一个“编辑”按钮 `:129-140`（同样清 `error`、`saved`）。
  - `BusinessError` `:145`；保存成功状态 `:146`（`role="status"`）。
  - 表单 `:147-236`：`onSubmit` `:150-176`（`working` 防重入；`masterRequest` `POST /api/v1/${kind}`；成功则清空、`saved`、`invalidateQueries(["business", company.code, kind])`；失败设 `error`；`finally` 复位 `working` 与 `busy`；都以 `alive.current` 守卫）。
  - `fieldset[disabled=busy]` `:178-234`：`legend`、代码（`revision > 0` 时禁用）、名称（`maxLength={80}`）、组、启用勾选、`DimensionFields`（键为 `dimensionKeys` 与已有键去重，`:217`）、保存、取消。
- **重复**：
  - “设值并清 `error`、`saved`”两处（`:109-111`、`:134-136`），取消处只清 `error`（`:228-229`）。
  - `<label>{t(...)}<input … onChange={(e) => setValue({ ...value, x: … })} /></label>` 四处（`:180-214`），属性各不相同。
- **产品代码中的随机值与时间**：`settings.tsx` 与 `list.tsx` 中没有 `randomUUID`、`Math.random`、`Date.now`、`new Date(`（`git grep` 无输出）。
- **测试**：`packages/web/test/business-events.test.tsx`（736 行）；主数据设置的用例在 `:291`（起始 `#/events`，`:292`）。`use-posting-rule-editor.ts:37` 的注释提到 MasterSettings，不改。
- **新文件名**：`git ls-files packages/web/src/business-events | grep master-settings` 在 `5794792` 上无输出。

## 范围与决定

1. **只拆不改**：不改 DOM（元素、属性及其顺序、`className`、文本键）、请求、焦点、键盘、文案与样式；不修缺陷。发现疑似缺陷时在 PR 正文记录并报协调者，另开 Backlog。
2. **Hook 序列不变**：上面 1–8 的 Hook 调用顺序、参数与依赖源文本都不变，全部留在 `MasterSettings`（R5a）。不得把 Hook 挪进新组件，也不得包成自定义 Hook。
3. **组件边界不变**：`BusinessSettings` 仍以 `key={kind}` 渲染 `MasterSettings`，props 不变（`:52-59` 无 diff）。新抽出的组件是无 Hook、无状态的函数组件，不加 `memo`、不加 `key`。
4. **建议拆法**（不强制）：
   - `MasterList`：`:116-144` 的 `PageTable` 元素，props 为 `page`、`t`、`kind`、`disabled`、`onEdit`；
   - `MasterForm`：`:148-235` 的 `form` 元素，`ref`、`onSubmit` 由 `MasterSettings` 传入，字段与按钮原样；
   - 提交流程：`:151-175` 搬成模块级的普通函数（例如 `submitMaster`），以参数接收 `kind`、`company`、`value`、`client`、`working`、`alive` 与各个 setter；它不是 Hook，函数体原文搬移。
   按 S30 统一量法，具名内层函数的行计入外层，所以把提交流程改成 `MasterSettings` 里的具名函数不能减少行数。
5. **重复抽取**：两处“设值并清 `error`、`saved`”可以抽成 `MasterSettings` 内的一个闭包，也可以不抽（只有两处，④ 不强制），PR 正文写明理由。四处 `label` 的输入属性各不相同，不强制抽。
6. **签名不变**：`BusinessSettings` 的导出名与 props 不变；`company-events.tsx` 无 diff。
7. **文件布局**：`settings.tsx` 保留 `BusinessSettings` 与 `MasterSettings`；新文件为同目录 `master-settings-*.tsx`（[S36 泳道](S36.md#泳道按冲突域) C）。新文件不从 `./settings.tsx` 导入运行时值；新文件之间单向无环（R5d）。
8. **不改的路径**：`business-events/` 下其余文件、`packages/web/src/**` 其余文件、`packages/web/test/**`、`packages/core/**`、`packages/infra/**`、`docs/**`、CSS、`scripts/test-shard-weights.json`。

## 冲突域

写入域：`packages/web/src/business-events/settings.tsx` 与同目录新增 `master-settings-*.tsx`。与 REFAC-45（`TradePeriodAdmission.tsx`）、INV-B 与各设计任务都不相交，可以并行。

## 验收

### base 失败、head 通过

量法用 [S30 统一量法](S30.md#s30-统一量法)（命令见“可读性”）；base 为最终送审 head 的实际合并基（当前 `5794792`）。

| 编号 | 检查 | base `5794792` | head 要求 |
| --- | --- | --- | --- |
| R6a | 函数长度（不计空行与纯注释行，外层含内层） | `MasterSettings` **175**（失败） | `MasterSettings` ≤ 80；`settings.tsx` 与新文件中每个函数 ≤ 80 |
| R6b | 嵌套深度 | `MasterSettings` 3、`BusinessSettings` 2（已满足） | 每个函数 ≤ 3（保持） |
| R6c | 文件行数（`(Get-Content <file>).Count`） | `settings.tsx` **239** | `settings.tsx` ≤ **150**；新文件各 ≤ **150** |

上表 head 要求都是**硬上限**，由设计角色按决定 4 估定（`MasterSettings` 拆后约 60 行），未经试拆实测。实测超出即停下，报设计角色与协调者；不得自行放宽，也不得为凑数字机械拆分。是否调整由 TL 决定，并记入 PR。

### 两侧都须成立的不变量

- **R1 范围**：`git diff --name-only <base>...<head>` 只含 `settings.tsx` 与同目录新增的 `master-settings-*.tsx`；决定 8 所列路径 diff 为空。不加迁移。
- **R2 导出不变**：用 `@babel/parser`（插件 `typescript`、`jsx`）解析，`settings.tsx` 的导出名集合两侧都为 `["BusinessSettings"]`，签名源文本相同（只归一空白）；`company-events.tsx` 无 diff。`npm run typecheck`、`npm run check` 通过。
- **R3 既有测试原样通过**：`npx vitest run --project web` 全部通过；测试文件 diff 为空。PR 正文附汇总行原文，base 与 head 各一次。
- **R4 DOM、请求、焦点、键盘等价**（送审证据；驱动不提交，不加常驻 CI 用例）：
  - **驱动**：临时 jsdom 脚本（`web` 项目），在 base 与 head 上按同一序列操作；渲染 `App`，起始 `#/events`，进入“设置”；`HTMLDialogElement` 桩同 `business-events.test.tsx:19-40`。`fetch` 桩返回固定夹具：`services` 首页 2 行并带 `nextCursor`、第二页 1 行；`parties` 1 行；`POST /api/v1/services` 可返回成功、挂起或 409 `CONFLICT` 信封。
  - **记录、每步采样与夹具确定性**：同 [REFAC-41 R4](REFAC-41-business-event-editor-split.md#两侧都须成立的不变量)（委托包装、确定性编码、焦点记录桩、`fieldset` 的 `disabled`、`console.error`；夹具不出现随机值与当前时间，冻结 `Date`，不借用带随机默认值的 helper，夹具 SHA-256 两次独立重建相同，不满足不送审）。本页产品代码没有 `randomUUID`，不需要计数器替换。
  - **判定**：base 与 head 逐步、逐项、逐字节相同，并且**直接断言**下列期望值。预期值由设计角色从 `5794792` 源码推出，**未用驱动在 base 上实测**；开发须先在 base 上跑通，任一条不成立即停下报协调者与设计角色，不得改断言迁就，也不得改产品代码。语言 zh，公司 `DEFAULT`。
    1. **列表与分页**：进入“设置”默认为“服务”：1 次 `GET /api/v1/services?company=DEFAULT&limit=100`；表格 2 行；点“加载更多”追加 `&cursor=<值>` 请求，表格 3 行。切到“往来单位”：1 次 `GET /api/v1/parties?company=DEFAULT&limit=100`，`MasterSettings` 重新挂载（`key={kind}`）。
    2. **新建**：点“新建”：表单出现，焦点记录最后一项为代码输入（`:98-101`）；“新建”、各行“编辑”与三个类别按钮都为 `disabled`（`:107`、`:132`、`BusinessSettings` 的 `:42`）。
    3. **保存成功**：填齐后提交：1 次 `POST /api/v1/services`，请求体为 `{ company: "DEFAULT", value }`；挂起期间 `fieldset` 为 `disabled`，再次提交不新增请求（`working`，`:152`）；成功后表单卸载，出现 `role="status"` 的“已保存”，并重新请求列表首页（`invalidateQueries`，`:165`）。
    4. **保存失败**：409 时出现 `BusinessError`，表单保留，`fieldset` 恢复可用，焦点记录新增一项且为代码输入（`busy` 结束、仍在编辑，`:97-101`）。
    5. **编辑**：点某行“编辑”：代码输入为 `disabled`（`revision > 0`，`:184`），焦点落在名称输入；之前的“已保存”消失（`:136`）。
    6. **取消**：点“取消”：表单卸载，`error` 清除；“已保存”的显示与否两侧相同。
    7. **键盘**：Tab 顺序（按 DOM 顺序列出可聚焦元素）在列表态与编辑态两侧相同；提交按钮为 `type="submit"`、取消为 `type="button"`（`:221`、`:225`）。jsdom 不实现输入框内按 Enter 的隐式提交，本任务不断言它。
    驱动另跑一遍 en、教学模式开与关各一遍，只比两侧相同。
  - **PR 正文附**：驱动全文与步骤清单；两侧输出的 SHA-256 与比较结果；直接断言 2、3、4 的逐步输出原文；驱动原件的字节 SHA-256（规则同 REFAC-41）。
- **R5 结构规则**（静态）：
  - **R5a Hook 序列**：PR 正文列出 base 与 head 中 `MasterSettings` 与 `BusinessSettings` 的 Hook 调用序列（`usePage` 在调用处展开），附参数与依赖源文本（只归一空白）。两侧逐行相同；base 一侧须与“现状”一致（`MasterSettings` 12 项，`BusinessSettings` 3 项：`useState`、`useState`、`useEffect`）。没有豁免。
  - **R5b 新组件无 Hook**：新组件与 `submitMaster` 一类的模块级函数中没有任何 `use*` 调用；附 Babel AST 检查脚本输出。
  - **R5c 原文搬移**：下列各项两侧逐字比较，只归一缩进；决定 4 把 `submit.preventDefault()` 之后的流程搬进模块级函数时，搬移的语句逐字不变，变量引用改为参数且参数保持原名：
    - `onSubmit` 回调体（`:151-175`）；
    - 每个输入元素与 `DimensionFields` 的全部属性（含 `onChange`、`change` 回调原文，`:182-219`）；
    - “新建”与“编辑”按钮的 `disabled` 与 `onClick`（`:107-112`、`:132-137`），取消按钮的 `onClick`（`:227-230`）；
    - `PageTable` 的全部 props（`:117-143`）；
    - 显示条件 `error !== undefined`、`saved`、`value`（`:145-147`）。
  - **R5d 依赖方向**：新文件不从 `./settings.tsx` 导入运行时值；新文件之间单向无环；附导入图。
- **R6 尺寸**：见上表；PR 正文列出超过 60 行的函数，附行数与最深层数（base 与 head 两列）。
- **R7 打包字节**：用 `scripts/measure/bundle-measure.mjs`（写明脚本所在提交 SHA；`5794792` 上该文件最后一次改动为 `6156759`），base 取最终送审 head 的实际合并基，合并基变了就重测。预算（未列出项为 ±0；预期增长按 [PROC-11](S36.md#proc-11-模板条款) 写明估算方法）：

  | 项 | manifest 键 | 上限 | 依据 |
  | --- | --- | --- | --- |
  | 首屏 | — | **±0**（D454，`--d454`） | 改动文件不在首屏闭包 |
  | 业务事件页路由 | `src/BusinessEvents.tsx` | ≤ **+400 B**（硬上限） | 估定，见下 |
  | 业务事件页入口 chunk | `src/BusinessEvents.tsx` | ≤ **+400 B** | 同上 |
  | CSS 与其他路由、共用 chunk | 全部 | ±0 | 不改 CSS，只导入 |

  命令参数：`--route src/BusinessEvents.tsx=+400 --chunk src/BusinessEvents.tsx=+400 --d454`。估算：REFAC-28 拆 263 行实测 +450 B（gzip，[REFAC-41 R7](REFAC-41-business-event-editor-split.md#两侧都须成立的不变量)），按行数比例本任务约 +300 B，取 +400 B；未做试改构建。出现 base 没有的新 chunk、或超出上限，即停下报设计角色与协调者；不得自行放宽，也不得为压字节改变拆分结构或行为。
- **R8 质量门**：R8a 合并前 `npm run typecheck`、`npm run check`、CI-02 预检通过，PR CI 绿；R8b 合并后第一次覆盖该合并提交的 main Full 须绿，失败报协调者，按 D456 暂停后续合并。
- **R9 可读性一节**：PR 正文按下文“可读性”逐项给出改前 / 改后数据。

### 测试命令

```powershell
npx vitest run --project web packages/web/test/business-events.test.tsx
npx vitest run --project web
npm run typecheck; npm run check
node scripts/measure/bundle-measure.mjs --base <合并基全 SHA> --head <head 全 SHA> --work <新目录> --route src/BusinessEvents.tsx=+400 --chunk src/BusinessEvents.tsx=+400 --d454
```

全量 web 测试有失败时，逐个列出失败文件与用例，并附 `npx vitest run --project web --no-file-parallelism <失败文件…>` 的串行重跑原文；串行仍失败的按真实失败处理。

## 性能考虑

- 渲染次数不变：组件边界与 `key` 不变，不加 `memo`，Hook 与依赖不变（决定 2、3）。新组件只多一层函数调用。
- 请求次数与时机不变（R4 断言 1、3）。
- 不跑 Bench。打包变化由 R7 约束。

## 可读性

按[路线图 §5 完成定义](../roadmap.md#5-团队流程) ①–⑥。PR 正文“可读性”一节按下表逐项给出**改前 / 改后**数据。

| 维度 | 要求 | 改前（`5794792`，设计角色实测） | PR 正文改后须列 |
| --- | --- | --- | --- |
| 函数长度（②） | `settings.tsx` 与新文件每个函数 ≤ 80 | `MasterSettings` 175、`BusinessSettings` 49 | 量法对 `settings.tsx` 与全部新文件的**完整输出**；超过 60 行的逐个列行数 |
| 嵌套深度（②） | 每个函数 ≤ 3 | `MasterSettings` 3、`BusinessSettings` 2 | 同一输出第 2 列；超过 2 层的逐个说明 |
| 文件长度（③） | `settings.tsx` ≤ 150；新文件各 ≤ 150 | `settings.tsx` 239；`master-settings-*.tsx` 不存在 | `git diff --numstat <base> <head>` 与拆后行数 |
| 重复（④） | 第三次出现即抽取 | “设值并清 `error`、`saved`”2 处；`label` 输入 4 处（属性各异） | 两类各写明抽或不抽及理由 |
| 命名（①） | 新组件、新函数、新文件名表达业务含义；不用 `step1`、`part2`、`helper`、`utils` | — | 新增名称清单，每个一句职责；附 `git diff --name-only <base>...<head> \| grep -i -E "step[0-9]\|part[0-9]\|helper\|util"` 输出（预期为空） |

### 量法

用 [S30 统一量法](S30.md#s30-统一量法) 的 `s30-measure.cjs`，脚本原文以 S30.md 该节为准。在仓库根目录运行：

```powershell
node <保存位置>\s30-measure.cjs 5794792 packages/web/src/business-events/settings.tsx
node <保存位置>\s30-measure.cjs <head> packages/web/src/business-events/settings.tsx @(git diff --name-only --diff-filter=A <base> <head> -- packages/web/src/business-events)
```

base 完整输出（`行数 / 层数 / 范围 / 名称`）：

```text
49   2  :15-63    BusinessSettings
175  3  :64-239   MasterSettings
```

开发在 base 上重跑的输出与上表不符时，先停下报告。

### 其余各条

- **②**：拆后 `MasterSettings` 只做“Hook → 新建按钮 → 列表 → 错误与状态 → 表单”。
- **⑤**：`maxLength={80}` 原样保留，不新增未命名数字。
- **⑥**：`:97` 的“为什么”注释随 `useLayoutEffect` 留在原处；不新增注释，除非拆分需要说明“为什么”。不留调试输出。
- **测试耗时**：PR 正文附 `business-events.test.tsx` 在 base 与 head 上的耗时（vitest 汇总行原文）；两侧差异 > 20% 时说明原因。

## 用户可见变化

- 无。服务与往来单位的列表、分页、新建、编辑、保存、失败重聚焦、取消、中英文与教学提示都不变（R3、R4）。

## 证据要求

- **原始输出固定**：R3 汇总行、R4 两侧输出、夹具两次重建输出、R5 抽取输出、R6 量法输出、R7 测量输出的原文，固定到带修订号的链接，PR 正文给出链接与该文件的 SHA-256。
- **分支清单**：PR 正文附 base 上 `MasterSettings` 的条件分支清单及枚举命令 `git grep -n -e "&&" -e "?" -e "if (" 5794792 -- packages/web/src/business-events/settings.tsx`，并把 R4 直接断言逐一对到分支：`editing || busy`（`:94`、`:107`、`:132`，断言 2、3）；`editing && !busy`（`:99`，断言 2、4、5）；`working.current`（`:152`，断言 3）；`alive.current`（`:162`、`:169`、`:174`，没有卸载中途返回的断言时写明原因）；`revision > 0`（`:184`，断言 5）；`item.active`（`:126`，断言 1）；显示条件（`:145-147`，断言 3、4、6）。
- **QA 留证**：QA 在 base、head 两侧实跑 R3 与 R4，并独立重建夹具后，在开发 PR 下发评论（PASS / FAIL、所跑命令、用例数、夹具哈希、对比结果）；时点为评审批准后、合并前；未发不合并。
- **可行性**：设计角色在 `5794792` 上实测了 R6 的 base 数字；R4 直接断言与 R7 base 字节**未实测**，开发先在 base 上跑，不成立或缺数时先停下报告。

## 合并后项

- QA 结论（PR 评论链接）。
- Product/Design 在合并提交上用 S30 统一量法复测 `settings.tsx` 与新文件，确认 main Full 结果，结论以评论发在开发 PR，并更新 [README 的 S36 一节](README.md)。

## 设计自查

- [x] 冲突域与 REFAC-45、INV-B、各设计任务逐文件不相交；不改 `company-events.tsx`、测试文件、CSS、`docs/` 与分片权重。
- [x] R6a 有 base 实测值（base 失败）；R6b base 已满足，要求保持；`settings.tsx` ≤ 150 与 R7 +400 B 为估定硬上限，未试拆、未实测 base 字节，超出即停下由 TL 决定。
- [x] Hook 序列 base 一侧逐项列出（12 + 3）；Hook 全部留在 `MasterSettings`；新组件与模块级函数无 Hook。
- [x] 焦点与键盘：新建、编辑与保存失败后的聚焦、按钮类型与 Tab 顺序都有断言，注明未实测；jsdom 不支持的隐式提交不断言。
- [x] R4 的记录与夹具确定性引用 REFAC-41，本页无产品代码随机值。
- [x] 可读性五项都有要求、改前数据（S30 统一量法完整输出）与改后须列；无用户可见变化。
- [x] 不加迁移，不碰 `scripts/`。
