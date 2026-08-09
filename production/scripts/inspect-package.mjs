import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { extractFile, listPackage } from "@electron/asar";

const releaseRoot = join(process.cwd(), "release");
const appRoot = join(releaseRoot, "linux-unpacked");
const resourcesRoot = join(appRoot, "resources");
const asarPath = join(resourcesRoot, "app.asar");
const unpackedPty = join(resourcesRoot, "app.asar.unpacked", "node_modules", "node-pty");

const fail = (message) => {
  console.error(`Package inspection failed: ${message}`);
  process.exitCode = 1;
};

if (!existsSync(appRoot)) {
  fail(`missing ${appRoot}`);
} else if (!existsSync(asarPath)) {
  fail(`missing ${asarPath}`);
} else if (!existsSync(unpackedPty)) {
  fail(`missing native module unpack ${unpackedPty}`);
} else {
  const entries = listPackage(asarPath);
  const forbidden = entries.filter((entry) => /(^|\/)(prototype|artifacts)(\/|$)|(^|\/)(\.env|.*\.pem|.*\.key)$/i.test(entry));
  if (forbidden.length > 0) {
    fail(`forbidden entries: ${forbidden.join(", ")}`);
  } else {
    const packageJson = JSON.parse(extractFile(asarPath, "package.json").toString("utf8"));
    if (packageJson.main !== "dist/electron/main.js") {
      fail(`unexpected packaged main: ${String(packageJson.main)}`);
    } else {
      const bytes = statSync(asarPath).size;
      console.log(`Package inspection passed: ${bytes} bytes, ${entries.length} asar entries, node-pty unpacked`);
    }
  }
}
