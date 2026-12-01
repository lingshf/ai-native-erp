# FX-02 外币：迁移 A 与汇率服务

- Sprint：S37 及以后（[外币设计](../fx-design.md)；[S36 计划](S36.md#s36-期间决定) D684）　依赖：FX-DES 合并；**FX-01 合并**（服务调用 `parseRate` 与具名常量；迁移与存储可在 FX-01 合并前先行准备，服务集成与本 PR 合并须在 FX-01 之后）；**迁移号在 TAX-02 合并后再取**（D685 迁移串行）　建议分支：`fx-02-fx-rates-schema`
- 冲突域（逐个列文件）：
  - 新增迁移：`packages/infra/migrations/sqlite/0NN-fx-rates.sql`（编号开工时按合并顺序取）；
  - 新增：`packages/infra/src/storage/fx-rates.ts`（必要时拆 `fx-rates-reads.ts`）、`packages/core/src/application/fx-rates.ts`、`packages/core/src/contracts/fx.ts`、`packages/infra/src/http/fx.ts`；
  - 修改（共享单文件）：`packages/infra/src/storage/master-data-companies.ts`（`currencyScale`、`insertCompany`）、`packages/core/src/contracts/index.ts`（导出与 OpenAPI 合并）、`packages/infra/src/http/index.ts`（注册路由）；
  - 新增测试：`packages/infra/test/fx-rates-migration.test.ts`、`packages/infra/test/fx-rates-storage.test.ts`、`packages/infra/test/http/fx.test.ts`、`packages/infra/test/http/fx-errors.test.ts`；`scripts/test-shard-weights.json` 追加；
  - **不涉及**：页面（FX-03）、单据与凭证、核对与账龄。
- 类型：迁移 + 存储 + 服务 + HTTP　优先级：P2

## 现状（main `15c7a5b`）

- 法人币种与精度只存在 `ledger_companies`（`packages/infra/migrations/sqlite/002-master-data.sql:1-38`）；`currencyScale` 按币种查该表（`packages/infra/src/storage/master-data-companies.ts:24-29`），应用层在 `packages/core/src/application/master-data.ts:59,119` 调用。
- 新建法人写 `ledger_companies`（`master-data-companies.ts:30-50`），没有币种表。
- 路由集中注册：`packages/infra/src/http/index.ts:147`（库存同类写法）；契约在 `packages/core/src/contracts/index.ts:13,115,156` 合并。
- 只插入不改不删的触发器写法：`021-inventory.sql:67-68`。

## 设计决定（产品负责人）

按 [外币设计](../fx-design.md) 落实，不新增决定：
- 表结构与触发器以 [§13.2](../fx-design.md#132-迁移-afx-02币种汇率外币科目设置) 为准（D731、D732、D735）；
- 法人级币种读取用 `repo.currency(company, code)`（查 `currencies`）；旧 `currencyScale(code)` 只用于新建法人时的会计币兼容校验（读 `ledger_companies`），两者职责分开（D777，见 [S36](S36.md#s36-期间决定)）；新建法人在同一事务里写会计币一行（`active=1`）；
- 汇率录入为十进制文本，服务用 FX-01 `parseRate` 转 `rate_e8`；同（类型，原币，生效日）再录入 = 新版本（版本号 = 现有最大 + 1）；
- 外币科目登记规则 [§6.3](../fx-design.md#63-现金科目)：科目已有凭证行 `FX_ACCOUNT_IN_USE`；控制科目拒绝；
- `fx_settings` 按修订号只插入；四个科目须存在且不是控制科目；每个修订带业务生效日 `effective_from`，选版与保存约束按 [§6.5](../fx-design.md#65-汇兑损益科目)（D771）：业务日 D 取生效日 ≤ D 的最大日上修订号最大者；新修订生效日不得早于已有修订，且须晚于已用设置的最晚外币业务日，否则 `FX_SETTINGS_BACKDATED`（本切片时尚无外币过账，后者由 FX-06/07 接上查询，本切片提供选版函数与校验入口）。

## 用户可见变化

无界面变化（FX-03 才有页面）。HTTP 新增端点，现有端点行为不变。

## 范围

| 端点 | 用途 | 错误 |
| --- | --- | --- |
| `GET /companies/{id}/currencies` | 列出币种 | — |
| `POST /companies/{id}/currencies` | 登记币种（代码、精度） | `INVALID_INPUT`、`CONFLICT` |
| `POST /companies/{id}/currencies/{code}/deactivate` | 停用（会计币拒绝） | `FX_CURRENCY_UNKNOWN`、`CONFLICT` |
| `GET /companies/{id}/fx-rates?type&currency&from&to` | 列出版本（含历史版本） | `FX_CURRENCY_UNKNOWN` |
| `POST /companies/{id}/fx-rates` | 新增汇率或新版本 | `FX_CURRENCY_UNKNOWN`、`INVALID_INPUT` |
| `GET /companies/{id}/fx-rates/effective?type&currency&date` | 取生效汇率 | `FX_RATE_MISSING` |
| `POST /companies/{id}/account-currencies` | 登记外币科目 | `FX_ACCOUNT_IN_USE`、`FX_CURRENCY_UNKNOWN` |
| `GET`/`POST /companies/{id}/fx-settings` | 读、写汇兑科目修订 | `FX_POLICY_MISSING`（GET 无设置时）、`FX_SETTINGS_BACKDATED`、`INVALID_INPUT` |

路径按现有路由风格可调整，错误响应形状同现有路由。

## 入口参数与异常

- 精度 0–4、因子 {1,10,100,1000,10000}、汇率 ≤ 8 位小数，越界 `INVALID_INPUT`（带字段）。
- 会计币不能作为汇率原币或外币科目币种：`INVALID_INPUT`。
- 存储层触发器是最后一道防线；服务先校验，测试分别覆盖两层。

## 不在范围

页面（FX-03）；单据过账、结算、重估（FX-04..07）；CSV 导入（待决，[§16](../fx-design.md#16-待决项)）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 迁移后每个法人在 `currencies` 恰有会计币一行，精度等于 `ledger_companies.scale`；新建法人同样写入 | 迁移 + 存储测试 | 全平台 | FX-AC-3、17 |
| 2 | 按 [§13.6](../fx-design.md#136-回填与升级路径d657des-5) 共同夹具（已过账 AP、AR 发票，部分收款，预收核销，贷项；cutoff 2026-07-31，账龄日 2026-08-15）：① 紧邻：在实际 base 最新迁移上建夹具，取核对与账龄 O₁，升级 A 后取 O₂，O₁ = O₂ 逐字段；② 全链：在 020 建同语义夹具，先升级到 A 之前的最新版本取 O₁，再升级 A 取 O₂，O₁ = O₂ 逐字段，并断言 020 时写入的业务表逐行哈希升级后保持。两条路径都断言：现有表行数与逐行哈希不变；`fx_rates`、`account_currencies`、`fx_settings` 为空；`foreign_key_check`、`integrity_check` 通过 | 迁移测试 | Linux CI | FX-AC-17 |
| 3 | 取数：§4.4 例两个日期分别得版本 1、2；早于首个生效日 `FX_RATE_MISSING` | 集成测试 | 全平台 | FX-AC-2 |
| 4 | 未登记或已停用币种录汇率 `FX_CURRENCY_UNKNOWN`；停用会计币被拒 | 集成测试 | 全平台 | FX-AC-3 |
| 5 | 四表 UPDATE、DELETE 被触发器拒绝（`currencies.active` 1→0 例外）；更正后旧版本仍可查 | 存储测试 | 全平台 | FX-AC-5 |
| 6 | 已有凭证行的科目登记外币 `FX_ACCOUNT_IN_USE`；控制科目拒绝；无凭证行的科目成功 | 集成测试 | 全平台 | FX-AC-9 |
| 7 | 无 `fx_settings` 时读设置 `FX_POLICY_MISSING`；写入第二次得修订 2，修订 1 仍可查 | 集成测试 | 全平台 | FX-AC-10 |
| 7a | 选版：修订 1 生效 7-01、修订 2 生效 8-15、修订 3 生效 8-15 → 7-31 取 1，8-15 与 8-31 取 3；生效日早于最大已有生效日的新修订（8-01）`FX_SETTINGS_BACKDATED` 且无写入；在注入“已用设置的最晚业务日 = 8-20”时，生效日 8-20 被拒 `FX_SETTINGS_BACKDATED`、8-21 接受 | 集成测试 | 全平台 | FX-AC-10 |
| 8 | 每个端点成功一条；每个错误码一条；错误响应形状同现有路由；每个 HTTP 测试断言状态码与响应解析成功 | HTTP 测试 | 全平台 | FX-AC-18 |
| 9 | 现有会计币业务（发票、结算、核对、账龄）全部测试不变通过 | 现有 Full | Linux CI | FX-AC-17 |

## 性能考虑

- 取数按主键前缀 `(company_id, rate_type, currency, valid_from)` 逆序取一行；证据附 `EXPLAIN QUERY PLAN` 显示走主键、无全表扫描。F1（≤ 1 秒）由 FX-10 测，本切片不加 bench。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥；新写的函数 ≤ 80 行、嵌套 ≤ 3 层。
- 汇率解析与换算只调用 FX-01 的 `domain/fx.ts`，不在服务或存储里复制。
- 允许的因子、精度范围、`rate_e8` 倍数用 FX-01 导出的具名常量。
- 热点文件（三个 `trade-documents.ts`）不改。`master-data-companies.ts` 净增 ≤ 30 行。
- 每个新文件 ≤ 300 行，超出按读写拆分。

## 设计阶段质量项

- **UI**：`not_applicable`。无页面，FX-03 负责。
- **功能边界**：`applicable`。只管币种、汇率、外币科目、设置的主数据；不触碰凭证与未结项。
- **性能计划**：`applicable`。取数走主键，附 EXPLAIN；F1 由 FX-10。
- **数据迁移**：`applicable`。D657 两条路径，各做升级前后对照，见验收 2。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–2 | `npx vitest run packages/infra/test/fx-rates-migration.test.ts` | 本机 + CI | QA |
| 3–7 | `npx vitest run packages/infra/test/fx-rates-storage.test.ts` | 本机 + CI | QA |
| 8 | `npx vitest run packages/infra/test/http/fx.test.ts packages/infra/test/http/fx-errors.test.ts` | 本机 + CI | QA |
| 9 | push Full | CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `15c7a5b`；开工时在实际 base 上重核行号）
- [x] 2 迁移按 D685 串行：TAX-02 合并后取号，期间无其他迁移片在途；合并在 FX-01 之后
- [x] 3 依赖与 [§15](../fx-design.md#15-切片问题-12des-4d747) 一致
- [x] 4 错误码与 [§4](../fx-design.md#4-汇率问题-2)、§6.3 同名
- [x] 5 验收与 FX-AC 编号对应
- [x] 6 共享单文件（`contracts/index.ts`、`http/index.ts`、`master-data-companies.ts`、权重文件）已列入冲突域
- [x] 7 “可读性”一节列出热点与净增
- [x] 8 设计阶段质量项已填
- [x] 9 证据要求逐条写明
- [x] 10 无钉版本；只用虚构数据
