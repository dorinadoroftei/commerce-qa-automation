import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { startServer } from "../app/server.mjs";

const [suite, ...args] = process.argv.slice(2);
const windows = process.platform === "win32";
const folder = relative => fileURLToPath(new URL(relative, import.meta.url));
const choices = {
  csharp: { command: "dotnet", args: ["run", "--project", "CommerceQa.csproj", "--", ...args], cwd: folder("../tests/csharp/") },
  java: { command: windows ? "mvn.cmd --batch-mode test" : "mvn", args: windows ? [] : ["--batch-mode", "test"], cwd: folder("../tests/java/") },
  playwright: {
    command: process.execPath,
    args: [folder("../node_modules/@playwright/test/cli.js"), "test"],
    cwd: folder("../")
  }
};
const selected = choices[suite];
if (!selected || (args.length && (suite !== "csharp" || args.length !== 1 || args[0] !== "--manual"))) {
  console.error("Usage: node scripts/run-suite.mjs csharp [--manual] | java | playwright");
  process.exitCode = 2;
} else {
  const { server, origin } = await startServer();
  try {
    const child = spawn(selected.command, selected.args, {
      cwd: selected.cwd,
      stdio: "inherit",
      env: { ...process.env, DEMO_ORIGIN: origin },
      shell: windows && suite === "java"
    });
    const [code, signal] = await once(child, "exit");
    process.exitCode = code ?? 1;
    if (signal) console.error("Test process ended with " + signal);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}
