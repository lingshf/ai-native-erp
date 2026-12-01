# REFAC-46：契约 barrel 移出 Web 入口（不改契约）

- Sprint：S36 之后的首个可派窗口（[计划](S36.md)）
- 类型：重构（core 契约模块边界 + web 导入）
- 优先级：P2
- 决定：[D800](S36.md#s36-期间决定)（产品决定）。分两个 PR：**REFAC-46a**（core 拆分 + 首屏切断），**REFAC-46b**（web 懒路由改用分域子路径 + 边界检查）。
- 来源：协调者转来 FX-06 #555 的分析：Web 入口导入 `@erp/core/contracts` barrel；顶层 zod schema 不能被 tree-shake；OpenAPI 组件（各域 `z.toJSONSchema`）把所有文档化 schema 钉住，结果全部契约 schema 进入首屏。
- **排序与依赖**：FX-06 #555 与 INV-16 #553 **都合并后**才能派（两者都改 `contracts/` 与 web，冲突）。REFAC-46b 依赖 REFAC-46a 合并。
- 迁移：**不加**，不占 D685 槽。
- 浏览器时段：不需要。
- 数据：只用虚构数据；不读取真实旧账、4173 账套或 `.bak` 文件。

## 现状（main `e719add`，派发时由开发者在实际合并基上复核行号）

- 首屏静态闭包（`main.tsx` 起按静态 import 追踪，19 个模块）里，唯一导入 core 的是 `packages/web/src/health.ts:2`：`import { errorSchema, healthSchema, type HealthResponse } from "@erp/core/contracts"`。`App.tsx:21-71` 的 19 个页面都是 `lazy(import(…))`。
- barrel `packages/core/src/contracts/index.ts`：
  - `export *` 了 17 个域模块（`:3-37`、`:199-200`）；
  - 自身定义 `healthSchema`（`:39`）、`errorCodeSchema`（`:46`）、`errorSchema`（`:63`）；
  - 顶层常量 `openApiDocument`（`:111`）汇总 14 个域的 `xOpenApi.paths` / `.schemas`（`:4-25`、`:116-129`、`:159+`），以及 `verifyOpenApi`（`:194`）。
- 14 个域模块各有顶层 `export const xOpenApi = {…}`，在模块求值时调用 `z.toJSONSchema`（如 `fx.ts:110`、`trade-documents.ts:658`、`trade-reporting.ts:143`、`tax-settlement.ts:179`、`trade-master.ts:117`；全目录 95 处 `toJSONSchema`）。打包器视其为有副作用，只要导入该域模块就留下全部 schema 与 JSON Schema 生成。
- `packages/core/package.json` `exports`：`./contracts`、`./contracts/master-data`、`./contracts/migration` 等，没有其他域子路径。
- 使用方：web 203 个文件导入 barrel；infra `src` 43 个文件导入 barrel；`openApiDocument` 只被 `packages/core/generate-openapi.mjs:2`（`npm run openapi`，`package.json:25`）与测试 `core/test/contracts/contracts.test.ts:12-13`、`legacy-contracts.test.ts:9`、`infra/test/application/trade-documents.test.ts:15`、`infra/test/http/fx.test.ts` 使用；`infra/src` 与 `web/src` 不使用。
- 包边界：`scripts/check-boundaries.mjs:7-21` 只管包间方向（web → contracts 允许），不管子路径。
- 体积测量：`scripts/measure/bundle-measure.mjs`（D695 口径，masked gzip-9；首屏、每条路由新增字节、首屏外每个 chunk）。

## 范围与决定（D800）

### REFAC-46a：core 拆分 + 首屏切断

1. **入口子路径 `contracts/shell.ts`**：把 `healthSchema`、`errorCodeSchema`、`errorSchema` 及其类型原样移入（不经 `toJSONSchema`，不导入其他域）。barrel 继续 `export * from "./shell.ts"`，对 barrel 使用方名字集不变。
2. **OpenAPI 移出 barrel 与域模块**：
   - 每个域的 `xOpenApi` 常量（及仅供它用的 `toJSONSchema` 辅助，如 `trade-documents.ts:645` 的 `query`、`tradeOpenApiParts`、`trade-reporting.ts:106` 的 `get`）移到 `contracts/openapi/<域>.ts`；
   - `openApiDocument`、`verifyOpenApi` 与 `index.ts` 中只服务它们的代码移到 `contracts/openapi/index.ts`；
   - 域模块因此只含 schema、类型与纯函数，不再在求值时调用 `toJSONSchema`；
   - barrel **不再导出** `openApiDocument`、`verifyOpenApi`、各 `xOpenApi`；改由新子路径 `@erp/core/contracts/openapi` 导出。更新 `generate-openapi.mjs` 与上列四个测试的导入；`infra/src` 不受影响。
3. **子路径导出**：`packages/core/package.json` 为 `shell`、`openapi` 与每个域模块加显式子路径（`./contracts/<模块>` → `./src/contracts/<模块>.ts`，逐条列出，不用通配），供懒路由与服务端按需导入。barrel 保留，服务端与测试可继续用。
4. **首屏切断**：`packages/web/src/health.ts` 改为从 `@erp/core/contracts/shell` 导入。这是本 PR 唯一的 web 改动。
5. 只搬移，不改任何 schema 的定义、顺序、`strict`/可选性、错误信息或注释外的文本；不改 OpenAPI 的路径、组件名、键顺序。

### REFAC-46b：web 改用分域子路径

6. web 所有导入 `@erp/core/contracts` 的文件改为从对应的域子路径导入（一个文件可导入多个子路径），使每个懒路由只拉它用到的域。只改 import 语句，不改其他代码。
7. 在 `scripts/check-boundaries.mjs` 加规则：`packages/web/src/` 下禁止导入裸 `@erp/core/contracts` 与 `@erp/core/contracts/openapi`；附一条反例测试或自检输出证明规则生效。
8. 若某个域子路径的拆分仍让多个懒路由共用一个大 chunk，PR 说明列出共享原因，不在本任务内再拆域模块。

## 冲突域

- **REFAC-46a**：`packages/core/src/contracts/` 全目录（`index.ts`、14 个带 `xOpenApi` 的域模块，新 `shell.ts`、`openapi/`）、`packages/core/package.json`、`packages/core/generate-openapi.mjs`、`packages/web/src/health.ts`、上列四个测试文件。与任何改 `contracts/` 的在途任务冲突（FX-06、INV-16 之后；FX-07、INV-17b 也改契约，派发时须错开）。INV-17a 在 `packages/core/package.json` 与 `package-exports.test.ts` 增加 `./application/inventory-counts`（D802、D803）；46a 与它谁后合并，谁就 rebase 并保留这条子路径；INV-17a 还在 `scripts/check-boundaries.mjs` 的 `coreEntries` 加了同一条子路径，46a 与 46b 改这个文件时也要保留它。
- **REFAC-46b**：web 中当时导入 barrel 的全部文件（main `e719add` 为 203 个，派发时 `git grep -l -e '@erp/core/contracts"' -- packages/web/src` 复核）、`scripts/check-boundaries.mjs` 及其测试。几乎与所有 web 任务冲突：只在**没有 web 在途任务**时派，尽快合并。
- 不涉及：`packages/infra/src`（继续用 barrel）、数据库、迁移、业务逻辑、样式、文案。

## 不在范围

改契约内容或 OpenAPI 内容；改服务端导入；拆分域模块内部；改 Vite 分包配置（`manualChunks`）；给首屏或路由定新预算。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（46a） | OpenAPI 字节相同：在合并基与 head 各跑 `npm run openapi -- <文件>`，两份输出 SHA-256 相同 | 两个 SHA-256 | 本机 + CI | 协调者约束 |
| 2（46a） | 严格契约不变：脚本遍历 barrel 在合并基导出的每个 zod schema，按名在 head 取到同名 schema（barrel 或子路径），各自 `z.toJSONSchema` 输出逐个相同；barrel 导出名集合在 head = 合并基 − {`openApiDocument`、`verifyOpenApi`、14 个 `xOpenApi`、`tradeOpenApiParts`}；现有契约测试全部通过且断言无改动（只改导入路径） | 脚本输出 + CI | 本机 + CI | 协调者约束 |
| 3（46a） | 搬移只是搬移：`git diff -M --color-moved` 下 schema 定义行全部为移动；PR 列出所有非移动改动行（导入、导出、子路径） | diff 摘要 | — | D800 |
| 4（46a） | 域模块无求值期 `toJSONSchema`：`git grep -n toJSONSchema -- packages/core/src/contracts ':!packages/core/src/contracts/openapi'` 无结果 | 命令输出 | — | D800 |
| 5（46a，可测的首屏下降） | `bundle-measure.mjs` 以确切合并基与 head 测量：首屏 masked gzip-9 **严格下降**，PR 报告 base、head 与差额字节；源模块探针（见“首屏源模块探针”）证明 head 首屏闭包中来自 `packages/core/src/contracts/` 的源模块只有 `shell.ts`，base 的同一清单作对照 | 体积报告 + 探针 JSON | Windows + Linux CI | 协调者约束、D695 |
| 6（46a） | 路由不回退：每条懒路由的“首屏 + 路由新增字节”在 head ≤ 合并基；首屏外单个 chunk 的增长若有，须证明只来自从首屏迁出的契约字节，并在合并前取得协调者按 D695 的一次性额度 | 体积报告 | Windows + Linux CI | D695 |
| 7（46b） | 边界：裸 `@erp/core/contracts` 与 `/openapi` 在 `packages/web/src` 中零导入，`npm run check:boundaries` 通过，反例被拒 | 命令输出 | CI | D800 |
| 8（46b） | 体积：首屏 ±0 或下降；每条懒路由“首屏 + 路由新增字节”≤ 合并基，PR 列出各路由差额；增长项同 6 处理 | 体积报告 | Windows + Linux CI | D695 |
| 9（46b） | 只改 import：除 import 语句与 `check-boundaries.mjs` 外 diff 为空；OpenAPI SHA-256 同 1 | diff 摘要 + SHA-256 | — | D800 |
| 10 | Full（CI）通过，现有 e2e 断言无改动 | CI | Linux CI | — |

## 首屏源模块探针（验收 5 的证据，只作证据）

Vite manifest 与 `bundle-measure.mjs` 只列 chunk，不列源模块，不能单独证明“首屏只含 `shell.ts`”。所以 46a 的 PR 另做一次只用于取证的构建：

1. 在 `vite build --manifest` 时临时挂一个 Rollup 插件（放 PR 附件或 `scripts/measure/` 下的独立脚本，由该脚本调用 Vite `build()` API，在内联配置的 `plugins` 里追加探针插件，其余配置沿用 `vite.config.ts`；**不改** `packages/web/vite.config.ts`），在 `generateBundle(_, bundle)` 中对每个 `type === "chunk"` 的输出写出 `{ fileName, modules: Object.keys(chunk.modules)（仓库相对路径，只保留 renderedLength > 0 的模块）}`。
2. 用同一次构建的 manifest，按 `scripts/measure/bundle-graph.mjs:64` 的 `firstScreenClosure` 求首屏 chunk 集，把 manifest 键映射到 `fileName`，取这些 chunk 的模块并集。
3. 输出 JSON：首屏 chunk 列表、并集中路径以 `packages/core/src/contracts/` 开头的模块列表。head 上该列表必须恰为 `["packages/core/src/contracts/shell.ts"]`；同时在合并基上跑同一探针，列出 base 的契约模块作对照。
4. 探针构建只取证，不参与体积测量；体积数字仍以 `bundle-measure.mjs` 的正式构建为准。两次构建的首屏 chunk 文件名集合须相同（同一源码、同一配置），否则探针无效。

## 性能与体积

- `applicable`：本任务的目的就是缩小首屏。不预设具体下降字节（无可靠基线前不定阈值）；46a 的数字合并后由 TL 决定是否收紧首屏预算。
- 不需要 Bench：服务端仍用 barrel，`openApiDocument` 只在生成脚本与测试中求值，运行时路径不变。

## 证据清单

| 验收 | 命令 / 产物 | 运行环境 | 责任 |
| --- | --- | --- | --- |
| 1、9 | `npm run openapi -- base.json`、`head.json` 与 `Get-FileHash` | 本机 + CI | 开发 |
| 2 | 契约比较脚本（放 `scripts/measure/` 或 PR 附件，不进产品代码） | 本机 | 开发 |
| 5、6、8 | `node scripts/measure/bundle-measure.mjs --base <合并基> --head <head> --work <新目录>` | Windows + Linux CI | 开发、QA |
| 5 | 首屏源模块探针 JSON（base、head 各一份） | 本机 | 开发；QA 复跑 |
| 7 | `npm run check:boundaries` | CI | QA |
| 10 | Full | CI | QA |

## 自检

- [x] 1 来源与目标对应协调者的四点约束（入口只导入首屏所需；分域子路径；OpenAPI 移出 barrel；契约与 OpenAPI 字节相同）
- [x] 2 首屏下降可测（验收 5），不编造阈值
- [x] 3 排在 FX-06、INV-16 合并之后；46b 依赖 46a
- [x] 4 冲突域逐项列出；46b 只在无 web 在途任务时派
- [x] 5 无迁移、无行为改动、无文案改动
