// src/app.html に Ogg Vorbis エンコーダーを埋め込んで dist-app/app.html を作る
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = fs.readFileSync(path.join(root, "src", "app.html"), "utf8");
const encoder = fs.readFileSync(path.join(root, "third_party", "OggVorbisEncoder.js"), "utf8");

if (!src.includes("/*__ENCODER__*/")) {
  console.error("src/app.html に /*__ENCODER__*/ プレースホルダーがない");
  process.exit(1);
}
// 置換文字列中の $& などが特殊パターンとして解釈されないよう関数で置換する
const out = src.replace("/*__ENCODER__*/", () => encoder);
if (!out.includes(encoder)) {
  console.error("エンコーダーがそのまま埋め込まれていない");
  process.exit(1);
}
// 埋め込み後の各スクリプトが構文エラーになっていないか確認する
const scripts = [...out.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
for (const [i, code] of scripts.entries()) {
  try {
    new vm.Script(code);
  } catch (e) {
    console.error(`script ${i} が構文エラー: ${e.message}`);
    process.exit(1);
  }
}
fs.mkdirSync(path.join(root, "dist-app"), { recursive: true });
const outPath = path.join(root, "dist-app", "app.html");
fs.writeFileSync(outPath, out);
console.log(`built ${outPath} (${out.length} chars, ${scripts.length} scripts syntax OK)`);
