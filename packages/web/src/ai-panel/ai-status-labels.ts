// AI-01 (D849): only the AI panel imports this, so it ships in the journals route chunk; the
// first screen stays ±0 (ui/ai-labels.ts is spread into the entry's label table).
export const aiStatusLabels = {
  zh: {
    demo: "✦ 演示 AI · 脚本输出，非模型",
    off: "AI 未配置 · 配置指引",
    send: "生成演示",
  },
  en: {
    demo: "✦ Demo AI · scripted, not a model",
    off: "AI not configured · Setup guide",
    send: "Run demo",
  },
} as const;

export const aiGuideUrl = "https://github.com/lingshf/ai-native-erp/blob/main/docs/ai-assistant.md";
