import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import hooks from 'eslint-plugin-react-hooks'
import ts from 'typescript-eslint'

export default defineConfig(
  globalIgnores([
    'dist/',
    'qa/',
    '.cache/',
    '.netlify/',
    '.pages/',
    '.server/',
    '.venv/',
    '.wrangler/',
    'worker/state/',
  ]),
  {
    files: ['**/*.{js,mjs,cjs,ts,tsx}'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [ts.configs.recommended],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': hooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  {
    files: ['tests/browser.mjs', 'scripts/cards.mjs', 'scripts/readme.mjs'],
    languageOptions: { globals: globals.browser },
  },
  {
    // Playwright evalúa la carga de fotos y la composición dentro de Chrome.
    files: ['assets/instagram/*/exportar.mjs'],
    languageOptions: {
      globals: { document: 'readonly', getComputedStyle: 'readonly' },
    },
  },
)
