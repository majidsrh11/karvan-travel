"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { ArrowUp, Phone, Mail, MapPin } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/brand/logo";
import { RouteLine } from "@/components/motion/route-line";
import { SOCIAL_ICONS } from "@/components/icons/social";
import { CopyrightYear } from "./copyright-year";
import { NewsletterForm } from "./footer-newsletter";
import { FooterCurrencySwitcher } from "./footer-currency";

const DESTINATION_LINKS = [
  { label: "Kyoto", href: "/destinations/kyoto" },
  { label: "Isfahan", href: "/destinations/isfahan" },
  { label: "Santorini", href: "/destinations/santorini" },
  { label: "Bali", href: "/destinations/bali" },
  { label: "Iceland", href: "/destinations/iceland" },
  { label: "Marrakech", href: "/destinations/marrakech" },
] as const;

const STYLE_LINKS = [
  "adventure",
  "cultural",
  "beach",
  "honeymoon",
  "wildlife",
  "family",
  "wellness",
  "luxury",
] as const;

const COMPANY_LINKS = [
  { key: "about", href: "/about" },
  { key: "careers", href: "/careers" },
  { key: "partners", href: "/partners" },
  { key: "giftCards", href: "/gift-cards" },
] as const;

const SUPPORT_LINKS = [
  { key: "help", href: "/help" },
  { key: "trackBooking", href: "/track-booking" },
  { key: "contact", href: "/contact" },
  { key: "bookingConditions", href: "/legal/booking-conditions" },
] as const;

const ACCOUNT_LINKS = [
  { key: "signIn", href: "/login" },
  { key: "myTrips", href: "/account/trips" },
  { key: "wishlist", href: "/account/wishlist" },
  { key: "rewards", href: "/account/rewards" },
] as const;

const SOCIALS = [
  { key: "instagram", href: "https://instagram.com", Icon: SOCIAL_ICONS.instagram },
  { key: "youtube", href: "https://youtube.com", Icon: SOCIAL_ICONS.youtube },
  { key: "tiktok", href: "https://tiktok.com", Icon: SOCIAL_ICONS.tiktok },
  { key: "x", href: "https://x.com", Icon: SOCIAL_ICONS.x },
  { key: "pinterest", href: "https://pinterest.com", Icon: SOCIAL_ICONS.pinterest },
  { key: "whatsapp", href: "https://wa.me/982188882041", Icon: SOCIAL_ICONS.whatsapp },
] as const;

/**
 * Rich six-part footer (brief §7.5): pre-footer CTA band, newsletter, five link
 * columns, contact & trust, and the legal bar. Night-coloured with the
 * topographic texture and a route-line motif.
 */
export function SiteFooter() {
  const t = useTranslations("footer");

  return (
    <footer className="relative mt-24 overflow-hidden bg-night text-night-foreground">
      <div className="topo absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="grain absolute inset-0" aria-hidden="true" />

      <div className="relative mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-14 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <h2 className="font-display text-3xl sm:text-4xl">{t("ctaTitle")}</h2>
          <p className="mt-2 text-night-foreground/75">{t("ctaBody")}</p>
          <p className="mt-2 text-xs text-night-foreground/55">{t("responseTime")}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/plan-a-trip"
              className="inline-flex h-11 items-center rounded-[var(--radius-control)] bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110"
            >
              {t("ctaPlan")}
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-11 items-center rounded-[var(--radius-control)] border border-white/25 px-5 font-sans text-sm font-semibold text-night-foreground hover:bg-white/10"
            >
              {t("ctaCall")}
            </Link>
          </div>
        </div>
        <div className="pointer-events-none w-full max-w-md opacity-60" aria-hidden="true">
          <RouteLine className="h-28" stroke="var(--accent)" />
        </div>
      </div>

      <div className="relative border-y border-white/10">
        <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-4 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="font-display text-2xl">{t("newsletterTitle")}</h3>
            <p className="mt-1 text-sm text-night-foreground/70">{t("newsletterBody")}</p>
          </div>
          <NewsletterForm />
        </div>
      </div>

      <div className="relative mx-auto grid w-full max-w-[1320px] gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-5">
        <FooterColumn title={t("columns.destinations")}>
          {DESTINATION_LINKS.map((link) => (
            <FooterLink key={link.href} href={link.href}>
              {link.label}
            </FooterLink>
          ))}
          <FooterLink href="/destinations">{t("columns.destinations")} →</FooterLink>
        </FooterColumn>

        <FooterColumn title={t("columns.travelStyles")}>
          {STYLE_LINKS.map((style) => (
            <FooterLink key={style} href={`/travel-styles/${style}`}>
              {t(`styleNames.${style}` as never)}
            </FooterLink>
          ))}
        </FooterColumn>

        <FooterColumn title={t("columns.company")}>
          {COMPANY_LINKS.map((link) => (
            <FooterLink key={link.href} href={link.href}>
              {t(`links.${link.key}` as never)}
            </FooterLink>
          ))}
        </FooterColumn>

        <FooterColumn title={t("columns.support")}>
          {SUPPORT_LINKS.map((link) => (
            <FooterLink key={link.href} href={link.href}>
              {t(`links.${link.key}` as never)}
            </FooterLink>
          ))}
          <FooterLink href="/legal/privacy">{t("legal.privacy")}</FooterLink>
        </FooterColumn>

        <FooterColumn title={t("columns.account")}>
          {ACCOUNT_LINKS.map((link) => (
            <FooterLink key={link.href} href={link.href}>
              {t(`links.${link.key}` as never)}
            </FooterLink>
          ))}
        </FooterColumn>
      </div>

      <div className="relative mx-auto grid w-full max-w-[1320px] gap-8 border-t border-white/10 px-4 py-10 sm:px-6 lg:grid-cols-3">
        <div className="space-y-2 text-sm text-night-foreground/75">
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {t("trust.address")}
          </p>
          <p className="flex items-center gap-2">
            <Phone className="size-4 shrink-0" aria-hidden="true" />
            <a href="tel:+982188882041" dir="ltr" className="hover:underline">
              {t("trust.phone")}
            </a>
          </p>
          <p className="flex items-center gap-2">
            <Mail className="size-4 shrink-0" aria-hidden="true" />
            <a href="mailto:hello@karvanjourneys.example" dir="ltr" className="hover:underline">
              {t("trust.email")}
            </a>
          </p>
          <p className="text-xs text-night-foreground/55">{t("trust.hours")}</p>
        </div>

        <div className="space-y-2 text-sm text-night-foreground/75">
          <p>{t("trust.license")}</p>
          <p>{t("trust.member")}</p>
          <p className="text-xs text-night-foreground/55">{t("trust.secure")}</p>
        </div>

        <div className="space-y-3">
          <p className="font-display text-2xl">{t("trust.rating")}</p>
          <p className="text-sm text-night-foreground/70">{t("app.title")}</p>
          <p className="text-xs text-night-foreground/55">{t("app.body")}</p>
          <div className="flex gap-2">
            <span className="rounded-md border border-white/20 px-2.5 py-1.5 text-xs">
              App Store
            </span>
            <span className="rounded-md border border-white/20 px-2.5 py-1.5 text-xs">
              Google Play
            </span>
          </div>
          <p className="text-[11px] text-night-foreground/70">{t("app.scan")}</p>
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-4 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <Logo variant="inverted" size={26} />
            <p className="text-xs text-night-foreground/60">
              {t("legal.rights", { year: "" })}
              <CopyrightYear />
            </p>
          </div>

          <nav aria-label="Legal" className="text-xs">
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              <FooterLink href="/legal/terms">{t("legal.terms")}</FooterLink>
              <FooterLink href="/legal/privacy">{t("legal.privacy")}</FooterLink>
              <FooterLink href="/legal/cookies">{t("legal.cookies")}</FooterLink>
              <FooterLink href="/legal/booking-conditions">{t("legal.bookingConditions")}</FooterLink>
              <FooterLink href="/sitemap">{t("legal.sitemap")}</FooterLink>
            </ul>
          </nav>

          <div className="flex items-center gap-3">
            <FooterCurrencySwitcher />
            <ul className="flex items-center gap-1">
              {SOCIALS.map(({ key, href, Icon }) => (
                <li key={key}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t(`social.${key}` as never)}
                    className="inline-flex size-9 items-center justify-center rounded-full text-night-foreground/70 hover:bg-white/10 hover:text-night-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
            <BackToTop />
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-overline text-night-foreground/70">{title}</p>
      <ul className="flex flex-col gap-1.5">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        className="font-sans text-sm text-night-foreground/75 transition-colors hover:text-night-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        {children}
      </Link>
    </li>
  );
}

function BackToTop() {
  const t = useTranslations("footer");
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label={t("backToTop")}
      className="inline-flex size-9 items-center justify-center rounded-full border border-white/20 text-night-foreground/80 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
    >
      <ArrowUp className="size-4" aria-hidden="true" />
    </button>
  );
}
