// AUDIT-12 (D1161): the MA-9, MA-10 and MA-12 counterexample inputs of the task book's section 2,
// one per new claim value, shared by the claims tests (core) and the ✦ demo and length tests (infra).
import type { MakeOrBuyInputs } from "@erp/core/contracts/make-or-buy";
import type { ProductMixInputs } from "@erp/core/contracts/product-mix";
import type { SpecialOrderInputs } from "@erp/core/contracts/special-order";
import { ma9SpecialOrder, ma10MakeOrBuy, ma12Contrasts } from "@erp/core/textbook";

/** MA9-6 `equal`: the order price is the unit variable cost 180.00; reject, −87000.00. */
export const specialOrderPriceEqual: SpecialOrderInputs = {
  ...ma9SpecialOrder.inputs,
  orderPrice: "180.00",
};

/** MA9-6 `equal` within capacity and no specific cost: indifferent, 0.00. */
export const specialOrderPriceEqualFits: SpecialOrderInputs = {
  ...specialOrderPriceEqual,
  orderUnits: "1500",
  specificFixedCost: "0.00",
};

/** MA9-6 `below`: the order price 170.00 under the unit variable cost; reject, −108000.00. */
export const specialOrderPriceBelow: SpecialOrderInputs = {
  ...ma9SpecialOrder.inputs,
  orderPrice: "170.00",
};

/** MA9-6 `below`, yet the displaced sales lose margin (opportunity cost −48000.00): accept. */
export const specialOrderPriceBelowAccepted: SpecialOrderInputs = {
  ...specialOrderPriceBelow,
  regularPrice: "100.00",
  specificFixedCost: "0.00",
};

/** MA10-3 `equals`: the idle capacity's income 30000.00 is exactly the buy saving. */
export const makeOrBuySavingEqualsIncome: MakeOrBuyInputs = {
  ...ma10MakeOrBuy.inputs,
  avoidableFixedCost: "93500.00",
};

/** MA10-3 null: buying wins by more than the idle capacity's income 10000.00. */
export const makeOrBuySavingAboveIncome: MakeOrBuyInputs = {
  ...ma10MakeOrBuy.inputs,
  purchasePrice: "75.00",
  idleCapacityIncome: "10000.00",
};

/** MA10-3 null: buying wins and the idle capacity earns nothing. */
export const makeOrBuyNoIncome: MakeOrBuyInputs = {
  ...makeOrBuySavingAboveIncome,
  idleCapacityIncome: "0.00",
};

const negativeMargin = ma12Contrasts.negativeMargin.inputs;

/** MA12-2 `zeroOnly`: D 小夜灯 sells at 32.00, its unit variable cost. */
export const productMixZeroOnly: ProductMixInputs = {
  ...negativeMargin,
  products: negativeMargin.products.map((product) =>
    product.label === "D 小夜灯" ? { ...product, unitPrice: "32.00" } : product,
  ),
};

/** MA12-2 `both`: D 小夜灯 at −2.00 and E 零毛利 at 0.00, neither produced. */
export const productMixZeroAndNegative: ProductMixInputs = {
  ...negativeMargin,
  products: [
    ...negativeMargin.products,
    {
      label: "E 零毛利",
      unitPrice: "30.00",
      unitVariableCost: "30.00",
      resourcePerUnit: "1.00",
      maxDemand: "100",
    },
  ],
};
