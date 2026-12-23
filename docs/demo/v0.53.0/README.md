# v0.53.0 Demo（脚本已备好，Demo 尚未运行）

脚本在 `scripts/`（见 [scripts/README.md](scripts/README.md)）。**Demo 尚未运行**：正式运行须 TL 另批规则 16 窗口（端口 4412，一次完整运行，不重试）。运行后在证据 PR 里补 `shots/`、`logs/`、`evidence-sha256.txt` 和 `run-through.md`。上一版的运行记录见 [v0.52.0 run-through](../v0.52.0/run-through.md)。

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

- 已证明：假浏览器自测（见 scripts/README.md）。
- 未证明：两页的选择器（`.fvm-results-body`、`.ptf-results-body`、`#fvm-priceA`、`#ptf-correlation`）、答案中的关键数字（FA-40：21.00、22.00、23.00；MA-38：14.00、12.65、16.00）与阻断说明在真实浏览器里是否成立。138b 用“市场 A 价格 5”使净额为 0 来触发整组规则；若真实页面不把整组规则当作 ✦ 阻断理由，需改为清空必填字段。