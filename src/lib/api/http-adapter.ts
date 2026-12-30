/**
 * HTTP adapter — the seam the brief asks for (§0.1). It implements the same
 * `KarvanApi` over fetch, so moving off the mock means setting
 * `NEXT_PUBLIC_API_BASE_URL`; no component changes.
 */
import type { KarvanApi, NewBookingInput, NewLeadInput } from "./types";
import type {
  Booking,
  Customer,
  Destination,
  Departure,
  Extra,
  Guide,
  HelpArticle,
  JournalPost,
  Lead,
  Review,
  Stay,
  Tour,
  Traveler,
} from "@/lib/schemas";

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

/**
 * Traveler-area endpoints are not part of this template's mock demo; a real
 * backend plugs into these URLs later. Until then every call rejects with a
 * clear message instead of returning undefined.
 */
function unavailableNamespace<T>(): T {
  return new Proxy({} as Record<string, unknown>, {
    get: () => () =>
      Promise.reject(new Error("HTTP adapter: traveler-area endpoints are not implemented")),
  }) as T;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
    cache: init?.cache ?? "no-store",
  });
  if (!response.ok) {
    throw new Error(`Karvan API ${response.status} for ${path}`);
  }
  return (await response.json()) as T;
}

function query(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

export const httpAdapter: KarvanApi = {
  tours: {
    list: (filter = {}) =>
      request(`/tours${query(filter as Record<string, string | number | boolean | undefined>)}`),
    bySlug: (slug) => request<Tour | null>(`/tours/${slug}`),
    byId: (id) => request<Tour | null>(`/tours/id/${id}`),
    departures: (tourId) => request<Departure[]>(`/tours/${tourId}/departures`),
    similar: (tourId, limit = 6) => request<Tour[]>(`/tours/${tourId}/similar${query({ limit })}`),
  },
  destinations: {
    list: () => request<Destination[]>("/destinations"),
    bySlug: (slug) => request<Destination | null>(`/destinations/${slug}`),
    tours: (destinationId) => request<Tour[]>(`/destinations/${destinationId}/tours`),
  },
  stays: {
    list: (destinationId) => request<Stay[]>(`/stays${query({ destinationId })}`),
  },
  extras: {
    list: () => request<Extra[]>("/extras"),
  },
  reviews: {
    forTour: (tourId, limit = 20) => request<Review[]>(`/tours/${tourId}/reviews${query({ limit })}`),
    mine: unavailableNamespace(),
    create: unavailableNamespace(),
    update: unavailableNamespace(),
    remove: unavailableNamespace(),
  },
  journal: {
    list: (limit = 18) => request<JournalPost[]>(`/journal${query({ limit })}`),
    bySlug: (slug) => request<JournalPost | null>(`/journal/${slug}`),
  },
  help: {
    list: () => request<HelpArticle[]>("/help"),
  },
  search: {
    index: () => request("/search/index"),
  },
  announcement: unavailableNamespace(),
  bookings: {
    list: (customerId) => request<Booking[]>(`/bookings${query({ customerId })}`),
    byRef: (ref) => request<Booking | null>(`/bookings/ref/${ref}`),
    create: (input: NewBookingInput) =>
      request<Booking>("/bookings", { method: "POST", body: JSON.stringify(input) }),
    payBalance: (bookingId, amountCents) =>
      request<Booking>(`/bookings/${bookingId}/pay`, {
        method: "POST",
        body: JSON.stringify({ amountCents }),
      }),
    cancel: (bookingId, input) =>
      request<Booking>(`/bookings/${bookingId}/cancel`, {
        method: "POST",
        body: JSON.stringify(input ?? {}),
      }),
    changeDeparture: (bookingId, departureId) =>
      request<Booking>(`/bookings/${bookingId}/change-departure`, {
        method: "POST",
        body: JSON.stringify({ departureId }),
      }),
  },
  customers: {
    byId: (id) => request<Customer | null>(`/customers/${id}`),
    travelers: (customerId) => request<Traveler[]>(`/customers/${customerId}/travelers`),
  },
  admin: unavailableNamespace(),
  wishlist: unavailableNamespace(),
  accountPayments: unavailableNamespace(),
  rewards: unavailableNamespace(),
  accountTravelers: unavailableNamespace(),
  documents: unavailableNamespace(),
  messages: unavailableNamespace(),
  notifications: unavailableNamespace(),
  settings: unavailableNamespace(),
  guides: {
    list: () => request<Guide[]>("/guides"),
  },
  leads: {
    list: () => request<Lead[]>("/leads"),
    create: (input: NewLeadInput) =>
      request<Lead>("/leads", { method: "POST", body: JSON.stringify(input) }),
  },
  async resetDemoData() {
    await request("/demo/reset", { method: "POST" });
  },
};
