// Self-test for scripts/demo/fetch-deps.ps1 rejection paths (CI-05 acceptance 4f, plus the
// workspace-link boundaries of acceptance 4b).
// Builds each archive by hand (ustar + gzip), so the test does not depend on whether the local
// tar can create links. Each case gets its own sandbox (the sentinel) holding a clean worktree
// and a manifest that matches it, so the refusal has to come from the member or link check,
// not the manifest check.
// Usage (from the tool worktree): node scripts/demo/selftest-fetch-deps.mjs [--evidence <dir>]
// --evidence keeps each case's fetch output and before/after snapshots as files.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";

const FETCH_SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "fetch-deps.ps1");
const EXIT_MEMBER_REFUSED = 5;
const EXIT_LINK_REFUSED = 6;
const BLOCK = 512;
const TYPE_FILE = "0";
const TYPE_HARDLINK = "1";
const TYPE_SYMLINK = "2";
const TYPE_DIR = "5";
const ARCHIVE_NAME = "demo-deps.tar.gz";
const MANIFEST_NAME = "demo-deps-manifest.json";
const GOOD_LINKS = { "node_modules/@erp/core": "packages/core" };

const sha256 = (data) => createHash("sha256").update(data).digest("hex");

// One case per bad member named in acceptance 4f (each must stop with exit 5), then one per bad
// workspace link in the lock file (each must stop with exit 6 before anything is written).
function buildCases(outsideFile) {
  const memberCases = [
    { name: "dot-dot escape", member: { path: "node_modules/../../escape.txt", type: TYPE_FILE } },
    { name: "absolute path", member: { path: "/escape.txt", type: TYPE_FILE } },
    { name: "drive letter", member: { path: "C:/escape.txt", type: TYPE_FILE } },
    {
      name: "symlink outside",
      member: { path: "node_modules/evil", type: TYPE_SYMLINK, link: outsideFile },
    },
    {
      name: "hardlink outside",
      member: { path: "node_modules/evil", type: TYPE_HARDLINK, link: "../../outside.txt" },
    },
    { name: "outside prefix", member: { path: "packages/core/x.txt", type: TYPE_FILE } },
  ].map((testCase) => ({ ...testCase, links: GOOD_LINKS, expectedExit: EXIT_MEMBER_REFUSED }));
  const linkCases = [
    { name: "link target outside packages/", links: { "node_modules/@erp/core": ".." } },
    {
      name: "link location outside node_modules/",
      links: { "node_modules/../evil": "packages/core" },
    },
  ].map((testCase) => ({
    ...testCase,
    member: { path: "node_modules/", type: TYPE_DIR },
    expectedExit: EXIT_LINK_REFUSED,
  }));
  return [...memberCases, ...linkCases];
}

function writeField(header, offset, length, value) {
  header.write(value, offset, Math.min(Buffer.byteLength(value), length), "utf8");
}

const octal = (value, length) => value.toString(8).padStart(length - 1, "0");

// POSIX ustar header: fixed offsets, checksum computed with its own field read as spaces.
function ustarHeader({ path, type, link = "", size }) {
  const header = Buffer.alloc(BLOCK);
  writeField(header, 0, 100, path);
  writeField(header, 100, 8, octal(0o644, 8));
  writeField(header, 108, 8, octal(0, 8));
  writeField(header, 116, 8, octal(0, 8));
  writeField(header, 124, 12, octal(size, 12));
  writeField(header, 136, 12, octal(Math.floor(Date.now() / 1000), 12));
  header.fill(" ", 148, 156);
  writeField(header, 156, 1, type);
  writeField(header, 157, 100, link);
  writeField(header, 257, 6, "ustar\0");
  writeField(header, 263, 2, "00");
  const checksum = header.reduce((sum, byte) => sum + byte, 0);
  writeField(header, 148, 8, `${octal(checksum, 7)}\0 `);
  return header;
}

function buildArchive(member) {
  const body = Buffer.from(member.type === TYPE_FILE ? "escaped\n" : "");
  const padding = Buffer.alloc((BLOCK - (body.length % BLOCK)) % BLOCK);
  const end = Buffer.alloc(2 * BLOCK);
  return gzipSync(
    Buffer.concat([ustarHeader({ ...member, size: body.length }), body, padding, end]),
  );
}

function git(dir, ...args) {
  return execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" }).trim();
}

// A minimal clean worktree whose lock file has the given workspace links, like the real one.
function createWorktree(sandbox, links) {
  const worktree = join(sandbox, "worktree");
  mkdirSync(join(worktree, "packages", "core"), { recursive: true });
  const linkEntries = Object.entries(links).map(([path, resolved]) => [
    path,
    { resolved, link: true },
  ]);
  const lock = {
    name: "selftest",
    lockfileVersion: 3,
    packages: { "": { name: "selftest" }, ...Object.fromEntries(linkEntries) },
  };
  writeFileSync(join(worktree, "package-lock.json"), `${JSON.stringify(lock, null, 2)}\n`);
  writeFileSync(join(worktree, "packages", "core", "package.json"), '{ "name": "@erp/core" }\n');
  writeFileSync(join(worktree, ".gitignore"), "node_modules/\ndist/\n");
  const identity = [
    "-c",
    "user.name=selftest",
    "-c",
    "user.email=selftest@invalid",
    "-c",
    "commit.gpgsign=false",
  ];
  execFileSync("git", ["init", "-q", worktree]);
  execFileSync("git", ["-C", worktree, ...identity, "add", "-A"]);
  execFileSync("git", ["-C", worktree, ...identity, "commit", "-q", "-m", "selftest"]);
  git(worktree, "status", "--porcelain");
  return worktree;
}

function writeArtifact(dir, worktree, member) {
  mkdirSync(dir);
  const archive = buildArchive(member);
  writeFileSync(join(dir, ARCHIVE_NAME), archive);
  const manifest = {
    commit: git(worktree, "rev-parse", "HEAD"),
    lockSha256: sha256(readFileSync(join(worktree, "package-lock.json"))),
    platform: process.platform,
    arch: process.arch,
    abi: process.versions.modules,
    archiveSha256: sha256(archive),
  };
  writeFileSync(join(dir, MANIFEST_NAME), `${JSON.stringify(manifest, null, 2)}\n`);
}

// Every entry under the sentinel directory, hidden ones included; links are recorded, not followed.
function listSentinel(root, dir = root, entries = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    const name = relative(root, path);
    if (lstatSync(path).isSymbolicLink()) entries.push(`${name} link ${readlinkSync(path)}`);
    else if (entry.isDirectory()) {
      entries.push(`${name} dir`);
      listSentinel(root, path, entries);
    } else entries.push(`${name} ${sha256(readFileSync(path))}`);
  }
  return entries.sort();
}

const snapshot = (sentinel, worktree) => ({
  sentinel: listSentinel(sentinel),
  status: git(worktree, "status", "--porcelain", "--ignored"),
});

function diffSnapshots(before, after) {
  const added = after.sentinel.filter((line) => !before.sentinel.includes(line));
  const removed = before.sentinel.filter((line) => !after.sentinel.includes(line));
  const lines = [...added.map((line) => `+ ${line}`), ...removed.map((line) => `- ${line}`)];
  if (before.status !== after.status)
    lines.push(`status before=[${before.status}] after=[${after.status}]`);
  return lines;
}

// The node on PATH for fetch-deps.ps1 must be this one, so the manifest ABI matches.
function runFetch(worktree, artifactDir) {
  const env = {
    ...process.env,
    PATH: `${dirname(process.execPath)}${delimiter}${process.env.PATH}`,
  };
  const args = [
    "-NoProfile",
    "-File",
    FETCH_SCRIPT,
    "-Worktree",
    worktree,
    "-ArtifactDir",
    artifactDir,
  ];
  const result = spawnSync("pwsh", args, { encoding: "utf8", env });
  if (result.error) throw result.error;
  return { code: result.status, output: `${result.stdout}${result.stderr}`.trim() };
}

const snapshotText = ({ sentinel, status }) =>
  `${sentinel.join("\n")}\n--- git status --porcelain --ignored\n${status}\n`;

function runCase(testCase, index, { base, outsideFile, evidence }) {
  const sentinel = join(base, `case-${index + 1}`);
  mkdirSync(sentinel);
  const worktree = createWorktree(sentinel, testCase.links);
  const artifactDir = join(base, `artifact-${index + 1}`);
  writeArtifact(artifactDir, worktree, testCase.member);
  const before = snapshot(sentinel, worktree);
  const { code, output } = runFetch(worktree, artifactDir);
  const after = snapshot(sentinel, worktree);
  const diff = diffSnapshots(before, after);
  const ok = code === testCase.expectedExit && diff.length === 0;
  const subject =
    testCase.expectedExit === EXIT_LINK_REFUSED
      ? `links=${JSON.stringify(testCase.links)}`
      : `member=${testCase.member.path}`;
  console.log(
    `[${ok ? "PASS" : "FAIL"}] ${testCase.name}: ${subject} exit=${code} expected=${testCase.expectedExit}`,
  );
  console.log(`  worktree=${worktree} sentinel=${sentinel} outside=${outsideFile}`);
  console.log(`  ${output.replaceAll("\n", "\n  ")}`);
  console.log(
    `  sentinel entries=${before.sentinel.length} before=${sha256(snapshotText(before))} after=${sha256(snapshotText(after))} diff=${diff.length ? `\n    ${diff.join("\n    ")}` : "none"}`,
  );
  if (evidence) saveEvidence(join(evidence, `case-${index + 1}`), { output, code, before, after });
  return ok;
}

function saveEvidence(prefix, { output, code, before, after }) {
  writeFileSync(`${prefix}-fetch.log`, `${output}\nexit=${code}\n`);
  writeFileSync(`${prefix}-before.txt`, snapshotText(before));
  writeFileSync(`${prefix}-after.txt`, snapshotText(after));
}

function main() {
  const { values } = parseArgs({ options: { evidence: { type: "string" } } });
  const evidence = values.evidence && resolve(values.evidence);
  if (evidence) mkdirSync(evidence, { recursive: true });
  // Long path form: fetch-deps.ps1 compares -Worktree with git's toplevel, which never uses 8.3 names.
  const base = realpathSync.native(mkdtempSync(join(tmpdir(), "selftest-fetch-deps-")));
  try {
    const outsideFile = join(base, "outside.txt");
    writeFileSync(outsideFile, "outside\n");
    const results = buildCases(outsideFile).map((testCase, index) =>
      runCase(testCase, index, { base, outsideFile, evidence }),
    );
    const failed = results.filter((ok) => !ok).length;
    console.log(`selftest-fetch-deps: ${results.length - failed}/${results.length} passed`);
    process.exitCode = failed ? 1 : 0;
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}

main();
