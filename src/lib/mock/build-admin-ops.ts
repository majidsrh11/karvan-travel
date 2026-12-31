import type { Lead, Review, SupportThread, Coupon, GiftCard, Supplier, Guide, Agent } from "@/lib/schemas";
import type {
  AdminAgentList,
  AdminAgentRow,
  AdminBannerList,
  AdminBannerRow,
  AdminContentList,
  AdminFaqRow,
  AdminFinanceReport,
  AdminGiftCardList,
  AdminGiftCardRow,
  AdminGuideList,
  AdminGuideRow,
  AdminJournalDetail,
  AdminJournalList,
  AdminJournalRow,
  AdminLeadDetail,
  AdminLeadList,
  AdminLeadRow,
  AdminMediaRow,
  AdminPageRow,
  AdminPayoutList,
  AdminPayoutRow,
  AdminPromotionList,
  AdminPromotionRow,
  AdminReferralList,
  AdminReferralRow,
  AdminReportsHub,
  AdminReviewList,
  AdminReviewRow,
  AdminSettingsSection,
  AdminSupplierDetail,
  AdminSupplierList,
  AdminSupplierRow,
  AdminSupportDetail,
  AdminSupportList,
  AdminSupportRow,
  AdminTourRow,
} from "@/lib/schemas/admin";
import type { MockDatabase } from "./db";

function nameOf(db: MockDatabase, id: string | null): string | null {
  if (!id) return null;
  return db.staff.find((s) => s.id === id)?.name ?? null;
}

function customerName(db: MockDatabase, id: string): string {
  const c = db.customers.find((x) => x.id === id);
  return c ? `${c.firstName} ${c.lastName}` : id;
}

function destName(db: MockDatabase, id: string): string {
  return db.destinations.find((d) => d.id === id)?.name.en ?? id;
}

function tourTitle(db: MockDatabase, id: string): string {
  return db.tours.find((t) => t.id === id)?.title.en ?? id;
}

/* ------------------------------------------------------------------ leads */

function toLeadRow(db: MockDatabase, lead: Lead): AdminLeadRow {
  return {
    id: lead.id,
    name: lead.name,
    email: lead.email,
    destination: lead.destination,
    travelers: lead.travelers,
    budgetCents: lead.budgetCents,
    valueCents: lead.valueCents,
    stage: lead.stage,
    ownerId: lead.ownerId,
    ownerName: nameOf(db, lead.ownerId) ?? lead.ownerId,
    createdAt: lead.createdAt,
    updatedAt: lead.updatedAt,
  };
}

export function listAdminLeads(db: MockDatabase): AdminLeadList {
  const rows = db.leads.map((l) => toLeadRow(db, l));
  const stages = (
    ["new", "contacted", "proposal-sent", "negotiation", "won", "lost"] as AdminLeadRow["stage"][]
  ).map((stage) => {
    const list = rows.filter((r) => r.stage === stage);
    return { stage, count: list.length, valueCents: list.reduce((s, r) => s + r.valueCents, 0) };
  });
  const open = rows.filter((r) => !["won", "lost"].includes(r.stage));
  const won = rows.filter((r) => r.stage === "won");
  const pipelineCents = open.reduce((s, r) => s + r.valueCents, 0);
  return {
    rows,
    filteredTotal: rows.length,
    stages,
    kpis: { total: rows.length, open: open.length, won: won.length, pipelineCents },
  };
}

export function adminLeadDetail(db: MockDatabase, id: string): AdminLeadDetail | null {
  const lead = db.leads.find((l) => l.id === id);
  if (!lead) return null;
  const row = toLeadRow(db, lead);
  const days = Math.max(3, Math.min(10, Math.ceil(lead.travelers / 2) + 3));
  const titles = [
    "Arrival & welcome briefing",
    "Guided city day",
    "Day trip to the highlights",
    "Cultural immersion",
    "Free day / optional experience",
    "Departure & transfer",
  ];
  const proposedDays = Array.from({ length: days }, (_, i) => ({
    day: i + 1,
    title: titles[i % titles.length],
    detail: `${lead.destination} — curated for ${lead.travelers} traveler${lead.travelers === 1 ? "" : "s"}.`,
  }));
  const proposedTotalCents = lead.valueCents;
  return { lead: row, proposedDays, proposedTotalCents };
}

/* ---------------------------------------------------------------- reviews */

export function listAdminReviews(db: MockDatabase): AdminReviewList {
  const rows: AdminReviewRow[] = db.reviews.map((r: Review) => ({
    id: r.id,
    tourId: r.tourId,
    tourTitle: tourTitle(db, r.tourId),
    customerName: customerName(db, r.customerId),
    rating: r.rating,
    title: r.title,
    body: r.body,
    status: r.status,
    sentiment: r.rating >= 4 ? "positive" : r.rating >= 3 ? "neutral" : "negative",
    operatorReply: r.operatorReply,
    featured: false,
    createdAt: r.createdAt,
  }));
  const pending = rows.filter((r) => r.status === "pending").length;
  const published = rows.filter((r) => r.status === "published").length;
  const average = rows.length ? rows.reduce((s, r) => s + r.rating, 0) / rows.length : 0;
  return {
    rows,
    filteredTotal: rows.length,
    kpis: { total: rows.length, pending, published, average },
  };
}

export function moderateAdminReview(db: MockDatabase, id: string, status: Review["status"]): boolean {
  const review = db.reviews.find((r) => r.id === id);
  if (!review) return false;
  review.status = status;
  return true;
}

/* ---------------------------------------------------------------- support */

export function listAdminSupport(db: MockDatabase): AdminSupportList {
  const rows: AdminSupportRow[] = db.threads.map((t: SupportThread) => ({
    id: t.id,
    ref: t.ref,
    subject: t.subject,
    customerName: customerName(db, t.customerId),
    status: t.status,
    priority: t.priority,
    assigneeName: nameOf(db, t.assigneeId),
    messagesCount: t.messages.length,
    updatedAt: t.messages[t.messages.length - 1]?.createdAt ?? t.createdAt,
  }));
  return {
    rows,
    filteredTotal: rows.length,
    kpis: {
      total: rows.length,
      open: rows.filter((r) => r.status === "open").length,
      pending: rows.filter((r) => r.status === "pending").length,
      urgent: rows.filter((r) => r.priority === "urgent").length,
    },
  };
}

export function adminSupportDetail(db: MockDatabase, id: string): AdminSupportDetail | null {
  const t = db.threads.find((x) => x.id === id || x.ref === id);
  if (!t) return null;
  return {
    thread: {
      id: t.id,
      ref: t.ref,
      subject: t.subject,
      customerId: t.customerId,
      customerName: customerName(db, t.customerId),
      bookingId: t.bookingId,
      status: t.status,
      priority: t.priority,
      assigneeId: t.assigneeId,
      messages: t.messages,
      createdAt: t.createdAt,
    },
  };
}

export function replyAdminSupport(db: MockDatabase, id: string, body: string): boolean {
  const t = db.threads.find((x) => x.id === id || x.ref === id);
  if (!t || !body.trim()) return false;
  t.messages.push({
    id: `msg-${t.id}-${t.messages.length + 1}`,
    author: "agent",
    body: body.trim(),
    createdAt: new Date().toISOString(),
  });
  t.status = "pending";
  return true;
}

/* --------------------------------------------------------------- partners */

function toSupplierRow(db: MockDatabase, s: Supplier): AdminSupplierRow {
  return {
    id: s.id,
    name: s.name,
    type: s.type,
    destinationName: destName(db, s.destinationId),
    rating: s.rating,
    paymentTerms: s.paymentTerms,
    contractEnds: s.contractEnds,
    active: s.active,
  };
}

export function listAdminSuppliers(db: MockDatabase): AdminSupplierList {
  const rows = db.suppliers.map((s: Supplier) => toSupplierRow(db, s));
  return {
    rows,
    filteredTotal: rows.length,
    kpis: {
      total: rows.length,
      active: rows.filter((r) => r.active).length,
      hotel: rows.filter((r) => r.type === "hotel").length,
      expiring: rows.filter((r) => r.contractEnds <= "2027-03-31").length,
    },
  };
}

export function adminSupplierDetail(db: MockDatabase, id: string): AdminSupplierDetail | null {
  const s = db.suppliers.find((x) => x.id === id);
  if (!s) return null;
  return {
    supplier: { ...toSupplierRow(db, s), contactEmail: s.contactEmail, destinationId: s.destinationId },
    payoutsCents: Math.round((s.rating * 120_000) / 2),
  };
}

export function listAdminGuides(db: MockDatabase): AdminGuideList {
  const now = new Date().toISOString().slice(0, 10);
  const rows: AdminGuideRow[] = db.guides.map((g: Guide) => {
    const upcoming = db.departures
      .filter((d) => d.guideId === g.id && d.startDate >= now)
      .slice(0, 3)
      .map((d) => ({
        departureId: d.id,
        tourTitle: tourTitle(db, d.tourId),
        startDate: d.startDate,
      }));
    return {
      id: g.id,
      name: g.name,
      languages: g.languages,
      destinationName: destName(db, g.destinationId),
      rating: g.rating,
      tripsLed: g.tripsLed,
      active: g.active,
      upcomingTrips: upcoming,
    };
  });
  return {
    rows,
    filteredTotal: rows.length,
    kpis: {
      total: rows.length,
      active: rows.filter((r) => r.active).length,
      avgRating: rows.length ? rows.reduce((s, r) => s + r.rating, 0) / rows.length : 0,
    },
  };
}

export function listAdminAgents(db: MockDatabase): AdminAgentList {
  const rows: AdminAgentRow[] = db.agents.map((a: Agent) => ({
    id: a.id,
    name: a.name,
    company: a.company,
    commissionPercent: a.commissionPercent,
    bookingsCount: a.bookingsCount,
    payoutPendingCents: a.payoutPendingCents,
    active: a.active,
  }));
  return {
    rows,
    filteredTotal: rows.length,
    kpis: {
      total: rows.length,
      active: rows.filter((r) => r.active).length,
      payoutPendingCents: rows.reduce((s, r) => s + r.payoutPendingCents, 0),
    },
  };
}

/* -------------------------------------------------------------- marketing */

export function listAdminPromotions(db: MockDatabase): AdminPromotionList {
  const rows: AdminPromotionRow[] = db.coupons.map((c: Coupon) => ({
    id: c.id,
    code: c.code,
    kind: c.kind,
    value: c.value,
    minSpendCents: c.minSpendCents,
    redemptions: c.redemptions,
    maxRedemptions: c.maxRedemptions,
    featured: c.featured,
    active: c.active,
    endsAt: c.endsAt,
    description: c.description.en,
  }));
  return {
    rows,
    filteredTotal: rows.length,
    kpis: {
      total: rows.length,
      active: rows.filter((r) => r.active).length,
      featured: rows.filter((r) => r.featured).length,
    },
  };
}

export function listAdminGiftCards(db: MockDatabase): AdminGiftCardList {
  const rows: AdminGiftCardRow[] = db.giftCards.map((g: GiftCard) => ({
    id: g.id,
    code: g.code,
    recipientName: g.recipientName,
    initialCents: g.initialCents,
    balanceCents: g.balanceCents,
    design: g.design,
    status: g.status,
    createdAt: g.createdAt,
  }));
  return {
    rows,
    filteredTotal: rows.length,
    kpis: {
      total: rows.length,
      active: rows.filter((r) => r.status === "active").length,
      outstandingCents: rows.reduce((s, r) => s + r.balanceCents, 0),
    },
  };
}

export function listAdminReferrals(db: MockDatabase): AdminReferralList {
  const rows: AdminReferralRow[] = db.customers.slice(0, 20).map((c, i) => {
    const invited = 2 + ((i * 3) % 9);
    const booked = Math.max(0, invited - (i % 4));
    return {
      id: `ref-${c.id}`,
      referrerName: `${c.firstName} ${c.lastName}`,
      code: `KRN-${c.id.slice(-6).toUpperCase()}`,
      friendsInvited: invited,
      friendsBooked: booked,
      rewardPoints: booked * 500,
    };
  });
  return {
    rows,
    filteredTotal: rows.length,
    kpis: {
      total: rows.length,
      booked: rows.reduce((s, r) => s + r.friendsBooked, 0),
      points: rows.reduce((s, r) => s + r.rewardPoints, 0),
    },
  };
}

export function listAdminBanners(db: MockDatabase): AdminBannerList {
  const now = new Date();
  const iso = (offsetDays: number) =>
    new Date(now.getTime() + offsetDays * 86_400_000).toISOString();
  const rows: AdminBannerRow[] = [
    {
      id: "ban-1",
      placement: "announcement",
      title: "Spring departures are open — early-bird savings up to 20%",
      active: true,
      startsAt: iso(-14),
      endsAt: iso(30),
    },
    {
      id: "ban-2",
      placement: "home-hero",
      title: "Signature journeys 2027",
      active: true,
      startsAt: iso(-7),
      endsAt: iso(60),
    },
    {
      id: "ban-3",
      placement: "deal-tile",
      title: "Kyoto before the crowds",
      active: true,
      startsAt: iso(-3),
      endsAt: iso(45),
    },
    {
      id: "ban-4",
      placement: "deal-tile",
      title: "Persia by rail — new route",
      active: false,
      startsAt: iso(10),
      endsAt: iso(70),
    },
  ];
  const activeCoupons = db.coupons.filter((c) => c.featured).length;
  for (let i = 0; i < activeCoupons; i += 1) {
    rows.push({
      id: `ban-cpn-${i}`,
      placement: "deal-tile",
      title: db.coupons[i].description.en,
      active: db.coupons[i].active,
      startsAt: db.coupons[i].startsAt,
      endsAt: db.coupons[i].endsAt,
    });
  }
  return { rows, filteredTotal: rows.length };
}

/* ------------------------------------------------------------------ finance */

export function listAdminPayouts(db: MockDatabase): AdminPayoutList {
  const rows: AdminPayoutRow[] = db.suppliers.slice(0, 18).map((s, i) => {
    const amountCents = 150_000 + ((i * 37_000) % 600_000);
    const status: AdminPayoutRow["status"] = i % 3 === 0 ? "paid" : i % 3 === 1 ? "sent" : "scheduled";
    return {
      id: `payout-${i + 1}`,
      supplierName: s.name,
      period: ["2026-11", "2026-12"][i % 2],
      amountCents,
      status,
      dueDate: `2026-12-${String(10 + (i % 15)).padStart(2, "0")}`,
    };
  });
  return {
    rows,
    filteredTotal: rows.length,
    kpis: {
      total: rows.length,
      scheduled: rows.filter((r) => r.status === "scheduled").length,
      paidCents: rows.filter((r) => r.status === "paid").reduce((s, r) => s + r.amountCents, 0),
    },
  };
}

export function adminFinanceReport(db: MockDatabase): AdminFinanceReport {
  const byTourMap = new Map<string, { revenueCents: number; costCents: number }>();
  for (const b of db.bookings) {
    if (b.status === "cancelled") continue;
    const entry = byTourMap.get(b.tourId) ?? { revenueCents: 0, costCents: 0 };
    entry.revenueCents += b.totalCents;
    entry.costCents += Math.round(b.totalCents * 0.62);
    byTourMap.set(b.tourId, entry);
  }
  const byTour = Array.from(byTourMap.entries())
    .map(([tourId, v]) => ({
      tourId,
      title: tourTitle(db, tourId),
      revenueCents: v.revenueCents,
      costCents: v.costCents,
      marginCents: v.revenueCents - v.costCents,
    }))
    .sort((a, b) => b.revenueCents - a.revenueCents);

  const byMonthMap = new Map<string, { revenueCents: number; costCents: number }>();
  for (const b of db.bookings) {
    if (b.status === "cancelled") continue;
    const month = b.createdAt.slice(0, 7);
    const entry = byMonthMap.get(month) ?? { revenueCents: 0, costCents: 0 };
    entry.revenueCents += b.totalCents;
    entry.costCents += Math.round(b.totalCents * 0.62);
    byMonthMap.set(month, entry);
  }
  const byMonth = Array.from(byMonthMap.entries())
    .map(([month, v]) => ({ month, ...v }))
    .sort((a, b) => a.month.localeCompare(b.month));

  const totals = byTour.reduce(
    (acc, row) => ({
      revenueCents: acc.revenueCents + row.revenueCents,
      costCents: acc.costCents + row.costCents,
      marginCents: acc.marginCents + row.marginCents,
    }),
    { revenueCents: 0, costCents: 0, marginCents: 0 },
  );
  return { byTour, byMonth, totals };
}

/* ------------------------------------------------------------------ content */

export function listAdminJournal(db: MockDatabase): AdminJournalList {
  const rows: AdminJournalRow[] = db.journal.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title.en,
    category: p.category,
    authorName: nameOf(db, p.authorId) ?? p.authorId,
    readMinutes: p.readMinutes,
    featured: p.featured,
    publishedAt: p.publishedAt,
  }));
  return {
    rows,
    filteredTotal: rows.length,
    kpis: {
      total: rows.length,
      featured: rows.filter((r) => r.featured).length,
      categories: new Set(rows.map((r) => r.category)).size,
    },
  };
}

export function adminJournalDetail(db: MockDatabase, id: string): AdminJournalDetail | null {
  const p = db.journal.find((x) => x.id === id || x.slug === id);
  if (!p) return null;
  return {
    post: {
      id: p.id,
      slug: p.slug,
      title: p.title.en,
      excerpt: p.excerpt.en,
      category: p.category,
      authorId: p.authorId,
      readMinutes: p.readMinutes,
      featured: p.featured,
      publishedAt: p.publishedAt,
    },
  };
}

export function listAdminPages(db: MockDatabase): AdminContentList {
  const extra: AdminPageRow[] = [
    { id: "page-about", title: "About us", slug: "about", updatedAt: db.journal[0]?.publishedAt ?? new Date().toISOString() },
    { id: "page-contact", title: "Contact", slug: "contact", updatedAt: db.journal[1]?.publishedAt ?? new Date().toISOString() },
    { id: "page-terms", title: "Terms of service", slug: "legal/terms", updatedAt: db.journal[2]?.publishedAt ?? new Date().toISOString() },
    { id: "page-privacy", title: "Privacy policy", slug: "legal/privacy", updatedAt: db.journal[3]?.publishedAt ?? new Date().toISOString() },
    { id: "page-booking-conditions", title: "Booking conditions", slug: "legal/booking-conditions", updatedAt: db.journal[4]?.publishedAt ?? new Date().toISOString() },
  ];
  return { rows: extra, filteredTotal: extra.length };
}

export function listAdminFaqs(db: MockDatabase): { rows: AdminFaqRow[]; filteredTotal: number } {
  const rows = db.faqs.map((f) => ({
    id: f.id,
    category: f.category,
    question: f.question.en,
    answer: f.answer.en,
    order: f.order,
  }));
  return { rows, filteredTotal: rows.length };
}

export function listAdminMedia(db: MockDatabase): { rows: AdminMediaRow[]; filteredTotal: number } {
  const rows: AdminMediaRow[] = db.journal.slice(0, 24).map((p, i) => ({
    id: `media-${i + 1}`,
    key: p.coverImage,
    kind: "image" as const,
    usedBy: p.title.en,
  }));
  return { rows, filteredTotal: rows.length };
}

/* ------------------------------------------------------------------ reports */

export function adminReportsHub(db: MockDatabase): AdminReportsHub {
  const nonCancelled = db.bookings.filter((b) => b.status !== "cancelled");
  const revenueCents = nonCancelled.reduce((s, b) => s + b.totalCents, 0);
  const travelers = nonCancelled.reduce((s, b) => s + b.adults + b.children + b.infants, 0);

  const channelMap = new Map<string, { bookings: number; revenueCents: number }>();
  for (const b of nonCancelled) {
    const entry = channelMap.get(b.channel) ?? { bookings: 0, revenueCents: 0 };
    entry.bookings += 1;
    entry.revenueCents += b.totalCents;
    channelMap.set(b.channel, entry);
  }
  const byChannel = Array.from(channelMap.entries()).map(([channel, v]) => ({ channel, ...v }));

  const monthMap = new Map<string, { bookings: number; revenueCents: number }>();
  for (const b of nonCancelled) {
    const month = b.createdAt.slice(0, 7);
    const entry = monthMap.get(month) ?? { bookings: 0, revenueCents: 0 };
    entry.bookings += 1;
    entry.revenueCents += b.totalCents;
    monthMap.set(month, entry);
  }
  const byMonth = Array.from(monthMap.entries())
    .map(([month, v]) => ({ month, ...v }))
    .sort((a, b) => a.month.localeCompare(b.month));

  const tourMap = new Map<string, { bookings: number; revenueCents: number }>();
  for (const b of nonCancelled) {
    const entry = tourMap.get(b.tourId) ?? { bookings: 0, revenueCents: 0 };
    entry.bookings += 1;
    entry.revenueCents += b.totalCents;
    tourMap.set(b.tourId, entry);
  }
  const topTours: AdminTourRow[] = Array.from(tourMap.entries())
    .map(([tourId, v]) => {
      const tour = db.tours.find((t) => t.id === tourId);
      return {
        id: tourId,
        title: tour?.title ?? { en: tourId, fa: tourId },
        bookings: v.bookings,
        revenueCents: v.revenueCents,
        rating: tour?.ratingAvg ?? 0,
        occupancyPercent: 0,
      };
    })
    .sort((a, b) => b.revenueCents - a.revenueCents)
    .slice(0, 10);

  return {
    kpis: { revenueCents, bookings: nonCancelled.length, travelers, conversionPercent: 4.2 },
    byChannel,
    byMonth,
    topTours,
  };
}

/* ----------------------------------------------------------------- settings */

const SETTINGS_SECTIONS: { key: string; title: string; description: string; fields: [string, string][] }[] = [
  { key: "general", title: "General", description: "Company, contact, addresses and licenses.", fields: [["Company name", "Karvan Journeys"], ["Support email", "hello@karvanjourneys.example"], ["Phone", "+1 (555) 010-2200"], ["Head office", "Lisbon, Portugal"], ["License", "RNAVT 9821"]] },
  { key: "branding", title: "Branding", description: "Logo, theme preset and colours.", fields: [["Theme preset", "Saffron & Indigo"], ["Primary", "#B45309"], ["Accent", "#1D4ED8"], ["Logo", "karvan-mark.svg"]] },
  { key: "localization", title: "Localization", description: "Languages, currencies, timezone and calendars.", fields: [["Languages", "English, فارسی"], ["Currencies", "USD, EUR, GBP, IRR"], ["Timezone", "UTC"], ["Date format", "Gregorian / Jalali"]] },
  { key: "booking-rules", title: "Booking rules", description: "Deposits, hold timer, cancellation tiers and age bands.", fields: [["Deposit", "20%"], ["Balance due", "45 days before departure"], ["Hold timer", "30 minutes"], ["Child age", "2–11"], ["Infant age", "0–1"]] },
  { key: "payments", title: "Payments", description: "Gateways and connect states.", fields: [["Cards", "Connected (mock)"], ["PayPal", "Connected (mock)"], ["Bank transfer", "Connected (mock)"], ["Crypto (USDT)", "Not connected"]] },
  { key: "taxes", title: "Taxes", description: "Tax rates and rules.", fields: [["Default VAT", "0%"], ["Tour operator margin scheme", "Enabled"], ["Tax ID", "PT 509 221 880"]] },
  { key: "notifications", title: "Notifications", description: "Email, SMS and in-app events.", fields: [["Booking confirmed", "Email + in-app"], ["Balance due", "Email 7 days before"], ["Refund approved", "Email"], ["Weekly digest", "Mondays 09:00"]] },
  { key: "email-templates", title: "Email templates", description: "Transactional email templates.", fields: [["Booking confirmation", "template-booking-confirm"], ["Payment receipt", "template-receipt"], ["Refund notice", "template-refund"], ["Proposal", "template-proposal"]] },
  { key: "team", title: "Team", description: "Members and invites.", fields: [["Members", "5"], ["Pending invites", "1"], ["Owner", "Daniel Rezaei"]] },
  { key: "roles", title: "Roles", description: "Permissions matrix.", fields: [["Roles", "admin, manager, sales-agent, operations, support, finance, content-editor"], ["Matrix", "7 roles × resources"], ["Custom roles", "0"]] },
  { key: "integrations", title: "Integrations", description: "Calendar, accounting, messaging and analytics.", fields: [["Google Calendar", "Connected (mock)"], ["Xero", "Not connected"], ["WhatsApp Business", "Connected (mock)"], ["Plausible Analytics", "Connected (mock)"]] },
  { key: "api", title: "API", description: "API keys, webhooks and logs.", fields: [["Live keys", "1"], ["Webhooks", "3"], ["Last delivery", "200 OK — 12 min ago"]] },
  { key: "audit-log", title: "Audit log", description: "Recent admin and system events.", fields: [["Events", "200"], ["Oldest", "200 days ago"], ["Retention", "12 months"]] },
  { key: "billing", title: "Billing", description: "Plan, usage and invoices.", fields: [["Plan", "Ops Cloud"], ["Seats", "5 / 10"], ["Next invoice", "2027-01-01"], ["Status", "Active"]] },
  { key: "profile", title: "Profile", description: "Your account details.", fields: [["Name", "Daniel Rezaei"], ["Email", "daniel@karvanjourneys.example"], ["Role", "Admin"]] },
  { key: "security", title: "Security", description: "Password, two-factor and sessions.", fields: [["Two-factor", "Enabled"], ["Password changed", "42 days ago"], ["Active sessions", "2"]] },
];

export function adminSettingsSection(
  key: string,
  saved?: { label: string; value: string }[],
): AdminSettingsSection | null {
  const section = SETTINGS_SECTIONS.find((s) => s.key === key);
  if (!section) return null;
  const savedMap = new Map((saved ?? []).map((field) => [field.label, field.value]));
  return {
    key: section.key,
    title: section.title,
    description: section.description,
    fields: section.fields.map(([label, value]) => ({ label, value: savedMap.get(label) ?? value })),
  };
}

export function adminSettingsKeys(): string[] {
  return SETTINGS_SECTIONS.map((s) => s.key);
}
