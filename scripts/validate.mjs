// Validate every app in apps/ the way Runtipi will read it, plus the store's own rules.
//
// Usage: npm run validate [-- --base <ref>]   (default base: origin/main)
// With a base ref, apps that changed must also have a higher tipi_version than on the base,
// otherwise installed users are never offered the update. `npm run sync` fixes that.
import fs from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import {
  appChangedSince,
  appPath,
  formatJson,
  imageTag,
  listApps,
  mainService,
  readJson,
  readJsonAtRef,
  resolveBase,
} from "./lib.mjs";

const SCHEMAS = {
  config: "https://schemas.runtipi.io/v2/app-info.json",
  compose: "https://schemas.runtipi.io/v2/dynamic-compose.json",
};

// Variables Runtipi itself provides to every app's compose file.
const RUNTIPI_VARS = new Set([
  "APP_ID",
  "APP_PORT",
  "APP_DATA_DIR",
  "APP_DOMAIN",
  "APP_HOST",
  "APP_PROTOCOL",
  "APP_EXPOSED",
  "APP_URL",
  "LOCAL_DOMAIN",
  "ROOT_FOLDER_HOST",
  "NETWORK_INTERFACE",
  "INTERNAL_IP",
  "DNS_IP",
  "TZ",
]);

const LOGO_SIZE = 200;

async function loadSchema(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not fetch ${url}: ${response.status} ${response.statusText}`);
  return response.json();
}

// Width/height from a baseline or progressive JPEG's SOF segment, or null if it is not a JPEG.
function jpegSize(file) {
  const buf = fs.readFileSync(file);
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return null;
    const marker = buf[i + 1];
    const length = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + length;
  }
  return null;
}

const stripMeta = ({ $schema: _, ...rest }) => rest;
const formatErrors = (errors) => errors.map((e) => `${e.instancePath || "/"} ${e.message}`).join("; ");

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateConfig = ajv.compile(await loadSchema(SCHEMAS.config));
const validateCompose = ajv.compile(await loadSchema(SCHEMAS.compose));
const base = resolveBase(process.argv);

const errors = [];
const seenPorts = new Map();
const apps = listApps();

for (const id of apps) {
  const fail = (message) => errors.push(`${id}: ${message}`);
  const files = {
    config: appPath(id, "config.json"),
    compose: appPath(id, "docker-compose.json"),
    description: appPath(id, "metadata", "description.md"),
    logo: appPath(id, "metadata", "logo.jpg"),
  };
  const missing = Object.values(files).filter((file) => !fs.existsSync(file));
  if (missing.length) {
    for (const file of missing) fail(`missing ${file.slice(appPath(id).length + 1)}`);
    continue;
  }

  let config;
  let compose;
  try {
    config = readJson(files.config);
    compose = readJson(files.compose);
  } catch (error) {
    fail(`invalid JSON: ${error.message}`);
    continue;
  }

  // Runtipi schemas
  if (!validateConfig(stripMeta(config))) fail(`config.json: ${formatErrors(validateConfig.errors)}`);
  if (!validateCompose(stripMeta(compose))) fail(`docker-compose.json: ${formatErrors(validateCompose.errors)}`);

  // Identity and port
  if (config.id !== id) fail(`config.json id "${config.id}" must match the folder name`);
  if (config.port !== undefined) {
    if (seenPorts.has(config.port)) fail(`port ${config.port} is already used by ${seenPorts.get(config.port)}`);
    seenPorts.set(config.port, id);
  }
  if (!config.description?.trim()) fail("config.json needs a description");
  if (!config.categories?.length) fail("config.json needs at least one category");
  if (!config.supported_architectures?.length) fail("config.json needs supported_architectures");
  if (!(config.tipi_version > 0)) fail("tipi_version must be a positive number");

  // Images
  const main = mainService(compose);
  if (!main) fail('docker-compose.json needs exactly one service with "isMain": true');
  else if (!main.internalPort) fail("the main service needs an internalPort");
  for (const service of compose.services || []) {
    const tag = imageTag(service.image || "");
    if (!tag) fail(`${service.name}: image "${service.image}" has no tag`);
    else if (tag === "latest") fail(`${service.name}: pin a version instead of :latest`);
  }
  if (main) {
    const tag = imageTag(main.image);
    if (tag && config.version !== tag) fail(`config.json version "${config.version}" must match the main image tag "${tag}" (run npm run sync)`);
  }

  // ${VARS} must come from a form field or from Runtipi
  const formVars = new Set((config.form_fields || []).map((field) => field.env_variable));
  const used = new Set([...JSON.stringify(compose).matchAll(/\$\{?([A-Z][A-Z0-9_]*)\}?/g)].map((m) => m[1]));
  for (const name of used) {
    if (!formVars.has(name) && !RUNTIPI_VARS.has(name)) fail(`\${${name}} is used in docker-compose.json but is neither a form field nor a Runtipi variable`);
  }
  for (const name of formVars) {
    if (!used.has(name)) fail(`form field ${name} is never used in docker-compose.json`);
  }

  // Metadata
  if (!fs.readFileSync(files.description, "utf8").trim()) fail("metadata/description.md is empty");
  const logo = jpegSize(files.logo);
  if (!logo) fail("metadata/logo.jpg is not a JPEG");
  else if (logo.width !== LOGO_SIZE || logo.height !== LOGO_SIZE) fail(`metadata/logo.jpg is ${logo.width}x${logo.height}; it must be ${LOGO_SIZE}x${LOGO_SIZE}`);

  // Canonical formatting (keeps sync commits free of whitespace churn)
  for (const [name, value] of [["config.json", config], ["docker-compose.json", compose]]) {
    const file = name === "config.json" ? files.config : files.compose;
    if (fs.readFileSync(file, "utf8") !== formatJson(value)) fail(`${name} is not in the canonical layout (run npm run sync)`);
  }

  // Update path against the base branch
  if (base && appChangedSince(base, id)) {
    const baseConfig = readJsonAtRef(base, files.config);
    if (baseConfig && !(config.tipi_version > baseConfig.tipi_version)) {
      fail(`changed since ${base} but tipi_version is still ${config.tipi_version}; bump it so installs get the update (run npm run sync)`);
    }
    if (baseConfig?.updated_at && config.updated_at && config.updated_at < baseConfig.updated_at) {
      fail(`updated_at went backwards compared with ${base}`);
    }
  }

  if (!errors.some((e) => e.startsWith(`${id}:`))) console.log(`✓ ${id} ${config.version} (tipi_version ${config.tipi_version})`);
}

if (!apps.length) errors.push("no apps found in apps/");

if (errors.length) {
  console.error(`\n${errors.length} problem(s):`);
  for (const error of errors) console.error(`  ✗ ${error}`);
  process.exit(1);
}
console.log(`\nAll ${apps.length} app(s) valid${base ? ` (compared with ${base})` : ""}.`);
