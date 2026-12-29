import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, "../server/ui");
fs.mkdirSync(outDir, { recursive: true });

const jsResult = await build({
  entryPoints: [path.join(__dirname, "app.js")],
  bundle: true,
  write: false,
  format: "iife",
  minify: true,
  target: ["es2020"],
});

const bundledJs = jsResult.outputFiles[0].text;
const css = fs.readFileSync(path.join(__dirname, "styles.css"), "utf-8");
const template = fs.readFileSync(path.join(__dirname, "index.html"), "utf-8");

const finalHtml = template
  .replace("/*__INLINE_CSS__*/", () => css)
  .replace("/*__INLINE_JS__*/", () => bundledJs);

const outFile = path.join(outDir, "panel.html");
fs.writeFileSync(outFile, finalHtml, "utf-8");
console.log(`Built ${outFile} (${(Buffer.byteLength(finalHtml, "utf-8") / 1024).toFixed(1)} KB)`);
