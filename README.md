# AI-04 R3 evidence (AI 解读, D836/D852)

Captured on head `311264d47ba6018f0989732b935a7be662d73237` (branch `lingshf-ai-04-ai-explain-trial-balance`, after review 6148319119), page `/ledger-reports`, interpretation drawer open with the data disclosure expanded (now lists the interface language).

- `not-configured`: real server with AI off (`AI_MODEL` empty).
- `demo`: real server with `AI_PROVIDER=demo` after clicking 解读 (fixed script, demo badge; teaching on adds the principle paragraph).
- `empty`, `answer`, `invalid`, `unavailable`: `/api/v1/ai/status` stubbed as copilot-enabled and `/api/v1/ai/interpret` stubbed via Playwright `page.route` (answer text, over-long/invalid response, 503).
- `pinned`: demo server, report opened with `watermark`/`accountRevision` (pinned link) — no ✦ AI 解读 button (D852 ①).
- Matrix: zh/en × red/green × teaching on/off × 1440/390 as six combinations (language paired with colour convention, as in AI-02 R3).

| Combination | not-configured | empty | demo | answer | invalid | unavailable | pinned |
| --- | --- | --- | --- | --- | --- | --- | --- |
| zh-red-1440-teach-on | [png](zh-red-1440-teach-on-not-configured.png) | [png](zh-red-1440-teach-on-empty.png) | [png](zh-red-1440-teach-on-demo.png) | [png](zh-red-1440-teach-on-answer.png) | [png](zh-red-1440-teach-on-invalid.png) | [png](zh-red-1440-teach-on-unavailable.png) | [png](zh-red-1440-teach-on-pinned.png) |
| zh-red-1440-teach-off | [png](zh-red-1440-teach-off-not-configured.png) | [png](zh-red-1440-teach-off-empty.png) | [png](zh-red-1440-teach-off-demo.png) | [png](zh-red-1440-teach-off-answer.png) | [png](zh-red-1440-teach-off-invalid.png) | [png](zh-red-1440-teach-off-unavailable.png) | [png](zh-red-1440-teach-off-pinned.png) |
| en-green-1440-teach-on | [png](en-green-1440-teach-on-not-configured.png) | [png](en-green-1440-teach-on-empty.png) | [png](en-green-1440-teach-on-demo.png) | [png](en-green-1440-teach-on-answer.png) | [png](en-green-1440-teach-on-invalid.png) | [png](en-green-1440-teach-on-unavailable.png) | [png](en-green-1440-teach-on-pinned.png) |
| en-green-1440-teach-off | [png](en-green-1440-teach-off-not-configured.png) | [png](en-green-1440-teach-off-empty.png) | [png](en-green-1440-teach-off-demo.png) | [png](en-green-1440-teach-off-answer.png) | [png](en-green-1440-teach-off-invalid.png) | [png](en-green-1440-teach-off-unavailable.png) | [png](en-green-1440-teach-off-pinned.png) |
| zh-red-390-teach-on | [png](zh-red-390-teach-on-not-configured.png) | [png](zh-red-390-teach-on-empty.png) | [png](zh-red-390-teach-on-demo.png) | [png](zh-red-390-teach-on-answer.png) | [png](zh-red-390-teach-on-invalid.png) | [png](zh-red-390-teach-on-unavailable.png) | [png](zh-red-390-teach-on-pinned.png) |
| en-green-390-teach-off | [png](en-green-390-teach-off-not-configured.png) | [png](en-green-390-teach-off-empty.png) | [png](en-green-390-teach-off-demo.png) | [png](en-green-390-teach-off-answer.png) | [png](en-green-390-teach-off-invalid.png) | [png](en-green-390-teach-off-unavailable.png) | [png](en-green-390-teach-off-pinned.png) |
