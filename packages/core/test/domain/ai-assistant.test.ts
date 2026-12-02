import { expect, it } from "vitest";
import { parseAiRationale } from "../../src/domain/ai-assistant.ts";

it("keeps the reason only from an answer that is exactly a non-empty rationale", () => {
  expect(parseAiRationale(JSON.stringify({ rationale: "Only rent is supported" }))).toBe(
    "Only rent is supported",
  );
  for (const answer of [
    "Only rent is supported",
    JSON.stringify({ rationale: "Only rent", memo: "x" }),
    JSON.stringify({ rationale: "  " }),
    JSON.stringify({ rationale: "x".repeat(2001) }),
    JSON.stringify({ rationale: 1 }),
    JSON.stringify(["Only rent"]),
  ])
    expect(parseAiRationale(answer)).toBeNull();
});
