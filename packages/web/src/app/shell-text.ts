import { label, type Language, type LabelKey } from "../ui/index.ts";

/** A shell label without parameters. */
export type ShellKey = Exclude<LabelKey, "shell.httpError">;

export function shellText(language: Language) {
  return (key: ShellKey) => label(language, key);
}
