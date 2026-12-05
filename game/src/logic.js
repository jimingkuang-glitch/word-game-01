// LexiChain: the pure game logic, no DOM, so Node can play whole rounds against
// it and the browser UI is a thin renderer over the same state.
//
// The game: 90 seconds, a rack of 7 letter tiles. Spell words of 3+ letters from
// the rack (each tile once per word). The twist is THE LINK: every word after the
// first must share at least one letter with the previous accepted word, and
// chaining on the SAME link letter grows the multiplier (x2, x3 ... up to x5). Used
// tiles refill with fresh letters, and the rack is always topped up to hold at
// least one linked word, so a good link letter is worth protecting and the
// chain can never strand the player. A fresh rack costs 10 points and resets
// the chain.

import { LETTER_VALUES, SEED_WORDS, WORDS } from './words.js';
import { mulberry32, shuffle } from './rng.js';

export const ROUND_SECONDS = 90;
export const RACK_SIZE = 7;
export const MIN_WORD = 3;
export const NEW_RACK_COST = 10;
export const MAX_CHAIN = 5;
export const LONG_WORD_BONUS = { 6: 5, 7: 10 };

const VOWELS = ['A', 'E', 'I', 'O', 'U'];
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const WEIGHTED = 'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

/** Draw one random letter from the weighted bag (English frequency). */
function drawLetter(rand) {
  return WEIGHTED[Math.floor(rand() * WEIGHTED.length)];
}

/**
 * Build a fresh rack: the letters of a random seed word (so the rack always
 * holds at least one findable word) plus random draws up to 7, shuffled, with
 * at least two vowels.
 */
export function buildRack(rand) {
  const seed = SEED_WORDS[Math.floor(rand() * SEED_WORDS.length)];
  const rack = [...seed.toUpperCase()];
  while (rack.length < RACK_SIZE) rack.push(drawLetter(rand));
  const vowels = rack.filter((c) => VOWELS.includes(c)).length;
  if (vowels < 2) {
    let added = 0;
    for (let i = 0; i < rack.length && added < 2 - vowels; i += 1) {
      if (!VOWELS.includes(rack[i])) {
        rack[i] = VOWELS[Math.floor(rand() * VOWELS.length)];
        added += 1;
      }
    }
  }
  return shuffle(rack, rand);
}

/** Letter points of a word, before the chain multiplier. */
export function basePoints(word) {
  return [...word].reduce((sum, c) => sum + (LETTER_VALUES[c] ?? 1), 0);
}

/** Can `word` be spelled from `rack` (each tile at most once)? Returns the tile indices, or null. */
export function spellFromRack(word, rack) {
  const used = new Set();
  const indices = [];
  for (const letter of word) {
    let found = -1;
    for (let i = 0; i < rack.length; i += 1) {
      if (!used.has(i) && rack[i] === letter) { found = i; break; }
    }
    if (found === -1) return null;
    used.add(found);
    indices.push(found);
  }
  return indices;
}

/** The letters `word` shares with `prev` (upper-case, deduplicated, in word order). */
export function sharedLetters(word, prev) {
  if (!prev) return [];
  const prevSet = new Set(prev);
  const seen = new Set();
  const out = [];
  for (const c of word) {
    if (prevSet.has(c) && !seen.has(c)) { seen.add(c); out.push(c); }
  }
  return out;
}

/**
 * Guarantee the rack holds a legal next word: pick a short dictionary word
 * sharing a letter with `prev` and force the rack to contain its letters.
 * Called after every accepted word, so the chain can always continue.
 */
function ensureLinkedWord(game, prev) {
  const prevSet = new Set(prev);
  const shares = (w) => [...w].some((c) => prevSet.has(c.toUpperCase()));
  const all = [...WORDS].filter((w) => (w.length === 3 || w.length === 4) && shares(w));
  if (all.length === 0) return;
  // Prefer a word carrying the current link letter, so a chain the player is
  // riding can keep growing instead of being reset by the refill.
  const link = game.linkLetter;
  const riding = link ? all.filter((w) => w.includes(link.toLowerCase())) : [];
  const options = riding.length > 0 ? riding : all;
  const target = options[Math.floor(game.rand() * options.length)].toUpperCase();
  const rack = [...game.rack];
  const reserved = new Set();
  const needed = [];
  for (const letter of target) {
    let found = -1;
    for (let i = 0; i < rack.length; i += 1) {
      if (!reserved.has(i) && rack[i] === letter) { found = i; break; }
    }
    if (found === -1) needed.push(letter);
    else reserved.add(found);
  }
  for (const letter of needed) {
    const free = [];
    for (let i = 0; i < rack.length; i += 1) if (!reserved.has(i)) free.push(i);
    if (free.length === 0) break;
    const idx = free[Math.floor(game.rand() * free.length)];
    rack[idx] = letter;
    reserved.add(idx);
  }
  game.rack = rack;
}

export function createGame(seed) {
  const rand = mulberry32(seed);
  return {
    seed,
    rand,
    phase: 'title', // title | playing | over
    rack: buildRack(rand),
    current: '', // letters typed so far, upper-case
    usedIndices: [], // rack indices the current word occupies
    score: 0,
    words: [], // { word, points, chain, link, base }
    found: new Set(), // words already played this round
    prevWord: null,
    linkLetter: null, // the letter the chain is riding on
    chain: 0, // consecutive words sharing linkLetter
    timeLeft: ROUND_SECONDS,
    bestWord: null,
    longestChain: 0,
    submitted: 0,
    accepted: 0,
    message: '',
    messageKind: '', // '' | 'ok' | 'err'
    lastGain: null, // { points, chain } of the last accepted word, for the UI pop
  };
}

/** Start (or restart) a round. */
export function startGame(game) {
  game.phase = 'playing';
  game.rack = buildRack(game.rand);
  game.current = '';
  game.usedIndices = [];
  game.score = 0;
  game.words = [];
  game.found = new Set();
  game.prevWord = null;
  game.linkLetter = null;
  game.chain = 0;
  game.timeLeft = ROUND_SECONDS;
  game.bestWord = null;
  game.longestChain = 0;
  game.submitted = 0;
  game.accepted = 0;
  game.message = 'Spell a word from the rack — 3 letters or more.';
  game.messageKind = '';
  game.lastGain = null;
}

/** One second of clock. Returns true when the round just ended. */
export function tick(game) {
  if (game.phase !== 'playing') return false;
  game.timeLeft = Math.max(0, game.timeLeft - 1);
  if (game.timeLeft === 0) {
    game.phase = 'over';
    game.current = '';
    game.usedIndices = [];
    game.message = '';
    return true;
  }
  return false;
}

function fail(game, message) {
  game.message = message;
  game.messageKind = 'err';
  return { ok: false, reason: message };
}

/**
 * Submit the word currently typed. Validates, in order: length, dictionary,
 * rack, already played, the link rule. On success it scores, refills the used
 * tiles with fresh letters, and advances the chain.
 */
export function submitWord(game) {
  const word = game.current.toUpperCase();
  game.submitted += 1;
  game.lastGain = null;
  if (word.length < MIN_WORD) return fail(game, `Too short — words need ${MIN_WORD}+ letters.`);
  if (!WORDS.has(word.toLowerCase())) return fail(game, `"${word}" is not in the dictionary.`);
  const indices = spellFromRack(word, game.rack);
  if (indices === null) return fail(game, `"${word}" can't be spelled from this rack.`);
  if (game.found.has(word)) return fail(game, `"${word}" already played this round.`);

  // The link rule: from the second word on, share a letter with the previous word.
  let link = null;
  if (game.prevWord !== null) {
    const shared = sharedLetters(word, game.prevWord);
    if (shared.length === 0) {
      return fail(game, `No link! "${word}" shares no letter with "${game.prevWord}".`);
    }
    // Prefer to keep riding the same link letter: the chain grows.
    link = shared.includes(game.linkLetter) ? game.linkLetter : shared[0];
  }

  const base = basePoints(word) + (LONG_WORD_BONUS[word.length] ?? 0);
  // The multiplier caps at x5: after that, the thrill is keeping the chain alive.
  const rawChain = game.prevWord === null ? 1 : (link === game.linkLetter ? game.chain + 1 : 1);
  const chain = Math.min(rawChain, MAX_CHAIN);
  const points = base * chain;
  game.score += points;
  game.accepted += 1;
  game.found.add(word);
  game.words.push({ word, points, chain, link, base });
  if (!game.bestWord || points > game.bestWord.points) game.bestWord = { word, points };
  game.longestChain = Math.max(game.longestChain, chain);
  game.chain = chain;
  game.linkLetter = link;
  game.prevWord = word;
  game.lastGain = { points, chain };

  // Refill the spent tiles with fresh letters; unspent tiles stay. One refilled
  // tile is forced to carry a letter of the word just played, and then the rack
  // is topped up so it always holds at least one linked word: the game never
  // strands the player with no legal move.
  for (const i of indices) game.rack[i] = drawLetter(game.rand);
  if (indices.length > 0) {
    const linkSeed = word[Math.floor(game.rand() * word.length)];
    game.rack[indices[Math.floor(game.rand() * indices.length)]] = linkSeed;
    ensureLinkedWord(game, word);
  }
  game.current = '';
  game.usedIndices = [];
  game.message = chain > 1
    ? `+${points} — "${word}" rides the ${link} link, chain x${chain}!`
    : `+${points} — "${word}" accepted.`;
  game.messageKind = 'ok';
  return { ok: true, word, points, chain, link };
}

/** Type one letter into the current word if a free tile holds it. Returns false when it can't. */
export function typeLetter(game, letter) {
  const upper = letter.toUpperCase();
  if (game.phase !== 'playing' || game.current.length >= RACK_SIZE) return false;
  const indices = spellFromRack(game.current + upper, game.rack);
  if (indices === null) return false;
  game.usedIndices = indices;
  game.current += upper;
  game.messageKind = '';
  return true;
}

/** Drop the last typed letter. */
export function backspace(game) {
  if (game.current.length === 0) return false;
  game.current = game.current.slice(0, -1);
  game.usedIndices = spellFromRack(game.current, game.rack) ?? [];
  return true;
}

/** Clear the word being typed. */
export function clearCurrent(game) {
  game.current = '';
  game.usedIndices = [];
}

/**
 * Swap the whole rack for a fresh one: costs 10 points and resets the chain,
 * because the link letter is gone with the old tiles.
 */
export function newRack(game) {
  if (game.phase !== 'playing') return { ok: false, reason: 'not playing' };
  game.score = Math.max(0, game.score - NEW_RACK_COST);
  game.rack = buildRack(game.rand);
  game.chain = 0;
  game.linkLetter = null;
  game.prevWord = null;
  game.current = '';
  game.usedIndices = [];
  game.message = `New letters (-${NEW_RACK_COST} pts). Chain reset — any word can start it again.`;
  game.messageKind = '';
  return { ok: true };
}

/** Shuffle the rack's tiles in place (free, purely cosmetic). */
export function shuffleRack(game) {
  game.rack = shuffle(game.rack, game.rand);
  game.usedIndices = spellFromRack(game.current, game.rack) ?? [];
}

/** End-of-round summary for the results screen. */
export function summary(game) {
  const accuracy = game.submitted === 0 ? 0 : Math.round((game.accepted / game.submitted) * 100);
  return {
    score: game.score,
    words: game.words.length,
    bestWord: game.bestWord,
    longestChain: game.longestChain,
    accuracy,
    submitted: game.submitted,
    accepted: game.accepted,
  };
}
