/**
 * Build the fully static bundle into `out/`.
 *
 * Equivalent to `STATIC_EXPORT=1 next build`, wrapped in a script so the flag
 * works on Windows shells too. It invokes the Next CLI through `node` directly
 * rather than `npx`, because spawning `.cmd` shims fails on Node 22/Windows.
 */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const nextBin = join(here, "..", "node_modules", "next", "dist", "bin", "next");

const child = spawn(process.execPath, [nextBin, "build"], {
  stdio: "inherit",
  env: { ...process.env, STATIC_EXPORT: "1" },
});

child.on("close", (code) => process.exit(code ?? 1));
