// The capture script is an entry file plus the modules of capture/; the self-tests and the fake browser read its text through this helper.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const here = new URL(".", import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/u, "");

export const captureEntry = join(here, "capture-v0.54.0.mjs");

export const captureDir = join(here, "capture");

export const captureModules = () =>
  readdirSync(captureDir)
    .filter((name) => name.endsWith(".mjs"))
    .map((name) => join(captureDir, name));

/** Every file of the capture script, entry first. */
export const captureFiles = () => [captureEntry, ...captureModules()];

/** The text of one module of capture/ (for example "scenes.mjs"). */
export const captureModuleText = (name) => readFileSync(join(captureDir, name), "utf8");

/** The text of the whole script, files joined by newlines. */
export const captureText = () =>
  captureFiles()
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");
