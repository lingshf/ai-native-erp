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

### 2. 服务端（一次只读事务，读取次数有上界）

- 新只读应用函数，在**一次**读事务内按索引读取，至多 4 次，不扫描分页：
  1. **该行**：`fxRates(company, { type, currency, from: validFrom, to: validFrom, cursor: \`${validFrom}.${version − 1}\`, limit: 1 })`，取第一行并核对 `version` 完全相等；不等或无行 → 404。仓储层的游标只按“生效日.版本”切分，版本 0 也可用（HTTP 契约的游标正则不经过这里）；这是一次主键范围读，只取 1 行（`LIMIT 2`）。
  2. **该日最高版本**：`effectiveFxRate(company, type, currency, validFrom)`。第 1 步已证明该日有行，所以它返回的就是该日最高版本那一行（版本、汇率、报价单位一并取得），不再调用 `latestFxRateVersion`。页面期望值为 `correctedByShown ?? version`，与该行版本不等 → 409（`CONFLICT`）。404 与 409 都不调 AI。
  3. **上一生效汇率**：`effectiveFxRate(validFrom − 1 天)`（可能为 null）。
  4. 外币与本币的小数位（现有读取函数）。
- 不新写 SQL、不加仓储方法；上述调用不满足时停下报 PO。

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

每行一个 `InterpretButton`，`key = 公司 + type + currency + validFrom + version`（不含 `correctedByShown`，更正状态变化走“已更新”）；页面只用 D1106 的 `onPanel` 记录“哪一行的面板打开、是否在途、已回答基准、是否 409”，不观察 DOM。

| 状态 | 触发 | ✦ | 说明 |
| --- | --- | --- | --- |
| 未选币种 / 无汇率 | 列表为空 | 不显示 | — |
| 版本表已渲染 | 数据就绪 | 每行可用 | `aria-label` 带生效日与版本 |
| 某行面板打开 | 点该行 ✦ | 该行可用（再按即收起）；**其他行 ✦ `aria-disabled`**，`title`“先收起当前解读” | 页面同时至多一个面板 |
| 解读中 | `onPanel.pending = true` | 该行 ✦ 也 `aria-disabled`（规则 12） | 面板内“取消”与 Esc / “收起”仍可用；录入表单、筛选与“下一页”不受影响 |
| 已更新 | `answered` 非空且其 `correctedByShown` ≠ 该行当前显示的更正版本 | — | 面板上方标“汇率已更新，请重新解读” |
| 未加载的更高版本（409） | `onPanel.error = "conflict"` | — | 页面在版本表上方显示“该生效日还有更高版本未加载：请按‘下一页’加载后再解读”，并让“下一页”可见；加载后该行显示“被 vN 更正”，再按面板的“发送”即用新的 `correctedByShown` 请求（发送时读页面的当前目标） |
| 404 / 其他 4xx | — | — | 通用 `AiErrorBar` |
| 该行离开列表 | 切换类型 / 币种 / 区间，或录入后列表回到第一页且该行不在其中 | — | 按钮卸载：面板关闭、在途请求中止、回答丢弃 |

### 6. 异步事件 × 状态表（S57 规则 11）

- **业务键** = `公司 + type + currency + validFrom + version + correctedByShown`（页面当前键取该行当前显示值）；**请求实例**由共用 hook 判定（D1106 ③）；**已回答基准** = `onPanel.answered`。
- 提示 ⇔ `answered ≠ null` 且其业务键 ≠ 该行当前业务键。发送开始、失败、收起、卸载时 `answered = null`。

| # | 事件（可达路径） | 期望 | 组件测试要点 |
| --- | --- | --- | --- |
| a1 | 解读 v1 在途时，在录入表单为同一生效日录入 v2，该行仍在列表中，然后放行 | 回答显示，并标“已更新”（该行现在显示“被 v2 更正”） | 放行前断言无回答 |
| a2 | 解读在途时切换币种（或类型、区间），再放行 | 新列表中没有面板与回答；旧请求已中止 | — |
| a3 | 解读行 X 在途时按 Esc 收起，点行 Y 的 ✦ 并发送；先放行 X，再放行 Y | 只显示 Y 的回答，任何时刻都不出现 X 的回答 | 两个挂起请求 |
| b | 同键迟到：解读 X、按“取消”、再发送 X；先放行第一次，再放行第二次 | 第一次不被采纳；第二次被采纳 | 两个回答文字不同 |
| c | “已更新”后再按发送并成功 | 发送开始即隐藏提示与旧回答；回答到达后无提示 | 断言请求体的 `correctedByShown` 为新值 |
| d | 409 恢复：页面显示“当前”，服务端返回 409；按“下一页”加载出 v2，再按发送 | 409 后显示上方提示、无回答；加载后该行为“被 v2 更正”；再发送的请求体 `correctedByShown = 2`，回答显示、无提示 | 下一页与解读都用可控请求 |
| d2 | 重发失败（500） | 错误条；无回答、无提示；该行 ✦ 恢复可用 | — |
| e | 等待中把焦点移到录入表单的汇率输入框，再放行 | 回答显示；`document.activeElement` 仍是该输入框 | — |
| f | 有回答（或有提示）时收起再打开同一行 | 面板空白、无提示、不自动发送 | 断言打开后无请求发出 |
| g | 解读在途时在外壳切换公司，再放行 | 新公司页面没有面板与回答；旧请求已中止 | 按钮 key 含公司 |

每行一个用可控挂起请求（先发出、后放行）的组件测试；PR 正文列“行 → 测试名”。

## 冲突域

专属：`FxRates.tsx`、`web/src/fx/**`、`ai-interpret-scopes/fx-rate.ts`、新只读应用函数、演示回答与披露文件。共用（只追加）：解读注册文件（后合并者把范围总数加一）、`scripts/test-shard-weights.json`。不改：`core/src/domain/fx.ts`、`infra/src/storage/fx-rates.ts`、仓储与 SQL、教材共享面；共用解读代码由乙线的 AI-27a（D1106）先改，本项请求评审前 rebase 到其后，此后不再改 `interpret-panel.tsx`、`interpret-button.tsx`、`use-interpret.ts`。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 即期与期末各一例、已更正与未更正各一例、有与无上一生效日各一例：上下文逐键等于白名单；序列化上下文不出现备注与记录时间 | 服务端单测 |
| 2 | 不存在 404（含版本 1 与中间版本缺失两例）；`correctedByShown ?? version` ≠ 该日最高版本 → 409（含“页面显示当前但更高版本在未加载分页”）；格式错误 400；均不调 AI；该日有 150 个版本时解读第 1、第 75 版各只做 1 次按游标的 `fxRates` 读取（`limit: 1`），不做分页循环 | 服务端单测（对仓储调用计数） |
| 3 | `trend` 用交叉相乘：0.05 / 1 对 5.00 / 100 为 `flat`；5.10 / 100 对 0.05 / 1 为 `up`；`example` 等于 `convertToAccounting` 的结果（含一个 .5 进位例） | 服务端单测 |
| 4 | 论断清单逐条由数据判定；每个反例输入下不出现对应句子 | 演示测试 |
| 5 | 状态表与异步事件表每行一个组件测试（含 a3 的换行、b 的同键迟到、d 的 409 → 下一页 → 重发恢复、e 的焦点不移、g 的切换公司）；同时至多一个面板；隐私文字与面板披露一致 | 组件测试 |
| 6 | 中英双语、红绿主题、键盘（Tab 到 ✦、Enter 打开、Esc 关闭后焦点回到该行 ✦）；390 px 真实 Chrome 实测几何：生效日、汇率与状态不跨行、页面无横向溢出（规则 3） | 真实浏览器慢测 |
| 7 | 首屏 ±0；`FxRates` 路由与 chunk 各 ≤ +1,180 B；面板 ≤ +450 B；其余 ±0 | bundle-measure |
| 8 | 请求评审时 PR 正文已附最终 head 的 Linux bundle 原始数据（规则 8）；未列出的变化已有决定号（规则 10） | PR 正文 |
| 9 | 合并前在最终 head 手动触发 Full 并全绿（D1085 ⑥） | Full run 链接 |
| 10 | 独立 QA 本人在真实 Windows Chrome 走查一个报价单位 100 的即期汇率（含更正）与一个期末汇率（D1084） | QA 回执 |

## 性能、可读性、R3

- 一次只读事务：固定 4 次按索引读取（该行 1 次游标读、该日最高版本 1 次、上一生效日 1 次、小数位），与该日版本数无关；解读请求服务端 < 50 ms（不含 AI）。
- **预算组成（规则 9）**：`FxRates` 路由 = 行内 ✦ 与面板接线 ≈ 450 B、隐私文字（中英）≈ 350 B、“已更新”与 409 恢复提示 ≈ 200 B、文案键 ≈ 120 B，余量 60 B，合计 ≤ 1,180 B；chunk 同；面板 = 懒加载披露 ≈ 390 B + 余量 60 B。第一次请求评审前实测；至多补放宽一次。
- 可读性：见 [S57 可读性](S57.md#可读性三份任务书共同要求)。
- R3：需要。迁移：无。

## 不在范围

币种登记与外币科目区块的 ✦；汇率设置（差额科目）✦；汇率走势图；汇率录入校验的修改；已入账单据的重估模拟。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1105 | AI-28 设计：<br>① 新范围 `fxRate`，请求 `{type, currency, validFrom, version, correctedByShown}`，✦ 在汇率页每行；<br>② 一次只读事务按索引固定读取：该行用 `fxRates` 游标 `validFrom.(version−1)`、`limit: 1` 并核对版本相等，该日最高版本用 `effectiveFxRate(validFrom)`，另读上一生效汇率与两种小数位；不做分页扫描；不存在 404，页面期望的最高版本与服务端不符 409，均不调 AI；<br>③ 上下文白名单见 §3，不发备注与记录时间；<br>④ 升降只按每单位外币比较（BigInt 交叉相乘）；“最新版本”不等于“目前正在使用”；用途句按类型分支；折算示例用 `convertToAccounting`；<br>⑤ 带状态表与 a–g 异步事件表：按钮 key = 公司 + 类型 + 币种 + 生效日 + 版本；同时至多一个面板，换行须先收起；“已更新”只由 D1106 `answered` 判定；409 由 `onPanel.error = "conflict"` 提示用户按“下一页”加载更高版本后再发送；<br>⑥ 预算首屏 ±0、`FxRates` 路由与 chunk 各 ≤ +1,180 B、面板 ≤ +450 B，其余 ±0；请求评审前 rebase 到 AI-27a（D1106）之后 | 设计（PO 提议） | 本文；S57 D1101；D1085；D1102 |
