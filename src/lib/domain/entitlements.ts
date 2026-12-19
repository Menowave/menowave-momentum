import type { FocusKey } from "@/content/focuses";

export type Tier = "free" | "plus" | "club" | "mec";
export type MembershipRow = {
  tier: "plus" | "club" | "mec";
  status: "active" | "trialing" | "past_due" | "canceled" | "pending" | "incomplete" | "unpaid";
  expires_at: string | null;
};

/** Access-granting statuses. past_due keeps access during Stripe's retry window. */
const GRANTING = new Set(["active", "trialing", "past_due"]);
const RANK: Record<Tier, number> = { free: 0, plus: 1, club: 2, mec: 3 };

/** Must stay in sync with public.has_plus() in the database. */
export function effectiveTier(rows: MembershipRow[], now = new Date()): Tier {
  let best: Tier = "free";
  for (const r of rows) {
    if (!GRANTING.has(r.status)) continue;
    if (r.expires_at && new Date(r.expires_at) <= now) continue;
    if (RANK[r.tier] > RANK[best]) best = r.tier;
  }
  return best;
}

export const hasPlusFeatures = (t: Tier) => t !== "free";

export const FREE_FIX_POLICY = {
  /** Free accounts get exactly one Fix, chosen on purpose. Founders can flip this later. */
  freeFixesPerAccount: 1,
  /** If true, reassessing would grant a fresh free Fix. Off by default per handoff. */
  freshFixOnReassess: false,
};

export type FixAccess = { allowed: true; reason: "plus" | "free-unlocked" | "free-available" } | { allowed: false; reason: "free-used" | "not-matched" };

/**
 * Free: the Fix for her chosen focus, until she has opened one. After that, only the one she opened.
 * Plus and above: Fixes for any of her ranked results and her current focus.
 */
export function fixAccess(args: {
  tier: Tier;
  focus: FocusKey;
  currentFocus: FocusKey | null;
  rankedFocuses: FocusKey[];
  unlockedFocuses: FocusKey[];
}): FixAccess {
  const { tier, focus, currentFocus, rankedFocuses, unlockedFocuses } = args;
  if (hasPlusFeatures(tier)) {
    return rankedFocuses.includes(focus) || currentFocus === focus ? { allowed: true, reason: "plus" } : { allowed: false, reason: "not-matched" };
  }
  if (unlockedFocuses.includes(focus)) return { allowed: true, reason: "free-unlocked" };
  if (unlockedFocuses.length >= FREE_FIX_POLICY.freeFixesPerAccount) return { allowed: false, reason: "free-used" };
  return currentFocus === focus ? { allowed: true, reason: "free-available" } : { allowed: false, reason: "not-matched" };
}

export const LIMITS = {
  free: { personalActions: 1, expertActions: 0 },
  plus: { personalActions: 1, expertActions: 2 },
};
