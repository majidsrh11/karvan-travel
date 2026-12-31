/**
 * Fetches one candidate photo per manifest slot from providers:
 *   1. Unsplash   (UNSPLASH_ACCESS_KEY) — search/photos, orientation, content_filter=high
 *   2. Pexels     (PEXELS_API_KEY)     — photos search
 *   3. Pixabay    (PIXABAY_API_KEY)    — photos search (cached/self-hosted)
 *   4. Openverse  (no key)             — commercial + modification allowed
 *   5. Wikimedia Commons (no key)      — CC0 / PD / CC BY / CC BY-SA
 *
 * Writes raw downloads to .cache/images-raw/ and the chosen candidate with its
 * licence and attribution to scripts/images/images.lock.json, so a re-run is
 * reproducible and /credits has real data.
 *
 * Never falls back to a placeholder: if a slot cannot be filled it is reported
 * and the script exits non-zero (brief §6.2).
 */
import { createWriteStream } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { buildManifest, type ImageSlot } from "./manifest";
import { checkCandidate } from "./quality";

const RAW_DIR = ".cache/images-raw";
const LOCK_FILE = "scripts/images/images.lock.json";
const UA = "KarvanTemplateBot/1.0 (demo template image fetch; contact: hello@karvanjourneys.example)";

export interface ImageCredit {
  slot: string;
  provider: "unsplash" | "pexels" | "pixabay" | "openverse" | "wikimedia";
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  width: number;
  height: number;
  file: string;
}

interface OpenverseResult {
  title: string;
  creator: string;
  license: string;
  license_version: string;
  license_url: string;
  foreign_landing_url: string;
  url: string;
  width: number;
  height: number;
}

interface UnsplashResult {
  id: string;
  width: number;
  height: number;
  alt_description: string | null;
  description: string | null;
  urls: { raw: string; full: string; regular: string };
  links: { html: string; download_location: string };
  user: { name: string; links: { html: string } };
}

interface PexelsResult {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  alt: string;
  src: { original: string; large2x: string; large: string };
}

interface PixabayResult {
  id: number;
  pageURL: string;
  tags: string;
  user: string;
  imageWidth: number;
  imageHeight: number;
  largeImageURL: string;
}

async function getJson<T>(url: string, headers?: Record<string, string>): Promise<T | null> {
  try {
    const response = await fetch(url, { headers: { "user-agent": UA, accept: "application/json", ...(headers ?? {}) } });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

async function loadEnvFile(file: string): Promise<void> {
  try {
    const text = await readFile(file, "utf8");
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq < 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      if (key && process.env[key] === undefined) process.env[key] = value;
    }
  } catch {
    // file missing; ignore
  }
}

function unsplashOrientation(o: ImageSlot["orientation"]): string {
  return o === "portrait" ? "portrait" : o === "square" ? "squarish" : "landscape";
}

async function fromUnsplash(slot: ImageSlot): Promise<ImageCredit | null> {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) return null;
  const auth = { Authorization: `Client-ID ${key}` };
  const queries = [slot.query, ...slot.fallbackQueries];
  for (const query of queries) {
    const params = new URLSearchParams({
      query,
      orientation: unsplashOrientation(slot.orientation),
      content_filter: "high",
      per_page: "5",
      page: "1",
    });
    const data = await getJson<{ results: UnsplashResult[] }>(
      `https://api.unsplash.com/search/photos?${params.toString()}`,
      auth,
    );
    const results = data?.results ?? [];
    for (const candidate of results) {
      const title = (candidate.alt_description ?? "") + (candidate.description ? ` ${candidate.description}` : "");
      const verdict = checkCandidate(
        {
          title: title.trim() || candidate.user.name,
          author: candidate.user.name,
          width: candidate.width,
          height: candidate.height,
          tags: [],
        },
        query,
        slot.minWidth,
        slot.orientation,
      );
      if (!verdict.ok) {
        console.log(`  skip ${slot.id}: ${verdict.reason}`);
        continue;
      }
      // Trigger Unsplash download tracking as the API guidelines require.
      try {
        await getJson(candidate.links.download_location, auth);
      } catch {
        // non-fatal
      }
      return {
        slot: slot.id,
        provider: "unsplash",
        title: (title.trim() || candidate.user.name),
        author: candidate.user.name,
        license: "Unsplash License",
        licenseUrl: "https://unsplash.com/license",
        sourceUrl: candidate.links.html,
        width: candidate.width,
        height: candidate.height,
        file: candidate.urls.full || candidate.urls.raw,
      };
    }
  }
  return null;
}

async function fromPexels(slot: ImageSlot): Promise<ImageCredit | null> {
  const key = process.env.PEXELS_API_KEY;
  if (!key) return null;
  const auth = { Authorization: key };
  const queries = [slot.query, ...slot.fallbackQueries];
  for (const query of queries) {
    const params = new URLSearchParams({
      query,
      orientation: slot.orientation,
      size: "large",
      per_page: "5",
      page: "1",
    });
    const data = await getJson<{ photos: PexelsResult[] }>(
      `https://api.pexels.com/v1/search?${params.toString()}`,
      auth,
    );
    const results = data?.photos ?? [];
    for (const candidate of results) {
      const title = candidate.alt || candidate.photographer;
      const verdict = checkCandidate(
        {
          title,
          author: candidate.photographer,
          width: candidate.width,
          height: candidate.height,
          tags: [],
        },
        query,
        slot.minWidth,
        slot.orientation,
      );
      if (!verdict.ok) {
        console.log(`  skip ${slot.id}: ${verdict.reason}`);
        continue;
      }
      return {
        slot: slot.id,
        provider: "pexels",
        title,
        author: candidate.photographer,
        license: "Pexels License",
        licenseUrl: "https://www.pexels.com/license/",
        sourceUrl: candidate.url,
        width: candidate.width,
        height: candidate.height,
        file: candidate.src.original || candidate.src.large2x || candidate.src.large,
      };
    }
  }
  return null;
}

let pixabayLastRequest = 0;

async function pixabayThrottle(): Promise<void> {
  // Pixabay allows 100 requests per 60 s; keep a safe gap between calls.
  const gap = 700 - (Date.now() - pixabayLastRequest);
  if (gap > 0) await new Promise((resolve) => setTimeout(resolve, gap));
  pixabayLastRequest = Date.now();
}

async function fromPixabay(slot: ImageSlot): Promise<ImageCredit | null> {
  const key = process.env.PIXABAY_API_KEY;
  if (!key) return null;
  const orientation = slot.orientation === "portrait" ? "vertical" : slot.orientation === "landscape" ? "horizontal" : "all";
  const queries = [slot.query, ...slot.fallbackQueries];
  for (const query of queries) {
    const params = new URLSearchParams({
      key,
      q: query,
      image_type: "photo",
      orientation,
      min_width: String(slot.minWidth),
      per_page: "5",
      page: "1",
      safesearch: "true",
    });
    await pixabayThrottle();
    const data = await getJson<{ hits: PixabayResult[] }>(
      `https://pixabay.com/api/?${params.toString()}`,
    );
    const results = data?.hits ?? [];
    for (const candidate of results) {
      const title = candidate.tags || candidate.user;
      const verdict = checkCandidate(
        {
          title,
          author: candidate.user,
          width: candidate.imageWidth,
          height: candidate.imageHeight,
          tags: [candidate.tags ?? ""],
        },
        query,
        slot.minWidth,
        slot.orientation,
      );
      if (!verdict.ok) {
        console.log(`  skip ${slot.id}: ${verdict.reason}`);
        continue;
      }
      return {
        slot: slot.id,
        provider: "pixabay",
        title,
        author: candidate.user,
        license: "Pixabay Content License",
        licenseUrl: "https://pixabay.com/service/license-summary/",
        sourceUrl: candidate.pageURL,
        width: candidate.imageWidth,
        height: candidate.imageHeight,
        file: candidate.largeImageURL,
      };
    }
  }
  return null;
}

async function fromOpenverse(slot: ImageSlot): Promise<ImageCredit | null> {
  const queries = [slot.query, ...slot.fallbackQueries];
  for (const query of queries) {
    const params = new URLSearchParams({
      q: query,
      license_type: "commercial,modification",
      size: "large",
      orientation: slot.orientation === "portrait" ? "tall" : slot.orientation === "square" ? "square" : "wide",
      page_size: "5",
    });
    const data = await getJson<{ results: OpenverseResult[] }>(
      `https://api.openverse.org/v1/images/?${params.toString()}`,
    );
    const results = data?.results ?? [];
    for (const candidate of results) {
      const verdict = checkCandidate(
        {
          title: candidate.title ?? "",
          author: candidate.creator,
          width: candidate.width,
          height: candidate.height,
          tags: [],
        },
        query,
        slot.minWidth,
        slot.orientation,
      );
      if (!verdict.ok) {
        console.log(`  skip ${slot.id}: ${verdict.reason}`);
        continue;
      }
      return {
        slot: slot.id,
        provider: "openverse",
        title: candidate.title,
        author: candidate.creator,
        license: `${candidate.license.toUpperCase()} ${candidate.license_version}`.trim(),
        licenseUrl: candidate.license_url,
        sourceUrl: candidate.foreign_landing_url,
        width: candidate.width,
        height: candidate.height,
        file: candidate.url,
      };
    }
  }
  return null;
}

async function fromWikimedia(slot: ImageSlot): Promise<ImageCredit | null> {
  const queries = [slot.query, ...slot.fallbackQueries];
  for (const query of queries) {
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      generator: "search",
      gsrsearch: `filetype:bitmap ${query}`,
      gsrnamespace: "6",
      gsrlimit: "5",
      prop: "imageinfo",
      iiprop: "url|size|extmetadata",
      iiurlwidth: String(Math.min(2400, Math.max(1600, slot.minWidth))),
    });
    const data = await getJson<{
      query?: {
        pages?: Record<
          string,
          {
            title: string;
            imageinfo?: {
              thumburl?: string;
              url: string;
              width: number;
              height: number;
              extmetadata?: Record<string, { value: string }>;
            }[];
          }
        >;
      };
    }>(`https://commons.wikimedia.org/w/api.php?${params.toString()}`);

    const pages = Object.values(data?.query?.pages ?? {});
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const meta = info.extmetadata ?? {};
      const license = meta.LicenseShortName?.value ?? "";
      const allowed = /^(CC0|Public domain|CC BY(-SA)?( \d\.\d)?)/i.test(license);
      if (!allowed) continue;
      const verdict = checkCandidate(
        {
          title: page.title.replace(/^File:/, ""),
          author: (meta.Artist?.value ?? "").replace(/<[^>]+>/g, "").trim(),
          width: info.width,
          height: info.height,
          tags: [meta.ImageDescription?.value ?? "", meta.Categories?.value ?? ""],
        },
        query,
        slot.minWidth,
        slot.orientation,
      );
      if (!verdict.ok) {
        console.log(`  skip ${slot.id}: ${verdict.reason}`);
        continue;
      }
      return {
        slot: slot.id,
        provider: "wikimedia",
        title: page.title.replace(/^File:/, ""),
        author: (meta.Artist?.value ?? "Unknown").replace(/<[^>]+>/g, "").trim(),
        license,
        licenseUrl: meta.LicenseUrl?.value ?? "https://commons.wikimedia.org/wiki/Commons:Licensing",
        sourceUrl: meta.CanonicalPageUrl?.value ?? `https://commons.wikimedia.org/wiki/${page.title}`,
        width: info.width,
        height: info.height,
        file: info.thumburl ?? info.url,
      };
    }
  }
  return null;
}

async function download(url: string, target: string): Promise<void> {
  const response = await fetch(url, { headers: { "user-agent": UA } });
  if (!response.ok || !response.body) throw new Error(`Download failed ${response.status} for ${url}`);
  await mkdir(RAW_DIR, { recursive: true });
  await pipeline(Readable.fromWeb(response.body as never), createWriteStream(target));
}

async function main() {
  await loadEnvFile(".env.local");
  await loadEnvFile(".env");

  const allSlots = buildManifest();
  const only = (process.env.IMAGES_SLOTS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const limit = Number(process.env.IMAGES_LIMIT ?? 0);
  const slots = only.length > 0
    ? allSlots.filter((slot) => only.includes(slot.id))
    : limit > 0
      ? allSlots.slice(0, limit)
      : allSlots;
  await mkdir(RAW_DIR, { recursive: true });

  let existing: ImageCredit[] = [];
  try {
    existing = JSON.parse(await readFile(LOCK_FILE, "utf8")) as ImageCredit[];
  } catch {
    existing = [];
  }
  const bySlot = new Map(existing.map((entry) => [entry.slot, entry]));

  const missing: string[] = [];
  let filled = 0;
  let skipped = 0;

  for (const slot of slots) {
    if (bySlot.has(slot.id)) {
      skipped += 1;
      continue;
    }
    const credit =
      (await fromUnsplash(slot)) ??
      (await fromPexels(slot)) ??
      (await fromPixabay(slot)) ??
      (await fromOpenverse(slot)) ??
      (await fromWikimedia(slot));
    if (!credit) {
      missing.push(slot.id);
      console.log(`MISS ${slot.id} (${slot.query})`);
      continue;
    }
    const extension = credit.file.split(".").pop()?.split("?")[0] ?? "jpg";
    const target = `${RAW_DIR}/${slot.id}.${extension}`;
    try {
      await download(credit.file, target);
    } catch (error) {
      missing.push(slot.id);
      console.log(`FAIL ${slot.id}: ${(error as Error).message}`);
      continue;
    }
    bySlot.set(slot.id, credit);
    filled += 1;
    console.log(`OK   ${slot.id} · ${credit.provider} · ${credit.license}`);
    await writeFile(LOCK_FILE, JSON.stringify([...bySlot.values()], null, 2), "utf8");
  }

  console.log(`\nfilled ${filled}, already present ${skipped}, missing ${missing.length} of ${slots.length}`);
  if (missing.length > 0) {
    console.log("Missing slots:\n" + missing.join("\n"));
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});