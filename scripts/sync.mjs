// Keep each app's config.json in step with its docker-compose.json:
//   - `version` follows the main service's image tag,
//   - `tipi_version` goes up by one (and `updated_at` moves) when the app changed since the base ref,
//     which is what makes Runtipi offer the update to installed users.
// Also rewrites config.json / docker-compose.json in the canonical JSON layout.
//
// Usage: npm run sync [-- --base <ref>]   (default base: origin/main)
// Renovate PRs get this applied by .github/workflows/sync-app-version.yml.
import fs from "node:fs";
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
  writeJson,
} from "./lib.mjs";

const base = resolveBase(process.argv);
if (!base) console.log("No base ref (origin/main missing): only versions and formatting are synced.");

let changed = 0;
for (const id of listApps()) {
  const configFile = appPath(id, "config.json");
  const composeFile = appPath(id, "docker-compose.json");
  const config = readJson(configFile);
  const compose = readJson(composeFile);
  const before = fs.readFileSync(configFile, "utf8");

  if (fs.readFileSync(composeFile, "utf8") !== formatJson(compose)) {
    writeJson(composeFile, compose);
    console.log(`${id}: reformatted docker-compose.json`);
  }

  const main = mainService(compose);
  const tag = main && imageTag(main.image);
  if (tag && config.version !== tag) {
    console.log(`${id}: version ${config.version} → ${tag}`);
    config.version = tag;
  }
  writeJson(configFile, config);

  if (base && appChangedSince(base, id)) {
    const baseConfig = readJsonAtRef(base, configFile);
    if (baseConfig && config.tipi_version <= baseConfig.tipi_version) {
      config.tipi_version = baseConfig.tipi_version + 1;
      config.updated_at = Date.now();
      console.log(`${id}: tipi_version ${baseConfig.tipi_version} → ${config.tipi_version}`);
      writeJson(configFile, config);
    }
  }

  if (fs.readFileSync(configFile, "utf8") !== before) changed++;
}

console.log(changed ? `Updated ${changed} app config(s).` : "Everything already in sync.");
