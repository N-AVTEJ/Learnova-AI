import { spawn } from "node:child_process";
import { access } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backendDir = resolve(frontendDir, "..", "backend");
const backendOrigin = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8000"
).replace(/\/$/, "");
const backendUrl = new URL(backendOrigin);
const healthUrl = new URL("/health", backendUrl);
const isLocalBackend =
  backendUrl.protocol === "http:" &&
  ["localhost", "127.0.0.1"].includes(backendUrl.hostname);
const backendPort = Number(
  backendUrl.port || (backendUrl.protocol === "https:" ? 443 : 80)
);
const children = [];
let stopping = false;

function stopChildren(signal = "SIGTERM") {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null) child.kill(signal);
  }
}

process.on("SIGINT", () => {
  process.exitCode = 130;
  stopChildren("SIGINT");
});
process.on("SIGTERM", () => {
  process.exitCode = 143;
  stopChildren("SIGTERM");
});

async function checkApi() {
  try {
    const response = await fetch(healthUrl, {
      signal: AbortSignal.timeout(1500),
    });
    const body = await response.text();
    return { status: response.status, body };
  } catch {
    return null;
  }
}

function isApiResponding(result) {
  if (!result) return false;
  if (result.status === 200) return true;

  if (result.status === 503) {
    try {
      return JSON.parse(result.body).status === "degraded";
    } catch {
      return false;
    }
  }

  return false;
}

async function waitForApi(child) {
  const deadline = Date.now() + 45000;
  let lastStatus = null;

  while (Date.now() < deadline) {
    if (child && child.exitCode !== null) {
      throw new Error(
        `The API process exited before becoming healthy (exit ${child.exitCode}).`
      );
    }

    const result = await checkApi();
    if (isApiResponding(result)) {
      if (result.status !== 200) {
        console.warn(
          "The Learnova API is running, but its health check is degraded. Check the backend database configuration."
        );
      }
      return;
    }
    if (result) lastStatus = result.status;
    await new Promise((resolveWait) => setTimeout(resolveWait, 400));
  }

  const detail = lastStatus
    ? `The API returned HTTP ${lastStatus}; check the backend database configuration.`
    : "No API health response was received.";
  throw new Error(
    `${detail} Check the backend startup output above and backend/.env, then retry.`
  );
}

async function startBackend() {
  const existing = await checkApi();
  if (isApiResponding(existing)) {
    console.log(`Using the running Learnova API at ${backendOrigin}`);
    if (existing.status !== 200) {
      console.warn(
        "The Learnova API is running, but its health check is degraded. Check the backend database configuration."
      );
    }
    return null;
  }

  if (!isLocalBackend) {
    await waitForApi();
    return null;
  }

  const venvPython = resolve(
    backendDir,
    ".venv",
    process.platform === "win32" ? "Scripts/python.exe" : "bin/python"
  );
  let python = "python";
  try {
    await access(venvPython);
    python = venvPython;
  } catch {
    console.warn(
      "Backend virtual environment not found; trying the system Python."
    );
  }

  console.log(`Starting the Learnova API at ${backendOrigin}`);
  const backend = spawn(
    python,
    [
      "-m",
      "uvicorn",
      "app.main:app",
      "--host",
      "127.0.0.1",
      "--port",
      String(backendPort),
    ],
    { cwd: backendDir, stdio: "inherit", env: process.env }
  );
  children.push(backend);
  backend.on("exit", (code) => {
    if (!stopping) {
      console.error(`The Learnova API stopped unexpectedly (exit ${code ?? "unknown"}).`);
      process.exitCode = code ?? 1;
      stopChildren();
    }
  });
  backend.on("error", (error) => {
    console.error(`Could not start the Learnova API: ${error.message}`);
    stopChildren();
  });
  await waitForApi(backend);
  console.log("Learnova API is healthy.");
  return backend;
}

try {
  await startBackend();

  if (stopping) process.exitCode = 1;
  else {
    const nextBin = resolve(frontendDir, "node_modules", "next", "dist", "bin", "next");
    const next = spawn(
      process.execPath,
      [nextBin, "dev", "--hostname", "127.0.0.1", ...process.argv.slice(2)],
      { cwd: frontendDir, stdio: "inherit", env: process.env }
    );
    children.push(next);
    next.on("error", (error) => {
      console.error(`Could not start the Next.js dev server: ${error.message}`);
      stopChildren();
    });
    next.on("exit", (code) => {
      if (!stopping) stopChildren();
      process.exitCode = code ?? 1;
    });
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  stopChildren();
  process.exitCode = 1;
}
