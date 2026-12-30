import { defineConfig, globalIgnores } from 'eslint/config';
import js from '@eslint/js';
import react from '@eslint-react/eslint-plugin';
import next from '@next/eslint-plugin-next';
import hooks from 'eslint-plugin-react-hooks';
import accessibility from 'eslint-plugin-jsx-a11y-x';
import { importX } from 'eslint-plugin-import-x';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier/flat';
import globals from 'globals';

export default defineConfig([
  globalIgnores([
    '.next/**',
    'build/**',
    'out/**',
    'coverage/**',
    'reports/**',
    'src/generated/**',
    'next-env.d.ts',
  ]),
  js.configs.recommended,
  ...tseslint.configs.recommended,
  next.configs['core-web-vitals'],
  hooks.configs.flat.recommended,
  accessibility.configs.recommended,
  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { '@eslint-react': react, 'import-x': importX },
    settings: {
      ...react.configs['recommended-typescript'].settings,
      'import-x/resolver-next': [createTypeScriptImportResolver()],
    },
    rules: {
      '@typescript-eslint/no-unused-expressions': 'warn',
      '@typescript-eslint/no-unused-vars': 'warn',
      'jsx-a11y-x/alt-text': ['error', { elements: ['img'], img: ['Image'] }],
      // Keep React checks focused on JSX and component behavior. The official
      // Hooks plugin covers hook usage and the compiler rules above.
      '@eslint-react/no-missing-component-display-name': 'error',
      '@eslint-react/no-missing-key': 'error',
      '@eslint-react/no-duplicate-key': 'error',
      '@eslint-react/no-component-will-mount': 'error',
      '@eslint-react/no-component-will-receive-props': 'error',
      '@eslint-react/no-component-will-update': 'error',
      '@eslint-react/no-direct-mutation-state': 'error',
      '@eslint-react/jsx-no-children-prop': 'error',
      '@eslint-react/jsx-no-comment-textnodes': 'error',
      '@eslint-react/dom-no-dangerously-set-innerhtml-with-children': 'error',
      '@eslint-react/dom-no-find-dom-node': 'error',
      '@eslint-react/dom-no-render-return-value': 'error',
      '@eslint-react/dom-no-render': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXText[raw=/[\'">}]/]',
          message:
            'Escape special characters in JSX text or use an expression.',
        },
        {
          selector:
            'JSXAttribute[name.name="ref"]:matches([value.type="Literal"], [value.expression.value=type(string)])',
          message: 'Use a ref object or callback instead of a string ref.',
        },
        {
          selector:
            'CallExpression[callee.object.type="ThisExpression"][callee.property.name="isMounted"]',
          message: 'React no longer supports this.isMounted().',
        },
      ],
      'import-x/no-anonymous-default-export': 'warn',
      'import-x/order': [
        'error',
        {
          'newlines-between': 'always',
          groups: [
            'type',
            'object',
            'builtin',
            'external',
            'internal',
            'parent',
            'sibling',
            'index',
          ],
          pathGroups: [
            { pattern: 'react', group: 'builtin', position: 'before' },
          ],
          pathGroupsExcludedImportTypes: ['react'],
        },
      ],
    },
  },
  {
    files: ['tests/**/*', 'jest.setup.ts'],
    languageOptions: { globals: globals.jest },
  },
  {
    files: ['cypress/**/*.ts'],
    languageOptions: {
      globals: {
        ...globals.mocha,
        cy: 'readonly',
        Cypress: 'readonly',
        expect: 'readonly',
        assert: 'readonly',
      },
    },
  },
  prettier,
]);
