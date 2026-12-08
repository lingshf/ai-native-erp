import type { DimensionCommand } from "@erp/core/contracts/dimensions";
import type { RouteTextKey } from "../ui/route-text.ts";
import type { DimensionText, DimensionTextKey } from "./dimension-text.ts";

export type T = DimensionText;
export type TextKey = RouteTextKey<DimensionTextKey>;
export type Kind = DimensionCommand["kind"];
