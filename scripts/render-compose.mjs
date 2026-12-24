// Turn an app's Runtipi docker-compose.json into a plain Compose file plus an .env with generated
// form values, so CI can `docker compose up` the app the way a Runtipi install would.
// Only the fields this store's apps use are mapped; anything else fails loudly.
//
// Usage: node scripts/render-compose.mjs <app-id> <out-dir> [host-port]
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { appPath, readJson } from "./lib.mjs";

const [id, outDir, hostPort] = process.argv.slice(2);
if (!id || !outDir) {
  console.error("Usage: node scripts/render-compose.mjs <app-id> <out-dir> [host-port]");
  process.exit(2);
}

const config = readJson(appPath(id, "config.json"));
const compose = readJson(appPath(id, "docker-compose.json"));
const MAPPED = new Set(["name", "image", "isMain", "internalPort", "environment", "volumes", "dependsOn", "healthCheck", "shmSize", "command", "user"]);

const services = {};
for (const service of compose.services) {
  const unknown = Object.keys(service).filter((key) => !MAPPED.has(key));
  if (unknown.length) throw new Error(`${service.name}: render-compose.mjs does not map ${unknown.join(", ")} yet`);

  const out = { image: service.image, container_name: `${id}-ci-${service.name}` };
  if (service.environment) out.environment = Object.fromEntries(service.environment.map(({ key, value }) => [key, String(value)]));
  if (service.volumes) out.volumes = service.volumes.map((v) => `${v.hostPath}:${v.containerPath}${v.readOnly ? ":ro" : ""}`);
  if (service.isMain) out.ports = [`${hostPort || config.port}:${service.internalPort}`];
  if (service.dependsOn) out.depends_on = service.dependsOn;
  if (service.shmSize) out.shm_size = service.shmSize;
  if (service.command) out.command = service.command;
  if (service.user) out.user = service.user;
  if (service.healthCheck) {
    const { test, interval, timeout, retries, startPeriod } = service.healthCheck;
    out.healthcheck = { test: ["CMD-SHELL", test], interval, timeout, retries, start_period: startPeriod };
  }
  services[service.name] = out;
}

// Runtipi fills `random` fields at install time; do the same here.
const env = { APP_ID: id, APP_PORT: String(config.port), APP_DATA_DIR: path.resolve(outDir, "app-data"), TZ: "Etc/UTC" };
for (const field of config.form_fields || []) {
  if (field.type === "random") env[field.env_variable] = crypto.randomBytes(64).toString("hex").slice(0, field.min || 32);
  else if (field.default !== undefined) env[field.env_variable] = String(field.default);
  else if (field.required) throw new Error(`form field ${field.env_variable} is required and has no default; add a CI value for it`);
}

fs.mkdirSync(env.APP_DATA_DIR, { recursive: true });
fs.writeFileSync(path.join(outDir, "docker-compose.json"), `${JSON.stringify({ name: `${id}-ci`, services }, null, 2)}\n`);
fs.writeFileSync(path.join(outDir, ".env"), `${Object.entries(env).map(([k, v]) => `${k}=${v}`).join("\n")}\n`);
console.log(`Rendered ${id} into ${outDir} (host port ${hostPort || config.port}).`);
