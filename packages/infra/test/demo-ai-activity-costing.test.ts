import { calculateActivityCosting } from "@erp/core/application";
import { ma7ActivityCosting as ma7 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoActivityCosting } from "../src/demo-ai-activity-costing.ts";
import type { DemoLanguage } from "../src/demo-ai-scripts.ts";

// FAMA-15 (D923): MA-7's hand-calculated unit costs and verdicts appear in the demo text.
const languages: DemoLanguage[] = ["zh", "en"];
const disclaimer = { zh: /^演示解读/u, en: /^Demo interpretation/u };
const answer = (inputs: typeof ma7.inputs, language: DemoLanguage) =>
  demoActivityCosting({ result: calculateActivityCosting(inputs) })[language].text;

describe("demoActivityCosting", () => {
  it("quotes both unit costs and says the labour-hour method undercosts B", () => {
    const zh = answer(ma7.inputs, "zh");
    for (const figure of ["128.00", "150.00", "360.00", "250.00", "传统法低估 B", "传统法高估 A"])
      expect(zh).toContain(figure);
    const en = answer(ma7.inputs, "en");
    for (const figure of ["128.00", "360.00", "undercosts B", "overcosts A"])
      expect(en).toContain(figure);
  });

  it.each(languages)("gives no traditional cost without labour hours (%s)", (language) => {
    const products = ma7.inputs.products.map((product) => ({ ...product, laborHours: "0" }));
    const text = answer({ ...ma7.inputs, products }, language);
    expect(text).toContain("128.00");
    expect(text).not.toContain("150.00");
    expect(text).toContain(language === "zh" ? "传统法不适用" : "no traditional cost");
  });

  it.each(languages)("keeps only the general text for an invalid result (%s)", (language) => {
    const activities = ma7.inputs.activities.map((activity) => ({
      ...activity,
      usage: ["0", "0"],
    }));
    const text = answer({ ...ma7.inputs, activities }, language);
    expect(text).toMatch(disclaimer[language]);
    expect(text).not.toContain("128.00");
  });

  it("names the most under- and overcosted of three products and counts the rest", () => {
    const [a, b] = ma7.inputs.products;
    const middle = { ...a!, name: "C", laborHours: "0" };
    const products = [a!, middle, b!];
    const activities = ma7.inputs.activities.map((activity) => ({
      ...activity,
      usage: [activity.usage[0]!, "0", activity.usage[1]!],
    }));
    const zh = answer({ products, activities }, "zh");
    for (const figure of ["传统法低估 B", "传统法高估 A", "其余 1 种见页面表格"])
      expect(zh).toContain(figure);
    expect(zh).not.toMatch(/低估 C|高估 C|持平 C/u);
    expect(answer({ products, activities }, "en")).toContain("1 more in the table");
  });
});
