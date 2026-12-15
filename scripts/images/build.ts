/**
 * Processes raw downloads into optimised AVIF + WebP in public/images, and
 * writes the metadata the UI needs (dimensions, blur placeholder, dominant
 * colour, credit) into src/lib/mock/image-meta.json (brief §6.4).
 */
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { ImageCredit } from "./fetch";
import { buildManifest } from "./manifest";

const RAW_DIR = ".cache/images-raw";
const OUT_DIR = "public/images";
const META_FILE = "src/lib/mock/image-meta.json";
const LOCK_FILE = "scripts/images/images.lock.json";

export interface ImageMeta {
  id: string;
  src: string;
  width: number;
  height: number;
  blurDataURL: string;
  dominantColor: string;
  focalPoint: { x: number; y: number };
  alt: { en: string; fa: string };
  credit: {
    author: string;
    license: string;
    licenseUrl: string;
    sourceUrl: string;
  };
}

const HERO_MAX = 2400;
const DEFAULT_MAX = 1600;
const QUALITY = 70;

async function blurDataUrl(input: string): Promise<string> {
  const buffer = await sharp(input).resize(16).webp({ quality: 40 }).toBuffer();
  return `data:image/webp;base64,${buffer.toString("base64")}`;
}

async function dominantColor(input: string): Promise<string> {
  const { dominant } = await sharp(input).stats();
  const { r, g, b } = dominant;
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

async function main() {
  const lock = JSON.parse(await readFile(LOCK_FILE, "utf8")) as ImageCredit[];
  const credits = new Map(lock.map((entry) => [entry.slot, entry]));
  // Alt text must come from the manifest, never from the photo's file name.
  const slots = new Map(buildManifest().map((slot) => [slot.id, slot]));
  const files = await readdir(RAW_DIR).catch(() => [] as string[]);
  if (files.length === 0) {
    console.error(`No raw images in ${RAW_DIR}. Run "pnpm images:fetch" first.`);
    process.exit(1);
  }

  await mkdir(OUT_DIR, { recursive: true });
  const meta: ImageMeta[] = [];

  for (const file of files) {
    const id = path.basename(file, path.extname(file));
    const input = path.join(RAW_DIR, file);
    const credit = credits.get(id);
    if (!credit) {
      console.log(`SKIP ${id} (no lock entry)`);
      continue;
    }
    const isHero = id.startsWith("hero-");
    const maxWidth = isHero ? HERO_MAX : DEFAULT_MAX;

    try {
      const image = sharp(input, { failOn: "none" }).rotate();
      const info = await image.metadata();
      const targetWidth = Math.min(maxWidth, info.width ?? maxWidth);

      const avifPath = path.join(OUT_DIR, `${id}.avif`);
      const webpPath = path.join(OUT_DIR, `${id}.webp`);

      await sharp(input, { failOn: "none" })
        .rotate()
        .resize({ width: targetWidth, withoutEnlargement: true })
        .avif({ quality: QUALITY })
        .toFile(avifPath);

      await sharp(input, { failOn: "none" })
        .rotate()
        .resize({ width: targetWidth, withoutEnlargement: true })
        .webp({ quality: QUALITY })
        .toFile(webpPath);

      const output = await sharp(avifPath).metadata();

      meta.push({
        id,
        src: `/images/${id}.avif`,
        width: output.width ?? targetWidth,
        height: output.height ?? targetWidth,
        blurDataURL: await blurDataUrl(input),
        dominantColor: await dominantColor(input),
        focalPoint: { x: 0.5, y: 0.5 },
        alt: {
          en: slots.get(id)?.alt.en ?? credit.title,
          fa: slots.get(id)?.alt.fa ?? credit.title,
        },
        credit: {
          author: credit.author,
          license: credit.license,
          licenseUrl: credit.licenseUrl,
          sourceUrl: credit.sourceUrl,
        },
      });
      console.log(`OK ${id} → ${targetWidth}px`);
    } catch (error) {
      console.log(`FAIL ${id}: ${(error as Error).message}`);
    }
  }

  meta.sort((a, b) => a.id.localeCompare(b.id));
  await writeFile(META_FILE, JSON.stringify(meta, null, 2), "utf8");
  console.log(`\nWrote ${meta.length} images and ${META_FILE}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
