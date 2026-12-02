# AI-02 R3 截图（#600）

捕获于 PR head `8fc1d98c001cc3209f478759038bba75a86aa9ec`（评审修正后；含新的 §2.1 数据披露文案，empty 与 demo 两态已展开披露）。Windows 11 + Chrome（Playwright），视口 1440×900 / 390×900；脚本为临时文件，未提交。上一版（9d6ded4）见本分支历史 eb4d9fa。390 宽的 invoice-candidate / journal-candidate 6 张已重拍：滚动到候选卡，可见发票只读文字与凭证“填入”按钮；披露仍见 empty/demo 两态。

状态说明：not-configured＝AI 关闭时的设置引导，输入禁用；empty＝`/ai/status` 打桩为 copilot 时的空命令栏；invalid＝`/ai/intent` 打桩返回往来单位/商品 `required`；unavailable＝`/ai/intent` 打桩 409 `AI_BUSY`；其余为真实 demo 服务器输出。

| 组合 | 
not-configured | empty | invalid | unavailable | demo | invoice-candidate | journal-candidate | journals-ai-filled
 |
|
---|---|---|---|---|---|---|---|---|
| zh-red-1440-teach-on | [图](zh-red-1440-teach-on-not-configured.png) | [图](zh-red-1440-teach-on-empty.png) | [图](zh-red-1440-teach-on-invalid.png) | [图](zh-red-1440-teach-on-unavailable.png) | [图](zh-red-1440-teach-on-demo.png) | [图](zh-red-1440-teach-on-invoice-candidate.png) | [图](zh-red-1440-teach-on-journal-candidate.png) | [图](zh-red-1440-teach-on-journals-ai-filled.png) |
| en-green-1440-teach-on | [图](en-green-1440-teach-on-not-configured.png) | [图](en-green-1440-teach-on-empty.png) | [图](en-green-1440-teach-on-invalid.png) | [图](en-green-1440-teach-on-unavailable.png) | [图](en-green-1440-teach-on-demo.png) | [图](en-green-1440-teach-on-invoice-candidate.png) | [图](en-green-1440-teach-on-journal-candidate.png) | [图](en-green-1440-teach-on-journals-ai-filled.png) |
| zh-red-390-teach-on | [图](zh-red-390-teach-on-not-configured.png) | [图](zh-red-390-teach-on-empty.png) | [图](zh-red-390-teach-on-invalid.png) | [图](zh-red-390-teach-on-unavailable.png) | [图](zh-red-390-teach-on-demo.png) | [图](zh-red-390-teach-on-invoice-candidate.png) | [图](zh-red-390-teach-on-journal-candidate.png) | [图](zh-red-390-teach-on-journals-ai-filled.png) |
| en-green-390-teach-off | [图](en-green-390-teach-off-not-configured.png) | [图](en-green-390-teach-off-empty.png) | [图](en-green-390-teach-off-invalid.png) | [图](en-green-390-teach-off-unavailable.png) | [图](en-green-390-teach-off-demo.png) | [图](en-green-390-teach-off-invoice-candidate.png) | [图](en-green-390-teach-off-journal-candidate.png) | [图](en-green-390-teach-off-journals-ai-filled.png) |
| zh-green-1440-teach-off | [图](zh-green-1440-teach-off-not-configured.png) | [图](zh-green-1440-teach-off-empty.png) | [图](zh-green-1440-teach-off-invalid.png) | [图](zh-green-1440-teach-off-unavailable.png) | [图](zh-green-1440-teach-off-demo.png) | [图](zh-green-1440-teach-off-invoice-candidate.png) | [图](zh-green-1440-teach-off-journal-candidate.png) | [图](zh-green-1440-teach-off-journals-ai-filled.png) |
| en-red-390-teach-on | [图](en-red-390-teach-on-not-configured.png) | [图](en-red-390-teach-on-empty.png) | [图](en-red-390-teach-on-invalid.png) | [图](en-red-390-teach-on-unavailable.png) | [图](en-red-390-teach-on-demo.png) | [图](en-red-390-teach-on-invoice-candidate.png) | [图](en-red-390-teach-on-journal-candidate.png) | [图](en-red-390-teach-on-journals-ai-filled.png) |
