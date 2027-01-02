/**
 * Everything the "Partner With Us" modal and its two triggers display —
 * wording, bank details and contact links — in one place, plus the small
 * pure helpers that build the copy payload and the share URLs.
 *
 * The modal, the header button and the devotional block all read from
 * here; no copy lives in a component.
 */

export const PARTNER = {
  /** Header trigger, at the right of the public header. */
  headerButton: "Partner",
  /** The single line above the button in the devotional block. */
  blockLine: "Help keep Insights for Living free for everyone.",
  /** Button inside the devotional block (also the modal's heading). */
  blockButton: "Partner With Us",
  heading: "Partner With Us",
  intro:
    "Insights for Living is shared freely so that every member, family and friend can grow in God's Word every day. Your partnership helps us print copies for those without smartphones, reach visitors, hospitals and outreach centres, and keep the devotional coming every month of 2027.",
  quote:
    "…because of your partnership in the gospel from the first day until now.",
  quoteReference: "Philippians 1:5",
  /** The PRAY / SHARE / GIVE rows, in order. */
  actions: [
    {
      label: "PRAY",
      text: "Pray for everyone reading this devotional, that faith will grow in every home.",
    },
    {
      label: "SHARE",
      text: "Forward it to family and friends, and post it on your WhatsApp Status.",
    },
    {
      label: "GIVE",
      text: "Sow towards printing and distribution, once or every month.",
    },
  ],
  account: {
    nameLabel: "ACCOUNT NAME",
    name: "Tolulope Akinpelu Ige",
    bankLabel: "BANK",
    bank: "Providus Bank",
    numberLabel: "ACCOUNT NUMBER",
    number: "1813518805",
    narrationLabel: "NARRATION",
    narration: "IFL Partnership",
  },
  copy: "Copy",
  copied: "Copied",
  copyFailed: "Couldn't copy it automatically — select the number to copy it.",
  /** Share button wording: today's devotional vs any other one. */
  shareToday: "Share today's devotional",
  sharePast: "Share this devotional",
  email: "igetolulope@gmail.com",
  phone: "08065017832",
  instagramHandle: "@tolulope.akinpelumi.ige",
  instagramUrl: "https://instagram.com/tolulope.akinpelumi.ige",
  /** Accessible name of the modal's X button. */
  close: "Close",
} as const;

/**
 * The clipboard payload: the account number's digits only — exactly
 * "1813518805", whatever punctuation the display copy ever carries.
 */
export function accountDigits(): string {
  return PARTNER.account.number.replace(/\D/g, "");
}

/** The permanent URL of a devotional on the site's own origin. */
export function devotionalUrl(origin: string, publishDate: string): string {
  return `${origin}/devotional/${publishDate}`;
}

/** WhatsApp fallback: the encoded "title + URL" after ?text=. */
export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
