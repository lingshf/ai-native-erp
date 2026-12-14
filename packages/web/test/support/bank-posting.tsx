// FG26-C web tests: the posting dialogs ([Adjust], [Correct], [Reverse adjustment]) and the
// replies the posting tests share.
import { fireEvent, screen, within } from "@testing-library/react";
import type { DetailLine } from "../../src/bank-statement/bank-api.ts";
import type { BankText } from "../../src/bank-statement/bank-labels.ts";
import { adjustmentId, entryId, match, matched } from "./bank-matching.tsx";

export const receipt = { adjustmentId, entryId, match };
export const adjusted: DetailLine = { ...matched(1), adjustments: [adjustmentId] };

/** Opens a line's dialog by its button and returns the dialog with its buttons. */
export async function openPostingDialog(t: BankText, opener: string) {
  fireEvent.click(await screen.findByRole("button", { name: opener }));
  const dialog = await screen.findByRole("dialog");
  const named = (name: string) => within(dialog).getByRole("button", { name }) as HTMLButtonElement;
  return {
    dialog,
    preview: () => named(t("bankStatement.posting.preview")),
    approve: () => named(t("bankStatement.posting.approve")),
  };
}
