// OPS-01: resolves one workflow_dispatch input (branch, tag, SHA or refs/pull/<n>/head) to exactly
// one full commit SHA for bundle-measure.mjs (D487). Option-like or malformed input is refused
// before git runs, every git call ends option parsing first, and refs are looked up only by
// their fully qualified names, so a tag can never stand in for a branch of the same name.
// Usage: node scripts/measure/resolve-ref.mjs <ref>   (prints the 40-character SHA)
import { spawnSync } from "node:child_process";
import { EXIT_CODES, usageError } from "./bundle-errors.mjs";

const MAX_REF_LENGTH = 200;
// Letters, digits, ".", "_", "/" and "-", starting with a letter or digit; no "..", "//", "@{",
// trailing "/" or ".lock" (git check-ref-format rules that the character set alone allows).
const REF_CHARS = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;
const FORBIDDEN_PARTS = /\.\.|\/\/|\/\.|\.lock$|\/$|\.$/;
const FULL_SHA = /^[0-9a-f]{40}$/;
const SHA_PREFIX = /^[0-9a-f]{4,40}$/;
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
export function runGit(args, cwd = process.cwd()) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : undefined;
}

const peelToCommit = (git, sha) =>
  git(["rev-parse", "--verify", "--quiet", "--end-of-options", `${sha}^{commit}`]);

// Exactly this fully qualified ref (no shorthand lookup), peeled to its commit.
function refCommit(git, fullRef) {
  const sha = git(["show-ref", "--verify", "--hash", "--end-of-options", fullRef]);
  return sha !== undefined && FULL_SHA.test(sha) ? peelToCommit(git, sha) : undefined;
}

// Every commit whose SHA starts with the (abbreviated) hex ref.
function shaCommits(git, ref) {
  if (!SHA_PREFIX.test(ref)) return [];
  const objects = git(["rev-parse", `--disambiguate=${ref}`])?.split("\n") ?? [];
  return objects.filter((sha) => git(["cat-file", "-t", sha]) === "commit");
}

// refs/... is taken as given; a short name may be a remote branch, a tag or a SHA prefix.
function localCandidates(git, ref) {
  if (ref.startsWith("refs/")) return [refCommit(git, ref)];
  return [
    refCommit(git, `refs/remotes/${REMOTE}/${ref}`),
    refCommit(git, `refs/tags/${ref}`),
    ...shaCommits(git, ref),
  ];
}

function onlySha(ref, candidates) {
  const shas = [...new Set(candidates.filter((sha) => sha !== undefined))];
  if (shas.length > 1) throw usageError(`"${ref}" is ambiguous: ${shas.join(", ")}`);
  const [sha] = shas;
  if (sha !== undefined && !FULL_SHA.test(sha)) {
    throw usageError(`"${ref}" resolved to "${sha}", not one full 40-character SHA`);
  }
  return sha;
}

// Only a fully qualified ref or a full SHA is fetched when it is not already local.
function fetchCommit(git, ref) {
  if (!ref.startsWith("refs/") && !FULL_SHA.test(ref)) return undefined;
  const fetched = git(["fetch", "--quiet", "--no-tags", "--end-of-options", REMOTE, ref]);
  return fetched === undefined ? undefined : onlySha(ref, [peelToCommit(git, "FETCH_HEAD")]);
}

export function resolveRef(ref, git = runGit) {
  validateRef(ref);
  const sha = onlySha(ref, localCandidates(git, ref)) ?? fetchCommit(git, ref);
  if (sha === undefined) {
    throw usageError(
      `"${ref}" is not a branch of ${REMOTE}, a tag, a commit SHA or a fetchable refs/... ref`,
    );
  }
  return sha;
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
