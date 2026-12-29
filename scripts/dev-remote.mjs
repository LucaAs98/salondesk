import { spawn } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const envFile = resolve(process.cwd(), ".env.remote");

if (!existsSync(envFile)) {
  console.error("[col] File .env.remote non trovato.");
  console.error(
    "Crea .env.remote con NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY del progetto remoto.",
  );
  process.exit(1);
}

const raw = readFileSync(envFile, "utf8");
const overrides = {};

for (const line of raw.split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eq = trimmed.indexOf("=");
  if (eq === -1) continue;
  const key = trimmed.slice(0, eq).trim();
  let value = trimmed.slice(eq + 1).trim();
  // strip optional surrounding quotes
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  if (key) overrides[key] = value;
}

const url = overrides.NEXT_PUBLIC_SUPABASE_URL;
if (!url) {
  console.error("[col] NEXT_PUBLIC_SUPABASE_URL mancante in .env.remote");
  process.exit(1);
}

console.log(`[col] Avvio dev contro ambiente REMOTO: ${url}`);
console.log("[col] (le variabili di .env.remote sovrascrivono .env.local per questo processo)");

// Merge: process.env first, then overrides win (so they take precedence over .env.local loaded by Next)
const env = { ...process.env, ...overrides };

const extraArgs = process.argv.slice(2);
const child = spawn("npx", ["next", "dev", ...extraArgs], {
  stdio: "inherit",
  env,
  shell: true,
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});

child.on("error", (err) => {
  console.error("[col] Errore avvio:", err.message);
  process.exit(1);
});
