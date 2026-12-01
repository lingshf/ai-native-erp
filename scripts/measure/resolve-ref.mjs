// OPS-01: resolves one workflow_dispatch input (branch, tag, SHA or refs/pull/<n>/head) to exactly
// one full commit SHA for bundle-measure.mjs (D487). Option-like or malformed input is refused
// before git runs, and every git call ends option parsing first.
// Usage: node scripts/measure/resolve-ref.mjs <ref>   (prints the 40-character SHA)
import { spawnSync } from "node:child_process";
import { EXIT_CODES, usageError } from "./bundle-errors.mjs";

const MAX_REF_LENGTH = 200;
// Letters, digits, ".", "_", "/" and "-", starting with a letter or digit; no "..", "//", "@{",
// trailing "/" or ".lock" (git check-ref-format rules that the character set alone allows).
const REF_CHARS = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;
const FORBIDDEN_PARTS = /\.\.|\/\/|\/\.|\.lock$|\/$|\.$/;
const FULL_SHA = /^[0-9a-f]{40}$/;
const REMOTE = "origin";

export function validateRef(ref) {
  if (typeof ref !== "string" || ref === "") throw usageError("the ref is empty");
  if (ref.length > MAX_REF_LENGTH) throw usageError(`the ref is longer than ${MAX_REF_LENGTH}`);
  if (!REF_CHARS.test(ref) || FORBIDDEN_PARTS.test(ref)) {
    throw usageError(
      `"${ref}" is not a branch, tag, SHA or refs/pull/<n>/head; only letters, digits and . _ / - are allowed, starting with a letter or digit`,
    );
  }
  return ref;
}

// Runs git without a shell; returns trimmed stdout, or undefined when git fails.
export function runGit(args) {
  const result = spawnSync("git", args, { encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : undefined;
}

const revParse = (git, revision) =>
  git(["rev-parse", "--verify", "--quiet", "--end-of-options", `${revision}^{commit}`]);

function onlySha(ref, candidates) {
  const shas = [...new Set(candidates.filter((sha) => sha !== undefined))];
  if (shas.length > 1) throw usageError(`"${ref}" is ambiguous: ${shas.join(", ")}`);
  const [sha] = shas;
  if (sha !== undefined && !FULL_SHA.test(sha)) {
    throw usageError(`"${ref}" resolved to "${sha}", not one full 40-character SHA`);
  }
  return sha;
}

// A branch is origin/<ref>; a tag or SHA is <ref>; both must agree. Otherwise <ref> is fetched.
export function resolveRef(ref, git = runGit) {
  validateRef(ref);
  const local = onlySha(ref, [revParse(git, `${REMOTE}/${ref}`), revParse(git, ref)]);
  if (local !== undefined) return local;
  if (git(["fetch", "--quiet", "--no-tags", "--end-of-options", REMOTE, ref]) === undefined) {
    throw usageError(`"${ref}" is not a commit, branch or tag here, and fetching it failed`);
  }
  const fetched = onlySha(ref, [revParse(git, "FETCH_HEAD")]);
  if (fetched === undefined) throw usageError(`fetched "${ref}" but it is not a commit`);
  return fetched;
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    if (args.length !== 1) throw usageError(`expected one ref, got ${args.length} arguments`);
    console.log(resolveRef(args[0]));
  } catch (error) {
    console.error(`resolve-ref: ${error.message}`);
    process.exitCode = error.exitCode ?? EXIT_CODES.usage;
  }
}
