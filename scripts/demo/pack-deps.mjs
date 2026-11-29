#!/usr/bin/env node
// Demo locked-dependency bundle, CI side (CI-05, D681). Packs a target checkout's installed
// node_modules and web build into one .tar.gz plus a manifest; scripts/demo/fetch-deps.ps1
// checks and unpacks it on the Demo machine.
// Usage: node scripts/demo/pack-deps.mjs --target <dir> --tool-commit <sha> [--out <dir>]
// Uses only Node built-ins and the system tar, so it can pack commits that predate it.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, posix, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const ARCHIVE_NAME = "demo-deps.tar.gz";
const MANIFEST_NAME = "demo-deps-manifest.json";
const ROOTS = ["node_modules", "packages/web/dist"];
const ALLOWED_PREFIXES = ROOTS.map((root) => `${root}/`);
// First letter of a `tar -tv` line: "-" regular file, "d" directory. Links, devices and
// FIFOs are refused, so unpacking can never write through a link.
const ALLOWED_TYPES = new Set(["-", "d"]);
const SHA = /^[0-9a-f]{40}$/;
const NON_ASCII = /[^\x20-\x7e]/u;
// Directories inside a package (below its root, never the package name) that hold tests and
// are never loaded at run time (D682).
const TEST_DIRS = new Set(["test", "tests", "__tests__", "fixtures", "__fixtures__"]);
// The Windows tar is bsdtar; a GNU tar earlier on PATH would list members differently.
const TAR =
  process.platform === "win32"
    ? join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe")
    : "tar";

function parseCli() {
  const { values } = parseArgs({
    options: {
      target: { type: "string" },
      "tool-commit": { type: "string" },
      out: { type: "string", default: "demo-deps" },
    },
  });
  if (!values.target) throw new Error("--target <dir> is required");
  if (!SHA.test(values["tool-commit"] ?? ""))
    throw new Error("--tool-commit must be a 40-digit lowercase hex SHA");
  return {
    target: resolve(values.target),
    toolCommit: values["tool-commit"],
    out: resolve(values.out),
  };
}

const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const git = (dir, ...args) =>
  execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" }).trim();

// Returns tar's stdout; on failure the error carries tar's own stderr and exit status.
function runTar(args) {
  const result = spawnSync(TAR, args, { encoding: "utf8", maxBuffer: 1 << 30 });
  if (result.error) throw result.error;
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.status !== 0)
    throw new Error(
      `${TAR} ${args.join(" ")} exited ${result.status}: ${result.stderr.trim() || "(no stderr)"}`,
    );
  return result.stdout;
}

const tarLines = (args) => runTar(args).split(/\r?\n/u).filter(Boolean);

// Workspace links (`"link": true` in the lock file) and their scope directories. They are left
// out of the archive and rebuilt on the Demo machine: copying them is how v0.23.0 overwrote
// another worktree's packages (docs/demo/v0.23.0/run-through.md:29).
function readWorkspaceLinks(target) {
  const { packages } = JSON.parse(readFileSync(join(target, "package-lock.json"), "utf8"));
  const links = Object.keys(packages)
    .filter((key) => packages[key].link)
    .sort();
  const scopes = [
    ...new Set(links.map(posix.dirname).filter((dir) => posix.basename(dir).startsWith("@"))),
  ];
  for (const scope of scopes) {
    const mixed = Object.keys(packages).find(
      (key) => posix.dirname(key) === scope && !packages[key].link,
    );
    if (mixed)
      throw new Error(
        `${scope} mixes workspace links with installed package ${mixed}; not supported`,
      );
  }
  return { links, excluded: [...scopes, ...links] };
}

const isExcluded = (name, excluded) => {
  const path = name.replace(/\/$/u, "");
  return excluded.some((dir) => path === dir || path.startsWith(`${dir}/`));
};

// tar gets the exact member list: `-T` names are literal paths (`--exclude` takes patterns, and
// `[` `]` are legal in Windows file names), and `-n` stops it adding unlisted children.
function packArchive(target, archive, names) {
  const listDir = mkdtempSync(join(tmpdir(), "pack-deps-"));
  try {
    const list = join(listDir, "members");
    writeFileSync(list, names.join("\0"));
    runTar(["-czf", archive, "-C", target, "--null", "-n", "-T", list]);
  } finally {
    rmSync(listDir, { recursive: true, force: true });
  }
}

// Names come from `tar -t` (exact), types from the same line of `tar -tv`.
function listMembers(archive) {
  const names = tarLines(["-tzf", archive]);
  const verbose = tarLines(["-tvzf", archive]);
  if (names.length !== verbose.length)
    throw new Error(`tar -t listed ${names.length} members but tar -tv listed ${verbose.length}`);
  return names.map((name, i) => ({ name, type: verbose[i][0] }));
}

function memberProblems({ name, type }, excluded, needles) {
  const problems = [];
  if (!ALLOWED_TYPES.has(type)) problems.push(`type "${type}" is not a regular file or directory`);
  if (!ALLOWED_PREFIXES.some((prefix) => name.startsWith(prefix)))
    problems.push(`outside ${ALLOWED_PREFIXES.join(" and ")}`);
  if (isExcluded(name, excluded)) problems.push("inside a workspace link");
  if (needles.some((needle) => name.includes(needle)))
    problems.push("contains the CI checkout path");
  return problems.map((problem) => `${name}: ${problem}`);
}

function assertMembers(members, excluded, needles) {
  const problems = members.flatMap((member) => memberProblems(member, excluded, needles));
  if (problems.length) throw new Error(`archive members refused:\n${problems.join("\n")}`);
}

export function compareMembers(members, expected) {
  const packed = new Set(members.map(({ name }) => name.replace(/\/$/u, "")));
  const wanted = new Set(expected);
  return {
    missing: expected.filter((name) => !packed.has(name)),
    extra: [...packed].filter((name) => !wanted.has(name)),
  };
}

// The archive must hold exactly the walked tree minus the exclusions: nothing more, nothing less.
function assertMembersMatch(members, expected) {
  const { missing, extra } = compareMembers(members, expected);
  const sample = (names) => `${names.length} [${names.slice(0, 20).join(", ")}]`;
  if (missing.length || extra.length)
    throw new Error(
      `archive differs from the expected member list: missing ${sample(missing)}, extra ${sample(extra)}`,
    );
}

// The CI checkout path as it may be written into files: native, forward slashes, JSON-escaped.
function workspaceNeedles() {
  const workspace = process.env.GITHUB_WORKSPACE;
  if (!workspace) return [];
  return [
    ...new Set([workspace, workspace.replaceAll("\\", "/"), workspace.replaceAll("\\", "\\\\")]),
  ];
}

function* walkEntries(root, rel, excluded) {
  for (const entry of readdirSync(join(root, rel), { withFileTypes: true })) {
    const path = posix.join(rel, entry.name);
    if (isExcluded(path, excluded)) continue;
    // Links are listed, so the member type check refuses them, but never followed.
    yield { path, isFile: entry.isFile() };
    if (entry.isDirectory() && !entry.isSymbolicLink()) yield* walkEntries(root, path, excluded);
  }
}

const walkRoots = (target, excluded) =>
  ROOTS.flatMap((root) => [...walkEntries(target, root, excluded)]);

// D682: Windows bsdtar 3.8.9 crashes (0xC0000005) when packing names outside the ANSI code page
// and mangles them when unpacking (libarchive#3695). Such paths are left out of the archive and
// listed in the manifest, but only when they sit under a test or fixture directory of a package:
// silently dropping a runtime file would break the Demo instead of failing here.
export function selectNonAsciiExclusions(entries) {
  const nonAscii = entries.map(({ path }) => path).filter((path) => NON_ASCII.test(path));
  const topmost = nonAscii.filter(
    (path) =>
      !isExcluded(
        path,
        nonAscii.filter((dir) => dir !== path),
      ),
  );
  const runtime = topmost.filter((path) => !isTestOnlyPath(path));
  if (runtime.length)
    throw new Error(
      `non-ASCII path(s) outside test or fixture directories; Windows tar cannot pack them (libarchive#3695, D682):\n${runtime.join("\n")}`,
    );
  return topmost;
}

// Directories between the innermost package root (node_modules/<name> or
// node_modules/@scope/<name>) and the entry itself.
function packageInternalDirs(path) {
  const segments = path.split("/");
  const modules = segments.lastIndexOf("node_modules");
  const nameLength = segments[modules + 1]?.startsWith("@") ? 2 : 1;
  return segments.slice(modules + 1 + nameLength, -1);
}

const isTestOnlyPath = (path) =>
  path.startsWith("node_modules/") && packageInternalDirs(path).some((dir) => TEST_DIRS.has(dir));

// Logged, not fatal (CI-05 decision 8): native build metadata may record the build path harmlessly.
function reportContentMentions(target, entries, needles) {
  if (!needles.length) return console.log("content scan skipped: GITHUB_WORKSPACE is not set");
  const hits = entries
    .filter(({ isFile }) => isFile)
    .map(({ path }) => path)
    .filter((file) => {
      const content = readFileSync(join(target, file));
      return needles.some((needle) => content.includes(needle));
    });
  console.log(`files whose content mentions the CI checkout path: ${hits.length}`);
  for (const file of hits) console.log(`  ${file}`);
}

function buildManifest({ target, toolCommit, links, nonAscii, archive, members }) {
  const archiveBytes = readFileSync(archive);
  return {
    commit: git(target, "rev-parse", "HEAD"),
    toolCommit,
    event: process.env.GITHUB_EVENT_NAME ?? "local",
    lockSha256: sha256(readFileSync(join(target, "package-lock.json"))),
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    abi: process.versions.modules,
    packedAt: new Date().toISOString(),
    files: members.filter((member) => member.type === "-").length,
    bytes: archiveBytes.length,
    archiveSha256: sha256(archiveBytes),
    excludedLinks: links,
    excludedNonAscii: nonAscii,
    workflowRunId: process.env.GITHUB_RUN_ID ?? null,
  };
}

function summarize(members, manifest) {
  console.log(
    `members: ${members.length} (files ${manifest.files}, directories ${members.length - manifest.files})`,
  );
  for (const prefix of ALLOWED_PREFIXES)
    console.log(
      `  ${prefix}: ${members.filter((member) => member.name.startsWith(prefix)).length}`,
    );
  console.log(`excluded workspace links: ${manifest.excludedLinks.join(", ")}`);
  console.log(`excluded non-ASCII paths (D682): ${manifest.excludedNonAscii.length}`);
  for (const path of manifest.excludedNonAscii) console.log(`  ${path}`);
  console.log(JSON.stringify(manifest, null, 2));
}

function main() {
  const { target, toolCommit, out } = parseCli();
  const needles = workspaceNeedles();
  const { links, excluded } = readWorkspaceLinks(target);
  const archive = join(out, ARCHIVE_NAME);
  mkdirSync(out, { recursive: true });

  const entries = walkRoots(target, excluded);
  const nonAscii = selectNonAsciiExclusions(entries);
  const packed = entries.filter(({ path }) => !isExcluded(path, nonAscii));
  const expected = [...ROOTS, ...packed.map(({ path }) => path)];
  packArchive(target, archive, expected);
  const members = listMembers(archive);
  assertMembers(members, excluded, needles);
  assertMembersMatch(members, expected);
  reportContentMentions(target, packed, needles);

  const manifest = buildManifest({ target, toolCommit, links, nonAscii, archive, members });
  const manifestText = `${JSON.stringify(manifest, null, 2)}\n`;
  if (needles.some((needle) => manifestText.includes(needle)))
    throw new Error("manifest contains the CI checkout path");
  writeFileSync(join(out, MANIFEST_NAME), manifestText);
  summarize(members, manifest);
  console.log(`packed ${archive} (${manifest.bytes} bytes)`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    main();
  } catch (error) {
    console.error(`pack-deps: ${error.message}`);
    process.exit(1);
  }
}
