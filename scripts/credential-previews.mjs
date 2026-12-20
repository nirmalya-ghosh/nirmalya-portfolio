// Run with node scripts/credential-previews.mjs after replacing a local credential.
import { createHash } from "node:crypto";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = new URL("../", import.meta.url);
const output = new URL("public/previews/credentials/", root);
const manifest = {};
await mkdir(output, { recursive: true });

// Content-based URLs let browsers cache unchanged previews across deployments.
for (const folder of ["certificates", "internships", "achievements"]) {
  const dir = new URL(`public/${folder}/`, root);
  for (const file of (await readdir(dir)).sort()) {
    if (!/\.(jpe?g|png)$/i.test(file)) continue;
    const source = sharp(fileURLToPath(new URL(file, dir)));
    const { width, height } = await source.metadata();
    const previews = await Promise.all([352, 640].map(async (size) => {
      const image = await source.clone().resize(size).webp({ quality: 78 }).toBuffer();
      const hash = createHash("sha256").update(image).digest("hex").slice(0, 16);
      const name = `${hash}-${size}.webp`;
      await writeFile(new URL(name, output), image);
      return name;
    }));
    manifest[`/${folder}/${file}`] = { width, height, previews };
  }
}
await writeFile(new URL("src/lib/credential-previews.json", root), JSON.stringify(manifest, null, 2) + "\n");
