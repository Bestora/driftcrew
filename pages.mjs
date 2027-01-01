// Run from the repository root in CI. Keep root assets for older open tabs.
import { cp, writeFile } from "node:fs/promises";
import { join } from "node:path";

const version = process.env.GITHUB_SHA;
if (!/^[a-f0-9]{40}$/.test(version)) throw Error("Expected GITHUB_SHA");
const site = "site";
await cp("public", site, { recursive: true });
await cp("public", join(site, "builds", version), { recursive: true });
await writeFile(join(site, "version.json"), JSON.stringify({ version }));
await writeFile(
  join(site, "index.html"),
  `<!doctype html>
<html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Driftcrew</title>
<style>body{background:#090e22;color:white}</style>
<script type="module" src="./live.js?v=${version}"></script>
</head><body>Driftcrew …</body></html>`,
);
