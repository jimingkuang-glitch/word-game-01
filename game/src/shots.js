// The screenshot scenes behind ?shot=start|play|chain|end&seed=N. Each one plays
// the real game through its logic module — real words, real scoring, real clock
// — until it reaches the moment its name promises, so a screenshot is the game
// itself at that moment, and the same seed always stages the same frame.

import { WORDS, LETTER_VALUES } from './words.js';
import { basePoints, createGame, sharedLetters, spellFromRack, startGame, submitWord, tick, typeLetter } from './logic.js';

// Candidate words in a fixed order: longest and highest-scoring first, so the
// staged play looks like a good player, and the same seed always picks the same.
const CANDIDATES = [...WORDS].sort((a, b) =>
  b.length - a.length || basePoints(b.toUpperCase()) - basePoints(a.toUpperCase()) || (a < b ? -1 : 1));

/**
 * Find a word the game will accept right now: in the dictionary, spellable
 * from the rack, not played yet, and (from the second word on) sharing a
 * letter with the previous word. With `keepLink`, prefer words carrying the
 * current link letter so the chain keeps growing.
 */
function findWord(game, keepLink) {
  const prev = game.prevWord;
  const link = game.linkLetter;
  const ok = (w) => {
    if (w.length < 3 || game.found.has(w.toUpperCase())) return false;
    if (spellFromRack(w.toUpperCase(), game.rack) === null) return false;
    if (prev !== null && sharedLetters(w.toUpperCase(), prev).length === 0) return false;
    return true;
  };
  if (keepLink && link) {
    const riding = CANDIDATES.find((w) => w.includes(link.toLowerCase()) && ok(w));
    if (riding) return riding;
  }
  return CANDIDATES.find(ok) ?? null;
}

/** Type `word` letter by letter, then submit it; returns whether it was accepted. */
function playWord(game, word) {
  for (const letter of word.toUpperCase()) {
    if (!typeLetter(game, letter)) return false;
  }
  return submitWord(game).ok;
}

/** Play up to `n` words, riding the link letter when asked. Returns how many landed. */
function playWords(game, n, keepLink) {
  let played = 0;
  for (let i = 0; i < n; i += 1) {
    const word = findWord(game, keepLink);
    if (word === null) break;
    if (!playWord(game, word)) break;
    played += 1;
  }
  return played;
}

/**
 * Stage the named scene on a fresh game of `seed` and say what to draw:
 * { game, screen }.
 */
export function stageShot(name, seed) {
  const game = createGame(seed);
  if (name === 'start') {
    // Title screen over a fresh rack, nobody playing yet.
    return { game, screen: 'title' };
  }
  startGame(game);
  if (name === 'play') {
    // Mid-round: three words banked, a fourth half-typed, clock at ~0:52.
    playWords(game, 3, false);
    const next = findWord(game, false);
    if (next) {
      for (const letter of next.toUpperCase().slice(0, 3)) typeLetter(game, letter);
    }
    game.timeLeft = 52;
    return { game, screen: 'game' };
  }
  if (name === 'chain') {
    // The chain at full stretch: seven words riding one link letter, chain x5,
    // clock at ~0:31, the next word half-typed on the same link.
    playWords(game, 7, true);
    const next = findWord(game, true);
    if (next) {
      for (const letter of next.toUpperCase().slice(0, 3)) typeLetter(game, letter);
    }
    game.timeLeft = 31;
    return { game, screen: 'game' };
  }
  // end: a real round played out — words banked, then the clock run to zero.
  playWords(game, 8, true);
  while (!tick(game)) { /* run the clock out for real */ }
  return { game, screen: 'over' };
}
