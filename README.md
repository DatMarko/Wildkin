# Wildkin

A 2D monster catcher with a story, drawn as handheld-era pixel art, in plain HTML, CSS and JavaScript. There is no build step and nothing to install to play: open `index.html` in a browser.

Ren Adair is a first-year biology student. He left Room 214's door and window open for ten minutes while the incubator fan cooled, and local animals came in and drank Professor Varga's growth broth. The rest went down the sink, to the pond, the brook and the lake. Now twelve kinds of animal are growing up far too fast, and he has to catch and log one of each before the department notices, with Professor Varga on his case and Teo, the other student in the lab, racing him to log them first.

This is version 2. Version 1 (one small map, the sketchbook story) was replaced completely: see "What changed in version 2" below. Saves from version 1 cannot be loaded; the title screen says so.

## How to play

There is a full **How to play** guide in the game, on the title screen and in the menu. In short:

- **Walk:** arrow keys or WASD. Hold **Shift** to run. On a phone, use the pad, and RUN to switch running on and off.
- **Talk, read, confirm:** Z, Enter or Space (the A button).
- **Back:** X, Esc or Backspace (the B button).
- **Menu:** C or Tab. **Journal:** J. **Sound on or off:** M.

The story moves through people and places, not through catching. Professor Varga, the townsfolk and the goal line at the top of the screen tell you where to go next. Duels with Teo and the locals, field abilities and the big creature at the end of each area are what open the next part of the map.

- **Field abilities:** once a creature of a type is in your log, Ren can use its trick outside battle. Gale clears leaf piles, Moss grows a bridge, Brook lets him wade the shallows, Stone pushes boulders, Sun burns dead thorn. Each one opens new paths and shortcuts.
- **Wild creatures** live in tall grass, reeds and the cave. Catching them is optional and fills your field log. Weaken one, then use a specimen jar.
- **Duels:** if a trainer sees you, they walk over and the duel starts. You cannot run from a duel. Winning pays coins.
- **Types:** Sun beats Moss. Moss beats Brook and Stone. Brook beats Sun and Stone. Stone beats Gale and Sun. Gale beats Moss. A strong move does about 40% more damage and a weak one about 25% less, so a bad matchup is harder but never hopeless.
- **Field kits** heal your team and become the place you wake up if your team is beaten. Losing costs nothing.
- **Time of day:** a full day takes about fifteen minutes. People keep their own routines, and some creatures only come out at certain times. Sleep in your dorm bed to skip ahead.
- **Doors:** walk into a door to go inside. Each area has its own name banner and music.

### Journal, notes and play stats

- **Journal (J):** the main story's current step, every side quest and what is finished. When you load a save, a short "Last time" recap says where Ren was and what to do now.
- **Notes:** 16 notes to find in signs, objects, hidden spots and story moments. Sparkles mark the hidden spots.
- **Log:** every creature Ren has seen or caught, where it met the broth, when it grows, and his field notes on its habits.
- **Growing up:** every kind grows in stages, the way the real animal would. A creature that reaches the right level grows into its next form at the end of a battle, with a short scene. [CREATURES.md](CREATURES.md) explains each line.
- **Fair fights:** the whole team shares the experience from a fight, trainers say which types they use before a duel, Varga heals the team for free, and there is an Easy, Normal or Hard setting. Three tough trainers stand off the main path for anyone who wants a harder test.
- **Play stats (in the menu):** playtime per session and per area, days played, battles and catches. They stay in your save and are never sent anywhere.

## Saving, and playing on a phone and a computer

The game saves by itself as you play, and you can save from the menu at any time.

- **The published version on Claude** saves to your Claude account as well as the device. Open the same link signed in to the same Claude account on your phone and your computer, and both use one save.
- **Opening `index.html` from this repo** saves on that device only (in the browser's local storage).

When both an account save and a device save exist, the newer one wins. A device that is offline never writes to the account, so it cannot overwrite newer progress made somewhere else. Saves from a newer version of the game are refused rather than half loaded, and saves from version 1 are refused with a clear message.

## Running the tests and checks

You need Node.js 20 or newer for the tests and checks only (not to play).

```
npm install
npm test          # 92 tests with Node's built-in test runner
npm run lint      # ESLint, zero warnings allowed
npm run check     # the Power of 10 rules check
```

The tests cover:

- **The battle maths:** type matchups, stat stages, damage, catching, running, levelling.
- **Fight balance:** a bad starter matchup still takes more than three hits, wild creatures and trainers on Easy or Normal hit softer than yours, a fresh starter wins at least nine wild fights in ten near home and in the meadow, early wild fights last several rounds without dragging, and every early trainer can be beaten by every starter a level or two above it.
- **Encounters:** every table sits on real map tiles, and time of day and story flags decide who is out.
- **The world:** every map edge joins both ways, every door leads into its room and back out, and every person, trainer, sign, cache and note spot can be reached. The story gates open one field ability at a time, and the cave boulder puzzle can be solved. These tests found five map bugs in version 2 that the automated playthrough missed, all now fixed.
- **The story and journal:** everyone who is out has something to say at every stage, every quest flag can actually be set by the game, every note has a real source, and the goal line moves on with the story.
- **Growing up and fair fights:** every starter reaches its third form by levelling alone, evolving keeps level, moves and the share of HP, a knocked-out creature stays down, the first duels are winnable, later Teo duels lead with the counter type, trainers use forms that fit their level, and difficulty changes trainer levels and move choice.
- **Saves:** round trip, damaged saves, version 1 saves, version 3 saves (a renamed creature carries over), and the account sync rules with a fake account.
- **The writing:** the style guide's banned words and patterns, no dashes as punctuation, and dialog lines short enough for one box.

The game was also played start to finish by an automated player, once with each of the three starters, with no errors.

## Files

```
index.html            the page: canvas, HUD, menus, and the script list in load order
style.css             all styles
js/check.js           check(): the runtime assertions used everywhere
js/data.js            types, moves, creatures, items, field abilities, encounters (pure data)
js/maps.js            every map as rows of characters (written by tools/mapgen.js)
js/rules.js           battle maths, catching, levelling, encounters (pure)
js/world.js           map rules, doors, ledges, boulders, field abilities, clock and light (pure)
js/people.js          everyone in the story: schedules, what they say, trainers, signs, scenes (pure)
js/journal.js         quests, notes and the "Last time" recap (pure)
js/stats.js           private play stats (pure)
js/savefmt.js         save format: write, read, repair, refuse old saves (pure)
js/save.js            where saves go: this device and the Claude account
js/tiles.js, mappaint.js, mapcache.js, sprites.js   the map and character pixel art, all drawn in code
js/bodies.js, bodypaint.js   creature body plans (64 by 64) and the painter that shades and outlines them
js/evolve.js          the growing-up scene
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

1. Add an entry to `SPECIES` in `js/data.js`: name, type, stage, what it grows into and at what level (`evo`), stats, catch rate, moves, the moves it learns by level, a log blurb, where it met the broth (`origin`), and field notes.
2. Give it a row in `ENCOUNTERS` (which map and tile, how often, which levels, and optionally which part of the day or story flag), or place it in the story in `js/people.js`.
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
- The difficulty curve was tested by an automated player that never trains on purpose. A person who plays very differently may find some fights easier or harder; Easy is there for that.
- Account sync only works in the published Claude version.
