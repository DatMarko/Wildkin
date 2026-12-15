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
      'Prof. Varga: The incubator door was open when I came in. Your growth broth is gone. All of it.',
      'Prof. Varga: There are footprints in the spill. Small ones. Several kinds.',
      'Ren: The fan was overheating. I propped the door and the window for ten minutes.',
      'Prof. Varga: Ten minutes.',
      'Ren: I may have fallen asleep at the bench.',
      'Prof. Varga: The broth speeds up growth. It was meant for plant tissue. Animals came in for the warmth and drank it, and the rest went down the sink.',
      'Prof. Varga: The sink drains to the duck pond. The pond feeds Millbrook. Millbrook runs to the lake.',
      'Prof. Varga: Anything that drank it is growing up in days instead of years. The biosafety review is on Friday.',
      'Prof. Varga: If I report it, the lab closes. If I don\'t, I need one of every kind that drank it caught, checked and logged.',
      'Ren: So you\'re not reporting it.',
      'Prof. Varga: I haven\'t decided. Bring them in and I\'ll have less to decide.',
      'Prof. Varga: Three young ones fell asleep under the bench, full of broth. They\'re tame. Take one.',
    ], then: 'starter' };
  }

  function vargaRewards(s, api) {
    const c = D.kindsLogged(s.caught);
    if (c >= 4 && !api.flag('reward4')) { api.set('reward4'); api.give('jar', 5); return ['Prof. Varga: Four kinds logged. Here, more jars. Don\'t waste them.', 'You got 5 specimen jars.']; }
    if (c >= 8 && !api.flag('reward8')) { api.set('reward8'); api.give('broth', 3); return ['Prof. Varga: Eight. Take some broth from the fridge. Leave the yoghurt, that one\'s mine.', 'You got 3 nutrient broths.']; }
    if (c >= 12 && !api.flag('reward12')) { api.set('reward12'); api.give('coins', 1000); return ['Prof. Varga: Twelve of twelve. The department pays for field work. Technically this is field work.', 'You got 1000 coins.']; }
    return null;
  }

  function vargaNext(s, api) {
    if (!api.flag('gotBreezel')) return ['Prof. Varga: A boy in town has been telling everyone a flying sock stole his kite. Start with him.'];
    if (!api.flag('gotElderbark')) return ['Prof. Varga: A fluff glider. They nest in the meadow hedges. It will grow faster than anything else you have.', 'Prof. Varga: The grove warden called. Something large in the Old Grove, west of the meadow. Your Breezel can shift the leaves at the gate.'];
    if (!api.flag('gotReedfin')) return ['Prof. Varga: The miller in Millbrook says his wheel has stopped. West of town. The bridge is out, so bring something that grows.'];
    if (!api.flag('gotCairnox')) return ['Prof. Varga: Quarry Road, east of town. The ford is shallow if you have something that knows water.', 'Prof. Varga: Dana runs the quarry. Be polite. She is not.'];
    if (!api.flag('ending') && !hasType(s, 'sun')) return ['Prof. Varga: The hill path is choked with dead thorn. You need something that runs hot.', 'Prof. Varga: Embit come out after dark in town. Solune are out at dawn by the lake.'];
    if (!api.flag('ending')) return ['Prof. Varga: The lanterns on Lantern Hill keep switching on by themselves. Big moths, apparently.', 'Prof. Varga: Go at night. Take jars.'];
    return null;
  }

  function vargaTalk(s, ph, api) {
    if (!api.flag('metVarga')) return vargaFirst(api);
    if (!api.flag('hasStarter')) return { lines: ['Prof. Varga: Pick one. They\'re getting restless.'], then: 'starter' };
    const r = vargaRewards(s, api);
    if (r) return r;
    const next = vargaNext(s, api);
    if (next) return next;
    if (ph === 'evening') return ['Prof. Varga: I come here to water things that can\'t walk off. It\'s restful.'];
    return ['Prof. Varga: The review board wants a name for the organisms. I told them "Wildkin". You said it once and it stuck.', 'Prof. Varga: Twelve wells were loaded. The plate has twenty-four. All twenty-four are empty. We\'ll talk about that.'];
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
      return ['Jules is tuning a guitar in the corner. Nobody else is here.', 'Jules: You came. The open mic was cancelled. I didn\'t tell you, to see if you\'d turn up.', 'Ren: That\'s mean.', 'Jules: It worked. Here, Varga left these in our fridge. They\'re not food. I checked.', 'You got 2 nutrient broths.'];
    }
    if (api.flag('ending')) return ['Jules: So you\'re not getting expelled.', 'Ren: Probably not.', 'Jules: Good. You owe me nine coffees. I wrote them down.'];
    if (ph === 'morning') return ['Jules: You came in at four again. You smelled like a pond.', 'Jules: I\'m not asking. I\'m just saying it was a pond.'];
    if (ph === 'evening' && api.flag('gotElderbark')) return ['Jules: Marta lets me practise here if I sweep up. Best deal in town.'];
    if (ph === 'evening') return ['Jules: Open mic at the bakery, some evening this week. You should come. You won\'t, but you should.'];
    if (ph === 'night') return ['Jules is asleep. One sock on.'];
    return ['Jules: I told Dr. Osei you had flu. That\'s twice. Next time you have actual flu, nobody will believe you.'];
  }

  function teoTalk(s, ph, api) {
    if (!api.flag('teo1')) return ['Teo: Don\'t look at me. I didn\'t leave the door open.'];
    if (api.flag('ending')) return ['Teo: I logged eleven. Eleven is a great number. Nobody remembers who got twelve.', 'Teo: Except me. I remember.'];
    const n = Math.min(11, Math.max(1, D.kindsLogged(s.caught) - 1));
    return ['Teo: I\'m on ' + n + ' kinds. Don\'t tell me yours. I\'ll find out anyway.'];
  }

  function martaTalk(s, ph, api) {
    if (!api.flag('martaAsk')) {
      api.set('martaAsk');
      return { lines: ['Marta: Something\'s been in my oven at night. Ate a full tray of croissants. Left the tray.', 'Marta: If you\'re the student with the animals, it\'s yours. Get it out.', 'Marta: Now, are you buying or just standing there?'], then: 'shop:bakery' };
    }
    if (api.flag('ovenEmbit') && !api.flag('martaPaid')) {
      api.set('martaPaid'); api.give('bun', 5);
      return { lines: ['Marta: Two nights, no missing croissants. Take these before I change my mind.', 'You got 5 honey buns.'], then: 'shop:bakery' };
    }
    return { lines: ['Marta: Buns are fifteen. They\'re worth twenty. Don\'t tell anyone.'], then: 'shop:bakery' };
  }

  function pipTalk(s, ph, api) {
    if (!api.flag('pipKite')) {
      api.set('pipKite');
      return ['Pip: Are you the one looking for the flying sock?', 'Ren: It\'s not a sock.', 'Pip: It took my kite. It\'s in a tree in the meadow, at the top, where it\'s windy.', 'Pip: It wouldn\'t let go of the string. It looked happy. I don\'t know. Its face is mostly fluff.'];
    }
    if (api.flag('gotBreezel') && !api.flag('kiteBack')) {
      api.set('kiteBack'); api.give('bun', 3);
      return ['Ren hands back the kite. It has a few more holes than before.', 'Pip: Can I keep the sock?', 'Ren: No.', 'Pip: Can I visit the sock?', 'Ren: ...Yes.', 'Pip: Mum made too many buns. Take them or I\'ll have to eat them.', 'You got 3 honey buns.'];
    }
    if (ph === 'evening' || ph === 'night') return ['Pip: I\'m not allowed out after tea. I\'m allowed to look out the window, though.'];
    return ['Pip: Do they bite?', 'Ren: Some of them.', 'Pip: Which ones?', 'Ren: Mostly the ones you\'d expect.'];
  }

  function nadiaTalk(s, ph, api) {
    if (api.flag('metNadia') && !api.flag('nadiaPrize') && leagueDone(s)) {
      api.set('nadiaPrize'); api.give('coins', 800);
      return ['Nadia: Eighteen. I had you down for twelve and a broken wrist.', 'Nadia: The town pooled some money for whoever beat everyone. Nobody expected it to be paid.', 'You got 800 coins.'];
    }
    if (!api.flag('metNadia')) {
      api.set('metNadia');
      return ['Nadia: You\'re Ren. The 214 student. I\'ve heard nothing about you, and certainly not from three different people.', 'Nadia: I keep notes on everything odd in town this week. For research. Ask any time.'];
    }
    if (!api.flag('gotBreezel')) return ['Nadia: Mrs Okafor\'s cat came home with moss on it. Moss. On a cat. That\'s your lawn ones, I assume.'];
    if (!api.flag('gotElderbark')) return ['Nadia: Bram, the grove warden, came in for a book on deer behaviour. He never comes in. Something in the grove is bothering the deer.'];
    if (!api.flag('gotReedfin')) return ['Nadia: Gus at the mill says his wheel stopped on Monday. He also says it "looked at him". He has said odder things.'];
    if (!api.flag('gotCairnox')) return ['Nadia: A skip at the quarry moved six metres overnight. Dana measured it. Dana measures everything.'];
    if (!api.flag('ending')) return ['Nadia: The council says the lanterns on Lantern Hill have a wiring fault. The council has not been up there at night.'];
    return ['Nadia: My notes for this week are forty pages. I\'m thinking of a second volume.'];
  }

  function bramTalk(s, ph, api) {
    if (!api.flag('gotElderbark')) return ['Bram: Big one. In the clearing, by the old oak.', 'Bram: Pushed a deer out yesterday. Gently. Don\'t stand on its feet.'];
    return ['Bram: Clearing\'s quiet.', 'Bram: Deer are back.'];
  }

  function gusTalk(s, ph, api) {
    if (!api.flag('gotReedfin')) return ['Gus: Wheel\'s stopped. Something\'s sitting in the race and it won\'t shift.', 'Gus: I poked it with a broom. It took the broom.'];
    if (!api.flag('gusPaid')) { api.set('gusPaid'); api.give('coins', 300); return ['Gus: Wheel\'s turning. Flour by Thursday. I\'m not asking what it was.', 'Gus: Here. That\'s what a man charges to unjam a wheel, so it\'s what I pay.', 'You got 300 coins.']; }
    return ['Gus: Still got no broom.'];
  }

  function danaTalk(s, ph, api) {
    if (!api.flag('gotCairnox')) return ['Dana: Hard hats past this point. You don\'t have one, so I didn\'t see you.', 'Dana: Something big is living in the north cave. It moved a full skip on Tuesday. Six metres. I measured.'];
    return ['Dana: You walked out of my cave with a rock that walks.', 'Dana: I\'ll need that in writing. Two copies.'];
  }

  function marloTalk(s, ph, api) {
    if (api.flag('tackle') && !api.flag('tackleBack')) {
      api.set('tackleBack'); api.give('coins', 200); api.give('broth', 1);
      return ['Marlo: My box! The eel didn\'t get it.', 'Marlo: Eel was as long as three boats, by the way. Here. For your trouble.', 'You got 200 coins and a nutrient broth.'];
    }
    if (!api.flag('marloAsk')) {
      api.set('marloAsk');
      return ['Marlo: Saw an eel last night. Long as my boat. Glowing down the back.', 'Marlo: Left my tackle box on the island when it came up. I\'m not going back out there.', 'Marlo: If you happen to wade over, it\'s green. You can\'t miss it.'];
    }
    return ['Marlo: That eel. Long as two boats. Maybe two and a bit.'];
  }

  function hollisTalk() {
    return { lines: ['Hollis: Jars are twenty. I don\'t know what you want them for and I\'m not asking.'], then: 'shop:store' };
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
      ['Priya: You\'re the 214 kid. Everyone in Ecology knows.', 'Priya: I caught one of yours behind the bins. Let\'s see if yours is any better.'],
      ['Priya: Okay. Yours is better.'], ['Priya: Mine lives in a fish tank now. It seems fine with it.']),
    T('sam', 'Sam', L('#f0c49a', '#c0a060', '#e04a6a', '#2a2a3a'), ['campus', 23, 26, 1], 4, [['embit']],
      ['Sam: I found this one asleep on my radiator. Now it\'s my running partner. Fight?'],
      ['Sam: It\'s fine. It doesn\'t like running anyway.'], ['Sam: It sits on my shoulder while I run. Keeps my neck warm.']),
    T('ollie', 'Ollie', L('#8d5a3b', '#1a1210', '#4a7ad0', '#d0c090', { kind: 'kid' }), ['town', 10, 31, 2], 3, [['embit']],
      ['Ollie: My big sister says these are illegal. Battle me before she gets home.'],
      ['Ollie: Don\'t tell my sister.'], ['Ollie: My sister\'s got one too now. Hers is bigger.']),
    T('hal', 'Hal', L('#e0b090', '#9a9a9a', '#6a7a4a', '#5a4a3a', { cap: '#5a6a3a' }), ['meadow', 22, 38, 1], 2, [['mossling']],
      ['Hal: Thirty years birdwatching. Now this. Do you know how annoying this is for my records?'],
      ['Hal: Well. That\'s going in the notebook too.'], ['Hal: I\'ve started a separate notebook for yours.']),
    T('gwen', 'Gwen', L('#d4a07a', '#a03a2a', '#d07a2a', '#3a4a5a'), ['meadow', 16, 30, 2], 2, [['embit']],
      ['Gwen: Found this one in my boot this morning. Battle?'],
      ['Gwen: It\'s heavier than it looks. So is my boot now.'], ['Gwen: I hike in sandals now.']),
    T('rosa', 'Rosa', L('#b57a52', '#2a1a1a', '#f0d040', '#d04a6a', { kind: 'kid' }), ['meadow', 23, 24, 1], 3, [['frillet']],
      ['Rosa: I named mine Kevin. Ready?'],
      ['Rosa: Kevin did his best.'], ['Rosa: Kevin sleeps in my lunchbox. Mum doesn\'t know.']),
    T('dev', 'Dev', L('#c98f62', '#2a2020', '#5a5ab0', '#3a3a3a', { glasses: true }), ['meadow', 15, 13, 2], 2, [['mossling'], ['thistlehog']],
      ['Dev: Biology second year. I have questions about your methods, and also I want to fight.'],
      ['Dev: My questions still stand.'], ['Dev: Was the medium agar-based? You don\'t have to answer. I\'ll guess.']),
    T('ines', 'Ines', L('#e8c0a0', '#5a3a2a', '#3a8a8a', '#4a3a2a', { cap: '#c05a2a' }), ['grove', 28, 12, 1], 4, [['thistlehog'], ['mossling']],
      ['Ines: I came camping to get away from people. You are a person.'],
      ['Ines: Still a person.'], ['Ines: The prickly one sleeps in my boot. I\'ve stopped fighting it.']),
    T('lowe', 'Dr. Lowe', L('#f2c8a8', '#d0d0d0', '#8a6a4a', '#4a4a4a', { glasses: true, beard: true }), ['grove', 8, 26, 2], 3, [['mossling'], ['embit']],
      ['Dr. Lowe: Botany department. That moss is photosynthesising while it walks. I want a closer look.'],
      ['Dr. Lowe: Fascinating. Ow.'], ['Dr. Lowe: I\'d like a sample. Not now. When it\'s asleep.']),
    T('fen', 'Fen', L('#d9a070', '#4a3a2a', '#4a6a3a', '#3a4a6a', { cap: '#3a5a3a' }), ['millbrook', 10, 27, 2], 2, [['frillet'], ['reedfin']],
      ['Fen: Went fishing. Caught these. Fish are scared off for a mile.'],
      ['Fen: Back to fishing, then. Not that there are any.'], ['Fen: These two eat my bait. Every time.']),
    T('bea', 'Bea', L('#f0c49a', '#f0e0a0', '#d06aa0', '#3a3a6a', { kind: 'kid' }), ['millbrook', 24, 13, 1], 1, [['thistlehog'], ['mossling']],
      ['Bea: Battle me. If I win I\'m allowed a dog.'],
      ['Bea: Mum said that anyway.'], ['Bea: I\'m still not allowed a dog. I have a hedgehog made of thistles.']),
    T('kit', 'Kit', L('#c98f62', '#2a2a2a', '#20a0c0', '#2a2a2a', { cap: '#20a0c0' }), ['road', 22, 4, 0], 2, [['cindrel'], ['pebblit']],
      ['Kit: Cycled into this one. It went straight under my wheel and bounced off. Fight?'],
      ['Kit: I need a new wheel anyway.'], ['Kit: Mine rides in the basket. It hates hills.']),
    T('abe', 'Abe', L('#e0b090', '#6a4a2a', '#f0a020', '#3a3a3a', { cap: '#f0d020' }), ['road', 30, 8, 1], 3, [['pebblit'], ['lichenclaw']],
      ['Abe: Survey crew. I\'m supposed to measure this road. Something keeps eating my markers.'],
      ['Abe: That\'s fair.'], ['Abe: It\'s eating the markers again.']),
    T('jo', 'Jo', L('#9a6a4a', '#1a1a1a', '#f0a020', '#3a3a4a', { cap: '#f2d020' }), ['quarry', 21, 16, 1], 2, [['pebblit'], ['cindrel']],
      ['Jo: Lunch break. Fight me, I\'ve got twenty minutes.'],
      ['Jo: Eighteen minutes. Not bad.'], ['Jo: The warm one sits on my sandwiches. Keeps them toasty.']),
    T('rafe', 'Rafe', L('#f0c49a', '#a03a2a', '#f0a020', '#3a3a4a', { cap: '#f2d020' }), ['quarry', 14, 22, 2], 2, [['cindrel'], ['cobbleback', 'gritwrap']],
      ['Rafe: Dana says no animals on site. These aren\'t animals. Probably. Fight?'],
      ['Rafe: Don\'t tell Dana.'], ['Rafe: Dana knows.']),
    T('sasha', 'Sasha', L('#b57a52', '#3a2a1a', '#a04ad0', '#2a2a3a', { long: true }), ['quarry', 22, 8, 1], 3, [['thistlehog'], ['cobbleback']],
      ['Sasha: I climb here on weekends. Today it\'s mostly been battling. Ready?'],
      ['Sasha: Rope burn would hurt less.'], ['Sasha: The beetle one climbs better than me. It\'s humbling.']),
    T('nell', 'Nell', L('#e8c0a0', '#d0a040', '#20a0a0', '#20a0a0'), ['lakeshore', 11, 22, 1], 2, [['fennewt'], ['fennewt']],
      ['Nell: Swam with these this morning. They\'re faster than me. Battle?'],
      ['Nell: They\'re faster than you too, for the record.'], ['Nell: They follow me along the shore. I\'m a bit famous now.']),
    T('otto', 'Otto', L('#d4a07a', '#5a5a5a', '#c0c0c0', '#4a4a6a', { beard: true }), ['lakeshore', 20, 4, 0], 1, [['cindrel', 'cinderband'], ['lichenclaw']],
      ['Otto: I paint the lake. These two keep walking into the painting. Let\'s fight about it.'],
      ['Otto: I\'ll paint them in. That\'s easier.'], ['Otto: The moss one is a good model. It doesn\'t move.']),
  ];

  /* Off the main path: three tough trainers who never call Ren over. Talk to them to battle. Their creatures wear gear.
     They count for nothing in the trainer quest, and pay in broth as well as coins. */
  const V = (id, name, look, at, team, gift, ...say) => Object.assign(T(id, name, look, at, 0, team, ...say), { tough: true, gift });
  const VETERANS = [
    V('vetIrene', 'Irene', L('#e0b090', '#e8e8e8', '#7a4a8a', '#3a3a4a', { long: true }), ['meadow', 37, 10, 1],
      [['thistlehog', 'gritwrap'], ['pebblit'], ['breezel', 'downcollar']], { broth: 2 },
      ['Irene: I used to run the county show. Best in breed, three years. Want to see what a trained one does?'],
      ['Irene: You read the types well. That\'s most of it.'], ['Irene: Come back when they\'ve grown. I\'d like to see them then.']),
    V('vetMoss', 'Moss', L('#9a6a4a', '#3a2a1a', '#3a6a3a', '#4a3a2a', { beard: true, cap: '#2a4a2a' }), ['millbrook', 33, 26, 1],
      [['fennewt'], ['reedfin', 'quickfin'], ['lichenclaw', 'poultice']], { broth: 3 },
      ['Moss: Thirty years on this stream. I know every pool. These three know them better. Fancy it?'],
      ['Moss: Fair enough. The stream\'s yours today.'], ['Moss: The newt one\'s started sleeping in my waders.']),
    V('vetAnya', 'Anya', L('#c98f62', '#1a1a2a', '#c04a3a', '#2a2a3a', { glasses: true }), ['lakeshore', 37, 13, 1],
      [['kitewing', 'cinderband'], ['pikestrider', 'quickfin'], ['cobbleback', 'gritwrap']], { broth: 4, jar: 5 },
      ['Anya: Field ecologist. I\'ve been watching yours change all week. Let\'s see if they\'re ready.'],
      ['Anya: They\'re ready. Take these, I have more than I need.'], ['Anya: I\'m writing them up. Your name goes on it. Second, after mine.']),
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
    teo1: { hello: ['Teo: Hold on. If these end up in a paper, my name\'s on it.', 'Teo: First to log all twelve. And I\'m taking this one.', 'Teo: I caught mine on the window ledge on the way in. It was asleep. Now it isn\'t.', 'Teo: Best of one. Let\'s see what you picked.'],
      win: ['Teo: Okay. One to you. I\'m counting.'], lose: ['Teo: One to me. I\'m writing that down. Actually, I\'ve written it down.'] },
    teo2: { hello: ['Teo: Took you long enough. I\'ve been here since seven.', 'Teo: Rematch. Winner takes the big one in the clearing.'],
      win: ['Teo: Fine. It\'s yours. I don\'t even like trees.'], lose: ['Teo: Go back, rest up, come and lose properly.'] },
    teo3: { hello: ['Teo: The moth\'s mine. It\'s the last one and I\'m due a win.', 'Teo: Also I\'ve been up here two hours and it\'s cold.'],
      win: ['Teo: ...Fine. Go on. It\'s been circling the bench since eleven.'], lose: ['Teo: Come back when you\'ve warmed up. I won\'t have.'] },
  };

  /* ---------- creatures met in story scenes ----------
     Each is a boss: it cannot be knocked out, only worn down and caught. boost: how much bigger and stronger it is
     than a wild one. ends: catching it ends the run as a win and moves the story on. */
  const night = (ph) => ph === 'night' || ph === 'evening';
  const BEASTS = [
    { id: 'breezel', species: 'breezel', boost: 1.1, ends: true, at: ['meadow', 30, 8, 0], flag: 'gotBreezel', when: () => true,
      intro: ['A long, fluffy thing is wrapped round a kite string, rising and dropping on the wind.', 'It sees Ren. It does not let go of the string.'] },
    { id: 'elderbark', species: 'elderbark', boost: 1, ends: true, at: ['grove', 10, 19, 3], flag: 'gotElderbark', when: () => true,
      intro: ['Something the size of a pony stands under the old oak with its feet in the soil.', 'Its branches turn towards Ren, slowly. It is not going to move. He is.'] },
    { id: 'reedfin', species: 'reedfin', boost: 1.6, ends: true, at: ['mill', 9, 1, 0], flag: 'gotReedfin', when: () => true,
      intro: ['A fish is sitting in the mill race, wedged against the wheel. It is holding a broom.', 'Its whiskers start twitching. It does not want to leave.'] },
    { id: 'cairnox', species: 'cairnox', boost: 1.33, ends: true, at: ['cave', 16, 5, 0], flag: 'gotCairnox', when: () => true,
      intro: ['What Ren took for a boulder breathes out. Lichen slides off its back.', 'It has been lying on the cave floor long enough to leave a dent.'] },
    { id: 'solune', species: 'solune', boost: 1.3, at: ['lakeshore', 36, 7, 1], flag: 'gotSolune', when: (s, ph) => ph === 'morning',
      intro: ['A fox with an orange mane is lying in the first sun on the point, eyes half shut.', 'It hears Ren, gets up, and decides whether he is worth running from.'] },
    { id: 'lumoth', species: 'lumoth', boost: 1.35, ends: true, at: ['hill', 12, 7, 0], flag: 'ending', when: (s, ph) => night(ph) && s.flags.has('teo3'),
      intro: ['Every lantern on the hill is lit. Moths circle each one.', 'In the middle, over the bench, is a moth as big as a cat, glowing.', 'Ren: The last one. The broth must have soaked down to where it was sleeping.', 'It drifts down to look at Ren. It is not scared. It is curious.'] },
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
      'Ren: Incubator at thirty-seven degrees. Twelve plant samples in Varga\'s growth broth. Lid on.',
      'Ren: Fan\'s rattling again. I\'ll prop the door and open the window for ten minutes.',
      'Ren: Ten minutes.',
    ],
    wake: [
      'Jules: You came in at four. You smelled like a hospital.',
      'Jules: Also your phone\'s been buzzing for an hour.',
      'Seven messages from Prof. Varga. The last one says: "214. Now."',
    ],
    campusBlock: ['Ren: Lab first. Varga\'s messages are getting shorter.'],
    starterPicked: ['Prof. Varga: Specimen jars. A tired one will climb in by itself. They like the broth.', 'You got 5 specimen jars.'],
    afterTeo1: ['Prof. Varga: If you two are finished.', 'Prof. Varga: A boy in town says a flying sock stole his kite. Start with him. Thistledown is north of campus.'],
    ending: [
      'The lanterns go out one by one as the moths drift off down the hill.',
      'Ren: Twelve.',
      'The next morning, Room 214.',
      'Teo: Twelve? I\'ve got eleven. Twelve if you count the one that bit me.',
      'Prof. Varga: I read your log. It\'s good work, which is the worst part.',
      'Prof. Varga: I\'m reporting it. As a discovery. Your name goes second.',
      'Ren: Second?',
      'Prof. Varga: Mine goes first. I\'m the one who has to explain the window.',
      'Prof. Varga: One more thing. You loaded twelve wells. The plate has twenty-four.',
      'Prof. Varga: All twenty-four are empty.',
    ],
    teoHeals: ['Teo: Your lot look wrecked. Here, I brought broth.', 'Ren\'s team is fully healed.', 'Teo: I want a fair fight. Then I want to win it.'],
    blackout: ['Ren hurries his team back to the lab. They are fine, just tired.', 'The run is over. Whoever beat them will still be out there next time.'],
    practiceLoss: ['That one is lost. Nobody is hurt, and the team gets a rest.'],
  };

  return { LOOK, NPCS, TRAINERS, teoTeam, TEO_LINES, BEASTS, SIGNS, THINGS, goal, hasType, SCENES };
}));
