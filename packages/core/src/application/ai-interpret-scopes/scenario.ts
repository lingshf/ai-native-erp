import { DomainError, formatMinor } from "@erp/core/domain";
import { textbookSample, type TextbookFigure } from "@erp/core/textbook";
import type { MasterDataRepository } from "../master-data.ts";
import { stageReport } from "../reports.ts";
import { textbookHostedSamples } from "../textbook-generator.ts";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-02b `scenario` (D832 §2.1 FAMA-02 row, D842), FAMA-09 (D880): the only keys sent for this
 * scope. The sample's own steps and hand-calculated `figures`, and — for a ledger sample — the
 * hosting sandbox company's adjusted trial totals for the sample month. Amounts are decimal
 * strings in the company currency, like the sample's.
 */
export interface ScenarioContext {
  readonly scope: "scenario";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly sample: string;
  readonly month: string;
  readonly steps: readonly { readonly id: string; readonly description: string }[];
  readonly figures: readonly TextbookFigure[];
  readonly trial: {
    readonly stage: "adjusted";
    readonly debit: string;
    readonly credit: string;
  } | null;
}

/** The teaching sample a `scenario` request names, or undefined when there is no such sample. */
export function scenarioSample(id: unknown) {
  return textbookSample(id);
}

/**
 * A ledger sample needs the sandbox company that hosts it, with the sample month; a calculator
 * needs any sandbox company and reads no books.
 */
export async function readScenarioContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<ScenarioContext> {
  const sample = input.scope.kind === "scenario" ? scenarioSample(input.scope.sample) : undefined;
  if (!sample) throw new DomainError("INVALID_INPUT");
  const owner = await repo.company(input.company);
  const ledger = sample.kind === "ledger";
  if (!owner) throw new DomainError("NOT_FOUND");
  // An existing company that may not explain this sample is rejected before its periods are read
  // (D880 AC6): a real company, or a sandbox that does not host a ledger sample.
  if (!owner.sandbox) throw new DomainError("INVALID_INPUT");
  if (ledger && !(await textbookHostedSamples(repo, owner.code)).includes(sample.id))
    throw new DomainError("INVALID_INPUT");
  if (ledger && !(await repo.period(input.company, input.month)))
    throw new DomainError("NOT_FOUND");
  const trial = ledger ? (await stageReport(repo, owner, input.month, "adjusted")).trial : null;
  return {
    scope: "scenario",
    teaching: input.teaching,
    language: input.language,
    sample: sample.id,
    month: input.month,
    steps: sample.steps.map(({ id, description }) => ({ id, description })),
    figures: sample.figures.map(({ key, value }) => ({ key, value })),
    trial: trial && {
      stage: "adjusted",
      debit: formatMinor(trial.debit, owner.scale),
      credit: formatMinor(trial.credit, owner.scale),
    },
  };
}
