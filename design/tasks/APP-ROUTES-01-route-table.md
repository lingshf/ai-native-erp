# APP-ROUTES-01 `App.tsx` 路由块重构（S45）

- Sprint：[S45](S45.md) 第 1 项（D987、D988）。设计见 D991，首屏预算见 D997。
- 基线：main `6368215`。打包基线：Linux bundle-measure run [47872011211](https://github.com/lingshf/ai-native-erp/actions/runs/47872011211)，首屏 153,237 B（masked gzip-9）。
- 依赖：无。FAMA-24、FAMA-25 与 UI-16（若改应用栏标记）在本项合并后再合并。不加迁移。

## 来由

`web/src/App.tsx` 在 main 上 807 行，远超 D940 的 250 行上限；`Workspace` 一个函数约 540 行。每个新页面都要在三处手写追加：懒加载声明（第 21–122 行）、侧栏导航（第 270–340 行）、`<Route>` 加 `Suspense` 包裹（第 360–676 行）。并行开发的页面项因此反复在同一文件冲突（D976 候选）。S45 的 FAMA-24、FAMA-25 都要加页面，先做本项。

## 现状（main `6368215`）

- `App`（第 124 行）只建 `QueryClient` 与 `HashRouter`。
- `Workspace`（第 151–692 行）：读路径与 `company`、`epoch` 重挂载、偏好读写；跳转链接与应用栏标记（第 199–262 行）；侧栏七个分组（总览、主数据、记账、贸易、总账、报表、管理会计），用 `NavLink` 与 `keep` 查询串；正文 `Routes key={epoch}`，绝大多数路由是同一种 `Suspense fallback={<p role="status">{t("master.loading")}</p>}` 包裹，各页收到的 props 不完全相同（`preferences`、`language`、`onSwitch` 等）。
- 特殊路由：`/`（总览，同步组件）、`/reports`、`/reports/*`（快照报表，查询串另行处理）、`*`（“路由不存在”提示）。
- `Overview` 与共享组件的懒加载桥（第 678–807 行）也在本文件。
- 懒加载页面的导出方式不一（有默认导出，也有具名导出）。

## 设计（D991）

- **三个数据模块**（文件名由开发定，PR 列出）：
  - 懒加载登记：每页一项 `lazy(() => import(...))`，保留现有导出方式的适配；
  - 路由表：`{ path, page, props }`，`props` 由 `Workspace` 的上下文（`preferences`、`language`、`remount` 等）按名称选择，**每页收到的 props 与现状逐一相同**；
  - 侧栏导航：分组 → 链接 `{ to, label, end? }`，顺序与现状相同。
- 各路由的 `Suspense` **共用一个回退元素**，沿用 `master.loading` 文案与 `role="status"`（D997：不另设 `LazyRoute` 组件以省首屏字节）。
- `/`、`/reports`、`/reports/*`、`*` 的行为与 `Routes key={epoch}` 不变；`keep` 查询串规则不变。
- 应用栏、`Overview` 与共享组件桥可**纯移动**到各自文件（静态导入，仍在首屏），不改标记与逻辑。
- 行数：`App.tsx` ≤ 250 行、`Workspace` ≤ 80 行，拆出的文件各 ≤ 250 行、函数 ≤ 80 行、嵌套 ≤ 3。
- 此后加一个页面：只在三个数据模块各追加一项。

## 冲突域

- `web/src/App.tsx` 及拆出的新文件；`web/test/App.test.tsx` 只追加（既有断言不改）；新测试文件在 `scripts/test-shard-weights.json` 追加权重。
- 不碰：任何页面组件、`ui/labels.ts` 文案（键不改名）、样式、路由路径、迁移。
- 与 FAMA-24、FAMA-25、UI-16 的顺序见 [S45 并行与派发](S45.md#并行与派发d988)。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 既有 `App.test.tsx` 与全部 web 测试不改断言、全部通过 | 组件测试 | Linux CI | 既有 |
| 2 | 新增字面量对照测试：侧栏链接序列（分组、文字、href、`end`）与路由路径集合逐项等于从 base 抄录的常量表（常量在 PR 中注明抄自 `6368215` 的哪几行） | 组件测试 | Linux CI | 追加到 `App.test.tsx` 或新文件 |
| 3 | 每页 props：对照表列出每条路由在 base 与 head 收到的 prop 名称，二者相同（PR 附表；测试可用替身页面断言） | 组件测试 + PR 表 | Linux CI | 同 2 |
| 4 | 公司切换后页面重挂载（`key={epoch}`）、未知路径显示“路由不存在”、`/reports/*` 快照报表与查询串行为不变 | 组件测试 | Linux CI | 既有或追加 |
| 5 | 真实 Chrome：同一 base / head 从跳转链接起连按 Tab 直到侧栏最后一个链接，焦点序列（可访问名称）逐项相同；PR 附两份原文序列 | 真实 Chrome 脚本输出（按 D989 附原件） | Linux 或 Windows，注明 | PR |
| 6 | 行数：`App.tsx` ≤ 250、`Workspace` ≤ 80；拆出文件 ≤ 250、函数 ≤ 80、嵌套 ≤ 3（PR 附脚本输出） | 行数脚本 | 任一 | PR |
| 7 | 打包：首屏 ≤ +160 B（允许减少；原定 +64 B，D997 放宽）；每个路由与块 masked gzip 差 ≤ ±32 B，逐项列出；按 bundle-measure 说明对允许变化的路由同时传 `--route` 与 `--chunk`；待合并结果首屏 ≤ 153,729 B | bundle-measure | Linux CI | PR |
| 8 | Full 绿（含全部 GUI 慢测） | CI | Linux CI | PR |

## 可读性

- 数据模块是一眼可读的表：每页一行，按侧栏顺序排列，不用循环生成路径。
- `Workspace` 只做读上下文、组装应用栏 / 侧栏 / 正文三块。
- PR 说明“以后如何加一个页面”（三处各一行），并把这句写进 `App.tsx` 顶部注释。

## R3 与迁移

**R3**：需要（界面不变的证据）。证据：验收 5 的前后 Tab 序列原文；总览与任意一个管理会计页面的前后截图各一张。

**迁移**：不加。

## 不在范围

- 改路由路径、侧栏分组或文案；新页面；路由级权限或代码拆分策略的改变。
- 页面组件内部重构。

## 设计自查

- 纯重构，可由对照表与 Tab 序列机械验证，不靠肉眼。
- 打包与首屏预算明确，允许减少。
- 合并后 FAMA-24、FAMA-25 只追加数据行，消除 `App.tsx` 冲突域。
