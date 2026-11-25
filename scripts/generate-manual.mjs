import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const directory = resolve("docs/manual");
const files = readdirSync(directory)
  .filter((file) => /^\d\d-.*\.md$/.test(file))
  .sort();
const chapters = files.map((file) => {
  const source = readFileSync(resolve(directory, file), "utf8").trim();
  if (file.startsWith("00-") || !source.startsWith("# ")) return source;
  const start = source.indexOf("\n## ");
  if (start < 0) throw new Error(`Manual chapter has no sections: ${file}`);
  return source.slice(start + 1);
});
writeFileSync("docs/mermaid-diagram-guide.md", `${chapters.join("\n\n")}\n`);
