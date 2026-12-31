/** Default transactional email templates (brief §12 row 63). Editable in the admin editor. */
export type EmailBlockType = "heading" | "paragraph" | "button" | "detail";

export interface EmailBlock {
  id: string;
  type: EmailBlockType;
  /** Heading/paragraph/button label, or the detail value. May contain {{variables}}. */
  text: string;
  /** Detail rows only: the field label. */
  label?: string;
  /** Button blocks only: the link target. */
  url?: string;
}

export interface EmailTemplateContent {
  subject: string;
  preheader: string;
  blocks: EmailBlock[];
}

export interface EmailTemplate {
  id: string;
  nameKey: string;
  en: EmailTemplateContent;
  fa: EmailTemplateContent;
}

export const EMAIL_VARIABLES = [
  "customerName",
  "bookingRef",
  "tourTitle",
  "amount",
  "dueDate",
] as const;

export const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: "booking-confirmation",
    nameKey: "templates.bookingConfirmation",
    en: {
      subject: "Your Karvan booking is confirmed — {{bookingRef}}",
      preheader: "Everything you need for {{tourTitle}} in one place.",
      blocks: [
        { id: "b1", type: "heading", text: "You're going to {{tourTitle}}" },
        {
          id: "b2",
          type: "paragraph",
          text: "Hi {{customerName}}, your place is held. Your itinerary, e-tickets and hotel list are in your account.",
        },
        { id: "b3", type: "detail", label: "Booking reference", text: "{{bookingRef}}" },
        { id: "b4", type: "detail", label: "Amount paid", text: "{{amount}}" },
        { id: "b5", type: "button", text: "Open my trip", url: "/account/trips" },
        { id: "b6", type: "paragraph", text: "Questions? Reply to this email and a coordinator will answer within a few hours." },
      ],
    },
    fa: {
      subject: "رزرو کاروان شما تأیید شد — {{bookingRef}}",
      preheader: "هر چیزی که برای {{tourTitle}} لازم دارید، یک‌جا.",
      blocks: [
        { id: "b1", type: "heading", text: "سفر شما به {{tourTitle}}" },
        {
          id: "b2",
          type: "paragraph",
          text: "سلام {{customerName}}، جای شما رزرو شد. برنامهٔ سفر، بلیت‌ها و فهرست اقامتگاه‌ها در حساب شماست.",
        },
        { id: "b3", type: "detail", label: "کد رزرو", text: "{{bookingRef}}" },
        { id: "b4", type: "detail", label: "مبلغ پرداخت‌شده", text: "{{amount}}" },
        { id: "b5", type: "button", text: "دیدن سفر من", url: "/account/trips" },
        { id: "b6", type: "paragraph", text: "سؤالی دارید؟ همین ایمیل را پاسخ دهید تا هماهنگ‌کننده در چند ساعت جواب دهد." },
      ],
    },
  },
  {
    id: "payment-receipt",
    nameKey: "templates.paymentReceipt",
    en: {
      subject: "Receipt for {{bookingRef}}",
      preheader: "Your payment of {{amount}} is received.",
      blocks: [
        { id: "b1", type: "heading", text: "Payment received" },
        { id: "b2", type: "paragraph", text: "Thanks {{customerName}}, we received {{amount}} for {{tourTitle}}." },
        { id: "b3", type: "detail", label: "Booking reference", text: "{{bookingRef}}" },
        { id: "b4", type: "detail", label: "Next payment due", text: "{{dueDate}}" },
        { id: "b5", type: "button", text: "View payments", url: "/account/payments" },
      ],
    },
    fa: {
      subject: "رسید پرداخت {{bookingRef}}",
      preheader: "پرداخت {{amount}} شما دریافت شد.",
      blocks: [
        { id: "b1", type: "heading", text: "پرداخت دریافت شد" },
        { id: "b2", type: "paragraph", text: "ممنون {{customerName}}، مبلغ {{amount}} برای {{tourTitle}} دریافت شد." },
        { id: "b3", type: "detail", label: "کد رزرو", text: "{{bookingRef}}" },
        { id: "b4", type: "detail", label: "پرداخت بعدی", text: "{{dueDate}}" },
        { id: "b5", type: "button", text: "مشاهدهٔ پرداخت‌ها", url: "/account/payments" },
      ],
    },
  },
  {
    id: "refund-notice",
    nameKey: "templates.refundNotice",
    en: {
      subject: "Refund update for {{bookingRef}}",
      preheader: "A refund of {{amount}} is on its way.",
      blocks: [
        { id: "b1", type: "heading", text: "Your refund is approved" },
        { id: "b2", type: "paragraph", text: "Hi {{customerName}}, we approved a refund of {{amount}} for {{tourTitle}}. It reaches your card in 5–7 working days." },
        { id: "b3", type: "detail", label: "Booking reference", text: "{{bookingRef}}" },
        { id: "b4", type: "button", text: "See refund status", url: "/account/payments" },
      ],
    },
    fa: {
      subject: "به‌روزرسانی بازپرداخت {{bookingRef}}",
      preheader: "بازپرداخت {{amount}} در راه است.",
      blocks: [
        { id: "b1", type: "heading", text: "بازپرداخت شما تأیید شد" },
        { id: "b2", type: "paragraph", text: "سلام {{customerName}}، بازپرداخت {{amount}} برای {{tourTitle}} تأیید شد و تا ۵ تا ۷ روز کاری به کارت شما می‌رسد." },
        { id: "b3", type: "detail", label: "کد رزرو", text: "{{bookingRef}}" },
        { id: "b4", type: "button", text: "وضعیت بازپرداخت", url: "/account/payments" },
      ],
    },
  },
  {
    id: "proposal",
    nameKey: "templates.proposal",
    en: {
      subject: "Your custom trip proposal — {{tourTitle}}",
      preheader: "A draft plan built around your dates.",
      blocks: [
        { id: "b1", type: "heading", text: "A plan for your trip" },
        { id: "b2", type: "paragraph", text: "Hi {{customerName}}, here is the proposal we discussed for {{tourTitle}}. Reply with changes and we will adjust it." },
        { id: "b3", type: "detail", label: "Estimated total", text: "{{amount}}" },
        { id: "b4", type: "detail", label: "Reply by", text: "{{dueDate}}" },
        { id: "b5", type: "button", text: "Review the proposal", url: "/plan-a-trip" },
      ],
    },
    fa: {
      subject: "پیشنهاد سفر سفارشی شما — {{tourTitle}}",
      preheader: "پیش‌نویس برنامه بر اساس تاریخ‌های شما.",
      blocks: [
        { id: "b1", type: "heading", text: "برنامه‌ای برای سفر شما" },
        { id: "b2", type: "paragraph", text: "سلام {{customerName}}، این همان پیشنهادی است که دربارهٔ {{tourTitle}} صحبت کردیم. تغییرات را بنویسید تا اصلاح کنیم." },
        { id: "b3", type: "detail", label: "برآورد کل", text: "{{amount}}" },
        { id: "b4", type: "detail", label: "پاسخ تا", text: "{{dueDate}}" },
        { id: "b5", type: "button", text: "بازبینی پیشنهاد", url: "/plan-a-trip" },
      ],
    },
  },
];

export const EMAIL_TEMPLATE_STORAGE_PREFIX = "karvan-email-template:";

export const EMAIL_SAMPLE_VALUES: Record<(typeof EMAIL_VARIABLES)[number], string> = {
  customerName: "Sara Ahmadi",
  bookingRef: "KRN-8H4T2Q",
  tourTitle: "Kyoto Autumn Lanterns",
  amount: "$2,480",
  dueDate: "2027-03-15",
};

/** Replaces {{name}} with sample values (or leaves it highlighted for unknown names). */
export function fillEmailVariables(text: string): string {
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, name: string) => {
    const value = EMAIL_SAMPLE_VALUES[name as keyof typeof EMAIL_SAMPLE_VALUES];
    return value ?? match;
  });
}
