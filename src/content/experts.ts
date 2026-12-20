/**
 * Expert roster. Source: "Menowave Expert Bios" Google Doc (read Dec 19 2026).
 * Credentials are copied from that doc only. Never add credentials that aren't in an approved source.
 * `photo` is a square 640px WebP in public/experts/ (interim photos until January shoots); null shows initials.
 */
export type Expert = {
  slug: string;
  name: string;
  credentials: string | null;
  role: string; // short field, shown on cards
  bio: string;
  links: { label: string; url: string }[];
  photo: string | null;
  reviewNote?: string; // staging-only note for founders
};

export const EXPERTS: Expert[] = [
  {
    slug: "suzi-barrett",
    name: "Suzi Barrett",
    credentials: "ACE-CPT",
    role: "Co-founder · Health educator & personal trainer",
    bio: "Suzi Barrett, aka Suzi B, is a health educator, ACE-certified personal trainer, habits coach, and speaker on a mission to redefine how women over 35 approach strength and longevity. Her signature framework: training with your hormones to do less and achieve more.",
    links: [{ label: "menowave.org", url: "https://menowave.org" }],
    photo: "/experts/suzi-barrett.webp",
    reviewNote: "Bio doc lists ACE certification; confirm the short credential line.",
  },
  {
    slug: "jennifer-gilliland",
    name: "Jennifer Gilliland",
    credentials: "RD, LD, PCC, CDCES",
    role: "Co-founder · Registered dietitian & therapist",
    bio: "Jennifer Gilliland is a registered dietitian, licensed therapist, certified diabetes educator, and menopause practitioner who blends clinical medical nutrition therapy with deep emotional healing. She helps women break free from negative self-talk, prioritize self-love, and reclaim their health.",
    links: [{ label: "menowave.org", url: "https://menowave.org" }],
    photo: "/experts/jennifer-gilliland.webp",
  },
  {
    slug: "katie-rossler",
    name: "Katie Rössler",
    credentials: "LPC",
    role: "Relationship strategist & couples counselor",
    bio: "Katie Rössler is a relationship strategist and couples counselor with twenty years of experience working with hundreds of couples. Her core truth: midlife doesn't break relationships, it reveals what was always missing. She hosts the podcast Relationship Reset.",
    links: [{ label: "katierossler.com", url: "https://katierossler.com" }],
    photo: "/experts/katie-rossler.webp",
  },
  {
    slug: "stacy-rocklein",
    name: "Stacy Rocklein",
    credentials: "CPC",
    role: "Relationship coach, speaker & author",
    bio: "Stacy Rocklein is a relationship coach, speaker, and author on a mission to eradicate loneliness. She helps people build, sustain, repair, and nourish their relationships, including the one with themselves. Her book is Forgive Without an Apology.",
    links: [{ label: "stacyrocklein.com", url: "https://stacyrocklein.com" }],
    photo: "/experts/stacy-rocklein.webp",
  },
  {
    slug: "heather-moreno",
    name: "Heather Moreno",
    credentials: "MA, NBC-HWC, LCS",
    role: "Mindset & habits coach",
    bio: "Heather Moreno works with women who are exhausted by the mental noise around weight and food and ready to feel like themselves again. She helps them build the mindset and habits to age strong and live confidently in their bodies.",
    links: [],
    photo: "/experts/heather-moreno.webp",
  },
  {
    slug: "funke-afolabi-brown",
    name: "Dr. Funke Afolabi-Brown",
    credentials: "MD, FAASM",
    role: "Sleep physician · Founder, Restful Sleep MD",
    bio: "Dr. Funke Afolabi-Brown is a triple board-certified sleep physician and the founder of Restful Sleep MD. She trained in sleep medicine at the University of Pennsylvania and helps people make sleep a priority.",
    links: [{ label: "restfulsleepmd.com", url: "https://restfulsleepmd.com" }],
    photo: "/experts/funke-afolabi-brown.webp",
  },
  {
    slug: "lara-heimann",
    name: "Lara Heimann",
    credentials: "PT, LYT",
    role: "Physical therapist & creator of LYT Yoga",
    bio: "Lara Heimann is a practicing physical therapist and yoga teacher of 30 years. She created the LYT Yoga Method, which blends physiology, kinesiology and functional movement, and hosts the Redefining Movement podcast.",
    links: [{ label: "lytyoga.com", url: "https://lytyoga.com" }],
    photo: "/experts/lara-heimann.webp",
  },
  {
    slug: "michelle-dwyer",
    name: "Michelle Dwyer",
    credentials: "MS, NC",
    role: "Holistic health coach & nutrition consultant",
    bio: "Michelle Dwyer is a holistic health coach and certified nutrition consultant specializing in blood sugar regulation, digestive well-being and lifestyle balance. She founded Whole Life Nourishment.",
    links: [{ label: "healthcoachmichelle.com", url: "https://healthcoachmichelle.com" }],
    photo: "/experts/michelle-dwyer.webp",
  },
  {
    slug: "tracy-collum",
    name: "Tracy Collum",
    credentials: "APRN-CNP",
    role: "Nurse practitioner · Remedy Hormone, Health and Wellness",
    bio: "Tracy Collum is an adult-gerontology nurse practitioner with 9 years of experience in preventive wellness. She is certified in hormone replacement therapy and owns Remedy Hormone, Health and Wellness.",
    links: [],
    photo: "/experts/tracy-collum.webp",
    reviewNote: "Bio doc has no website or Instagram yet.",
  },
  {
    slug: "mia-scott",
    name: "Mia Scott",
    credentials: "NP, MSCP",
    role: "Nurse practitioner · Co-founder, Rixa Health",
    bio: "Mia Scott is a nurse practitioner and co-founder of Rixa Health, a virtual practice focused on metabolic and hormone health. She is an MSCP-certified menopause practitioner and co-hosts the podcast Health Without The System.",
    links: [{ label: "rixahealth.com", url: "https://rixahealth.com" }],
    photo: "/experts/mia-scott.webp",
    reviewNote: "Bio doc says 'root-cause approach'; the app avoids root-cause claims, so it's left out here. Confirm credential line.",
  },
  {
    slug: "adrianne-rickson",
    name: "Adrianne Rickson",
    credentials: null,
    role: "Breathwork & metabolic wellness coach",
    bio: "Adrianne Rickson is a transformational and metabolic wellness coach, personal trainer, Reiki Master and breathwork practitioner. She helps women 35+ calm their nervous systems, strengthen their bodies and feel like themselves again.",
    links: [{ label: "YouTube", url: "https://www.youtube.com/@inandoutfitclub3417" }],
    photo: "/experts/adrianne-rickson.webp",
    reviewNote: "Bio doc uses 'your body isn't broken'; brand voice avoids 'broken', so it's left out here.",
  },
  {
    slug: "dalene-higgins",
    name: "Dalene Higgins",
    credentials: null,
    role: "Founder, Elevate Finances",
    bio: "Dalene Higgins is the founder of Elevate Finances and host of the Wealthy After 40 podcast, where she helps Gen X women get clear on their retirement number and build a realistic plan to reach it.",
    links: [{ label: "elevatefinances.us", url: "https://elevatefinances.us" }],
    photo: "/experts/dalene-higgins.webp",
  },
  {
    slug: "marisa-jacobson",
    name: "Marisa Jacobson",
    credentials: "NBC-HWC",
    role: "Health & wellness coach · Menopause coaching specialist",
    bio: "Marisa Jacobson is a board-certified health and wellness coach and Menopause Coaching Specialist with 14 years of experience in nutrition. She helps busy women put themselves back on the list and get their energy back.",
    links: [{ label: "empowerhwcoach.com", url: "https://empowerhwcoach.com" }],
    photo: "/experts/marisa-jacobson.webp",
  },
  {
    slug: "stephanie-rimka",
    name: "Dr. Stephanie Rimka",
    credentials: "DC, BCN",
    role: "Nervous system recovery & neurofeedback",
    bio: "Dr. Stephanie Rimka has 30 years of clinical experience in neurofeedback, functional medicine and nervous system recovery.",
    links: [{ label: "drrimka.com", url: "https://drrimka.com" }],
    photo: "/experts/stephanie-rimka.webp",
  },
];

export const expertBySlug = (slug: string) => EXPERTS.find((e) => e.slug === slug);

export function displayName(e: Expert) {
  return e.credentials ? `${e.name}, ${e.credentials}` : e.name;
}

export function initials(name: string) {
  return name
    .replace(/^Dr\.\s*/, "")
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/** "Suzi", "Jen"-style short name for friendly copy; keeps the title for doctors ("Dr. Funke"). */
export function shortName(e: Expert) {
  const m = e.name.match(/^(Dr\.)\s+(\S+)/);
  return m ? `${m[1]} ${m[2]}` : e.name.split(/\s+/)[0];
}
