import { randomUUID } from "node:crypto";
import {
  BusinessEventService,
  JournalService,
  type BusinessEventContext,
} from "@erp/core/application";
import type { BusinessEvent, CashServiceEvent, JournalDraft, PostingRule } from "@erp/core/domain";
import { afterEach } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { aiHttpFixture } from "./ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "./ai-intent.ts";
import { trackSqliteConnections } from "./company-db-snapshot.ts";

// AI-26 (D1092) HTTP test support: company AI with one service, one party and three receipt rules
// whose codes, like every source ref and memo, are marked SECRET so a leak is one string search.
export const secrets = {
  service: "SVC_SECRET",
  party: "PARTY_SECRET",
  rules: ["RULE_CASH_SECRET", "RULE_OFFSET_SECRET", "RULE_EXACT_SECRET"],
  sourceRef: "SRC-SECRET",
  memo: "MEMO-SECRET",
} as const;
const company = "AI";

const modes = {
  demo: () => ({ ...recordingPort(new DemoAiAdapter()), provider: "demo" as const }),
  copilot() {
    const copilot = copilotPort("Synthetic interpretation.");
    return { ...recordingPort(copilot.port), provider: "copilot" as const, sent: copilot.payload };
  },
};

export const rule = (
  code: string,
  meaning: PostingRule["meaning"],
  account: string,
  exact = false,
): PostingRule => ({
  code,
  active: true,
  revision: 0,
  direction: "receive",
  meaning,
  objectScope: exact ? "exact" : "all",
  objectCode: exact ? secrets.service : "*",
  partyScope: exact ? "exact" : "all",
  partyCode: exact ? secrets.party : "*",
  account,
  dimensions: {},
  from: "2026-01-01",
  to: "2026-12-31",
});

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;

/** The service, party, consulting revenue account 4100 and the three receipt rules. */
async function seed({ master }: Fixture, events: BusinessEventService) {
  const { builtin: _, revision: __, ...revenue } = await master.account(company, "4000");
  await master.saveAccount(company, { ...revenue, code: "4100", name: "咨询收入" }, 0);
  for (const [kind, code] of [
    ["service", secrets.service],
    ["party", secrets.party],
  ] as const)
    await events.saveMaster(company, kind, {
      code,
      name: `${code} name`,
      group: "G",
      active: true,
      revision: 0,
      dimensions: {},
    });
  const [cash, offset, exact] = secrets.rules;
  await events.saveRule(company, rule(cash, "cash", "1000"));
  await events.saveRule(company, rule(offset, "offset", "4000"));
  await events.saveRule(company, rule(exact, "offset", "4100", true));
}

/** Event fields every operation shares; each event gets its own secret source ref. */
export const eventBase = () => ({
  id: randomUUID(),
  sourceRef: `${secrets.sourceRef}-${randomUUID().slice(0, 8)}`,
  date: "2026-01-15",
  memo: secrets.memo,
});

export const cashEvent = (party: string | null = secrets.party): CashServiceEvent => ({
  ...eventBase(),
  operation: "cash_service",
  direction: "receive",
  service: secrets.service,
  party,
  currency: "CNY",
  amount: "1000.00",
  dimensions: {},
});

/** A 10.00 manual journal: Dr `debit`, Cr `credit`. */
export const journalDraft = (debit = "1000", credit = "3000"): JournalDraft => ({
  ...eventBase(),
  revision: 0,
  operation: "journal",
  originalId: null,
  kind: "normal",
  headerDimensions: {},
  lines: [
    { account: debit, debit: "10", credit: "", dimensions: {}, suspense: null },
    { account: credit, debit: "", credit: "10", dimensions: {}, suspense: null },
  ],
});

/** Business-event and journal commands over the fixture's store, as the events page runs them. */
function commands({ master }: Fixture, events: BusinessEventService, journals: JournalService) {
  async function saved(draft: JournalDraft) {
    const stored = await journals.save(company, draft);
    const { fingerprint } = await journals.preview(company, stored);
    const { id: draftId, revision } = stored;
    return { company, draftId, revision, fingerprint, idempotencyKey: randomUUID() };
  }
  async function accept(event: BusinessEvent) {
    const { fingerprint } = await events.preview(company, event);
    const idempotencyKey = randomUUID();
    return events.confirm({ company, event, fingerprint, idempotencyKey, confirmation: "POST" });
  }
  return {
    events,
    accept,
    /** A manual journal accepted into the transfer queue: planned, `pending`, nothing posted. */
    async enqueue() {
      return events.enqueue({ ...(await saved(journalDraft())), confirmation: "QUEUE" });
    },
    /** Two posted lines on clearing account 1280 that net to zero, matched by one event. */
    async clearing() {
      const { builtin: _, revision: __, ...cash } = await master.account(company, "1000");
      const clearing = {
        ...cash,
        code: "1280",
        name: "Cash clearing",
        purpose: "clearing" as const,
      };
      await master.saveAccount(company, clearing, 0);
      const posted = [];
      for (const draft of [journalDraft("1280"), journalDraft("1000", "1280")])
        posted.push(await journals.confirm({ ...(await saved(draft)), confirmation: "POST" }));
      const lines = posted.map((entry, index) => ({
        entryId: entry.journalIds[0],
        lineNo: index + 1,
      }));
      return accept({ ...eventBase(), operation: "clearing.match", account: "1280", lines });
    },
    async renameAccount(code: string, name: string) {
      const { builtin: _, revision, ...old } = await master.account(company, code);
      await master.saveAccount(company, { ...old, name }, revision);
    },
  };
}

/** Registers the file's cleanup and returns `start(mode)`, one seeded fixture per test. */
export function businessEventHarness() {
  let fixture: Fixture | undefined;
  let tracking: { stop(): void } | undefined;
  afterEach(async () => {
    await fixture?.close();
    tracking?.stop();
    fixture = tracking = undefined;
  });
  return async function start(mode: keyof typeof modes = "demo") {
    tracking = trackSqliteConnections();
    const adapter = modes[mode]();
    fixture = await aiHttpFixture(adapter.port, adapter.provider);
    const events = new BusinessEventService(fixture.store, journalTools);
    await seed(fixture, events);
    const run = commands(fixture, events, new JournalService(fixture.store, journalTools));
    return { target: fixture, adapter, ...run };
  };
}

export const eventBody = (eventId: string, language: "zh" | "en" = "zh") => ({
  company,
  month: "2026-01",
  scope: { kind: "businessEvent", eventId },
  teaching: false,
  language,
});

export const sentContext = (adapter: { calls: AiCall[] }) =>
  adapter.calls.at(-1)?.context as BusinessEventContext;
