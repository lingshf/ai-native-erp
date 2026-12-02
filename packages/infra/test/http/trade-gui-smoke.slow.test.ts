import { fxInvoiceKeyboard } from "../support/trade-gui/fx-invoice.ts";
import { tradeGuiSmoke } from "../support/trade-gui-scenario.ts";

tradeGuiSmoke([
  ["zh", "red"],
  ["zh", "green"],
  ["en", "red"],
  ["en", "green"],
]);

// FX-08b x2: the keyboard-only foreign-currency invoice, on its own server.
fxInvoiceKeyboard();
