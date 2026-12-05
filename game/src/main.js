// LexiChain: boot, rendering and input. The game is a fixed 1280x720 stage,
// scaled to fit the window, so a screenshot at 1280x720 is exactly the game.
// With ?shot=start|play|chain|end the boot stages that scene instead of the
// title and holds it, which is how the entry's screenshots are taken.

import { LETTER_VALUES } from './words.js';
import {
  ROUND_SECONDS, backspace, clearCurrent, createGame, newRack, shuffleRack,
  startGame, submitWord, summary, tick, typeLetter,
} from './logic.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 1) || 1;
const shot = params.get('shot');

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const status = $('status');

function fit() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `scale(${s})`;
}
window.addEventListener('resize', fit);
fit();

const clockEl = $('clock');
const scoreEl = $('score');
const fillEl = $('timerfill');
const badgeEl = $('chainbadge');
const linkEl = $('linkline');
const wcountEl = $('wcount');
const currentEl = $('current');
const gainEl = $('gain');
const messageEl = $('message');
const rackEl = $('rack');
const histEl = $('histlist');

function fmtTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Render the whole board from the logic state. `screen` is title | game | over. */
function render(game, screen) {
  clockEl.textContent = fmtTime(game.timeLeft);
  clockEl.classList.toggle('low', game.timeLeft <= 10 && game.phase === 'playing');
  scoreEl.textContent = String(game.score);
  fillEl.style.width = `${(game.timeLeft / ROUND_SECONDS) * 100}%`;
  fillEl.classList.toggle('low', game.timeLeft <= 10);

  badgeEl.textContent = `CHAIN ×${Math.max(1, game.chain)}`;
  badgeEl.classList.toggle('hot', game.chain >= 2);
  if (game.prevWord === null) {
    linkEl.innerHTML = 'Spell any word to start the chain.';
  } else if (game.linkLetter) {
    linkEl.innerHTML = `Last word <b>${game.prevWord}</b> &middot; link letter <b>${game.linkLetter}</b> &mdash; use it again to grow the chain.`;
  } else {
    linkEl.innerHTML = `Last word <b>${game.prevWord}</b> &mdash; your next word must share a letter with it.`;
  }
  wcountEl.textContent = String(game.words.length);

  // Current-word slots: one per rack tile, filled left to right.
  currentEl.innerHTML = '';
  for (let i = 0; i < 7; i += 1) {
    const slot = document.createElement('div');
    slot.className = 'slot';
    const letter = game.current[i];
    if (letter) {
      slot.classList.add('filled');
      slot.textContent = letter;
      if (game.linkLetter && letter === game.linkLetter && game.prevWord !== null) slot.classList.add('link');
    }
    currentEl.appendChild(slot);
  }

  gainEl.textContent = game.lastGain ? `+${game.lastGain.points}  ·  chain ×${game.lastGain.chain}` : '';
  messageEl.textContent = game.message;
  messageEl.className = game.messageKind === 'err' ? 'err' : game.messageKind === 'ok' ? 'ok' : '';
  messageEl.id = 'message';

  rackEl.innerHTML = '';
  game.rack.forEach((letter, i) => {
    const tile = document.createElement('button');
    tile.className = 'tile';
    tile.textContent = letter;
    const val = document.createElement('small');
    val.textContent = String(LETTER_VALUES[letter] ?? 1);
    tile.appendChild(val);
    if (game.usedIndices.includes(i)) tile.classList.add('used');
    if (game.linkLetter && letter === game.linkLetter && game.prevWord !== null) tile.classList.add('linktile');
    tile.addEventListener('click', () => {
      if (game.phase !== 'playing') return;
      typeLetter(game, letter);
      render(game, 'game');
    });
    rackEl.appendChild(tile);
  });

  histEl.innerHTML = '';
  if (game.words.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'No words yet — the chain starts with you.';
    histEl.appendChild(li);
  } else {
    for (const entry of [...game.words].reverse().slice(0, 8)) {
      const li = document.createElement('li');
      const left = document.createElement('span');
      left.textContent = entry.word + (entry.chain > 1 ? `  ×${entry.chain}` : '');
      if (entry.chain > 1) left.className = 'ch';
      const right = document.createElement('b');
      right.textContent = `+${entry.points}`;
      li.append(left, right);
      histEl.appendChild(li);
    }
  }

  $('title-screen').classList.toggle('hidden', screen !== 'title');
  $('over-screen').classList.toggle('hidden', screen !== 'over');
  if (screen === 'over') {
    const s = summary(game);
    $('finalscore').textContent = String(s.score);
    $('st-words').textContent = String(s.words);
    $('st-best').textContent = s.bestWord ? `${s.bestWord.word} (+${s.bestWord.points})` : '—';
    $('st-chain').textContent = `×${Math.max(1, s.longestChain)}`;
    $('st-acc').textContent = `${s.accuracy}%`;
  }
}

// --- screenshot mode: stage the scene, hold it, say when it is ready ---
if (shot !== null) {
  const staged = stageShot(shot, seed);
  render(staged.game, staged.screen);
  window.__SHOT_READY = true;
  window.addEventListener('resize', () => { fit(); render(staged.game, staged.screen); });
} else {
  // --- the live game ---
  const game = createGame(seed);
  let screen = 'title';
  let lastStatus = '';
  let timer = null;

  function startRound() {
    startGame(game);
    screen = 'game';
    render(game, screen);
    clearInterval(timer);
    timer = setInterval(() => {
      if (tick(game)) {
        clearInterval(timer);
        screen = 'over';
        status.textContent = `Time's up. Final score ${game.score}.`;
      }
      render(game, screen);
    }, 1000);
  }

  $('btn-start').addEventListener('click', startRound);
  $('btn-again').addEventListener('click', startRound);
  $('btn-submit').addEventListener('click', () => {
    if (game.phase !== 'playing') return;
    submitWord(game);
    render(game, screen);
  });
  $('btn-clear').addEventListener('click', () => { clearCurrent(game); render(game, screen); });
  $('btn-shuffle').addEventListener('click', () => { shuffleRack(game); render(game, screen); });
  $('btn-newrack').addEventListener('click', () => { newRack(game); render(game, screen); });

  window.addEventListener('keydown', (e) => {
    const k = e.key;
    if (screen === 'title' && (k === 'Enter' || k === ' ')) { e.preventDefault(); startRound(); return; }
    if (screen === 'over' && k === 'Enter') { startRound(); return; }
    if (game.phase !== 'playing') return;
    if (/^[a-zA-Z]$/.test(k)) { typeLetter(game, k); render(game, screen); }
    else if (k === 'Enter') { submitWord(game); render(game, screen); }
    else if (k === 'Backspace') { e.preventDefault(); backspace(game); render(game, screen); }
    else if (k === 'Escape') { clearCurrent(game); render(game, screen); }
  });

  render(game, screen);
  // Announce score changes for screen readers.
  setInterval(() => {
    if (game.phase !== 'playing') return;
    const msg = `Score ${game.score}, ${game.timeLeft} seconds left, ${game.words.length} words.`;
    if (msg !== lastStatus) { lastStatus = msg; status.textContent = msg; }
  }, 5000);
}
