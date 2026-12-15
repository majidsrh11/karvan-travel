import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildManifest } from "./manifest";

/**
 * Builds labelled contact sheets so the images can be *looked at*, not assumed
 * (brief §6.3). Writes one page per category into .cache/contact-sheets/ plus an
 * index, all pointing at the optimised files in public/images.
 */
interface ImageMeta {
  id: string;
  src: string;
  credit: { author: string; license: string };
}

async function main() {
  const slots = buildManifest();
  const meta = JSON.parse(
    await readFile("src/lib/mock/image-meta.json", "utf8").catch(() => "[]"),
  ) as ImageMeta[];
  const byId = new Map(meta.map((entry) => [entry.id, entry]));

  const categories = new Map<string, typeof slots>();
  for (const slot of slots) {
    categories.set(slot.category, [...(categories.get(slot.category) ?? []), slot]);
  }

  const pages: string[] = [];
  for (const [category, categorySlots] of categories) {
    const cards = categorySlots
      .map((slot) => {
        const image = byId.get(slot.id);
        const src = image ? `../../public/images/${slot.id}.avif` : "";
        const state = image ? "" : "missing";
        return `<figure class="${state}">
  <img src="${src}" alt="${slot.alt.en}" loading="lazy" />
  <figcaption><b>${slot.id}</b><br/>${slot.query}<br/><small>${
          image ? `${image.credit.license} · ${image.credit.author}` : "MISSING"
        }</small></figcaption>
</figure>`;
      })
      .join("\n");

    const page = `<meta charset="utf-8">
<title>${category} — contact sheet</title>
<style>
 body{font:13px/1.4 system-ui,sans-serif;background:#111;color:#eee;margin:24px}
 h1{font-size:18px;margin:0 0 16px}
 .grid{display:grid;grid-template-columns:repeat(6,1fr);gap:10px}
 figure{margin:0;background:#1a1a1a;border-radius:6px;overflow:hidden}
 figure.missing{outline:2px solid #c0392b}
 img{width:100%;height:120px;object-fit:cover;display:block;background:#333}
 figcaption{padding:6px;font-size:11px;color:#bbb}
</style>
<h1>${category} — ${categorySlots.length} slots</h1>
<div class="grid">${cards}</div>`;

    await mkdir(".cache/contact-sheets", { recursive: true });
    await writeFile(path.join(".cache/contact-sheets", `${category}.html`), page, "utf8");
    pages.push(category);
  }

  const index = `<meta charset="utf-8"><title>Karvan — contact sheets</title>
<style>body{font:15px/1.6 system-ui,sans-serif;background:#111;color:#eee;padding:24px}a{color:#2BC4B8}</style>
<h1>Contact sheets</h1><ul>${pages
    .map((name) => `<li><a href="${name}.html">${name}</a></li>`)
    .join("")}</ul>`;

  await mkdir(".cache/contact-sheets", { recursive: true });
  await writeFile(".cache/contact-sheets/index.html", index, "utf8");
  console.log(`Wrote ${pages.length} contact sheets + index into .cache/contact-sheets/`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
