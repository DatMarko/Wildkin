'use strict';
/* The writing: checked against the style guide in WRITING.md, so the tired patterns that made
   the first version read badly cannot creep back in. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const TEXT_FILES = ['js/people.js', 'js/journal.js', 'js/data.js', 'js/help.js', 'js/story.js', 'js/finale.js', 'js/menu.js', 'index.html'];

/** Every quoted string in a file that reads like words a player sees: a space and a letter in it. */
function playerText(file) {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const out = [];
  if (file.endsWith('.html')) {
    for (const m of src.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').matchAll(/>([^<>]*[A-Za-z][^<>]*)</g)) {
      if (/\s[A-Za-z]/.test(m[1])) out.push(m[1].trim());
    }
    return out;
  }
  for (const m of src.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) if (/[A-Za-z]+ [A-Za-z]+/.test(m[1])) out.push(m[1].replace(/\\'/g, '\''));
  return out;
}
const ALL = TEXT_FILES.flatMap((f) => playerText(f).map((t) => ({ f, t })));

test('there is plenty of text to check', () => {
  assert.ok(ALL.length > 400, 'found ' + ALL.length + ' lines');
});

test('no dashes used as punctuation anywhere in the game', () => {
  for (const f of TEXT_FILES.concat(['README.md', 'STORY.md', 'WRITING.md'])) {
    assert.ok(!/[\u2013\u2014]/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')), f + ' has an en or em dash');
  }
  for (const { f, t } of ALL) assert.ok(!/[A-Za-z,.] -{1,2} [A-Za-z]/.test(t), `${f}: "${t}" uses a hyphen as a dash`);
});

/* Words and phrases that the style guide bans because they are filler or the overused patterns
   of machine-written prose. */
const BANNED = [
  /\btapestry\b/i, /\bdelve/i, /\btestament to\b/i, /\bwhispers? of\b/i, /\bechoes? of\b/i, /\bancient\b/i,
  /\bunspoken\b/i, /\bresonat/i, /\bpalpable\b/i, /\bin the heart of\b/i, /\bembark/i, /\bjourney\b/i,
  /\bdestiny\b/i, /\bbond(s)? (between|with)\b/i, /\bthe weight of\b/i, /\bsomething shifted\b/i,
  /\bnot just\b.*\bbut\b/i, /\bit's not about\b/i, /\ba dance of\b/i, /\bshimmer/i, /\betern/i,
  /\bheart (swells|pounds|races)\b/i, /\bbreath (he|she|they|you) didn't know\b/i, /\bmagic(al)?\b/i,
  /\bGran\b/, /\bgrandm/i, /\bgrandmother\b/i,
];

test('none of the banned words or patterns appear in the player-facing text', () => {
  for (const { f, t } of ALL) for (const re of BANNED) assert.ok(!re.test(t), `${f}: "${t}" matches ${re}`);
});

test('dialogue lines are short enough to read in one box', () => {
  for (const { f, t } of ALL) {
    if (f === 'js/help.js' || !/^[A-Z][A-Za-z. ]{1,12}: /.test(t)) continue;
    assert.ok(t.length <= 150, `${f}: too long (${t.length}): "${t}"`);
  }
});

test('the old cast and the old premise are gone', () => {
  for (const { f, t } of ALL) assert.ok(!/\bIlse\b|Hearthstone|Glow Jar|Wildkin Society/.test(t), `${f}: "${t}"`);
});

test('no line leans on exclamation marks', () => {
  for (const { f, t } of ALL) assert.ok(!/!!|!\?|\?!/.test(t), `${f}: "${t}"`);
  const bangs = ALL.filter(({ t }) => t.includes('!')).length;
  assert.ok(bangs < ALL.length / 25, bangs + ' lines with exclamation marks');
});
