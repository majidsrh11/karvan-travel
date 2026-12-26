/**
 * The checkout step machine (brief §8.15). Four steps live in the query string
 * (`?step=travelers|extras|payment|review`) so a reload, a back button or a
 * shared link lands on the same step instead of resetting the form.
 *
 * Pure functions only: the client component owns the draft, this module owns the
 * order of the steps and what makes a step complete.
 */
import { z } from "zod";

export const CHECKOUT_STEPS = ["travelers", "extras", "payment", "review"] as const;
export type CheckoutStep = (typeof CHECKOUT_STEPS)[number];

export function isCheckoutStep(value: unknown): value is CheckoutStep {
  return typeof value === "string" && (CHECKOUT_STEPS as readonly string[]).includes(value);
}

/** Parses `?step=`; anything unknown falls back to the first step. */
export function parseStep(value: string | string[] | undefined): CheckoutStep {
  const raw = Array.isArray(value) ? value[0] : value;
  return isCheckoutStep(raw) ? raw : "travelers";
}

export function stepIndex(step: CheckoutStep): number {
  return CHECKOUT_STEPS.indexOf(step);
}

export function nextStep(step: CheckoutStep): CheckoutStep {
  return CHECKOUT_STEPS[Math.min(CHECKOUT_STEPS.length - 1, stepIndex(step) + 1)];
}

export function previousStep(step: CheckoutStep): CheckoutStep {
  return CHECKOUT_STEPS[Math.max(0, stepIndex(step) - 1)];
}

/* ------------------------------------------------------------ traveller form */

/**
 * One traveller as the form holds it. Passport number is never stored in full
 * (the seeded `Traveler` schema keeps the last four), so the field is validated
 * for shape and then trimmed by the caller.
 */
export const travelerInputSchema = z.object({
  title: z.enum(["mr", "ms", "mx"]),
  firstName: z.string().trim().min(1, { message: "firstNameRequired" }).max(60),
  lastName: z.string().trim().min(1, { message: "lastNameRequired" }).max(60),
  gender: z.enum(["female", "male", "undisclosed"]),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/u, { message: "dateInvalid" }),
  nationality: z.string().length(2, { message: "nationalityRequired" }),
  passportNumber: z
    .string()
    .trim()
    .regex(/^[A-Z0-9]{6,12}$/u, { message: "passportInvalid" }),
  passportExpiry: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/u, { message: "dateInvalid" }),
  dietary: z.string().max(280).optional(),
});
export type TravelerInput = z.infer<typeof travelerInputSchema>;

export const travelersStepSchema = z.object({
  leadEmail: z.string().trim().email({ message: "emailInvalid" }),
  leadPhone: z.string().trim().min(6, { message: "phoneRequired" }).max(24),
  travelers: z.array(travelerInputSchema).min(1),
  saveToTravelers: z.boolean().optional(),
});
export type TravelersStepValues = z.infer<typeof travelersStepSchema>;

/** Payment step: which method, and the fields that method actually needs. */
export const paymentStepSchema = z
  .object({
    mode: z.enum(["deposit", "full"]),
    method: z.enum(["card", "paypal", "apple-pay", "google-pay", "bank-transfer", "usdt"]),
    cardNumber: z.string().optional(),
    cardName: z.string().optional(),
    cardExpiry: z.string().optional(),
    cardCvc: z.string().optional(),
    billingCountry: z.string().length(2, { message: "countryRequired" }),
    billingPostcode: z.string().trim().min(3, { message: "postcodeRequired" }),
    terms: z.literal(true, { message: "termsRequired" }),
  })
  .superRefine((values, ctx) => {
    if (values.method !== "card") return;
    const digits = (values.cardNumber ?? "").replace(/\s/gu, "");
    if (!/^\d{13,19}$/u.test(digits)) {
      ctx.addIssue({ code: "custom", path: ["cardNumber"], message: "cardNumberInvalid" });
    }
    if (!values.cardName || values.cardName.trim().length < 2) {
      ctx.addIssue({ code: "custom", path: ["cardName"], message: "cardNameRequired" });
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/u.test(values.cardExpiry ?? "")) {
      ctx.addIssue({ code: "custom", path: ["cardExpiry"], message: "cardExpiryInvalid" });
    }
    if (!/^\d{3,4}$/u.test(values.cardCvc ?? "")) {
      ctx.addIssue({ code: "custom", path: ["cardCvc"], message: "cardCvcInvalid" });
    }
  });
export type PaymentStepValues = z.infer<typeof paymentStepSchema>;

/** Card brand from the leading digits — shown on the live card preview. */
export function cardBrand(number: string): "visa" | "mastercard" | "amex" | "unknown" {
  const digits = number.replace(/\D/gu, "");
  if (/^4/u.test(digits)) return "visa";
  if (/^(5[1-5]|2[2-7])/u.test(digits)) return "mastercard";
  if (/^3[47]/u.test(digits)) return "amex";
  return "unknown";
}

/** Groups digits as `4242 4242 4242 4242`; a no-op for amex's 4-6-5 grouping. */
export function formatCardNumber(number: string): string {
  const digits = number.replace(/\D/gu, "").slice(0, 19);
  if (cardBrand(digits) === "amex") {
    return [digits.slice(0, 4), digits.slice(4, 10), digits.slice(10, 15)].filter(Boolean).join(" ");
  }
  return digits.replace(/(\d{4})(?=\d)/gu, "$1 ").trim();
}
