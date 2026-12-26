/**
 * Traveler area ("My Karvan") schemas — Phase 6.
 *
 * Kept in a separate file from the core `index.ts` so the account area can grow
 * without re-ordering the eager `z.object` declarations in the main file (L-039).
 */
import { z } from "zod";
import { localizedSchema, paymentMethodSchema } from "./index";

/* --------------------------------------------------------------- wishlist */

export const wishlistCollectionSchema = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  coverImages: z.array(z.string()),
  shared: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type WishlistCollection = z.infer<typeof wishlistCollectionSchema>;

export const wishlistItemSchema = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  collectionId: z.string().min(1),
  tourId: z.string().min(1),
  note: z.string(),
  priceDropAlert: z.boolean(),
  /** Price per adult when the item was saved, USD minor units. */
  priceAtAddCents: z.number().int().min(0),
  addedAt: z.string().datetime(),
});
export type WishlistItem = z.infer<typeof wishlistItemSchema>;

/* ---------------------------------------------------------------- payments */

export const cardBrandSchema = z.enum(["visa", "mastercard", "amex"]);
export type CardBrand = z.infer<typeof cardBrandSchema>;

export const savedCardSchema = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  brand: cardBrandSchema,
  last4: z.string().length(4),
  holder: z.string().min(1),
  expiryMonth: z.number().int().min(1).max(12),
  expiryYear: z.number().int().min(2024).max(2100),
  isDefault: z.boolean(),
});
export type SavedCard = z.infer<typeof savedCardSchema>;

export const accountTransactionSchema = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  label: localizedSchema,
  reference: z.string(),
  amountCents: z.number().int(),
  currency: z.string().length(3),
  method: paymentMethodSchema,
  status: z.enum(["succeeded", "pending", "refunded", "failed"]),
  kind: z.enum(["payment", "refund", "gift-card"]),
  createdAt: z.string().datetime(),
});
export type AccountTransaction = z.infer<typeof accountTransactionSchema>;

/* ----------------------------------------------------------------- rewards */

export const rewardEntrySchema = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  points: z.number().int(),
  reason: localizedSchema,
  kind: z.enum(["earn", "redeem"]),
  createdAt: z.string().datetime(),
});
export type RewardEntry = z.infer<typeof rewardEntrySchema>;

export const referralFriendSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.enum(["invited", "signed-up", "booked"]),
  rewardPoints: z.number().int().min(0),
  invitedAt: z.string().datetime(),
});
export type ReferralFriend = z.infer<typeof referralFriendSchema>;

export const referralSchema = z.object({
  code: z.string().min(1),
  friends: z.array(referralFriendSchema),
});
export type Referral = z.infer<typeof referralSchema>;

/* ------------------------------------------------------- travelers/docs */

export const accountDocumentSchema = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  travelerId: z.string().nullable(),
  kind: z.enum(["passport", "visa", "vaccination", "insurance", "ticket", "voucher"]),
  title: z.string().min(1),
  fileName: z.string().min(1),
  expiresAt: z.string().nullable(),
  uploadedAt: z.string().datetime(),
  offlineReady: z.boolean(),
});
export type AccountDocument = z.infer<typeof accountDocumentSchema>;

/* ---------------------------------------------------------------- messages */

export const messageAttachmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  sizeKb: z.number().int().min(0),
});
export type MessageAttachment = z.infer<typeof messageAttachmentSchema>;

export const threadMessageSchema = z.object({
  id: z.string(),
  author: z.enum(["customer", "coordinator"]),
  body: z.string(),
  attachments: z.array(messageAttachmentSchema),
  createdAt: z.string().datetime(),
});
export type ThreadMessage = z.infer<typeof threadMessageSchema>;

export const messageThreadSchema = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  slug: z.string().min(1),
  subject: z.string().min(1),
  bookingId: z.string().nullable(),
  coordinatorName: z.string(),
  status: z.enum(["open", "resolved"]),
  unread: z.boolean(),
  satisfactionRating: z.number().int().min(1).max(5).nullable(),
  messages: z.array(threadMessageSchema),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type MessageThread = z.infer<typeof messageThreadSchema>;

/* ----------------------------------------------------------- notifications */

export const notificationCategorySchema = z.enum([
  "booking",
  "payment",
  "deal",
  "tips",
  "newsletter",
  "security",
]);
export type NotificationCategory = z.infer<typeof notificationCategorySchema>;

export const notificationChannelSchema = z.enum(["email", "sms", "whatsapp", "push"]);
export type NotificationChannel = z.infer<typeof notificationChannelSchema>;

export const NOTIFICATION_CATEGORIES = notificationCategorySchema.options;
export const NOTIFICATION_CHANNELS = notificationChannelSchema.options;

export const notificationPreferenceSchema = z.object({
  customerId: z.string().min(1),
  matrix: z.record(notificationCategorySchema, z.record(notificationChannelSchema, z.boolean())),
  quietHoursEnabled: z.boolean(),
  quietStart: z.string().regex(/^\d{2}:\d{2}$/u),
  quietEnd: z.string().regex(/^\d{2}:\d{2}$/u),
});
export type NotificationPreference = z.infer<typeof notificationPreferenceSchema>;

/* ---------------------------------------------------------------- settings */

export const accountProfileSchema = z.object({
  customerId: z.string(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string(),
  country: z.string().length(2),
  airport: z.string().regex(/^[A-Z]{3}$/u),
  bio: z.string(),
  avatar: z.string().nullable(),
});
export type AccountProfile = z.infer<typeof accountProfileSchema>;

export const accountPreferencesSchema = z.object({
  customerId: z.string(),
  language: z.enum(["en", "fa"]),
  currency: z.enum(["USD", "EUR", "GBP", "AED", "TRY", "IRT"]),
  calendar: z.enum(["gregory", "persian"]),
  units: z.enum(["metric", "imperial"]),
  interests: z.array(z.string()),
  dietary: z.string(),
  seat: z.enum(["window", "aisle", "no-preference"]),
  room: z.enum(["double", "twin", "single"]),
  marketing: z.boolean(),
});
export type AccountPreferences = z.infer<typeof accountPreferencesSchema>;

export const accountSessionSchema = z.object({
  id: z.string(),
  device: z.string(),
  location: z.string(),
  lastActiveAt: z.string().datetime(),
  current: z.boolean(),
});
export const loginEventSchema = z.object({
  id: z.string(),
  device: z.string(),
  location: z.string(),
  at: z.string().datetime(),
  success: z.boolean(),
});
export const accountSecuritySchema = z.object({
  customerId: z.string(),
  twoFactorEnabled: z.boolean(),
  sessions: z.array(accountSessionSchema),
  loginHistory: z.array(loginEventSchema),
});
export type AccountSecurity = z.infer<typeof accountSecuritySchema>;

/* ------------------------------------------------------------------ input */

export interface NewSavedCardInput {
  holder: string;
  /** The form only sends the last four digits — the mock never stores a full PAN. */
  last4: string;
  brand: CardBrand;
  expiryMonth: number;
  expiryYear: number;
}

export interface NewReviewInput {
  bookingId: string | null;
  tourId: string;
  rating: number;
  categories: { guide: number; accommodation: number; value: number; itinerary: number };
  title: string;
  body: string;
  photos: string[];
  travelerType: "solo" | "couple" | "family" | "friends";
  anonymous: boolean;
}

export interface NewDocumentInput {
  travelerId: string | null;
  kind: AccountDocument["kind"];
  title: string;
  fileName: string;
  expiresAt: string | null;
}
