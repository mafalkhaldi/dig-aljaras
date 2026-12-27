# دقّ الجرس v2

**Play online:** https://mafalkhaldi.github.io/dig-aljaras/

**To play offline:** open `Dig-Aljaras-v2.html`. That one file is the whole game and works offline.

Never edit `Dig-Aljaras-v2.html` by hand. It is made from the folders below and gets replaced on every build.

| Folder | What is in it |
|---|---|
| `content/categories/` | One file per category: its questions, answers, clues and lists |
| `content/lineups.json` | The six football lineups |
| `content/images/` | All pictures: photos, flags, logos |
| `content/image-credits.json` | Photo sources and licenses |
| `src/` | The game code and design |
| `tools/` | Build and checks |
| `index.html` | Web start page; it opens the game |
| `archive/` | The original game and the early prototype, kept for reference |

## Commands (Node.js, no installation of packages)
- `node tools/build.mjs`: checks the content, then builds the game. If there is an error, it stops and keeps the old game file.
- `node tools/check.mjs`: checks only.
- `node tools/play-test.mjs`: plays a full match in a browser at phone, tablet and TV sizes (needs Playwright).
- `node tools/rules-test.mjs`: checks every list rule and plays 300 random matches (needs Playwright).

## A question
```json
{ "points": 400, "question": "...", "answer": "...", "image": "photos/Petra", "source": "https://..." }
```
- `points`: 200, 400 or 600. Each category needs at least 2 of each; the game picks 2 at random, starting with ones not played on this device yet. Aim for 10 of each.
- `source`: the page that confirms the answer.
- Add new questions at the end of the file, so saved matches keep working.
- Do not name another question's answer in a question or clue; both can come up in the same match.
- Exactly one of: `image`, `lineup`, or `clue` (`{ "symbol": "🏰", "text": "..." }`).
- `hidePart: true` covers part of the picture until the answer is shown.

## A list
Each list category needs at least 6 lists. Each list has exactly 10 answers, from easiest (10 points) to hardest (100).
```json
{ "title": "...", "source": "https://...", "answers": [ { "text": "أمريكا", "aliases": ["الولايات المتحدة"] } ] }
```
- Best: topics with exactly 10 right answers. If more right answers exist, add `"open": true`; the screen then says so, and the team may give another answer.
- `image` (for example `flags/kw`) shows a picture and covers the name.
- `aliases` are other names to accept. Differences like أ/ا, ة/ه and "ال" are accepted without adding them.
