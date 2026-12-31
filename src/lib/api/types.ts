/**
 * The service layer contract (brief §0.1). Every screen reads and writes through
 * an adapter implementing this interface; swapping mock → HTTP means replacing
 * the adapter in `src/lib/api/client.ts`, never rewriting a component.
 */
import type {
  Booking,
  Customer,
  Destination,
  Departure,
  Extra,
  GiftCard,
  Guide,
  HelpArticle,
  Invoice,
  JournalPost,
  Lead,
  Notification,
  Refund,
  Review,
  Stay,
  Tour,
  Traveler,
} from "@/lib/schemas";
import type {
  AdminBookingCalendar,
  AdminBookingCreateInput,
  AdminBookingDetail,
  AdminBookingFilters,
  AdminBookingList,
  AdminBookingOptions,
  AdminBookingPatch,
  AdminBookingRow,
  AdminDashboard,
  AdminDepartureCalendar,
  AdminDepartureDetail,
  AdminDepartureFilters,
  AdminDepartureList,
  AdminDepartureOptions,
  AdminDeparturePatch,
  AdminDepartureCreateInput,
  AdminRange,
  AdminSearchResult,
  AdminSearchScope,
  AdminTourCreateInput,
  AdminTourDetail,
  AdminTourFilters,
  AdminTourList,
  AdminTourPatch,
  AdminDestinationList,
  AdminDestinationDetail,
  AdminDestinationInput,
  AdminExtraList,
  AdminExtraInput,
  AdminStayList,
  AdminStayInput,
  AdminCustomerCreateInput,
  AdminCustomerPatch,
  AdminSettingsField,
  AdminCustomerList,
  AdminCustomerDetail,
  AdminCustomerSegments,
  AdminPaymentList,
  AdminRefundList,
  AdminInvoiceList,
  AdminInvoiceDetail,
  AdminInvoiceCreateInput,
  AdminInvoiceStatus,
  AdminLeadList,
  AdminLeadDetail,
  AdminReviewList,
  AdminReviewStatus,
  AdminSupportList,
  AdminSupportDetail,
  AdminSupplierList,
  AdminSupplierDetail,
  AdminGuideList,
  AdminAgentList,
  AdminPromotionList,
  AdminPromotionCreateInput,
  AdminGiftCardList,
  AdminGiftCardCreateInput,
  AdminGiftCardPatch,
  AdminGiftCardRow,
  AdminReferralList,
  AdminReferralRow,
  AdminBannerList,
  AdminBannerCreateInput,
  AdminBannerPatch,
  AdminBannerRow,
  AdminPayoutList,
  AdminPayoutPatch,
  AdminPayoutRow,
  AdminFinanceReport,
  AdminJournalList,
  AdminJournalDetail,
  AdminContentList,
  AdminFaqRow,
  AdminMediaRow,
  AdminReportsHub,
  AdminSettingsSection,
} from "@/lib/schemas/admin";
import type {
  AccountDocument,
  AccountPreferences,
  AccountProfile,
  AccountSecurity,
  AccountTransaction,
  MessageAttachment,
  MessageThread,
  NewDocumentInput,
  NewReviewInput,
  NewSavedCardInput,
  NotificationPreference,
  Referral,
  RewardEntry,
  SavedCard,
  WishlistCollection,
  WishlistItem,
} from "@/lib/schemas/account";

export interface TourFilter {
  destinationId?: string;
  style?: Tour["style"];
  groupType?: Tour["groupType"];
  signature?: boolean;
  minPriceCents?: number;
  maxPriceCents?: number;
  minDays?: number;
  maxDays?: number;
  minRating?: number;
  search?: string;
  sort?: "recommended" | "price-asc" | "price-desc" | "rating" | "duration" | "soonest";
  page?: number;
  pageSize?: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface KarvanApi {
  tours: {
    list(filter?: TourFilter): Promise<Paginated<Tour>>;
    bySlug(slug: string): Promise<Tour | null>;
    byId(id: string): Promise<Tour | null>;
    departures(tourId: string): Promise<Departure[]>;
    similar(tourId: string, limit?: number): Promise<Tour[]>;
  };
  destinations: {
    list(): Promise<Destination[]>;
    bySlug(slug: string): Promise<Destination | null>;
    tours(destinationId: string): Promise<Tour[]>;
  };
  stays: {
    list(destinationId?: string): Promise<Stay[]>;
  };
  extras: {
    list(): Promise<Extra[]>;
  };
  reviews: {
    forTour(tourId: string, limit?: number): Promise<Review[]>;
    mine(customerId: string): Promise<Review[]>;
    create(customerId: string, input: NewReviewInput): Promise<Review>;
    update(
      id: string,
      patch: {
        rating: number;
        categories: Review["categories"];
        title: string;
        body: string;
      },
    ): Promise<Review>;
    remove(id: string): Promise<void>;
  };
  journal: {
    list(limit?: number): Promise<JournalPost[]>;
    bySlug(slug: string): Promise<JournalPost | null>;
  };
  help: {
    list(): Promise<HelpArticle[]>;
  };
  /** Slim search index for the command palette (no bodies, no itineraries). */
  search: {
    index(): Promise<{
      destinations: { id: string; slug: string; name: { en: string; fa: string }; country: { en: string; fa: string } }[];
      tours: { id: string; slug: string; title: { en: string; fa: string }; durationDays: number }[];
      help: { slug: string; category: string; title: { en: string; fa: string } }[];
    }>;
  };
  announcement: {
    current(): Promise<{ endsAt: string } | null>;
  };
  bookings: {
    list(customerId?: string): Promise<Booking[]>;
    byRef(ref: string): Promise<Booking | null>;
    create(input: NewBookingInput): Promise<Booking>;
    payBalance(bookingId: string, amountCents: number): Promise<Booking>;
    cancel(bookingId: string, input?: { reason?: string }): Promise<Booking>;
    changeDeparture(bookingId: string, departureId: string): Promise<Booking>;
  };
  customers: {
    byId(id: string): Promise<Customer | null>;
    travelers(customerId: string): Promise<Traveler[]>;
  };
  /* ------------------------------------------------------- traveler area */
  wishlist: {
    collections(customerId: string): Promise<WishlistCollection[]>;
    items(customerId: string): Promise<WishlistItem[]>;
    createCollection(
      customerId: string,
      input: { name: string; description?: string },
    ): Promise<WishlistCollection>;
    updateCollection(
      id: string,
      patch: { name?: string; description?: string; shared?: boolean },
    ): Promise<WishlistCollection>;
    deleteCollection(id: string): Promise<void>;
    addItem(
      customerId: string,
      input: { collectionId: string; tourId: string; note?: string; priceDropAlert?: boolean },
    ): Promise<WishlistItem>;
    updateItem(
      id: string,
      patch: { note?: string; priceDropAlert?: boolean; collectionId?: string },
    ): Promise<WishlistItem>;
    removeItem(id: string): Promise<void>;
  };
  accountPayments: {
    cards(customerId: string): Promise<SavedCard[]>;
    addCard(customerId: string, input: NewSavedCardInput): Promise<SavedCard>;
    removeCard(id: string): Promise<void>;
    setDefaultCard(customerId: string, id: string): Promise<SavedCard[]>;
    transactions(customerId: string): Promise<AccountTransaction[]>;
    invoices(customerId: string): Promise<Invoice[]>;
    refunds(customerId: string): Promise<Refund[]>;
    giftCards(customerId: string): Promise<GiftCard[]>;
  };
  rewards: {
    entries(customerId: string): Promise<RewardEntry[]>;
    referral(customerId: string): Promise<Referral>;
    redeem(customerId: string, points: number, rewardId: string): Promise<RewardEntry>;
  };
  accountTravelers: {
    list(customerId: string): Promise<Traveler[]>;
    save(customerId: string, input: Traveler): Promise<Traveler>;
    remove(id: string): Promise<void>;
  };
  documents: {
    list(customerId: string): Promise<AccountDocument[]>;
    add(customerId: string, input: NewDocumentInput): Promise<AccountDocument>;
    remove(id: string): Promise<void>;
  };
  messages: {
    threads(customerId: string): Promise<MessageThread[]>;
    send(
      threadId: string,
      body: string,
      attachments?: MessageAttachment[],
    ): Promise<MessageThread>;
    markRead(threadId: string): Promise<MessageThread>;
    rate(threadId: string, rating: number): Promise<MessageThread>;
  };
  notifications: {
    list(customerId: string): Promise<Notification[]>;
    markRead(id: string): Promise<Notification>;
    markAllRead(customerId: string): Promise<Notification[]>;
    prefs(customerId: string): Promise<NotificationPreference>;
    savePrefs(
      customerId: string,
      prefs: NotificationPreference,
    ): Promise<NotificationPreference>;
  };
  settings: {
    profile(customerId: string): Promise<AccountProfile>;
    saveProfile(customerId: string, patch: Partial<AccountProfile>): Promise<AccountProfile>;
    preferences(customerId: string): Promise<AccountPreferences>;
    savePreferences(
      customerId: string,
      patch: Partial<AccountPreferences>,
    ): Promise<AccountPreferences>;
    security(customerId: string): Promise<AccountSecurity>;
    saveSecurity(customerId: string, patch: Partial<AccountSecurity>): Promise<AccountSecurity>;
    deleteAccount(customerId: string): Promise<void>;
  };
  guides: {
    list(): Promise<Guide[]>;
  };
  leads: {
    list(): Promise<Lead[]>;
    create(input: NewLeadInput): Promise<Lead>;
  };
  /* ------------------------------------------------------------ ops console */
  admin: {
    dashboard(range?: AdminRange): Promise<AdminDashboard>;
    search(
      query: string,
      scope?: AdminSearchScope,
      limit?: number,
    ): Promise<AdminSearchResult[]>;
    bookings: {
      list(filters?: AdminBookingFilters): Promise<AdminBookingList>;
      byRef(ref: string): Promise<AdminBookingDetail | null>;
      options(): Promise<AdminBookingOptions>;
      calendar(): Promise<AdminBookingCalendar>;
      create(input: AdminBookingCreateInput): Promise<AdminBookingRow>;
      update(ref: string, patch: AdminBookingPatch): Promise<AdminBookingRow>;
    };
    departures: {
      list(filters?: AdminDepartureFilters): Promise<AdminDepartureList>;
      byId(id: string): Promise<AdminDepartureDetail | null>;
      calendar(): Promise<AdminDepartureCalendar>;
      options(): Promise<AdminDepartureOptions>;
      create(input: AdminDepartureCreateInput): Promise<Departure>;
      update(id: string, patch: AdminDeparturePatch): Promise<Departure>;
    };
    tours: {
      list(filters?: AdminTourFilters): Promise<AdminTourList>;
      byId(id: string): Promise<AdminTourDetail | null>;
      create(input: AdminTourCreateInput): Promise<Tour>;
      update(id: string, patch: AdminTourPatch): Promise<Tour>;
      duplicate(id: string): Promise<Tour>;
      archive(id: string): Promise<void>;
    };
    destinations: {
      list(): Promise<AdminDestinationList>;
      byId(id: string): Promise<AdminDestinationDetail | null>;
      create(input: AdminDestinationInput): Promise<Destination>;
      update(id: string, input: AdminDestinationInput): Promise<Destination>;
    };
    extras: {
      list(): Promise<AdminExtraList>;
      create(input: AdminExtraInput): Promise<Extra>;
      update(id: string, input: AdminExtraInput): Promise<Extra>;
    };
    stays: {
      list(): Promise<AdminStayList>;
      create(input: AdminStayInput): Promise<Stay>;
      update(id: string, input: AdminStayInput): Promise<Stay>;
    };
    customers: {
      list(): Promise<AdminCustomerList>;
      byId(id: string): Promise<AdminCustomerDetail | null>;
      segments(): Promise<AdminCustomerSegments>;
      create(input: AdminCustomerCreateInput): Promise<Customer>;
      update(id: string, patch: AdminCustomerPatch): Promise<Customer>;
    };
    payments: {
      list(): Promise<AdminPaymentList>;
    };
    refunds: {
      list(): Promise<AdminRefundList>;
    };
    invoices: {
      list(): Promise<AdminInvoiceList>;
      byId(id: string): Promise<AdminInvoiceDetail | null>;
      create(input: AdminInvoiceCreateInput): Promise<Invoice>;
      update(id: string, patch: { status: AdminInvoiceStatus }): Promise<Invoice>;
    };
    leads: {
      list(): Promise<AdminLeadList>;
      byId(id: string): Promise<AdminLeadDetail | null>;
    };
    reviews: {
      list(): Promise<AdminReviewList>;
      moderate(id: string, status: AdminReviewStatus): Promise<boolean>;
      reply(id: string, reply: string): Promise<boolean>;
      feature(id: string, featured: boolean): Promise<boolean>;
    };
    support: {
      list(): Promise<AdminSupportList>;
      byId(id: string): Promise<AdminSupportDetail | null>;
      reply(id: string, body: string): Promise<boolean>;
    };
    suppliers: {
      list(): Promise<AdminSupplierList>;
      byId(id: string): Promise<AdminSupplierDetail | null>;
    };
    guides: {
      list(): Promise<AdminGuideList>;
    };
    agents: {
      list(): Promise<AdminAgentList>;
    };
    promotions: {
      list(): Promise<AdminPromotionList>;
      create(input: AdminPromotionCreateInput): Promise<void>;
    };
    giftCards: {
      list(): Promise<AdminGiftCardList>;
      create(input: AdminGiftCardCreateInput): Promise<GiftCard>;
      update(id: string, patch: AdminGiftCardPatch): Promise<AdminGiftCardRow>;
    };
    referrals: {
      list(): Promise<AdminReferralList>;
      create(input: {
        referrerName: string;
        code: string;
        friendsInvited: number;
        friendsBooked: number;
        rewardPoints: number;
      }): Promise<AdminReferralRow>;
    };
    banners: {
      list(): Promise<AdminBannerList>;
      create(input: AdminBannerCreateInput): Promise<AdminBannerRow>;
      update(id: string, patch: AdminBannerPatch): Promise<AdminBannerRow>;
    };
    payouts: {
      list(): Promise<AdminPayoutList>;
      update(id: string, patch: AdminPayoutPatch): Promise<AdminPayoutRow>;
    };
    financeReports: {
      report(): Promise<AdminFinanceReport>;
    };
    content: {
      journal(): Promise<AdminJournalList>;
      journalPost(id: string): Promise<AdminJournalDetail | null>;
      pages(): Promise<AdminContentList>;
      faqs(): Promise<{ rows: AdminFaqRow[]; filteredTotal: number }>;
      media(): Promise<{ rows: AdminMediaRow[]; filteredTotal: number }>;
    };
    reports: {
      hub(): Promise<AdminReportsHub>;
    };
    settings: {
      section(key: string): Promise<AdminSettingsSection | null>;
      update(key: string, fields: AdminSettingsField[]): Promise<AdminSettingsSection | null>;
    };
  };
  /** Demo-only: wipes localStorage mutations and returns to the seed. */
  resetDemoData(): Promise<void>;
}

export interface NewBookingInput {
  tourId: string;
  departureId: string | null;
  customerId: string;
  adults: number;
  children: number;
  infants: number;
  totalCents: number;
  couponCode?: string | null;
  /**
   * Phase 5: a checkout that takes a deposit is `deposit-paid` from the first
   * second, a full payment is `fully-paid`. Defaults to `pending` so older
   * callers keep their behaviour.
   */
  status?: Booking["status"];
  /** Only the amount actually charged now (deposit or full). */
  paidCents?: number;
  paymentMethod?: Booking["paymentMethod"];
  extraIds?: string[];
}

export interface NewLeadInput {
  name: string;
  email: string;
  destination: string;
  travelers: number;
  budgetCents: number;
  message?: string;
}
