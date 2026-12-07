import { createHash } from "node:crypto";
import { basename, relative } from "node:path";
import type { Plugin } from "vite";

/**
 * CHUNK-01 (D974): each listed module is bundled as its own copy inside every chunk that imports
 * it, instead of in a shared chunk of its own. A tiny shared hook in its own chunk costs every
 * route that loads it more bytes than the copy it replaces, and adds the chunk to the entry's
 * preload lists; a copy per importer keeps one source and the routes' bytes. Build only: the dev
 * server and the tests load the one shared module.
 */
export function copyPerImporter(files: readonly string[]): Plugin {
  const names = new Set(files.map((file) => basename(file)));
  const wanted = (id: string) => files.some((file) => id.replaceAll("\\", "/").endsWith(file));
  return {
    name: "erp:copy-per-importer",
    apply: "build",
    enforce: "pre",
    async resolveId(source, importer, options) {
      if (!importer || !names.has(basename(source))) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (!resolved || !wanted(resolved.id)) return null;
      const from = relative(process.cwd(), importer).replaceAll("\\", "/");
      const copy = createHash("sha256").update(from).digest("hex").slice(0, 8);
      return `${resolved.id}?copy=${copy}`;
    },
  };
}
