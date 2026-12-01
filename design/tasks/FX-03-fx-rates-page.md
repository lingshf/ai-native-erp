# FX-03 外币：汇率页

- Sprint：S37 及以后（[外币设计 §11](../fx-design.md#11-界面问题-10des-7)；[S36 计划](S36.md#s36-期间决定) D684）　依赖：**FX-02 合并**（#530，main `3eed3b5`）　建议分支：`fx-03-fx-rates-page`
- 冲突域（逐个列文件）：
  - 新增：`packages/web/src/FxRates.tsx`、`packages/web/src/fx/`（子组件与数据钩子）、`packages/web/src/ui/fx-labels.ts`；
  - 修改（共享单文件）：`packages/web/src/App.tsx`（懒加载声明、`Route`、导航 `:216` 后一行）、`packages/web/src/ui/labels.ts`（`:30`、`:95` 旁各一键 `shell.fxRates`）、`packages/web/test/App.test.tsx`（`:364` 起 UI-14 导航分组与顺序加 `shell.fxRates`）；
  - 新增测试：`packages/web/test/fx-rates.test.tsx`；e2e `packages/infra/test/http/fx-rates-gui.slow.test.ts`；`scripts/test-shard-weights.json` 追加；
  - 服务端最小补充（FX-02 只有分页列表，没有按码读取）：`GET /currencies/:code`——`packages/core/src/application/fx-currencies.ts` 加 `readCurrency`（调用已有 `repo.currency`，未登记报 `NOT_FOUND`）、`packages/core/src/application/fx-rates.ts` 服务加一个方法、`packages/infra/src/http/fx.ts` 加一条路由（与 `:70` 的 `/deactivate` 分开）、`packages/core/src/contracts/fx.ts` OpenAPI 加一个路径（响应复用 `fxCurrencySchema`）；测试追加到 `packages/infra/test/http/fx.test.ts`；
  - **不涉及**：迁移、存储层、其他端点、单据页面（FX-08）。
- 类型：页面　优先级：P2　需要 D442 本机时段（R3、R7）

## 现状（main `3eed3b5`）

- 端点（FX-02）：`packages/infra/src/http/fx.ts:50-125`，前缀 `/api/v1/companies/:company`：
  - `GET`/`POST /currencies`（按代码 keyset 分页，`limit` ≤ 500；代码只要求三位大写字母，回归已验证单法人 502 条，`packages/infra/test/http/fx.test.ts:115`）、`POST /currencies/:code/deactivate`（请求体 `{}`）；无按码读取端点（存储层已有 `repo.currency`，`packages/infra/src/storage/fx-rates.ts:118-124`）；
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
- 版本列表按（类型，原币，可选起始生效日 `from`）筛选；旧版本显示“已更正（vN）”文字并灰显，不只靠颜色，vN 为该生效日的最高版本。跨页语义见下节“分页与更正版本”。
- 停用币种用确认对话框；会计币行无“停用”按钮（服务端仍拒绝，见验收 4）。
- 币种精度只在登记时选择，登记后只读；同币种在不同法人可有不同精度（D777：外币登记只查本法人）。
- 切换语言、主题、教学开关不丢输入、不发写请求；切换法人清空表单与筛选。

用户可见变化：导航“主数据”组在“贸易设置”之后新增“汇率”；新页面 `/fx-rates`。

## 导航与地址

- 新路由 `/fx-rates`；法人、类型、原币、起始生效日写入查询串 `?company=&type=&currency=&from=`；改筛选用 `push`（后退回到上一组筛选），刷新恢复同一组筛选。
- 恢复时只重取版本列表**首页**；已加载的后续页数不写入地址，不恢复。
- 地址中的原币用一次按码读取 `GET /currencies/:code` 判定，与币种首页并行，不依赖它出现在已加载的页里。结果返回前保留地址原值、不改写、不显示“先新增外币”。判定为无效（`NOT_FOUND`、已停用或会计币）时忽略该值、走默认恢复（下节），用 `replace` 写回地址并显示提示；`type` 非 `spot`/`closing` 时用 `spot`，`from` 非 `YYYY-MM-DD` 时为空，同样 `replace`。
- 切换法人：清空类型、原币、`from`、录入表单与已加载的页，改用新法人的默认值（`push`）。

## 分页与更正版本

- **币种（有界增量）**：首屏只取一页 `GET /currencies?limit=100`；币种列表与原币下拉共用已加载的页，`nextCursor` 非空时各显示[加载更多币种]，由用户触发下一页，从不自动续页。登记数量没有上限（三位大写字母即合法），首屏与每次写入都只读一页，不拉完整登记册。
- **原币选择器**的选项 = 已加载页中的启用外币 ∪ 当前选中的原币（来自按码读取或新增响应，即使不在已加载页里）。
- **默认恢复**（地址无原币，或地址原币无效）：在已加载的首页里按代码取第一个启用外币；首页没有启用外币时——若 `nextCursor` 为空，显示“先新增外币”与[新增币种]；若 `nextCursor` 非空，**不**自动续页，汇率区显示“请选择原币”，下拉带[加载更多币种]，录入表单与版本列表在选定前不显示、不发汇率请求。
- **写入后**：新增成功用响应里的币种直接设为选中（`push`），然后只重取币种首页；停用成功后只重取首页，若被停用的正是当前原币，按默认恢复重选（`replace`）并提示。
- 迟到的响应：法人已切换时丢弃旧法人的币种页与按码读取结果。
- **汇率版本**：`GET /fx-rates?type&currency[&from]&limit=100`，按生效日、版本升序；[下一页] 用 `nextCursor` 追加。已加载的行里，生效日早于末行生效日的组都已完整（升序保证），其最高版本即本组已加载的最大版本；**末行所在生效日 D 可能在下一页还有更高版本**，每次加载一页后额外调用一次 `GET /fx-rates/effective?type&currency&date=D` 取 D 的最高版本 vmax（D 有行，所以返回的就是 D 当天的最高版本），据此标注 D 组：版本 < vmax 的行为“已更正（vmax）”，等于 vmax 的为当前版本。每页只多一次按主键的读，不扫全部历史。
- 保存新版本成功后：清空已加载的页、从首页重取（含一次 `effective` 读），录入表单保留类型、原币，清空汇率与备注，状态区显示“已保存为 {date} v{n}”。
- 迟到的响应：筛选已变时丢弃旧筛选的列表与 `effective` 响应。

## 范围

| 区 | 内容 | 调用 |
| --- | --- | --- |
| 币种 | 代码、精度、启用、记录时间；首 100 条，[加载更多币种]；[新增币种]（代码 3 位大写、精度 0–4）；[停用]（非会计币、启用中） | `GET`/`POST /currencies`、`GET /currencies/:code`（本切片新增，地址恢复用）、`POST /currencies/:code/deactivate` |
| 汇率录入 | 类型、原币（只列启用外币）、生效日、汇率、因子、备注；[保存] 后列表刷新、显示新版本号 | `POST /fx-rates` |
| 版本列表 | 生效日、版本、汇率、因子、记录时间、备注；首 100 条，[下一页]；旧版本灰显并标“已更正（vN）” | `GET /fx-rates`、`GET /fx-rates/effective`（每页一次） |

## 入口参数与异常

| 情况 | 结果 |
| --- | --- |
| 币种首页是最后一页且没有启用外币 | 汇率区显示“先新增外币”说明与[新增币种]按钮，不显示录入表单 |
| 币种首页没有启用外币但还有下一页 | 汇率区显示“请选择原币”，下拉带[加载更多币种]；不显示“先新增外币” |
| 地址原币 `NOT_FOUND`、已停用或为会计币 | 走默认恢复，提示“地址中的原币 {code} 不可用，已改为 {default}”（无默认时“请选择原币”） |
| 所选原币无汇率 | 列表区显示“还没有 {currency} {type} 汇率” |
| `INVALID_INPUT`（带 `path`） | 错误显示在对应字段旁，焦点移到该字段 |
| `FX_CURRENCY_UNKNOWN` | “币种未登记或已停用”，给出[新增币种] |
| `CONFLICT`（重复币种、停用会计币） | 各一句说明 |
| 请求失败（网络、5xx） | 失败说明与[重试]，输入保留 |

每个错误码一句文案，含下一步（`design/product-guidelines.md:32`）。

## 不在范围

汇兑科目设置、外币现金科目登记、重估页、单据币种（FX-08）；汇率 CSV 导入（[§16](../fx-design.md#16-待决项)）；除 `GET /currencies/:code` 外的服务端改动；bench（F1 由 FX-10）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 导航：主数据组顺序为 账户、维度、贸易设置、**汇率**；UI-14 测试更新后通过 | 单元测试 | 全平台 | `App.test.tsx` |
| 2 | 币种：列表显示会计币（无停用按钮）；新增 USD 精度 2 后出现在列表与原币下拉且被选中；停用经确认对话框，停用后不在下拉中、列表显示“已停用”；重复登记显示 `CONFLICT` 文案 | 单元测试 | 全平台 | 页面测试 |
| 2a | 币种有界加载：夹具共三页（`limit` 桩为 2），首页只有会计币与一个停用币，启用的 USD 只在第二页。① 地址 `?currency=USD`：首屏只发币种首页与 `GET /currencies/USD` 各一次，**不**请求第二、三页；结果返回前地址不变、不显示“先新增外币”；返回后 USD 被选中、版本列表按 USD 取数、地址不变。② 地址无原币：显示“请选择原币”而非“先新增外币”，不自动续页；点[加载更多币种]后才请求第二页，USD 可选。③ 地址 `?currency=XYZ` 返回 `NOT_FOUND`：按 ② 的默认恢复，地址以 `replace` 去掉原币并提示。④ 新增 EUR 后：EUR 被选中，只重取首页（不续页） | 单元测试 | 全平台 | 页面测试 |
| 2b | `GET /currencies/:code`：已登记启用、已停用（`active=false`）各返回 200 与 `fxCurrencySchema` 形状；未登记 404 `NOT_FOUND`；非三位大写字母 `INVALID_INPUT`；另一法人的同码币种不可见（D777）；OpenAPI 列出该路径 | 集成测试 | 全平台 | `fx.test.ts` |
| 3 | 汇率：§4.4 例（USD 即期 7-01 录 0.91234567 得 v1，再录 0.91 得 v2）后列表从首页重取，显示 v2 = 0.91000000 为当前版本、v1 = 0.91234567 灰显并标“已更正（v2）”；超过 8 位小数、因子非法时 `INVALID_INPUT` 显示在对应字段旁且焦点到该字段；页面不发 `PUT`/`DELETE` | 单元测试 | 全平台 | 页面测试 |
| 4 | 空与失败：只有会计币、无汇率、请求失败三种状态各有说明与下一步；失败后[重试]成功，输入未丢 | 单元测试 | 全平台 | 页面测试 |
| 5 | 分页：夹具 150 个版本（不同生效日），首屏 100 行，[下一页] 后共 150 行且无重复 | 单元测试 | 全平台 | 页面测试 |
| 5a | 跨页同日更正：夹具 7-01 有 v1–v101，首页 100 行为 v1–v100；首页加载后即断言 v1–v100 全部标“已更正（v101）”、没有任何行显示为当前版本，且只发一次 `effective?date=2026-07-01`；[下一页] 后 v101 为当前版本 | 单元测试 | 全平台 | 页面测试 |
| 6 | 切换语言、主题、教学开关：表单输入保留，无写请求；教学关闭时提示不渲染 | 单元测试 | 全平台 | 页面测试 |
| 6a | 地址：`?company=A&type=closing&currency=USD&from=2026-07-01` 刷新后恢复四个筛选并只取首页；改原币后后退回到 USD；切换法人后类型、原币、`from`、表单与已加载页清空并取新法人默认值；无效原币（停用币）在按码读取返回后被替换为默认并提示 | 单元测试 | 全平台 | 页面测试 |
| 7（FX-AC-19） | 键盘：经 Tab 与 Enter 完成 新增币种 → 录汇率 → 录更正版本 → 停用币种，全程不用鼠标；对话框 Esc 关闭后焦点回到[停用]按钮 | e2e（慢测） | Linux，main Full `browser` 通道（PR 层 `CI_TEST_LAYER=pr` 排除 `*.slow.test.*`，`vitest.config.ts:11`；合并前的键盘证据由验收 8a 提供） | `fx-rates-gui.slow.test.ts` |
| 8（FX-AC-19） | zh/en × 红/绿 × 教学开/关，1440 与 390 宽截图；币种区、汇率录入、版本列表可见；390 宽页面级 `scrollWidth <= innerWidth`；教学关闭时提示不出现（截图断言） | R3 | Windows（D442 时段） | R3 输出 |
| 8a（FX-AC-19） | 键盘与焦点（同一获批 D442 Chrome 时段，只跑一个组合：zh、红、教学开、1440）：只用 Tab/Shift+Tab/Enter/Esc 完成验收 7 的路径；逐步断言 `document.activeElement`：保存后焦点在状态消息或[保存]、`INVALID_INPUT` 后在出错字段、对话框打开时在[取消]、Esc 后回到[停用]；不在 16 个截图组合里重复 | R3 | Windows（D442 时段） | R3 输出 |
| 9（FX-AC-20） | bundle：首屏 ≤ +300 B、新路由 chunk ≤ 7 KB（D781，原 5 KB）、`use-modal-dialog` 拆为共享 chunk 使库存详情 chunk 变小，接受；其余不含 fx 代码与样式的 chunk 各允许 ±30 B 别名噪声（D782），fx 代码与样式不得进入这些 chunk（gzip，§11.4） | R7 | 本机（D442 时段，按 D695 方式） | R7 输出 |

## 性能考虑

- **bundle**：预算见 [§11.4](../fx-design.md#114-预期-bundle-增长proc-11-第-2-项)；实测超出即停下报 TL，不改预算凑数（PROC-11 第 2 项）。
- 读：列表每页 ≤ 100 行，取数走 `fx_rates` 主键（FX-02 已附 EXPLAIN）；币种首屏一页 + 至多一次按码主键读，任何写入后只重取一页，请求数与登记数量无关；F1 预算由 FX-10 测，本切片不加 bench。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥；新写的函数 ≤ 80 行、嵌套 ≤ 3 层。
- 请求与响应只用 FX-02 契约类型（`FxCurrencyDto`、`FxRateDto`），不在前端重写 schema。
- 本切片：`App.tsx`（547）≤ +12；`labels.ts`（162）≤ +2；`FxRates.tsx` ≤ 150 行，三个区各拆子组件到 `packages/web/src/fx/`，每个文件 ≤ 200 行；`fx-labels.ts` 约 30 个键，按 §11.3 命名。
- 热点文件（三个 `trade-documents.ts`）不改。

## 设计阶段质量项

- **UI**：`applicable`。线框、文案、教学、键盘、主题见 §11.2–§11.3。
- **功能边界**：`applicable`。页面调 FX-02 端点与本切片新增的按码读取，不做汇率运算。
- **性能计划**：`applicable`。bundle 预算；读预算由 FX-10 F1。
- **类型**：`applicable`。用 FX-02 契约类型。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–6a | `npx vitest run packages/web/test/fx-rates.test.tsx packages/web/test/App.test.tsx` | 本机 + CI（PR 层） | QA |
| 2b | `npx vitest run packages/infra/test/http/fx.test.ts` | 本机 + CI（PR 层） | QA |
| 7 | 文件进入 `vitest.config.ts:12` 的 `browser` 项目，在 main Full 的 `browser` 通道运行（`.github/workflows/full.yml:3-5` 只在 main push 与定时触发）；权重写入 `scripts/test-shard-weights.json`。合并后第一次 Full 失败按现有规则立即修复 | main Full | QA |
| 8、8a | R3 取证（参照 `scripts/r3/` 现有写法，开工时在 PR 写明命令与固定数据：一个法人、会计币 + USD、§4.4 两个版本）；8a 的焦点断言与截图同一时段、同一构建 | 本机 D442 时段 | QA |
| 9 | 按 D695 两侧逐步构建后 `bundle-compare.mjs` | 本机 D442 时段 | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries`、`npm run build` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `3eed3b5`；开工时在实际 base 上重核行号）
- [x] 2 无迁移；与在途 PR 无写入域重叠（开 PR 时仅 #390、#489 依赖升级在途）
- [x] 3 依赖与 [§15](../fx-design.md#15-切片问题-12des-4d747) 一致（FX-02）
- [x] 4 错误码与 FX-02 `fx-errors.ts` 同名
- [x] 5 验收与 FX-AC-19、20 对应；慢测与 R3 的证据环境分别写明
- [x] 6 共享单文件（`App.tsx`、`labels.ts`、`App.test.tsx`、权重文件）已列入冲突域
- [x] 7 “可读性”一节列出热点与净增
- [x] 8 设计阶段质量项已填
- [x] 9 证据要求逐条写明
- [x] 10 无钉版本；只用虚构数据
