# v0.52.0 Demo（已运行：2026-12-22 正式运行通过，456 张截图）

脚本在 `scripts/`（见 [scripts/README.md](scripts/README.md)）。**Demo 已运行**：应用树与工具树均为 RC 合并提交 `c7a6b765`（v0.52.0 的 tag 目标），端口 4412，规则 16 窗口内一次完整运行（第 1 次因本机 `ERR_NO_BUFFER_SPACE` 使 MA-14 页面空白而失败并已披露，单场景探针通过，随后完整重跑通过）。`shots/` 456 张截图 + `capture-log.json`、`logs/` 与 `evidence-sha256.txt` 是证据；过程、失败原因与 SHA 见 [run-through.md](run-through.md)。上一版的运行记录见 [v0.51.0 run-through](../v0.51.0/run-through.md)。

## 范围

- 全部场景（182 个场景函数、两种语言）重拍：基线 436 张 + 新场景 133–137b 共 20 张 = **456 张**（假浏览器自测的预期数；真 Chrome 实跑 dry 与 slot 各 456 张，须与之相等；运行后核对两种组合的张数）。
- 新场景：MA-34 租赁或购买（133、133b）、MA-35 期权价值评估（134、134b）、MA-36 可持续增长率（135、135b）、FA-39 企业合并（136、136b）、MA-37 短期筹资决策（137、137b）。
- 场景 01 的目录行数 76（样例名 `01-catalogue-76-`）；场景 110 两组之和 = 76（FA 39、MA 37）。

## 目录行数的来源命令

在被测提交上、无需浏览器：

```
node --input-type=module -e "import('./packages/core/src/textbook/catalogue.ts').then(m=>console.log(m.textbookCatalogue.length))"
```

期望 76，与 `capture/config.mjs` 的 `CATALOGUE_ROWS` 一致。

## 开窗申请

- 4393 部署是本机长驻的本仓库进程，预检 SR-C2 会计入它；停止须 TL 批准，窗口结束后以同一构建、同一环境变量与数据库重启并确认 HTTP 200。
- 不连 4173 账套，不碰真实旧账与 `.bak`；其它会话的进程不动。

## 已证明与未证明

- 已证明：无（脚本在假浏览器自测里的结果待规则 16 窗口内运行后记录）。
- 未证明：五页的选择器、答案中的关键数字与阻断说明在真实浏览器里是否成立；高于视口的结果块只保证标题和第一行数据在视口内。