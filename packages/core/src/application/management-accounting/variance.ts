// FAMA-07 (D863): standard cost variances and their entry as a journal candidate. Read only: one
// store read finds the company's scale and, when the accounts are chosen, runs the full journal
// preview on the candidate so its errors are exactly those of the journal page.
import {
  DomainError,
  checkedCode,
  checkedVarianceAccounts,
  minorDecimal,
  standardCostVariances,
  varianceKinds,
  varianceLines,
  varianceVerdict,
  type JournalDraft,
  type StandardCostInputs,
  type VarianceLine,
  type VarianceRole,
  type VarianceVerdict,
} from "@erp/core/domain";
import type { JournalService, JournalTools } from "../journals.ts";
import type { MasterDataRepository, MasterDataStore } from "../master-data.ts";

export interface VarianceRequest {
  readonly company: string;
  readonly date: string;
  readonly inputs: StandardCostInputs;
  readonly accounts?: Readonly<Record<VarianceRole, string>> | undefined;
}
type Costs = { readonly materials: string; readonly labour: string; readonly total: string };
export interface VarianceResult {
  readonly company: string;
  readonly date: string;
  readonly currency: string;
  readonly scale: number;
  readonly standard: Costs;
  readonly actual: Costs;
  readonly variances: readonly {
    readonly kind: (typeof varianceKinds)[number];
    readonly amount: string;
    readonly verdict: VarianceVerdict;
  }[];
  readonly lines: readonly { readonly role: VarianceRole; debit: string; credit: string }[];
  /** Present when the accounts were given and the journal preview accepted the entry. */
  readonly candidate: JournalDraft | null;
}

/** The candidate entry: a new draft at revision 0, one line per non-zero amount. */
export function varianceDraft(
  id: string,
  request: Required<VarianceRequest>,
  lines: readonly VarianceLine[],
  scale: number,
): JournalDraft {
  return {
    id,
    revision: 0,
    sourceRef: `VARIANCE-${id}`,
    date: request.date,
    memo: `标准成本差异：产量 ${request.inputs.units}`,
    kind: "normal",
    operation: "journal",
    originalId: null,
    headerDimensions: {},
    lines: lines.map((line) => ({
      account: request.accounts[line.role],
      debit: minorDecimal(line.debit, scale),
      credit: minorDecimal(line.credit, scale),
      dimensions: {},
      suspense: null,
    })),
  };
}

export class VarianceService {
  private readonly store: MasterDataStore;
  private readonly journals: Pick<JournalService, "previewIn">;
  private readonly tools: Pick<JournalTools, "id">;
  constructor(
    store: MasterDataStore,
    journals: Pick<JournalService, "previewIn">,
    tools: Pick<JournalTools, "id">,
  ) {
    this.store = store;
    this.journals = journals;
    this.tools = tools;
  }
  /** Input and account errors are 400 `variance`; preview errors pass through unchanged. */
  calculate(request: VarianceRequest): Promise<VarianceResult> {
    checkedCode(request.company);
    if (request.accounts) checkedVarianceAccounts(request.accounts);
    return this.store.read((repo) => this.calculateIn(repo, request));
  }
  private async calculateIn(repo: MasterDataRepository, request: VarianceRequest) {
    const company = await repo.company(request.company);
    if (!company) throw new DomainError("NOT_FOUND");
    const { scale } = company;
    const result = standardCostVariances(request.inputs, scale);
    const lines = varianceLines(result);
    const amount = (minor: bigint) => minorDecimal(minor, scale);
    const costs = ({ materials, labour }: { materials: bigint; labour: bigint }) => ({
      materials: amount(materials),
      labour: amount(labour),
      total: amount(materials + labour),
    });
    const { accounts } = request;
    const candidate = accounts
      ? varianceDraft(this.tools.id(), { ...request, accounts }, lines, scale)
      : null;
    if (candidate) await this.journals.previewIn(repo, request.company, candidate);
    return {
      company: request.company,
      date: request.date,
      currency: company.currency,
      scale,
      standard: costs(result.standard),
      actual: costs(result.actual),
      variances: varianceKinds.map((kind) => ({
        kind,
        amount: amount(result.variances[kind]),
        verdict: varianceVerdict(result.variances[kind]),
      })),
      lines: lines.map((line) => ({
        role: line.role,
        debit: amount(line.debit),
        credit: amount(line.credit),
      })),
      candidate,
    } satisfies VarianceResult;
  }
}
