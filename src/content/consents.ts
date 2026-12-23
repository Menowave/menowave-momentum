import { LEGAL_DOCS } from "@/content/links";

/**
 * Marketing consent wording (Suzi, Dec 21 2026). The exact text she ticked is saved with each opt-in,
 * so bump the version whenever the words change. Both boxes are optional and never pre-ticked,
 * and results never depend on them.
 */
export const EMAIL_OPTIN = {
  version: "email-optin-2026-12-21",
  text: "Yes, email me tips, news and offers from Menowave. I can unsubscribe any time.",
} as const;

/** SMS wording follows the CTIA / TCPA basics: who, what, how often, cost, STOP/HELP, not a condition of purchase. */
export const SMS_MONTHLY_MAX = 4; // TODO(Suzi): confirm how many texts a month at most.
const SMS_SHOWN =
  `Yes, text me reminders, tips and offers from Menowave at this number. Up to ${SMS_MONTHLY_MAX} messages a month. ` +
  "Consent isn't required to buy anything. Msg & data rates may apply. Reply STOP to cancel, HELP for help.";
export const SMS_OPTIN = {
  version: "sms-optin-2026-12-21",
  /** What the box shows (followed on screen by Terms and Privacy Policy links). */
  shown: SMS_SHOWN,
  /** What we record as agreed: the shown words plus the linked documents. */
  text: `${SMS_SHOWN} See Terms (${LEGAL_DOCS.terms.web}) and Privacy Policy (${LEGAL_DOCS.privacy.web}).`,
} as const;

/** US mobile numbers only for now: returns +1XXXXXXXXXX, or null when it isn't a valid 10-digit US number. */
export function normalizeUsPhone(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  if (d.length !== 10 || /^[01]/.test(d) || /^\d{3}[01]/.test(d)) return null;
  return `+1${d}`;
}

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
