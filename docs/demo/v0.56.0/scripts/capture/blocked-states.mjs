import { generate, openSample } from "./navigation.mjs";
import { recordArrival } from "./interpret-trade-pages.mjs";
import { L, L72, both } from "./labels.mjs";
import { fitViewport, must, mustBeOnScreen, until } from "./checks.mjs";
import { log } from "./config.mjs";
import { shoot } from "./shots.mjs";
import { ERC_ROUTE, SEV_ROUTE } from "./calculator-interpret.mjs";

/** UI-18 step 1: an input is emptied, the results go, the ✦ opener stays focusable but aria-disabled with the visible reason as its title, and a click opens nothing. */
export async function uiBlocked(
  { page, combo, tag },
  { id, route, field, explain, noteId, noteSelector = `#${noteId}`, name, value = "" },
) {
  await generate(page, combo);
  await openSample(page, combo, id);
  await recordArrival(page, tag, id, `catalogue link "${L.open[combo.lang]} ${id}" clicked`, route);
  const opener = page.getByRole("button", { name: new RegExp(explain[combo.lang], "u") });
  await opener.first().waitFor();
  await page.locator(field).fill(value);
  const note = page.locator(noteSelector);
  await until(
    page,
    async () => (await opener.first().getAttribute("aria-disabled")) === "true" && (await note.count()) === 1,
    `${tag} ${id} ✦ blocked`,
  );
  const shown = async () => {
    await mustBeOnScreen(page, note, `${tag} ${id} blocked reason`);
    await mustBeOnScreen(page, opener, `${tag} ${id} blocked ✦`);
    must((await opener.first().getAttribute("aria-disabled")) === "true", `${tag} ${id} ✦ is not blocked`);
    const reason = (await note.innerText()).replace(/\s+/gu, " ").trim();
    must(
      reason !== "" && (await opener.first().getAttribute("title")) === reason,
      `${tag} ${id} ✦ title is not the visible reason "${reason}"`,
    );
  };
  await fitViewport(page, [opener.first(), note], `${tag} ${id} blocked ✦`);
  await shown();
  // The button is focusable (UI-18): focus it for real. A plain click would wait for it to be enabled, so the click is forced.
  await opener.first().focus();
  must(
    await opener.first().evaluate((element) => document.activeElement === element),
    `${tag} ${id} the blocked ✦ did not take focus`,
  );
  await opener.first().click({ force: true });
  must((await opener.first().getAttribute("aria-expanded")) !== "true", `${tag} ${id} a blocked ✦ opened its panel`);
  must((await page.locator("aside.ai-interpret").count()) === 0, `${tag} ${id} a blocked ✦ opened an empty panel`);
  must(
    (await page.locator(".ai-interpret article.ai-result").count()) === 0,
    `${tag} ${id} a blocked ✦ opened an interpretation`,
  );
  log.push({ step: `${tag} ${id} blocked`, reason: (await note.innerText()).replace(/\s+/gu, " ").trim() });
  await shoot(page, combo, `${name}-${tag}`, {
    noBadge: "the ✦ is blocked, its panel and badge are closed",
    keepScroll: true,
    check: shown,
  });
}

// Scenes 100, 100b, 100c (UI-18 step 1): FA-20 depreciation, FA-8 inventory costing and FA-9 write-down, each with one input emptied.
export const fa20Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-20",
    route: /^#\/fixed-asset-depreciation(\?|$)/u,
    field: "#depreciation-cost",
    explain: L.explainFa20,
    noteId: "depreciation-blocked",
    name: "100-ui18-depreciation-blocked",
  });

export const fa8Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-8",
    route: /^#\/inventory-costing(\?|$)/u,
    field: "#inventory-costing-openingQuantity",
    explain: L.explain8Inv,
    noteId: "inventory-costing-blocked",
    name: "100b-ui18-costing-blocked",
  });

export const fa9Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-9",
    route: /^#\/inventory-write-down(\?|$)/u,
    field: "#write-down-1-cost",
    explain: L.explain9Wd,
    noteId: "write-down-blocked",
    name: "100c-ui18-write-down-blocked",
  });

// Scenes 100d-100j (UI-18 step 2, D1237): the seven finance pages, each with one input emptied. Selectors come from packages/web/src and are proven only by the gate-2 real-browser rehearsal (D1036 ①).
export const fa15Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-15",
    route: /^#\/debt-investment(\?|$)/u,
    field: "#debt-investment-faceValue",
    explain: L.explainFa15,
    noteId: "debt-investment-blocked",
    name: "100d-ui18-debt-investment-blocked",
  });

export const fa16Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-16",
    route: /^#\/fvoci-debt(\?|$)/u,
    field: "#fvoci-debt-faceValue",
    explain: L.explainFa16,
    noteId: "fvoci-debt-blocked",
    name: "100e-ui18-fvoci-debt-blocked",
  });

export const fa17Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-17",
    route: /^#\/fair-value-investment(\?|$)/u,
    field: "#fair-value-investment-purchasePrice",
    explain: L.explainFa17,
    noteId: "fair-value-investment-blocked",
    name: "100f-ui18-fair-value-investment-blocked",
  });

export const fa18Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-18",
    route: /^#\/expected-credit-loss(\?|$)/u,
    field: "#expected-credit-loss-faceValue",
    explain: L.explainFa18,
    noteId: "expected-credit-loss-blocked",
    name: "100g-ui18-expected-credit-loss-blocked",
  });

export const fa19Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-19",
    route: /^#\/bond-payable(\?|$)/u,
    field: "#bond-payable-faceValue",
    explain: L.explainFa19,
    noteId: "bond-payable-blocked",
    name: "100h-ui18-bond-payable-blocked",
  });

export const fa12Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-12",
    route: /^#\/equity-method(\?|$)/u,
    field: "#equity-method-cost",
    explain: L.explainFa12,
    noteId: "equity-method-blocked",
    name: "100i-ui18-equity-method-blocked",
  });

export const fa13Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-13",
    route: /^#\/consolidation-elimination(\?|$)/u,
    field: "#consolidation-cost",
    explain: L.explainFa13,
    noteId: "consolidation-blocked",
    name: "100j-ui18-consolidation-blocked",
  });

// Scenes 107, 107b (UI-18 step 3): FA-14 lease liability and FA-10 profit appropriation, each with one input emptied.
export const fa14Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-14",
    route: /^#\/lease-liability(\?|$)/u,
    field: "#lease-liability-payment",
    explain: L.explainFa14,
    noteId: "lease-liability-blocked",
    name: "107-ui18-lease-liability-blocked",
  });

export const fa10Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-10",
    route: /^#\/profit-appropriation(\?|$)/u,
    field: "#appropriation-netProfit",
    explain: L.explain10Pa,
    noteId: "appropriation-blocked",
    name: "107b-ui18-appropriation-blocked",
  });

// Scenes 108, 108b (UI-18 step 4): FA-11 with a negative taxable income (accounting profit -5,000,000.00; the ✦ stays closed and says why) and FA-7 bad-debt allowance with the existing allowance emptied.
export const fa11LossBlocked = (args) =>
  uiBlocked(args, {
    id: "FA-11",
    route: /^#\/deferred-tax(\?|$)/u,
    field: "#deferred-tax-accountingProfit",
    value: "-5000000.00",
    explain: L.explainFa11,
    noteId: "deferred-tax-blocked",
    name: "108-ui18-deferred-tax-loss-blocked",
  });

export const fa7Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-7",
    route: /^#\/bad-debt-allowance(\?|$)/u,
    field: "#bad-debt-existingAllowance",
    explain: L.explain7Bad,
    noteId: "bad-debt-blocked",
    name: "108b-ui18-bad-debt-blocked",
  });

// Scenes 111d and 112d (UI-18 step 5): FA-34 and FA-35 with one input emptied; their blocked reason is the first note under the results heading.
export const sevBlocked = (args) =>
  uiBlocked(args, {
    id: "FA-34",
    route: SEV_ROUTE,
    field: "#sev-recognisedProvision",
    explain: L72.explainSev,
    noteSelector: "section.sev-results > p.sev-note:first-of-type",
    name: "111d-fa34-blocked",
  });

export const ercBlocked = (args) =>
  uiBlocked(args, {
    id: "FA-35",
    route: ERC_ROUTE,
    field: "#erc-recordedExpense",
    explain: L72.explainErc,
    noteSelector: "section.erc-results > p.erc-note:first-of-type",
    name: "112d-fa35-blocked",
  });

// Scene 114 (UI-18 steps 5 and 6): the eight decision and costing pages, each with its first input emptied. The first input of the inputs section is the one emptied, so one table row covers every page.
const STEP56 = [
  {
    id: "MA-9",
    slug: "special-order",
    route: /^#\/management\/special-order(\?|$)/u,
    explain: both("让 AI 解读这项决策", "Ask AI to interpret this decision"),
  },
  {
    id: "MA-10",
    slug: "make-or-buy",
    route: /^#\/management\/make-or-buy(\?|$)/u,
    explain: both("让 AI 解读这项决策", "Ask AI to interpret this decision"),
  },
  {
    id: "MA-11",
    slug: "keep-or-drop",
    route: /^#\/management\/keep-or-drop(\?|$)/u,
    explain: both("让 AI 解读这项决策", "Ask AI to interpret this decision"),
  },
  {
    id: "MA-12",
    slug: "product-mix",
    route: /^#\/management\/product-mix(\?|$)/u,
    explain: both("让 AI 解读产品组合", "Ask AI to interpret this product mix"),
  },
  {
    id: "MA-7",
    slug: "activity-costing",
    route: /^#\/management\/activity-costing(\?|$)/u,
    explain: both("让 AI 解读这组对照", "Ask AI to interpret this comparison"),
  },
  {
    id: "MA-8",
    slug: "process-costing",
    route: /^#\/management\/process-costing(\?|$)/u,
    explain: both("让 AI 解读这张对照表", "Ask AI to interpret this comparison"),
  },
  {
    id: "MA-15",
    slug: "job-costing",
    route: /^#\/management\/job-costing(\?|$)/u,
    explain: both("解读这组订单成本", "Explain these job costs"),
  },
  {
    id: "MA-16",
    slug: "variable-costing",
    route: /^#\/management\/variable-costing(\?|$)/u,
    explain: both("解读两法利润差额", "Explain the profit difference"),
  },
];

export async function ui18Step56Blocked(args) {
  for (const [index, page] of STEP56.entries()) {
    const field = `section[aria-labelledby="${page.slug}-inputs"] input >> nth=0`;
    await uiBlocked(args, {
      id: page.id,
      route: page.route,
      field,
      explain: page.explain,
      noteId: `${page.slug}-blocked`,
      name: `114${"abcdefgh"[index]}-ui18-${page.slug}-blocked`,
    });
  }
}
