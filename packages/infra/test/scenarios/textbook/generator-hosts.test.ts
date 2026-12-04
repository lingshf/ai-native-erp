// FAMA-09 (D880) acceptance 3 and 5: the catalogue derives each sandbox company's hosted samples
// from its posted `TEXTBOOK:` refs alone, so a company generated before FAMA-09 counts and a real
// company with the same refs never does; and the generator holds no SQL and writes only through
// application services. The 201 empty companies are created concurrently to keep this file fast.
import { readdir, readFile } from "node:fs/promises";
import { expect, it } from "vitest";
import { textbookCompanyName } from "@erp/core/application";
import { fa1ServiceCycle as fa1 } from "@erp/core/textbook";
import {
  fa1HostSamples,
  generate,
  hostsFrom,
  hostsOf,
  tb,
} from "../../support/textbook-generated.ts";
import { createSampleCompany, postStep, startTextbookApiAt } from "../../support/textbook-http.ts";

it("derives hosts from posted refs: a pre-FAMA-09 company counts, a real company never does", async () => {
  const { call, base } = await startTextbookApiAt();
  expect((await generate(base)).status).toBe(201);
  const { month: _, ...settings } = fa1.company;
  const legacy = { ...fa1.company, name: textbookCompanyName, sandbox: true };
  await createSampleCompany(call, "TB04", { company: legacy, accounts: fa1.accounts });
  await createSampleCompany(call, "TB05", fa1);
  for (const code of ["TB04", "TB05"])
    for (const step of fa1.steps) await postStep(call, code, step, `TEXTBOOK:FA-1:${step.id}`);
  expect(await hostsOf(call)).toEqual([
    { company: "TB04", samples: fa1HostSamples, legacy: true },
    ...hostsFrom(1),
  ]);

  const empty = await startTextbookApiAt();
  await Promise.all(
    Array.from({ length: 201 }, (_, index) =>
      empty.call("POST", "/api/v1/companies", { ...settings, code: tb(index + 1), sandbox: true }),
    ),
  );
  const hosts = await hostsOf(empty.call);
  expect([hosts.length, hosts[0], hosts.at(-1)]).toEqual([
    200,
    { company: "TB201", samples: [], legacy: false },
    { company: "TB02", samples: [], legacy: false },
  ]);
}, 60_000);

it("the generator's sources hold no SQL and write only through application services", async () => {
  const directory = new URL("../../../../core/src/application/", import.meta.url);
  const files = (await readdir(directory)).filter((name) => name.startsWith("textbook-generator"));
  expect(files.length).toBeGreaterThanOrEqual(5);
  for (const file of files) {
    const source = await readFile(new URL(file, directory), "utf8");
    expect(source, file).not.toMatch(/\b(SELECT|INSERT|UPDATE|DELETE)\b|\bFROM\s+\w+\s+WHERE\b/u);
    expect(source, file).not.toMatch(/\.write\(|\brepo\.(insert|update|delete|save)\w*\(/u);
  }
});
