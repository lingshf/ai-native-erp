# FX-03 外币：汇率页

- Sprint：S37 及以后（[外币设计 §11](../fx-design.md#11-界面问题-10des-7)；[S36 计划](S36.md#s36-期间决定) D684）　依赖：**FX-02 合并**（#530，main `3eed3b5`）　建议分支：`fx-03-fx-rates-page`
- 冲突域（逐个列文件）：
  - 新增：`packages/web/src/FxRates.tsx`、`packages/web/src/fx/`（子组件与数据钩子）、`packages/web/src/ui/fx-labels.ts`；
  - 修改（共享单文件）：`packages/web/src/App.tsx`（懒加载声明、`Route`、导航 `:216` 后一行）、`packages/web/src/ui/labels.ts`（`:30`、`:95` 旁各一键 `shell.fxRates`）、`packages/web/test/App.test.tsx`（`:364` 起 UI-14 导航分组与顺序加 `shell.fxRates`）；
  - 新增测试：`packages/web/test/fx-rates.test.tsx`；e2e `packages/infra/test/http/fx-rates-gui.slow.test.ts`；`scripts/test-shard-weights.json` 追加；
  - **不涉及**：服务端（`packages/core`、`packages/infra/src`，FX-02 已完成）、迁移、单据页面（FX-08）。
- 类型：页面　优先级：P2　需要 D442 本机时段（R3、R7）

## 现状（main `3eed3b5`）

- 端点（FX-02）：`packages/infra/src/http/fx.ts:50-125`，前缀 `/api/v1/companies/:company`：
  - `GET`/`POST /currencies`、`POST /currencies/:code/deactivate`（请求体 `{}`）；
  - `GET /fx-rates?type&currency&from&to&limit&cursor`（含历史版本，按生效日、版本排序，游标 `YYYY-MM-DD.n`）、`POST /fx-rates`；
  - `GET /fx-rates/effective`、`POST /account-currencies`、`GET`/`POST /fx-settings`、`GET /fx-settings/effective`。
- 契约与类型：`packages/core/src/contracts/fx.ts:24-80`（`fxRateInputSchema` 汇率为十进制文本；`fxRateSchema.rate` 固定 8 位小数；因子 1/10/100/1000/10000；精度 0–4）。
- 错误：`packages/core/src/application/fx-errors.ts:5-11`，HTTP 以 `params.reason` 返回 `FX_CURRENCY_UNKNOWN`、`FX_RATE_MISSING`、`FX_POLICY_MISSING`、`FX_ACCOUNT_IN_USE`、`FX_SETTINGS_BACKDATED`；字段错误为 `INVALID_INPUT` 带 `path`。
- 导航：主数据组 `packages/web/src/App.tsx:212-217`（“贸易设置” `/trade` 在 `:216`）；懒加载写法 `App.tsx:38-40`（Inventory）；路由 `App.tsx:293-299`。
- 页面写法参照库存页：`packages/web/src/Inventory.tsx`（法人选择 `:11-39`、加载与失败重试 `:42-76`、教学提示 `:96-98`）；数据钩子 `packages/web/src/inventory/use-inventory.ts:1-46`（react-query、`masterRequest`、分页）；文案函数 `packages/web/src/ui/inventory-labels.ts:126-140`；确认对话框 `packages/web/src/inventory/use-modal-dialog.ts`。
- 导航断言：`packages/web/test/App.test.tsx:364-400`（UI-14 分组与顺序）。e2e 写法：`packages/infra/test/http/trade-gui-smoke.slow.test.ts`。
- 主题只有红、绿（`packages/web/src/ui/preferences.ts:3`）。

## 设计决定（产品负责人）

按 [§11](../fx-design.md#11-界面问题-10des-7) 落实，不新增决定：
- 本切片只做 §11.2 第一张线框：**币种**区（列表、新增、停用）与**汇率**区（录入、版本列表）。汇兑科目设置按 §11.1 放在重估页（FX-08）；外币现金科目登记也归 FX-08（§11.1 已注明，届时补列表端点）。
- 页面不做汇率运算：汇率按用户输入的十进制文本原样提交，服务端 FX-01 `parseRate` 校验；列表显示服务端返回的 8 位小数文本。前端只做“非空、数字与小数点”的即时提示，越界以服务端错误为准。
- 版本列表按（类型，原币）筛选；同一生效日的旧版本显示“已更正（v2）”文字并灰显，不只靠颜色。
- 停用币种用确认对话框；会计币行无“停用”按钮（服务端仍拒绝，见验收 4）。
- 币种精度只在登记时选择，登记后只读；同币种在不同法人可有不同精度（D777：外币登记只查本法人）。
- 切换语言、主题、教学开关不丢输入、不发写请求；切换法人清空表单与筛选。

用户可见变化：导航“主数据”组在“贸易设置”之后新增“汇率”；新页面 `/fx-rates`。

## 导航与地址

- 新路由 `/fx-rates`；法人、类型、原币写入查询串 `?company=&type=&currency=`，刷新与后退保留；无效值忽略并用默认（首个法人、`spot`、首个启用外币），显示提示。

## 范围

| 区 | 内容 | 调用 |
| --- | --- | --- |
| 币种 | 代码、精度、启用、记录时间；[新增币种]（代码 3 位大写、精度 0–4）；[停用]（非会计币、启用中） | `GET`/`POST /currencies`、`POST /currencies/:code/deactivate` |
| 汇率录入 | 类型、原币（只列启用外币）、生效日、汇率、因子、备注；[保存] 后列表刷新、显示新版本号 | `POST /fx-rates` |
| 版本列表 | 生效日、版本、汇率、因子、记录时间、备注；首 100 条，[下一页]；旧版本灰显并标“已更正” | `GET /fx-rates` |

## 入口参数与异常

| 情况 | 结果 |
| --- | --- |
| 法人只有会计币 | 汇率区显示“先新增外币”说明与[新增币种]按钮，不显示录入表单 |
| 所选原币无汇率 | 列表区显示“还没有 {currency} {type} 汇率” |
| `INVALID_INPUT`（带 `path`） | 错误显示在对应字段旁，焦点移到该字段 |
| `FX_CURRENCY_UNKNOWN` | “币种未登记或已停用”，给出[新增币种] |
| `CONFLICT`（重复币种、停用会计币） | 各一句说明 |
| 请求失败（网络、5xx） | 失败说明与[重试]，输入保留 |

每个错误码一句文案，含下一步（`design/product-guidelines.md:32`）。

## 不在范围

汇兑科目设置、外币现金科目登记、重估页、单据币种（FX-08）；汇率 CSV 导入（[§16](../fx-design.md#16-待决项)）；服务端改动；bench（F1 由 FX-10）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 导航：主数据组顺序为 账户、维度、贸易设置、**汇率**；UI-14 测试更新后通过 | 单元测试 | 全平台 | `App.test.tsx` |
| 2 | 币种：列表显示会计币（无停用按钮）；新增 USD 精度 2 后出现在列表与原币下拉；停用经确认对话框，停用后不在下拉中、列表显示“已停用”；重复登记显示 `CONFLICT` 文案 | 单元测试 | 全平台 | 页面测试 |
| 3 | 汇率：§4.4 例（USD 即期 7-01 录 0.91234567 得 v1，再录 0.91 得 v2）后列表显示 v2 = 0.91000000 与灰显并标“已更正”的 v1 = 0.91234567；超过 8 位小数、因子非法时 `INVALID_INPUT` 显示在对应字段旁且焦点到该字段；页面不发 `PUT`/`DELETE` | 单元测试 | 全平台 | 页面测试 |
| 4 | 空与失败：只有会计币、无汇率、请求失败三种状态各有说明与下一步；失败后[重试]成功，输入未丢 | 单元测试 | 全平台 | 页面测试 |
| 5 | 分页：夹具 150 个版本，首屏 100 行，[下一页] 后共 150 行且无重复 | 单元测试 | 全平台 | 页面测试 |
| 6 | 切换语言、主题、教学开关：表单输入保留，无写请求；教学关闭时提示不渲染 | 单元测试 | 全平台 | 页面测试 |
| 7（FX-AC-19） | 键盘：经 Tab 与 Enter 完成 新增币种 → 录汇率 → 录更正版本 → 停用币种，全程不用鼠标；对话框 Esc 关闭后焦点回到[停用]按钮 | e2e | Linux CI | `fx-rates-gui.slow.test.ts` |
| 8（FX-AC-19） | zh/en × 红/绿 × 教学开/关，1440 与 390 宽截图；币种区、汇率录入、版本列表可见；390 宽页面级 `scrollWidth <= innerWidth`；教学关闭时提示不出现（截图断言） | R3 | Windows（D442 时段） | R3 输出 |
| 9（FX-AC-20） | bundle：首屏 ≤ +300 B、新路由 chunk ≤ 5 KB、其余 ±0（gzip，§11.4） | R7 | 本机（D442 时段，按 D695 方式） | R7 输出 |

## 性能考虑

- **bundle**：预算见 [§11.4](../fx-design.md#114-预期-bundle-增长proc-11-第-2-项)；实测超出即停下报 TL，不改预算凑数（PROC-11 第 2 项）。
- 读：列表每页 ≤ 100 行，取数走 `fx_rates` 主键（FX-02 已附 EXPLAIN）；F1 预算由 FX-10 测，本切片不加 bench。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥；新写的函数 ≤ 80 行、嵌套 ≤ 3 层。
- 请求与响应只用 FX-02 契约类型（`FxCurrencyDto`、`FxRateDto`），不在前端重写 schema。
- 本切片：`App.tsx`（547）≤ +12；`labels.ts`（162）≤ +2；`FxRates.tsx` ≤ 150 行，三个区各拆子组件到 `packages/web/src/fx/`，每个文件 ≤ 200 行；`fx-labels.ts` 约 30 个键，按 §11.3 命名。
- 热点文件（三个 `trade-documents.ts`）不改。

## 设计阶段质量项

- **UI**：`applicable`。线框、文案、教学、键盘、主题见 §11.2–§11.3。
- **功能边界**：`applicable`。页面只调 FX-02 端点，不做汇率运算。
- **性能计划**：`applicable`。bundle 预算；读预算由 FX-10 F1。
- **类型**：`applicable`。用 FX-02 契约类型。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–6 | `npx vitest run packages/web/test/fx-rates.test.tsx packages/web/test/App.test.tsx` | 本机 + CI | QA |
| 7 | `npx vitest run packages/infra/test/http/fx-rates-gui.slow.test.ts` | CI | QA |
| 8 | R3 取证（参照 `scripts/r3/` 现有写法，开工时在 PR 写明命令与固定数据：一个法人、会计币 + USD、§4.4 两个版本） | 本机 D442 时段 | QA |
| 9 | 按 D695 两侧逐步构建后 `bundle-compare.mjs` | 本机 D442 时段 | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries`、`npm run build` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `3eed3b5`；开工时在实际 base 上重核行号）
- [x] 2 无迁移；与在途 PR 无写入域重叠（开 PR 时仅 #390、#489 依赖升级在途）
- [x] 3 依赖与 [§15](../fx-design.md#15-切片问题-12des-4d747) 一致（FX-02）
- [x] 4 错误码与 FX-02 `fx-errors.ts` 同名
- [x] 5 验收与 FX-AC-19、20 对应
- [x] 6 共享单文件（`App.tsx`、`labels.ts`、`App.test.tsx`、权重文件）已列入冲突域
- [x] 7 “可读性”一节列出热点与净增
- [x] 8 设计阶段质量项已填
- [x] 9 证据要求逐条写明
- [x] 10 无钉版本；只用虚构数据
