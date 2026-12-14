# Wildkin: The Lost Pages

A 2D monster catcher with a story, in plain HTML, CSS and JavaScript. There is no build step and nothing to install to play: open `index.html` in a browser.

Ren Adair, a university student, spills an experimental culture on his late grandmother's sketchbook. The twelve creatures the two of them drew together walk off the page. To get them back, Ren explores the town of Thistledown, battles and catches the creatures, and finds out who his grandmother really was.

Chapter 1 is complete and takes about one to one and a half hours on a first playthrough. The full five-chapter arc is planned in [STORY.md](STORY.md).

## How to play

There is a full **How to play** guide in the game, on the title screen and in the menu. In short:

- **Move:** arrow keys or WASD. On a phone, use the on-screen pad.
- **Talk, read, confirm:** Enter, Space or Z (the A button on a phone).
- **Back:** Esc, X or Backspace (the B button).
- **Menu:** C or Tab. **Journal:** J. **Sound on or off:** M.

Walk through tall grass, reeds, the quarry or the grove to meet wild creatures. Weaken one in battle, then throw a Glow Jar. The weaker it is, the more likely the jar holds. Each creature you catch restores a page of the sketchbook and one of Ren's memories of Gran.

- **Types:** Sun beats Moss. Moss beats Brook and Stone. Brook beats Sun and Stone. Stone beats Sun and Gale. Gale beats Moss. Plain is never resisted. Moves marked ▲ are strong against the creature in front of you and ▼ are weak.
- **Time of day:** a day passes in a little over eight minutes. Some creatures only come out in the morning, the evening or at night, and townsfolk go about their own day. Sleep in the dorm to skip to the part of the day you want.
- **The Hearthstone** in the town square heals your team and tops your Glow Jars back up to ten.
- **The goal** at the top of the screen always says what to do next.

### Journal, lore and play stats

- **Journal (J, or Journal in the menu):** the main story's current step is always shown, with each side quest from the townsfolk and a log of what is finished. When you load a save, a short **"Last time..."** recap says where Ren was and what to do now.
- **Lore:** 23 pieces to find: signs, old notes, carvings, photos, a fossil, and stories the townsfolk tell. Sparkles mark the hidden ones. Everything you find is kept in the Lore part of the journal. Finding six traces of Gran completes "Ada's trail" and gives a reward.
- **Play stats (in the menu):** total and per-session playtime, number of sessions and days played, time spent in each area, battles and catches, and where each session stopped. These stay inside your save and are never sent anywhere.

## Saving, and playing on a phone and a computer

The game saves by itself as you play, and you can save from the menu at any time.

- **The published version on Claude** saves to your Claude account as well as the device. Open the same link signed in to the same Claude account on your phone and your computer, and both use one save. The menu shows "Saved to your account" when this is working.
- **Opening `index.html` from this repo** saves on that device only (in the browser's local storage). It does not sync.

When both an account save and a device save exist, the newer one wins. A device that is offline never writes to the account, so it cannot overwrite newer progress made somewhere else. Saves from a newer version of the game are refused rather than half loaded.

## Running the tests and checks

You need Node.js 20 or newer for the tests and checks only (not to play).

```
npm install
npm test          # 58 tests with Node's built-in test runner
npm run check     # the Power of 10 rules check, which also runs ESLint with zero warnings allowed
```

The tests cover the battle maths (type matchups, stat stages, damage, catching, running, levelling), encounters by zone and time of day, the clock, whether every door, sign, cache, townsperson and lore spot can actually be reached on the map, every townsperson having something to say at every stage of the story, the goal line and the journal moving forward together, the lore and trail reward, the save format (round trip, damaged saves, old versions, newer versions), the account sync rules with a fake account (newer wins, offline never overwrites), and the play stats. The tests found two real bugs during development: a townsperson standing inside a tree, and a missing conversation.

## Files

```
index.html          the page: canvas, HUD, menus, and the script list in load order
style.css           all styles
js/check.js         check(): the runtime assertions used everywhere
js/data.js          types, moves, creatures, zones, map, townsfolk, story text (pure data)
js/rules.js         battle maths, catching, levelling, encounters (pure, no browser)
js/world.js         map rules, clock and light, townsfolk schedules, story steps (pure)
js/journal.js       quests, lore and the "Last time" recap (pure)
js/stats.js         private play stats (pure)
js/savefmt.js       save format: write, read, repair, migrate (pure)
js/save.js          where saves go: this device and the Claude account
js/art.js           every creature drawn in code on the canvas
js/audio.js         small synthesised sound effects
js/ui.js, dialog.js, help.js, menu.js   screens, dialog, the guide, the menu
js/render.js, draw.js, frame.js, anim.js   drawing the world
js/battlescene.js, battle.js, turns.js, fight.js   the battle screen and turns
js/play.js, story.js, finale.js, game.js   walking, interactions, the story scenes, the main loop
test/               the tests
tools/power10-check.js   the Power of 10 rules check
STORY.md            the full story plan and the future-creatures idea
```

The pure modules run in both the browser and Node, so the tests use exactly the code the game runs.

## Adding creatures later

The roster is data. To add a creature:

1. Add an entry to `SPECIES` in `js/data.js`: name, type, stats, catch rate, moves, the moves it learns by level, a Kinbook blurb and a page memory.
2. Give it a row in a `ZONES` table (where, how often, which levels, and optionally which part of the day), or meet it in a story scene.
3. Optionally draw it in `js/art.js`. Without a drawing it gets a simple fallback shape, so nothing breaks.

No engine code changes. `test/data.test.js` checks this by adding a creature as data only. Why more creatures appear is a story question left open on purpose; [STORY.md](STORY.md) lists some ideas.

## The NASA/JPL "Power of 10" rules, adapted to JavaScript

The Power of 10 rules were written by Gerard Holzmann at NASA's Jet Propulsion Laboratory for safety-critical C code. Several of them do not translate directly to JavaScript, so each one is listed here with what this project does.

1. **Simple control flow: no goto, setjmp or longjmp, and no recursion.** Met. JavaScript has no goto. Labels and `with` are banned by ESLint. `tools/power10-check.js` builds each file's call graph and fails on any direct or indirect recursion, including through callbacks that run immediately (like `map` or `forEach`). Searches that would usually be recursive, such as finding reachable tiles, use an explicit queue.
2. **Every loop has a fixed upper bound.** Met. `while` and `do...while` are banned by ESLint, and the check script fails on any `for` loop without a stop condition. Loops that wait on something carry an explicit guard count, for example `for (let guard = 0; guard < 20 && s.pending; guard++)`. `for...of` is only used over arrays and sets, which are finite.
3. **No dynamic memory allocation after start-up.** Adapted, and only partly met. JavaScript is garbage collected, so this cannot be followed strictly. The map, the lamp positions and the lore spots are built once at start-up into fixed arrays (typed arrays where it matters), and map searches use fixed-size typed arrays. Honest caveat: canvas gradients, some strings and small arrays are still created while drawing and in battles.
4. **No function longer than about 60 lines.** Met. The check script fails on any function over 60 lines. The only exceptions are module wrappers, the outer function that holds a whole file (and the one marked "module scope" in `save.js`), because ESLint would otherwise count every file as one huge function.
5. **At least two assertions per function on average.** Adapted. Runtime checks use `check()` from `js/check.js`, which throws a clear error instead of letting bad data spread. They are concentrated where data enters a module: the rules engine, the world rules, play stats, saves, and the browser entry points such as starting a battle or placing Ren on the map. The drawing code has few, because a wrong pixel is not a safety problem. Overall the density is below two per function; the 58 tests carry the rest of the checking. `npm run check` prints the count per file.
6. **Declare data at the smallest possible scope.** Met. `var` is banned, `const` is required where possible, shadowing is banned, and every file is wrapped so nothing leaks into the page except the one `WK` namespace.
7. **Check the return value of every function and validate every parameter.** Adapted. JavaScript tools cannot enforce return-value checks, so this is done by design: public functions validate their arguments with `check()`, the save loader never throws and validates every field it reads, and storage or network failures are caught and reported (for example "Saved on this device" when the account is unreachable).
8. **Limit the preprocessor.** Adapted. JavaScript has no preprocessor, and this project has no build step. The equivalent risk, code built from strings, is banned: no `eval`, no `new Function`, no string timers, no `javascript:` links.
9. **Restrict pointers: one level of dereferencing, no function pointers.** Adapted, and partly not applicable. JavaScript has no pointers. Nesting is limited to four levels and parameters to seven. Functions are passed as values for event handlers and array methods, which JavaScript needs; there is no dynamic dispatch through tables of functions in the game rules.
10. **Compile with every warning on, use static analysis, and allow zero warnings.** Met. ESLint runs with its recommended rules plus the stricter ones above, and `--max-warnings 0`. Every file also passes `node --check`. Both run as part of `npm run check`.

## Known limits

- Chapter 1 is about one to one and a half hours. Later chapters are planned in STORY.md and not built.
- The game was developed and play-tested with an automated player in a simulated browser. It has not been tested on every real phone and browser, so small layout issues on unusual screen sizes are possible.
- Account sync only works in the published Claude version.
