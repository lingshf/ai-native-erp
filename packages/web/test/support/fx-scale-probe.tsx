import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useCurrencyReads, useTradeMoney } from "../../src/trade-money.ts";
import { eurCompany } from "./fx-interim-fixtures.ts";

// FX-08a (a2): a USD amount formatted on its own, next to an optional reader of the USD scale.

function Amount() {
  const { money, failed } = useTradeMoney(eurCompany, "zh");
  return <output>{`${money(123450, "USD")}${failed ? " failed" : ""}`}</output>;
}

function Reader() {
  useCurrencyReads(eurCompany, ["USD", "EUR"]);
  return null;
}

export function ScaleProbe({ client, read }: { client: QueryClient; read: boolean }) {
  return (
    <QueryClientProvider client={client}>
      {read && <Reader />}
      <Amount />
    </QueryClientProvider>
  );
}

export const probeClient = () => new QueryClient();
