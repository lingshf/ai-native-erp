# v0.23.0 RC1 Demo 运行记录（D673）

## SHA 角色

| 角色 | SHA |
|---|---|
| 产品基线 | `4a93b76558dddc7517cdb4f695f954686ca57dc5`（main Full 46241118845） |
| 被运行的工作树 HEAD | `bf78770536be27143c146f1dba096122266022f7`（RC 分支；比产品基线只多文档与 Demo 脚本） |
| 最终 PR head | 本记录与截图提交之后的 head，见 PR 正文 |

## 运行

- 2026-11-29 00:24（-08:00），端口 **4411**（未用 4173），临时账套在 `%TEMP%\erp-demo-<guid>`，运行后列出文件与 SHA-256 并删除（`logs/run-main.log`）。账套 `demo.sqlite` 712704 B，SHA-256 `AF06D2819DB0A413DED342BFE6AAAA9DFEDE0CB12ED5413DBF0911F9163E3D26`（另有 `-wal`、`-shm`、4 个 0 字节 `.users` 文件，见日志）。
- 运行前一次无浏览器空跑（`-SkipCapture`，端口 4411）：步骤 2 返回 405，**当时未诊断**（不能据此认为 PUT 不被支持）；我当场把脚本改成 POST，这次改动是错的。**正式运行只一次。**
- 命令：`run-main.ps1 -Shots docs\demo\v0.23.0\shots -Port 4411`（脚本在 `scripts/`）。账套经 `storage:admin migrate` 迁到 022，再由 `prepare.mjs`（含存货科目 1310）与 `seed-trade.mjs` 预置，其余步骤走 HTTP API。
- 退出码 1：因下表步骤 2 的预期未满足；原始 JSON 共 23 条 API 步骤（含 2b 新增服务商品），22 条符合预期；浏览器截图 12 张全部成功（页面标题、语言、主题、宽度来自页面读取，`overflowPx` 均为 0，无页面错误或 4xx/5xx 响应记录，见 `logs/shots-log.json`）。

## 步骤 2 根因（评审指出，D674 后更正）

步骤 2 是脚本请求方法错误，不是产品缺陷：更新已保存商品应在同一集合 URL 上用 `PUT` 并带 `expectedRevision: 1`，而 `POST` 用于创建（修订 0），路由在 `packages/infra/src/http/trade-master.ts:56` 直接返回 400。同基线 `packages/infra/test/http/trade-master.test.ts:424–430` 对有效 PUT 断言 `typeLocked`。脚本已改回 `PUT`，**但没有重跑**，所以这一步至今仍无实跑证据；历史的 400 与退出码 1 保留如上。

## D674 按锁定依赖复跑：未执行

按 D674 在本工作树用 `npm ci --registry=https://registry.npmjs.org/`（只对该命令生效）重试一次：仍在下载 `vitest-5.1.2.tgz` 时 `ERR_SSL_SSL/TLS_ALERT_HANDSHAKE_FAILURE`（SSL alert 40）失败，按指示不复跑 Demo。本次 Demo 证据因此仍是下列偏差 1 的旧依赖运行，由协调者接受为本次例外。

## 偏差（如实记录）

1. **依赖没有按锁文件 `npm ci` 安装。** 锁文件要求 `vitest 5.1.2`，本机包源 `packagefeedproxy.microsoft.io` 返回 404（没有该版本），公共 registry 握手失败，`npm ci` 三次（含 D674 的一次）均失败。改为把 `demo22-app` 的 `node_modules`（vitest 5.1.0、vite 8.3.6、copilot-sdk 1.0.31，即 v0.22.0 的依赖）复制过来再 `npm run build`，所以本次运行**用的 vite 与 SDK 不是 RC 锁定的版本**（8.3.8 / 1.0.34）。Demo 只覆盖库存与报价，没有验证 Dependabot 依赖升级。
2. 复制时 `robocopy /MIR` 跟随了 `node_modules/@erp/*` 的 junction，把另一棵工作树的 `packages` 覆盖到本工作树的未提交文件上；我用 `git checkout -- .` 与 `git clean` 恢复后重建，`git status` 为空，HEAD 未变。源工作树只读，不受影响。
3. 没有走 `slot-run`、进程快照与 SR-X6 记录（D673 只批准单次运行，没有安排完整时段流程）。
4. **截图拍摄顺序**：API 步骤全部（含取消）完成之后才拍截图，所以库存页截图里“在库 0”，报价页里 Q-DEMO-1 已是“已转订单”。库存 2 件、成本层、核对表等中间状态只在 `logs/demo-log.json` 的响应里，没有对应截图。要看中间状态的截图需要再跑一次，本次没有。

## 步骤结果（`logs/demo-log.json` 为原始响应）

| # | 步骤 | 结果 |
|---|---|---|
| 1 | 新增库存商品 STOCK（存货 1310、销货成本 5000） | 201，符合预期 |
| 2 | 把已保存的库存商品改类型 | **未验证（脚本错误）**：脚本用 POST 发 `expectedRevision: 1`，被路由直接 400 `INVALID_REQUEST`；应为 PUT。脚本已改为 PUT，未重跑；`typeLocked` 以 `packages/infra/test/http/trade-master.test.ts:424–430` 的测试为准 |
| 3–4 | 采购发票 5 件，预览与过账 | 200 / 201；成本层 L1，入库成本 5000（即 50.00） |
| 6、9 | 销售发票 3 件，预览与过账 | 200 / 201；出库成本 3000、毛利 6000，一次消耗 L1 的 3 件 |
| 7 | 销售 10 件（库存 2 件） | 400，`INSUFFICIENT_STOCK`，可用 2、需求 10 |
| 8 | 销售记账日期取当月 1 日（早于入库日） | 400，`INVENTORY_DATE_ORDER`，`earliestDate` 2026-11-29 |
| 5 | 库存列表 / 5b 移动账 / 5c 成本层 | STOCK 在库 2 件、金额 2000；成本层 1 层剩余 2 件 |
| 10 | GL 核对 | 1310：子账 2000 = 贸易 GL 2000，差异 0 |
| 11 | 先取消采购发票 | 400，`INVENTORY_CANCEL_ORDER`，列出之后的单据 |
| 12 | 先取消销售再取消采购 | 均 201；取消后库存在库 0 |
| 13 | 服务器业务日、报价预览、保存 | 200 / 200 / 201；报价日期 2026-11-29，有效期至 2026-12-13，状态 `open` |
| 14 | 转为销售订单；再次转换 | 201；再次转换 409 `converted` |
| — | 教学说明开关 | 截图均在教学说明开启下拍摄；**没有逐项验证开关关闭后规则与数字不变**，该条仍是未实跑 |

## 截图（`shots/`）

`inventory`、`quotes`、`invoices`、`reports`（往来未结项与账龄）、`adjustments` 各一张 zh/red 与 en/green 的 1440 宽截图，另有库存页两种语言的 390 宽截图，共 12 张。
