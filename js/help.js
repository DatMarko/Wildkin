/* Wildkin: the How to play guide, opened from the title screen or the menu. */
(function (WK) {
  'use strict';
  const UI = WK.UI;

  const HELP = [
    ['The story', [
      'You are Ren Adair, a first-year biology student at Thistledown College. You left the lab door and window open one night, and local animals came in and drank the growth broth you were using for class. The rest went down the sink. Now twelve kinds of animal are growing up far too fast.',
      'Catch one of each kind and log it before the safety review. The line at the top of the screen always says what to do next, and the Journal has the details.',
    ]],
    ['Controls', [
      'Keyboard: arrow keys or WASD to walk. Hold Shift to run. Tap a direction to turn on the spot. Z, Space or Enter to talk, read and confirm. X or Esc to go back. C or Tab opens the menu, J opens the Journal. M turns sound on or off.',
      'Phone or tablet: the pad on the left walks. A talks and confirms, B goes back, RUN switches running on and off. The menu button is at the top right. You can also tap buttons and the text box.',
    ]],
    ['Getting around', [
      'Thistledown has nine outdoor areas: the college, the town, a meadow, an old grove, Millbrook, the quarry road, the quarry, the lake and Lantern Hill, plus a cave. Walk off the edge of an area to go to the next one.',
      'Walk into a door to go inside. The college, the bakery, the shop, the library, the mill and several houses all have rooms you can explore. The name of each place shows at the top left when you arrive.',
      'Ledges can be jumped down but not climbed. Some paths are blocked until you have the right creature, so if you cannot get somewhere yet, come back later.',
    ]],
    ['Field abilities', [
      'Each type of creature can clear one kind of obstacle. Gale blows away heaps of leaves. Moss grows vines across a broken bridge. Brook takes you across shallow water. Stone shifts fallen rocks. Sun burns down dry thornbushes.',
      'Walk up to the obstacle and press A or Z. It works once a creature of that type is in your log, even if it is not with you. In the dark of the cave, a Sun creature in the log lights the way.',
      'Some boulders can be pushed by walking into them. If a boulder puzzle goes wrong, leave the cave and come back to reset it.',
    ]],
    ['Time of day', [
      'The clock at the top right runs while you walk. A full day takes about fifteen minutes. People keep their own routines, and some creatures only come out at certain times.',
      'Ren\'s bed in Ashcombe Hall lets you sleep until morning, evening or night, and heals the team.',
    ]],
    ['Runs', [
      'Ren keeps his creatures at home in the lab. Walking out of the college or town into the wild starts a run: Ren takes his partner, five jars or more, and one piece of gear he already knows how to make.',
      'Each part of the story has a big creature waiting at the end of the wild: a boss. Catch it and the run ends in a win, and the story moves on.',
      'If the whole team is knocked out, the run ends and Ren wakes up back at the lab. Walking back into town also ends a run. Either way the run team and the gear they wore stay out there.',
      'What Ren keeps from every run: his log, his notes, coins, the bag, the story, beaten trainers, every recipe he worked out, every merge he tried, and the camps he found.',
      'There are no levels. Ren gets stronger on a run by catching more creatures, making gear and merging. A new run starts from scratch, but with more known.',
    ]],
    ['Camps', [
      'Field kits out in the wild are camps. Each one fully heals the team once per run. The first time Ren uses one, he marks it on his map, and later runs can start from there.',
      'After every battle the team wins, everyone still standing gets about a third of their health back, and anyone knocked out comes round with a little.',
      'The field kits at home and Ren\'s bed heal his partner any time. So does Prof. Varga in Room 214.',
    ]],
    ['Partner and pen', [
      'Every first form in your log can be your partner. Change it, and the gear to bring, at the lab bench in Room 214.',
      'Creatures caught at home go into the pen. Creatures caught on a run join the run team, up to six. When the team is full, Ren logs the new one and lets it go.',
    ]],
    ['Gear', [
      'Beaten creatures leave a material of their type: Cinder scale, Moss tuft, Reed strip, Grit or Down. They only drop on a run.',
      'Open the Bag on a run and pick two materials at the workbench. Some pairs make gear and some make nothing. Nothing is used up if the pair fails, and Ren remembers which pairs work, for good.',
      'Gear makes one creature tougher, faster or harder hitting, heals it after each win, or teaches it an extra move. Put gear on in the Team tab. One piece per creature.',
    ]],
    ['Merging', [
      'On a run, open the Team tab and tap Merge on the creature you want to keep. Pick the one that joins it, then tap Yes, merge in the box that appears. The other one is gone for good, and the one that stays is fully healed.',
      'You need at least two creatures on the run team. Catch one and the Merge button shows up.',
      'Any two can merge. The one that stays grows into its next form, with new moves and much more strength.',
      'Two of the same kind give a pure next form. Two different kinds also mix: the one that stays learns the other one\'s strongest move and takes on part of its look, like an Embit\'s heat plates, a Frillet\'s frill or a Mossling\'s moss. Its name shows it too: a Mossling merged into an Embit makes a Mossy Cindrel.',
      'A creature at its last form can still take another kind\'s look and move. Only one mix shows at a time: a new one replaces the old.',
      'The legends never merge.',
    ]],
    ['Duels', [
      'Other students and locals want to battle. If one of them sees you, they walk over and the duel starts. You cannot run from a duel. Winning pays coins. Win without any of your creatures being knocked out for a clean win, which pays half as much again.',
      'Before a duel starts, the trainer tells you which types they use, so you can put the right creature first.',
      'Teo, the other first-year in your lab, will challenge you three times. Each time his team is stronger.',
      'A few experienced trainers stand off the main path. They never call you over, they are much tougher than the people around them, and they pay you in items if you beat them. They are optional.',
      'A loss in a duel at home costs nothing. Ren\'s partner is healed and he can try again.',
    ]],
    ['Wild creatures', [
      'Creatures live in tall grass, reeds, ferns and quarry gravel out in the wild. Walk through them and one may jump out. Some only show up at certain times of day, and grown forms are more common further out.',
      'Wild creatures fight on instinct, not training, so their hits land softer than your creatures\' hits. A trainer\'s creatures are trained, so duels are the real tests.',
    ]],
    ['Battles', [
      'Fight picks a move. Bag uses a jar or food. Team swaps who is fighting. Run tries to escape from wild creatures.',
      'Moves marked ▲ are strong against the foe, and ▼ are weak. Every creature has four moves of its own, plus one learned by merging and one taught by gear.',
      'Moves do different jobs, shown under each name. An attack shows its type. Guard up makes your creature harder to hurt, and Weaken makes the foe hit softer. Against a foe that has the upper hand, guarding or weakening first can turn the fight.',
      'Swapping creatures uses your turn, so the foe gets a free hit on the one coming in.',
      'The tag next to a name says what form a creature is at: Form I, II or III. Bosses and legends are marked as such.',
    ]],
    ['Difficulty', [
      'Menu, then More, then Difficulty. Easy makes wild creatures, trainers and bosses hit softer, and trainers pick moves at random. Hard makes everything hit harder, and trainers and bosses usually pick their best move. Normal is in between.',
      'You can change it at any time, and it is saved with your game.',
    ]],
    ['Types', [
      'Sun beats Moss. Moss beats Brook and Stone. Brook beats Sun and Stone. Stone beats Sun and Gale. Gale beats Moss. Plain moves hit everything for normal damage.',
      'A strong move does 25% more damage, and a weak one 15% less. A bad matchup makes a fight harder, but guarding and weakening first can still win it.',
      'A move that matches its user\'s own type hits 15% harder.',
    ]],
    ['Catching and items', [
      'Weaken a creature first: the lower its health, the better the chance. The jar shakes three times, and if it holds, the creature is yours and goes into your log.',
      'Specimen jars, honey buns and nutrient broth are sold at Hollis Supply. Marta\'s Bakery sells buns. Items you buy stay in the bag between runs.',
    ]],
    ['Journal, log and notes', [
      'The Journal keeps the main story at the top with your next step, and anything people have asked you to do underneath.',
      'The Log has an entry for each creature you have seen, with where it met the broth, what it grows into, and Ren\'s field notes once you catch it.',
      'Notes collects everything you have read: signs, papers, things people dropped. Small glints on the ground mark them.',
      'When you load a save, a short note reminds you where you were and what you were doing.',
    ]],
    ['Play stats', [
      'Menu, then Stats, shows total time, each session, time in each area, battles, and where each session stopped. It stays inside your save and is never sent anywhere.',
    ]],
    ['Saving', [
      'The game saves by itself after battles, conversations, when you change areas, every few steps and when you leave the page. Menu, then More, then Save now saves straight away.',
      'Playing on Claude: progress saves to your Claude account. Open the same link on your phone or computer, signed in to the same account, and press Continue. If another device saves newer progress while the game is open, a message offers to load it.',
      'Saves from the levelling versions carry over: the log, notes, story, coins, bag and stats come across, the old team goes back to the wild, and your first creature becomes your partner. Saves from the first two versions cannot be loaded, because the world is different.',
    ]],
  ];

  function render(body) {
    body.innerHTML = '';
    for (let i = 0; i < HELP.length; i++) {
      body.appendChild(UI.node('div', 'sect', HELP[i][0]));
      const paras = HELP[i][1];
      for (let k = 0; k < paras.length; k++) body.appendChild(UI.node('p', 'helptext', paras[k]));
    }
  }

  let back = null;
  function open(onClose) {
    back = onClose || null;
    render(document.getElementById('helpBody'));
    UI.overlay(UI.el.help, true);
    document.getElementById('helpBody').scrollTop = 0;
  }
  function close() {
    UI.overlay(UI.el.help, false);
    WK.Sound.play('back');
    if (back) back();
  }
  document.getElementById('helpClose').addEventListener('click', close);

  WK.Help = { HELP, render, open, close, get isOpen() { return UI.el.help.classList.contains('on'); } };
}(window.WK));
