// FAMA-87 (D1332) AC 3: the Claim 渲染清单 (D1253 ②) row by row in Chinese and English — the
// method sentence, the top variable, the runner-up and the adverse list — amounts grouped as the
// page shows them, and inputs quoted normalised.
import type { ProjectSensitivityInput } from "@erp/core/contracts/project-sensitivity";
import {
  ma40Contrasts as contrasts,
  ma40ProjectSensitivity as ma40,
  withMa40,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { claimText } from "../support/project-sensitivity.ts";

describe("MA-40 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: ProjectSensitivityInput) => [claimText("zh", input), claimText("en", input)];

  it("unitVariableCost and fragile (sample): the method, price and claim sentences", () => {
    expect(both(ma40.inputs)).toEqual([
      [
        "年折旧 120,000.00，年税后营业现金流量 180,000.00，年金现值系数 3.7908，净现值 82,341.62；敏感系数 = 净现值变动百分比 ÷ 变量变动百分比（各变量单独 +10%）。",
        "单价的敏感系数 34.53 绝对值最大，临界值 97.10，变动率 -2.90%。",
        "其次是单位变动成本（敏感系数 -20.72）：单位变动成本 60.00 高于单位边际贡献 40.00。",
        "按本页口径，单价、销量、单位变动成本单独不利变动 10% 就会使净现值不为正。",
      ],
      [
        "Depreciation 120,000.00, after-tax operating cash flow 180,000.00 a year, annuity factor 3.7908, NPV 82,341.62; coefficient = % change in NPV ÷ % change in the variable (each +10% alone).",
        "Price is the most sensitive (coefficient 34.53; break-even 97.10, change -2.90%).",
        "Next is unit variable cost (-20.72): 60.00 exceeds the unit contribution margin 40.00.",
        "On this page's basis, a 10% adverse change in price, volume or unit variable cost alone leaves NPV not positive.",
      ],
    ]);
  });

  it("volume (b), tie (c) and robust (d)", () => {
    expect(both(contrasts.volumeNext.inputs).map((text) => text.slice(2))).toEqual([
      [
        "其次是销量（敏感系数 20.72）：单位边际贡献 60.00 高于单位变动成本 40.00。",
        "按本页口径，单价、销量、单位变动成本、年固定付现成本单独不利变动 10% 就会使净现值不为正。",
      ],
      [
        "Next is volume (20.72): the unit contribution margin 60.00 exceeds the unit variable cost 40.00.",
        "On this page's basis, a 10% adverse change in price, volume, unit variable cost or fixed cash cost alone leaves NPV not positive.",
      ],
    ]);
    expect(both(contrasts.tied.inputs).map((text) => text[2])).toEqual([
      "销量与单位变动成本并列其次（敏感系数 17.26 与 -17.26）：单位边际贡献 50.00 等于单位变动成本。",
      "Volume and unit variable cost tie next (17.26, -17.26): the unit contribution margin 50.00 equals the unit variable cost.",
    ]);
    expect(both(contrasts.robust.inputs).map((text) => text.slice(1))).toEqual([
      [
        "单价的敏感系数 4.56 绝对值最大，临界值 117.10，变动率 -21.93%。",
        "其次是单位变动成本（敏感系数 -2.43）：单位变动成本 80.00 高于单位边际贡献 70.00。",
        "按本页口径，各变量单独不利变动 10%，净现值仍为正。",
      ],
      [
        "Price is the most sensitive (coefficient 4.56; break-even 117.10, change -21.93%).",
        "Next is unit variable cost (-2.43): 80.00 exceeds the unit contribution margin 70.00.",
        "On this page's basis, NPV stays positive after any single 10% adverse change.",
      ],
    ]);
  });

  it("the adverse list: one variable alone (g), all five (n10)", () => {
    expect(both(contrasts.priceAtTen.inputs).map((text) => text[3])).toEqual([
      "按本页口径，单价单独不利变动 10% 就会使净现值不为正。",
      "On this page's basis, a 10% adverse change in price alone leaves NPV not positive.",
    ]);
    expect(both(contrasts.tenYears.inputs).map((text) => text[3])).toEqual([
      "按本页口径，单价、销量、单位变动成本、年固定付现成本、初始投资单独不利变动 10% 就会使净现值不为正。",
      "On this page's basis, a 10% adverse change in price, volume, unit variable cost, fixed cash cost or investment alone leaves NPV not positive.",
    ]);
  });

  it("inputs are quoted normalised: price 0100 and life 05 read as the sample", () => {
    const spelled = withMa40({ price: "0100", life: "05", unitVariableCost: " 60.0 " });
    expect(both(spelled)).toEqual(both(ma40.inputs));
  });
});
