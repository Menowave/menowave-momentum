/**
 * The nine Take Back Focuses, their Expert Fix and the two suggested Actions each.
 * Source: build handoff v1.0 sections 6 and Appendix A. The 18 Actions were approved by Jen on Dec 20 2026; items still marked DRAFT need founder/expert approval.
 * Legacy fixCopy is deliberately NOT used (it contains unapproved claims).
 */
export type FocusKey =
  | "fitness"
  | "nervous"
  | "sleep"
  | "mindset"
  | "nutrition"
  | "hormones"
  | "relationships"
  | "emotional"
  | "finances";

/** Legacy category order. Used to break ranking ties. Never reorder. */
export const FOCUS_ORDER: FocusKey[] = [
  "fitness",
  "nervous",
  "sleep",
  "mindset",
  "nutrition",
  "hormones",
  "relationships",
  "emotional",
  "finances",
];

export type Frequency = { type: "daily" } | { type: "weekly"; timesPerWeek: number };

export type ActionTemplate = {
  key: string; // stable id, e.g. "fitness.strength.v1"
  label: string;
  howTo: string;
  frequency: Frequency;
  suggestedRange?: string; // shown as a hint, never enforced
  target?: { value: number; unit: string };
  starterDays?: number; // short starter period, then ask continue/replace/stop
};

export type Fix = {
  title: string;
  mediaType: "unverified"; // becomes "video" | "pdf" | "article" once founders verify the asset
  duration: string | null;
  summary: string; // DRAFT, neutral, no outcome claims
  legacyUrl: string; // existing public result page (not exclusive)
};

export type Focus = {
  key: FocusKey;
  title: string; // "Take Back Your Strength"
  shortLabel: string; // "Strength"
  legacyLabel: string;
  lead: string; // expert slug
  supporting: string[]; // expert slugs, proposed, verify with founders
  outcomeCta: string;
  teamBlurb: string;
  fix: Fix;
  actions: [ActionTemplate, ActionTemplate];
};

export const FOCUSES: Record<FocusKey, Focus> = {
  fitness: {
    key: "fitness",
    title: "Take Back Your Strength",
    shortLabel: "Strength",
    legacyLabel: "Fitness & Movement",
    lead: "suzi-barrett",
    supporting: ["lara-heimann", "jennifer-gilliland"],
    outcomeCta: "Help me feel stronger",
    teamBlurb: "A trainer, a physical therapist and a dietitian who know how midlife bodies change.",
    fix: {
      title: "2-4-6-8-10 + F.U.N.",
      mediaType: "unverified",
      duration: null,
      summary: "Suzi's simple, realistic way to build strength a few days a week, without hours in the gym.",
      legacyUrl: "https://quiz.menowave.org/results-fitness-movement",
    },
    actions: [
      {
        key: "fitness.strength.v1",
        label: "Strength train",
        howTo: "Use Suzi's 2-4-6-8-10 + F.U.N. method. Any day that works for you counts.",
        frequency: { type: "weekly", timesPerWeek: 2 },
        suggestedRange: "Most women start with 2 to 4 days a week.",
      },
      {
        key: "fitness.steps.v1",
        label: "Daily steps",
        howTo: "Count steps on your phone or watch. Prefer another kind of movement? Change this to whatever moves you.",
        frequency: { type: "daily" },
        target: { value: 5000, unit: "steps" },
        suggestedRange: "5,000 to 10,000 steps is a common range. Lower is fine.",
      },
    ],
  },
  nervous: {
    key: "nervous",
    title: "Take Back Your Calm",
    shortLabel: "Calm",
    legacyLabel: "Nervous System & Stress",
    lead: "adrianne-rickson",
    supporting: ["stephanie-rimka", "stacy-rocklein"],
    outcomeCta: "Help me find my calm",
    teamBlurb: "Breathwork, nervous system and connection experts who help your body feel safe again.",
    fix: {
      title: "The Calm Body Reset™",
      mediaType: "unverified",
      duration: null,
      summary: "A short breathing practice from Adrianne to help your body settle.",
      legacyUrl: "https://quiz.menowave.org/results-nervous-system-stress",
    },
    actions: [
      {
        key: "nervous.breaths.v1",
        label: "5 slow breaths and ask: what do I need?",
        howTo: "Take 5 comfortable, slow breaths. Then ask yourself what you need right now.",
        frequency: { type: "daily" },
      },
      {
        key: "nervous.reset.v1",
        label: "3-minute Calm Body Reset before bed",
        howTo: "Follow Adrianne's Calm Body Reset for about 3 minutes before bed.",
        frequency: { type: "weekly", timesPerWeek: 3 },
      },
    ],
  },
  sleep: {
    key: "sleep",
    title: "Take Back Your Rest",
    shortLabel: "Rest",
    legacyLabel: "Sleep",
    lead: "funke-afolabi-brown",
    supporting: ["adrianne-rickson", "mia-scott"],
    outcomeCta: "Help me sleep better",
    teamBlurb: "A board-certified sleep physician, a breathwork coach and a menopause nurse practitioner.",
    fix: {
      title: "Perimenopause Sleep Guide",
      mediaType: "unverified",
      duration: null,
      summary: "Dr. Funke's guide to what changes with sleep in midlife and where to start.",
      legacyUrl: "https://quiz.menowave.org/results-sleep",
    },
    actions: [
      {
        key: "sleep.log.v1",
        label: "Log my sleep within 30 minutes of waking",
        howTo: "Jot down roughly when you slept and woke, and how rested you feel.",
        frequency: { type: "daily" },
        starterDays: 7,
      },
      {
        key: "sleep.calm.v1",
        label: "60-second calming practice at bedtime",
        howTo: "Pick any calming practice that feels comfortable, for about a minute.",
        frequency: { type: "daily" },
      },
    ],
  },
  mindset: {
    key: "mindset",
    title: "Take Back Your Confidence",
    shortLabel: "Confidence",
    legacyLabel: "Mindset & Habits",
    lead: "heather-moreno",
    supporting: ["suzi-barrett", "jennifer-gilliland", "stacy-rocklein"],
    outcomeCta: "Help me move forward",
    teamBlurb: "Coaches who know that follow-through is about the thoughts running in the background.",
    fix: {
      title: "Mindset Audit",
      mediaType: "unverified",
      duration: null,
      summary: "Heather's way to spot the thoughts that quietly pull you off track.",
      legacyUrl: "https://quiz.menowave.org/results-mindset-habits",
    },
    actions: [
      {
        key: "mindset.thought.v1",
        label: "Notice and write down one unhelpful thought",
        howTo: "When a thought pulls you off track, write it down. No fixing yet. Just notice.",
        frequency: { type: "daily" },
      },
      {
        key: "mindset.one.v1",
        label: "Choose one manageable supportive action",
        howTo: "Pick one small thing you can actually do today, and do it.",
        frequency: { type: "daily" },
      },
    ],
  },
  nutrition: {
    key: "nutrition",
    title: "Take Back Your Energy",
    shortLabel: "Energy",
    legacyLabel: "Food & Nutrition",
    lead: "jennifer-gilliland",
    supporting: ["michelle-dwyer", "suzi-barrett"],
    outcomeCta: "Help me nourish my body",
    teamBlurb: "A registered dietitian, a nutrition consultant and a trainer. No food rules, no shame.",
    fix: {
      title: "AA Method: Awareness, then Action",
      mediaType: "unverified",
      duration: null,
      summary: "Jen's approach: first notice what your body is telling you, then choose the right action.",
      legacyUrl: "https://quiz.menowave.org/results-food-nutrition",
    },
    actions: [
      {
        key: "nutrition.dips.v1",
        label: "Notice energy dips and what I ate before",
        howTo: "When your energy dips, note what you ate earlier. No judgment, just awareness.",
        frequency: { type: "daily" },
        starterDays: 3,
      },
      {
        key: "nutrition.need.v1",
        label: "Identify what I need and choose one supportive action",
        howTo: "Ask what your body needs right now, then choose one kind thing to do about it.",
        frequency: { type: "daily" },
      },
    ],
  },
  hormones: {
    key: "hormones",
    title: "Take Back Your Hormone Health",
    shortLabel: "Hormone Health",
    legacyLabel: "Hormones & HRT",
    lead: "mia-scott",
    supporting: ["tracy-collum", "marisa-jacobson"],
    outcomeCta: "Help me understand my body",
    teamBlurb: "Nurse practitioners and a menopause coach who help you have better conversations about your care.",
    fix: {
      title: "Stop Chasing Symptoms",
      mediaType: "unverified",
      duration: null,
      summary: "Mia's look at how symptoms can connect, so you can bring better questions to your provider.",
      legacyUrl: "https://quiz.menowave.org/results-hormones",
    },
    actions: [
      {
        key: "hormones.record.v1",
        label: "Record symptoms, time and intensity",
        howTo: "When something comes up, note what it was, when, and how intense. Your journal can help.",
        frequency: { type: "daily" },
      },
      {
        key: "hormones.question.v1",
        label: "Note one pattern or question for my healthcare provider",
        howTo: "Once a week, write down one pattern you noticed or one question to ask.",
        frequency: { type: "weekly", timesPerWeek: 1 },
      },
    ],
  },
  relationships: {
    key: "relationships",
    title: "Take Back Your Connection",
    shortLabel: "Connection",
    legacyLabel: "Relationships",
    lead: "katie-rossler",
    supporting: ["stacy-rocklein"],
    outcomeCta: "Help me feel connected",
    teamBlurb: "A couples counselor and a relationship coach who help you ask for what you need.",
    fix: {
      title: "The Ask + The Why Method",
      mediaType: "unverified",
      duration: null,
      summary: "Katie's simple way to ask for support clearly, without over-explaining.",
      legacyUrl: "https://quiz.menowave.org/results-relationships",
    },
    actions: [
      {
        key: "relationships.sentence.v1",
        label: "Write one clear sentence about the support I need, and from whom",
        howTo: "One sentence. What you need, and who you'd like it from.",
        frequency: { type: "daily" },
      },
      {
        key: "relationships.talk.v1",
        label: "Have one constructive conversation about my need and why",
        howTo: "Only if it feels safe and wanted. Skip or replace this any time.",
        frequency: { type: "weekly", timesPerWeek: 1 },
      },
    ],
  },
  emotional: {
    key: "emotional",
    title: "Take Back Your Joy",
    shortLabel: "Joy",
    legacyLabel: "Emotional Wellbeing",
    lead: "stacy-rocklein",
    supporting: ["katie-rossler", "heather-moreno"],
    outcomeCta: "Help me feel like myself",
    teamBlurb: "Coaches and a counselor who help you name what you feel and what you need.",
    fix: {
      title: "The FOUR Question Technique",
      mediaType: "unverified",
      duration: null,
      summary: "Stacy's four questions to help you name your needs and share them with the right person.",
      legacyUrl: "https://quiz.menowave.org/results-emotional-wellbeing",
    },
    actions: [
      {
        key: "emotional.feel.v1",
        label: "Identify what I feel and what I need",
        howTo: "Name one feeling, and one thing you need because of it.",
        frequency: { type: "daily" },
      },
      {
        key: "emotional.four.v1",
        label: "Use FOUR and choose one constructive response",
        howTo: "Feel, Observe, Uncover, Respond. Then choose one constructive response.",
        frequency: { type: "daily" },
      },
    ],
  },
  finances: {
    key: "finances",
    title: "Take Back Your Financial Confidence",
    shortLabel: "Financial Confidence",
    legacyLabel: "Finances",
    lead: "dalene-higgins",
    supporting: [],
    outcomeCta: "Help me find clarity",
    teamBlurb: "A retirement coach who believes healthy money and healthy bodies follow the same simple rules.",
    fix: {
      title: "Retirement Progress Levers",
      mediaType: "unverified",
      duration: null,
      summary: "Dalene's way to find which money move matters most for you right now. Education only, not financial advice.",
      legacyUrl: "https://quiz.menowave.org/results-finances",
    },
    actions: [
      {
        key: "finances.review.v1",
        label: "Spend 15 minutes reviewing one account",
        howTo: "Pick one account and look at it for about 15 minutes. That's it.",
        frequency: { type: "weekly", timesPerWeek: 1 },
      },
      {
        key: "finances.question.v1",
        label: "Write down one financial question or concern",
        howTo: "One question or worry, written down, once a week.",
        frequency: { type: "weekly", timesPerWeek: 1 },
      },
    ],
  },
};

export const isFocusKey = (k: unknown): k is FocusKey =>
  typeof k === "string" && (FOCUS_ORDER as string[]).includes(k);

export const templateByKey = (key: string): ActionTemplate | undefined => {
  for (const f of FOCUS_ORDER) {
    const t = FOCUSES[f].actions.find((a) => a.key === key);
    if (t) return t;
  }
  return undefined;
};
