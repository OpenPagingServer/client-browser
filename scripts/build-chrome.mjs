import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../", import.meta.url));
const output = join(source, "dist", "chrome");
const {
  browser_specific_settings,
  background,
  ...manifest
} = JSON.parse(readFileSync(join(source, "manifest.json"), "utf8"));

manifest.minimum_chrome_version = "116";
manifest.update_url = "https://install.openpagingserver.org/chrome/updates.xml";
manifest.permissions.push("enterprise.platformKeys", "identity", "identity.email", "offscreen");
manifest.background = { service_worker: "service_worker.js" };
manifest.storage = { managed_schema: "managed_schema.json" };

mkdirSync(output, { recursive: true });
for (const entry of readdirSync(source, { withFileTypes: true })) {
  if (entry.isFile() && /\.(css|html|js)$/.test(entry.name)) {
    cpSync(join(source, entry.name), join(output, entry.name));
  }
}
for (const entry of ["fonts", "icons", "LICENSE", "managed_schema.json"]) {
  cpSync(join(source, entry), join(output, entry), { recursive: true });
}
writeFileSync(join(output, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(output);
