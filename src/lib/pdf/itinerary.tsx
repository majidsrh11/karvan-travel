import * as React from "react";
import path from "node:path";
import {
  Document,
  Font,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { Tour } from "@/lib/schemas";

/**
 * Branded itinerary PDF (brief §8.3) rendered on the server with
 * `@react-pdf/renderer`. Vazirmatn is registered from `public/fonts` so both
 * Latin and Persian text render from the same file (OFL, same family the site
 * uses). Only this route imports the library, so it never reaches the client
 * bundle.
 */
let fontsRegistered = false;
function registerFonts() {
  if (fontsRegistered) return;
  Font.register({
    family: "Vazirmatn",
    fonts: [
      { src: path.join(process.cwd(), "public", "fonts", "Vazirmatn-Regular.ttf"), fontWeight: 400 },
      { src: path.join(process.cwd(), "public", "fonts", "Vazirmatn-Bold.ttf"), fontWeight: 700 },
    ],
  });
  fontsRegistered = true;
}

const colors = {
  ink: "#1f232b",
  muted: "#66748d",
  primary: "#0B7A75",
  soft: "#E8F4F3",
  line: "#d8dee8",
};

const styles = StyleSheet.create({
  page: { fontFamily: "Vazirmatn", fontSize: 10, color: colors.ink, padding: 40, lineHeight: 1.5 },
  rtl: { direction: "rtl" },
  brand: { fontSize: 9, letterSpacing: 2, color: colors.primary, fontWeight: 700, textTransform: "uppercase", lineHeight: 1.4 },
  title: { fontSize: 22, fontWeight: 700, marginTop: 6, lineHeight: 1.4 },
  summary: { fontSize: 10, color: colors.muted, marginTop: 5, lineHeight: 1.6 },
  header: { borderBottomWidth: 2, borderBottomColor: colors.primary, paddingBottom: 12, marginBottom: 18 },
  day: { marginBottom: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  dayTitle: { fontSize: 12, fontWeight: 700, color: colors.primary, marginBottom: 3, lineHeight: 1.5 },
  body: { fontSize: 10 },
  meals: { fontSize: 8.5, color: colors.muted, marginTop: 3 },
  footer: { position: "absolute", bottom: 24, left: 40, right: 40, fontSize: 8, color: colors.muted, textAlign: "center" },
});

export interface ItineraryPdfLabels {
  heading: string;
  day: string;
}

export async function renderItineraryPdf(
  tour: Tour,
  locale: "en" | "fa",
  labels: ItineraryPdfLabels,
): Promise<Uint8Array> {
  registerFonts();
  const fa = locale === "fa";
  const title = fa ? tour.title.fa : tour.title.en;
  const summary = fa ? tour.summary.fa : tour.summary.en;

  const doc = (
    <Document title={`${title} — ${labels.heading}`} author="Karvan Journeys" subject={labels.heading}>
      <Page size="A4" style={[styles.page, fa ? styles.rtl : {}]}>
        <View style={styles.header}>
          <Text style={styles.brand}>Karvan Journeys</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.summary}>{summary}</Text>
          <Text style={styles.summary}>
            {labels.heading} · {tour.durationDays} {fa ? "روز" : tour.durationDays === 1 ? "day" : "days"}
          </Text>
        </View>

        {tour.itinerary.map((day) => (
          <View key={day.day} style={styles.day} wrap={false}>
            <Text style={styles.dayTitle}>
              {labels.day} {day.day} — {fa ? day.title.fa : day.title.en}
            </Text>
            <Text style={styles.body}>{fa ? day.description.fa : day.description.en}</Text>
            {day.meals.length > 0 ? (
              <Text style={styles.meals}>{day.meals.join(" · ")}</Text>
            ) : null}
          </View>
        ))}

        <Text style={styles.footer} fixed>
          Karvan Journeys · karvanjourneys.example
        </Text>
      </Page>
    </Document>
  );

  const buffer = await renderToBuffer(doc);
  return new Uint8Array(buffer);
}
