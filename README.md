# word-game-01

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jimingkuang-glitch/word-game-01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jimingkuang-glitch/word-game-01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

LexiChain: a complete, original 90-second word race that plays offline in a desktop browser from its own files — no build step, no network request, no libraries. You get a rack of 7 letter tiles and spell real words from it, but every word after the first must **link** to the previous one by sharing a letter, and riding the same link letter grows your chain multiplier (×2, ×3 … up to ×5). Used tiles refill with fresh letters, and the rack is always topped up to hold a linked word, so the chain can never strand you — the skill is in finding the long word on the right link letter before the clock runs out. A fresh rack costs 10 points and resets the chain. The built-in dictionary holds 3,210 everyday English words (3–7 letters), so the game needs no network and never accepts a word nobody knows. `main.ts` (Node 22) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library; `SESSION.md` records how the entry was built.

## Rules

- **Spell it** — click tiles or type to spell a real word, 3–7 letters, from your 7-letter rack. Each tile is used once per word.
- **Link it** — from the second word on, the word must share at least one letter with the previous word. That shared letter is your link.
- **Ride it** — keep the same link letter and the chain grows: ×2, ×3 … ×5. Letter values are Scrabble-style (Q/Z 10, J/X 8, K 5), 6-letter words earn +5 and 7-letter words +10 before the multiplier.
- **Refill** — used tiles refill with fresh letters; the rack always holds at least one linked word. Shuffle is free; new letters cost 10 points and reset the chain.
- **Clock** — 90 seconds. The results screen shows your score, words found, best word, longest chain and accuracy.

## Run it

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Open that address in desktop Chrome. Click **Play** (or press Enter), type letters to spell a word, Enter to submit, Backspace to undo a letter, Esc to clear.

---

<sub>Entered on [make.fun](https://make.fun/?ref=0sx12g61&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
