// D1036 ① gate 1: runs capture-v0.57.0.mjs against fake-browser.mjs (no browser, no server, no account), cwd = repo root.
//   node --test docs/demo/v0.57.0/scripts/capture.selftest.mjs   (not collected by Vitest)
// It walks all 218 scenes (01 plus 26-155 of the catalogue; the base scenes 02-25 are folded into scenes 01 and 26+) in both languages; the count is asserted below: scenes 50, 55, 57, 59, 66, 71 and 74 take a second shot as before (83 x 2 = 166 base shots), v0.44.0 adds 27 shots per language (scenes 76-89b), S66 adds 13 (scenes 90-96), v0.45.0 adds 18 (scenes 97-102b), v0.47.0 adds 14 (scenes 103-110) and 23 (scenes 111-115), v0.48.0 adds 13 shots per language (scenes 116-120), v0.49.0 adds 9 (scenes 121-124), v0.50.0 adds 11 (scenes 125-129), v0.51.0 adds 6 (scenes 130-132), v0.52.0 adds 10 (scenes 133-137), v0.53.0 adds 4 (scenes 138-139), v0.54.0 adds 24 (scenes 140-145b), v0.55.0 adds 16 (scenes 146-149b), v0.56.0 adds 8 (scenes 150-151b), v0.57.0 adds 16 (scenes 152-155b), and the fake records 2 scrolled shots because it overflows scene 28 in both languages; since ④b the fake no longer overflows the FA-26 table (74c, 74d gone, 360 -> 358 before the v0.48.0 scenes).
// The fake answers from the locator chain, so this does not verify a selector against the real page (gate 2 does).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { captureDir, captureEntry, captureModuleText, captureText } from "./capture-source.mjs";
import { test } from "node:test";

const here = import.meta.dirname;
const capture = join(here, "capture-v0.57.0.mjs");
const seeded = {
  day: "2026-01-15",
  journalId: "J-fake",
  orderId: "PO-fake",
  quoteId: "QT-fake",
  stockProduct: "STOCK",
  stockAccount: "1310",
  validUntil: "2026-02-14",
  invoices: ["AP-DEMO", "AP-DEMO2", "AP-STOCK34", "AR-STOCK34", "AR-ADJ37", "AR-LEDGER37A", "AR-LEDGER37B"],
  termsWhole: "N10W",
  termsPartial: "N30",
  settlementParty: "PARTY2",
  settlementInvoice: "AR-STOCK34",
  adjustmentSource: "00000000-0000-4000-8000-000000000001",
  ledgerAccount: "4000",
  eventRef: "AI26-DEMO",
  fxCurrency: "JPY",
  fxFrom: "2026-03-10",
  builtinAccount: "1000",
  otherAccount: "1200",
  dimensions: ["DEPT", "COST"],
  forecastCompany: "FC27",
  bankCompanies: Object.fromEntries(["zh", "en"].map((lang) => [lang, Object.fromEntries(["s83", "s84", "s85", "s86", "s87", "s88", "s89", "s89v"].map((scene) => [scene, `BK${lang.toUpperCase()}${scene.slice(1).toUpperCase()}`]))])),
  bankStatements: Object.fromEntries(["zh", "en"].map((lang) => [lang, { s83: {}, s84: { account: "1000" }, ...Object.fromEntries(["s85", "s86", "s87", "s88", "s89", "s89v"].map((scene) => [scene, { account: "1000", id: `stmt-${scene}` }])) }])),
  accrualCompanies: Object.fromEntries(["zh", "en"].map((lang) => [lang, Object.fromEntries([["paired", "ACP"], ["yearEnd", "ACY"], ["closeBlock", "ACB"], ["ai", "ACA"]].map(([what, code]) => [what, `${code}${lang.toUpperCase()}`]))])),
  accrualIds: Object.fromEntries(["zh", "en"].map((lang) => [lang, { pending: "acc-pending", accrual: "acc-ai", accrualEntry: "J-accrual", schedule: "sch-ai" }])),
};

function run(extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), "capture-selftest-"));
  const seedFile = join(dir, "seed-ids.json");
  writeFileSync(seedFile, JSON.stringify(seeded));
  const result = spawnSync(process.execPath, [capture, "http://127.0.0.1:1", join(dir, "shots"), seedFile], {
    cwd: resolve(here, "../../../.."),
    encoding: "utf8",
    env: { ...process.env, ERP_CAPTURE_FAKE_BROWSER: join(here, "fake-browser.mjs"), ERP_CAPTURE_FAKE_SEED: seedFile, ...extra },
  });
  return { result, dir };
}

test("walks all 218 scenes in both languages and records every shot", () => {
  const { result, dir } = run();
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    assert.equal(shots.length, 528, "8 x 2 shots of scenes 152-155 (v0.57.0: 8 scene functions) + the 512 of v0.56.0 (4 x 2 shots of scenes 150-151 (v0.56.0: 4 scene functions) + the 504 of v0.55.0 (8 x 2 shots of scenes 146-149 (v0.55.0: 8 scene functions) + the 488 of v0.54.0 (12 x 2 shots of scenes 140-145 (v0.54.0: 12 scene functions) + the 464 of v0.53.0 (4 x 2 shots of scenes 138-139 (v0.53.0: 4 scene functions) + the 456 of v0.52.0 (10 x 2 shots of scenes 133-137 (v0.52.0: 10 scene functions) + the 436 of v0.51.0 (6 x 2 shots of scenes 130-132 (v0.51.0: 6 scene functions) + the 424 of v0.50.0 (11 x 2 shots of scenes 125-129 (v0.50.0: 7 scene functions) + the 402 of v0.49.0 (9 x 2 shots of scenes 121-124: 5 scene functions) + the 384 of v0.48.0 (13 x 2 shots of scenes 116-120 + the 358 of v0.47.0 (the fake no longer overflows the FA-26 table, so 74c and 74d are gone) = 402; 23 x 2 shots of scenes 111-115 + 14 x 2 shots of scenes 103-110 (v0.47.0: 12 scene functions) + 18 x 2 shots of scenes 97-102b (v0.45.0) + 75 scenes of v0.42.0 (83 x 2 languages + 2 scrolled shots, the fake overflows scene 28 in both) + 2 scrolled shots of scene 74 (en only) + 27 x 2 shots of scenes 76-89b + 13 x 2 shots of scenes 90-96");
    for (const prefix of ["01-catalogue-94-", "26-fa11-", "27-ma15-", "28-ma14-", "29-order-list-", "30-quote-list-", "31-invoice-detail-", "32-fa12-", "33-fa13-", "34-fa14-", "35-costing-preview-", "36-costing-post-reverse-", "37-fa15-", "38-fa16-", "39-fa17-", "40-fa18-", "41-fa19-", "42-fa20-", "43-costing-process-", "44-costing-activity-", "45-costing-job-", "46-settlement-", "47-adjustment-", "48-ledger-", "49-ma16-", "50-fa20-units-", "50b-fa20-units-stale-", "51-fa21-", "52-event-", "53-fx-rate-", "54-account-", "55-ma17-", "55b-ma17-reordered-stale-", "56-dimension-", "57-fa22-", "57b-fa22-no-asset-impairment-", "58-ma18-", "59-fa23-", "59b-fa23-eps-stale-", "60-ma19-", "61-fa24-", "62-ma20-", "63-fa25-", "64-fa9-net-offset-", "65-ma19-no-borrowing-", "66-ma21-high-low-", "66b-ma21-high-low-stale-", "67-ma21-tie-", "68-trade-terms-interpret-", "69-trade-panel-blocks-", "70-fa8-answer-length-", "71-ma22-sales-mix-", "71b-ma22-sales-mix-stale-", "72-ma22-not-positive-", "73-fa26-grant-", "74-fa26-widest-", "74b-fa26-widest-notes-", "75-fa11-direction-", "76-fa27-investment-property-", "76b-fa27-investment-property-stale-", "77-fa27-years-exceed-", "78-fa28-asset-group-impairment-", "79-ma23-cost-of-capital-", "79b-ma23-cost-of-capital-stale-", "80-cash-forecast-base-", "81-cash-forecast-gap-", "82-cash-forecast-overdue-excluded-", "83-bank-import-preview-", "83b-bank-statement-imported-", "84-bank-import-balance-mismatch-", "84b-bank-import-opening-mismatch-", "85-bank-auto-match-", "85b-bank-match-dialog-", "85c-bank-matched-", "86-bank-adjust-preview-", "86b-bank-correct-preview-", "86c-bank-reconciled-", "87-bank-march-completed-", "87b-bank-april-completed-", "87c-bank-reopen-reason-", "87d-bank-april-reopened-", "88-bank-complete-refused-", "88b-bank-reverse-preview-", "89-bank-interpret-", "89b-bank-voided-", "90-accrual-paired-preview-", "90b-accrual-paired-detail-", "91-accrual-year-end-preview-", "91b-accrual-pending-detail-", "91c-accrual-list-pending-", "91d-close-december-", "91e-accrual-auto-reversed-", "92-close-blocked-by-accrual-", "93-schedule-interpret-", "94-accrual-journal-interpret-", "95-accrual-ask-ai-", "96a-sidebar-search-none-", "96-sidebar-ask-ai-panel-", "97-fa30-asset-", "98-fa30-equity-", "98b-fa30-cross-field-", "99-fa30-interpret-", "100-ui18-depreciation-blocked-", "100b-ui18-costing-blocked-", "100c-ui18-write-down-blocked-", "100d-ui18-debt-investment-blocked-", "100e-ui18-fvoci-debt-blocked-", "100f-ui18-fair-value-investment-blocked-", "100g-ui18-expected-credit-loss-blocked-", "100h-ui18-bond-payable-blocked-", "100i-ui18-equity-method-blocked-", "100j-ui18-consolidation-blocked-", "101-ma25-credit-policy-", "101b-ma25-credit-policy-stale-", "102-ma26-optimal-cash-balance-", "102b-ma26-optimal-cash-balance-stale-", "103-fa31-nonmonetary-exchange-", "103b-fa31-nonmonetary-exchange-stale-", "104-fa32-fx-translation-", "104b-fa32-fx-translation-stale-", "105-fa33-held-for-sale-", "105b-fa33-held-for-sale-stale-", "106-ma27-financial-leverage-", "106b-ma27-financial-leverage-stale-", "107-ui18-lease-liability-blocked-", "107b-ui18-appropriation-blocked-", "108-ui18-deferred-tax-loss-blocked-", "108b-ui18-bad-debt-blocked-", "109-ui19-company-round-trip-", "110-ui20-grouped-catalogue-", "111-fa34-subsequent-events-", "111b-fa34-subsequent-events-stale-", "111c-fa34-non-adjusting-", "111d-fa34-blocked-", "112-fa35-error-correction-", "112b-fa35-error-correction-stale-", "112c-fa35-immaterial-", "112d-fa35-blocked-", "113-ma28-dividend-policy-", "113b-ma28-dividend-policy-stale-", "114a-ui18-special-order-blocked-", "114b-ui18-make-or-buy-blocked-", "114c-ui18-keep-or-drop-blocked-", "114d-ui18-product-mix-blocked-", "114e-ui18-activity-costing-blocked-", "114f-ui18-process-costing-blocked-", "114g-ui18-job-costing-blocked-", "114h-ui18-variable-costing-blocked-", "115-ui21-star-column-open-", "115b-ui21-star-column-closed-", "115c-ui21-star-column-1024-closed-", "115d-ui21-star-column-1024-open-", "115e-ui21-star-column-390-", "116-fa36-accounting-policy-change-", "116b-fa36-accounting-policy-change-stale-", "116c-fa36-prospective-", "116d-fa36-blocked-", "117-ui22-pinned-header-", "118-ui18-investment-center-blocked-", "118b-ui18-transfer-pricing-blocked-", "119-auto-close-on-invalid-", "120-companies-last-column-1440-", "120a-companies-last-column-1180-", "120b-topbar-390-", "120c-fa26-results-fit-", "120d-investment-center-first-row-", "121-ma29-funding-need-forecast-", "121b-ma29-funding-need-forecast-stale-", "121c-ma29-out-of-scope-blocked-", "122-ui18-bank-reconciliation-blocked-", "123-fa36-missing-field-hint-", "123b-fa36-flagged-field-hint-", "124-appbar-two-rows-390-", "124b-appbar-two-rows-679-", "124c-appbar-one-row-680-"])
      assert.equal(shots.filter((entry) => entry.shot.startsWith(prefix)).length, prefix === "28-ma14-" ? 4 : 2, prefix);
    assert.equal(shots.filter((entry) => entry.shot.includes("-scrolled")).length, 2);
    for (const entry of shots) assert.match(entry.sha256, /^[0-9a-f]{64}$/u, `${entry.shot} has no sha256`);
    assert.equal(new Set(shots.map((entry) => entry.sha256)).size, shots.length, "every shot has its own bytes");
    assert.deepEqual(readdirSync(join(dir, "shots")).filter((name) => name.endsWith(".png")).length, 528);
    const raw = readFileSync(join(dir, "shots", "capture-log.json"), "utf8");
    assert.doesNotMatch(raw, /[A-Za-z]:[\\/]{1,2}(?:Users|GithubCopilot|Windows|Temp)|\/(?:home|tmp|Users)\//iu, "the evidence carries no absolute local path");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("walks the v0.48.0 scenes 116-120 in both languages", () => {
  const { result, dir } = run({ ERP_CAPTURE_SCENES: "fa36AccountingPolicyChange,fa36Blocked,ui22PinnedHeader,ui18Step7Blocked,auto119CloseOnInvalid,wrapup120Layout" });
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    assert.equal(shots.length, 26);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("walks the v0.49.0 scenes 121-124 in both languages", () => {
  const { result, dir } = run({ ERP_CAPTURE_SCENES: "ma29FundingNeedForecast,ma29Blocked,ui18Step8BankBlocked,fieldHint123,appbar124TwoRows" });
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    assert.equal(shots.length, 18);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("walks the v0.56.0 scenes 150-151 in both languages", () => {
  const { result, dir } = run({ ERP_CAPTURE_SCENES: "fa46SalesWithRightOfReturn,fa46Blocked,ma44GradualSupply,ma44Blocked" });
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    assert.equal(shots.length, 8);
    for (const prefix of ["150-fa46-sales-with-right-of-return-", "150b-fa46-missing-field-blocked-", "151-ma44-gradual-supply-", "151b-ma44-missing-field-blocked-"]) {
      assert.equal(shots.filter((entry) => entry.shot.startsWith(prefix)).length, 2, prefix);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test("walks the v0.55.0 scenes 146-149 in both languages", () => {
  const { result, dir } = run({ ERP_CAPTURE_SCENES: "fa44VariableConsideration,fa44Blocked,ma42WorkingCapitalFinancing,ma42Blocked,fa45CustomerLoyaltyPoints,fa45Blocked,ma43SafetyStock,ma43Blocked" });
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    assert.equal(shots.length, 16);
    for (const prefix of ["146-fa44-variable-consideration-", "146b-fa44-missing-field-blocked-", "147-ma42-working-capital-financing-", "147b-ma42-missing-field-blocked-", "148-fa45-customer-loyalty-points-", "148b-fa45-missing-field-blocked-", "149-ma43-safety-stock-", "149b-ma43-missing-field-blocked-"]) {
      assert.equal(shots.filter((entry) => entry.shot.startsWith(prefix)).length, 2, prefix);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test("walks the v0.54.0 scenes 140-145 in both languages", () => {
  const { result, dir } = run({ ERP_CAPTURE_SCENES: "fa41DefinedBenefitPlan,fa41Blocked,ma39ConvertibleBond,ma39Blocked,ma40ProjectSensitivity,ma40Blocked,fa42EquityMethodTransition,fa42Blocked,fa43SaleLeaseback,fa43Blocked,ma41ManagerialStatementAnalysis,ma41Blocked" });
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    assert.equal(shots.length, 24);
    for (const prefix of ["140-fa41-defined-benefit-plan-", "140b-fa41-missing-field-blocked-", "141-ma39-convertible-bond-", "141b-ma39-missing-field-blocked-", "142-ma40-project-sensitivity-", "142b-ma40-missing-field-blocked-", "143-fa42-equity-method-transition-", "143b-fa42-missing-field-blocked-", "144-fa43-sale-leaseback-", "144b-fa43-missing-field-blocked-", "145-ma41-managerial-statement-analysis-", "145b-ma41-missing-field-blocked-"]) {
      assert.equal(shots.filter((entry) => entry.shot.startsWith(prefix)).length, 2, prefix);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test("walks the v0.53.0 scenes 138-139 in both languages", () => {
  const { result, dir } = run({ ERP_CAPTURE_SCENES: "fa40FairValueMeasurement,fa40Blocked,ma38PortfolioRisk,ma38Blocked" });
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    assert.equal(shots.length, 8);
    for (const prefix of ["138-fa40-fair-value-measurement-", "138b-fa40-net-not-positive-blocked-", "139-ma38-portfolio-risk-", "139b-ma38-missing-field-blocked-"]) {
      assert.equal(shots.filter((entry) => entry.shot.startsWith(prefix)).length, 2, prefix);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("walks the v0.52.0 scenes 133-137 in both languages", () => {
  const { result, dir } = run({ ERP_CAPTURE_SCENES: "ma34LeaseOrBuy,ma34Blocked,ma35OptionValuation,ma35Blocked,ma36SustainableGrowth,ma36Blocked,fa39BusinessCombination,fa39Blocked,ma37ShortTermFinancing,ma37Blocked" });
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    assert.equal(shots.length, 20);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("walks the v0.51.0 scenes 130-132 in both languages", () => {
  const { result, dir } = run({ ERP_CAPTURE_SCENES: "ma32EnterpriseValuation,ma32Blocked,ma33ProductPricing,ma33Blocked,fa38LessorLease,fa38Blocked" });
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    assert.equal(shots.length, 12);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("walks the v0.50.0 scenes 125-129 in both languages", () => {
  const { result, dir } = run({ ERP_CAPTURE_SCENES: "ma30BondValuation,ma30Blocked,ma31StockValuation,ma31Blocked,fundingNeedReason127,icons128,signedKeyboard129" });
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    assert.equal(shots.length, 22);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("walks the S66 accrual scenes 90-96 in both languages", () => {
  const { result, dir } = run({ ERP_CAPTURE_SCENES: "accrualPaired,accrualYearEnd,accrualCloseBlock,scheduleInterpret,accrualJournalInterpret,accrualAskAi,sidebarAskAi" });
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    for (const prefix of ["90-accrual-paired-preview-", "90b-accrual-paired-detail-", "91-accrual-year-end-preview-", "91b-accrual-pending-detail-", "91c-accrual-list-pending-", "91d-close-december-", "91e-accrual-auto-reversed-", "92-close-blocked-by-accrual-", "93-schedule-interpret-", "94-accrual-journal-interpret-", "95-accrual-ask-ai-", "96a-sidebar-search-none-", "96-sidebar-ask-ai-panel-"])
      assert.equal(shots.filter((entry) => entry.shot.startsWith(prefix)).length, 2, prefix);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("walks the S69 and D1237 scenes 97-102b in both languages", () => {
  const { result, dir } = run({ ERP_CAPTURE_SCENES: "fa30Asset,fa30Equity,fa30CrossField,fa30Interpret,fa20Blocked,fa8Blocked,fa9Blocked,fa15Blocked,fa16Blocked,fa17Blocked,fa18Blocked,fa19Blocked,fa12Blocked,fa13Blocked,ma25CreditPolicy,ma26OptimalCash" });
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    for (const prefix of ["97-fa30-asset-", "98-fa30-equity-", "98b-fa30-cross-field-", "99-fa30-interpret-", "100-ui18-depreciation-blocked-", "100b-ui18-costing-blocked-", "100c-ui18-write-down-blocked-", "100d-ui18-debt-investment-blocked-", "100e-ui18-fvoci-debt-blocked-", "100f-ui18-fair-value-investment-blocked-", "100g-ui18-expected-credit-loss-blocked-", "100h-ui18-bond-payable-blocked-", "100i-ui18-equity-method-blocked-", "100j-ui18-consolidation-blocked-", "101-ma25-credit-policy-", "101b-ma25-credit-policy-stale-", "102-ma26-optimal-cash-balance-", "102b-ma26-optimal-cash-balance-stale-"])
      assert.equal(shots.filter((entry) => entry.shot.startsWith(prefix)).length, 2, prefix);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("walks the v0.47.0 scenes 103-110 in both languages", () => {
  const { result, dir } = run({ ERP_CAPTURE_SCENES: "fa31NonmonetaryExchange,fa32FxTranslation,fa33HeldForSale,ma27FinancialLeverage,fa14Blocked,fa10Blocked,fa11LossBlocked,fa7Blocked,ui19RoundTrip,ui20GroupedCatalogue" });
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    for (const prefix of ["103-fa31-nonmonetary-exchange-", "103b-fa31-nonmonetary-exchange-stale-", "104-fa32-fx-translation-", "104b-fa32-fx-translation-stale-", "105-fa33-held-for-sale-", "105b-fa33-held-for-sale-stale-", "106-ma27-financial-leverage-", "106b-ma27-financial-leverage-stale-", "107-ui18-lease-liability-blocked-", "107b-ui18-appropriation-blocked-", "108-ui18-deferred-tax-loss-blocked-", "108b-ui18-bad-debt-blocked-", "109-ui19-company-round-trip-", "110-ui20-grouped-catalogue-"])
      assert.equal(shots.filter((entry) => entry.shot.startsWith(prefix)).length, 2, prefix);
    assert.equal(shots.length, 28, "14 shots per language");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("walks the v0.47.0 scenes 111-115 in both languages", () => {
  const { result, dir } = run({ ERP_CAPTURE_SCENES: "fa34SubsequentEvents,fa34NonAdjusting,sevBlocked,fa35ErrorCorrection,fa35Immaterial,ercBlocked,ma28DividendPolicy,ui18Step56Blocked,ui21StarColumn" });
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    assert.equal(shots.length, 46, "23 shots per language");
    for (const prefix of ["111c-fa34-non-adjusting-", "111d-fa34-blocked-", "112c-fa35-immaterial-", "112d-fa35-blocked-"]) assert.equal(shots.filter((entry) => entry.shot.startsWith(prefix)).length, 2, prefix);
    for (const width of ["1024", "390"]) assert.equal(shots.some((entry) => entry.shot.startsWith("115") && entry.shot.endsWith(`-${width}.png`)), true, `a ${width} shot is named with its own width`);
    assert.equal(shots.filter((entry) => entry.shot.startsWith("114")).length, 16, "eight blocked pages per language");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a withheld identifier in the answer fails the run", () => {
  const { result, dir } = run({ ERP_FAKE_LEAK: "1" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /withheld identifier PO-fake/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a consolidation journal preview with fewer than six entries fails scene 33", () => {
  const { result, dir } = run({ ERP_FAKE_FIVEENTRIES: "1", ERP_CAPTURE_SCENES: "fa13Consolidation" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /FA-13 journal preview does not show all six entries/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a run detail without the batch number fails scene 36", () => {
  const { result, dir } = run({ ERP_FAKE_NOBATCH: "1", ERP_CAPTURE_SCENES: "costingPostReverse" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /the run detail does not carry the batch number/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a posted journal without the source module JOBCOST fails scene 36", () => {
  const { result, dir } = run({ ERP_FAKE_NOMODULE: "1", ERP_CAPTURE_SCENES: "costingPostReverse" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /the posted journal does not show the source module JOBCOST/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("an answer carrying only the adjusted figure fails scene 27", () => {
  const { result, dir } = run({ ERP_FAKE_BADFIGURE: "1", ERP_CAPTURE_SCENES: "ma15JobCosting" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /MA-15 answer does not quote the key figure: 少分配 102000\.00 元/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("survey mode lists every failing scene of both combos, keeps going and still fails the run", () => {
  const { result, dir } = run({ ERP_CAPTURE_SURVEY: "1", ERP_FAKE_BADFIGURE: "1", ERP_CAPTURE_SCENES: "ma15JobCosting,costingPostReverse" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /survey: 4 scene\(s\) failed: ma15JobCosting zh-red-1440, costingPostReverse zh-red-1440, ma15JobCosting en-green-1440, costingPostReverse en-green-1440/u);
    const failures = JSON.parse(readFileSync(join(dir, "shots", "survey-failures.json"), "utf8"));
    assert.deepEqual(failures.map((f) => [f.scene, f.tag]), [["ma15JobCosting", "zh-red-1440"], ["costingPostReverse", "zh-red-1440"], ["ma15JobCosting", "en-green-1440"], ["costingPostReverse", "en-green-1440"]]);
    assert.match(failures[0].error, /MA-15 answer does not quote the key figure/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a wrong invoice status alone fails scene 31 (lines and side are right)", () => {
  const { result, dir } = run({ ERP_FAKE_STATUSWRONG: "1", ERP_CAPTURE_SCENES: "invoiceDetailInterpret" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /invoice detail shows status settled but the answer states open/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a clipped MA-14 value column fails scene 28", () => {
  const { result, dir } = run({ ERP_FAKE_MA14CLIP: "1", ERP_CAPTURE_SCENES: "ma14TransferPricing" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /MA-14 first value column header/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a clipped last MA-14 column fails the scrolled shot of scene 28", () => {
  const { result, dir } = run({ ERP_FAKE_MA14LASTCLIP: "1", ERP_CAPTURE_SCENES: "ma14TransferPricing" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /MA-14 last column header \(scrolled\)/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a table that does not overflow takes no scrolled shot", () => {
  const { result, dir } = run({ ERP_FAKE_NOWRAPOVERFLOW: "1", ERP_CAPTURE_SCENES: "ma14TransferPricing" });
  try {
    assert.equal(result.status, 0, result.stderr);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    assert.equal(shots.length, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a missing difference section fails scene 27", () => {
  const { result, dir } = run({ ERP_FAKE_NODIFF: "1" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /MA-15 overhead difference/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a catalogue that needs two pages with 1.8 s loads (no links while loading) is waited for, not abandoned at the first quiet moment", () => {
  const { result, dir } = run({ ERP_FAKE_PAGES: "2:1800", ERP_CAPTURE_SCENES: "fa21RevenueRecognition" });
  try {
    assert.equal(result.status, 0, result.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a catalogue that falls back to unlisted after it was ready (window 2: FA-22 link gone) is paged again before the sample link is clicked", () => {
  const { result, dir } = run({ ERP_FAKE_RELAPSE: "1", ERP_FAKE_PAGES: "0:300", ERP_CAPTURE_SCENES: "fa22IntangibleAssets" });
  try {
    assert.equal(result.status, 0, result.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test("a catalogue that falls back between the sample href read and its click is paged again (the click is retried, not auto-waited)", () => {
  const { result, dir } = run({ ERP_FAKE_RELAPSE_SAMPLE: "1", ERP_FAKE_PAGES: "0:300", ERP_CAPTURE_SCENES: "fa22IntangibleAssets" });
  try {
    assert.equal(result.status, 0, result.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the notice's Load more vanishing between isEnabled and click (company already listed) is not fatal", () => {
  const { result, dir } = run({ ERP_FAKE_MORE_VANISHES: "1", ERP_FAKE_PAGES: "1:300", ERP_CAPTURE_SCENES: "fa22IntangibleAssets" });
  try {
    assert.equal(result.status, 0, result.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("an unrecoverable click error on Load more is reported as it is, not as a catalogue timeout", () => {
  const { result, dir } = run({ ERP_FAKE_CLICK_BROKEN: "1", ERP_FAKE_PAGES: "1:300", ERP_CAPTURE_SCENES: "fa22IntangibleAssets" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Target page, context or browser has been closed/u);
    assert.doesNotMatch(result.stderr, /still not on the loaded pages/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a catalogue that never lists the generated company fails", () => {
  const { result, dir } = run({ ERP_FAKE_PAGES: "99:50", ERP_CAPTURE_CATALOGUE_WAIT_MS: "4000", ERP_CAPTURE_SCENES: "fa21RevenueRecognition" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /the generated company is still not on the loaded pages/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test("an unknown scene name is rejected", () => {
  const { result, dir } = run({ ERP_CAPTURE_SCENES: "noSuchScene" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /unknown scene noSuchScene/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the scene functions 26-75 are registered in the loop", () => {
  const source = captureModuleText("scenes.mjs");
  for (const name of ["fa11DeferredTax", "ma15JobCosting", "ma14TransferPricing", "orderListInterpret", "quoteListInterpret", "invoiceDetailInterpret", "fa12EquityMethod", "fa13Consolidation", "fa14LeaseLiability", "costingPreview", "costingPostReverse", "fa15DebtInvestment", "fa16FvociDebt", "fa17FairValueInvestment", "fa18ExpectedCreditLoss", "fa19BondPayable", "fa20Depreciation", "processCostingPreview", "activityCostingPostJournal", "jobCostingGlCheck", "settlementInterpret", "adjustmentInterpret", "ledgerInterpret", "ma16VariableCosting", "fa20UnitsOfProduction", "fa21RevenueRecognition", "eventInterpret", "fxRateInterpret", "accountInterpret", "ma17SupportAllocation", "dimensionInterpret", "fa22IntangibleAssets", "ma18JointProducts", "fa23EarningsPerShare", "ma19CashBudget", "fa24Provisions", "ma20EconomicOrderQuantity", "fa25BorrowingCosts", "fa9NetOffset", "ma19NoBorrowing", "ma21HighLow", "ma21Tie", "tradeTermsInterpret", "tradeOtherRowBlocked", "fa8AnswerLength", "ma22SalesMix", "ma22NotPositive", "fa26Grant", "fa26Widest", "fa11Direction"])
    assert.match(source, new RegExp(`export const scenes = \\[[^\\]]*\\b${name}\\b`, "u"), name);
  assert.equal(readdirSync(here).includes("fake-browser.mjs"), true);
});

test("a job costing preview with fewer than three transferred-account rows fails scene 45", () => {
  const { result, dir } = run({ ERP_FAKE_TWOTRANSFERS: "1", ERP_CAPTURE_SCENES: "jobCostingGlCheck" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /the transferred account check does not show 3 rows/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a first GL check table scrolled out of the final viewport fails scene 45", () => {
  const { result, dir } = run({ ERP_FAKE_FIRSTGLOFF: "1", ERP_CAPTURE_SCENES: "jobCostingGlCheck" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /MA-15 GL-COST-05 GL check is (not|outside)|MA-15 GL-COST-05 GL check/u);
    assert.doesNotMatch(result.stderr, /answer does not quote/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("preview lines scrolled out of the final viewport after the answer fail scene 45", () => {
  const { result, dir } = run({ ERP_FAKE_LINESOFF: "1", ERP_CAPTURE_SCENES: "jobCostingGlCheck" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /MA-15 GL-COST-05 preview lines/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a GL check region without the ending WIP balance fails scene 43", () => {
  const { result, dir } = run({ ERP_FAKE_NOGLFIGURE: "1", ERP_CAPTURE_SCENES: "processCostingPreview" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /GL check does not carry 10,800\.00/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a preview without the expected line figure fails scene 43", () => {
  const { result, dir } = run({ ERP_FAKE_NOLINEFIGURE: "1", ERP_CAPTURE_SCENES: "processCostingPreview" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /preview lines do not carry 43,680\.00/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a ledger answer whose excerpt is not the first three rows fails scene 48", () => {
  const { result, dir } = run({ ERP_FAKE_LEDGERALL: "1", ERP_CAPTURE_SCENES: "ledgerInterpret" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /excerpt is not the first 3 rows/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function negative(title, env, scene, pattern) {
  test(title, () => {
    const { result, dir } = run({ ...env, ERP_CAPTURE_SCENES: scene });
    try {
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, pattern);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

negative("a missing profit difference fails scene 49", { ERP_FAKE_NODIFFERENCE: "1" }, "ma16VariableCosting", /MA-16 key figure not in the result table/u);
negative("a missing result-changed hint after switching back fails scene 50", { ERP_FAKE_NOSTALE: "1" }, "fa20UnitsOfProduction", /the result-changed hint is absent/u);
negative("a wrong revenue gap fails scene 51", { ERP_FAKE_WRONGGAP: "1" }, "fa21RevenueRecognition", /FA-21 gap does not carry/u);
negative("a missing privacy line beside the event ✦ fails scene 52", { ERP_FAKE_NOPRIVACY: "1" }, "eventInterpret", /the privacy line is absent/u);
negative("a ✦ enabled on another rate row fails scene 53", { ERP_FAKE_WRONGROW: "1" }, "fxRateInterpret", /rate v2 \(another row\): aria-disabled is null, expected true/u);
negative("a missing privacy line above the rate table fails scene 53", { ERP_FAKE_NOPRIVACY: "1" }, "fxRateInterpret", /the privacy line is absent/u);
negative("a ✦ enabled on another account row fails scene 54", { ERP_FAKE_WRONGROW: "1" }, "accountInterpret", /account 1200 ✦ \(another row\): aria-disabled is null, expected true/u);
negative("an enabled edit button on the built-in account fails scene 54", { ERP_FAKE_EDITENABLED: "1" }, "accountInterpret", /has its edit button enabled in the teaching company/u);
negative("a ✦ enabled on another dimension row fails scene 56", { ERP_FAKE_WRONGROW: "1" }, "dimensionInterpret", /COST ✦ \(another row\): aria-disabled is null, expected true/u);
negative("a blocked dimension ✦ without its title reason fails scene 56", { ERP_FAKE_NOTITLE: "1" }, "dimensionInterpret", /COST ✦ title is not the "collapse the open interpretation first" reason: null/u);
negative("a missing inputs-changed hint after reordering fails scene 55", { ERP_FAKE_NOSTALE: "1" }, "ma17SupportAllocation", /result-changed hint is absent/u);
negative("a missing privacy line above the chart fails scene 54", { ERP_FAKE_NOPRIVACY: "1" }, "accountInterpret", /the privacy line is absent/u);
negative("the event reference in the scene 52 answer fails as a withheld identifier", { ERP_FAKE_EVENTREF: "1" }, "eventInterpret", /the answer carries the withheld identifier AI26-DEMO/u);

// v0.40.0 scenes 59-65
negative("a missing stale hint after changing the profit fails scene 59", { ERP_FAKE_NOSTALE: "1" }, "fa23EarningsPerShare", /result-changed hint is absent/u);
negative("an answer without the EPS figures fails scene 59", { ERP_FAKE_BADFIGURE: "1" }, "fa23EarningsPerShare", /FA-23 answer does not quote the key figure/u);
negative("a result table without the figures fails scene 59", { ERP_FAKE_NOTABLEFIGURE: "1" }, "fa23EarningsPerShare", /FA-23 key figure not in the result table/u);
negative("a cash budget table without the figures fails scene 60", { ERP_FAKE_NOTABLEFIGURE: "1" }, "ma19CashBudget", /MA-19 key figure not in the result table/u);
negative("a provision answer without the figures fails scene 61", { ERP_FAKE_BADFIGURE: "1" }, "fa24Provisions", /FA-24 answer does not quote the key figure/u);
negative("a cost table without the figures fails scene 62", { ERP_FAKE_NOTABLEFIGURE: "1" }, "ma20EconomicOrderQuantity", /MA-20 key figure not in the result table/u);
negative("a totals table without the figures fails scene 63", { ERP_FAKE_NOTABLEFIGURE: "1" }, "fa25BorrowingCosts", /FA-25 key figure not in the result table/u);
negative("a FA-9 answer that still says nothing is adjusted fails scene 64", { ERP_FAKE_OLDNOTHING: "1" }, "fa9NetOffset", /FA-9 answer still says nothing is adjusted/u);
negative("a FA-9 page that says there is no entry fails scene 64", { ERP_FAKE_JOURNALNONE: "1" }, "fa9NetOffset", /FA-9 page says there is no entry/u);
negative("a FA-9 answer without the offset sentence fails scene 64", { ERP_FAKE_BADFIGURE: "1" }, "fa9NetOffset", /FA-9 answer does not say the provisions and reversals offset/u);
negative("a no-borrowing answer that talks of borrowing fails scene 65", { ERP_FAKE_BORROWANSWER: "1" }, "ma19NoBorrowing", /MA-19 answer talks of borrowing/u);
negative("a no-borrowing answer that says every loan is repaid fails scene 65", { ERP_FAKE_ALLREPAID: "1" }, "ma19NoBorrowing", /MA-19 answer talks of repayment or all loans repaid/u);
negative("a no-borrowing page that says every loan is repaid fails scene 65", { ERP_FAKE_ALLREPAIDPAGE: "1" }, "ma19NoBorrowing", /MA-19 page says every loan is repaid/u);
negative("a no-borrowing answer without the no-borrowing statement fails scene 65", { ERP_FAKE_BADFIGURE: "1" }, "ma19NoBorrowing", /MA-19 answer does not say nothing needs to be borrowed/u);

// v0.41.0 scenes 66-70
negative("an MA-21 answer without the figures fails scene 66", { ERP_FAKE_BADFIGURE: "1" }, "ma21HighLow", /MA-21 answer does not quote/u);
negative("a panel left open on a tie fails scene 67", { ERP_FAKE_TIEOPEN: "1" }, "ma21Tie", /the panel is still open on a tie/u);
negative("a partial-discount claim fails scene 68", { ERP_FAKE_PARTIALCLAIM: "1" }, "tradeTermsInterpret", /./u);
negative("focus not returned fails scene 69", { ERP_FAKE_NOFOCUS: "1" }, "tradeOtherRowBlocked", /./u);
negative("FA-8 result cells off screen fail scene 70 even with a good answer", { ERP_FAKE_CELLSOFF: "1" }, "fa8AnswerLength", /FA-8 result cells not visible and unobstructed/u);
negative("a too long FA-8 answer fails scene 70", { ERP_FAKE_LONGANSWER: "1" }, "fa8AnswerLength", /./u);

// v0.42.0: DEMO41-66B (scene 66b asserts the points table and the forecast field on screen) and scenes 71-75
negative("the points table off screen fails scene 66b", { ERP_FAKE_POINTSOFF: "1" }, "ma21HighLow", /MA-21 points table is not inside the viewport/u);
negative("the forecast field off screen fails scene 66b", { ERP_FAKE_FORECASTOFF: "1" }, "ma21HighLow", /MA-21 forecast field is not inside the viewport/u);
negative("a missing stale hint after changing F fails scene 71b", { ERP_FAKE_NOSTALE: "1" }, "ma22SalesMix", /result-changed hint is absent/u);
negative("an MA-22 answer without W, S and the ratio fails scene 71", { ERP_FAKE_BADFIGURE: "1" }, "ma22SalesMix", /MA-22 answer does not quote the key figure/u);
negative("an MA-22 answer without W -10.00 fails scene 72", { ERP_FAKE_BADFIGURE: "1" }, "ma22NotPositive", /MA-22 answer does not quote W -10.00/u);
negative("an FA-26 answer without year 1 fails scene 73", { ERP_FAKE_BADFIGURE: "1" }, "fa26Grant", /FA-26 answer does not quote the key figure/u);
negative("49 rendered rows fail scene 74's row count", { ERP_FAKE_FEWROWS: "1" }, "fa26Widest", /renders 49 rows, expected 50/u);
negative("notes off screen fail scene 74b", { ERP_FAKE_NOTESOFF: "1" }, "fa26Widest", /FA-26 note 1 is not inside the viewport/u);
negative("an offset claim inside a movement clause fails scene 75", { ERP_FAKE_OFFSETWORD: "1" }, "fa11Direction", /FA-11 answer does not quote the key figure/u);
negative("an answer naming only one total's movement fails scene 75", { ERP_FAKE_ONEMOVE: "1" }, "fa11Direction", /FA-11 answer does not quote the key figure/u);
negative("a year-26 cell still clipped after the horizontal scroll fails scene 74d", { ERP_FAKE_GGOVERFLOW: "1", ERP_FAKE_CLIPCELL: "1", ERP_FAKE_CLIPSTAY: "1" }, "fa26Widest", /year-26 cell 4 \(scrolled\) is not inside the viewport/u);
negative("a clipped year-26 cell without a wrap overflow fails scene 74", { ERP_FAKE_GGFIT: "1", ERP_FAKE_CLIPCELL: "1" }, "fa26Widest", /are clipped but the wrap does not overflow/u);
negative("a non-zero net-method depreciation in year 26 fails scene 74", { ERP_FAKE_NETDEP: "1" }, "fa26Widest", /year-26 net-method depreciation is "5\.00"/u);
negative("a break-even row on a W <= 0 page fails scene 72", { ERP_FAKE_NEWTARGET: "1" }, "ma22NotPositive", /still has break-even or target rows/u);
negative("a missing growing-loss note fails scene 72", { ERP_FAKE_NOLOSSNOTE: "1" }, "ma22NotPositive", /growing-loss note is missing/u);
negative("an FA-26 answer outside the viewport fails scene 74a", { ERP_FAKE_ANSWERBELOW: "1" }, "fa26Widest", /FA-26 answer is not inside the viewport/u);
test("a wide FA-26 table that overflows its wrap gets the extra scene 74c shot (TEMPLATE 28), a fitting one does not", () => {
  const shotsOf = (env) => {
    const { result, dir } = run({ ...env, ERP_CAPTURE_SCENES: "fa26Widest" });
    try {
      assert.equal(result.status, 0, result.stderr + result.stdout);
      return JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot).map((entry) => entry.shot);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  assert.equal(shotsOf({ ERP_FAKE_GGFIT: "1" }).filter((shot) => shot.startsWith("74c-")).length, 0);
  // v0.50.0 (④b): the fake no longer overflows the English table by default (the fixed layout fits); ERP_FAKE_GGOVERFLOW restores the v0.47.0 gap below.
  assert.deepEqual(shotsOf({}).filter((shot) => shot.startsWith("74c-")), []);
  // The post-send layout never shows the answer and year 26 together: 74a is the answer frame, 74 the year-26 frame, in that order.
  const order = shotsOf({}).filter((shot) => /^74a?-/u.test(shot));
  assert.deepEqual(order.map((shot) => shot.slice(0, 3)), ["74a", "74-", "74a", "74-"]);
  const overflowed = shotsOf({ ERP_FAKE_GGOVERFLOW: "1" });
  assert.equal(overflowed.filter((shot) => /^74c-fa26-widest-.+-scrolled\.png$/u.test(shot)).length, 2);
  assert.equal(overflowed.filter((shot) => /^74d-fa26-widest-amounts-.+-scrolled\.png$/u.test(shot)).length, 2);
  const clippedShots = shotsOf({ ERP_FAKE_GGOVERFLOW: "1", ERP_FAKE_CLIPCELL: "1" });
  assert.equal(clippedShots.filter((shot) => /^74c-fa26-widest-.+-scrolled\.png$/u.test(shot)).length, 2);
  assert.equal(clippedShots.filter((shot) => /^74d-fa26-widest-amounts-.+-scrolled\.png$/u.test(shot)).length, 2);
});

test("MA-7 waiting on the fx rates label (the old key override) is rejected", () => {
  const patched = join(here, `capture-v0.56.0.override-${process.pid}.mjs`);
  const patchedDir = join(here, `capture.override-${process.pid}`);
  cpSync(captureDir, patchedDir, { recursive: true });
  const target = join(patchedDir, "first-calculators.mjs");
  const source = readFileSync(target, "utf8");
  const wrong = source.replace("L.activityRatesTable[combo.lang] }).waitFor()", "L.fxRatesTable[combo.lang] }).waitFor()");
  assert.notEqual(wrong, source);
  writeFileSync(target, wrong);
  writeFileSync(patched, readFileSync(captureEntry, "utf8").replace("./capture/runner.mjs", `./${basename(patchedDir)}/runner.mjs`));
  const dir = mkdtempSync(join(tmpdir(), "capture-selftest-"));
  try {
    const seedFile = join(dir, "seed-ids.json");
    writeFileSync(seedFile, JSON.stringify(seeded));
    const result = spawnSync(process.execPath, [patched, "http://127.0.0.1:1", join(dir, "shots"), seedFile], {
      cwd: resolve(here, "../../../.."),
      encoding: "utf8",
      env: { ...process.env, ERP_CAPTURE_FAKE_BROWSER: join(here, "fake-browser.mjs"), ERP_CAPTURE_FAKE_SEED: seedFile, ERP_CAPTURE_SCENES: "ma7ActivityCosting" },
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /no table named (Rates|汇率)/u);
  } finally {
    rmSync(patched, { force: true });
    rmSync(patchedDir, { recursive: true, force: true });
    rmSync(dir, { recursive: true, force: true });
  }
});
test("a reconciliation whose difference is not 0.00 fails scene 86", () => {
  const { result, dir } = run({ ERP_FAKE_BADRECON: "1", ERP_CAPTURE_SCENES: "bankAdjustments" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /scene 86: the reconciliation shows 57,777\.34/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a demo-AI badge on a page that has no ✦ fails the no-badge shot of scene 83", () => {
  const { result, dir } = run({ ERP_FAKE_BANKBADGE: "1", ERP_CAPTURE_SCENES: "bankImport" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /a no-badge shot shows a demo-AI badge/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the capture log carries no absolute local path, with or without a failing scene", () => {
  const { result, dir } = run({ ERP_CAPTURE_SCENES: "bankInterpret,bankVoided" });
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const raw = readFileSync(join(dir, "shots", "capture-log.json"), "utf8");
    assert.doesNotMatch(raw, /[A-Za-z]:[\\/]/u);
    assert.equal(JSON.parse(raw).log.filter((entry) => entry.shot).length, 4);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("every staleAfterEdit scene passes the whole results region", () => {
  const calls = [...captureText().matchAll(/await staleAfterEdit\(args, \{[^}]*\}\);/gu)].map((match) => match[0]);
  assert.ok(calls.length >= 8, `expected the stale scenes, found ${calls.length}`);
  for (const call of calls) assert.match(call, /\bregion: \w+Results\(args\.page\)/u, `a stale scene must pass region (v0.47.0 104b and 105b were cut at the bottom): ${call.slice(0, 120)}`);
});
