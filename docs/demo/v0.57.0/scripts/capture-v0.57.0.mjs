// v0.57.0 Demo capture (release docs, not product or CI code). Scene code lives in capture/; see capture/README.md.
// Usage: node capture-v0.57.0.mjs <address> <outDir> <seedIdsFile>   (cwd = app worktree)
import { main } from "./capture/runner.mjs";

await main();
