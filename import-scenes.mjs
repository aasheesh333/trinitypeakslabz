/* Drop new client vial photos into assets/img/scenes/upload/ and run:
 *   node import-scenes.mjs && node build.mjs
 * Filenames just need to contain the compound name (any case, with or without
 * dashes). Exports optimized 1:1 WebP variants (480w, 640w, 1080w).
 */
import { readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const root = dirname(fileURLToPath(import.meta.url));
const SRC = join(root, "assets/img/scenes/upload");
const OUT = join(root, "assets/img/scenes");

const PRODUCTS = [
  ["retatrutide", ["retatrutide", "reta"]],
  ["tirzepatide", ["tirzepatide", "tirze"]],
  ["bpc-157", ["bpc157", "bpc-157", "bpc"]],
  ["ghk-cu", ["ghkcu", "ghk-cu", "ghk"]],
  ["tesamorelin", ["tesamorelin", "tesa"]],
  ["mots-c", ["motsc", "mots-c", "mots"]],
  ["ipamorelin", ["ipamorelin", "ipa"]],
  ["tb-500", ["tb500", "tb-500", "tb"]],
  ["nad-plus", ["nadplus", "nad+", "nad-plus", "nad"]],
  ["bacteriostatic-water", ["bacteriostatic", "bacwater", "bac-water", "bac"]],
];

const norm = (s) => s.toLowerCase().replace(/[\s_]+/g, "-");

const files = readdirSync(SRC).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
if (!files.length) {
  console.error(`No images in ${SRC}`);
  console.error("Put the client's photos there, then re-run.");
  process.exit(1);
}

let done = 0;
for (const file of files) {
  const base = norm(file.replace(/\.[^.]+$/, ""));
  const hit = PRODUCTS.find(([, aliases]) => aliases.some((a) => base.includes(a)));
  if (!hit) {
    console.warn(`  ?  ${file} — no product matched, skipped`);
    continue;
  }
  const [slug] = hit;
  const src = join(SRC, file);
  console.log(`  →  ${file}  ⇒  ${slug}`);
  execFileSync(
    "python3",
    [
      "-c",
      `
import os
from PIL import Image, ImageOps
im = ImageOps.exif_transpose(Image.open(${JSON.stringify(src)}).convert("RGB"))
w, h = im.size
side = min(w, h)
left = (w - side) // 2
top = (h - side) // 2
sq = im.crop((left, top, left + side, top + side))
out = ${JSON.stringify(OUT)}
slug = ${JSON.stringify(slug)}
for sz, suf, q in [(480, "card-480.webp", 70), (640, "card.webp", 72), (1080, "hero.webp", 76)]:
    p = os.path.join(out, f"{slug}-scene-{suf}")
    sq.resize((sz, sz), Image.LANCZOS).save(p, "WEBP", quality=q, method=6)
    print(f"     {suf}: {os.path.getsize(p)/1024:.1f}KB")
`,
    ],
    { stdio: "inherit" }
  );
  done++;
}

console.log(`\nImported ${done} scene image(s). Now run: node build.mjs`);
