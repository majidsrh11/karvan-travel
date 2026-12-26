/**
 * Auth form contracts (brief §8.16). Every auth page validates with these, so
 * the rules live in one place and are covered by unit tests instead of being
 * re-typed into eight forms.
 *
 * Copy is **not** here: each issue carries a stable `code`, and the form maps
 * the code through next-intl. That keeps the messages bilingual without
 * duplicating a translation table per locale inside a lib file.
 */
import { z } from "zod";

/* ------------------------------------------------------------------ shared */

/**
 * Password rules shown as a checklist on `/register`. Deliberately readable and
 * boring: 10 characters, one letter, one digit. No symbol rule, because the
 * brief asks for a strength meter, not a gauntlet.
 */
export const PASSWORD_RULES = {
  minLength: 10,
  maxLength: 128,
} as const;

export type PasswordRuleId = "length" | "letter" | "digit";

/** Which of the three checklist lines a candidate password already satisfies. */
export function passwordChecks(value: string): Record<PasswordRuleId, boolean> {
  return {
    length: value.length >= PASSWORD_RULES.minLength,
    letter: /[\p{L}]/u.test(value),
    digit: /\d/.test(value),
  };
}

export type PasswordStrength = "empty" | "weak" | "fair" | "strong";

/**
 * Strength is derived, not guessed: the three rules plus length ≥ 14 or a
 * symbol. "strong" needs every rule and the extra bar.
 */
export function passwordStrength(value: string): PasswordStrength {
  if (!value) return "empty";
  const checks = passwordChecks(value);
  const score = Object.values(checks).filter(Boolean).length;
  const extra = value.length >= 14 || /[^\p{L}\d]/u.test(value);
  if (score === 3 && extra) return "strong";
  if (score >= 2) return "fair";
  return "weak";
}

const email = z
  .string()
  .trim()
  .min(1, { message: "emailRequired" })
  .email({ message: "emailInvalid" });

const password = z
  .string()
  .min(PASSWORD_RULES.minLength, { message: "passwordTooShort" })
  .max(PASSWORD_RULES.maxLength, { message: "passwordTooLong" })
  .refine((value) => /\p{L}/u.test(value), { message: "passwordNeedsLetter" })
  .refine((value) => /\d/.test(value), { message: "passwordNeedsDigit" });

/* ------------------------------------------------------------------ login */

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { message: "passwordRequired" }),
  remember: z.boolean().optional(),
});
export type LoginValues = z.infer<typeof loginSchema>;

/* --------------------------------------------------------------- register */

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { message: "nameRequired" })
      .max(80, { message: "nameTooLong" }),
    email,
    password,
    confirm: z.string(),
    country: z.string().length(2, { message: "countryRequired" }),
    marketing: z.boolean().optional(),
    terms: z.literal(true, { message: "termsRequired" }),
  })
  .refine((values) => values.password === values.confirm, {
    message: "passwordsDoNotMatch",
    path: ["confirm"],
  });
export type RegisterValues = z.infer<typeof registerSchema>;

/* --------------------------------------------- forgot / reset / magic link */

export const forgotPasswordSchema = z.object({ email });
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const magicLinkSchema = z.object({ email });
export type MagicLinkValues = z.infer<typeof magicLinkSchema>;

/**
 * The reset link carries a token. The demo accepts any token of at least 8
 * characters so the page is reachable without a mail server, but the shape is
 * still validated instead of ignored.
 */
export const resetPasswordSchema = z
  .object({
    token: z.string().min(8, { message: "tokenRequired" }),
    password,
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, {
    message: "passwordsDoNotMatch",
    path: ["confirm"],
  });
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

/* ------------------------------------------------------------ verify email */

export const verifyEmailSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/u, { message: "codeSixDigits" }),
});
export type VerifyEmailValues = z.infer<typeof verifyEmailSchema>;

/* ------------------------------------------------------------ two-factor */

/**
 * OTP rules: exactly six digits for the authenticator code, or a recovery code
 * of 10 characters (letters + digits, dashes allowed and stripped by the input
 * before it reaches this schema).
 */
export const twoFactorSchema = z.object({
  code: z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s-]/gu, "").toUpperCase())
    .refine((value) => /^\d{6}$/u.test(value) || /^[A-Z0-9]{10}$/u.test(value), {
      message: "codeInvalid",
    }),
  trustDevice: z.boolean().optional(),
});
export type TwoFactorValues = z.infer<typeof twoFactorSchema>;

/* ------------------------------------------------------------- onboarding */

export const TRAVEL_INTERESTS = [
  "culture",
  "food",
  "adventure",
  "beach",
  "wildlife",
  "wellness",
  "photography",
  "shopping",
] as const;
export type TravelInterest = (typeof TRAVEL_INTERESTS)[number];

export const PACES = ["slow", "balanced", "full"] as const;
export type Pace = (typeof PACES)[number];

export const onboardingSchema = z.object({
  interests: z
    .array(z.enum(TRAVEL_INTERESTS))
    .min(1, { message: "interestsRequired" })
    .max(4, { message: "interestsTooMany" }),
  budgetCents: z
    .number({ message: "budgetRequired" })
    .int()
    .min(50_000, { message: "budgetTooLow" })
    .max(5_000_000, { message: "budgetTooHigh" }),
  pace: z.enum(PACES),
  airport: z
    .string()
    .trim()
    .regex(/^[A-Z]{3}$/u, { message: "airportInvalid" }),
});
export type OnboardingValues = z.infer<typeof onboardingSchema>;

/* ------------------------------------------------------------------ helper */

/** First issue message for a field — what an inline error shows. */
export function fieldError(
  result: z.ZodSafeParseResult<unknown>,
  field: string,
): string | undefined {
  if (result.success) return undefined;
  const issue = result.error.issues.find((item) => item.path[0] === field);
  return issue?.message;
}

/** Flattens every issue into `{ fieldName: code }` for a form's error state. */
export function errorsByField(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

/**
 * Demo credentials from the brief. The login page shows them as a chip that
 * autofills the form; the mock auth service accepts exactly these.
 *
 * The emails are the ones already in the seed (`build-people.ts` for Sara,
 * `build-partners.ts` for Daniel) — a demo chip that autofills an address no
 * customer owns would sign the visitor in as nobody.
 */
export const DEMO_ACCOUNTS = {
  traveler: {
    email: "sara.ahmadi@example.com",
    password: "karvan-demo-2027",
    customerId: "cus-sara-ahmadi",
  },
  admin: {
    email: "daniel@karvanjourneys.example",
    password: "karvan-demo-2027",
    staffId: "staff-daniel",
  },
} as const;
