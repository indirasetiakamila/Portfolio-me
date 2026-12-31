import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist', 'node_modules', '.wrangler'] },
  js.configs.recommended,
  { files: ['src/client/**'], languageOptions: { globals: globals.browser } },
  {
    files: ['src/server/**'],
    languageOptions: { globals: { ...globals.serviceworker, WebSocketPair: 'readonly' } },
  },
  { files: ['test/**', '*.config.js'], languageOptions: { globals: globals.node } },
  {
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['error', { caughtErrors: 'none', argsIgnorePattern: '^_' }],
    },
  },
];
