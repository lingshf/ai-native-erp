import { L } from "./labels.mjs";
import { must, recoverable } from "./checks.mjs";
import { WAIT_MS, base } from "./config.mjs";

/** Click the notice's own "Load more" (never another Load more on the page). The notice may vanish between the check and the click, so both steps use short timeouts and a failure just means "look again". */
async function loadNextPage(page, combo) {
  const more = page
    .getByRole("status")
    .filter({ hasText: L.notLoaded[combo.lang] })
    .getByRole("button", { name: L.loadMore[combo.lang], exact: true });
  if (await more.isEnabled({ timeout: 500 }).catch(recoverable(false)))
    await more.click({ timeout: 1000 }).catch(recoverable());
}

export async function generate(page, combo) {
  await page.goto(`${base}/#/companies`);
  const button = page.getByRole("button", { name: L.generate[combo.lang] });
  await button.waitFor();
  await button.click();
  const table = page.getByRole("table", { name: L.catalogue[combo.lang] });
  await table.locator("tbody tr").first().waitFor();
  // The catalogue renders before the generated company exists; its links point at DEFAULT until the success status (listing MA-4) appears.
  await page.getByRole("status").filter({ hasText: /MA-4/u }).first().waitFor({ timeout: 120_000 });
  // Gate 2 (v0.39.0): after many generations the new company falls beyond the first company pages and the catalogue says so ("... is not on the loaded pages") and shows no open links; the notice's own [Load more] (the last one on the page) reads the next pages.
  // A click moves the catalogue from "unlisted" through its own loading state (no links) to either usable links or the next "unlisted". Ready is only the positive signal: no notice and an open link whose href carries company=. Loading and unlisted keep waiting (a link that vanishes between the count and the href read is just "not ready", so the read is short and never auto-waits for 30 s); unlisted requests the next page.
  const deadline = Date.now() + Number(process.env.ERP_CAPTURE_CATALOGUE_WAIT_MS ?? WAIT_MS * 2);
  const openLinks = table.getByRole("link", { name: L.open[combo.lang] });
  while (true) {
    must(Date.now() < deadline, `${combo.lang} the generated company is still not on the loaded pages`);
    if (await page.getByText(L.notLoaded[combo.lang]).count()) {
      await loadNextPage(page, combo);
    } else if (
      (await openLinks.count()) &&
      /[?&]company=/u.test(
        (await openLinks.first().getAttribute("href", { timeout: 500 }).catch(recoverable(null))) ?? "",
      )
    ) {
      break;
    }
    await page.waitForTimeout(100);
  }
  // The ✦ opener stays disabled while the page is still busy loading on a slow machine; a click on it would wait the full timeout.
  const opener = page.getByRole("button", { name: new RegExp(L.explain[combo.lang], "u") }).first();
  for (let i = 0; i < 600 && !(await opener.isEnabled({ timeout: 500 }).catch(recoverable(true))); i++) {
    // The company list can refetch after the links were ready and fall back to "not on the loaded pages"; that disables the opener until the notice's own [Load more] reads the page again.
    if (await page.getByText(L.notLoaded[combo.lang]).count()) await loadNextPage(page, combo);
    await page.waitForTimeout(200);
  }
  return table;
}

/** S74 run 6: the company list refetched after generate() returned (the opener was enabled then), the catalogue fell back to "not on the loaded pages" and the plain click waited 90 s on a disabled opener. The click is a short try inside the loop; while the notice shows, the next page is loaded. */
export async function clickExplain(page, combo) {
  const opener = page.getByRole("button", { name: new RegExp(L.explain[combo.lang], "u") }).first();
  const deadline = Date.now() + Number(process.env.ERP_CAPTURE_CATALOGUE_WAIT_MS ?? WAIT_MS * 2);
  while (true) {
    must(Date.now() < deadline, `${combo.lang} the ✦ opener stayed disabled`);
    if (await page.getByText(L.notLoaded[combo.lang]).count()) {
      await loadNextPage(page, combo);
    } else if (await opener.click({ timeout: 1000 }).then(() => true, recoverable(false))) return;
    await page.waitForTimeout(100);
  }
}

/**
 * Click a catalogue "open" link only once its href carries company= (the link renders before the host company loads and would land on DEFAULT).
 * Gate 2 (v0.39.0, window 2): after generate() was ready the company list refetched and the catalogue fell back to "not on the loaded pages" with no links, so the sample link is awaited with the same loop as generate(): while the notice shows, load the next page; click only on the positive signal (this sample's link present with company= in its href).
 */
export async function openSample(page, combo, id) {
  const link = page.getByRole("link", { name: `${L.open[combo.lang]} ${id}`, exact: true });
  const deadline = Date.now() + Number(process.env.ERP_CAPTURE_CATALOGUE_WAIT_MS ?? WAIT_MS * 2);
  while (true) {
    must(
      Date.now() < deadline,
      `${id} open link never got company= in its href (the catalogue stayed unlisted or loading)`,
    );
    if (await page.getByText(L.notLoaded[combo.lang]).count()) {
      await loadNextPage(page, combo);
    } else if (
      (await link.count()) &&
      /[?&]company=/u.test((await link.getAttribute("href", { timeout: 500 }).catch(recoverable(null))) ?? "")
    ) {
      // The click is inside the loop with a short timeout: a relapse between the href read and the click (link gone) is "not ready" again, not a 30 s auto-wait.
      if (await link.click({ timeout: 1000 }).then(() => true, recoverable(false))) return;
    }
    await page.waitForTimeout(100);
  }
}

/** S75 run: the opened sample page itself can fall back to "not on the loaded pages" (company list refetch, D966); load pages until the awaited element shows, within the catalogue deadline. */
export async function waitLoaded(page, combo, locator, what) {
  const deadline = Date.now() + Number(process.env.ERP_CAPTURE_CATALOGUE_WAIT_MS ?? WAIT_MS * 2);
  while (!(await locator.first().isVisible({ timeout: 500 }).catch(recoverable(false)))) {
    must(Date.now() < deadline, `${combo.lang} ${what} never appeared (the company stayed unlisted)`);
    if (await page.getByText(L.notLoaded[combo.lang]).count()) await loadNextPage(page, combo);
    await page.waitForTimeout(100);
  }
}
