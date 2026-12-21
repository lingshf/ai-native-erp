import { mkdir, writeFile } from "node:fs/promises";
import { COMBOS, FAKE, HEIGHT, WAIT_MS, WIDTH, chromium, log, out } from "./config.mjs";
import { must } from "./checks.mjs";
import { scenes } from "./scenes.mjs";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { watchDialogs } from "../../../../../scripts/r3/dialogs.mjs";

// ERP_CAPTURE_SURVEY=1 (a dry-run survey, never the evidence run): a failing scene is recorded and the loop goes on, so one run lists every placement failure; the run still fails at the end.
const SURVEY = process.env.ERP_CAPTURE_SURVEY === "1";
const failures = [];
let browser;

// The entry calls main() once every module has been evaluated, so no scene constant is read before it is initialised.
export async function main() {
  await mkdir(out, { recursive: true });
  browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const only = FAKE || SURVEY ? (process.env.ERP_CAPTURE_SCENES ?? "").split(",").filter(Boolean) : [];
    for (const name of only)
      must(
        scenes.some((scene) => scene.name === name),
        `unknown scene ${name}`,
      );
    for (const combo of COMBOS) {
      const tag = `${combo.lang}-${combo.theme}-${WIDTH}`;
      for (const scene of scenes) {
        if (only.length !== 0 && !only.includes(scene.name)) continue;
        if (!SURVEY) await inPage(combo, tag, scene);
        else
          await inPage(combo, tag, scene).catch((error) => {
            failures.push({ scene: scene.name, tag, error: String(error?.message ?? error).split("\n")[0] });
          });
      }
    }
    if (failures.length > 0) throw new Error(`survey: ${failures.length} scene(s) failed: ${failures.map((f) => `${f.scene} ${f.tag}`).join(", ")}`);
  } finally {
    if (failures.length > 0) await writeFile(join(out, "survey-failures.json"), withoutLocalPaths(JSON.stringify(failures, null, 2)));
    await browser.close();
    await writeFile(join(out, "capture-log.json"), withoutLocalPaths(JSON.stringify({ log }, null, 2)));
  }
  console.log(`capture done shots=${log.filter((entry) => entry.shot).length}`);
}

/** The evidence keeps no absolute local path: the app tree, the tool tree, the evidence directory and TEMP become placeholders (both slash forms, longest first). */
function withoutLocalPaths(text) {
  const roots = [
    [resolve(out), "<evidence>"],
    [resolve(dirname(new URL(import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/u, "")), ".."), "<tool>"],
    [resolve(process.cwd()), "<app>"],
    [resolve(tmpdir()), "%TEMP%"],
  ].sort((a, b) => b[0].length - a[0].length);
  let result = text;
  for (const [root, placeholder] of roots) {
    for (const form of [root, root.replaceAll("\\", "/"), root.replaceAll("\\", "\\\\")])
      result = result.replaceAll(form, placeholder);
  }
  return result;
}

/** A probe that must answer within 5 s whatever the page does; its timer is always cleared. */
function within(promise, label) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out`)), 5000);
  });
  return Promise.race([promise, limit])
    .catch((reason) => `unavailable: ${String(reason?.message ?? reason).slice(0, 200)}`)
    .finally(() => clearTimeout(timer));
}

/** Gate 2 of v0.44.0 died on a click timeout with no screenshot. Every probe has its own short timeout, and nothing here may replace the scene's own error: the caller rethrows that whatever happens in this function. */
async function failureDiagnostics(page, scene, tag, error, pageErrors, consoleTail) {
  try {
    await writeDiagnostics(page, scene, tag, error, pageErrors, consoleTail);
  } catch {
    // diagnostics are best effort
  }
}

async function writeDiagnostics(page, scene, tag, error, pageErrors, consoleTail) {
  const shot = await within(
    page.screenshot({ path: join(out, `FAILED-${scene}-${tag}.png`), timeout: 5000 }).then(() => "written"),
    "screenshot",
  );
  const dom = await within(
    page.evaluate(() => ({
      url: location.hash,
      readyState: document.readyState,
      animations: document.getAnimations().length,
      buttons: [...document.querySelectorAll("button")].slice(0, 25).map((button) => {
        const box = button.getBoundingClientRect();
        return {
          text: (button.textContent ?? "").trim().slice(0, 60),
          disabled: button.disabled,
          box: [box.x, box.y, box.width, box.height].map(Math.round),
        };
      }),
      dialogsOpen: document.querySelectorAll("dialog[open], [role=dialog]").length,
      mainText: (document.querySelector("main")?.innerText ?? "").slice(0, 600),
    })),
    "dom state",
  );
  const report = {
    scene,
    tag,
    error: String(error?.message ?? error)
      .split("\n")
      .slice(0, 8)
      .join("\n"),
    shot,
    dom,
    pageErrors: pageErrors.slice(-10),
    consoleTail,
  };
  await within(
    writeFile(join(out, `FAILED-${scene}-${tag}.json`), withoutLocalPaths(JSON.stringify(report, null, 2))),
    "report write",
  );
}

async function inPage(combo, tag, scene) {
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT } });
  try {
    await context.addInitScript(
      (value) => window.localStorage.setItem("erp.workspace.preferences.v1", value),
      JSON.stringify({ language: combo.lang, theme: combo.theme, teaching: true }),
    );
    const page = await context.newPage();
    const dialogs = watchDialogs(page);
    const pageErrors = [];
    const consoleTail = [];
    try {
      page.setDefaultTimeout(WAIT_MS);
      page.on("pageerror", (error) => pageErrors.push(String(error)));
      page.on("console", (message) => {
        if (message.type() !== "log") consoleTail.push(`${message.type()}: ${message.text()}`.slice(0, 300));
        if (consoleTail.length > 20) consoleTail.shift();
      });
      await scene({ page, combo, tag });
      must(pageErrors.length === 0, `${tag} ${scene.name}: ${JSON.stringify(pageErrors)}`);
    } catch (error) {
      await failureDiagnostics(page, scene.name, tag, error, pageErrors, consoleTail);
      throw error;
    } finally {
      dialogs.close();
    }
  } finally {
    await context.close();
  }
}
