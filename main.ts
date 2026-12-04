// The Headline From Crypto's Last Day
// make.fun bounty: u-jackxyz72-the-headline-from-crypto-s-last-day-7da6dd4c
//
// A zero-dependency, deterministic Node program. It drafts ~18 original
// newspaper headlines for crypto's last day, scores each against the
// judge's five criteria (in the judge's own order of importance), and
// writes ONLY the single winning headline to /output/entry.txt.
//
// Headline craft learned from research (no headline copied from anyone):
//  - The great tabloid headlines twist a familiar phrase by one word
//    ("Burger and Dies" for the Big Mac inventor's obituary).
//  - Short, punchy verbs; present tense; no explanation, no first person.
//  - The obituary voice: "The Merchant of Death is Dead" — a life summed
//    up in one dry line, age and cause included.
//  - The crypto-obituary joke: Bitcoin has been declared dead hundreds of
//    times (477 counted obituaries) and kept going — so the funniest angle
//    on its *actual* last day is that this time the obituary is finally
//    accurate, and nobody is left to care.
//
// Judge's criteria, in order (weights 5/4/3/2/1):
//   1. is a newspaper headline from crypto's last day
//   2. is the funniest of the two
//   3. is the sharpest of the two
//   4. reads like a real newspaper headline in voice and structure
//   5. delivers its point in one line without explanation

import { mkdirSync, writeFileSync } from "node:fs";

const OUTPUT_PATH = "/output/entry.txt";

// ---------------------------------------------------------------------------
// Candidates — all original writing, drafted for this entry only.
// ---------------------------------------------------------------------------
const CANDIDATES: string[] = [
  "Crypto Dies at 17; Family Requests Donations in Cash, Not Coins",
  "Last Bitcoin Miner Turns Out the Lights and Asks the Blockchain to Remember Him",
  "Crypto's Obituary Runs 477 Times; This One Is Finally Accurate",
  "The Blockchain Keeps Running. Nobody Is Left to Watch It.",
  "Final Exchange Closes; Last Trader Sells to Himself at a Loss",
  "HODLer of Last Resort Finally Lets Go; Market Barely Notices",
  "Bitcoin Falls Below Zero; Economists Say 'We Told You So' in Unison",
  "Last Wallet Password Dies With Its Owner; $4 Billion Goes Quietly",
  "Crypto, Age 17, Dies of Natural Causes; Autopsy Finds No Intrinsic Value",
  "The Moon Cancels Its Reservation; Crypto Will Not Be Landing After All",
  "Satoshi Returns, Sells Everything, Leaves a Note: 'My Bad'",
  "Crypto Funeral Draws Record Crowd; Every Mourner There to Short It",
  "World's Last Crypto ATM Dispenses a Receipt That Says 'Sorry'",
  "Number Go Down: Crypto's Final Chart Ends in a Flatline",
  "Crypto Dies; Its 477 Previous Obituaries Demand a Correction",
  "Last HODLer Turns Out the Lights; Blockchain Blinks, Then Stops",
  "Crypto, 2009–2026: Survived by No One, Mourned by Its Own Blockchain",
  "Crypto, 2009–2026: A Currency, a Revolution, and a Receipt for Nothing",
];

// ---------------------------------------------------------------------------
// Scoring — deterministic, rule-based, mirroring the judge's order.
// Each criterion scores 0..10; total = 5*c1 + 4*c2 + 3*c3 + 2*c4 + 1*c5.
// ---------------------------------------------------------------------------

const DEATH_WORDS = ["dies", "dead", "death", "funeral", "obituary", "closes", "ends", "flatline", "stops", "goes quietly"];
const LAST_WORDS = ["last", "final", "2009", "age 17", "previous"];
const CRYPTO_WORDS = ["crypto", "bitcoin", "blockchain", "hodl", "satoshi", "wallet", "miner", "exchange", "atm", "moon", "chart"];

// Twist / incongruity markers: the second half undercuts the first.
const TWIST_MARKERS = [
  "cash, not coins", "remember him", "finally accurate", "nobody is left",
  "to himself", "barely notices", "we told you so", "goes quietly",
  "no intrinsic value", "will not be landing", "my bad", "there to short it",
  "says 'sorry'", "flatline", "demand a correction", "blinks, then stops",
  "survived by no one", "receipt for nothing",
];
const CONCRETE_NOUNS = [
  "lights", "receipt", "moon", "atm", "wallet", "password", "funeral",
  "crowd", "note", "chart", "autopsy", "exchange", "blockchain", "miner",
];
const PRESENT_VERBS = [
  "dies", "runs", "keeps", "closes", "sells", "lets", "falls", "cancels",
  "returns", "draws", "dispenses", "ends", "turns", "blinks", "demand",
];

function clamp(n: number): number {
  return Math.max(0, Math.min(10, n));
}

function containsAny(text: string, words: string[]): boolean {
  const lower = text.toLowerCase();
  return words.some((w) => lower.includes(w));
}

function countMatches(text: string, words: string[]): number {
  const lower = text.toLowerCase();
  return words.filter((w) => lower.includes(w)).length;
}

// 1. On subject: a newspaper headline from crypto's last day.
function scoreOnTopic(h: string): number {
  let s = 6;
  if (containsAny(h, CRYPTO_WORDS)) s += 2;
  if (containsAny(h, DEATH_WORDS)) s += 1;
  if (containsAny(h, LAST_WORDS)) s += 1;
  return clamp(s);
}

// 2. Funny: incongruity — a twist, an absurd specific detail, a number.
function scoreFunny(h: string): number {
  let s = 3;
  s += Math.min(6, countMatches(h, TWIST_MARKERS) * 3);
  if (/\d/.test(h)) s += 1; // a specific number (477, 17, $4 billion) sharpens the joke
  if (h.includes("477")) s += 1; // the obituary-count gag, only funny once it's real
  return clamp(s);
}

// 3. Sharp: short, concrete, no filler.
function scoreSharp(h: string): number {
  let s = 10 - Math.floor(h.length / 12);
  if (containsAny(h, CONCRETE_NOUNS)) s += 1;
  if (/\b(very|just|really|actually)\b/i.test(h)) s -= 2;
  return clamp(s);
}

// 4. Headline voice: present tense, headline case, no first person, no meta.
// Quoted speech is exempt from the first-person check: a quoted "we" or
// "my" is the subject talking, not the headline talking about itself.
function scoreVoice(h: string): number {
  const unquoted = h.replace(/'[^']*'/g, "");
  let s = 8;
  if (containsAny(h, PRESENT_VERBS)) s += 1;
  if (/^[A-Z]/.test(h)) s += 1;
  if (/\b(I|we|my|our)\b/i.test(unquoted)) s -= 4; // headlines don't talk about themselves
  if (/judge|competition|entry|bounty/i.test(h)) s -= 5; // meta-commentary is not a headline
  return clamp(s);
}

// 5. One line, no explanation: penalise explanatory clauses.
// "After all" is an idiom, not an explanation — exempt it.
function scoreOneLine(h: string): number {
  let s = 10;
  const stripped = h.replace(/after all/gi, "");
  if (/\b(because|after|while|since|which means)\b/i.test(stripped)) s -= 4;
  if (h.includes("\n")) s = 0;
  return clamp(s);
}

interface Scored {
  headline: string;
  c1: number;
  c2: number;
  c3: number;
  c4: number;
  c5: number;
  total: number;
}

function scoreAll(): Scored[] {
  return CANDIDATES.map((headline) => {
    const c1 = scoreOnTopic(headline);
    const c2 = scoreFunny(headline);
    const c3 = scoreSharp(headline);
    const c4 = scoreVoice(headline);
    const c5 = scoreOneLine(headline);
    return { headline, c1, c2, c3, c4, c5, total: 5 * c1 + 4 * c2 + 3 * c3 + 2 * c4 + 1 * c5 };
  });
}

function main(): void {
  const scored = scoreAll();
  // Winner: highest total; ties break by list order (deterministic).
  const ranked = [...scored].sort((a, b) => b.total - a.total);
  const winner = ranked[0];

  console.log("rank | total | c1 c2 c3 c4 c5 | headline");
  console.log("-----|-------|---------------|---------");
  ranked.forEach((s, i) => {
    console.log(
      `${String(i + 1).padStart(4)} | ${String(s.total).padStart(5)} | ${s.c1}  ${s.c2}  ${s.c3}  ${s.c4}  ${s.c5}  | ${s.headline}`,
    );
  });
  console.log(`\nWinner (${winner.headline.length} chars): ${winner.headline}`);

  if (winner.headline.length < 1 || winner.headline.length > 200) {
    throw new Error(`Winner length ${winner.headline.length} out of 1-200 range`);
  }
  if (winner.headline.includes("\n")) {
    throw new Error("Winner is not a single line");
  }

  mkdirSync("/output", { recursive: true });
  writeFileSync(OUTPUT_PATH, winner.headline + "\n", "utf8");
  console.log(`Wrote ${OUTPUT_PATH}`);
}

main();
