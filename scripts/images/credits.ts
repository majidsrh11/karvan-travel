import { readFile, writeFile } from "node:fs/promises";

interface Credit {
  slot: string;
  title: string | null;
  author: string | null;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
}

function cell(value: string | null | undefined): string {
  return (value ?? "Unknown").replace(/\|/g, "/").trim() || "Unknown";
}

/**
 * Generates docs/CREDITS.md from the image lock file (brief §6.5).
 * tsx runs this project as CJS, so there is no top-level await here.
 */
async function main() {
  const lock = JSON.parse(
    await readFile("scripts/images/images.lock.json", "utf8"),
  ) as Credit[];

  const rows = lock
    .map(
      (entry) =>
        `| \`${entry.slot}\` | ${cell(entry.title)} | ${cell(entry.author)} | ${cell(entry.license)} | [source](${entry.sourceUrl}) | [licence](${entry.licenseUrl}) |`,
    )
    .join("\n");

  const doc = `# Karvan — Photo credits

Demo photography is **for preview only**; see the README. Every image was
downloaded into the repository from a provider that allows commercial use and
modification, and is credited here as its licence requires. Generated from
\`scripts/images/images.lock.json\` — do not edit by hand.

Providers tried in order: **Unsplash**, **Pexels**, **Pixabay**, **Openverse**, **Wikimedia Commons** (per brief §6.2).

Populated in this build: **${lock.length} of 267 slots**. Contact sheets are in
\`.cache/contact-sheets/\` — see \`docs/IMAGES.md\`.

| Slot | Title | Author | Licence | Source | Licence text |
|---|---|---|---|---|---|
${rows}
`;

  await writeFile("docs/CREDITS.md", doc, "utf8");
  console.log(`wrote docs/CREDITS.md with ${lock.length} credits`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
