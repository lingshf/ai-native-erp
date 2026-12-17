// D1276: the shell contract (and zod with it) is loaded on demand, so the first screen does not carry
// zod; the health check starts this import in parallel with its request. The import goes through
// shell-contract-entry.ts so Rolldown keeps its runtime in the entry chunk (a direct import of the
// shared contract chunk would split the runtime into a chunk of its own).
export const loadShellContract = () => import("./shell-contract-entry.ts");

export type ShellContract = Awaited<ReturnType<typeof loadShellContract>>;
