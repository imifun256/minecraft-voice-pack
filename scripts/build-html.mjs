// src/app.html に Ogg Vorbis エンコーダーを埋め込んで dist-app/app.html を作る
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = fs.readFileSync(path.join(root, "src", "app.html"), "utf8");
const encoder = fs.readFileSync(path.join(root, "third_party", "OggVorbisEncoder.js"), "utf8");

if (!src.includes("/*__ENCODER__*/")) {
  console.error("src/app.html に /*__ENCODER__*/ プレースホルダーがない");
  process.exit(1);
}
fs.mkdirSync(path.join(root, "dist-app"), { recursive: true });
const out = src.replace("/*__ENCODER__*/", encoder);
const outPath = path.join(root, "dist-app", "app.html");
fs.writeFileSync(outPath, out);
console.log(`built ${outPath} (${out.length} chars)`);
