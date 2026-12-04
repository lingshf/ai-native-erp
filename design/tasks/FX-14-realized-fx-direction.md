# FX-14 外币：已实现损益方向由服务端标记

- Sprint：S38（[S38](S38.md) 第 6 项，D876 ③）　来源：[FX-13 任务书](FX-13-fx-accounting-totals.md)与 D828 ④（[S36](S36.md#决定)）：[#587](https://github.com/lingshf/ai-native-erp/pull/587) 评审记下“已实现损益方向标记”，不并入 FX-13，另列本任务
- 依赖：FX-08a（[#587](https://github.com/lingshf/ai-native-erp/pull/587)，已合并）。与 FX-13b（已合并）无共用文件
- 类型：服务 + 契约 + 页面　优先级：P3　**无迁移**，不占 D685 迁移槽；需要 R3（界面）

## 1. 问题

结算与动作的预览、回执里，每个未结项带一行 `{ itemId, histAccMinor, unrealizedAccMinor, realizedAccMinor }`（`domain/trade-documents.ts` 的 `TradeFxItemShare`，契约 `contracts/trade-documents.ts` 的 `fxItemShare`）。`realizedAccMinor` 是带符号的会计币金额，但**正负号的含义随未结项方向而变**：领域规则 `domain/fx-settlement.ts` 的 `effectOf` 写明，借方余额项目（AR 发票、AP 预付）为正是收益，贷方余额项目（AP 发票、AR 预收）为正是损失；冲销与取消的镜像行（`trade-action-fx.ts` 的 `mirrorFxRows`）又把金额取反。

页面 `web/src/trade-fx/realized-kpi.tsx` 只把各行相加，**正数一律写“已实现收益”**。所以：
- AP 发票付款时汇率上升（多付了会计币）：服务端过账为汇兑损失，页面却写“已实现收益”；
- 同一笔结算里一张 AR 收益与一张 AP 收益会互相抵消，页面显示的净额既不是收益也不是损失；
- 冲销一笔收益时，页面按镜像的符号判断，AP 一侧同样反了。

总账没有错（过账走 `realizedLine(settings, amount, effect)`，用的是领域算出的 `effect`）；错的是页面对符号的猜测。修法是让服务端把领域已经算出的方向一起返回，页面不再猜。

## 2. 设计

**设计**，见 D895、D896：

1. **契约**：`fxItemShare` 加必填 `realizedEffect: "gain" | "loss" | "none"`（`TradeFxItemShare` 同步；OpenAPI 同步）。`realizedAccMinor` 不改名、不改符号，保持向后可读；`realizedAccMinor = 0` 时必为 `none`，非 0 时必不为 `none`（契约 `superRefine` 检查）。所有带这一形状的响应都带：结算预览与回执（`fxSettlementSchema.items`）、动作预览与回执中带项目份额的形状（核销、取消与冲销的镜像）。
2. **方向的来源**（只在服务端算，一处规则）：
   - 结算：直接用领域结果 `shares.realizedEffect`（`trade-settlement-fx.ts`，已在过账时使用）。
   - 核销（贷项或预收付冲发票）：目标行用 `shares.differenceEffect`（与过账同一个值）；来源行 `realizedAccMinor` 为 0，`none`。
   - 取消与冲销的镜像：按“这一次过账对损益的影响”给方向，即对取反后的金额按项目方向重新求 `effectOf`：原来是收益，镜像就是 `loss`；原来是损失，镜像就是 `gain`。这样页面显示与这次冲销凭证在总账上的方向一致（冲销收益 = 借记汇兑收益科目）。镜像需要每行未结项是借方余额还是贷方余额（与 `effectOf` 的 `gainWhenPositive` 同一判断）：`mirrorFxRows` 的调用处已知被冲销的结算或动作；现有读取不带方向时，在读原份额行的同一查询里追加只读字段，一次批量，不逐项查询。
   - `effectOf` 从 `domain/fx-settlement.ts` 导出（目前是模块内函数），供镜像使用，规则只写一处。
   - 已存的份额行（`trade-fx-settlement-repository.ts`、`storage/fx-settlement-amounts.ts`）不加列：方向可由项目方向与金额推出，**不加迁移**。
3. **页面**（`realized-kpi.tsx`）：输入改为 `{ realizedAccMinor, realizedEffect }[]`；按 `realizedEffect` 分别汇总绝对值，“已实现收益”与“已实现损失”各占一格，各自为 0 时不显示，两者都为 0 时整个 KPI 不显示。不再根据符号判断，不显示净额（收益与损失分属两个科目，不互相抵消）。文字沿用 `tfx.realizedGain`、`tfx.realizedLoss`（`ui/trade-fx-labels.ts`），不靠颜色区分，不新增颜色。
4. **使用者**：`trade-settlements/settlement-fx-summary.tsx` 与 `trade-adjustments/action-result-tab.tsx`（经 `fx-lazy.tsx`、`fx-entry.ts` 懒加载）只改传入的字段，布局不变。

## 3. 冲突域

- core：`contracts/trade-documents.ts`（`fxItemShare` 与相关 schema）及其 OpenAPI 片段、`domain/trade-documents.ts`（`TradeFxItemShare`）、`domain/fx-settlement.ts`（只导出 `effectOf`）、`application/trade-settlement-fx.ts`、`application/trade-action-fx.ts`；
- infra：如镜像需要读项目方向，只在 `infra/src/storage/fx-settlement-amounts.ts` 或 `fx-amounts.ts` 追加只读字段；测试 `infra/test/**/fx-settlement*.test.ts`、动作测试；
- web：`web/src/trade-fx/realized-kpi.tsx`、`trade-settlements/settlement-fx-summary.tsx`、`trade-adjustments/action-result-tab.tsx`（只改传参）及其测试（`fx-amounts-display.test.tsx`、`fx-entry-recovery.test.tsx`）；
- 不碰：过账规则与凭证行（`realizedLine` 不变）、存储表结构、重估、账龄、AI 文件。与 FAMA-10、AI-11、AI-12 不相交；与 FX-13b 已合并，无冲突。

## 4. 手算夹具

测试自建公司，会计币种 CNY，2 位小数；USD 汇率按日维护；不读真实旧账。

| 例 | 未结项 | 入账汇率 | 结算汇率 | 原币 | `realizedAccMinor` | 预期方向 | 总账 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| E1 | AR 发票 | 7.10 | 7.20 | 收 1,000.00 USD | +100.00 | `gain` | 贷记汇兑收益 100.00 |
| E2 | AR 发票 | 7.10 | 7.00 | 收 1,000.00 USD | −100.00 | `loss` | 借记汇兑损失 100.00 |
| E3 | AP 发票 | 7.10 | 7.20 | 付 500.00 USD | 按领域符号（贷方余额，多付为正） | `loss` | 借记汇兑损失 50.00 |
| E4 | AP 发票 | 7.10 | 7.00 | 付 500.00 USD | 按领域符号 | `gain` | 贷记汇兑收益 50.00 |
| E5 | 同一客户两张 AR 发票 A、B 各 1,000.00 USD，一次收款 2,000.00 USD | A 7.10、B 7.30 | 7.20 | 收 2,000.00 USD | A +100.00、B −100.00 | A `gain`、B `loss` | 收益 100.00、损失 100.00（现状页面相加为 0，KPI 整个不显示） |
| E6 | USD 预收冲 AR 发票（核销），预收汇率 7.00、发票汇率 7.10 | — | — | 1,000.00 USD | 目标行为差额 | 与凭证的汇兑行方向一致 | 借记汇兑损失 100.00（预收按 7.00、发票按 7.10，冲销时差额为损失） |
| E7 | 冲销 E1 的结算 | — | — | — | −100.00 | `loss` | 借记汇兑收益 100.00（冲回收益） |
| E8 | 冲销 E3 的结算 | — | — | — | 取反 | `gain` | 冲回损失 |

E3、E4 的 `realizedAccMinor` 符号不写死，由领域决定；测试断言的是方向与金额绝对值，以及方向与总账一致。

## 5. 验收标准

1. **方向与总账一致**（HTTP 测试，`infra`）：E1–E8 每一例，预览与回执中每行的 `realizedEffect` 与这次凭证上汇兑行的科目与借贷一致：`gain` ⇔ 贷记已实现汇兑收益科目（冲销时为借记该科目冲回），`loss` ⇔ 借记已实现汇兑损失科目（冲销时为贷记冲回），`none` ⇔ 没有已实现汇兑行；金额绝对值等于该行 `|realizedAccMinor|`。断言以凭证行为独立依据，不由被测的方向代码推出。
2. **手算常数**：E1、E2 的 `realizedAccMinor` 分别为 +100.00、−100.00；E3、E4 的绝对值为 50.00；E7 为 −100.00 且 `loss`；E3 的方向为 `loss`（这是本任务要修的情形）。
3. **契约**：`realizedEffect` 必填；`realizedAccMinor = 0` 而方向不为 `none`、或非 0 而为 `none` 时契约解析失败（单元测试）；OpenAPI 与 zod 同步（现有 OpenAPI 一致性测试通过）。
4. **预览与回执相同**：同一操作的预览与回执，每行 `realizedEffect` 相同。
5. **页面**（web 测试）：
   - 只有 E3 一行时显示“已实现损失 50.00”，不出现“已实现收益”（现状会写收益，改前失败）；
   - E5 时同时显示“已实现收益 100.00”与“已实现损失 100.00”（现状两者相加为 0，KPI 不显示，改前失败）；
   - E7 时显示“已实现损失 100.00”；
   - 全为 `none` 时不显示 KPI；
   - 中英文案齐全；红绿主题下只用现有类名，文字区分收益与损失（不只靠颜色）。
6. **现有测试**：`fx-amounts-display.test.tsx`、`fx-entry-recovery.test.tsx` 与 infra 结算、动作测试的夹具补 `realizedEffect`，现有断言只改形状，不删；PR 逐条列出。
7. **不改过账**：E1–E8 的凭证行与改前逐行相同（同一夹具在 base 与 head 各跑一次，比较凭证行哈希）。

## 6. 测试、预算与 R3

**测试**：core 单元测试（契约约束、镜像方向）；infra HTTP 测试（验收 1、2、4、7，加在现有外币结算与动作测试旁，≤ 20 s）；web 组件测试（验收 5、6）。不加慢测。

**性能**：只多一个字段与一次按项目的方向判断；外币结算与动作的现有 Bench 门槛不变（`fx-settlement-bench.ts` 等，head 跑一次核对）。镜像需新增读取时，冲销现有 Bench head ≤ 同次 base × 1.1 + 50 ms（D873 口径）。

**打包**：外币懒加载块（`fx-entry`）≤ +150 B；结算页、动作页路由各 ≤ +100 B；首屏 ±0（D454、D815）；其余 ±0。

**迁移**：不加。**R3**：需要（界面，D838）：中、英各一张 AP 付款产生损失的结算回执（显示“已实现损失”）、一张同时有收益与损失的结算、一张冲销收益的动作回执；红绿主题各一张。

## 7. 不在范围

- 改汇兑收益、损失科目或过账规则；改存储表；给重估加方向（重估运行已分收益与损失，D877）。
- 在其他页面（账龄、对账、发票详情）显示已实现损益。
