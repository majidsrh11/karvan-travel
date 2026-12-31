/**
 * AI provider seam (brief §7.4). The UI talks to `AiProvider`; today the only
 * implementation is `MockAIProvider`, which produces plausible, clearly-labelled
 * travel guidance from the seeded catalog. A real LLM plugs in by implementing
 * the same interface — no component changes.
 */
import type { Tour } from "@/lib/schemas";

export type AiBlock =
  | { type: "text"; text: string }
  | { type: "tour"; tour: Pick<Tour, "id" | "slug" | "title" | "basePriceCents" | "durationDays" | "ratingAvg"> }
  | { type: "plan"; days: { day: number; title: string }[] }
  | { type: "chips"; chips: string[] };

export interface AiMessage {
  id: string;
  role: "user" | "assistant";
  blocks: AiBlock[];
}

export interface ReviewSummaryInput {
  ratingAvg: number;
  ratingCount: number;
  categories: { guide: number; accommodation: number; value: number; itinerary: number };
}

export interface AiProvider {
  /** Streams a reply as blocks; the mock typewrites the first text block. */
  reply(input: string, context: AiContext): AsyncGenerator<AiBlock>;
  suggestedPrompts(locale: string): string[];
  /** One-paragraph review digest from the computed category averages (row 29). */
  reviewSummary(input: ReviewSummaryInput, locale: string): string;
}

export interface AiContext {
  locale: string;
  tours: Pick<Tour, "id" | "slug" | "title" | "basePriceCents" | "durationDays" | "ratingAvg">[];
}

const SUGGESTIONS: Record<string, string[]> = {
  en: [
    "10 days in Japan in April under $3k",
    "Honeymoon with beaches and culture",
    "Two weeks in Europe with children",
  ],
  fa: [
    "ده روز ژاپن در فروردین زیر ۳٬۰۰۰ دلار",
    "ماه‌عسل با ساحل و فرهنگ",
    "دو هفته اروپا همراه کودکان",
  ],
};

/**
 * A deterministic mock "brain". It parses a few intents (budget, duration,
 * style, destination) and answers with a short plan plus real tour cards from
 * the catalog. No network, no key, and it never pretends to book.
 */
export class MockAIProvider implements AiProvider {
  suggestedPrompts(locale: string): string[] {
    return SUGGESTIONS[locale] ?? SUGGESTIONS.en;
  }

  reviewSummary(input: ReviewSummaryInput, locale: string): string {
    const labels: Record<string, { en: string; fa: string }> = {
      guide: { en: "the guide", fa: "راهنما" },
      accommodation: { en: "the stays", fa: "اقامتگاه‌ها" },
      value: { en: "value for money", fa: "ارزش در برابر قیمت" },
      itinerary: { en: "the itinerary", fa: "برنامهٔ سفر" },
    };
    const entries = Object.entries(input.categories).sort((a, b) => b[1] - a[1]);
    const best = entries[0];
    const worst = entries[entries.length - 1];
    const fa = locale === "fa";
    const bestLabel = fa ? labels[best[0]].fa : labels[best[0]].en;
    const worstLabel = fa ? labels[worst[0]].fa : labels[worst[0]].en;
    const rating = input.ratingAvg.toFixed(1);
    if (fa) {
      const gap =
        best[1] - worst[1] >= 0.5
          ? ` و ${worstLabel} با ${worst[1].toFixed(1)} از ۵ جای بهبود دارد.`
          : " و همهٔ بخش‌ها امتیاز نزدیکی دارند.";
      return `مسافران این سفر را ${rating} از ۵ در ${input.ratingCount} نظر ارزیابی کرده‌اند. ${bestLabel} با ${best[1].toFixed(1)} از ۵ بالاترین امتیاز را دارد${gap}`;
    }
    const gap =
      best[1] - worst[1] >= 0.5
        ? ` ${worstLabel[0].toUpperCase()}${worstLabel.slice(1)} is the area to watch at ${worst[1].toFixed(1)}/5.`
        : " All parts score closely together.";
    return `Travellers rate this journey ${rating} out of 5 across ${input.ratingCount} reviews. ${bestLabel[0].toUpperCase()}${bestLabel.slice(1)} scores highest at ${best[1].toFixed(1)}/5.${gap}`;
  }

  async *reply(input: string, context: AiContext): AsyncGenerator<AiBlock> {
    const text = input.toLowerCase();
    const budgetMatch = text.match(/(\d[\d,.]*)\s*(k|thousand|هزار|دلار|\$)?/);
    const daysMatch = text.match(/(\d{1,2})\s*(day|days|روز)/);
    const wantsBeach = /beach|ساحل|island|جزیره/.test(text);
    const wantsCulture = /culture|temple|historic|فرهنگ|معبد|تاریخ/.test(text);

    const days = daysMatch ? Number(daysMatch[1]) : 8;
    const budget = budgetMatch ? Number(budgetMatch[1].replace(/[,.]/g, "")) : 0;

    const intro =
      context.locale === "fa"
        ? `بر اساس آنچه گفتید، یک سفر ${days} روزه پیشنهاد می‌کنم. این پیشنهاد است، نه رزرو.`
        : `Based on that, here is a ${days}-day outline. This is a suggestion, not a booking.`;

    yield* this.typewrite(intro);

    if (wantsBeach || wantsCulture) {
      yield {
        type: "chips",
        chips:
          context.locale === "fa"
            ? [wantsBeach ? "ساحلی" : "فرهنگی", "آرام", "بدون پرواز داخلی"]
            : [wantsBeach ? "Beach" : "Cultural", "Slow pace", "No internal flights"],
      };
    }

    yield {
      type: "plan",
      days: Array.from({ length: Math.min(days, 6) }, (_, index) => ({
        day: index + 1,
        title:
          context.locale === "fa"
            ? ["ورود و استراحت", "گشت مرکزی", "روز آزاد", "خارج از شهر", "بازار و آشپزی", "خداحافظی"][index] ?? `روز ${index + 1}`
            : ["Arrive and settle", "Old town on foot", "Free day", "Out of the city", "Market and cooking", "Farewell"][index] ?? `Day ${index + 1}`,
      })),
    };

    const candidates = context.tours
      .filter((tour) => (budget > 0 ? tour.basePriceCents <= budget * 100 : true))
      .filter((tour) => Math.abs(tour.durationDays - days) <= 4)
      .slice(0, 3);

    if (candidates.length > 0) {
      yield {
        type: "text",
        text:
          context.locale === "fa"
            ? "این تورها نزدیک‌ترین گزینه‌ها به بودجه و مدت شما هستند:"
            : "These tours are closest to your budget and length:",
      };
      for (const tour of candidates) yield { type: "tour", tour };
    } else {
      yield {
        type: "text",
        text:
          context.locale === "fa"
            ? "برای این بودجه تور آماده‌ای پیدا نکردم. می‌توانیم یک سفر سفارشی طراحی کنیم."
            : "No ready-made tour matched that budget. We can build a custom trip instead.",
      };
    }
  }

  /** Typewriter for the first text block, so the UI feels like it streams. */
  private async *typewrite(full: string): AsyncGenerator<AiBlock> {
    const step = Math.max(3, Math.ceil(full.length / 18));
    for (let index = step; index < full.length; index += step) {
      await new Promise((resolve) => setTimeout(resolve, 28));
      yield { type: "text", text: full.slice(0, index) };
    }
    yield { type: "text", text: full };
  }
}

export const aiProvider: AiProvider = new MockAIProvider();
