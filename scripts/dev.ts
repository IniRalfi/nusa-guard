import { resolve } from "path";

const rootDir = resolve(import.meta.dir, "..");
const backendDir = resolve(rootDir, "backend");
const frontendDir = resolve(rootDir, "frontend");

const backendProc = Bun.spawn(
  [".venv/bin/uvicorn", "main:app", "--reload", "--port", "8000"],
  {
    cwd: backendDir,
    stdout: "inherit",
    stderr: "inherit",
  }
);

const frontendProc = Bun.spawn(["bun", "run", "dev"], {
  cwd: frontendDir,
  stdout: "inherit",
  stderr: "inherit",
});

function shutdown() {
  backendProc.kill();
  frontendProc.kill();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

await Promise.race([backendProc.exited, frontendProc.exited]);
shutdown();
