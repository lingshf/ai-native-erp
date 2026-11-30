# Demo 脚本：v0.24.0 订单与报价的库存商品建议

> **状态：未运行。** 本版 Demo 还没有任何实跑记录，也没有截图。按 S34 行动 3，须使用 CI-05 的依赖包（`scripts/demo/fetch-deps.ps1`）与新 [Demo 模板](../TEMPLATE.md)，并在协调者批准的 D442 时段内运行；RC PR 合并后才申请时段，批准前不在本机运行 node、npm、应用或 Chrome。运行后在同一目录补 `run-through.md`、`shots/`、`logs/`，并在 PR 正文与 CHANGELOG 里把“未运行”改成实际结果。
>
> 预期结果取自 PR [#510](https://github.com/lingshf/ai-native-erp/pull/510) 与 `docs/user/inventory.md`、`docs/user/trade.md`，**以代码和测试为准**；`design/tasks/TORD-09-evidence/` 是开发侧的真实 Chrome 取证脚本（#510 的[取证评论](https://github.com/lingshf/ai-native-erp/pull/510#issuecomment-7254529903)），不等于本版发布 Demo。

## 准备（时段内）

1. 新建临时账套（`erp-demo-<guid>`，绝对路径；端口取不同于 4173 及此前 Demo 的值，例如 4412，开跑前确认空闲）；`node scripts/storage-admin.mjs migrate` 迁到 022；以 `ERP_SQLITE_FILE` 启动。
2. 沿用 [v0.23.0 的 `prepare.mjs`、`run-main.ps1`](../v0.23.0/scripts/) 建公司、科目（含存货科目 1310）、伙伴、税码、过账配置；新增一个库存商品 STOCK、一个费用商品 EXP、一个服务商品 SERVICE、一个停用的库存商品 OLD。这些脚本须按模板第 9、11、18 条在时段前用替身与无浏览器演练验证后才能用于时段。

## 步骤与预期

| # | 操作 | 预期（出处） |
|---|---|---|
| 1 | 打开采购订单页，伙伴方向选采购，商品输入框展开建议 | 列出 EXP 与 STOCK，不列 SERVICE、不列停用的 OLD（`order-option-lists.tsx:15`；`trade-orders-stock.test.tsx:86`） |
| 2 | 切到销售订单 | 列出 SERVICE 与 STOCK，不列 EXP |
| 3 | 打开销售报价页，展开商品建议 | 列出 SERVICE 与 STOCK（`trade-orders-stock.test.tsx:93`） |
| 4 | 采购订单录入 STOCK 5 件，预览并保存 | 保存成功，不检查在库；出现“前往发票页”提示（`order-messages.tsx:45`） |
| 5 | 点“前往发票页” | 直接进入发票页，不弹“草稿未保存”确认（`trade-orders-stock.test.tsx:98`） |
| 6 | 在订单页留一份未保存草稿再离开 | 仍只确认一次（`trade-orders.test.tsx:183`） |
| 7 | 订单详情点“开票”，过账采购发票 | 库存行按剩余数量带入；过账入库并生成成本层（`trade-order-stock-invoicing.test.ts`） |
| 8 | 销售订单 STOCK 10 件（库存只有 5 件）开票并过账 | 保存订单成功；过账被拒绝（库存不足），订单不受影响（同上） |
| 9 | 库存页看 STOCK | 在库 5，与过账一致（[库存与成本](../../user/inventory.md)） |

截图（时段内）：采购订单建议、销售订单建议、报价页建议、保存提示（zh/red、en/green）、390 宽各一张；截图前从页面读取并断言语言、主题、宽度。
