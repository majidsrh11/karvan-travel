/**
 * Demo credentials from the brief. Kept in their own module (no zod import) so
 * client components that only need the demo customer id do not pull the whole
 * validation library into the browser bundle.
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
