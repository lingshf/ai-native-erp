import { DomainError, formatMinor } from "@erp/core/domain";
import { textbookScenarios } from "@erp/core/textbook";
import type { MasterDataRepository } from "../master-data.ts";
import { stageReport } from "../reports.ts";
import type { AiInterpretRequest } from "./index.ts";

interface DebitCredit {
  readonly debit: string;
  readonly credit: string;
}
/**
 * FAMA-02b `scenario` (D832 §2.1 FAMA-02 row, D842): the only keys sent for this scope. The
 * sample's own steps and hand-calculated numbers, and the sandbox company's adjusted trial totals
 * for the sample month. Amounts are decimal strings in the company currency, like the sample's.
 */
export interface ScenarioContext {
  readonly scope: "scenario";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly sample: string;
  readonly month: string;
  readonly steps: readonly { readonly id: string; readonly description: string }[];
  readonly expected: {
    readonly unadjusted: DebitCredit;
    readonly adjusted: DebitCredit;
    readonly postClosing: DebitCredit;
    readonly statements: {
      readonly revenue: string;
      readonly expense: string;
      readonly profit: string;
      readonly assets: string;
      readonly liabilities: string;
      readonly equity: string;
    };
  };
  readonly trial: DebitCredit & { readonly stage: "adjusted" };
}

/** The teaching sample a `scenario` request names, or undefined when there is no such sample. */
export function scenarioSample(id: unknown) {
  return textbookScenarios.find((sample) => sample.id === id);
}

const totals = ({ debit, credit }: DebitCredit): DebitCredit => ({ debit, credit });

export async function readScenarioContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<ScenarioContext> {
  const sample = input.scope.kind === "scenario" ? scenarioSample(input.scope.sample) : undefined;
  if (!sample) throw new DomainError("INVALID_INPUT");
  const owner = await repo.company(input.company);
  if (!owner || !(await repo.period(input.company, input.month)))
    throw new DomainError("NOT_FOUND");
  if (!owner.sandbox) throw new DomainError("INVALID_INPUT");
  const { trial } = await stageReport(repo, owner, input.month, "adjusted");
  const { expected } = sample;
  const { revenue, expense, profit, assets, liabilities, equity } = expected.statements;
  return {
    scope: "scenario",
    teaching: input.teaching,
    language: input.language,
    sample: sample.id,
    month: input.month,
    steps: sample.steps.map(({ id, description }) => ({ id, description })),
    expected: {
      unadjusted: totals(expected.unadjusted),
      adjusted: totals(expected.adjusted),
      postClosing: totals(expected.postClosing),
      statements: { revenue, expense, profit, assets, liabilities, equity },
    },
    trial: {
      stage: "adjusted",
      debit: formatMinor(trial.debit, owner.scale),
      credit: formatMinor(trial.credit, owner.scale),
    },
  };
}
