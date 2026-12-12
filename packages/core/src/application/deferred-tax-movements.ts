import type { DeferredTaxFigures } from "@erp/core/contracts/deferred-tax";

// FA11-SIGN (D1172): the one place that tells which way each deferred tax total moved, shared by
// the ✦ demo answer and the Copilot claims, so neither compares the two signed movements.

export type DeferredTaxDirection = "rose" | "fell" | "unchanged";
export interface DeferredTaxSideMovement {
  readonly direction: DeferredTaxDirection;
  /** The movement without its sign, as the context shows it: "-2500.00" → "2500.00". */
  readonly amount: string;
}
export interface DeferredTaxMovements {
  readonly asset: DeferredTaxSideMovement;
  readonly liability: DeferredTaxSideMovement;
}

/** A total's direction from its signed movement string; nothing is recalculated or rounded. */
export function deferredTaxSideMovement(movement: string): DeferredTaxSideMovement {
  if (movement.startsWith("-")) return { direction: "fell", amount: movement.slice(1) };
  return { direction: movement === "0.00" ? "unchanged" : "rose", amount: movement };
}

/** Which way the asset and the liability totals moved, and by how much without the sign. */
export function deferredTaxMovements(
  figures: Pick<DeferredTaxFigures, "deferredTaxAsset" | "deferredTaxLiability">,
): DeferredTaxMovements {
  return {
    asset: deferredTaxSideMovement(figures.deferredTaxAsset.movement),
    liability: deferredTaxSideMovement(figures.deferredTaxLiability.movement),
  };
}
