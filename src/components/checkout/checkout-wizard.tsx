"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import type { Departure, Tour } from "@/lib/schemas";
import { formatPrice } from "@/lib/format";
import {
  DEFAULT_DEPOSIT_PERCENT,
  priceBooking,
  type ChosenExtra,
  type CouponLike,
} from "@/lib/checkout/pricing";
import { nextStep, parseStep, previousStep, paymentStepSchema, travelersStepSchema, type CheckoutStep, type PaymentStepValues, type TravelerInput, type TravelersStepValues } from "@/lib/checkout/steps";
import { errorsFromZod } from "@/lib/checkout/form-errors";
import { useHoldStart } from "./hold-timer";
import { extrasById } from "@/lib/checkout/extras";
import { findCoupon } from "@/lib/checkout/coupons";
import { CheckoutSteps } from "./checkout-steps";
import { OrderSummary, type SummaryExtra } from "./order-summary";
import { TravelersStep } from "./travelers-step";
import { ExtrasStep } from "./extras-step";
import { PaymentStep } from "./payment-step";
import { ReviewStep } from "./review-step";

export interface CheckoutPrefill {
  email: string;
  phone: string;
  name: string;
  country: string;
}

export interface CheckoutDraft {
  travelers: TravelersStepValues;
  extras: string[];
  payment: PaymentStepValues;
  couponCode: string;
  giftCardCents: number;
}

function emptyTraveler(nationality: string): TravelerInput {
  return {
    title: "mr",
    firstName: "",
    lastName: "",
    gender: "undisclosed",
    dateOfBirth: "",
    nationality,
    passportNumber: "",
    passportExpiry: "",
    dietary: "",
  };
}

const EMPTY_PAYMENT: PaymentStepValues = {
  mode: "deposit",
  method: "card",
  cardNumber: "",
  cardName: "",
  cardExpiry: "",
  cardCvc: "",
  billingCountry: "IR",
  billingPostcode: "",
  terms: false as never,
};

/**
 * The checkout state machine (brief §8.15). One client component owns the draft
 * so the persistent summary is always in step with the form; the step itself
 * lives in `?step=` so reload and the back button both work.
 */
export function CheckoutWizard({
  tour,
  departures,
  initial,
  prefill,
}: {
  tour: Tour;
  departures: Departure[];
  initial: {
    departureId: string | null;
    adults: number;
    children: number;
    infants: number;
    step: string | undefined;
  };
  prefill: CheckoutPrefill | null;
}) {
  const t = useTranslations("checkout");
  const tf = useTranslations("forms.errors");
  const router = useRouter();
  const locale = useLocale();
  const fa = locale === "fa";

  const [step, setStep] = React.useState<CheckoutStep>(() => parseStep(initial.step));
  const [departureId] = React.useState<string | null>(initial.departureId);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [coupon, setCoupon] = React.useState<CouponLike | null>(null);
  const [couponError, setCouponError] = React.useState<string | null>(null);
  const holdStart = useHoldStart();

  const partySize = initial.adults + initial.children + initial.infants;

  const [draft, setDraft] = React.useState<CheckoutDraft>(() => ({
    travelers: {
      leadEmail: prefill?.email ?? "",
      leadPhone: prefill?.phone ?? "",
      saveToTravelers: true,
      travelers: Array.from({ length: Math.max(1, partySize) }, (_, index) => {
        const base = emptyTraveler(prefill?.country ?? "IR");
        if (index !== 0 || !prefill) return base;
        const [first, ...rest] = prefill.name.split(" ");
        return { ...base, firstName: first ?? "", lastName: rest.join(" ") };
      }),
    },
    extras: [],
    payment: { ...EMPTY_PAYMENT, billingCountry: prefill?.country ?? "IR" },
    couponCode: "",
    giftCardCents: 0,
  }));

  const departure = departures.find((item) => item.id === departureId) ?? null;
  const unitPrice = departure?.priceCents ?? tour.basePriceCents;
  const discounted =
    tour.discountPercent > 0 ? Math.round(unitPrice * (1 - tour.discountPercent / 100)) : unitPrice;

  const travelerCount = draft.travelers.travelers.length;

  const chosenExtras: ChosenExtra[] = draft.extras
    .map((id) => extrasById.get(id))
    .filter((extra) => Boolean(extra))
    .map((extra) => ({ id: extra!.id, priceCents: extra!.priceCents, quantity: travelerCount }));

  const breakdown = priceBooking({
    basePriceCents: discounted,
    adults: travelerCount,
    children: 0,
    infants: 0,
    extras: chosenExtras,
    coupon,
    giftCardCents: draft.giftCardCents,
    depositPercent: tour.depositPercent || DEFAULT_DEPOSIT_PERCENT,
    childPercent: tour.childPercent,
    infantPercent: tour.infantPercent,
  });

  const summaryExtras: SummaryExtra[] = chosenExtras.map((extra) => {
    const source = extrasById.get(extra.id);
    return {
      id: extra.id,
      label: source ? (fa ? source.nameFa : source.nameEn) : extra.id,
      priceCents: extra.priceCents,
      quantity: extra.quantity,
    };
  });

  const travelersValid = travelersStepSchema.safeParse(draft.travelers).success;
  const paymentValid =
    draft.payment.method === "card" ? paymentStepSchema.safeParse(draft.payment).success : true;
  const completedThrough = !travelersValid ? 0 : !paymentValid ? 2 : 3;

  function go(next: CheckoutStep) {
    setStep(next);
    setErrors({});
    const query = new URLSearchParams({ tour: tour.slug, step: next });
    if (departureId) query.set("departure", departureId);
    router.replace(`/checkout?${query.toString()}`, { scroll: false });
  }

  function validateStep(current: CheckoutStep): boolean {
    const schema = current === "travelers" ? travelersStepSchema : current === "payment" ? paymentStepSchema : null;
    if (!schema) return true;
    const result = schema.safeParse(current === "travelers" ? draft.travelers : draft.payment);
    if (result.success) return true;
    setErrors(errorsFromZod(result.error));
    return false;
  }

  function onContinue() {
    if (!validateStep(step)) return;
    go(nextStep(step));
  }

  function applyCoupon() {
    const found = findCoupon(draft.couponCode);
    if (!found) {
      setCoupon(null);
      setCouponError(t("payment.couponInvalid"));
      return;
    }
    setCoupon(found);
    setCouponError(null);
  }

  async function confirm() {
    setSubmitting(true);
    setErrors({});
    try {
      const payingInFull = draft.payment.mode === "full";
      const booking = await api.bookings.create({
        tourId: tour.id,
        departureId,
        customerId: "cus-sara-ahmadi",
        adults: travelerCount,
        children: 0,
        infants: 0,
        totalCents: breakdown.totalCents,
        couponCode: coupon?.code ?? null,
        status: payingInFull ? "fully-paid" : "deposit-paid",
        paidCents: payingInFull ? breakdown.totalCents : breakdown.depositDueCents,
        paymentMethod: draft.payment.method,
        extraIds: draft.extras,
      });
      router.push(`/checkout/success/${booking.ref}`);
    } catch {
      setErrors({ form: t("errors.generic") });
      setSubmitting(false);
    }
  }

  const labels = {
    travelers: t("steps.travelers"),
    extras: t("steps.extras"),
    payment: t("steps.payment"),
    review: t("steps.review"),
  } as Record<CheckoutStep, string>;

  const translateError = (code: string) => tf(code as never);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <CheckoutSteps
            current={step}
            labels={labels}
            ariaLabel={t("stepsAria")}
            completedThrough={completedThrough}
            onSelect={go}
          />
          <p className="inline-flex items-center gap-1.5 font-sans text-[11px] text-muted-foreground">
            <ShieldCheck className="size-3.5 text-success" aria-hidden="true" />
            {t("secure")}
          </p>
        </div>

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (step === "review") void confirm();
            else onContinue();
          }}
        >
          {step === "travelers" ? (
            <TravelersStep
              draft={draft}
              setDraft={setDraft}
              errors={errors}
              translateError={translateError}
            />
          ) : null}

          {step === "extras" ? <ExtrasStep draft={draft} setDraft={setDraft} travelerCount={travelerCount} /> : null}

          {step === "payment" ? (
            <PaymentStep
              draft={draft}
              setDraft={setDraft}
              errors={errors}
              translateError={translateError}
              breakdown={breakdown}
              coupon={coupon}
              couponError={couponError}
              onApplyCoupon={applyCoupon}
              reference={tour.slug.toUpperCase().slice(0, 10)}
            />
          ) : null}

          {step === "review" ? (
            <ReviewStep
              draft={draft}
              tour={tour}
              departure={departure}
              breakdown={breakdown}
              extras={summaryExtras}
              couponCode={coupon?.code ?? null}
              onEdit={go}
            />
          ) : null}

          {errors.form ? (
            <p
              role="alert"
              className="mt-4 rounded-[var(--radius-control)] border border-destructive/40 bg-destructive/10 px-3 py-2 font-sans text-sm text-destructive"
            >
              {errors.form}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <Button
              type="button"
              variant="ghost"
              onClick={() => go(previousStep(step))}
              disabled={step === "travelers" || submitting}
            >
              <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
              {t("back")}
            </Button>

            {step === "review" ? (
              <Button type="submit" size="lg" loading={submitting}>
                {submitting
                  ? t("review.confirming")
                  : t("review.confirm", { amount: formatPrice(breakdown.totalCents, { locale }) })}
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            ) : (
              <Button type="submit" size="lg">
                {t("continue")}
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            )}
          </div>
        </form>
      </div>

      <OrderSummary
        tour={tour}
        departureDate={departure?.startDate ?? null}
        breakdown={breakdown}
        extras={summaryExtras}
        couponCode={coupon?.code ?? null}
        giftCardCents={draft.giftCardCents}
        holdStartedAt={holdStart}
        className="lg:sticky lg:top-6 lg:self-start"
      />
    </div>
  );
}
