// Rebuild the public image variants when replacing a portrait or flagship banner.
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = new URL("../", import.meta.url);
const folder = new URL("public/previews/portfolio/", root);
await mkdir(folder, { recursive: true });
const manifest = {};
for (const name of ["nirmalya-cutout", "pransetu-flood-response", "structure-x-bridge", "vitalis-wellness"]) {
  const portrait = name === "nirmalya-cutout";
  const original = sharp(fileURLToPath(new URL(`public/${name}.png`, root)));
  const { width, height } = await original.metadata();
  const sizes = portrait ? [360, 448, 720, 864] : [384, 544, 768, 960, 1280];
  const variants = {};
  for (const size of [...sizes.filter(size => size < width), width]) {
    const buffer = await original.clone().resize(size).webp({ quality: portrait ? 85 : 79, effort: 5 }).toBuffer();
    const hash = createHash("sha256").update(buffer).digest("hex").slice(0, 16);
    const file = `${name}-${size}-${hash}.webp`;
    await writeFile(new URL(file, folder), buffer);
    variants[size] = "/previews/portfolio/" + file;
  }
  manifest["/" + name + ".png"] = { width, height, variants };
}
await writeFile(new URL("src/lib/portfolio-images.json", root), JSON.stringify(manifest, null, 2) + "\n");
