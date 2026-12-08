// FAMA-15 (D923): the MA-7 step of textbook-walkthrough-ma-gui.slow.test.ts. The sample opens from
// the companies page's list, prefilled from the deep link; both result tables show the
// hand-calculated figures and the ✦ answer quotes them. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma7ActivityCosting, ma7Figures } from "@erp/core/textbook";
import { activityCostingEn as en } from "../../../web/src/management/activity-costing-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { figure, interpretByMouse, money, type WriteGuard } from "./textbook-walkthrough.ts";

const figures = ma7Figures(ma7ActivityCosting);
const { inputs } = ma7ActivityCosting;

async function expectPrefilled(page: Page) {
  const field = (label: string) => page.getByLabel(label, { exact: true });
  for (const { name, units, laborHours } of inputs.products) {
    assert.equal(await field(`${name}: ${en["activityCosting.units"]}`).inputValue(), units);
    assert.equal(
      await field(`${name}: ${en["activityCosting.laborHours"]}`).inputValue(),
      laborHours,
    );
  }
  for (const { name, usage } of inputs.activities)
    for (const [index, quantity] of usage.entries()) {
      const product = inputs.products[index]?.name ?? "";
      const label = `${name}: ${en["activityCosting.usageOf"].replace("{product}", product)}`;
      assert.equal(await field(label).inputValue(), quantity, label);
    }
}

async function expectFigures(page: Page) {
  const rates = page.getByRole("table", { name: en["activityCosting.ratesTable"] });
  await visible(rates.getByText(money(figure(figures, "setupRate")), { exact: true }));
  await visible(rates.getByText(money(figure(figures, "traditionalRate")), { exact: true }));
  const compare = page.getByRole("table", { name: en["activityCosting.compareTable"] });
  for (const [product, key] of [
    ["A（标准款）", "productA"],
    ["B（定制款）", "productB"],
  ] as const) {
    const row = compare.getByRole("row", {
      name: new RegExp(`^${product.replace(/[()（）]/gu, ".")}`, "u"),
    });
    await visible(row.getByText(money(figure(figures, `${key}AbcUnitCost`)), { exact: true }));
    await visible(
      row.getByText(money(figure(figures, `${key}TraditionalUnitCost`)), { exact: true }),
    );
  }
  await visible(compare.getByText(en["activityCosting.verdict.undercosted"], { exact: true }));
}

/** At 390 px the comparison scrolls inside its own frame while each product's name stays in view. */
async function expectNarrow(page: Page) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  const compare = page.getByRole("table", { name: en["activityCosting.compareTable"] });
  const frame = compare.locator("xpath=..");
  const scrolled = await frame.evaluate((element) => {
    element.scrollLeft = element.scrollWidth;
    return element.scrollWidth > element.clientWidth && element.scrollLeft > 0;
  });
  assert.ok(scrolled, "the comparison scrolls sideways at 390 px");
  const frameBox = await frame.boundingBox();
  const nameBox = await compare.getByRole("rowheader", { name: "B（定制款）" }).boundingBox();
  assert.ok(frameBox && nameBox, "the frame and the first column are laid out");
  assert.ok(
    nameBox.x >= frameBox.x - 1 && nameBox.x + nameBox.width <= frameBox.x + frameBox.width + 1,
  );
  if (viewport) await page.setViewportSize(viewport);
}

/** Opens MA-7 from the sample list at `list`, checks the page, then the ✦ answer. */
export async function walkMa7(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-7`, exact: true }).click();
  await page.waitForURL((url) => url.hash.startsWith("#/management/activity-costing"));
  await visible(page.getByText(en["activityCosting.method"]));
  await expectPrefilled(page);
  await expectFigures(page);
  await expectNarrow(page);
  assert.ok(!new URL(page.url()).hash.includes("sample="), "the sample leaves the address");
  const quotes = [
    money(figure(figures, "productAAbcUnitCost")),
    money(figure(figures, "productBAbcUnitCost")),
    "the labor-hour method undercosts B（定制款）",
  ];
  const opener = button(page, `✦ ${en["activityCosting.explain"]}`);
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
}
