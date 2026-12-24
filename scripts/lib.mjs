// Shared helpers for the validate / sync / render scripts.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const APPS_DIR = path.join(ROOT, "apps");

export function listApps() {
  return fs
    .readdirSync(APPS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

export const appPath = (id, ...parts) => path.join(APPS_DIR, id, ...parts);

export function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

// One canonical layout, so `npm run sync` never produces formatting-only diffs.
export function formatJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

export function writeJson(file, value) {
  fs.writeFileSync(file, formatJson(value));
}

export function mainService(compose) {
  const mains = (compose.services || []).filter((service) => service.isMain);
  return mains.length === 1 ? mains[0] : null;
}

// "ghcr.io/jellyglance/server:1.4.4@sha256:…" → "1.4.4"
export function imageTag(image) {
  const withoutDigest = image.split("@")[0];
  const lastSlash = withoutDigest.lastIndexOf("/");
  const colon = withoutDigest.indexOf(":", lastSlash + 1);
  return colon === -1 ? null : withoutDigest.slice(colon + 1);
}

function git(args) {
  return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
}

export function refExists(ref) {
  try {
    git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
    return true;
  } catch {
    return false;
  }
}

// The file as it is on `ref`, or null when it does not exist there.
export function readJsonAtRef(ref, file) {
  try {
    return JSON.parse(git(["show", `${ref}:${path.relative(ROOT, file)}`]));
  } catch {
    return null;
  }
}

// True when anything under apps/<id>/ differs between `ref` and the working tree.
export function appChangedSince(ref, id) {
  try {
    git(["diff", "--quiet", ref, "--", path.relative(ROOT, appPath(id))]);
    return false;
  } catch {
    return true;
  }
}

// Default comparison point: --base <ref>, else origin/main when it exists.
export function resolveBase(argv) {
  const flag = argv.indexOf("--base");
  if (flag !== -1) {
    const ref = argv[flag + 1];
    if (!ref || !refExists(ref)) throw new Error(`--base ${ref ?? ""}: ref not found (fetch it first).`);
    return ref;
  }
  return refExists("origin/main") ? "origin/main" : null;
}
