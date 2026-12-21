# v0.51.0 Demo（已运行，见 [run-through.md](run-through.md)）

脚本在 `scripts/`（见 [scripts/README.md](scripts/README.md)）。**Demo 已对 RC 合并提交 `76051f09` 运行通过**（第 4 次运行；前 3 次失败都是脚本问题，已在 run-through 披露）：运行证据在 `logs/`、`shots/`（436 张 PNG + `capture-log.json`）、[run-through.md](run-through.md) 与 `evidence-sha256.txt`。流程图见 [出租人租赁与产品定价](../../flows/lessor-lease-and-pricing-flow.md)。

## 范围

- 全部场景（172 个场景函数、两种语言）重拍：基线 424 张 + 新场景 130–132b 共 12 张 = **436 张**（假浏览器自测的预期数；真 Chrome 实跑 dry 与 slot 各 436 张，与之相等）。
- 新场景：MA-32 企业价值评估（130、130b g ≥ WACC 越界）、MA-33 产品定价（131、131b 清空直接材料）、FA-38 出租人租赁（132、132b 期数 7 > 使用寿命 6）。FA-37 随一键生成的 4 家公司出现，由场景 01（目录 71 行）与 110（FA 38 / MA 33）覆盖。
- 场景 110 的计数由页面读出并核对：标题数字 = 该组样例行数，两组之和 = 71。

## 目录行数的来源命令

在被测提交上、无需浏览器：

```
node --input-type=module -e "import('./packages/core/src/textbook/catalogue.ts').then(m=>console.log(m.textbookCatalogue.length))"
```

期望 71，与 `capture/config.mjs` 的 `CATALOGUE_ROWS` 一致（也等于 `demo-textbook.test.ts` 的断言）。

## 开窗申请（D1305 ⑥）

- 本机长驻的本仓库进程：4393 部署（`dep-main-2cbe9b9`，数据库 `erp-2cbe9b9.sqlite`）。预检的 SR-C2 会把它计入，需 TL 批准后暂停：停止该 node 进程；窗口结束后用同一构建、同一环境变量（`AI_PROVIDER=demo`、`ERP_HOST=127.0.0.1`、`ERP_PORT=4393`、`ERP_PROFILE=local`、`ERP_SQLITE_FILE` 指向同一数据库）重启，并确认 HTTP 200。
- 窗口脚本现在先打印 `@erp/*` 的解析路径（D1305 ⑤，不在本树内即失败），再打印正在监听的 node 进程的 PID 与端口（⑥，不打印命令行）；SR-C2 与 15 分钟上限不变。
- 其它会话的 node / Chrome 进程不动；不连 4173 账套，不碰真实旧账与 `.bak`。

## 已证明与未证明

- 已证明：场景 130–132b 在真实浏览器里通过（`.ev-` / `.pp-` / `.ll-results-body`、三页的越界与缺字段阻断说明），全部 436 张截图的 sha256 与 `capture-log.json` 一致。
- 未证明：目检由评审负责；高于视口的结果块只保证标题和第一行数据在视口内。
