# Wildkin

A 2D monster catcher with a story, drawn as handheld-era pixel art, in plain HTML, CSS and JavaScript. There is no build step and nothing to install to play: open `index.html` in a browser.

Ren Adair is a first-year biology student. He left Room 214's door and window open for ten minutes while the incubator fan cooled, and local animals came in and drank Professor Varga's growth broth. The rest went down the sink, to the pond, the brook and the lake. Now twelve kinds of animal are growing up far too fast, and he has to catch and log one of each before the department notices, with Professor Varga on his case and Teo, the other student in the lab, racing him to log them first.

This is version 5, a roguelike: there are no levels. Ren sets out from home with one creature, gets stronger on the way by catching, making gear and merging creatures, and either reaches the big creature at the end of an area or loses the run. A lost run costs the team, but Ren keeps what he learned. See "What changed in version 5" below. Saves from versions 3 and 4 carry over; saves from versions 1 and 2 cannot be loaded, and the title screen says so.

## How to play

There is a full **How to play** guide in the game, on the title screen and in the menu. In short:

- **Walk:** arrow keys or WASD. Hold **Shift** to run. On a phone, use the pad, and RUN to switch running on and off.
- **Talk, read, confirm:** Z, Enter or Space (the A button).
- **Back:** X, Esc or Backspace (the B button).
- **Menu:** C or Tab. **Journal:** J. **Sound on or off:** M.

The story moves through people and places. Professor Varga, the townsfolk and the goal line at the top of the screen tell you where to go next. Duels with Teo and the locals, field abilities and the big creature at the end of each area are what open the next part of the map.

- **Runs:** walking out of town into the wild starts a run. Ren takes one creature, his partner, and whatever gear he chose at the lab bench. A run ends when he catches the big creature at the end of an area (a win, and the story moves on), walks back home, or his whole team is knocked out.
- **Nothing levels up.** A creature is as strong as its form and its gear. Getting stronger on a run means catching more creatures, making gear and merging.
- **Materials and gear:** every creature Ren beats leaves one material of its type. Two materials at the workbench (in the menu) make a piece of gear if the pair is a recipe. Ren remembers every recipe and every pair that made nothing, for good.
- **Merging:** any two creatures can merge. The one that stays grows into its next form, so two Embits make a Cindrel. A different kind also passes on its best move and part of its look (a crest, a fin, plates, moss, spines and so on), and the name shows the mix: a Mossling merged into an Embit makes a Mossy Cindrel. The donor is gone.
- **What carries over:** the log, notes, story, coins, the bag, beaten trainers, recipes, merges tried and camps found. The team, its gear and its materials stay out in the wild.
- **Camps:** field kits out in the wild heal the team once a run. Using one marks the camp, and later runs can start there.
- **Partner:** at the lab bench, pick any first form in the log as the next partner, and one piece of gear you have made before for it to wear.

- **Field abilities:** once a creature of a type is in your log, Ren can use its trick outside battle. Gale clears leaf piles, Moss grows a bridge, Brook lets him wade the shallows, Stone pushes boulders, Sun burns dead thorn. Each one opens new paths and shortcuts.
- **Wild creatures** live in tall grass, reeds and the cave. On a run, a caught creature joins the team (up to six). Weaken one, then use a specimen jar. Further from town the wild ones are more grown, so you can also run.
- **Duels:** if a trainer sees you, they walk over and the duel starts. You cannot run from a duel. Winning pays coins.
- **Types:** Sun beats Moss. Moss beats Brook and Stone. Brook beats Sun and Stone. Stone beats Gale and Sun. Gale beats Moss. A strong move does 25% more damage and a weak one 15% less, so a bad matchup is harder but never hopeless.
- **Time of day:** a full day takes about fifteen minutes. People keep their own routines, and some creatures only come out at certain times. Sleep in your dorm bed to skip ahead.
- **Doors:** walk into a door to go inside. Each area has its own name banner and music.

### Journal, notes and play stats

- **Journal (J):** the main story's current step, every side quest and what is finished. When you load a save, a short "Last time" recap says where Ren was and what to do now.
- **Notes:** 16 notes to find in signs, objects, hidden spots and story moments. Sparkles mark the hidden spots.
- **Log:** every creature Ren has seen or caught, where it met the broth, when it grows, and his field notes on its habits.
- **Growing up:** every kind grows in stages, the way the real animal would. Merging on a run grows one into its next form, with a short scene; a different kind also leaves part of its look on it (`js/mix.js`). [CREATURES.md](CREATURES.md) explains each line.
- **Workbench (in the journal):** every recipe found, every pair that made nothing, and every merge tried.
- **Fair fights:** early trainers bring one creature, trainers say which types they use before a duel, and there is an Easy, Normal or Hard setting. Three tough trainers stand off the main path for anyone who wants a harder test.
- **Play stats (in the menu):** playtime per session and per area, days played, battles, catches, and runs started, won and lost. They stay in your save and are never sent anywhere.

## Saving, and playing on a phone and a computer

The game saves by itself as you play, and you can save from the menu at any time.

- **The published version on Claude** saves to your Claude account as well as the device. Open the same link signed in to the same Claude account on your phone and your computer, and both use one save.
- **Opening `index.html` from this repo** saves on that device only (in the browser's local storage).

When both an account save and a device save exist, the newer one wins. A device that is offline never writes to the account, so it cannot overwrite newer progress made somewhere else. Saves from a newer version of the game are refused rather than half loaded, and saves from versions 1 and 2 are refused with a clear message.

A save from version 3 or 4 (the levelling game) carries over the first time it loads: the log, notes, story, coins, bag, beaten trainers and stats come across, and camps already reached are open. The old team goes back to the wild, the starter becomes the partner, and Ren starts at home with no run going.

## Running the tests and checks

You need Node.js 20 or newer for the tests and checks only (not to play).

```
npm install
npm test          # 109 tests with Node's built-in test runner
npm run lint      # ESLint, zero warnings allowed
npm run check     # the Power of 10 rules check
```

The tests cover:

- **The battle maths:** type matchups, stat stages, damage, catching, running, and that no creature has a level or XP.
- **Runs:** starting, ending, what stays and what goes, camps, catching onto the team, the workbench and its memory, gear, and merging (any two merge, the keeper grows and a different kind adds its traits and move; legends cannot be merged).
- **Fight balance (simulated fights):** a bad starter matchup still takes more than three hits, a fresh partner wins most wild fights in town and the meadow, early wild fights last several rounds without dragging, every starter can beat every early one-creature trainer, the first big creature can be caught alone, and later ones need a grown or geared team but not a perfect one.
- **Encounters:** every table sits on real map tiles, and time of day and story flags decide who is out.
- **The world:** every map edge joins both ways, every door leads into its room and back out, and every person, trainer, sign, cache and note spot can be reached. The story gates open one field ability at a time, and the cave boulder puzzle can be solved. These tests found five map bugs in version 2 that the automated playthrough missed, all now fixed.
- **The story and journal:** everyone who is out has something to say at every stage, every quest flag can actually be set by the game, every note has a real source, and the goal line moves on with the story.
- **Trainers:** home and meadow trainers bring one first form with no gear, Teo's first duel is even and later ones lead with the counter type, trainers further out are more grown and geared, and difficulty changes how hard they hit and how well they pick moves.
- **Saves:** round trip at home and on a run, damaged saves and damaged runs, version 1 and 2 saves refused, version 3 and 4 saves carried over into the run game, and the account sync rules with a fake account.
- **The writing:** the style guide's banned words and patterns, no dashes as punctuation, and dialog lines short enough for one box.

The game was also played start to finish by an automated player, once with each of the three starters, with no errors.

## Files

```
index.html            the page: canvas, HUD, menus, and the script list in load order
style.css             all styles
js/check.js           check(): the runtime assertions used everywhere
js/data.js            types, moves, creatures, items, field abilities, encounters (pure data)
js/maps.js            every map as rows of characters (written by tools/mapgen.js)
js/rules.js           battle maths, catching, merging, encounters (pure)
js/runs.js            runs, camps, materials, the workbench, gear and merging on the team (pure)
js/world.js           map rules, doors, ledges, boulders, field abilities, clock and light (pure)
js/people.js          everyone in the story: schedules, what they say, trainers, signs, scenes (pure)
js/journal.js         quests, notes and the "Last time" recap (pure)
js/stats.js           private play stats (pure)
js/savefmt.js         save format: write, read, repair, refuse old saves (pure)
js/save.js            where saves go: this device and the Claude account
js/tiles.js, mappaint.js, mapcache.js, sprites.js   the map and character pixel art, all drawn in code
js/bodies.js, bodypaint.js   creature body plans (64 by 64) and the painter that shades and outlines them
js/evolve.js          the merge scene
js/mix.js             how a merged creature looks: the donor kind's trait drawn on the keeper's back (pure)
js/runmenu.js         the team, workbench and partner screens in the menu
js/render.js, view.js, anim.js   drawing the world, the camera, fades
js/battlescene.js, battle.js, turns.js, fight.js   the battle screen and turns
js/play.js, story.js, finale.js, game.js   walking, interactions, scenes, the main loop
js/audio.js           small synthesised sound effects and area jingles
js/ui.js, dialog.js, help.js, menu.js   screens, dialog, the guide, the menu
test/                 the tests
tools/mapgen.js       builds js/maps.js
tools/power10-check.js   the Power of 10 rules check
STORY.md              the story, and ideas for later
WRITING.md            the writing style guide
CREDITS.md            where the art, sound and code come from
```

The pure modules run in both the browser and Node, so the tests use exactly the code the game runs.

## Adding creatures later

The roster is data. To add a creature:

1. Add an entry to `SPECIES` in `js/data.js`: name, type, stage, what two of it merge into (`evo`), stats, catch rate, its four moves, a log blurb, where it met the broth (`origin`), and field notes.
2. Give it a row in `ENCOUNTERS` (which map and tile, how often, and optionally which part of the day or story flag), or place it in the story in `js/people.js`.
3. Give it a body plan in `js/bodies.js`. Without one it gets a simple fallback shape, so nothing breaks. Add a design note to `CREATURES.md`.

No engine code changes. `test/data.test.js` checks this by adding a creature as data only. The ending leaves twelve more empty wells on the plate, which is the hook for more creatures later; [STORY.md](STORY.md) has ideas.

## The NASA/JPL "Power of 10" rules, adapted to JavaScript

The Power of 10 rules were written by Gerard Holzmann at NASA's Jet Propulsion Laboratory for safety-critical C code. Several of them do not translate directly to JavaScript, so each one is listed here with what this project does.

1. **Simple control flow, no recursion.** Met. Labels and `with` are banned by ESLint. `tools/power10-check.js` builds each file's call graph and fails on any direct or indirect recursion. Searches that would usually be recursive, such as finding reachable tiles, use an explicit queue.
2. **Every loop has a fixed upper bound.** Met. `while` and `do...while` are banned, and the check fails on any `for` loop without a stop condition. `for...in` is banned too; loops over object keys use `Object.keys` with an index.
3. **No dynamic memory allocation after start-up.** Adapted, and only partly met. JavaScript is garbage collected. The maps, the pre-drawn map images and the sprite sheets are built once at start-up, and map searches use fixed-size typed arrays. Honest caveat: some strings and small arrays are still created while playing.
4. **No function longer than 60 lines.** Met. The check fails on any longer function, apart from the module wrappers that hold a whole file.
5. **Assertions.** Adapted. Runtime checks use `check()` from `js/check.js`, concentrated where data enters a module: the rules engine, the world rules, saves and the browser entry points. Drawing code has few, because a wrong pixel is not a safety problem. The tests carry the rest. `npm run check` prints the count per file.
6. **Smallest possible scope.** Met. `var` is banned, `const` is required where possible, shadowing is banned, and nothing leaks into the page except the one `WK` namespace.
7. **Check return values and parameters.** Adapted. Public functions validate their arguments with `check()`, the save loader never throws and validates every field, and storage or network failures are caught and reported.
8. **Limit the preprocessor.** Adapted. There is no build step. The equivalent risk, code built from strings, is banned: no `eval`, no `new Function`, no string timers.
9. **Restrict pointers.** Adapted. Nesting is limited to four levels and parameters to seven.
10. **All warnings on, zero allowed.** Met. ESLint runs with its recommended rules plus the stricter ones above and `--max-warnings 0`.

## What changed in version 5 (the roguelike)

Levels made the game about grinding, and the fixes in version 4 only moved the problem. Version 5 removes levels and XP completely.

- **Runs.** Leave home with one creature and push out to the big creature at the end of an area. Catching it wins the run and moves the story on. Losing ends the run, and Ren keeps his log, recipes, notes and coins.
- **Strength without levels.** Every creature of a form has the same stats. The ways to get stronger are catching more creatures, gear made from materials, and merging two of a kind into the next form.
- **Gear and the workbench.** Thirteen pieces of gear, each made from a pair of materials. Some pairs make nothing. Ren keeps what he learns.
- **Camps.** Field kits heal once a run and let later runs start further out.
- **Rebalanced fights.** A milder type chart (25% more, 15% less), shorter fights, fixed creature stats, and big creatures sized so the first can be caught alone and later ones need a grown or geared team.
- **Old saves.** Version 3 and 4 saves carry over. The old team goes back to the wild and the starter becomes the partner.

## What changed in version 4 (the fight rework)

Fights felt bad because the numbers made them short and swingy. At level 5 a creature had about 23 HP, and a strong-type hit did double damage plus a 25% bonus for a matching type, so a bad matchup ended in two hits. Wild creatures in town and the meadow were often a level or two above a fresh starter, and the first trainer on the path, Hal, used a Moss creature that beat Frillet in two hits.

- **Softer type chart.** Strong is now 1.4 times, weak 0.75 times, and a matching type adds 15% instead of 25%.
- **More HP early.** Creatures have a few more HP at low levels (level + 13 instead of level + 10), so fights last several turns each way. Late fights barely change.
- **Wild creatures hit softer.** They fight on instinct, not training, so their hits land at 70% of a trained creature's. On Normal, trainers' creatures hit at 90%, on Easy 80%, and on Hard at full strength.
- **Pounce at level 7.** Every starter learns Pounce, a plain hit, at level 7, so no starter is stuck with only a weak move against a bad matchup.
- **Gentler early levels.** Town wild creatures are level 3 to 4, the meadow 4 to 6, and later zones a level or so lower than before. Hal is level 4, Gwen level 5, Teo's second team is 7, 8 and 10, his third 15, 16, 16 and 17, and Elderbark is level 9. Thistlehog is a little weaker.
- **A human-like test player.** The automated player now plays like a person: it picks a weaker move about a third of the time, uses food only some of the time, and never trains on purpose. With the version 3 numbers it got stuck losing to Hal over and over in 3 of 4 Frillet runs, and was knocked out about 7 times a run with the other starters. With the new numbers, across 12 runs (4 per starter, Normal), it never got stuck at a duel and was knocked out 1 to 5 times a run, about 3 on average. One Hard and one Easy run per starter all finished except one Easy Frillet run. That run and 2 of the Normal Frillet runs stalled at the same place: the test player failed to catch a Sun creature, which the path needs. A person would switch to a weaker creature to catch one; the test player does not.

## What changed in version 3

- **New creatures.** Twelve kinds, 23 forms, each based on a real animal that could plausibly have evolved in a world like this one: a pangolin, a sloth that grows moss, a newt, a glider, a case-building beetle and so on. Two legends come from local stories. CREATURES.md has a note on every line. Sprites are 64 by 64 pixels with a few colour ramps per line.
- **Evolution.** Most kinds grow into a second or third form at set levels, with a short sequence in the battle screen. The new form keeps its level, moves and share of HP.
- **Fairer fights.** Until you can catch a second creature, every trainer brings just one, at about your starter's level. Losing costs nothing: the team is healed at the last place you rested and the trainer waits for another try. Prof. Varga heals your team for free, Teo patches your team up before his duels, the whole team gets XP (half for those who did not fight, knocked out or not), and trainers say what types they use. Switching still uses your turn. Three tough trainers sit off the path for anyone who wants a harder fight, and the menu has an Easy, Normal or Hard setting.
- **Moves with different jobs.** Each starter begins with an attack, a move that raises its guard and a move that weakens the foe, and the button shows each move's job. Against a foe with the type advantage, guarding or weakening first can win the fight. A new attack replaces your weakest attack and a new support move replaces the oldest support move, so creatures keep a mix.
- **Clean wins.** Win a duel without any of your creatures being knocked out and the whole team gets bonus XP. Play stats counts them.
- **A tested curve.** An automated player that never trains on purpose played the story 9 times, 3 with each starter, on Normal. It won every duel the story requires, never lost to Teo, and usually lost one or two creatures in his last duel. It still lost to a few of the wild story creatures at times, mostly when it walked in hurt. One run stalled because it used up its jars before catching a Sun creature, which the path needs.
- **Smoother walking.** Walking used to move Ren 1 pixel on most frames and 2 on about one frame in five, which looked like a stutter. Now he moves exactly 1 pixel per frame at 60 Hz (2 when running), the frame time is smoothed, and the per-frame work makes about half as much garbage. Measured in a simulated browser at 390 by 844 on a 3x screen: frames with an uneven step went from 21.8% to 0%, and garbage per frame from about 6.1 KB to 2.0 KB. Walking is a little slower than before (60 pixels a second instead of 73), which is the classic speed.

## What changed in version 2

- **A new story.** Ren grew the creatures by accident in a lab, and the writing was redone from scratch against a style guide. The creatures have plain, believable habits.
- **A bigger world.** 21 areas (9 outdoors, 12 indoors) instead of one map, with doors you walk into, area banners, ledges, a boulder puzzle and paths that open with field abilities.
- **A new loop.** Progress comes from story beats, duels and field abilities. Catching is a reward, never a gate.
- **New art.** 16 by 16 pixel tiles and sprites with four-frame walk cycles, drawn in code with a limited palette. Walking is smooth, and tall grass hides Ren's legs with a rustle as he moves.

## Known limits

- The game was play-tested by an automated player in a simulated browser. It has not been tested on every real phone and browser.
- Run balance was tested by an automated player that plays imperfectly and only fights what it meets on the way. A person who plays very differently may find some runs easier or harder; Easy is there for that.
- Account sync only works in the published Claude version.
