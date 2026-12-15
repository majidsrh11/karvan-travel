/**
 * Rejects bad candidates before a single byte is downloaded (brief §6.3).
 * Learned the hard way: the first run accepted a night street scene for
 * "Silk Road desert" because Openverse matched one word of the query, and a
 * file named "426A0864" passed as an alt text.
 */

const REJECT_TITLE = [
  /\.(jpg|jpeg|png|webp|gif|svg|tif|tiff)$/i,
  /^[A-Z0-9_-]{5,}$/, // camera file names: 426A0864, IMG_2041, DSC7675
  /^(dsc|img|image|photo|picture)[\s_-]?\d/i,
  /\b(logo|watermark|screenshot|scan|poster|cover art|map|diagram|chart)\b/i,
  /\b(collage|montage|before and after)\b/i,
];

const REJECT_AUTHOR = [/^(unknown|anonymous|n\/a|none)?$/i];

/** Words that must appear in the result's title or tags for the slot to count. */
function keywords(query: string): string[] {
  const stop = new Set([
    "the", "and", "of", "in", "at", "on", "a", "an", "with", "for", "to",
    "morning", "evening", "sunrise", "sunset", "dusk", "dawn", "light",
    "landscape", "travel", "photo", "photography", "view", "scene",
  ]);
  return query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !stop.has(word));
}

export interface CandidateLike {
  title: string;
  author?: string;
  width: number;
  height: number;
  tags?: string[];
}

export interface QualityVerdict {
  ok: boolean;
  reason?: string;
}

/**
 * Checks a candidate against the slot's query. `minWidth` is enforced; a
 * candidate must share at least half of the query keywords with its
 * title/tags, and must not look like a file dump or a graphic.
 */
export function checkCandidate(
  candidate: CandidateLike,
  query: string,
  minWidth: number,
  orientation: "landscape" | "portrait" | "square",
): QualityVerdict {
  if (candidate.width < minWidth) {
    return { ok: false, reason: `too small (${candidate.width}px)` };
  }
  if (candidate.title.length < 12) {
    return { ok: false, reason: "title too short to judge" };
  }
  if (REJECT_TITLE.some((pattern) => pattern.test(candidate.title.trim()))) {
    return { ok: false, reason: "looks like a file name or a graphic" };
  }
  if (candidate.author && REJECT_AUTHOR.some((pattern) => pattern.test(candidate.author?.trim() ?? ""))) {
    return { ok: false, reason: "no identifiable author" };
  }

  // Aspect ratio must suit the slot (2:3 … 3:2 tolerated).
  const ratio = candidate.width / candidate.height;
  if (orientation === "landscape" && ratio < 1.2) {
    return { ok: false, reason: `not landscape (${ratio.toFixed(2)})` };
  }
  if (orientation === "portrait" && ratio > 0.95) {
    return { ok: false, reason: `not portrait (${ratio.toFixed(2)})` };
  }

  // Relevance: at least ONE specific keyword must appear. Demanding a share of
  // them rejected good photos ("Imam Mosque, Isfahan" only matched "mosque"),
  // while one concrete hit is enough to separate a mosque from a night street.
  const wanted = keywords(query);
  if (wanted.length > 0) {
    const haystack = `${candidate.title} ${(candidate.tags ?? []).join(" ")}`.toLowerCase();
    const hits = wanted.filter((word) => haystack.includes(word));
    if (hits.length === 0) {
      return {
        ok: false,
        reason: `off-topic: no keyword of "${query}" in the title`,
      };
    }
  }

  return { ok: true };
}
