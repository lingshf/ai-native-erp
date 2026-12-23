# 界面流程图

| 图 | 内容 |
| --- | --- |
| [overview.md](overview.md) | 总览：页面导航与主要业务路径 |
| [journal-flow.md](journal-flow.md) | 凭证：草稿 → 预览 → 确认/排队 → 纠错 |
| [trade-flow.md](trade-flow.md) | 贸易：总图、发票与付款、预付/贷项/专用纠错、期间准入、未结项/账龄/GL 核对 |
| [trade-order-flow.md](trade-order-flow.md) | 订单页：列表、预览、保存、查询（v0.6.0）、列表筛选（v0.7.0） |
| [invoice-from-order-flow.md](invoice-from-order-flow.md) | 从订单开票：订单详情的数量与入口、发票页按订单带入（v0.8.0） |
| [invoice-list-filter-flow.md](invoice-list-filter-flow.md) | 发票列表筛选：伙伴、方向、记账日期，应用 / 清除、输入校验、窄屏布局（v0.10.0） |
| [invoice-detail-flow.md](invoice-detail-flow.md) | 发票详情对话框：打开、读取、关闭、内容、390 宽键盘滚动（v0.11.0）；深链接写地址（v0.12.0） |
| [invoice-deeplink-flow.md](invoice-deeplink-flow.md) | 发票深链接与地址栏筛选：带参数打开的判定、有误时的提示、操作如何写地址（v0.12.0） |
| [order-invoice-trace-flow.md](order-invoice-trace-flow.md) | 订单与发票互相追溯：开票状态列、订单页深链接、发票来源订单列、五页统一离开确认（v0.9.0） |
| [legacy-import-flow.md](legacy-import-flow.md) | 旧账导入（M2-03，命令行） |
| [settlement-flow.md](settlement-flow.md) | 付款与收款页：选择与折扣规则、预览与确认、结果未知、刷新列表（v0.21.0；另标注其后 main 的 TSET-01 提示） |
| [period-close-flow.md](period-close-flow.md) | 期末结账向导 |
| [inventory-flow.md](inventory-flow.md) | 库存与成本：总图、销售发票预览与确认、取消与库存页（v0.23.0） |
| [quote-flow.md](quote-flow.md) | 销售报价单：录入、列表、详情、转销售订单（v0.23.0） |
| [ai-flow.md](ai-flow.md) | AI 功能：总图、命令栏到候选再到预填表单、解读面板、首页需要关注、结账清单、核销建议、盘点候选、付款与收款核销候选（AI-13）与解读按钮（v0.25.0 / v0.26.0 / v0.27.0 / v0.28.0）；凭证与库存明细的解读（v0.32.0） |
| [teaching-samples-flow.md](teaching-samples-flow.md) | 教学样例与管理会计：总图、公司创建与切换、差异页、预算（v0.25.0）、7 行目录（v0.26.0）、10 行目录（v0.27.0）、12 行目录（v0.28.0）、13 与 14 行目录及 FA-3、FA-4 直达（v0.29.0）、15 与 16 行目录（v0.30.0）、18 行目录与公司状态（v0.31.0） |
| [budget-calculators-flow.md](budget-calculators-flow.md) | 弹性预算与资本预算：总图与两页细节（v0.27.0） |
| [cash-flow-indirect-flow.md](cash-flow-indirect-flow.md) | 现金流量表补充资料（间接法）：总图与调节细节（v0.27.0） |
| [ratio-analysis-flow.md](ratio-analysis-flow.md) | 财务比率与杜邦分析：总图、比率行与不适用、杜邦细节（v0.28.0） |
| [activity-costing-flow.md](activity-costing-flow.md) | 作业成本法：总图、对照与判定、输入错误与 AI 范围（v0.28.0） |
| [bank-reconciliation-flow.md](bank-reconciliation-flow.md) | 银行存款余额调节表：总图、四类未达账项与计算、输入错误与 AI 范围、FA-3/FA-4/FA-5 直达落地页（v0.29.0） |
| [process-costing-flow.md](process-costing-flow.md) | 分步法（约当产量）：总图、两种方法的计算、不适用与边界、输入错误与 AI 范围（v0.29.0） |
| [bad-debt-allowance-flow.md](bad-debt-allowance-flow.md) | 坏账准备（账龄分析法，FA-7）：总图、计提转回与无需调整、账面价值与准备比例、输入错误与 AI 范围（v0.30.0） |
| [special-order-flow.md](special-order-flow.md) | 特殊订单决策（MA-9）：总图、剩余产能与机会成本、决定与最低可接受单价、输入错误与 AI 范围（v0.30.0） |
| [inventory-costing-flow.md](inventory-costing-flow.md) | 存货计价方法对照（FA-8）：总图、三种方法怎样算、输入限制与错误、AI 范围（v0.31.0） |
| [make-or-buy-flow.md](make-or-buy-flow.md) | 自制或外购决策（MA-10）：总图、相关成本、决定与最高可接受外购单价、输入错误与 AI 范围（v0.31.0） |
| [inventory-write-down-flow.md](inventory-write-down-flow.md) | 存货跌价准备（FA-9）：总图、逐项计算、输入错误与 AI 范围（v0.32.0） |
| [keep-or-drop-flow.md](keep-or-drop-flow.md) | 亏损产品是否停产（MA-11）：总图、产品损益、决定、输入错误与 AI 范围（v0.32.0） |
| [product-mix-flow.md](product-mix-flow.md) | 限制资源下的产品组合（MA-12）：总图、排序与分配、利润与对照、输入错误与 AI 范围（v0.32.0） |
| [profit-appropriation-flow.md](profit-appropriation-flow.md) | 利润分配与留存收益（FA-10）：总图、提取基数与盈余公积、股利与期末余额、AI 范围（v0.32.0） |
| [investment-center-flow.md](investment-center-flow.md) | 投资中心业绩评价（MA-13）：总图、ROI 与剩余收益、决策与目标不一致、输入错误与 AI 范围（v0.33.0） |
| [transfer-pricing-flow.md](transfer-pricing-flow.md) | 转移定价（MA-14）：总图、区间、三种口径与决定、输入错误与 AI 范围（S47） |
| [order-interpret-flow.md](order-interpret-flow.md) | 订单的 ✦ AI 解读（AI-16）：总图、发送的白名单、开票数量、错误与键盘（v0.33.0） |
| [quote-invoice-list-interpret-flow.md](quote-invoice-list-interpret-flow.md) | 报价详情、发票列表与订单列表的 ✦ AI 解读（AI-17、AI-18、AI-19）：总图、三个白名单、筛选与币种上限、错误（v0.34.0） |
| [deferred-tax-flow.md](deferred-tax-flow.md) | 所得税费用与递延所得税（FA-11）：总图、应纳税所得额与结果、输入错误与 AI 范围（v0.35.0） |
| [job-costing-flow.md](job-costing-flow.md) | 分批法（MA-15）：总图、订单状态与成本去向、差额（v0.35.0） |
| [quote-list-invoice-detail-interpret-flow.md](quote-list-invoice-detail-interpret-flow.md) | 报价列表与发票详情的 ✦ AI 解读（AI-20、AI-21）：总图、报价列表、发票详情与 Esc（v0.35.0） |
| [costing-postings-flow.md](costing-postings-flow.md) | 成本结转过账（GL-COST-01）：总图、凭证行与差额、拒绝原因、重复与冲销（v0.36.0）；分步法与作业成本法来源、总账核对（GL-COST-04/05）、运行详情 ✦（AI-22）（v0.37.0） |
| [debt-investment-flow.md](debt-investment-flow.md) | 债权投资（摊余成本，FA-15）：总图与细节（v0.37.0） |
| [fvoci-debt-flow.md](fvoci-debt-flow.md) | 其他债权投资（FVOCI，FA-16）：总图与细节（v0.37.0） |
| [fair-value-investment-flow.md](fair-value-investment-flow.md) | 交易性金融资产与 FVOCI 权益（FA-17）：总图与细节（v0.37.0） |
| [expected-credit-loss-flow.md](expected-credit-loss-flow.md) | 债权投资减值三阶段（FA-18）：总图与细节（v0.37.0） |
| [bond-payable-flow.md](bond-payable-flow.md) | 可转换公司债券（发行方，FA-19）：总图与细节（v0.37.0） |
| [fixed-asset-depreciation-flow.md](fixed-asset-depreciation-flow.md) | 固定资产折旧方法（FA-20）：总图与细节（v0.37.0）；工作量法（v0.38.0） |
| [variable-costing-flow.md](variable-costing-flow.md) | 变动成本法与完全成本法（MA-16）：总图、样例数字、无结果情形与 AI 范围（v0.38.0） |
| [revenue-recognition-flow.md](revenue-recognition-flow.md) | 收入确认五步法（FA-21）：总图、样例数字、差额称呼与 AI 范围（v0.38.0） |
| [s56-s57-interpret-flow.md](s56-s57-interpret-flow.md) | 会计事件、汇率逐行、科目逐行的 ✦ AI 解读（AI-26、AI-28、AI-27）（v0.38.0） |
| [support-allocation-flow.md](support-allocation-flow.md) | 辅助生产费用分配（MA-17）：总图、样例数字、输入规则与 AI 范围（v0.39.0） |
| [intangible-assets-flow.md](intangible-assets-flow.md) | 无形资产与研发支出（FA-22）：总图、支出去向、减值与 AI 范围（v0.39.0） |
| [joint-products-flow.md](joint-products-flow.md) | 联产品成本分配（MA-18）：总图、样例数字、加工决策与 AI 范围（v0.39.0） |
| [earnings-per-share-flow.md](earnings-per-share-flow.md) | 每股收益（FA-23）：总图、样例数字与稀释判定（v0.40.0） |
| [cash-budget-flow.md](cash-budget-flow.md) | 季度现金预算（MA-19）：总图、借还规则、年末状态与样例数字（v0.40.0） |
| [provisions-flow.md](provisions-flow.md) | 预计负债与或有负债（FA-24）：总图、档位与计量、样例数字（v0.40.0） |
| [economic-order-quantity-flow.md](economic-order-quantity-flow.md) | 经济订货量与再订货点（MA-20）：总图、选取订货量、样例与自定批量（v0.40.0） |
| [high-low-flow.md](high-low-flow.md) | 高低点法（MA-21）：总图、算法、四行说明、样例数字与 ✦ 解读（v0.41.0） |
| [trade-config-interpret-flow.md](trade-config-interpret-flow.md) | /trade 贸易主数据逐行 ✦ 解读（AI-31）：总图、服务端拒绝、回答内容与面板行为（v0.41.0） |
| [demo-answer-length-guard-flow.md](demo-answer-length-guard-flow.md) | ✦ 演示回答长度保护（D990，AUDIT-13）：总图、搜索方法与用户可见变化（v0.41.0） |
| [sales-mix-flow.md](sales-mix-flow.md) | 多产品本量利 MA-22：总图与细节图（v0.42.0） |
| [government-grant-flow.md](government-grant-flow.md) | 与资产相关的政府补助 FA-26：总图与细节图（v0.42.0） |
| [deferred-tax-direction-flow.md](deferred-tax-direction-flow.md) | FA-11 ✦ 回答方向措辞（v0.42.0） |
| [borrowing-costs-flow.md](borrowing-costs-flow.md) | 借款费用资本化（FA-25）：总图、中断与资本化月数、样例数字（v0.40.0） |
| [bank-statements-flow.md](bank-statements-flow.md) | 银行对账单（FG-26）：总图、页面与地址、状态（v0.43.0 候选） |
| [bank-statements-detail-flow.md](bank-statements-detail-flow.md) | 银行对账单细节：登记、导入预览与确认、自动与手动匹配、调整更正冲销、对账汇总与完成、✦ 解读（v0.43.0 候选） |
| [cash-forecast-flow.md](cash-forecast-flow.md) | 现金预测（FG27-A，只读）：总图、假设与截点、✦ 解读、低于零（v0.43.0 候选） |
| [investment-property-flow.md](investment-property-flow.md) | 投资性房地产（FA-27）：总图、输入与错误、样例数字与 ✦ 解读（v0.43.0 候选） |
| [asset-group-impairment-flow.md](asset-group-impairment-flow.md) | 资产组减值与商誉（FA-28）：总图、先冲商誉再分摊、样例数字与 ✦ 解读（v0.43.0 候选） |
| [cost-of-capital-flow.md](cost-of-capital-flow.md) | 加权平均资本成本（MA-23）：总图、输入范围、算法、样例数字与 ✦ 解读（v0.43.0 候选） |
| [deferral-accrual-flow.md](deferral-accrual-flow.md) | 摊销计划与应计：总图、计划新建与逐期过账、应计到冲回、待冲回处理与关账拦截（v0.44.0 候选） |
| [debt-restructuring-flow.md](debt-restructuring-flow.md) | 债务重组（FA-30）：总图、输入与方式切换、结果与 ✦ 解读、样例数字（v0.45.0 候选） |
| [nav-flow.md](nav-flow.md) | 侧栏导航：总图、分组与折叠、搜索、收藏与最近使用（v0.44.0 候选） |
| [dimension-interpret-flow.md](dimension-interpret-flow.md) | 维度配置每行 ✦ 解读（AI-29）：总图、服务端拒绝与面板行为（v0.39.0） |
| [trade-interpret-s52-s55-flow.md](trade-interpret-s52-s55-flow.md) | 付款核销、贸易调整与明细账的 ✦ AI 解读（AI-23、AI-24、AI-25）：总图与三个白名单（v0.37.0） |
| [consolidation-elimination-flow.md](consolidation-elimination-flow.md) | 合并抵销（FA-13）：总图、样例数字、不出结果的情形（v0.36.0） |
| [lease-liability-flow.md](lease-liability-flow.md) | 租赁负债（FA-14）：总图、样例数字、付款时点与边界（v0.36.0） |
| [fx-flow.md](fx-flow.md) | 外币：总图与细节图（v0.25.0） |
| [tax-settlement-flow.md](tax-settlement-flow.md) | 月度税结算（v0.25.0） |
| [stocktake-flow.md](stocktake-flow.md) | 库存盘点与实物退货（v0.25.0） |
| [teaching-toggle.md](teaching-toggle.md) | 教学说明开关 |
| [ui-shell-and-templates.md](ui-shell-and-templates.md) | UI-1 外壳、导航与页面模板 |
| [migration-page-flow.md](migration-page-flow.md) | 迁移核对页与 D26 门禁 |
| [lessor-lease-and-pricing-flow.md](lessor-lease-and-pricing-flow.md) | 企业价值评估（MA-32）、产品定价（MA-33）、出租人租赁（FA-38）（v0.51.0） |
| [fair-value-portfolio-risk-flow.md](fair-value-portfolio-risk-flow.md) | 公允价值计量（FA-40）、投资组合的风险与报酬（MA-38）（v0.53.0 候选） |

图以 Mermaid 编写。各行标注了版本的，以该版本的界面为准；未标注的是 v0.3.0 的界面，之后可能有变化，以[界面指南](../user/ui-guide.md)和代码为准。
