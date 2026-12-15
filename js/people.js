/* Wildkin: the people of Thistledown, the trainers, the creatures you meet in story
   scenes, signs and the story goal. All text follows WRITING.md.
   talk(state, phase, api) returns lines, or { lines, then } where then names a scene
   for story.js to play next ('starter', 'shop:bakery', 'duel:teo1' ...).
   "Name: text" lines are spoken; other lines are narration. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./data.js'));
    return;
  }
  root.WK = root.WK || {};
  root.WK.People = factory(root.WK.Data);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (D) {
  'use strict';

  const LOOK = {
    ren: { skin: '#f0c49a', hair: '#3b2a20', shirt: '#3f7fd0', pants: '#33415e', kind: 'adult' },
    varga: { skin: '#e8c0a0', hair: '#c9ccd6', shirt: '#f2f2f2', pants: '#4a4f63', kind: 'adult', glasses: true },
    teo: { skin: '#c98f62', hair: '#1d1a22', shirt: '#d8503a', pants: '#2f3340', kind: 'adult', cap: '#2a6f4f' },
    jules: { skin: '#8d5a3b', hair: '#1a1210', shirt: '#e0a03a', pants: '#4a3a5e', kind: 'adult', long: true },
    marta: { skin: '#f2c8a8', hair: '#8a5a3a', shirt: '#ffffff', pants: '#a04a3a', kind: 'adult', apron: true },
    hollis: { skin: '#d9a57c', hair: '#6a4a2a', shirt: '#5a8a4a', pants: '#3a3a3a', kind: 'adult' },
    pip: { skin: '#f0c49a', hair: '#d98a3a', shirt: '#f2d24a', pants: '#3a6ab0', kind: 'kid' },
    nadia: { skin: '#b57a52', hair: '#2a1a1a', shirt: '#8a3a6a', pants: '#2a2a3a', kind: 'adult', long: true, glasses: true },
    bram: { skin: '#d4a07a', hair: '#9a9a9a', shirt: '#5a6a3a', pants: '#4a3a2a', kind: 'adult', beard: true },
    gus: { skin: '#e0b090', hair: '#e0e0e0', shirt: '#7a5a3a', pants: '#3a4a6a', kind: 'adult', cap: '#7a7a7a' },
    dana: { skin: '#9a6a4a', hair: '#2a2a2a', shirt: '#f0a020', pants: '#3a3a4a', kind: 'adult', cap: '#f2d020' },
    marlo: { skin: '#d9a070', hair: '#5a4a3a', shirt: '#3a5a8a', pants: '#5a4a2a', kind: 'adult', beard: true, cap: '#a03a2a' },
  };

  /* ---------- the main people ---------- */
  function vargaFirst(api) {
    api.set('metVarga');
    return { lines: [
      'Prof. Varga: Close the door, Ren. Have you looked at the incubator yet?',
      'Ren: Not since last night. Why, what happened?',
      'Prof. Varga: The door was open all night and the growth broth is gone. There are muddy footprints all over the shelf, all different sizes.',
      'Ren: The fan was overheating, so I propped the door and the window. I meant to shut them after ten minutes.',
      'Prof. Varga: And then you fell asleep at the bench.',
      'Ren: Yes. I\'m sorry.',
      'Prof. Varga: Animals came in for the warmth and drank the broth. What they spilled went down the sink, and the sink drains to the duck pond.',
      'Prof. Varga: That broth makes plant cells grow in days instead of weeks. If it does the same to animals, people will notice by the weekend.',
      'Prof. Varga: The biosafety review is on Friday. I would like to know what we are dealing with before then.',
      'Ren: What do you need me to do?',
      'Prof. Varga: Find every kind that drank it. Catch one of each and log it, so I can see what the broth did to them.',
      'Prof. Varga: Three young ones were still asleep under the bench this morning. They\'re calm with people. Take one with you.',
    ], then: 'starter' };
  }

  function vargaRewards(s, api) {
    const c = D.kindsLogged(s.caught);
    if (c >= 4 && !api.flag('reward4')) { api.set('reward4'); api.give('jar', 5); return ['Prof. Varga: Four kinds already. You\'ll run short of jars at this rate, so take these.', 'You got 5 specimen jars.']; }
    if (c >= 8 && !api.flag('reward8')) { api.set('reward8'); api.give('broth', 3); return ['Prof. Varga: That makes eight. There\'s spare broth in the fridge, take some for the road. Not the yoghurt, that\'s mine.', 'You got 3 nutrient broths.']; }
    if (c >= 12 && !api.flag('reward12')) { api.set('reward12'); api.give('coins', 1000); return ['Prof. Varga: All twelve logged. The department pays students for field work, and as far as the forms know, this was field work.', 'You got 1000 coins.']; }
    return null;
  }

  function vargaNext(s, api) {
    if (!api.flag('gotBreezel')) return ['Prof. Varga: Start in town. A boy called Pip keeps telling people a flying sock took his kite. I\'d like to know what he actually saw.'];
    if (!api.flag('gotElderbark')) return ['Prof. Varga: That glider can push leaves aside with its wings. It should get you through the Old Grove gate, west of the meadow.', 'Prof. Varga: The grove warden rang me. Something large is standing in the clearing and the deer won\'t go near it.'];
    if (!api.flag('gotReedfin')) return ['Prof. Varga: Gus at the mill says something is sitting in his mill race and the wheel has stopped.', 'Prof. Varga: Millbrook is west of town. The bridge is out, so you\'ll need something that can grow a way across.'];
    if (!api.flag('gotCairnox')) return ['Prof. Varga: Dana at the quarry thinks something is living in the north cave. Take Quarry Road east from town.', 'Prof. Varga: The ford on the way is shallow, but bring something that\'s happy in water. And be polite to Dana, she\'s had a long week.'];
    if (!api.flag('ending') && !hasType(s, 'sun')) return ['Prof. Varga: The path up Lantern Hill is blocked by a dead thornbush. You\'ll need something that runs hot to clear it.', 'Prof. Varga: Embit come out in town after dark. Solune lie in the sun by the lake first thing in the morning.'];
    if (!api.flag('ending')) return ['Prof. Varga: The council keeps getting calls about the lanterns on the hill switching on by themselves. I think that\'s our last one.', 'Prof. Varga: Go up after dark, and take more jars than you think you need.'];
    return null;
  }

  function vargaTalk(s, ph, api) {
    if (!api.flag('metVarga')) return vargaFirst(api);
    if (!api.flag('hasStarter')) return { lines: ['Prof. Varga: Go on, pick one. They\'re waking up and they\'re hungry.'], then: 'starter' };
    const r = vargaRewards(s, api);
    if (r) return r;
    const next = vargaNext(s, api);
    if (next) return next;
    if (ph === 'evening') return ['Prof. Varga: I come out here in the evenings to water the seedlings. Nothing in here can run off, which is a nice change this week.'];
    return ['Prof. Varga: The review board wanted a name for them. I said Wildkin, since that\'s what you kept calling them.', 'Prof. Varga: Something still bothers me, though. You loaded twelve wells, and the plate has twenty-four. All of them are empty.'];
  }

  function leagueDone(s) {
    let n = 0;
    s.beaten.forEach((id) => { if (id.indexOf('teo') !== 0 && id.indexOf('vet') !== 0) n += 1; });
    return n >= 18;
  }

  function hasType(s, type) {
    let found = false;
    s.caught.forEach((id) => { if (D.SPECIES_BY_ID[id] && D.SPECIES_BY_ID[id].type === type) found = true; });
    return found;
  }

  function julesTalk(s, ph, api) {
    if (api.flag('gotElderbark') && ph === 'evening' && !api.flag('julesGig')) {
      api.set('julesGig'); api.give('broth', 2);
      return ['Jules is tuning a guitar in the corner of the bakery. The chairs are already stacked.', 'Jules: Oh, you came. They cancelled the open mic, but I wanted to see if you\'d turn up.', 'Ren: You could have texted me.', 'Jules: I know. Here, these were in our fridge with Varga\'s name on them. I figured you\'d want them.', 'You got 2 nutrient broths.'];
    }
    if (api.flag('ending')) return ['Jules: So are they kicking you out or not?', 'Ren: I don\'t think so. Varga is calling it a discovery.', 'Jules: Good. Then you can start paying me back for all that coffee.'];
    if (ph === 'morning') return ['Jules: You got in at four again, and you smelled like a pond. Are you okay?', 'Ren: I\'m fine. It\'s for the lab.', 'Jules: Okay. Eat something before you go out.'];
    if (ph === 'evening' && api.flag('gotElderbark')) return ['Jules: Marta lets me practise here after closing if I sweep up. It\'s the only quiet room in town.'];
    if (ph === 'evening') return ['Jules: There\'s an open mic at the bakery this week. You should come, if you\'re not out chasing animals.'];
    if (ph === 'night') return ['Jules is asleep with the desk lamp still on.'];
    return ['Jules: I told Dr. Osei you had the flu, so you\'re covered for Ecology today. That\'s twice now, though.'];
  }

  function teoTalk(s, ph, api) {
    if (!api.flag('teo1')) return ['Teo: Varga has been in a mood since seven. What did you do?'];
    if (api.flag('ending')) return ['Teo: I ended up with eleven. I\'m still annoyed about the twelfth.', 'Teo: Well done, though. I mean it.'];
    const n = Math.min(11, Math.max(1, D.kindsLogged(s.caught) - 1));
    return ['Teo: I\'m on ' + n + ' kinds. How many have you got? No, actually, don\'t tell me.'];
  }

  function martaTalk(s, ph, api) {
    if (!api.flag('martaAsk')) {
      api.set('martaAsk');
      return { lines: ['Marta: Are you the student with the animals? Something has been getting into my oven at night.', 'Marta: It ate a whole tray of croissants and left the tray. If it\'s one of yours, I want it out.', 'Marta: Now, did you want anything while you\'re here?'], then: 'shop:bakery' };
    }
    if (api.flag('ovenEmbit') && !api.flag('martaPaid')) {
      api.set('martaPaid'); api.give('bun', 5);
      return { lines: ['Marta: Two nights now and nothing has touched the oven. Thank you. Take these, they\'re from this morning.', 'You got 5 honey buns.'], then: 'shop:bakery' };
    }
    return { lines: ['Marta: Buns are fifteen coins. You look like you skipped breakfast again.'], then: 'shop:bakery' };
  }

  function pipTalk(s, ph, api) {
    if (!api.flag('pipKite')) {
      api.set('pipKite');
      return ['Pip: Are you looking for the flying sock?', 'Ren: It\'s not a sock. What did it do?', 'Pip: It grabbed my kite string and flew up the meadow. Now the kite is stuck in the trees at the very top, where it\'s windy.', 'Pip: It didn\'t look mean. I think it just liked the kite.'];
    }
    if (api.flag('gotBreezel') && !api.flag('kiteBack')) {
      api.set('kiteBack'); api.give('bun', 3);
      return ['Ren hands back the kite. It has a few new holes in it.', 'Pip: You got it. Is the sock okay?', 'Ren: It\'s fine. It\'s coming back to the lab with me.', 'Pip: Can I come and see it some time?', 'Ren: If your mum says yes.', 'Pip: Mum made too many buns again. You can have these.', 'You got 3 honey buns.'];
    }
    if (ph === 'evening' || ph === 'night') return ['Pip: I have to be in after tea, but I can see the whole square from my window.'];
    return ['Pip: Do they bite?', 'Ren: Some of them, if you grab them.', 'Pip: I won\'t grab them. I\'ll just look.'];
  }

  function nadiaTalk(s, ph, api) {
    if (api.flag('metNadia') && !api.flag('nadiaPrize') && leagueDone(s)) {
      api.set('nadiaPrize'); api.give('coins', 800);
      return ['Nadia: You beat all eighteen of them? I honestly thought someone would have stopped you by now.', 'Nadia: The town put some money together for whoever managed it. Nobody thought we\'d have to pay out.', 'You got 800 coins.'];
    }
    if (!api.flag('metNadia')) {
      api.set('metNadia');
      return ['Nadia: You\'re Ren, from Room 214? Three different people have told me about you this week.', 'Nadia: I\'ve been writing down every strange thing people report in town. Come and ask if you want to know what\'s going on.'];
    }
    if (!api.flag('gotBreezel')) return ['Nadia: Mrs Okafor\'s cat came home this morning with moss on its back. I\'m guessing that\'s to do with you.'];
    if (!api.flag('gotElderbark')) return ['Nadia: Bram the grove warden came in for a book on deer. He never comes in. He says the deer won\'t go near the clearing.'];
    if (!api.flag('gotReedfin')) return ['Nadia: Gus at the mill says his wheel stopped on Monday, and that something in the water looked at him.'];
    if (!api.flag('gotCairnox')) return ['Nadia: Dana at the quarry says a full skip moved six metres overnight. She measured it, of course.'];
    if (!api.flag('ending')) return ['Nadia: The council says the lanterns on Lantern Hill have a wiring fault. Nobody from the council has been up there at night.'];
    return ['Nadia: I\'ve filled a whole notebook this week. I might ask you to read it over for mistakes.'];
  }

  function bramTalk(s, ph, api) {
    if (!api.flag('gotElderbark')) return ['Bram: There\'s a big one standing in the clearing by the old oak. Hasn\'t moved in two days.', 'Bram: It shoved a deer out of the way yesterday, but gently. Go slow and you\'ll be fine.'];
    return ['Bram: The clearing\'s quiet again and the deer are back. Thanks for that.'];
  }

  function gusTalk(s, ph, api) {
    if (!api.flag('gotReedfin')) return ['Gus: Wheel stopped on Monday. There\'s something sat in the race and it won\'t budge.', 'Gus: I tried to shift it with a broom. It kept the broom.'];
    if (!api.flag('gusPaid')) { api.set('gusPaid'); api.give('coins', 300); return ['Gus: Wheel\'s turning again. I don\'t need to know what it was, I\'m just glad it\'s gone.', 'Gus: Here. It\'s what I\'d have paid a man to unjam it, so it\'s yours.', 'You got 300 coins.']; }
    return ['Gus: If you see my broom anywhere, I\'d like it back.'];
  }

  function danaTalk(s, ph, api) {
    if (!api.flag('gotCairnox')) return ['Dana: Nobody goes past here without a hard hat. I\'ll pretend I didn\'t see you.', 'Dana: Something big is living in the north cave. On Tuesday it moved a full skip six metres. I measured.'];
    return ['Dana: So that\'s what was living in my cave. You\'ll have to fill in an incident form, I\'m afraid. Two copies.'];
  }

  function marloTalk(s, ph, api) {
    if (api.flag('tackle') && !api.flag('tackleBack')) {
      api.set('tackleBack'); api.give('coins', 200); api.give('broth', 1);
      return ['Marlo: That\'s my tackle box. You went all the way out to the island for it?', 'Marlo: That eel was as long as three boats, you know. Here, for your trouble.', 'You got 200 coins and a nutrient broth.'];
    }
    if (!api.flag('marloAsk')) {
      api.set('marloAsk');
      return ['Marlo: I saw an eel out by the island last night. Long as my boat, with a light running down its back.', 'Marlo: I left my tackle box on the island when it came up. I\'m not going back out there for it.', 'Marlo: If you end up wading over, it\'s the green one.'];
    }
    return ['Marlo: That eel, I\'m telling you. Long as two boats. Maybe a bit more.'];
  }

  function hollisTalk() {
    return { lines: ['Hollis: Jars are twenty coins. Half the students in town have been in for them this week.'], then: 'shop:store' };
  }

  function teoWhere(s, ph) {
    const f = (k) => s.flags.has(k);
    if (!f('teo1')) return ['lab', 3, 4, 2];
    if (f('gotBreezel') && !f('teo2')) return ['grove', 22, 14, 2];
    if (f('gotCairnox') && !f('teo3')) return ['hill', 12, 17, 2];
    if (ph === 'morning' || ph === 'afternoon') return ['lab', 3, 4, 2];
    return null;
  }

  const NPCS = [
    { id: 'varga', name: 'Prof. Varga', look: LOOK.varga, talk: vargaTalk,
      sched: { morning: ['lab', 10, 2, 0], afternoon: ['lab', 10, 2, 0], evening: ['greenhouse', 5, 2, 0], night: null } },
    { id: 'jules', name: 'Jules', look: LOOK.jules, talk: julesTalk,
      sched: { morning: ['dorm', 7, 3, 1], afternoon: ['campus', 15, 14, 2], evening: ['bakery', 8, 4, 1], night: ['dorm', 7, 2, 1] } },
    { id: 'teo', name: 'Teo', look: LOOK.teo, talk: teoTalk, where: teoWhere },
    { id: 'marta', name: 'Marta', look: LOOK.marta, talk: martaTalk,
      sched: { morning: ['bakery', 4, 2, 0], afternoon: ['bakery', 4, 2, 0], evening: ['bakery', 4, 2, 0], night: null } },
    { id: 'hollis', name: 'Hollis', look: LOOK.hollis, talk: hollisTalk, at: ['store', 2, 2, 0] },
    { id: 'pip', name: 'Pip', look: LOOK.pip, talk: pipTalk,
      sched: { morning: ['town', 16, 23, 2], afternoon: ['town', 16, 23, 2], evening: ['piphouse', 6, 2, 1], night: ['piphouse', 6, 2, 1] } },
    { id: 'nadia', name: 'Nadia', look: LOOK.nadia, talk: nadiaTalk,
      sched: { morning: ['library', 6, 4, 0], afternoon: ['library', 6, 4, 0], evening: ['town', 27, 26, 1], night: null } },
    { id: 'bram', name: 'Bram', look: LOOK.bram, talk: bramTalk,
      sched: { morning: ['grove', 21, 7, 0], afternoon: ['grove', 21, 7, 0], evening: ['warden', 4, 3, 0], night: ['warden', 4, 3, 0] } },
    { id: 'gus', name: 'Gus', look: LOOK.gus, talk: gusTalk, at: ['mill', 11, 2, 0] },
    { id: 'dana', name: 'Dana', look: LOOK.dana, talk: danaTalk, at: ['office', 4, 2, 0] },
    { id: 'marlo', name: 'Marlo', look: LOOK.marlo, talk: marloTalk,
      sched: { morning: ['boathouse', 8, 2, 0], afternoon: ['lakeshore', 31, 27, 0], evening: ['boathouse', 8, 2, 0], night: ['boathouse', 8, 2, 0] } },
  ];

  /* ---------- trainers ----------
     They battle Ren the first time they spot him. at: [map, x, y, facing]. range: how far they see.
     team: [[species, gear or nothing], ...]. Further out, their creatures have grown more. */
  const T = (id, name, look, at, range, team, ...say) => ({ id, name, look, at, range, team, hello: say[0], lose: say[1], after: say[2] });
  const L = (skin, hair, shirt, pants, extra) => Object.assign({ skin, hair, shirt, pants, kind: 'adult' }, extra || {});
  const TRAINERS = [
    T('priya', 'Priya', L('#c98f62', '#1a1a2a', '#4aa06a', '#3a3a4a', { long: true }), ['campus', 6, 16, 3], 3, [['mossling']],
      ['Priya: Hey, you\'re the one from Room 214, right? I caught one of yours behind the bins last night.', 'Priya: Want to see if it\'s any good?'],
      ['Priya: Okay, yours is definitely better. Mine is still tiny.'], ['Priya: If yours get worn out, the field kits out in the wild will patch them up. Each one only works once a run, though.']),
    T('sam', 'Sam', L('#f0c49a', '#c0a060', '#e04a6a', '#2a2a3a'), ['campus', 23, 26, 1], 4, [['embit']],
      ['Sam: I found this one asleep on my radiator, and now it comes running with me. Want a battle?'],
      ['Sam: Fair enough. It\'s more of a sprinter anyway.'], ['Sam: Mine hates getting wet. Anything from the brook and it just sulks, so that\'s the way to beat it.']),
    T('ollie', 'Ollie', L('#8d5a3b', '#1a1210', '#4a7ad0', '#d0c090', { kind: 'kid' }), ['town', 10, 31, 2], 3, [['embit']],
      ['Ollie: My sister says I\'m not allowed one of these. Battle me before she gets home.'],
      ['Ollie: Please don\'t tell her.'], ['Ollie: When you beat one, it leaves stuff behind, like scales and moss. You can make things out of it on the workbench in your bag.']),
    T('hal', 'Hal', L('#e0b090', '#9a9a9a', '#6a7a4a', '#5a4a3a', { cap: '#5a6a3a' }), ['meadow', 22, 38, 1], 2, [['mossling']],
      ['Hal: I\'ve kept bird records on this meadow for thirty years. Now I\'ve got these to write up as well. Battle?'],
      ['Hal: Well, that\'s going in the notebook too.'], ['Hal: The mossy ones don\'t like heat, and the wind knocks them about. I\'ve watched the gliders bully them all week.']),
    T('gwen', 'Gwen', L('#d4a07a', '#a03a2a', '#d07a2a', '#3a4a5a'), ['meadow', 16, 30, 2], 2, [['embit']],
      ['Gwen: This one was asleep in my boot this morning. It hasn\'t left me alone since. Battle?'],
      ['Gwen: Ah well. It\'s heavier than it looks, at least.'], ['Gwen: If you lose out here it isn\'t the end of the world. You go home, and anything you\'ve learned comes with you.']),
    T('rosa', 'Rosa', L('#b57a52', '#2a1a1a', '#f0d040', '#d04a6a', { kind: 'kid' }), ['meadow', 23, 24, 1], 3, [['frillet']],
      ['Rosa: I named mine Kevin. Are you ready?'],
      ['Rosa: Kevin did his best.'], ['Rosa: Kevin hates moss. He won\'t even walk on the lawn any more.']),
    T('dev', 'Dev', L('#c98f62', '#2a2020', '#5a5ab0', '#3a3a3a', { glasses: true }), ['meadow', 15, 13, 2], 2, [['mossling'], ['thistlehog']],
      ['Dev: You\'re in Varga\'s lab? I\'m second year Biology. I\'ve got questions about how you grew these, but battle first.'],
      ['Dev: Okay, fair. My questions still stand.'], ['Dev: I merged two of mine to see what would happen. The one that stayed got bigger and picked up the other one\'s best move.']),
    T('ines', 'Ines', L('#e8c0a0', '#5a3a2a', '#3a8a8a', '#4a3a2a', { cap: '#c05a2a' }), ['grove', 28, 12, 1], 4, [['thistlehog'], ['mossling']],
      ['Ines: I came out here camping to get away from people, and then these two moved into my tent. Battle?'],
      ['Ines: Okay. You can have the path.'], ['Ines: There\'s a field kit just up the path from here. Use it once and you can start out from there next time.']),
    T('lowe', 'Dr. Lowe', L('#f2c8a8', '#d0d0d0', '#8a6a4a', '#4a4a4a', { glasses: true, beard: true }), ['grove', 8, 26, 2], 3, [['mossling'], ['embit']],
      ['Dr. Lowe: Botany department. That moss on yours is growing while it walks, and I\'d like a closer look.'],
      ['Dr. Lowe: Fascinating. Painful, but fascinating.'], ['Dr. Lowe: Moss holds up well against water and stone. Against fire it doesn\'t stand a chance, so keep it away from the warm ones.']),
    T('fen', 'Fen', L('#d9a070', '#4a3a2a', '#4a6a3a', '#3a4a6a', { cap: '#3a5a3a' }), ['millbrook', 10, 27, 2], 2, [['frillet'], ['reedfin']],
      ['Fen: I came out to fish and caught these two instead. Now nothing\'s biting. Fancy a battle?'],
      ['Fen: Back to the fishing, then. Not that there\'s anything left to catch.'], ['Fen: Two reed strips tied together make a splint. Put it on the one that takes the most hits and it heals up after every win.']),
    T('bea', 'Bea', L('#f0c49a', '#f0e0a0', '#d06aa0', '#3a3a6a', { kind: 'kid' }), ['millbrook', 24, 13, 1], 1, [['thistlehog'], ['mossling']],
      ['Bea: Battle me. If I win, Mum says I can have a dog.'],
      ['Bea: She was going to say no anyway.'], ['Bea: Still no dog. I\'ve got a prickly hedgehog thing instead, and it\'s better than a dog.']),
    T('kit', 'Kit', L('#c98f62', '#2a2a2a', '#20a0c0', '#2a2a2a', { cap: '#20a0c0' }), ['road', 22, 4, 0], 2, [['cindrel'], ['pebblit']],
      ['Kit: I nearly ran this one over on my bike. It bounced off the wheel and then followed me home. Battle?'],
      ['Kit: Okay, okay. I needed a new wheel anyway.'], ['Kit: The stony one can\'t stand anything wet, and moss gets the better of it too. It rides in my basket when it rains.']),
    T('abe', 'Abe', L('#e0b090', '#6a4a2a', '#f0a020', '#3a3a3a', { cap: '#f0d020' }), ['road', 30, 8, 1], 3, [['pebblit'], ['lichenclaw']],
      ['Abe: I\'m on the survey crew for this road, and something keeps eating my marker pegs. Is it one of yours?'],
      ['Abe: That\'s fair. I\'ll put it in the report.'], ['Abe: Two lots of grit make a grit wrap. My lads put one on the stone one and now it shrugs off a fair bit of every hit.']),
    T('jo', 'Jo', L('#9a6a4a', '#1a1a1a', '#f0a020', '#3a3a4a', { cap: '#f2d020' }), ['quarry', 21, 16, 1], 2, [['pebblit'], ['cindrel']],
      ['Jo: I\'m on my lunch break, so I\'ve got about twenty minutes. Battle?'],
      ['Jo: Eighteen minutes. Not bad at all.'], ['Jo: The warm one sits on my sandwiches to keep them toasty. Shame it goes down so fast against stone.']),
    T('rafe', 'Rafe', L('#f0c49a', '#a03a2a', '#f0a020', '#3a3a4a', { cap: '#f2d020' }), ['quarry', 14, 22, 2], 2, [['cindrel'], ['cobbleback', 'gritwrap']],
      ['Rafe: Dana says no animals on site. I\'m not sure these count as animals. Battle?'],
      ['Rafe: Just don\'t mention this to Dana.'], ['Rafe: She already knew. Anyway, the cave\'s past the office to the north. Stone ones are tough, so bring something from the brook.']),
    T('sasha', 'Sasha', L('#b57a52', '#3a2a1a', '#a04ad0', '#2a2a3a', { long: true }), ['quarry', 22, 8, 1], 3, [['thistlehog'], ['cobbleback']],
      ['Sasha: I come here to climb at weekends. Today I\'ve mostly been battling. Ready?'],
      ['Sasha: Ouch. Rope burn would have hurt less.'], ['Sasha: The beetle one climbs better than I do. Bring moss against it, it can\'t do much about moss.']),
    T('nell', 'Nell', L('#e8c0a0', '#d0a040', '#20a0a0', '#20a0a0'), ['lakeshore', 11, 22, 1], 2, [['fennewt'], ['fennewt']],
      ['Nell: I swam with these two this morning. They\'re much faster in the water than I am. Battle?'],
      ['Nell: Okay, you win. They\'ll be sulking all afternoon.'], ['Nell: Watch the lake after dark. Something long comes up near the island, and Marlo won\'t stop talking about it.']),
    T('otto', 'Otto', L('#d4a07a', '#5a5a5a', '#c0c0c0', '#4a4a6a', { beard: true }), ['lakeshore', 20, 4, 0], 1, [['cindrel', 'cinderband'], ['lichenclaw']],
      ['Otto: I paint the lake, and these two keep wandering into the picture. Let\'s settle it.'],
      ['Otto: Fine. I\'ll just paint them in.'], ['Otto: The fox with the mane only shows up out on the point first thing in the morning. It\'s gone by the time the light\'s good.']),
  ];

  /* Off the main path: three tough trainers who never call Ren over. Talk to them to battle. Their creatures wear gear.
     They count for nothing in the trainer quest, and pay in broth as well as coins. */
  const V = (id, name, look, at, team, gift, ...say) => Object.assign(T(id, name, look, at, 0, team, ...say), { tough: true, gift });
  const VETERANS = [
    V('vetIrene', 'Irene', L('#e0b090', '#e8e8e8', '#7a4a8a', '#3a3a4a', { long: true }), ['meadow', 37, 10, 1],
      [['thistlehog', 'gritwrap'], ['pebblit'], ['breezel', 'downcollar']], { broth: 2 },
      ['Irene: I ran the county show for twenty years, so I know a well kept animal when I see one. Want to try against mine?'],
      ['Irene: You read the types well. That\'s most of it.'], ['Irene: Come back when yours have grown a bit. I\'d like to see what they turn into.']),
    V('vetMoss', 'Moss', L('#9a6a4a', '#3a2a1a', '#3a6a3a', '#4a3a2a', { beard: true, cap: '#2a4a2a' }), ['millbrook', 33, 26, 1],
      [['fennewt'], ['reedfin', 'quickfin'], ['lichenclaw', 'poultice']], { broth: 3 },
      ['Moss: Thirty years I\'ve fished this stream, and these three know it better than I do. Fancy a go?'],
      ['Moss: Fair enough. The stream\'s yours today.'], ['Moss: The newt has taken to sleeping in my waders. I\'ve given up trying to stop it.']),
    V('vetAnya', 'Anya', L('#c98f62', '#1a1a2a', '#c04a3a', '#2a2a3a', { glasses: true }), ['lakeshore', 37, 13, 1],
      [['kitewing', 'cinderband'], ['pikestrider', 'quickfin'], ['cobbleback', 'gritwrap']], { broth: 4, jar: 5 },
      ['Anya: I\'m a field ecologist. I\'ve been watching yours change all week. Let\'s see if they\'re ready.'],
      ['Anya: They\'re ready. Take these, I\'ve got more than I need.'], ['Anya: I\'m writing these up for a journal. You\'ll be on the paper too, as long as you send me your notes.']),
  ];
  for (let i = 0; i < VETERANS.length; i++) TRAINERS.push(VETERANS[i]);

  /* Teo's team grows. His first duel uses a creature that is even with Ren's starter; later ones lead with
     the type that beats it, so Ren has a reason to bring a second type along. By the third, his counter has grown and one wears gear. */
  const EVEN = { embit: 'breezel', mossling: 'thistlehog', frillet: 'breezel' };
  const COUNTER = { embit: ['frillet', 'fennewt'], mossling: ['embit', 'cindrel'], frillet: ['mossling', 'lichenclaw'] };
  function teoTeam(stage, starter) {
    const counter = COUNTER[starter] || COUNTER.embit;
    if (stage === 1) return [[EVEN[starter] || 'breezel']];
    if (stage === 2) return [['pebblit'], ['breezel'], [counter[0]]];
    return [['thistlehog', 'gritwrap'], ['pebblit'], [counter[1]]];
  }

  const TEO_LINES = {
    teo1: { hello: ['Teo: Hang on. If these end up in a paper, I want my name on it too.', 'Teo: I caught one on the window ledge on my way in. It was asleep at the time.', 'Teo: First one to log all twelve wins. Let\'s see what you picked.'],
      win: ['Teo: Okay, one to you. I\'m keeping count, though.'], lose: ['Teo: One to me. I\'m writing that down.'] },
    teo2: { hello: ['Teo: Took you long enough. I\'ve been out here since seven.', 'Teo: Whoever wins gets to go after the big one in the clearing.'],
      win: ['Teo: Fine, it\'s yours. I don\'t even like trees.'], lose: ['Teo: Go and rest up. I\'ll still be here.'] },
    teo3: { hello: ['Teo: The one with the lanterns is the last one, and I\'m having it.', 'Teo: I\'ve been up here two hours and I can\'t feel my hands, so let\'s get on with it.'],
      win: ['Teo: Fine. Go on, then. It\'s been circling the bench since eleven.'], lose: ['Teo: Come back when you\'ve warmed up. I\'ll still be freezing.'] },
  };

  /* ---------- creatures met in story scenes ----------
     Each is a boss: it cannot be knocked out, only worn down and caught. boost: how much bigger and stronger it is
     than a wild one. ends: catching it ends the run as a win and moves the story on. */
  const night = (ph) => ph === 'night' || ph === 'evening';
  const BEASTS = [
    { id: 'breezel', species: 'breezel', boost: 1.1, ends: true, at: ['meadow', 30, 8, 0], flag: 'gotBreezel', when: () => true,
      intro: ['Up at the top of the meadow, a long, fluffy animal is hanging on to a kite string and riding the wind.', 'It sees Ren coming and holds on tighter.'] },
    { id: 'elderbark', species: 'elderbark', boost: 1, ends: true, at: ['grove', 10, 19, 3], flag: 'gotElderbark', when: () => true,
      intro: ['Something the size of a pony is standing under the old oak, with its hooves sunk into the soil.', 'It turns its head and its branches slowly towards Ren, and stays exactly where it is.'] },
    { id: 'reedfin', species: 'reedfin', boost: 1.6, ends: true, at: ['mill', 9, 1, 0], flag: 'gotReedfin', when: () => true,
      intro: ['A big whiskered fish is wedged in the mill race, right against the wheel. Gus\'s broom is stuck under its fin.', 'It thrashes when Ren gets close. It likes it here.'] },
    { id: 'cairnox', species: 'cairnox', boost: 1.33, ends: true, at: ['cave', 16, 5, 0], flag: 'gotCairnox', when: () => true,
      intro: ['What Ren took for a boulder lets out a long breath, and lichen slides off its back.', 'It has been lying here long enough to press a dent into the cave floor.'] },
    { id: 'solune', species: 'solune', boost: 1.3, at: ['lakeshore', 36, 7, 1], flag: 'gotSolune', when: (s, ph) => ph === 'morning',
      intro: ['A fox with a bright orange mane is lying out on the point in the first of the sun.', 'It hears Ren, gets up, and watches him to see what he does next.'] },
    { id: 'lumoth', species: 'lumoth', boost: 1.35, ends: true, at: ['hill', 12, 7, 0], flag: 'ending', when: (s, ph) => night(ph) && s.flags.has('teo3'),
      intro: ['Every lantern on the hill is lit. Moths circle each one.', 'In the middle, over the bench, is a moth as big as a cat, glowing.', 'Ren: That\'s the last one. The broth must have soaked down to wherever it was sleeping.', 'It drifts down to get a look at Ren, more curious than scared.'] },
  ];

  /* ---------- signs ---------- */
  const SIGNS = {
    campusGate: ['Thistledown College', 'North gate: Thistledown town.'],
    labSign: ['Science Hall', 'Biology, Chemistry, Room 214 (Varga Lab). Lab coats past this point.'],
    dormSign: ['Ashcombe Hall', 'Quiet hours 11 PM to 7 AM. Someone has added "frogs excepted" in pen.'],
    greenSign: ['Greenhouse', 'Please close the door. The tomatoes are trying to leave.'],
    townNorth: ['North: Breezy Meadow', 'Lantern Hill beyond. Please keep dogs on leads.'],
    townSquare: ['Thistledown Square', 'The field kit by the fountain is free to use. Courtesy of the college.'],
    townWest: ['West: Millbrook', 'Mill tours cancelled until further notice.'],
    townEast: ['East: Quarry Road', 'Heavy vehicles. The ford floods after rain.'],
    townSouth: ['South: Thistledown College', 'Visitors sign in at the porter\'s lodge.'],
    meadowSouth: ['Breezy Meadow', 'South: Thistledown. Watch for ledges, you can only jump down.'],
    meadowRest: ['Rest stop', 'Field kit here. Put the lid back on.'],
    hillPath: ['Lantern Hill', 'Path closed: rockfall. A dead thornbush has grown across the steps.'],
    groveWay: ['West: Old Grove', 'Warden: B. Mercer. The gate is often blocked by leaf fall.'],
    lakeWay: ['East: Lakeshore', 'No swimming past the buoys.'],
    groveSign: ['Old Grove', 'The oak in the clearing is over four hundred years old. Please do not climb it.'],
    groveSouth: ['South: Millbrook', 'Leaf fall blocks this path most of the year. Use the meadow gate.'],
    millSign: ['Millbrook Mill', 'Stone-ground flour since 1880. Wheel currently stopped.'],
    bridgeSign: ['Mill Bridge', 'Closed. Two planks missing. Use the ford to the south if you can.'],
    groveNorth: ['North: Old Grove', 'Overgrown. Bring secateurs.'],
    roadSign: ['Quarry Road', 'Ford ahead. Shallow, but slippery.'],
    fordSign: ['Ford', 'Depth gauge: 40 cm. Someone has drawn a fish at the 40.'],
    quarrySign: ['Old Quarry', 'Hard hats beyond this point. Site office: D. Okoro, foreman.'],
    caveSign: ['North Cave', 'Unstable. Keep out. This means you.'],
    quarryNorth: ['North: Lakeshore', 'Track blocked by rockfall.'],
    lakeSign: ['Lakeshore', 'Boats for hire at the boathouse. Ask Marlo.'],
    boatSign: ['Boathouse', 'Bait, tackle, tall stories.'],
    hillSign: ['Lantern Hill', 'Lanterns lit by the council from dusk. Lately, also by nobody.'],
  };

  /* ---------- things you can look at ---------- */
  const THINGS = {
    O: ['A fountain. Somebody has thrown in a lab glove.'],
    L: ['A lamp post. Moths are already circling it.'],
    I: ['The incubator. Its door is open. The broth flask is empty, and small muddy footprints cross the shelf.'],
    M: 'pc',
    V: ['The mill wheel. A few dripping paddles, not moving.'],
    Z: ['The old oak. The bark is worn smooth where something has leaned on it.'],
    k: ['Books, mostly about soil. One about deer behaviour.'],
    z: ['The oven. Warm.'],
    p: ['A pot plant. It looks well looked after.'],
    G: ['Greenhouse glass, misted on the inside.'],
    '~': ['The water is cold and clear.'],
    y: ['Crates. Heavy.'],
    a: ['A lab bench. Pipettes, a timer, three cold coffees.'],
    n: ['A table.'],
    q: ['A bed. Not yours.'],
  };

  /* ---------- the story goal shown on screen ---------- */
  function goal(s) {
    const f = (k) => s.flags.has(k);
    if (!f('metVarga')) return 'Go to Room 214 in the Science Hall, north of the dorm.';
    if (!f('hasStarter') || !f('teo1')) return 'Talk to Prof. Varga in the lab.';
    if (!f('gotBreezel')) return f('pipKite') ? 'Find Pip\'s kite at the top of Breezy Meadow.' : 'Find Pip in Thistledown square.';
    if (!f('gotElderbark')) return 'Clear the leaves at the Old Grove gate, west of the meadow.';
    if (!f('gotReedfin')) return 'Reach the mill in Millbrook, west of town.';
    if (!f('gotCairnox')) return 'Cross the ford on Quarry Road and search the quarry cave.';
    if (!hasType(s, 'sun')) return 'Log a sun type to burn the thorns on Lantern Hill.';
    if (!f('teo3')) return 'Beat Teo on Lantern Hill. He is waiting on the path.';
    if (!f('ending')) return 'Go up Lantern Hill at night.';
    return 'Fill your log and beat every trainer.';
  }

  /* ---------- scenes ---------- */
  const SCENES = {
    intro: [
      'Science Hall, Room 214. 2:40 in the morning.',
      'Ren: Incubator at thirty-seven degrees. Twelve plant samples in Varga\'s growth broth, lids on.',
      'Ren: The fan\'s rattling again. I\'ll prop the door and open the window for ten minutes, just to cool it down.',
      'Ren sits down at the bench to wait.',
    ],
    wake: [
      'Jules: Ren. Your phone has been buzzing for an hour.',
      'Jules: You got in at four, by the way. I heard you.',
      'Seven messages from Prof. Varga. The last one says: "214. Now."',
    ],
    campusBlock: ['Ren: I should go to the lab first. Varga\'s messages are getting shorter.'],
    starterPicked: ['Prof. Varga: Take these specimen jars. A tired one will usually climb into a jar by itself, because they like the smell of the broth.', 'You got 5 specimen jars.'],
    afterTeo1: ['Prof. Varga: If you two are quite finished.', 'Prof. Varga: Start in town, north of campus. A boy called Pip says a flying sock took his kite. I\'d like to know what he saw.'],
    ending: [
      'One by one the lanterns go out as the moths drift off down the hill.',
      'Ren: That\'s all twelve.',
      'The next morning, Room 214.',
      'Teo: Twelve? I\'ve got eleven. Twelve if you count the one that bit me.',
      'Prof. Varga: I read your log last night. It\'s careful work, which almost makes up for the window.',
      'Prof. Varga: I\'m reporting it to the review board as a discovery. Your name goes on it, second.',
      'Ren: Why second?',
      'Prof. Varga: Because I\'m the one who has to explain the window.',
      'Prof. Varga: One more thing. You loaded twelve wells, and the plate has twenty-four.',
      'Prof. Varga: All twenty-four are empty.',
    ],
    teoHeals: ['Teo: Your lot look worn out. Here, I brought some broth.', 'Ren\'s team is fully healed.', 'Teo: I want a fair fight. And then I want to win it.'],
    blackout: ['Ren gets his team back to the lab. They are fine, just tired.', 'The run is over. Whoever beat them will still be out there next time.'],
    practiceLoss: ['That one is lost. Nobody is hurt, and the team gets a rest.'],
  };

  return { LOOK, NPCS, TRAINERS, teoTeam, TEO_LINES, BEASTS, SIGNS, THINGS, goal, hasType, SCENES };
}));
