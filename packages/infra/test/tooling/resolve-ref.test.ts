import { test } from "vitest";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EXIT_CODES } from "../../../../scripts/measure/bundle-errors.mjs";
import { resolveRef, runGit } from "../../../../scripts/measure/resolve-ref.mjs";

const IDENTITY = ["-c", "user.name=t", "-c", "user.email=t@example.invalid"];

function newRepo(t) {
  const dir = mkdtempSync(join(tmpdir(), "erp-resolve-ref-"));
  t.onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
  const git = (...args) =>
    execFileSync("git", [...IDENTITY, ...args], { cwd: dir, encoding: "utf8" }).trim();
  git("init", "--quiet");
  const commit = (message) => {
    git("commit", "--quiet", "--allow-empty", "-m", message);
    return git("rev-parse", "HEAD");
  };
  return { dir, git, commit, resolve: (ref) => resolveRef(ref, (args) => runGit(args, dir)) };
}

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

test("R2: a branch, tag or SHA resolves by its fully qualified name; a tag never stands in for a branch", (t) => {
  const repo = newRepo(t);
  const branchSha = repo.commit("branch");
  const tagSha = repo.commit("tag");
  repo.git("update-ref", "refs/remotes/origin/release", branchSha);
  repo.git("tag", "-a", "-m", "annotated", "origin/release", tagSha);
  assert.equal(repo.resolve("release"), branchSha);
  assert.equal(repo.resolve("origin/release"), tagSha, "annotated tag peeled to its commit");
  assert.equal(repo.resolve("refs/remotes/origin/release"), branchSha);
  assert.equal(repo.resolve(branchSha.slice(0, 10)), branchSha);
  assert.equal(repo.resolve(tagSha), tagSha);

  repo.git("tag", "release", tagSha);
  assert.throws(() => repo.resolve("release"), refusal(/ambiguous/));
  assert.throws(() => repo.resolve("no-such-branch"), refusal(/not a branch of origin/));
});

test("R3: a refs/... ref missing locally is fetched from origin; a short name is not", (t) => {
  const upstream = newRepo(t);
  const pullSha = upstream.commit("pull head");
  upstream.git("update-ref", "refs/pull/7/head", pullSha);
  const clone = newRepo(t);
  clone.git("remote", "add", "origin", upstream.dir);
  assert.equal(clone.resolve("refs/pull/7/head"), pullSha);
  assert.throws(() => clone.resolve("refs/pull/8/head"), refusal(/fetchable/));
  assert.throws(() => clone.resolve("pull/7/head"), refusal(/not a branch of origin/));
});
