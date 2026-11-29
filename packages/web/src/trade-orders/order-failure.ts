import { MasterDataFailure } from "../master-data-client.ts";
import type { T } from "./order-model.ts";
import { type Failure, stablePath, ruleKey } from "./order-draft.ts";

type Lines = readonly { lineId: string }[];
type ShapeIssue = { path: PropertyKey[] };

/** A request error as a Failure: field issues from a 4xx, or "outcome unknown" otherwise. */
export function requestFailure(
  t: T,
  error: unknown,
  lines: Lines,
  messages: { invalid: string; other: string },
): Failure {
  const fields = error instanceof MasterDataFailure ? (error.detail?.fieldErrors ?? []) : [];
  const definite =
    error instanceof MasterDataFailure && error.kind === "http" && (error.status ?? 500) < 500;
  return {
    message: fields.length ? messages.invalid : definite ? t("tord.issue.other") : messages.other,
    issues: fields.map((field) => ({
      path: stablePath(field.path, lines),
      key: ruleKey(field.messageKey),
    })),
    uncertain: !definite,
  };
}

/** A draft the contract rejects before any request, every issue marked as a shape error. */
export const shapeFailure = (
  message: string,
  issues: readonly ShapeIssue[],
  lines: Lines,
): Failure => ({
  message,
  issues: issues.map((issue) => ({
    path: stablePath(issue.path.map(String).join("."), lines),
    key: "tord.issue.shape",
  })),
  uncertain: false,
});
