// REFAC-46a acceptance 2: every zod schema the base barrel exports keeps its JSON Schema at head,
// and the head barrel exports exactly the base names minus the OpenAPI ones moved to
// `@erp/core/contracts/openapi`.
// Usage: node scripts/measure/contracts-compare.mjs <base-root> <head-root>
// Each root is a checkout whose packages/core/src/contracts resolves `zod` to the same install as
// this script, so `instanceof z.ZodType` and `z.toJSONSchema` see one zod.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { pathToFileURL } from "node:url";
import { z } from "zod";

const CONTRACTS = join("packages", "core", "src", "contracts");
const MOVED_NAMES = new Set(["openApiDocument", "verifyOpenApi", "tradeOpenApiParts"]);
const isMovedName = (name) => MOVED_NAMES.has(name) || name.endsWith("OpenApi");

const load = (file) => import(pathToFileURL(file).href);

// The barrel first, then every other contracts module (domain, shell and openapi subpaths).
async function contractModules(root) {
  const dir = join(root, CONTRACTS);
  const others = readdirSync(dir, { recursive: true })
    .map((file) => String(file))
    .filter((file) => file.endsWith(".ts") && file !== "index.ts")
    .sort();
  return {
    barrel: await load(join(dir, "index.ts")),
    modules: await Promise.all(others.map((file) => load(join(dir, file)))),
  };
}

function jsonSchemaOf(schema) {
  try {
    return { json: z.toJSONSchema(schema) };
  } catch (error) {
    return { error: String(error.message) };
  }
}

function findByName({ barrel, modules }, name) {
  if (name in barrel) return barrel[name];
  return modules.find((module) => name in module)?.[name];
}

function compareSchemas(base, head) {
  const names = Object.keys(base.barrel).filter((name) => base.barrel[name] instanceof z.ZodType);
  const differing = names.filter((name) => {
    const target = findByName(head, name);
    if (!(target instanceof z.ZodType)) return true;
    return !isDeepStrictEqual(jsonSchemaOf(base.barrel[name]), jsonSchemaOf(target));
  });
  return { compared: names.length, differing };
}

function compareNames(base, head) {
  const baseNames = Object.keys(base.barrel).sort();
  const removed = baseNames.filter(isMovedName);
  const expected = baseNames.filter((name) => !isMovedName(name));
  const actual = Object.keys(head.barrel).sort();
  return {
    removed,
    missing: expected.filter((name) => !actual.includes(name)),
    added: actual.filter((name) => !expected.includes(name)),
  };
}

async function main([baseRoot, headRoot]) {
  if (!baseRoot || !headRoot)
    throw new Error("Usage: contracts-compare.mjs <base-root> <head-root>");
  const base = await contractModules(baseRoot);
  const head = await contractModules(headRoot);
  const schemas = compareSchemas(base, head);
  const names = compareNames(base, head);
  const ok = !schemas.differing.length && !names.missing.length && !names.added.length;
  console.log(JSON.stringify({ ok, schemas, names }, null, 2));
  return ok ? 0 : 1;
}

process.exitCode = await main(process.argv.slice(2));
