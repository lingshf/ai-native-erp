# AI-28 汇率解读（S57）

- 本文设计 D1105（PO 提议，待评审）。排入 [S57](S57.md) 第 ③ 项，丙线。
- 基线：main `47ba719`（解读范围 54、迁移 036、首屏 151,404 B）。开工时重核“现状”，不符时以实际为准，并在 PR 正文写明。
- 只读，不加迁移，不改仓储、SQL、`core/src/domain/fx.ts` 与 `infra/src/storage/fx-rates.ts`；实现中发现需要，停下报 PO 与 TL（D685）。独立 QA：**需要**（新增解读范围与界面入口）。

## 来由

“每个页面都有 AI”（D1085 高优先级）。汇率页（`/fx-rates`）是外币章的前置：直接标价、报价单位（1 / 10 / 100 / 1,000 / 10,000 外币）、同一生效日的更正版本、即期与期末两种用途。页面逐行列出版本，但学员常把“报价单位 100、汇率 5.00”读成“1 外币 = 5 本币”，也分不清“被更正”和“被后一个生效日取代”。本项在每行加 ✦。

## 现状（main `47ba719`，行号开工时实测）

- **页面**：`web/src/fx/rate-versions.tsx` 的 `RateRow`（约 10–22 行）显示生效日、`v{version}`、汇率（8 位小数文本）、报价单位、记录时间、备注与状态；状态由 `use-rates.ts` 的 `correctedBy(row, highest)` 判定：同一生效日已加载的最高版本 > 本行版本 → “被 vN 更正”，否则“当前”。`highest` 只来自**已加载的分页**。地址状态（类型、币种、区间）在 `fx-address.ts`。
- **契约**（`core/src/contracts/fx.ts`）：类型 `spot` / `closing`；`factor ∈ {1, 10, 100, 1000, 10000}`；存储的 `rate` 为 `^\d+\.\d{8}$`。
- **折算**（`core/src/domain/fx.ts` 约 57–90 行）：`factor` 个外币 = `rateE8 / 10⁸` 本币；`convertToAccounting`：`acc = round(txn × rateE8 × 10^accScale ÷ (factor × 10⁸ × 10^txnScale))`，四舍五入远离零。
- **生效规则**（`infra/src/storage/fx-rates.ts:47–50`）：取 `valid_from ≤ 日期` 的最近生效日，再取该日最高版本。`latestFxRateVersion` 返回某生效日的最高版本；`fxRates` 按 `(valid_from, version)` 升序分页。
- **用途**：即期汇率用于发票等按业务日期折算（`application/trade-invoice-fx.ts` 约 107 行）；期末汇率用于期末外币重估（`application/fx-revaluation-objects.ts` 约 106 行）。

## 设计（D1105）

### 1. 请求

新范围 `fxRate`：`{ kind: "fxRate", type, currency, validFrom, version, correctedByShown }`，外层仍带公司。`correctedByShown` 为页面该行显示的更正版本（“当前”时为 null）。格式不符 → 400，不调 AI。

### 2. 服务端（一次只读事务）

- 新只读应用函数，在**一次**读事务内：
  1. 读该行：复用 `fxRates`（`from = to = validFrom`，按版本升序分页直到找到 `version`）；不存在 → 404。
  2. `latestFxRateVersion` 得到该日最高版本 `top`；页面期望值为 `correctedByShown ?? version`，不等 → 409（`CONFLICT`）。两者都不调 AI。
  3. 若 `top > version`，读该日最高版本的汇率与报价单位。
  4. `effectiveFxRate(validFrom − 1 天)` 得到上一生效汇率（可能为 null）。
  5. 读外币与本币的小数位（现有读取函数）。
- 不新写 SQL。分页查找若需要新的仓储方法，停下报 PO。

### 3. 上下文（白名单，逐键断言）

| 键 | 内容 |
| --- | --- |
| `type`、`currency`、`accountingCurrency`、`currencyScale`、`accountingScale` | 原值 |
| `row` | `{ validFrom, version, rate, factor }`（`rate` 为 8 位小数文本） |
| `perUnit` | `rate ÷ factor` 的十进制文本，保留 12 位小数、四舍五入远离零（只显示与说明，不参与比较） |
| `correctedBy` | null 或 `{ version, rate, factor }`（该日最高版本） |
| `previous` | null 或 `{ validFrom, version, rate, factor }` |
| `trend` | `up` / `down` / `flat` / null：本行与 `previous` 比较**每单位外币**的汇率，用交叉相乘 `rateE8 × factor_prev` 对 `rateE8_prev × factor`（BigInt），不经 `perUnit` 舍入；无 `previous` 为 null |
| `example` | 1,000 个外币（按外币小数位）经 `convertToAccounting` 折算的本币金额文本 |

**不发**：备注、记录时间、其他生效日的版本列表、公司名称。汇率页隐私文字与面板披露逐字一致（S57 规则 2）。

### 4. 演示回答与论断清单（S57 规则 7）

回答顺序：先说“1 个报价单位的外币折合多少本币”（`factor` 个外币 = `rate` 本币），再说是否被更正，最后与上一生效日比较（S57 可读性）。

| 论断 | 成立条件（由逐行数据判定） | 反例（测试输入） |
| --- | --- | --- |
| “`factor` 个外币折合 `rate` 本币” | 恒成立，`factor` 与 `rate` 取原值 | 报价单位 100、汇率 5.00：不得说“1 外币 = 5 本币” |
| “已被 vN 更正，该日起按 vN 的汇率 …” | `correctedBy ≠ null` | 未更正行不出现 |
| “是该生效日的最新版本” | `correctedBy = null` | 已更正行不出现；**不得**说“目前正在使用”（可能已被更晚的生效日取代） |
| “比上一生效日上升 / 下降 / 持平” | `trend` 为 `up` / `down` / `flat` | 本行 0.05000000 报价单位 1、上一生效日 5.00000000 报价单位 100：`flat`，不出现“上升 / 下降”；`previous = null` 时不作比较 |
| “即期汇率：发票等按业务日期折算时使用” | `type = spot` | 期末汇率不出现 |
| “期末汇率：期末外币重估时使用” | `type = closing` | 即期汇率不出现 |
| “折合示例 …” | 引用 `example` 原值 | 不在回答中自行乘除 |

演示测试对每个反例输入断言不出现对应句子。

### 5. 状态转换（S57 规则 5）

| 状态 | 触发 | ✦ | 说明 |
| --- | --- | --- | --- |
| 未选币种 / 无汇率 | 列表为空 | 不显示 | — |
| 版本表已渲染 | 数据就绪 | 每行可用 | `aria-label` 带生效日与版本 |
| 解读中 | 请求在途 | 页面全部行 ✦ 禁用（`use-opener-follows-busy.ts`） | 规则 12 |
| 已更新 | 页面该行显示的更正版本 ≠ 解读时的 `correctedByShown`（如刚录入一个更正），或该行不在当前列表中（换类型、币种或区间） | — | 面板标“汇率已更新，请重新解读” |
| 409 / 404 / 其他 4xx | — | — | 通用 `AiErrorBar`，`interpret-panel.tsx` 不改 |
| 未加载的后续分页里有更高版本 | 页面显示“当前”，服务端发现更高版本 | — | 409；测试覆盖 |

### 6. 异步事件 × 状态表（S57 规则 11）

请求键 = `公司 + type + currency + validFrom + version + correctedByShown`；页面当前键 = 同一行在当前列表中的同组值（不在列表中则无键）。

| # | 事件 | 期望 |
| --- | --- | --- |
| a | 请求在途时录入该日更正，或切换类型 / 币种 / 区间，或点另一行 ✦ | 前两者：回答显示并标“已更新”；后者：旧回答不被采纳 |
| b | 先解读 A 再解读 B，A 的回答后到 | 不采纳 A |
| c | “已更新”后重发成功 | 提示消失 |
| d | 重发失败（含 409） | 显示错误条；“已更新”仍由键判定 |
| e | 等待中焦点离开面板（如移到录入表单） | 回答照常显示 |
| f | 收起面板再打开 | 回答与提示由键重算 |
| g | 切换公司 | 面板清空；旧公司迟到回答不被采纳 |

每行一个用可控挂起请求的组件测试；PR 正文列“行 → 测试名”。

## 冲突域

专属：`FxRates.tsx`、`web/src/fx/**`、`ai-interpret-scopes/fx-rate.ts`、新只读应用函数、演示回答与披露文件。共用（只追加）：解读注册文件（后合并者把范围总数加一）、`scripts/test-shard-weights.json`。不改：`core/src/domain/fx.ts`、`infra/src/storage/fx-rates.ts`、仓储与 SQL、教材共享面、`interpret-panel.tsx`、`interpret-button.tsx`。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 即期与期末各一例、已更正与未更正各一例、有与无上一生效日各一例：上下文逐键等于白名单；序列化上下文不出现备注与记录时间 | 服务端单测 |
| 2 | 不存在 404；`correctedByShown ?? version` ≠ 该日最高版本 → 409（含“页面显示当前但更高版本在未加载分页”）；格式错误 400；均不调 AI | 服务端单测 |
| 3 | `trend` 用交叉相乘：0.05 / 1 对 5.00 / 100 为 `flat`；5.10 / 100 对 0.05 / 1 为 `up`；`example` 等于 `convertToAccounting` 的结果（含一个 .5 进位例） | 服务端单测 |
| 4 | 论断清单逐条由数据判定；每个反例输入下不出现对应句子 | 演示测试 |
| 5 | 状态表与异步事件表每行一个组件测试；隐私文字与面板披露一致 | 组件测试 |
| 6 | 中英双语、红绿主题、键盘（Tab 到 ✦、Enter 打开、Esc 关闭后焦点回到该行 ✦）；390 px 真实 Chrome 实测几何：生效日、汇率与状态不跨行、页面无横向溢出（规则 3） | 真实浏览器慢测 |
| 7 | 首屏 ±0；`FxRates` 路由与 chunk 各 ≤ +1,180 B；面板 ≤ +450 B；其余 ±0 | bundle-measure |
| 8 | 请求评审时 PR 正文已附最终 head 的 Linux bundle 原始数据（规则 8）；未列出的变化已有决定号（规则 10） | PR 正文 |
| 9 | 合并前在最终 head 手动触发 Full 并全绿（D1085 ⑥） | Full run 链接 |
| 10 | 独立 QA 本人在真实 Windows Chrome 走查一个报价单位 100 的即期汇率（含更正）与一个期末汇率（D1084） | QA 回执 |

## 性能、可读性、R3

- 一次只读事务：至多 4 次按索引读取，加上按版本的分页查找；解读请求服务端 < 100 ms（不含 AI）。
- **预算组成（规则 9）**：`FxRates` 路由 = 行内 ✦ 与面板接线 ≈ 450 B、隐私文字（中英）≈ 350 B、“已更新”提示 ≈ 200 B、文案键 ≈ 120 B，余量 60 B，合计 ≤ 1,180 B；chunk 同；面板 = 懒加载披露 ≈ 390 B + 余量 60 B。第一次请求评审前实测；至多补放宽一次。
- 可读性：见 [S57 可读性](S57.md#可读性三份任务书共同要求)。
- R3：需要。迁移：无。

## 不在范围

币种登记与外币科目区块的 ✦；汇率设置（差额科目）✦；汇率走势图；汇率录入校验的修改；已入账单据的重估模拟。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1105 | AI-28 设计：<br>① 新范围 `fxRate`，请求 `{type, currency, validFrom, version, correctedByShown}`，✦ 在汇率页每行；<br>② 一次只读事务读该行、该日最高版本、上一生效汇率与两种小数位；不存在 404，页面期望的最高版本与服务端不符 409，均不调 AI；<br>③ 上下文白名单见 §3，不发备注与记录时间；<br>④ 升降只按每单位外币比较（BigInt 交叉相乘）；“最新版本”不等于“目前正在使用”；用途句按类型分支；折算示例用 `convertToAccounting`；<br>⑤ 带状态表与 a–g 异步事件表；预算首屏 ±0、`FxRates` 路由与 chunk 各 ≤ +1,180 B、面板 ≤ +450 B，其余 ±0 | 设计（PO 提议） | 本文；S57 D1101；D1085；D1102 |
