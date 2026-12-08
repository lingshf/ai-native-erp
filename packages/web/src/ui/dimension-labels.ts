// Entry dictionary (REFAC-47, D1066): only the keys the sidebar and other routes use stay here;
// the rest is route-local in dimensions/dimension-text.ts.
// See design/tasks/REFAC-47-first-screen-label-split.md.
export const dimensionZh = {
  "dim.title": "财务维度",
  "dim.save": "保存配置",
} as const;
export const dimensionEn = {
  "dim.title": "Financial dimensions",
  "dim.save": "Save configuration",
} as const satisfies Record<keyof typeof dimensionZh, string>;
