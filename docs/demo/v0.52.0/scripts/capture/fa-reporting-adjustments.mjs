import { ERC_ROUTE, SEV_ROUTE, calculatorInterpret } from "./calculator-interpret.mjs";
import { money, must, plain, resultFigures, until } from "./checks.mjs";
import { L71, L72 } from "./labels.mjs";
import { staleAfterEdit } from "./ui-scenes.mjs";

// ---- v0.47.0 scenes 103-110: FA-31, FA-32, FA-33 and MA-27 (FAMA-62..65), UI-18 steps 3 and 4, UI-19 and UI-20. Ids, labels and classes come from packages/web/src/{nonmonetary-exchange,fx-statement-translation,held-for-sale,financial-leverage}; proven only by the gate-2 real-browser rehearsal (D1036 ①). ----
const NE_ROUTE = /^#\/nonmonetary-exchange(\?|$)/u;

const FST_ROUTE = /^#\/fx-statement-translation(\?|$)/u;

const HFS_ROUTE = /^#\/held-for-sale(\?|$)/u;

const neResults = (page) => page.locator(".ne-results-body");

const fstResults = (page) => page.locator(".fst-results-body");

const hfsResults = (page) => page.locator(".hfs-results-body");

// Scene 103 (FA-31): carrying 600,000.00, fair value 750,000.00, boot paid 50,000.00, fees 10,000.00; cost 810,000.00, gain 150,000.00, boot ratio 6.25%. 103b: the fees become 20,000.00, so the cost is 820,000.00, with the stale hint.
export async function fa31NonmonetaryExchange(args) {
  const results = neResults(args.page).locator("table").first();
  await calculatorInterpret(args, {
    id: "FA-31",
    figure: money("810,000.00"),
    explain: L71.explainNe,
    name: "103-fa31-nonmonetary-exchange",
    route: NE_ROUTE,
    answerFigure: [plain("600000.00"), plain("750000.00"), plain("810000.00"), plain("150000.00"), plain("6.25")],
    anchor: () => results,
    also: resultFigures(neResults, "FA-31 result", ["810,000.00", "150,000.00", "6.25"]),
    still: true,
  });
  await staleAfterEdit(args, {
    id: "FA-31",
    field: "#ne-fees",
    value: "20000.00",
    part: results,
    region: neResults(args.page),
    name: "103b-fa31-nonmonetary-exchange-stale",
    after: ["820,000.00"],
  });
}

// Scene 104 (FA-32): assets 2,000,000.00 at 7.1000, average rate 7.0500: net profit 1,057,500.00, closing retained earnings 1,402,500.00, difference 165,000.00, closing translation difference 317,500.00. 104b: the average rate becomes 7.0000, so the net profit is 1,050,000.00 and the retained earnings 1,395,000.00, with the stale hint.
export async function fa32FxTranslation(args) {
  const results = fstResults(args.page).locator("table").first();
  await calculatorInterpret(args, {
    id: "FA-32",
    figure: money("1,402,500.00"),
    explain: L71.explainFst,
    name: "104-fa32-fx-translation",
    route: FST_ROUTE,
    answerFigure: [
      plain("14200000.00"),
      plain("1057500.00"),
      plain("1402500.00"),
      plain("165000.00"),
      plain("317500.00"),
    ],
    anchor: () => results,
    also: resultFigures(fstResults, "FA-32 result", [
      "14,200,000.00",
      "1,057,500.00",
      "1,402,500.00",
      "165,000.00",
      "317,500.00",
    ]),
    still: true,
  });
  await staleAfterEdit(args, {
    id: "FA-32",
    field: "#fst-averageRate",
    value: "7.0000",
    part: results,
    region: fstResults(args.page),
    name: "104b-fa32-fx-translation-stale",
    after: ["1,395,000.00"],
  });
}

// Scene 105 (FA-33): book value 550,000.00, written down by 50,000.00 to 500,000.00, then 25,000.00 reversed to a closing 525,000.00. 105b: the closing fair value becomes 560,000.00, so the closing net amount is 545,000.00, with the stale hint.
export async function fa33HeldForSale(args) {
  const results = hfsResults(args.page).locator("table").first();
  await calculatorInterpret(args, {
    id: "FA-33",
    figure: money("525,000.00"),
    explain: L71.explainHfs,
    name: "105-fa33-held-for-sale",
    route: HFS_ROUTE,
    answerFigure: [plain("50000.00"), plain("500000.00"), plain("25000.00"), plain("525000.00")],
    anchor: () => results,
    also: resultFigures(hfsResults, "FA-33 result", [
      "550,000.00",
      "50,000.00",
      "500,000.00",
      "25,000.00",
      "525,000.00",
    ]),
    still: true,
  });
  await staleAfterEdit(args, {
    id: "FA-33",
    field: "#hfs-closingFairValue",
    value: "560000.00",
    part: results,
    region: hfsResults(args.page),
    name: "105b-fa33-held-for-sale-stale",
    after: ["545,000.00"],
  });
}

const sevResults = (page) => page.locator(".sev-results-body");

const ercResults = (page) => page.locator(".erc-results-body");

// Scene 111 (FA-34): provision 800,000.00, judgment 1,000,000.00, tax 25.00%, reserve 10.00%: loss 200,000.00, tax 50,000.00, net profit 150,000.00, reserve 15,000.00, retained earnings 135,000.00. 111b: the judgment becomes 1,200,000.00, so the loss is 400,000.00, with the stale hint.
export async function fa34SubsequentEvents(args) {
  const results = sevResults(args.page).locator("table").first();
  await calculatorInterpret(args, {
    id: "FA-34",
    figure: money("150,000.00"),
    explain: L72.explainSev,
    name: "111-fa34-subsequent-events",
    route: SEV_ROUTE,
    answerFigure: [plain("800000.00"), plain("1000000.00"), plain("150000.00"), plain("135000.00")],
    anchor: () => results,
    also: resultFigures(sevResults, "FA-34 result", [
      "200,000.00",
      "50,000.00",
      "150,000.00",
      "15,000.00",
      "135,000.00",
    ]),
    still: true,
  });
  await staleAfterEdit(args, {
    id: "FA-34",
    field: "#sev-settlement",
    value: "1200000.00",
    part: results,
    region: sevResults(args.page),
    name: "111b-fa34-subsequent-events-stale",
    after: ["400,000.00"],
  });
}

// Scene 112 (FA-35): recorded 0.00, correct 500,000.00, material: expense 500,000.00, tax 125,000.00, net profit 375,000.00, reserve 37,500.00, retained earnings 337,500.00. 112b: the correct expense becomes 400,000.00, so the net profit is 300,000.00, with the stale hint.
export async function fa35ErrorCorrection(args) {
  const results = ercResults(args.page).locator("table").first();
  await calculatorInterpret(args, {
    id: "FA-35",
    figure: money("337,500.00"),
    explain: L72.explainErc,
    name: "112-fa35-error-correction",
    route: ERC_ROUTE,
    answerFigure: [plain("500000.00"), plain("375000.00"), plain("337500.00")],
    anchor: () => results,
    also: resultFigures(ercResults, "FA-35 result", [
      "500,000.00",
      "125,000.00",
      "375,000.00",
      "37,500.00",
      "337,500.00",
    ]),
    still: true,
  });
  await staleAfterEdit(args, {
    id: "FA-35",
    field: "#erc-correctExpense",
    value: "400000.00",
    part: results,
    region: ercResults(args.page),
    name: "112b-fa35-error-correction-stale",
    after: ["300,000.00"],
  });
}

/** Chooses the other branch of a yes/no input, then waits until the page shows `claim` in its results (the table and the claims follow the choice). */
const chooseBranch = (select, value, results, claim) => async (page) => {
  await page.locator(select).selectOption(value);
  await until(
    page,
    async () => claim.test(await results(page).innerText()),
    `${select} = ${value}: the results do not carry ${claim}`,
  );
};

// Scene 111c (FA-34): the condition did not exist at the reporting date, a non-adjusting event: every effect is 0.00 and the page only says it is disclosed in the notes. The answer repeats the typed provision and judgment and the same claim.
export async function fa34NonAdjusting(args) {
  const results = sevResults(args.page).locator("table").first();
  const claim = /非调整事项|non-adjusting event/u;
  const claimShown = async (page) =>
    must(
      claim.test(await sevResults(page).locator(".sev-claim").first().innerText()),
      `${args.tag} FA-34 non-adjusting: the first claim is not the non-adjusting one`,
    );
  await calculatorInterpret(args, {
    id: "FA-34",
    figure: money("0.00"),
    explain: L72.explainSev,
    name: "111c-fa34-non-adjusting",
    route: SEV_ROUTE,
    answerFigure: [plain("800000.00"), plain("1000000.00"), claim],
    anchor: () => results,
    also: claimShown,
    still: true,
    setup: chooseBranch("#sev-conditionExisted", "no", sevResults, claim),
  });
}

// Scene 112c (FA-35): an immaterial error is corrected in the current period: the expense 500,000.00, tax 125,000.00 and net profit 375,000.00 stay, the two opening adjustments are 0.00, and the claim says the error is not restated.
export async function fa35Immaterial(args) {
  const results = ercResults(args.page).locator("table").first();
  const claim = /不重要|immaterial/u;
  const claimShown = async (page) => {
    must(
      claim.test(await ercResults(page).locator(".erc-claim").first().innerText()),
      `${args.tag} FA-35 immaterial: the first claim is not the immaterial one`,
    );
    for (const figure of ["500,000.00", "125,000.00", "375,000.00", "0.00"])
      must(
        (await ercResults(page).innerText()).includes(figure),
        `${args.tag} FA-35 immaterial: the results do not carry ${figure}`,
      );
  };
  await calculatorInterpret(args, {
    id: "FA-35",
    figure: money("375,000.00"),
    explain: L72.explainErc,
    name: "112c-fa35-immaterial",
    route: ERC_ROUTE,
    answerFigure: [plain("500000.00"), plain("375000.00"), claim],
    anchor: () => results,
    also: claimShown,
    still: true,
    setup: chooseBranch("#erc-material", "no", ercResults, claim),
  });
}
