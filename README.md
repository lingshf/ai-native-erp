# UI-15 R3 evidence (#726 @ 28d96476829b42335ab57903d43ece555fd655be)

Captured by the independent reviewer session on Windows, real Chrome. Approved in https://github.com/lingshf/ai-native-erp/pull/726#pullrequestreview-6225528111

- `base-*` / `head-*`: R3 sidebar matrix (zh-red, en-green x 1440/390, teaching off/on). 390 px base/head PNGs are byte-identical.
- `ui1-regression/`: UI-1 trade-gui-/migration slow-test screenshots. Command: `CI_TEST_LAYER=full ERP_E2E_BROWSER_CHANNEL=chrome npx --no-install vitest run trade-gui- migration-gui.slow --maxWorkers=1`. Result: 6 files / 14 tests passed (338.22 s).
