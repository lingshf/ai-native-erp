// AI-10 (D870) AC1, AC2, AC5: the "AI drafted" label on journals over the real routes. A demo
// candidate saved with `aiFilled` keeps the label through later saves and posting; reversals and
// replacements derived from it are never labelled; the label stays outside the preview fingerprint.
import { randomUUID } from "node:crypto";
import { afterEach, expect, it } from "vitest";
import { aiDemoExamples, aiDraftResultSchema, type JournalDraftDto } from "@erp/core/contracts";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
const fixtures: Fixture[] = [];
afterEach(async () => {
  for (const fixture of fixtures.splice(0)) await fixture.close();
});
const company = "AI";

/** The routes of a fresh demo ledger: `call` answers status and parsed body. */
async function journalApi() {
  const fixture = await aiHttpFixture(new DemoAiAdapter(), "demo");
  fixtures.push(fixture);
  const call = async (method: string, path: string, body?: object) => {
    const response = await fetch(`${fixture.base}/api/v1/journals${path}`, {
      method,
      ...(body && { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    });
    return { status: response.status, body: await response.json() };
  };
  const candidate = async (): Promise<JournalDraftDto> => {
    const prompt = { company, month: "2026-01", prompt: aiDemoExamples.zh[0] };
    const result = aiDraftResultSchema.parse(await (await fixture.send("draft", prompt)).json());
    if (!result.draft) throw new Error("The demo answered no journal candidate");
    return result.draft;
  };
  return { call, candidate };
}
type Api = Awaited<ReturnType<typeof journalApi>>;

/** Saves `draft` as a new draft (revision 0) or over its stored revision. */
async function save(api: Api, draft: JournalDraftDto, aiFilled?: boolean, path = "drafts") {
  const target = draft.revision === 0 ? `/${path}` : `/drafts/${draft.id}`;
  const saved = await api.call(draft.revision === 0 ? "POST" : "PUT", target, {
    company,
    draft,
    ...(aiFilled === undefined ? {} : { aiFilled }),
  });
  expect(saved.status, JSON.stringify(saved.body)).toBe(draft.revision === 0 ? 201 : 200);
  const { aiFilled: label, ...stored } = saved.body;
  return { draft: stored as JournalDraftDto, aiFilled: label as boolean };
}
const fingerprintOf = async (api: Api, draft: JournalDraftDto) =>
  (await api.call("POST", "/preview", { company, draft })).body.fingerprint as string;
async function post(api: Api, draft: JournalDraftDto, fingerprint?: string) {
  const confirmed = await api.call("POST", "/confirm", {
    company,
    draftId: draft.id,
    revision: draft.revision,
    fingerprint: fingerprint ?? (await fingerprintOf(api, draft)),
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  expect(confirmed.status, JSON.stringify(confirmed.body)).toBe(200);
  return confirmed.body.journalIds as string[];
}
/** The detail label and the posted page row label of each of `ids`. */
async function labels(api: Api, ids: string[]) {
  const page = await api.call("GET", `?company=${company}&status=posted&limit=100`);
  const row = (id: string) => page.body.items.find((item: { id: string }) => item.id === id);
  const detail = async (id: string) => (await api.call("GET", `/${id}?company=${company}`)).body;
  return Promise.all(ids.map(async (id) => [(await detail(id)).entry.aiFilled, row(id).aiFilled]));
}
const edited = (draft: JournalDraftDto): JournalDraftDto => ({
  ...draft,
  lines: draft.lines.map((line) => ({
    ...line,
    debit: line.debit === "0" ? "0" : "3100",
    credit: line.credit === "0" ? "0" : "3100",
  })),
});
const derived = (
  operation: "reverse" | "replace",
  original: string,
  lines: JournalDraftDto["lines"],
) =>
  ({
    id: randomUUID(),
    revision: 0,
    sourceRef: `AI10-${operation}`,
    date: "2026-01-20",
    memo: operation,
    kind: "normal",
    operation,
    originalId: original,
    headerDimensions: {},
    lines,
  }) satisfies JournalDraftDto;

it("keeps a candidate's label through an edit, a plain resave and posting; manual stays false", async () => {
  const api = await journalApi();
  const first = await save(api, edited(await api.candidate()), true);
  expect(first.aiFilled).toBe(true);
  const again = await save(api, { ...first.draft, memo: "Reviewed" });
  expect(again.aiFilled).toBe(true);
  expect(
    (await api.call("GET", `/drafts/${first.draft.id}?company=${company}`)).body.aiFilled,
  ).toBe(true);
  const [labelled] = await post(api, again.draft);
  const manual = await save(api, { ...(await api.candidate()), id: randomUUID() });
  expect(manual.aiFilled).toBe(false);
  const [plain] = await post(api, manual.draft);
  expect(await labels(api, [labelled, plain])).toEqual([
    [true, true],
    [false, false],
  ]);
});

it("never labels a reversal or replacement of an AI-drafted journal, even when asked", async () => {
  const api = await journalApi();
  const candidate = await api.candidate();
  const [reversed] = await post(api, (await save(api, candidate, true)).draft);
  const [replaced] = await post(api, (await save(api, await api.candidate(), true)).draft);
  const reverse = await save(api, derived("reverse", reversed, []), true, "reverse");
  const replace = await save(
    api,
    derived("replace", replaced, edited(candidate).lines),
    true,
    "replace",
  );
  expect([reverse.aiFilled, replace.aiFilled]).toEqual([false, false]);
  const outputs = [...(await post(api, reverse.draft)), ...(await post(api, replace.draft))];
  expect(outputs.length).toBeGreaterThanOrEqual(2);
  expect(await labels(api, outputs)).toEqual(outputs.map(() => [false, false]));
  expect(await labels(api, [reversed, replaced])).toEqual([
    [true, true],
    [true, true],
  ]);
});

it("clears the label when a labelled draft is resaved as a reversal at its current revision", async () => {
  const api = await journalApi();
  const [manual] = await post(api, (await save(api, await api.candidate())).draft);
  const labelled = await save(api, await api.candidate(), true);
  expect(labelled.aiFilled).toBe(true);
  const { id, revision } = labelled.draft;
  const reverse = await save(api, { ...derived("reverse", manual, []), id, revision }, true);
  expect(reverse.aiFilled).toBe(false);
  expect((await api.call("GET", `/drafts/${id}?company=${company}`)).body.aiFilled).toBe(false);
  const outputs = await post(api, reverse.draft);
  expect(await labels(api, outputs)).toEqual(outputs.map(() => [false, false]));
});

it("rejects aiFilled on the strict preview request", async () => {
  const api = await journalApi();
  const draft = await api.candidate();
  expect((await api.call("POST", "/preview", { company, draft, aiFilled: true })).status).toBe(400);
});

it("fingerprints a fixed draft id and revision alike with either label; both post", async () => {
  const [left, right] = [await journalApi(), await journalApi()];
  const draft = { ...(await left.candidate()), id: "00000000-0000-4000-8000-0000000000a1" };
  const labelled = await save(left, draft, true);
  const plain = await save(right, draft);
  expect([labelled.aiFilled, plain.aiFilled, labelled.draft]).toEqual([true, false, plain.draft]);
  const fingerprint = await fingerprintOf(left, labelled.draft);
  expect(await fingerprintOf(right, plain.draft)).toBe(fingerprint);
  // Control: the fixture really pins both inputs; another id or revision changes the fingerprint.
  const otherId = await save(right, { ...draft, id: "00000000-0000-4000-8000-0000000000a2" });
  expect(await fingerprintOf(right, otherId.draft)).not.toBe(fingerprint);
  const control = { ...draft, id: "00000000-0000-4000-8000-0000000000a3" };
  const revisionOne = (await save(left, control)).draft;
  const revisionTwo = (await save(left, revisionOne)).draft;
  expect(await fingerprintOf(left, revisionTwo)).not.toBe(await fingerprintOf(left, revisionOne));
  const [leftId] = await post(left, labelled.draft, fingerprint);
  const [rightId] = await post(right, plain.draft, fingerprint);
  expect(await labels(left, [leftId])).toEqual([[true, true]]);
  expect(await labels(right, [rightId])).toEqual([[false, false]]);
});
