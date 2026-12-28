/**
 * Every spoken line lives here. Prompts are five words or fewer. Each one has a
 * recording in public/audio/voice, so a changed line needs a new recording.
 * `say` is what the voice is given when the system voice mispronounces the
 * written text ("Neave" should sound like "Neev"). Check both on the phone.
 */
export interface Phrase {
  /** The real words, shown nowhere to the child, used by tests and logs. */
  text: string;
  /** Phonetic override handed to the voice. Falls back to text. */
  say?: string;
}

/** Name overrides applied to any line that has no `say` of its own. */
export const PHONETIC: Record<string, string> = {
  Neave: "Neev",
  Tidey: "Tie dee",
};

export const PHRASES = {
  hello: { text: "Hello Neave!" },
  welcome: { text: "Let's go sailing!" },
  pickIsland: { text: "Pick an island!" },
  tideyHello: { text: "Tidey says hello!" },
  wellDone: { text: "Well done!" },
  // Island names, spoken when an island is chosen.
  cove: { text: "Shells and colours!" },
  shapes: { text: "Ocean shapes!" },
  animals: { text: "Animal friends!" },
  reef: { text: "Rhythm of the reef!" },
  // Colour words (Milestone 2 uses these one at a time).
  red: { text: "Red" },
  orange: { text: "Orange" },
  yellow: { text: "Yellow" },
  green: { text: "Green" },
  blue: { text: "Blue" },
  purple: { text: "Purple" },
  // Counting.
  one: { text: "One" },
  two: { text: "Two" },
  three: { text: "Three" },
  four: { text: "Four" },
  five: { text: "Five" },
  // Ocean Shapes (Milestone 3).
  matchShapes: { text: "Match the shapes!" },
  circle: { text: "Circle" },
  star: { text: "Star" },
  triangle: { text: "Triangle" },
  heart: { text: "Heart" },
  square: { text: "Square" },
  // Animal Friends (Milestone 3).
  meetFriends: { text: "Say hello, friends!" },
  turtle: { text: "Turtle" },
  parrot: { text: "Parrot" },
  dolphin: { text: "Dolphin" },
  whale: { text: "Whale" },
  crab: { text: "Crab" },
  piglet: { text: "Piglet" },
} satisfies Record<string, Phrase>;

export type PhraseId = keyof typeof PHRASES;

const NUMBER_WORDS = ["One", "Two", "Three", "Four", "Five"] as const;

/** Cove colour prompt: "Find the red shell!" Five words or fewer. */
export function findPhrase(colour: string, thing: string): Phrase {
  return { text: `Find the ${colour} ${thing}!` };
}

/** Animal Friends find prompt: "Where is the turtle?" Five words or fewer. */
export function whereIsPhrase(friend: string): Phrase {
  return { text: `Where is the ${friend}?` };
}

/** Cove counting prompt. */
export function loadPhrase(thing: string): Phrase {
  return { text: `Load the ${thing}s!` };
}

/** The spoken number for the nth item loaded, from 0. */
export function numberPhrase(order: number): Phrase {
  return { text: NUMBER_WORDS[Math.max(0, Math.min(NUMBER_WORDS.length - 1, order))] as string };
}

/** The total, spoken once at the end of a counting round: "Three coconuts!" */
export function totalPhrase(n: number, thing: string): Phrase {
  return { text: `${numberPhrase(n - 1).text} ${thing}${n === 1 ? "" : "s"}!` };
}

/** File name of the recorded line: "Find the red shell!" is find-the-red-shell. scripts/make-voice.py expects the same names. */
export function clipId(p: Phrase): string {
  return p.text
    .toLowerCase()
    .replace(/'/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** What the voice should actually be given for this phrase. */
export function spokenText(p: Phrase): string {
  if (p.say) return p.say;
  let out = p.text;
  for (const [name, sound] of Object.entries(PHONETIC)) out = out.split(name).join(sound);
  return out;
}
