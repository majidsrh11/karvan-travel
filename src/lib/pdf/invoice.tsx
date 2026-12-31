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
import type { Invoice } from "@/lib/schemas";

/**
 * Branded invoice PDF (row 59), rendered on the server with
 * `@react-pdf/renderer` and the embedded Vazirmatn font, same pattern as the
 * itinerary PDF (D-037). Only the API route imports this module, so it never
 * reaches the client bundle.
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
  line: "#d8dee8",
};

const styles = StyleSheet.create({
  page: { fontFamily: "Vazirmatn", fontSize: 10, color: colors.ink, padding: 40, lineHeight: 1.5 },
  rtl: { direction: "rtl" },
  brand: { fontSize: 9, letterSpacing: 2, color: colors.primary, fontWeight: 700, textTransform: "uppercase", lineHeight: 1.4 },
  title: { fontSize: 22, fontWeight: 700, marginTop: 6, lineHeight: 1.4 },
  header: { borderBottomWidth: 2, borderBottomColor: colors.primary, paddingBottom: 12, marginBottom: 18 },
  metaRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 16 },
  block: { flex: 1 },
  label: { fontSize: 8, color: colors.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 },
  value: { fontSize: 11, fontWeight: 700 },
  table: { borderTopWidth: 1, borderTopColor: colors.line, marginTop: 12 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, marginTop: 4 },
  totalLabel: { fontSize: 11, fontWeight: 700 },
  totalValue: { fontSize: 16, fontWeight: 700, color: colors.primary },
  footer: { position: "absolute", bottom: 24, left: 40, right: 40, fontSize: 8, color: colors.muted, textAlign: "center" },
});

export interface InvoicePdfLabels {
  title: string;
  number: string;
  issued: string;
  due: string;
  status: string;
  billTo: string;
  description: string;
  service: string;
  total: string;
  footer: string;
}

export async function renderInvoicePdf(
  invoice: Invoice,
  customerName: string,
  locale: "en" | "fa",
  labels: InvoicePdfLabels,
): Promise<Uint8Array> {
  registerFonts();
  const fa = locale === "fa";
  const amount = `$${(invoice.amountCents / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

  const doc = (
    <Document title={`${invoice.number} — ${labels.title}`} author="Karvan Journeys" subject={labels.title}>
      <Page size="A4" style={[styles.page, fa ? styles.rtl : {}]}>
        <View style={styles.header}>
          <Text style={styles.brand}>Karvan Journeys</Text>
          <Text style={styles.title}>
            {labels.title} {invoice.number}
          </Text>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.block}>
            <Text style={styles.label}>{labels.billTo}</Text>
            <Text style={styles.value}>{customerName}</Text>
          </View>
          <View style={styles.block}>
            <Text style={styles.label}>{labels.issued}</Text>
            <Text style={styles.value}>{invoice.issuedAt.slice(0, 10)}</Text>
          </View>
          <View style={styles.block}>
            <Text style={styles.label}>{labels.due}</Text>
            <Text style={styles.value}>{invoice.dueDate.slice(0, 10)}</Text>
          </View>
          <View style={styles.block}>
            <Text style={styles.label}>{labels.status}</Text>
            <Text style={styles.value}>{invoice.status.toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.table}>
          <Text style={styles.label}>{labels.description}</Text>
          <View style={styles.row}>
            <Text>{labels.service}</Text>
            <Text>{amount}</Text>
          </View>
        </View>

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>{labels.total}</Text>
          <Text style={styles.totalValue}>{amount}</Text>
        </View>

        <Text style={styles.footer} fixed>
          {labels.footer} · karvanjourneys.example
        </Text>
      </Page>
    </Document>
  );

  const buffer = await renderToBuffer(doc);
  return new Uint8Array(buffer);
}
