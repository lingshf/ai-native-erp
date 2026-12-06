import { afterAll, beforeAll, test } from "vitest";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EXIT_CODES } from "../../../../scripts/measure/bundle-errors.mjs";
import { resolveRef, runGit } from "../../../../scripts/measure/resolve-ref.mjs";

const git = (cwd, args, input) => execFileSync("git", args, { cwd, input, encoding: "utf8" });
const WHO = "t <t@example.invalid> 0 +0000";
const commitTo = (ref, mark, message) =>
  `commit ${ref}\nmark :${mark}\ncommitter ${WHO}\ndata ${message.length}\n${message}\n`;

// Every ref R2 and R3 read, written by one fast-import (marks :1 branch, :2 tag, :3 pull head).
const UPSTREAM_REFS = [
  commitTo("refs/remotes/origin/release", 1, "branch"),
  commitTo("refs/tags/hotfix", 2, "tag"),
  "reset refs/remotes/origin/hotfix\nfrom :1\n",
  `tag origin/release\nfrom :2\ntagger ${WHO}\ndata 9\nannotated\n`,
  commitTo("refs/pull/7/head", 3, "pull head"),
].join("");

// A git config value in double quotes, so `#` and `;` in a temp path don't start a comment.
const quotedConfigValue = (value) => `"${value.replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`;

// What `git remote add origin <upstream>` writes, plus no auto-maintenance: a successful fetch
// would otherwise start a detached `git maintenance run` that competes with the next test.
const cloneConfig = (upstream) =>
  `[remote "origin"]\n\turl = ${quotedConfigValue(upstream.replaceAll("\\", "/"))}\n` +
  "\tfetch = +refs/heads/*:refs/remotes/origin/*\n[maintenance]\n\tauto = false\n";

// Each git process costs 0.1-0.5 s on a loaded Windows machine (FLAKE-13), so the repositories
// are built once per file with three git calls: an upstream holding every ref, and an empty clone
// whose origin is that upstream. R2 only reads the upstream; only R3's own fetches write the clone.
function buildSharedRepos() {
  // `#` and `;` are config comment characters; R3's fetches would miss origin if the url broke.
  const root = mkdtempSync(join(tmpdir(), "erp-resolve-ref-#;-"));
  const [upstream, clone] = [join(root, "upstream"), join(root, "clone")];
  git(root, ["init", "--quiet", upstream]);
  git(upstream, ["fast-import", "--quiet", "--export-marks=.git/marks"], UPSTREAM_REFS);
  git(root, ["init", "--quiet", clone]);
  appendFileSync(join(clone, ".git", "config"), cloneConfig(upstream));
  const marks = new Map(
    readFileSync(join(upstream, ".git", "marks"), "utf8")
      .trim()
      .split("\n")
      .map((line) => line.split(" ")),
  );
  const resolverIn = (dir) => (ref) => resolveRef(ref, (args) => runGit(args, dir));
  return {
    root,
    branchSha: marks.get(":1"),
    tagSha: marks.get(":2"),
    pullSha: marks.get(":3"),
    upstreamDir: upstream,
    cloneDir: clone,
    upstream: resolverIn(upstream),
    clone: resolverIn(clone),
  };
}

let repos: ReturnType<typeof buildSharedRepos>;
beforeAll(() => {
  repos = buildSharedRepos();
});
afterAll(() => rmSync(repos.root, { recursive: true, force: true }));

test("fixture: the clone's origin url keeps a temp path containing # and ;", () => {
  const { upstreamDir, cloneDir } = repos;
  assert.match(upstreamDir, /#;/);
  const url = git(cloneDir, ["config", "--get", "remote.origin.url"]).trim();
  assert.equal(url, upstreamDir.replaceAll("\\", "/"));
});

const refusal = (pattern) => (error) =>
  error.exitCode === EXIT_CODES.usage && pattern.test(error.message);

test("R1: option-like and malformed refs are refused before git runs", () => {
  const calls = [];
  const git = (args) => {
    calls.push(args);
  };
  const malformed = ["", "-x", "--upload-pack=touch x", "main..dev", "a b", "a:b", "x;y", "a/"];
  for (const ref of [...malformed, "b.lock", "a//b", "HEAD@{1}", "a".repeat(201)]) {
    assert.throws(() => resolveRef(ref, git), refusal(/./), ref);
  }
  assert.deepEqual(calls, []);
});

test("R2: a branch, tag or SHA resolves by its fully qualified name; a tag never stands in for a branch", () => {
  const { branchSha, tagSha, upstream: resolve } = repos;
  assert.equal(resolve("release"), branchSha);
  assert.equal(resolve("origin/release"), tagSha, "annotated tag peeled to its commit");
  assert.equal(resolve("refs/remotes/origin/release"), branchSha);
  assert.equal(resolve(branchSha.slice(0, 10)), branchSha);
  assert.equal(resolve(tagSha), tagSha);

  // hotfix is both refs/remotes/origin/hotfix (branchSha) and a lightweight tag (tagSha).
  assert.throws(() => resolve("hotfix"), refusal(/ambiguous/));
  assert.throws(() => resolve("no-such-branch"), refusal(/not a branch of origin/));
});

test("R3: a refs/... ref missing locally is fetched from origin; a short name is not", () => {
  const { pullSha, clone: resolve } = repos;
  assert.equal(resolve("refs/pull/7/head"), pullSha);
  assert.throws(() => resolve("refs/pull/8/head"), refusal(/fetchable/));
  assert.throws(() => resolve("pull/7/head"), refusal(/not a branch of origin/));
});
