import { cpSync, existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const source = path.resolve("artifacts/heer-website/dist/public");
const target = path.resolve("dist");

if (!existsSync(source)) {
  console.error(`[copy-dist] build output not found at ${source}`);
  process.exit(1);
}

if (!existsSync(path.join(source, "index.html"))) {
  console.error(`[copy-dist] no index.html in ${source}`);
  process.exit(1);
}

cpSync(source, target, { recursive: true });

const files = [];
(function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else files.push(path.relative(target, full));
  }
})(target);

console.log(`[copy-dist] copied ${files.length} files to dist/`);
if (!existsSync(path.join(target, "index.html"))) {
  console.error("[copy-dist] index.html missing in dist/");
  process.exit(1);
}
