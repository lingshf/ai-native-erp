// D1036 ① gate 1: runs capture-v0.35.0.mjs against fake-browser.mjs (no browser, no server, no account), cwd = repo root.
//   node --test docs/demo/v0.35.0/scripts/capture.selftest.mjs   (not collected by Vitest)
// It walks all 31 scenes in both languages (62 shots), with no scene filter.
// The fake answers from the locator chain, so this does not verify a selector against the real page (gate 2 does).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

const here = import.meta.dirname;
const capture = join(here, "capture-v0.35.0.mjs");
const seeded = {
  day: "2026-01-15",
  journalId: "J-fake",
  orderId: "PO-fake",
  quoteId: "QT-fake",
  stockProduct: "STOCK",
  stockAccount: "1310",
  validUntil: "2026-02-14",
  invoices: ["AP-DEMO", "AP-DEMO2", "AP-STOCK34", "AR-STOCK34"],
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

test("walks all 31 scenes in both languages and records every shot", () => {
  const { result, dir } = run();
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const shots = JSON.parse(readFileSync(join(dir, "shots", "capture-log.json"), "utf8")).log.filter((entry) => entry.shot);
    assert.equal(shots.length, 62, "31 scenes x 2 languages");
    for (const prefix of ["01-catalogue-27-", "26-fa11-", "27-ma15-", "28-ma14-", "29-order-list-", "30-quote-list-", "31-invoice-detail-"])
      assert.equal(shots.filter((entry) => entry.shot.startsWith(prefix)).length, 2, prefix);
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

test("an answer carrying only the adjusted figure fails scene 27", () => {
  const { result, dir } = run({ ERP_FAKE_BADFIGURE: "1", ERP_CAPTURE_SCENES: "ma15JobCosting" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /MA-15 answer does not quote the key figure: 少分配 102000\.00 元/u);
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

test("a missing difference section fails scene 27", () => {
  const { result, dir } = run({ ERP_FAKE_NODIFF: "1" });
  try {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /MA-15 overhead difference/u);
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

test("the scene functions 26-31 are registered in the loop", () => {
  const source = readFileSync(capture, "utf8");
  for (const name of ["fa11DeferredTax", "ma15JobCosting", "ma14TransferPricing", "orderListInterpret", "quoteListInterpret", "invoiceDetailInterpret"])
    assert.match(source, new RegExp(`const scenes = \\[[^\\]]*\\b${name}\\b`, "u"), name);
  assert.equal(readdirSync(here).includes("fake-browser.mjs"), true);
});
