import { HEIGHT, WIDTH, base, log, seeded } from "./config.mjs";
import { L } from "./labels.mjs";
import { must, mustBeOnScreen, plain, revealBottom, revealTop } from "./checks.mjs";
import { answerText, askPreview, glRegion, shoot, waitAnswer } from "./shots.mjs";
import { REVEAL_MARGIN } from "../screen.mjs";

// GL-COST-01 (D1051): the six postable demo accounts prepare.mjs creates. The answer must not carry any of them (the scope sends no account codes).
// GL-COST-02/03 roles, all among the six accounts prepare.mjs seeds: process costing's four roles and the three cost pools of MA-7's sample.
const PROCESS_ACCOUNTS = { finishedGoods: "1520", workInProcess: "1510", rawMaterials: "1530", conversion: "5300" };

const ACTIVITY_POOL = "5300";

const COST_ACCOUNTS = {
  workInProcess: "1510",
  finishedGoods: "1520",
  rawMaterials: "1530",
  costOfGoodsSold: "5200",
  labour: "2400",
  overhead: "5300",
};

const costBatch = (tag, kind = "JOBCOST") => `${kind}-${tag.toUpperCase()}`;

/** Opens "New posting", fills in the MA-15 sample, a batch number of this run, the date and the six accounts, then previews. */
async function fillAndPreview(page, combo, tag, { type = "jobCosting", kind = "JOBCOST" } = {}) {
  await page.goto(`${base}/#/costing-postings/new?company=DEFAULT`);
  const form = page.locator(`section[aria-label="${L.costNew[combo.lang]}"]`);
  await form.waitFor();
  // v0.37.0 (GL-COST-02/03): process and activity costing are chosen by the source type radio, each with its own MA sample, accounts and (process only) method.
  if (type !== "jobCosting")
    await form.locator(`input[type=radio][name="costing-sourceType"][value="${type}"]`).check();
  const sample = {
    jobCosting: L.costSample,
    processCosting: L.costProcessSample,
    activityCosting: L.costActivitySample,
  }[type];
  await form.getByRole("button", { name: sample[combo.lang] }).click();
  await form.locator("#costing-sourceRef").fill(costBatch(tag, kind));
  await form.locator("#costing-accountingDate").fill(seeded.day);
  if (type === "processCosting") {
    await form.locator('input[type=radio][name="costing-method"][value="fifo"]').check();
    for (const [role, code] of Object.entries(PROCESS_ACCOUNTS))
      await form.locator(`#costing-account-${role}`).selectOption(code);
  } else if (type === "activityCosting") {
    await form.locator("#costing-account-workInProcess").selectOption(COST_ACCOUNTS.workInProcess);
    for (const row of [1, 2, 3]) await form.locator(`#costing-account-pool-${row}`).selectOption(ACTIVITY_POOL);
  } else
    for (const [role, code] of Object.entries(COST_ACCOUNTS))
      await form.locator(`#costing-account-${role}`).selectOption(code);
  await form.getByRole("button", { name: L.costPreview[combo.lang], exact: true }).click();
  const preview = page.locator("section.costing-preview");
  await preview.getByRole("table", { name: L.costLines[combo.lang], exact: true }).waitFor();
  return preview;
}

// Scene 35: the preview of the cost transfer. The lines (at least three, with the 2,000.00 under-applied overhead on cost of goods sold) are on screen; the answer quotes the under-applied figure and carries none of the six account codes.
export async function costingPreview({ page, combo, tag }) {
  const preview = await fillAndPreview(page, combo, tag);
  const lines = preview.getByRole("table", { name: L.costLines[combo.lang], exact: true });
  const shown = async () => {
    await revealBottom(page, lines);
    await mustBeOnScreen(page, lines, `${tag} cost posting preview lines`);
    must((await lines.locator("tbody tr").count()) >= 3, `${tag} cost posting preview has fewer than three lines`);
    must(
      /(?<![\d.,])2,000\.00(?![\d.,])/u.test(await lines.innerText()),
      `${tag} cost posting preview does not carry the under-applied 2,000.00`,
    );
  };
  await shown();
  await preview.getByRole("button", { name: combo.lang === "zh" ? /^✦ 解读$/u : /^✦ Explain$/u }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  const answerFigure =
    /少分配 ?(?<![\d.,])2,?000(?:\.00)? ?元|under-applied (?<![\d.,])2,?000(?:\.00)?(?!\d|[.,]\d) is debited/u;
  const quoted = async () => {
    await shown();
    const now = await answerText(page);
    must(answerFigure.test(now), `${tag} cost posting answer does not quote the under-applied figure: ${now}`);
    for (const code of Object.values(COST_ACCOUNTS))
      must(!now.includes(code), `${tag} cost posting answer carries the account code ${code}`);
  };
  await quoted();
  log.push({ step: `${tag} cost posting answer`, answer: await answerText(page) });
  await shoot(page, combo, `35-costing-preview-${tag}`, { check: quoted });
}

// Scene 36: post the previewed batch (the detail shows Posted and the posting journal), reverse it through the dialog (preview, then confirm) and shoot the detail: Reversed with both journals. The batch number is per run, so the two combinations do not collide.
export async function costingPostReverse({ page, combo, tag }) {
  await fillAndPreview(page, combo, tag);
  await page.getByRole("button", { name: L.costPost[combo.lang], exact: true }).click();
  const heading = page.getByRole("heading", { name: new RegExp(costBatch(tag), "u") });
  await heading.waitFor();
  await page.getByText(L.costPosted[combo.lang], { exact: false }).first().waitFor();
  const journals = page.locator('section[aria-labelledby="costing-journals"]');
  must(
    (await journals.locator("dd a").count()) === 1,
    `${tag} the posted run does not show exactly the posting journal`,
  );
  const runUrl = page.url();
  const journalHref = await journals.locator("dd a").first().getAttribute("href");
  await page.goto(`${base}/#/costing-postings?company=DEFAULT`);
  const row = page.getByRole("row").filter({ hasText: costBatch(tag) });
  await row.waitFor();
  must(
    (await row.getByText(L.costPosted[combo.lang], { exact: false }).count()) >= 1,
    `${tag} the run list does not show ${costBatch(tag)} as posted`,
  );
  must(
    (await row.getByRole("cell", { name: L.costModule[combo.lang], exact: true }).count()) === 1,
    `${tag} the run list row of ${costBatch(tag)} does not carry the module ${L.costModule[combo.lang]}`,
  );
  await page.goto(new URL(journalHref, runUrl).href);
  await page.getByText(costBatch(tag), { exact: false }).first().waitFor();
  const body = await page.locator("div.body").innerText();
  must(
    /(?:来源模块|Source module): JOBCOST/u.test(body),
    `${tag} the posted journal does not show the source module JOBCOST: ${body}`,
  );
  must(
    body.includes(costBatch(tag)),
    `${tag} the posted journal memo does not carry the batch number ${costBatch(tag)}`,
  );
  await page.goto(runUrl);
  await heading.waitFor();
  const detail = page.locator('section[aria-labelledby="costing-run"]');
  must(
    (await detail.innerText()).includes(costBatch(tag)),
    `${tag} the run detail does not carry the batch number ${costBatch(tag)}`,
  );
  await page.getByRole("button", { name: L.costReverse[combo.lang], exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await dialog.getByRole("button", { name: L.costPreview[combo.lang], exact: true }).click();
  await dialog.getByRole("table", { name: L.costLines[combo.lang], exact: true }).waitFor();
  await dialog.getByRole("button", { name: L.costConfirmReverse[combo.lang], exact: true }).click();
  await dialog.waitFor({ state: "detached" });
  await page.getByText(L.costReversed[combo.lang], { exact: false }).first().waitFor();
  const final = async () => {
    await revealTop(page, heading);
    await mustBeOnScreen(page, heading, `${tag} cost posting run heading`);
    must((await journals.locator("dd a").count()) === 2, `${tag} the reversed run does not show both journals`);
    await mustBeOnScreen(page, journals, `${tag} cost posting journals`);
    await mustBeOnScreen(
      page,
      detail.getByText(L.costReversed[combo.lang], { exact: false }),
      `${tag} cost posting status Reversed`,
    );
  };
  await final();
  // AI-22 (#817): the run detail carries "✦ 解读这次结转" beside its heading; the answer says the run was reversed and, like the scope's disclosure, names no batch number, journal id, account code or date.
  await detail.getByRole("button", { name: new RegExp(L.explainRun[combo.lang], "u") }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  const reversedWord = { zh: "已冲销", en: "has been reversed" }[combo.lang];
  const quoted = async () => {
    await final();
    const now = await answerText(page);
    must(now.includes(reversedWord), `${tag} cost posting run answer does not say the run ${reversedWord}: ${now}`);
    must(!now.includes(costBatch(tag)), `${tag} cost posting run answer carries the batch number ${costBatch(tag)}`);
    for (const code of Object.values(COST_ACCOUNTS))
      must(!now.includes(code), `${tag} cost posting run answer carries the account code ${code}`);
  };
  await quoted();
  log.push({ step: `${tag} cost posting run answer`, answer: await answerText(page) });
  await shoot(page, combo, `36-costing-post-reverse-${tag}`, { keepScroll: true, check: quoted });
}

/** Shared by 43-45: the GL check regions and lines on screen, the answer quoting the figures and carrying no account code, one shot. */
async function costingGlShot(
  { page, combo, tag },
  { preview, regions, lines, answerFigure, lineFigures, regionFigures = [], name, label, minLines = 4 },
) {
  // Scroll once to the last region (earlier ones sit above it), then assert everything in that one viewport; nothing below scrolls again.
  const arrange = async () => {
    // The lines sit below the regions: size the viewport to the page span of regions + lines as the tall journal previews do, then reveal its top.
    const targets = [...regions, lines];
    // Resizing re-lays the page out (the heights change with the width of the columns), so measure and resize twice.
    for (let pass = 0; pass < 2; pass++) {
      const boxes = [];
      for (const target of targets) {
        await target.scrollIntoViewIfNeeded();
        const box = await target.boundingBox();
        const scrollY = await page.evaluate(() => window.scrollY);
        boxes.push({ y: box.y + scrollY, height: box.height });
      }
      const top = Math.min(...boxes.map((box) => box.y));
      const bottom = Math.max(...boxes.map((box) => box.y + box.height));
      await page.setViewportSize({
        width: WIDTH,
        height: Math.max(HEIGHT, Math.ceil(bottom - top) + 2 * REVEAL_MARGIN + 60),
      });
      await revealTop(page, targets[boxes.findIndex((box) => box.y === top)]);
      await page.waitForTimeout(300);
    }
    await page.waitForTimeout(200);
  };
  const shown = async (withAnswer) => {
    for (const region of regions) {
      await mustBeOnScreen(page, region, `${tag} ${label} GL check`);
      must((await region.locator("tbody tr").count()) >= 1, `${tag} ${label} GL check table has no rows`);
    }
    must((await lines.locator("tbody tr").count()) >= minLines, `${tag} ${label} preview lines are missing`);
    await mustBeOnScreen(page, lines, `${tag} ${label} preview lines`);
    const regionText = (await Promise.all(regions.map((region) => region.innerText()))).join(" ");
    for (const figure of regionFigures)
      must(regionText.includes(figure), `${tag} ${label} GL check does not carry ${figure}`);
    const lineText = await lines.innerText();
    for (const figure of lineFigures)
      must(lineText.includes(figure), `${tag} ${label} preview lines do not carry ${figure}`);
    if (withAnswer)
      await mustBeOnScreen(
        page,
        page.locator(".ai-interpret article.ai-result .ai-interpret-answer"),
        `${tag} ${label} interpretation answer`,
      );
  };
  await arrange();
  await shown(false);
  await askPreview(page, combo, preview);
  await arrange();
  const quoted = async () => {
    await shown(true);
    const now = await answerText(page);
    for (const pattern of [typeof answerFigure === "function" ? answerFigure(combo) : answerFigure].flat())
      must(pattern.test(now), `${tag} ${label} answer does not quote the figure: ${now} (${pattern})`);
    for (const code of [...Object.values(COST_ACCOUNTS), ...Object.values(PROCESS_ACCOUNTS)])
      must(!now.includes(code), `${tag} ${label} answer carries the account code ${code}`);
  };
  await quoted();
  log.push({ step: `${tag} ${label} answer`, answer: await answerText(page) });
  await shoot(page, combo, `${name}-${tag}`, { keepScroll: true, check: quoted });
}

// Scene 43 (GL-COST-02): process costing, FIFO, MA-8 sample; the GL check table for work in process; the answer quotes 43,680.00 and 10,800.00 unformatted.
export async function processCostingPreview({ page, combo, tag }) {
  const preview = await fillAndPreview(page, combo, tag, { type: "processCosting", kind: "PROCCOST" });
  const lines = preview.getByRole("table", { name: L.costLines[combo.lang], exact: true });
  const summary = preview.locator("table.costing-summary");
  const caption = await summary.locator("caption").innerText();
  must(
    caption.includes(combo.lang === "zh" ? "先进先出法" : "FIFO"),
    `${tag} process costing summary is not FIFO: ${caption}`,
  );
  await costingGlShot(
    { page, combo, tag },
    {
      preview,
      regions: [glRegion(page, combo, L.glProcess)],
      lines,
      answerFigure: [plain("43680.00"), plain("10800.00")],
      lineFigures: ["43,680.00", "5,320.00", "26,000.00", "23,000.00"],
      regionFigures: ["10,800.00"],
      name: "43-costing-process-gl-check",
      label: "GL-COST-02",
    },
  );
}

// Scene 44 (GL-COST-03): activity costing, MA-7 sample, three cost pools; the cost pool account check table, the answer quotes 100,000.00. After the shot the run is posted and its journal must carry the source module ABCCOST.
export async function activityCostingPostJournal({ page, combo, tag }) {
  const preview = await fillAndPreview(page, combo, tag, { type: "activityCosting", kind: "ABCCOST" });
  const lines = preview.getByRole("table", { name: L.costLines[combo.lang], exact: true });
  const caption = await preview.locator("table.costing-summary caption").innerText();
  must(
    caption.includes(combo.lang === "zh" ? "作业成本法" : "activity-based costing"),
    `${tag} activity costing summary caption is wrong: ${caption}`,
  );
  await costingGlShot(
    { page, combo, tag },
    {
      preview,
      regions: [glRegion(page, combo, L.glActivity)],
      lines,
      answerFigure: [plain("100000.00")],
      lineFigures: ["100,000.00", "30,000.00", "20,000.00", "50,000.00"],
      name: "44-costing-activity-gl-check",
      label: "GL-COST-03",
    },
  );
  await page.getByRole("button", { name: L.costPost[combo.lang], exact: true }).click();
  await page.waitForURL(/#\/costing-postings\/[0-9a-f-]{36}/u);
  const journals = page.locator('section[aria-labelledby="costing-journals"]');
  const href = await journals.locator("dd a").first().getAttribute("href");
  await page.goto(new URL(href, page.url()).href);
  await page.getByText(costBatch(tag, "ABCCOST"), { exact: false }).first().waitFor();
  const body = await page.locator("div.body").innerText();
  must(
    /(?:来源模块|Source module): ABCCOST/u.test(body),
    `${tag} the posted journal does not show the source module ABCCOST: ${body}`,
  );
}

// Scene 45 (GL-COST-05): the MA-15 job costing preview shows two GL check tables (work in process, transferred accounts). A batch number of its own (JOBGL), because the GL check is shown only for a fresh preview and scene 36 posts JOBCOST.
export async function jobCostingGlCheck({ page, combo, tag }) {
  const preview = await fillAndPreview(page, combo, tag, { kind: "JOBGL" });
  const lines = preview.getByRole("table", { name: L.costLines[combo.lang], exact: true });
  must(
    /(?<![\d.,])2,000\.00(?![\d.,])/u.test(await preview.innerText()),
    `${tag} job costing preview does not carry the under-applied 2,000.00`,
  );
  const answerFigure =
    /少分配 ?(?<![\d.,])2,?000(?:\.00)? ?元|under-applied (?<![\d.,])2,?000(?:\.00)?(?!\d|[.,]\d) is debited/u;
  const regions = [glRegion(page, combo, L.glProcess), glRegion(page, combo, L.glTransfers)];
  must(
    (await regions[1].locator("tbody tr").count()) === 3,
    `${tag} the transferred account check does not show 3 rows`,
  );
  await costingGlShot(
    { page, combo, tag },
    {
      preview,
      regions,
      lines,
      answerFigure,
      lineFigures: ["42,000.00", "40,500.00", "102,000.00"],
      name: "45-costing-job-gl-check",
      label: "MA-15 GL-COST-05",
      minLines: 3,
    },
  );
}
