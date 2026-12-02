import {
  DomainError,
  minorDecimal,
  standardCostInputKeys,
  standardCostVariances,
  varianceKinds,
  varianceVerdict,
  type StandardCostInputs,
  type VarianceKind,
  type VarianceVerdict,
} from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-07 `variance` (AI epic §2.1 FAMA-07 row, D863): the only keys sent for this scope. The
 * output, the standard cost card, the actual usage and prices and the four variances the server
 * recomputes at the company's scale; no account, company name or other ledger data.
 */
export interface VarianceContext {
  readonly scope: "variance";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly units: string;
  readonly card: {
    readonly standardQuantity: string;
    readonly standardPrice: string;
    readonly standardHours: string;
    readonly standardRate: string;
  };
  readonly actual: {
    readonly actualQuantity: string;
    readonly actualPrice: string;
    readonly actualHours: string;
    readonly actualRate: string;
  };
  readonly variances: readonly {
    readonly kind: VarianceKind;
    readonly amount: string;
    readonly verdict: VarianceVerdict;
  }[];
}

const DECIMAL = /^(?:0|[1-9]\d{0,39})(?:\.\d{1,39})?$/u;

/** The nine well-formed decimal strings, or undefined for any other shape (the contract is light). */
function varianceInputsOf({ scope }: AiInterpretRequest): StandardCostInputs | undefined {
  if (scope.kind !== "variance") return undefined;
  const { inputs } = scope;
  const wellFormed = standardCostInputKeys.every(
    (key) => Object.hasOwn(inputs, key) && DECIMAL.test(inputs[key] ?? ""),
  );
  if (!wellFormed || Object.keys(inputs).length !== standardCostInputKeys.length) return undefined;
  return Object.fromEntries(
    standardCostInputKeys.map((key) => [key, inputs[key]]),
  ) as StandardCostInputs;
}

export function acceptsVariance(input: AiInterpretRequest): boolean {
  return varianceInputsOf(input) !== undefined;
}

/** Reads only the company's scale; the variances are recomputed from the request's inputs. */
export async function readVarianceContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<VarianceContext> {
  const inputs = varianceInputsOf(input);
  if (!inputs) throw new TypeError("variance scope expected");
  const company = await repo.company(input.company);
  if (!company) throw new DomainError("NOT_FOUND");
  const { variances } = standardCostVariances(inputs, company.scale);
  return {
    scope: "variance",
    teaching: input.teaching,
    language: input.language,
    units: inputs.units,
    card: {
      standardQuantity: inputs.standardQuantity,
      standardPrice: inputs.standardPrice,
      standardHours: inputs.standardHours,
      standardRate: inputs.standardRate,
    },
    actual: {
      actualQuantity: inputs.actualQuantity,
      actualPrice: inputs.actualPrice,
      actualHours: inputs.actualHours,
      actualRate: inputs.actualRate,
    },
    variances: varianceKinds.map((kind) => ({
      kind,
      amount: minorDecimal(variances[kind], company.scale),
      verdict: varianceVerdict(variances[kind]),
    })),
  };
}
