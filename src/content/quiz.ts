/**
 * Versioned quiz config. v1 = exact legacy wording (Appendix A), kept for regression only.
 * v2 = shortened quiz (handoff section 5). Wording approved by Jen and Suzi on Dec 20 2026.
 * Questions reworded Dec 23 2026 (Suzi): one tense, "in the past month" inside each question. Answer
 * labels are unchanged on purpose: their ids come from the labels, so saved answers stay valid.
 * Item ids are stable: never renumber or reuse an id. Add new items with new ids.
 */
import type { FocusKey } from "./focuses";

export type QuizItem = { id: string; label: string; short?: string };
export type QuizCategory = { key: FocusKey; question: string; items: QuizItem[] };
export type QuizVersion = { version: string; status: "legacy" | "draft" | "approved"; categories: QuizCategory[] };

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

/** A label, or [original label, her words]: the id (and the results sentence) keep the original. */
type Label = string | [string, string];
const cat = (key: FocusKey, question: string, labels: Label[]): QuizCategory => ({
  key,
  question,
  items: labels.map((l) => (typeof l === "string" ? { id: `${key}.${slug(l)}`, label: l } : { id: `${key}.${slug(l[0])}`, label: l[1], short: l[0] })),
});

// Dec 30 2026 (Suzi approved): answers in her own words; "Low or hopeless mood" unchanged (crisis help).
export const QUIZ_V2: QuizVersion = {
  version: "v2-2026-12-20",
  status: "approved",
  categories: [
    cat("fitness", "How does your body feel when you move these days?", [["Feeling weaker", "My body feels weaker than it used to"], ["Changes in body shape", "My shape is changing"], ["Stiffness or aches", "I'm stiff and achy"], ["More tired with activity", "Things that used to be easy now wipe me out"], ["Slower recovery", "It takes me days to bounce back"], ["Balance concerns", "I feel less steady on my feet"], ["Pelvic floor concerns", "I leak a little, or something feels off down there"]]),
    cat("nervous", "How calm or overwhelmed have you felt in the past month?", [["Feeling on edge", "I'm on edge for no clear reason"], ["Difficulty winding down", "I can't switch off, even when I'm exhausted"], ["Brain fog", "My brain feels foggy"], ["Irritability", "Little things set me off"], ["Feeling overwhelmed", "It all feels like too much"], ["Feeling unlike yourself", "I don't feel like myself"]]),
    cat("sleep", "How well have you slept in the past 30 days?", [["Night sweats", "I wake up hot and sweaty"], ["Waking during the night", "I'm up in the middle of the night, wide awake"], ["Trouble falling asleep", "I can't fall asleep"], ["Light or broken sleep", "My sleep is light and broken"], ["Waking unrefreshed", "I slept, but I'm still exhausted"], ["Needing the bathroom at night", "I'm up to pee at night"]]),
    cat("mindset", "What has made it hard to stay consistent recently?", [["Starting strong then losing momentum", "I start strong, then fizzle out"], ["Knowing what to do but struggling to follow through", "I know what to do, I just don't do it"], ["Decision fatigue", "I can't decide one more thing today"], ["Doubting myself", "I doubt I can actually do this"], ["Not enough time", "There's no time left for me"], ["All-or-nothing thinking", "If I can't do it perfectly, I don't do it at all"]]),
    cat("nutrition", "How are food and energy affecting you right now?", [["Energy dips", "My energy crashes during the day"], ["Cravings", "The cravings win"], ["Feeling unsure what to eat", "I don't know what to eat anymore"], ["Changes in body shape", "My clothes fit differently"], ["Food guilt", "I feel guilty about what I eat"], ["Feeling uncomfortable in my body", "I don't feel at home in my body"]]),
    cat("hormones", "What physical changes have you noticed this past month?", ["Hot flashes or night sweats", ["Fatigue", "I'm tired all the time"], ["Brain fog", "My brain feels foggy"], ["Changes in periods", "My periods are changing"], ["Mood changes", "My moods swing out of nowhere"], ["Unexpected body changes", "My body is doing things I don't recognize"], ["Feeling dismissed about health concerns", "I've been brushed off by a doctor"]]),
    cat("relationships", "How supported and connected have you felt in the past month?", [["Feeling alone", "I feel alone in this"], ["Carrying too much mental load", "I'm the one keeping track of everything"], ["Difficulty asking for help", "I find it hard to ask for help"], ["Unspoken resentment", "I'm quietly resentful"], ["Feeling disconnected", "I feel far from the people I love"], ["Repeating difficult communication patterns", "We keep having the same fight"]]),
    cat("emotional", "How have you been feeling emotionally lately?", [["More irritable or angry", "I'm snapping more than I want to"], ["Emotional exhaustion", "I'm emotionally running on empty"], ["Anxiety", "I feel anxious a lot"], "Low or hopeless mood", ["Critical self-talk", "I'm so hard on myself"], ["Feeling unseen or misunderstood", "No one really sees what I'm going through"]]),
    cat("finances", "How has money stress affected you recently?", [["Avoiding looking at money", "I avoid looking at my accounts"], ["Worry about retirement", "I worry about having enough later"], ["Unsure where to start", "I don't know where to start"], ["Comparing myself to others", "I compare myself to people who seem further ahead"], ["Feeling stuck", "I feel stuck with money"], ["Feeling overwhelmed by decisions", "Money decisions overwhelm me"]]),
  ],
};

/** Exact legacy wording, Appendix A. Regression reference only; not shown to users. */
export const QUIZ_V1: QuizVersion = {
  version: "v1-legacy",
  status: "legacy",
  categories: [
    cat("fitness", "When it comes to your fitness, have you experienced:", ["Sudden or stubborn belly fat", 'Loss of muscle tone (feeling or looking "soft")', "A shift toward a midsection-heavy body shape", "Widespread joint stiffness and deep muscle aches", "Sudden loss of strength and muscle mass", "Fatigue and a drop in cardio stamina", "Injuries that never heal, slow recovery", "Exercise-triggered hot flashes", "Pelvic floor weakness or leakage", "Decreased balance and stability"]),
    cat("nervous", "When it comes to stress and your nervous system, have you experienced:", ["Sleeplessness", "Anxiety", "Waking around 3 am", "Brain fog", "Irritability", "Low mood or depression", "Feeling lost or no longer needed", "Weight gain", "Loss of sexual feelings", 'Wanting to feel like your "old self" again']),
    cat("sleep", "When it comes to your sleep, have you experienced:", ["Night sweats (waking up hot, damp, or soaked)", "Waking at 2 to 4 am and unable to drift back off", "Trouble falling asleep, with a racing mind even when tired", "Lighter, more broken sleep", "Waking up unrefreshed despite a full night in bed", "Anxiety or a racing mind at night", "Needing to pee at night (nocturia)"]),
    cat("mindset", "When it comes to staying consistent, have you experienced:", ["Knowing what to do, but not doing it consistently", "Starting strong, then falling back into old patterns", "Constantly worrying about what you should or shouldn't eat", "Going back and forth on decisions all day", 'Telling yourself you "deserve a treat" after a good day', 'Telling yourself "this one thing won\'t matter"', "Doubting this time will be any different", "Being too busy for healthy intentions to stick", "Waking up motivated, wondering where the day went", "Making promises to yourself you don't keep"]),
    cat("nutrition", "When it comes to your nutrition and body image, have you experienced:", ["The scale won't move even though you are eating the same as always", "Weight settling in your belly for the first time", "Clothes that fit for years suddenly don't", "Avoiding mirrors or full-length photos", "Feeling like a stranger in your own body", "Energy crashes by 2 pm no matter how much you sleep", "Cravings you can't seem to outrun", 'Comparing your body to "who you used to be"', 'Feeling guilty for eating, even when eating "healthy"', "Dressing to hide instead of dressing to feel good"]),
    cat("hormones", "When it comes to the root cause of your symptoms, have you experienced:", ["Unexplained weight gain or trouble losing it", "Persistent fatigue and low energy", "Brain fog and poor concentration", "Hot flashes and night sweats", "Poor sleep or waking through the night", "Mood swings, anxiety, or irritability", "Feeling unlike yourself", "Low libido or vaginal dryness", "Irregular, heavy, or painful periods", 'Feeling dismissed because your labs are "normal"']),
    cat("relationships", "When it comes to your relationship with your partner, have you experienced:", ["Feeling more like roommates than partners", "Carrying the mental load of the relationship alone", "Wanting to raise a topic of conversation but not knowing how", "Making changes quietly and resenting the silence", "Feeling like you have to justify every request for help", "Your partner seeming checked out or indifferent", 'Avoiding the conversation ("it\'s easier to just do it")', 'Feeling alone even though nothing is "technically" wrong', "Old communication patterns resurfacing", 'A quiet "is this it?" feeling about the relationship']),
    cat("emotional", "When it comes to your emotions day to day, have you experienced:", ["Uncharacteristic rage", "Decision fatigue", "Increased anxiety", "Task overwhelm", "Frustration and resentment", "Critical self-judgment", "Mental and emotional exhaustion", "Feeling hopeless and unmotivated", "Feeling unseen or misunderstood", "Feeling like you're losing your mind"]),
    cat("finances", "When it comes to your money and retirement, have you experienced:", ["Avoiding the numbers (putting off checking balances or statements)", "Frustration that nothing you try seems to change anything", 'Anxiety about retirement, wondering "am I going to be okay?"', "Comparing your progress to friends, siblings, or people online", "Not knowing what to do first, so ending up doing nothing", "Feeling stuck in research mode instead of taking action"]),
  ],
};

export const CURRENT_QUIZ = QUIZ_V2;
export const QUIZ_VERSIONS: Record<string, QuizVersion> = {
  [QUIZ_V1.version]: QUIZ_V1,
  [QUIZ_V2.version]: QUIZ_V2,
};

/** Item ids that should surface help resources right away, for every tier. DRAFT, needs clinical review. */
export const SAFETY_ITEM_IDS = new Set<string>(["emotional.low-or-hopeless-mood", "emotional.feeling-hopeless-and-unmotivated"]);

export const REFERRAL_SOURCES = [
  "Facebook Group: Menopause Support",
  "Facebook Group: Menopause Weight Loss",
  "Facebook Post or Feed",
  "Skool Community",
  "Email",
  "Instagram",
  "TikTok",
  "Podcast or YouTube",
  "Friend / Word of Mouth",
  "Other",
] as const;
