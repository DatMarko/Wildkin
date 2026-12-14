/* Wildkin: the How to play guide, opened from the title screen or the menu. */
(function (WK) {
  'use strict';
  const UI = WK.UI;

  const HELP = [
    ['The story', [
      'You are Ren Adair, a student at Thistledown College. Your gran\'s old sketchbook got soaked in a glowing lab culture, and the twelve creatures you drew together came to life and ran off.',
      'Catch them all to bring each page back. Every page you recover returns a memory of Gran. The line at the top of the screen always tells you what to do next.',
    ]],
    ['Controls', [
      'Keyboard: arrow keys or WASD to walk. Z, Space or Enter to talk, read and confirm. X or Esc to go back. C or Tab opens the menu, J opens the journal. M turns sound on or off.',
      'Phone or tablet: the pad on the left walks. A talks and confirms, B goes back. The ☰ button opens the menu. You can also tap buttons and the dialog box directly.',
    ]],
    ['Exploring', [
      'Walk up to someone and press Z or A to talk. Signs, doors, benches and the Hearthstone can be read or used the same way.',
      'Time passes as you walk, and the clock is at the top right. A full day takes about eight minutes. Townsfolk keep their own routines: they work, wander and go home at night, and what they say changes with the time and with your story.',
      'Your dorm on campus lets you sleep until morning, evening or night. The Hearthstone in the town square heals your team and tops your Glow Jars up to 10. Glowing jars on the ground are free supplies.',
    ]],
    ['Wild creatures', [
      'Creatures hide in tall meadow grass, lake and stream reeds, quarry gravel and the ferns of the Old Grove. Walk through them and one may appear.',
      'Some only come out at certain times: one loves the warm evening, one rises from the lake after dark, and one only runs at dawn. If you can\'t find something, try another time of day.',
    ]],
    ['Battles', [
      'Fight picks one of up to four moves. Glow Jar tries to catch. Team swaps who is fighting. Run tries to escape. The faster creature usually moves first.',
      'Moves marked ▲ are strong against the wild creature, and ▼ are weak. Healing moves restore health, and boosting moves raise power or guard for the rest of the battle.',
      'Creatures earn XP, grow levels and learn new moves. If your whole team faints, you wake up beside the Hearthstone with everyone healed.',
    ]],
    ['Types', [
      'Sun beats Moss. Moss beats Brook and Stone. Brook beats Sun and Stone. Stone beats Sun and Gale. Gale beats Moss. Plain has no strengths, but nothing resists it either, so Nudge is always a safe choice.',
      'A move that matches its user\'s own type hits 25% harder.',
    ]],
    ['Catching', [
      'Weaken a creature first: the lower its health, the better your chance. Rare creatures are harder to hold. The jar shakes three times, and if it holds, the creature is yours.',
      'You get Glow Jars from Professor Varga, from friends, from hidden caches, and from the Hearthstone.',
    ]],
    ['Team and Kinbook', [
      'Up to six creatures travel with you. The rest wait in your stash, and you can swap them in from the menu. Lead goes out first.',
      'The Kinbook shows every page of the sketchbook: what you have seen, what you have caught, and the memory each page brought back.',
    ]],
    ['Journal and lore', [
      'The Journal (menu, or press J) keeps track of what you are doing. The main story is always at the top with your next step. People around town ask for help too, and those quests appear under Helping people as soon as someone mentions them.',
      'When you load a saved game, a short "Last time..." note reminds you where you were and what you were doing.',
      'Lore is the history of Thistledown and of Gran, hidden in signs, doors, odd objects and what people tell you. Small sparkles mark hidden places worth a closer look. Everything you find is kept under Lore in the Journal.',
    ]],
    ['Play stats', [
      'Menu, then Stats, shows how you play: total time, each session, days played, time spent in each area, battles, catches, and where each session stopped. It stays inside your save and is never sent anywhere.',
    ]],
    ['Saving', [
      'The game saves by itself after battles, after conversations, every few steps and when you leave the page. Menu, then More, then Save now saves straight away.',
      'Playing on Claude: your progress saves to your Claude account. Open the same game link on your phone or computer, signed in to the same account, and press Continue. If another device saves newer progress while the game is open, a message offers to load it.',
      'Playing from the files (opening index.html): progress saves in that browser on that device only.',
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
