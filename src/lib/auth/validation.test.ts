import { describe, expect, it } from "vitest";
import {
  DEMO_ACCOUNTS,
  errorsByField,
  fieldError,
  forgotPasswordSchema,
  loginSchema,
  onboardingSchema,
  passwordChecks,
  passwordStrength,
  registerSchema,
  resetPasswordSchema,
  twoFactorSchema,
  verifyEmailSchema,
} from "@/lib/auth/validation";

describe("loginSchema", () => {
  it("accepts the demo traveler account", () => {
    const result = loginSchema.safeParse(DEMO_ACCOUNTS.traveler);
    expect(result.success).toBe(true);
  });

  it("rejects a malformed email with a stable code, not an English sentence", () => {
    const result = loginSchema.safeParse({ email: "not-an-email", password: "x" });
    expect(result.success).toBe(false);
    expect(fieldError(result, "email")).toBe("emailInvalid");
  });

  it("requires a password but does not apply the strength rules on login", () => {
    const result = loginSchema.safeParse({ email: "a@b.co", password: "short" });
    expect(result.success).toBe(true);
    const empty = loginSchema.safeParse({ email: "a@b.co", password: "" });
    expect(fieldError(empty, "password")).toBe("passwordRequired");
  });
});

describe("registerSchema", () => {
  const good = {
    name: "Sara Ahmadi",
    email: "sara@karvan.travel",
    password: "karvan-demo-2027",
    confirm: "karvan-demo-2027",
    country: "IR",
    terms: true as const,
  };

  it("accepts a complete registration", () => {
    expect(registerSchema.safeParse(good).success).toBe(true);
  });

  it("reports every broken field at once", () => {
    const result = registerSchema.safeParse({
      name: "S",
      email: "bad",
      password: "short",
      confirm: "different",
      country: "IRN",
      terms: false,
    });
    expect(result.success).toBe(false);
    const codes = errorsByField(result.error!);
    expect(codes.name).toBe("nameRequired");
    expect(codes.email).toBe("emailInvalid");
    expect(codes.password).toBe("passwordTooShort");
    expect(codes.country).toBe("countryRequired");
  });

  it("checks the password confirmation on the confirm field", () => {
    const result = registerSchema.safeParse({ ...good, confirm: "karvan-demo-2028" });
    expect(fieldError(result, "confirm")).toBe("passwordsDoNotMatch");
  });

  it("requires the terms box", () => {
    const result = registerSchema.safeParse({ ...good, terms: false });
    expect(fieldError(result, "terms")).toBe("termsRequired");
  });
});

describe("password rules", () => {
  it("reports which checklist lines are satisfied", () => {
    expect(passwordChecks("aaaaaaaaaa")).toEqual({ length: true, letter: true, digit: false });
    expect(passwordChecks("a1")).toEqual({ length: false, letter: true, digit: true });
  });

  it("derives strength from the rules plus one extra bar", () => {
    expect(passwordStrength("")).toBe("empty");
    expect(passwordStrength("abcdefghij")).toBe("fair");
    expect(passwordStrength("karvan-demo-2027")).toBe("strong");
    // Two of three rules is already "fair" by design; one rule is "weak".
    expect(passwordStrength("a1")).toBe("fair");
    expect(passwordStrength("a")).toBe("weak");
  });
});

describe("forgot / reset", () => {
  it("validates the email on the forgot form", () => {
    expect(forgotPasswordSchema.safeParse({ email: "x@y.co" }).success).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: "" }).success).toBe(false);
  });

  it("requires a token and a matching confirmation on reset", () => {
    const base = { token: "abcdefgh1234", password: "karvan-demo-2027" };
    expect(resetPasswordSchema.safeParse({ ...base, confirm: base.password }).success).toBe(true);
    const shortToken = resetPasswordSchema.safeParse({ token: "abc", password: base.password, confirm: base.password });
    expect(fieldError(shortToken, "token")).toBe("tokenRequired");
  });
});

describe("verifyEmailSchema", () => {
  it("accepts exactly six digits", () => {
    expect(verifyEmailSchema.safeParse({ code: "123456" }).success).toBe(true);
    expect(verifyEmailSchema.safeParse({ code: "12345" }).success).toBe(false);
    expect(verifyEmailSchema.safeParse({ code: "12a456" }).success).toBe(false);
  });
});

describe("twoFactorSchema", () => {
  it("strips spaces and dashes before judging the code", () => {
    const result = twoFactorSchema.safeParse({ code: " 123 456 " });
    expect(result.success).toBe(true);
    expect(result.data?.code).toBe("123456");
  });

  it("accepts a 10-character recovery code and uppercases it", () => {
    const result = twoFactorSchema.safeParse({ code: "abcd-efgh12" });
    expect(result.success).toBe(true);
    expect(result.data?.code).toBe("ABCDEFGH12");
  });

  it("rejects a code of the wrong shape", () => {
    expect(twoFactorSchema.safeParse({ code: "12345" }).success).toBe(false);
    expect(twoFactorSchema.safeParse({ code: "zzz" }).success).toBe(false);
  });
});

describe("onboardingSchema", () => {
  const good = {
    interests: ["culture", "food"] as const,
    budgetCents: 500_000,
    pace: "balanced" as const,
    airport: "IKA",
  };

  it("accepts three-step onboarding answers", () => {
    expect(onboardingSchema.safeParse({ ...good, interests: [...good.interests] }).success).toBe(true);
  });

  it("needs at least one interest and a three-letter airport", () => {
    const none = onboardingSchema.safeParse({ ...good, interests: [], airport: "Tehran" });
    expect(errorsByField(none.error!)).toMatchObject({
      interests: "interestsRequired",
      airport: "airportInvalid",
    });
  });

  it("bounds the budget", () => {
    expect(onboardingSchema.safeParse({ ...good, interests: ["food"], budgetCents: 10 }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...good, interests: ["food"], budgetCents: 900_000_000 }).success).toBe(false);
  });
});
