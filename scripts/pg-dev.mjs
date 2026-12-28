/**
 * PostgreSQL local de développement (binaire embarqué, sans root).
 *   node scripts/pg-dev.mjs start | stop | status | reset
 * Port 54329 — utilisateur "banco" / mot de passe "banco" — base "banco_united".
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const binDir = path.join(root, "node_modules/@embedded-postgres/linux-x64/native/bin");
const dataDir = path.join(root, ".pgdata");
const logFile = path.join(root, ".pgdata/server.log");
const action = process.argv[2] || "start";

function run(bin, args) {
  const r = spawnSync(path.join(binDir, bin), args, { stdio: "inherit" });
  return r.status ?? 1;
}

if (action === "reset") {
  run("pg_ctl", ["-D", dataDir, "stop", "-m", "fast"]);
  fs.rmSync(dataDir, { recursive: true, force: true });
}

if (action === "stop") {
  process.exit(run("pg_ctl", ["-D", dataDir, "stop", "-m", "fast"]));
}

if (action === "status") {
  process.exit(run("pg_ctl", ["-D", dataDir, "status"]));
}

if (!fs.existsSync(path.join(dataDir, "PG_VERSION"))) {
  fs.mkdirSync(dataDir, { recursive: true });
  const pw = path.join("/tmp", "banco-pg-pw");
  fs.writeFileSync(pw, "banco\n");
  const code = run("initdb", [
    "--pgdata=" + dataDir,
    "--auth=scram-sha-256",
    "--username=banco",
    "--pwfile=" + pw,
    "--encoding=UTF8",
    "--locale=C.UTF-8"
  ]);
  fs.rmSync(pw, { force: true });
  if (code !== 0) process.exit(code);
}

let code = run("pg_ctl", [
  "-D",
  dataDir,
  "-l",
  logFile,
  "-o",
  "-p 54329 -c listen_addresses=127.0.0.1 -c password_encryption=scram-sha-256",
  "-w",
  "start"
]);

if (code === 0) {
  const createdb = spawnSync(path.join(binDir, "createdb"), [
    "-h",
    "127.0.0.1",
    "-p",
    "54329",
    "-U",
    "banco",
    "banco_united"
  ], {
    env: { ...process.env, PGPASSWORD: "banco" },
    stdio: "ignore"
  });
  console.log("PostgreSQL prêt : postgresql://banco:banco@127.0.0.1:54329/banco_united");
  process.exit(0);
}
process.exit(code);
