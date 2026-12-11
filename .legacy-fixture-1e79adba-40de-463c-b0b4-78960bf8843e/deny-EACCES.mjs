import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
const read = fs.readFileSync;
fs.readFileSync = (file, ...rest) => {
  if (String(file) === "C:\\GithubCopilot\\copilot-worktrees\\ai-native-erp\\lingshf-symmetrical-barnacle\\.legacy-fixture-1e79adba-40de-463c-b0b4-78960bf8843e\\denied.json")
    throw Object.assign(new Error("synthetic EACCES"), { code: "EACCES" });
  return read(file, ...rest);
};
syncBuiltinESMExports();
