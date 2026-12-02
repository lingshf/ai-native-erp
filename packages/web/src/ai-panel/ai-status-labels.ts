// AI-01 (D849): only the AI panel imports this, so it ships in the journals route chunk; the
// first screen stays ±0 (ui/ai-labels.ts is spread into the entry's label table).
export const aiStatusLabels = {
  zh: {
    demo: "✦ 演示 AI · 脚本输出，非模型",
    off: "AI 未配置：本机没有启用 AI 服务，手工记账不受影响。设置 AI_PROVIDER=copilot 与 AI_MODEL，或用 AI_PROVIDER=demo 试用脚本示例。",
    guide: "配置指引（docs/ai-assistant.md §5）",
    examples: "演示示例（点按填入）：",
    disclosure:
      "演示 AI 在本机按脚本生成结果，不发送任何数据，也不访问网络。绝不保存、排队或过账。",
    send: "生成演示结果",
  },
  en: {
    demo: "✦ Demo AI · scripted, not a model",
    off: "AI is not configured: no AI service is enabled on this machine, and manual accounting is unaffected. Set AI_PROVIDER=copilot and AI_MODEL, or try the scripted examples with AI_PROVIDER=demo.",
    guide: "Setup guide (docs/ai-assistant.md §5)",
    examples: "Demo examples (click to fill):",
    disclosure:
      "Demo AI builds results from scripts on this machine; nothing is sent and no network is used. It never saves, queues or posts.",
    send: "Run demo",
  },
} as const;

export const aiGuideUrl =
  "https://github.com/lingshf/ai-native-erp/blob/main/docs/ai-assistant.md#5-启用与配置";
