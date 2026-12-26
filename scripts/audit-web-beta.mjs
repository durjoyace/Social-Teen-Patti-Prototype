import { auditPaths, isMobilePath } from "./audit-paths.mjs";
import { spawnSync } from "node:child_process";

// pnpm 9 exhausts its heap enumerating Expo peer dependency paths.
const pnpmCommand = process.platform === "win32" ? "npx.cmd" : "npx";
const result = spawnSync(pnpmCommand, ["--yes","pnpm@10.18.0","audit", "--prod", "--json"], {
  env: {...process.env, npm_config_manage_package_manager_versions: "false"},
  encoding: "utf8",
  timeout: 60_000,
  killSignal: "SIGKILL",
  maxBuffer: 20 * 1024 * 1024,
});

if (result.error) {
  console.error(
    "Unable to run the pnpm production audit:",
    result.error.message,
  );
  process.exit(2);
}

const output = result.stdout.trim();
let report;

try {
  report = JSON.parse(output);
} catch {
  console.error("The pnpm audit did not return valid JSON; failing closed.");
  if (result.stderr.trim()) console.error(result.stderr.trim());
  process.exit(2);
}

if (
  !report ||
  typeof report !== "object" ||
  !report.advisories ||
  typeof report.advisories !== "object"
) {
  console.error(
    "The pnpm audit JSON schema was not recognized; failing closed.",
  );
  process.exit(2);
}

const blocked = [];
let mobileOnlyCount = 0;

for (const advisory of Object.values(report.advisories)) {
  const paths = auditPaths(report, advisory);
  const nonMobilePaths = paths.filter((path) => !isMobilePath(path));

  if (paths.length === 0 || nonMobilePaths.length > 0) {
    blocked.push({
      id: advisory.github_advisory_id ?? advisory.id ?? "unknown",
      module: advisory.module_name ?? "unknown",
      severity: advisory.severity ?? "unknown",
      title: advisory.title ?? "Untitled advisory",
      paths:
        nonMobilePaths.length > 0
          ? nonMobilePaths
          : ["<missing dependency path>"],
      url: advisory.url,
    });
  } else {
    mobileOnlyCount += 1;
  }
}

if (blocked.length > 0) {
  console.error(
    "The web beta dependency gate found advisories outside the held mobile-only graph:",
  );
  for (const advisory of blocked) {
    console.error(JSON.stringify(advisory, null, 2));
  }
  process.exit(1);
}

if (result.status !== 0 && result.status !== 1) {
  console.error(`pnpm audit exited unexpectedly with status ${result.status}.`);
  if (result.stderr.trim()) console.error(result.stderr.trim());
  process.exit(2);
}

if (mobileOnlyCount > 0) {
  console.log(
    `Web/shared pnpm runtime audit passed. ${mobileOnlyCount} mobile-only advisory set(s) remain visible in the separate store-release hold.`,
  );
} else {
  console.log(
    "Web/shared pnpm runtime audit passed with no production advisories.",
  );
}
