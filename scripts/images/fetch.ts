/**
 * Fetches one candidate photo per manifest slot from keyless providers:
 *   1. Openverse  (commercial + modification allowed, no key)
 *   2. Wikimedia Commons (CC0 / PD / CC BY / CC BY-SA, no key)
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
  provider: "openverse" | "wikimedia";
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



async function getJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" } });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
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
        // Judge relevance against the query that actually produced this result,
        // not the slot's primary query. Using `slot.query` rejected valid
        // fallback matches (found in Phase 2 while filling Petra and Kyoto).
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
        // Same rule as Openverse: judge against the query that returned it.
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
  const allSlots = buildManifest();
  // IMAGES_SLOTS lets a specific gap be retried by id, e.g.
  //   $env:IMAGES_SLOTS="dest-kyoto-4"; pnpm images:fetch
  const only = (process.env.IMAGES_SLOTS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  // IMAGES_LIMIT fills the pipeline in batches on a slow connection.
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
    const credit = (await fromOpenverse(slot)) ?? (await fromWikimedia(slot));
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
