import { getTranslations } from "next-intl/server";
import { getDatabase } from "@/lib/mock/db";
import { renderItineraryPdf } from "@/lib/pdf/itinerary";

/**
 * Branded itinerary PDF (brief §8.3): `GET /api/itinerary/[slug]?locale=en|fa`.
 * Lives outside `[locale]` and is excluded from the i18n proxy matcher, so it
 * always answers with the PDF — the download button links here directly.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const locale = new URL(request.url).searchParams.get("locale") === "fa" ? "fa" : "en";
  const tour = getDatabase().tours.find((item) => item.slug === slug);
  if (!tour) {
    return new Response("Not found", { status: 404 });
  }

  const t = await getTranslations({ locale, namespace: "itinerary" });
  const pdf = await renderItineraryPdf(tour, locale, { heading: t("heading"), day: t("day") });

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="karvan-itinerary-${slug}-${locale}.pdf"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
