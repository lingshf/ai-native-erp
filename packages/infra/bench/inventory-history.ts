import assert from "node:assert/strict";
import type Database from "better-sqlite3";
import {
  consume,
  type FifoConsumption,
  type FifoLayer,
  receive,
  restore,
  reverseReceipt,
} from "../../core/src/domain/inventory-fifo.ts";

/**
 * INV-08: the deterministic movement history of every stock product. Each product follows the
 * same 100-step plan; only the receipt costs differ. Rows are written through the FIFO domain
 * functions so layers, consumptions and remaining values agree with production posting.
 */
export const inventoryLoad = Object.freeze({
  products: 2_000,
  movementsPerProduct: 100,
  openLayersPerProduct: 10,
  firstDay: "2026-01-02",
  historyDays: 168,
  asOf: "2026-03-31",
});
export const INVENTORY_ACCOUNT = "1250";
export const MICROS_PER_UNIT = 1_000_000;
const UNITS_PER_RECEIPT = 10;
const ALTERNATING_PAIRS = 40;
const STOCKED_RECEIPTS = 11;
const BASE_UNIT_COST_MINOR = 800;
const UNIT_COST_SPREAD_MINOR = 400;

export const productCode = (index: number) => `SKU${String(index).padStart(4, "0")}`;

type Reversal = "receipt_reversal" | "issue_reversal";
export type PlannedStep =
  | { readonly kind: "receipt"; readonly units: number }
  | { readonly kind: "issue"; readonly units: number }
  | { readonly kind: Reversal; readonly reverses: number };

/**
 * 40 receipt/issue pairs (issues of 9 and 11 units, so every other issue spans two layers), 11
 * stocked receipts, then each reversal kind twice around plain issues. It ends with exactly
 * `openLayersPerProduct` open layers of 10 units, so a later 15-unit sale spans two layers.
 */
export function movementPlan(): readonly PlannedStep[] {
  const steps: PlannedStep[] = [];
  const receipt = { kind: "receipt", units: UNITS_PER_RECEIPT } as const;
  const issue = (units: number) => ({ kind: "issue", units }) as const;
  const withReversal = (step: PlannedStep & { kind: "receipt" | "issue" }) => {
    const kind = step.kind === "receipt" ? "receipt_reversal" : "issue_reversal";
    steps.push(step, { kind, reverses: steps.length });
  };
  for (let pair = 0; pair < ALTERNATING_PAIRS; pair++)
    steps.push(receipt, issue(pair % 2 === 0 ? 9 : 11));
  for (let index = 0; index < STOCKED_RECEIPTS; index++) steps.push(receipt);
  withReversal(issue(15));
  withReversal(receipt);
  steps.push(issue(10));
  withReversal(issue(5));
  withReversal(receipt);
  assert.equal(steps.length, inventoryLoad.movementsPerProduct);
  return steps;
}

/** Spreads the plan over `historyDays`, so sequences rise with dates across all products. */
export function stepDate(step: number): string {
  const day = new Date(`${inventoryLoad.firstDay}T00:00:00Z`);
  const offset = Math.floor((step * inventoryLoad.historyDays) / inventoryLoad.movementsPerProduct);
  day.setUTCDate(day.getUTCDate() + offset);
  return day.toISOString().slice(0, 10);
}

/** The invoice line every movement points at; the fixture posts one per side. */
export interface MovementAnchor {
  readonly documentId: string;
  readonly lineId: string;
  readonly journalId: string;
}
export interface InventoryAnchors {
  readonly receipts: MovementAnchor;
  readonly issues: MovementAnchor;
}

export interface StockBalance {
  quantityMicros: number;
  valueMinor: number;
}
export interface ProductExpectation {
  readonly current: StockBalance;
  readonly asOf: StockBalance;
}

interface ProductState {
  readonly index: number;
  layers: FifoLayer[];
  receipts: number;
  readonly asOf: StockBalance;
  /** Movement sequence and issue consumptions by plan step, for reversals. */
  readonly sequences: number[];
  readonly consumptions: Map<number, readonly FifoConsumption[]>;
}

interface Signed {
  readonly quantityMicros: number;
  readonly costMinor: number;
}

function unitCostMinor(product: number, receipt: number): number {
  return BASE_UNIT_COST_MINOR + ((product * 7 + receipt * 13) % UNIT_COST_SPREAD_MINOR);
}

function prepareRows(db: Database.Database, anchors: InventoryAnchors) {
  const movement = db.prepare(`INSERT INTO inventory_movements(company_id,kind,product_id,
    accounting_date,document_id,line_id,quantity_micros,cost_minor,journal_id,reverses_sequence)
    VALUES('DEFAULT',?,?,?,?,?,?,?,?,?)`);
  const layer =
    db.prepare(`INSERT INTO inventory_layers VALUES('DEFAULT',?,?,'${INVENTORY_ACCOUNT}',
    ?,?,?,?)`);
  const consumption = db.prepare("INSERT INTO inventory_consumptions VALUES('DEFAULT',?,?,?,?,?)");
  return {
    movement(kind: string, product: string, date: string, moved: Signed, reverses: number | null) {
      const anchor = kind.startsWith("receipt") ? anchors.receipts : anchors.issues;
      const { documentId, lineId, journalId } = anchor;
      const { quantityMicros, costMinor } = moved;
      const args = [kind, product, date, documentId, lineId, quantityMicros, costMinor];
      return Number(movement.run(...args, journalId, reverses).lastInsertRowid);
    },
    layer(product: string, sequence: number, quantityMicros: number, costMinor: number) {
      layer.run(sequence, product, quantityMicros, costMinor, quantityMicros, costMinor);
    },
    consumptions(sequence: number, taken: readonly FifoConsumption[]) {
      for (const item of taken)
        consumption.run(
          sequence,
          item.layerSequence,
          item.inventoryAccount,
          item.quantityMicros,
          item.costMinor,
        );
    },
  };
}
type Rows = ReturnType<typeof prepareRows>;

function applyReceipt(rows: Rows, state: ProductState, date: string, units: number): Signed {
  const quantityMicros = units * MICROS_PER_UNIT;
  const costMinor = units * unitCostMinor(state.index, state.receipts++);
  const product = productCode(state.index);
  const sequence = rows.movement("receipt", product, date, { quantityMicros, costMinor }, null);
  rows.layer(product, sequence, quantityMicros, costMinor);
  state.layers = receive(state.layers, {
    sequence,
    inventoryAccount: INVENTORY_ACCOUNT,
    quantityMicros,
    costMinor,
  });
  state.sequences.push(sequence);
  return { quantityMicros, costMinor };
}

function applyIssue(rows: Rows, state: ProductState, date: string, units: number): Signed {
  const result = consume(state.layers, units * MICROS_PER_UNIT);
  assert.ok(result.ok, "the plan never issues more than is on hand");
  const moved = { quantityMicros: units * MICROS_PER_UNIT, costMinor: result.issue.costMinor };
  const sequence = rows.movement("issue", productCode(state.index), date, moved, null);
  rows.consumptions(sequence, result.issue.consumptions);
  state.layers = result.layers;
  state.consumptions.set(state.sequences.length, result.issue.consumptions);
  state.sequences.push(sequence);
  return { quantityMicros: -moved.quantityMicros, costMinor: -moved.costMinor };
}

function applyReversal(
  rows: Rows,
  state: ProductState,
  date: string,
  step: { kind: Reversal; reverses: number },
): Signed {
  const reversed = state.sequences[step.reverses];
  const taken = state.consumptions.get(step.reverses);
  let moved: Signed;
  if (step.kind === "issue_reversal") {
    assert.ok(taken, "an issue reversal points at an issue");
    state.layers = restore(state.layers, taken);
    moved = {
      quantityMicros: taken.reduce((total, item) => total + item.quantityMicros, 0),
      costMinor: taken.reduce((total, item) => total + item.costMinor, 0),
    };
  } else {
    const reversal = reverseReceipt(state.layers, reversed);
    state.layers = reversal.layers;
    moved = { quantityMicros: reversal.quantityMicros, costMinor: reversal.costMinor };
  }
  const product = productCode(state.index);
  state.sequences.push(rows.movement(step.kind, product, date, moved, reversed));
  const sign = step.kind === "issue_reversal" ? 1 : -1;
  return { quantityMicros: sign * moved.quantityMicros, costMinor: sign * moved.costMinor };
}

function applyStep(rows: Rows, state: ProductState, step: PlannedStep, date: string): Signed {
  if (step.kind === "receipt") return applyReceipt(rows, state, date, step.units);
  if (step.kind === "issue") return applyIssue(rows, state, date, step.units);
  return applyReversal(rows, state, date, step);
}

/** Final remaining quantity and cost of every layer an issue or reversal touched. */
function writeRemaining(db: Database.Database, states: readonly ProductState[]) {
  const update = db.prepare(`UPDATE inventory_layers SET remaining_quantity_micros=?,
    remaining_cost_minor=? WHERE company_id='DEFAULT' AND sequence=?`);
  for (const state of states)
    for (const layer of state.layers)
      if (layer.remainingQuantityMicros !== layer.originalQuantityMicros)
        update.run(layer.remainingQuantityMicros, layer.remainingCostMinor, layer.sequence);
}

function expectation(state: ProductState): ProductExpectation {
  const current = { quantityMicros: 0, valueMinor: 0 };
  for (const layer of state.layers) {
    current.quantityMicros += layer.remainingQuantityMicros;
    current.valueMinor += layer.remainingCostMinor;
  }
  return { current, asOf: { ...state.asOf } };
}

/**
 * Writes the whole history in one transaction, step-major so each day's movements share a
 * sequence range, and returns what the inventory views must show for every product.
 */
export function writeInventoryHistory(
  db: Database.Database,
  anchors: InventoryAnchors,
): readonly ProductExpectation[] {
  const rows = prepareRows(db, anchors);
  const plan = movementPlan();
  const states: ProductState[] = Array.from({ length: inventoryLoad.products }, (_, index) => ({
    index,
    layers: [],
    receipts: 0,
    asOf: { quantityMicros: 0, valueMinor: 0 },
    sequences: [],
    consumptions: new Map(),
  }));
  db.transaction(() => {
    plan.forEach((step, stepIndex) => {
      const date = stepDate(stepIndex);
      for (const state of states) {
        const moved = applyStep(rows, state, step, date);
        if (date > inventoryLoad.asOf) continue;
        state.asOf.quantityMicros += moved.quantityMicros;
        state.asOf.valueMinor += moved.costMinor;
      }
    });
    writeRemaining(db, states);
  })();
  return states.map(expectation);
}
