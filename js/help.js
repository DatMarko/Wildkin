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
      'Walk up to the obstacle and press A or Z. The creature only has to be on your team or in storage. In the dark of the cave, a Sun creature on your team lights the way.',
      'Some boulders can be pushed by walking into them. If a boulder puzzle goes wrong, leave the cave and come back to reset it.',
    ]],
    ['Time of day', [
      'The clock at the top right runs while you walk. A full day takes about fifteen minutes. People keep their own routines, and some creatures only come out at certain times.',
      'Ren\'s bed in Ashcombe Hall lets you sleep until morning, evening or night, and heals the team.',
    ]],
    ['Duels', [
      'Other students and locals want to battle. If one of them sees you, they walk over and the duel starts. You cannot run from a duel. Winning pays coins and gives extra XP. Win without any of your creatures being knocked out and the whole team gets bonus XP. Play stats counts your clean wins.',
      'Before a duel starts, the trainer tells you which types they use, so you can put the right creature first.',
      'Teo, the other first-year in your lab, will challenge you three times. Each time his team is stronger.',
      'A few experienced trainers stand off the main path. They never call you over, they are much tougher than the people around them, and they pay you in items if you beat them. They are optional.',
    ]],
    ['Wild creatures', [
      'Creatures live in tall grass, reeds, ferns and quarry gravel. Walk through them and one may jump out. Some only show up at certain times of day.',
      'A few of Ren\'s creatures have settled in one place, and the story takes you to each of them. Once you have caught one, more of its kind start turning up in the wild. Everything else you catch is up to you, but a bigger team makes the duels much easier.',
    ]],
    ['Battles', [
      'Fight picks one of up to four moves. Bag uses a jar or food. Team swaps who is fighting. Run tries to escape from wild creatures.',
      'Moves marked ▲ are strong against the foe, and ▼ are weak. Creatures earn XP, gain levels and learn new moves. Every starter learns Pounce, a plain hit, at level 7, so a bad matchup is never hopeless.',
      'Moves do different jobs, shown under each name. An attack shows its type. Guard up makes your creature harder to hurt, and Weaken makes the foe hit softer. Each starter begins with one of each, so against a foe that has the upper hand, guarding or weakening first can turn the fight.',
      'A new attack replaces your weakest attack, and a new support move replaces your oldest support move, so your creature keeps a mix.',
      'Swapping creatures uses your turn, so the foe gets a free hit on the one coming in.',
      'The creatures that fought get full XP. The rest of the team gets half, even if they were knocked out, so nobody falls far behind.',
      'Wild creatures fight on instinct, not training, so their hits land softer than your creatures\' hits. A trainer\'s creatures are trained, so duels are the real tests.',
      'If your whole team is knocked out, Ren hurries back to the last place he rested and the team is healed. You lose nothing, and you can try the fight again. Prof. Varga in Room 214 will also heal your team for free whenever you talk to her.',
    ]],
    ['Growing up', [
      'Every kind of creature grows up in stages, just as the animal it comes from would. When a creature reaches the right level, it grows into its next stage at the end of the battle.',
      'A grown creature keeps its level, its moves and its share of health, and gets much stronger. The Log tells you at what level each one grows.',
      'Some kinds grow twice, some once, and a few do not change at all.',
    ]],
    ['Difficulty', [
      'Menu, then More, then Difficulty. Easy makes trainers two levels lower, less clever and softer hitting. Hard makes them two levels higher, they pick their best move more often and hit as hard as your own creatures. Normal is in between.',
      'You can change it at any time, and it is saved with your game.',
    ]],
    ['Types', [
      'Sun beats Moss. Moss beats Brook and Stone. Brook beats Sun and Stone. Stone beats Sun and Gale. Gale beats Moss. Plain moves hit everything for normal damage.',
      'A strong move does about 40% more damage, and a weak one about 25% less. A bad matchup makes a fight harder, but it does not end it in two hits.',
      'A move that matches its user\'s own type hits 15% harder.',
    ]],
    ['Catching and items', [
      'Weaken a creature first: the lower its health, the better the chance. The jar shakes three times, and if it holds, the creature is yours and goes into your log.',
      'Specimen jars, honey buns and nutrient broth are sold at Hollis Supply. Marta\'s Bakery sells buns. Field kits in a few places heal your team, and the last one you used is where you wake up after a loss.',
      'You can carry six creatures. Store and swap the rest at the computer in Room 214.',
    ]],
    ['Journal, log and notes', [
      'The Journal keeps the main story at the top with your next step, and anything people have asked you to do underneath.',
      'The Log has an entry for each creature you have seen, with where it met the broth, when it grows, and Ren\'s field notes once you catch it.',
      'Notes collects everything you have read: signs, papers, things people dropped. Small glints on the ground mark them.',
      'When you load a save, a short note reminds you where you were and what you were doing.',
    ]],
    ['Play stats', [
      'Menu, then Stats, shows total time, each session, time in each area, battles, and where each session stopped. It stays inside your save and is never sent anywhere.',
    ]],
    ['Saving', [
      'The game saves by itself after battles, conversations, when you change areas, every few steps and when you leave the page. Menu, then More, then Save now saves straight away.',
      'Playing on Claude: progress saves to your Claude account. Open the same link on your phone or computer, signed in to the same account, and press Continue. If another device saves newer progress while the game is open, a message offers to load it.',
      'Saves from the first version of Wildkin cannot be loaded, because the world is different. Start a new game.',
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
