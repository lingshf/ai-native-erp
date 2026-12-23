# v0.54.0 Demo（第二次窗口通过）

脚本在 `scripts/`（见 [scripts/README.md](scripts/README.md)）。**运行结果（窗口 D1253，端口 4412，工具树 `88022ba9`）**：build 通过；browser-dry 通过（488 张，0 FAILED，含新场景 140–145b 共 24 张）；slot-run exit 1（193 张），失败场景为旧场景 ma29FundingNeedForecast zh-red-1440：等待“一键生成教学样例公司”超时，页面报 `Failed to fetch dynamically imported module`，控制台 `net::ERR_NO_BUFFER_SPACE`，判断为 Windows 本机套接字缓冲耗尽的环境问题（同场景 dry 通过）。按规则不重试；清理证据显示两个临时账套已删除、4412 未监听。TL 裁定先如实记录，之后再给一个 slot-run 窗口，结果追加到本记录。**第二次运行**（同窗口 D1253，同工具树，4412；`window.log` 为 `failed=none`）：build、browser-dry、slot-run 均 exit 0；dry 与 slot 各 488 张，0 FAILED；两个临时账套已删除、4412 未监听、Chrome 与 node 进程为 0。ma29 zh-red-1440 通过，未再出现 ERR_NO_BUFFER_SPACE。截图证据尚未入库，未经 QA 目检。上一版的运行记录见 [v0.53.0 run-through](../v0.53.0/run-through.md)。

## 范围

- 全部场景（198 个场景函数、两种语言）重拍：基线 464 张 + 新场景 140–145b 共 24 张 = **488 张**（假浏览器自测的预期数；真 Chrome 实跑 dry 与 slot 各 488 张，须与之相等）。
- 新场景：FA-41 设定受益计划（140、140b）、MA-39 可转换债券筹资（141、141b）、MA-40 投资项目敏感分析（142、142b）、FA-42 成本法转为权益法（143、143b）、FA-43 售后租回（144、144b）、MA-41 管理用财务报表分析（145、145b）。
- 场景 01 的目录行数 84（样例名 `01-catalogue-84-`）。

## 目录行数的来源命令

在被测提交上、无需浏览器：

```
node --input-type=module -e "import('./packages/core/src/textbook/catalogue.ts').then(m=>console.log(m.textbookCatalogue.length))"
```

期望 84，与 `capture/config.mjs` 的 `CATALOGUE_ROWS` 一致（本 RC 未运行此命令，见下）。

## 开窗申请

- 4393 部署是本机长驻的本仓库进程，预检 SR-C2 会计入它；停止须 TL 批准，窗口结束后以同一构建、同一环境变量与数据库重启并确认 HTTP 200。
- 端口 4412；不连 4173 账套，不碰真实旧账与 `.bak`；其它会话的进程不动。

## 已证明与未证明

- 已证明：三个 node selftest（capture、screen、window-commands）共 136 个用例通过，说明脚本接线与假浏览器一致。
- 未证明：新场景的选择器与数字在真实浏览器里是否成立（如各页结果区类名、字段 id、阻断态是由整组规则还是清空必填字段触发）；目录行数 84 未在被测提交上用来源命令核对；全部 488 张的视觉验收。
