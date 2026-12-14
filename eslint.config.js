'use strict';
/* Lint rules. Several of them enforce the adapted NASA/JPL "Power of 10" rules listed in the README.
   Function length (rule 4) and recursion (rule 1) are checked by tools/power10-check.js, because
   ESLint cannot tell a module wrapper from an ordinary function. */
const js = require('@eslint/js');
const globals = require('globals');

const power10 = {
  // Rule 1: simple control flow. No unbounded loops, labels, or `with`.
  'no-restricted-syntax': ['error',
    { selector: 'WhileStatement', message: 'Power of 10, rule 2: use a for loop with a fixed upper bound.' },
    { selector: 'DoWhileStatement', message: 'Power of 10, rule 2: use a for loop with a fixed upper bound.' },
    { selector: 'ForInStatement', message: 'Use Object.keys with a bounded for loop.' },
    { selector: 'LabeledStatement', message: 'Power of 10, rule 1: no jumps.' },
    { selector: 'WithStatement', message: 'Power of 10, rule 1: no with.' },
  ],
  // Rule 8 (no preprocessor tricks) adapted: no code built from strings.
  'no-eval': 'error', 'no-implied-eval': 'error', 'no-new-func': 'error', 'no-script-url': 'error',
  // Rule 6: smallest scope. No var, no shadowing, nothing reassigned that does not need to be.
  'no-var': 'error', 'prefer-const': 'error', 'no-shadow': 'error', 'block-scoped-var': 'error',
  // Rule 9 adapted (limited indirection): keep nesting and argument lists short.
  'max-depth': ['error', 4], 'max-params': ['error', 7], 'max-nested-callbacks': ['error', 4],
  // Rule 10: all warnings on. These catch the bugs a compiler would.
  eqeqeq: ['error', 'always'], strict: ['error', 'function'], 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
  'no-implicit-globals': 'error', 'no-param-reassign': 'off', 'consistent-return': 'off',
};

module.exports = [
  { ignores: ['node_modules/**'] },
  js.configs.recommended,
  {
    files: ['js/**/*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.browser, module: 'readonly', require: 'readonly', globalThis: 'readonly' } },
    rules: power10,
  },
  {
    files: ['test/**/*.js', 'tools/**/*.js', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: { ...globals.node } },
    rules: { ...power10, strict: ['error', 'global'], 'max-nested-callbacks': 'off' },
  },
];
