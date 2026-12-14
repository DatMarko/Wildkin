'use strict';
/* Checks the adapted NASA/JPL "Power of 10" rules that ESLint cannot check alone:
   no recursion (rule 1), every for loop has a stop condition (rule 2), short functions (rule 4),
   and a count of runtime checks per module (rule 5). It then runs ESLint with zero warnings
   allowed (rule 10) and a syntax check of every file. Exits with 1 if anything fails.
   Usage: node tools/power10-check.js */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const espree = require(require.resolve('espree', { paths: [path.dirname(require.resolve('eslint'))] }));

const ROOT = path.join(__dirname, '..');
const MAX_LINES = 60;
const MAX_NODES = 2e6;
const problems = [];
const report = [];

function filesIn(dir) {
  return fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.js')).sort().map((f) => path.join(dir, f));
}

/** Every AST node with its parent, in a bounded, non-recursive walk. */
function walk(ast) {
  const out = [];
  const stack = [{ node: ast, parent: null }];
  for (let guard = 0; guard < MAX_NODES && stack.length; guard++) {
    const item = stack.pop();
    out.push(item);
    const keys = Object.keys(item.node);
    for (let i = 0; i < keys.length; i++) {
      if (keys[i] === 'parent') continue;
      const v = item.node[keys[i]];
      const kids = Array.isArray(v) ? v : [v];
      for (let k = 0; k < kids.length; k++) if (kids[k] && typeof kids[k].type === 'string') stack.push({ node: kids[k], parent: item.node });
    }
  }
  return out;
}

const isFn = (n) => n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression';

/** Module wrappers: the IIFE and the UMD factory that hold a whole file, and a function marked "module scope". */
function isWrapper(item, src) {
  const n = item.node, p = item.parent;
  if (!p || p.type !== 'CallExpression') return /module scope/.test(src.slice(Math.max(0, n.start - 120), n.start));
  return p.callee === n || p.arguments.includes(n);
}

function fnName(item) {
  const n = item.node, p = item.parent;
  if (n.id) return n.id.name;
  if (p && p.type === 'VariableDeclarator' && p.id.type === 'Identifier') return p.id.name;
  if (p && p.type === 'Property' && p.key.type === 'Identifier') return p.key.name;
  return null;
}

const SYNC_CALLBACK = new Set(['map', 'forEach', 'filter', 'some', 'every', 'reduce', 'find', 'findIndex', 'sort', 'flatMap']);

/** Names a function calls by itself or through a callback that runs straight away (map, forEach...).
    Calls inside event handlers and timers run later on a fresh stack, so they are not recursion. */
function callsIn(fnNode) {
  const names = new Set();
  const items = walk(fnNode.body);
  const later = new Set();
  for (const it of items) {
    if (!isFn(it.node)) continue;
    const p = it.parent;
    const sync = p && p.type === 'CallExpression' && p.callee.type === 'MemberExpression' && SYNC_CALLBACK.has(p.callee.property.name);
    if (!sync) later.add(it.node);
  }
  const inLater = new Set();
  for (const f of later) for (const it of walk(f.body)) inLater.add(it.node);
  for (const it of items) {
    if (it.node.type !== 'CallExpression' || inLater.has(it.node)) continue;
    const c = it.node.callee;
    if (c.type === 'Identifier') names.add(c.name);
  }
  return names;
}

/** Finds cycles in a small call graph with a bounded, iterative depth-first search. */
function cycles(graph) {
  const found = [];
  const names = Object.keys(graph);
  for (const start of names) {
    const stack = [[start, [start]]];
    const seen = new Set();
    for (let guard = 0; guard < 10000 && stack.length; guard++) {
      const [at, trail] = stack.pop();
      for (const next of graph[at] || []) {
        if (next === start) { found.push(trail.concat(start).join(' -> ')); continue; }
        if (graph[next] && !seen.has(next)) { seen.add(next); stack.push([next, trail.concat(next)]); }
      }
    }
  }
  return [...new Set(found.map((c) => c.split(' -> ').slice(0, -1).sort().join(',')))].map((k) => k.replace(/,/g, ' <-> '));
}

function checkFile(rel) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const ast = espree.parse(src, { ecmaVersion: 2022, sourceType: 'script', loc: true, range: false });
  const items = walk(ast);
  const graph = {};
  let fns = 0, checks = 0;
  for (const it of items) {
    const n = it.node;
    if (n.type === 'ForStatement' && !n.test) problems.push(`${rel}:${n.loc.start.line} rule 2: for loop with no stop condition`);
    if (n.type === 'CallExpression' && ((n.callee.type === 'Identifier' && n.callee.name === 'check') || (n.callee.type === 'MemberExpression' && n.callee.property.name === 'check'))) checks++;
    if (!isFn(n)) continue;
    const wrapper = isWrapper(it, src);
    if (!wrapper) fns++;
    const lines = n.loc.end.line - n.loc.start.line + 1;
    const name = fnName(it);
    if (!wrapper && lines > MAX_LINES) problems.push(`${rel}:${n.loc.start.line} rule 4: function ${name || '(anonymous)'} is ${lines} lines (max ${MAX_LINES})`);
    if (name && !wrapper) graph[name] = [...callsIn(n)].concat(graph[name] || []);
  }
  for (const c of cycles(graph)) problems.push(`${rel} rule 1: recursion between ${c}`);
  return { rel, fns, checks };
}

const files = filesIn('js').concat(filesIn('tools'), filesIn('test'));
const counts = files.map(checkFile);
for (const c of counts.filter((x) => x.rel.startsWith('js'))) report.push(`  ${c.rel.padEnd(20)} ${String(c.fns).padStart(3)} functions, ${String(c.checks).padStart(3)} check() calls`);

// rule 10: compile cleanly with every warning on
for (const f of files) {
  try { execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); } catch (e) { problems.push(`${f}: syntax error\n${e.stderr}`); }
}
try {
  execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'eslint', 'bin', 'eslint.js'), '--max-warnings', '0', 'js', 'test', 'tools', 'eslint.config.js'], { cwd: ROOT, stdio: 'pipe' });
} catch (e) {
  problems.push('ESLint found problems:\n' + String(e.stdout || '') + String(e.stderr || '') + String(e.message || ''));
}

console.log('Power of 10 check: ' + files.length + ' files');
console.log(report.join('\n'));
if (problems.length) {
  console.log('\n' + problems.length + ' problem(s):\n' + problems.map((p) => '  - ' + p).join('\n'));
  process.exitCode = 1;
} else {
  console.log('\nNo recursion, every loop bounded, every function at most ' + MAX_LINES + ' lines, ESLint clean with zero warnings.');
}
