# v0.53.0 Demo（已运行，正式运行通过）

脚本在 `scripts/`（见 [scripts/README.md](scripts/README.md)）。运行记录、截图与日志：[run-through.md](run-through.md)、`shots/`、`logs/`、`evidence-sha256.txt`。上一版的运行记录见 [v0.52.0 run-through](../v0.52.0/run-through.md)。

**tag 目标**：RC [#1194](https://github.com/lingshf/ai-native-erp/pull/1194) 的合并提交 `ff20fc8f94f0b9e9cd092976d296d7027b795b91`；其 `packages/*/src` 与产品终点 `034e6464` 相同（`packages/` 下只多测试文件 `packages/infra/test/tooling/bundle-compare.test.ts`，来自 [#1197](https://github.com/lingshf/ai-native-erp/pull/1197)）。

## 范围

- 全部场景（186 个场景函数、两种语言）重拍：基线 456 张 + 新场景 138–139b 共 8 张 = **464 张**（假浏览器自测的预期数；真 Chrome 实跑 dry 与 slot 各 464 张，须与之相等；运行后核对两种组合的张数）。
- 新场景：FA-40 公允价值计量（138、138b）、MA-38 投资组合的风险与报酬（139、139b）。
- 场景 01 的目录行数 78（样例名 `01-catalogue-78-`）；场景 110 两组之和 = 78（FA 40、MA 38）。

## 目录行数的来源命令

在被测提交上、无需浏览器：

```
node --input-type=module -e "import('./packages/core/src/textbook/catalogue.ts').then(m=>console.log(m.textbookCatalogue.length))"
```

期望 78，与 `capture/config.mjs` 的 `CATALOGUE_ROWS` 一致。

## 开窗申请

- 4393 部署是本机长驻的本仓库进程，预检 SR-C2 会计入它；停止须 TL 批准，窗口结束后以同一构建、同一环境变量与数据库重启并确认 HTTP 200。
- 不连 4173 账套，不碰真实旧账与 `.bak`；其它会话的进程不动。

## 已证明与未证明

- 已证明：假浏览器自测；真实浏览器正式运行（dry 与 slot 各 464 张），两页的选择器、关键数字与 138b、139b 的阻断态均成立，见 run-through.md。
- 未证明：全部 464 张的视觉验收（目检由评审负责）。