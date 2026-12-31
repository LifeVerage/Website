// Starts the local backend. The emulator gives visitors full access to every table each time it
// starts (hosted Supabase does not), so our own grants and revokes are applied again after it.
import { spawn } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

const PORT = 54321;
const DIR = "supabase/migrations";
const privileges = readdirSync(DIR)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .flatMap((f) => readFileSync(`${DIR}/${f}`, "utf8").match(/^(grant|revoke)\s[^;]+;/gm) ?? [])
  .join("\n");

const server = spawn("npx", ["tinbase", "start", "--engine", "wasm", "--port", String(PORT)], { stdio: "inherit" });
server.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => server.kill(signal));

async function restorePrivileges() {
  const base = `http://127.0.0.1:${PORT}`;
  const key = process.env.SUPABASE_SECRET_KEY ?? "";
  for (let i = 0; ; i++) {
    if (await fetch(`${base}/auth/v1/settings`, { headers: { apikey: key } }).then((r) => r.ok, () => false)) break;
    if (i > 120) throw new Error("the backend did not start");
    await new Promise((r) => setTimeout(r, 500));
  }
  const response = await fetch(`${base}/admin/v1/sql`, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: key, authorization: `Bearer ${key}` },
    body: JSON.stringify({ query: `begin;\n${privileges}\ncommit;` }),
  });
  if (!response.ok) throw new Error(await response.text());
  console.log("Table permissions from supabase/migrations are in place. Ready.");
}
restorePrivileges().catch((error) => {
  console.error(`Stopping: could not apply table permissions. ${error.message}`);
  server.kill();
  process.exitCode = 1;
});
