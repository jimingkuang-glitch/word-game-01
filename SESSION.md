# Session record — LexiChain

This entry was built in one AI-assisted session on 2026-12-04 (Asia/Shanghai), after
the competition opened (2026-12-02 19:40 UTC), by the account's own coding agent working from
the brief on the bounty page. The full machine-readable transcripts of the session are
handed in with the entry as its transcript bundle; this file is the human-readable
summary of the same session.

## What happened, in order

1. **Read the spec first.** The agent opened the bounty page
   (make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) and the
   competition's requirements document
   (make.fun/api/competitions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/requirements).
   From those it took the deliverables: `main.ts` at the root (Node 22, run as
   `node /bot/main.ts` in a no-network sandbox), `vendor/makefun-game.ts` copied from the
   kit unchanged, the game as static files under `game/`, 3–4 real screenshots under
   `screenshots/` (JPEG, each ≤ 256 KiB, first by name is the cover), an OSI license,
   and the session transcripts. The kit's hand-in machinery was reused from the
   account's earlier racing-game entry (same kit lineage): `main.ts`, `serve.ts` and
   `vendor/makefun-game.ts` are the kit's files, the MIT `LICENSE` the kit's.
2. **Designed an original game.** "LexiChain": a 90-second word race with one twist —
   the LINK. Every word after the first must share a letter with the previous accepted
   word, and riding the same link letter grows the chain multiplier (×2 … ×5).
   Used tiles refill with fresh letters and the rack is always topped up to hold a
   linked word, so the chain can never strand the player; the skill is finding the
   long word on the right link letter before the clock runs out. Not a Wordle clone:
   no guessing a hidden word, no grid — a timed race against your own vocabulary.
3. **Wrote the game** as dependency-free ES modules under `game/src/`:
   - `words.js` — a 3,210-word dictionary of everyday English (3–7 letters), Scrabble
     letter values, and 104 seed words the rack generator builds from so every round
     always holds at least one findable word;
   - `rng.js` — a seeded mulberry32 stream so rounds and staged scenes are reproducible;
   - `logic.js` — the pure game: rack building, spelling, dictionary and link-rule
     validation, chain scoring (capped at ×5), refill with a guaranteed linked word,
     the 90-second clock, new-rack cost (-10 pts, chain reset) and the results summary.
     No DOM, so Node can play whole rounds against it;
   - `shots.js` — the deterministic `?shot=start|play|chain|end` scenes: each plays the
     real game through the logic module until the named moment;
   - `main.js` — boot, DOM rendering (a fixed 1280×720 stage scaled to fit), keyboard
     and tile input, screenshot mode.
4. **Tested the logic headlessly.** The pure modules were run under Node across many
   seeds: every rack in 200 seeds holds a findable word; full greedy rounds end
   properly at 0:00 with scores, best word, longest chain and accuracy all computed.
   Three design bugs were found and fixed this way: the first refill could strand the
   player with no linked word (fixed by guaranteeing a linked word after every
   accepted word, biased to keep the link letter rideable); the chain multiplier was
   unbounded (a perfect bot reached ×89 — capped at ×5); and the hand-written word
   list carried typos and out-of-range words (rebuilt as a verified 3–7-letter set,
   plus ~40 missing common 3-letter words such as JIG and JAB).
5. **Played it in a real browser.** The game was served with the kit's `serve.ts` and
   driven in headless Chromium over CDP with real key input: title screen, Enter to
   start, typed words submitted and scored, the clock counting down, and the results
   screen at 0:00. One full 90-second round was played live: 157 words accepted,
   final score 5,104, best word BELIEF (+80), longest chain ×5, accuracy 100%, no page
   errors. (157 words is a bot playing as fast as keys can be sent; a human round is
   a dozen or so words.) An earlier driver run exposed only a driver bug (it re-sent
   an already-played word and spun on the duplicate rejection); the game was right
   to reject it.
6. **Took the screenshots** in the same headless Chromium at 1280×720 from the staged
   scenes in `shots.json`, as JPEG quality 84 (45–75 KiB each, under the 256 KiB cap),
   then inspected every one. One polish fix came out of that inspection — the results
   screen's stat cards were transparent and the board bled through them — and the
   end screenshot was retaken.
7. **Verified the hand-in.** `node main.ts --check` and a full `node main.ts` run
   with `MAKEFUN_OUTPUT_DIR` set both passed with no refusals; `dossier.json` was
   produced. The repository was then committed locally as one commit; pushing and
   entering are handled outside this session record.

No other entry's code, art or screenshots were read or used; the only kit material in
the repository is the hand-in machinery the kit itself ships (`main.ts`, `serve.ts`,
`vendor/makefun-game.ts`, `LICENSE`).
