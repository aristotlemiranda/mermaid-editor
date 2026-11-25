import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { productName } from "../shared/product.js";

const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
const notices = [
  "THIRD-PARTY SOFTWARE NOTICES",
  `${productName} includes the following production dependencies and their license notices.`,
];

for (const [directory, metadata] of Object.entries(lock.packages).sort()) {
  if (!directory || metadata.dev || metadata.devOptional) continue;
  const absolute = resolve(directory);
  const pkg = JSON.parse(
    readFileSync(resolve(absolute, "package.json"), "utf8"),
  );
  notices.push(
    `\n${"=".repeat(72)}\n${pkg.name} ${pkg.version}\nLicense: ${pkg.license || "See notice below"}\n`,
  );
  const files = readdirSync(absolute, { withFileTypes: true }).filter(
    (file) =>
      file.isFile() && /^(licen[sc]e|copying|notice)([.-]|$)/i.test(file.name),
  );
  for (const file of files)
    notices.push(readFileSync(resolve(absolute, file.name), "utf8").replace(/\r\n/g, "\n"));
}

writeFileSync("THIRD-PARTY-NOTICES.txt", notices.join("\n"));
