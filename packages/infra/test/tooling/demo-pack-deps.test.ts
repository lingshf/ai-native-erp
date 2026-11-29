import { test } from "vitest";
import assert from "node:assert/strict";
import { compareMembers, selectNonAsciiExclusions } from "../../../../scripts/demo/pack-deps.mjs";

const select = (...paths: string[]) => selectNonAsciiExclusions(paths.map((path) => ({ path })));

test("D682 excludes non-ASCII paths under a package's own test or fixture directory", () => {
  assert.deepEqual(
    select(
      "node_modules/@fastify/send/test/fixtures/snow ☃",
      "node_modules/@fastify/send/test/fixtures/snow ☃/index.html",
      "node_modules/a/node_modules/b/__tests__/ü.js",
    ),
    [
      "node_modules/@fastify/send/test/fixtures/snow ☃",
      "node_modules/a/node_modules/b/__tests__/ü.js",
    ],
  );
});

test("D682 refuses runtime files of packages that are merely named like a test directory", () => {
  for (const path of [
    "node_modules/fixtures/lib/ü.js",
    "node_modules/@scope/tests/lib/ü.js",
    "node_modules/a/node_modules/fixtures/ü.js",
    "node_modules/a/test/node_modules/b/lib/ü.js",
    "node_modules/a/lib/ü.js",
    "packages/web/dist/ü.js",
  ])
    assert.throws(() => select(path), /outside test or fixture directories/u, path);
});

test("the packed member list must match the expected list exactly", () => {
  const members = [
    "node_modules/",
    "node_modules/a/",
    "node_modules/a[1].js",
    "node_modules/x",
  ].map((name) => ({ name }));
  assert.deepEqual(
    compareMembers(members, [
      "node_modules",
      "node_modules/a",
      "node_modules/a[1].js",
      "node_modules/y",
    ]),
    { missing: ["node_modules/y"], extra: ["node_modules/x"] },
  );
});
