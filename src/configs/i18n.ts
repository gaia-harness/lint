import i18next from 'eslint-plugin-i18next';
import type {Linter} from 'eslint';
import noLiteralUiAttributePlugin from '../plugins/no-literal-ui-attribute.js';

/**
 * i18n flat-config block (opt-in), for projects that translate their UI.
 *
 * `i18next/no-literal-string` in `jsx-text-only` mode reports raw text between
 * JSX tags (`<p>Hello</p>`), which should come from `t()`.
 *
 * `no-literal-ui-attribute` (custom) reports literal text in the attributes a
 * user reads or hears: `alt`, `aria-label`, `placeholder` and `title`.
 * i18next's `jsx-only` mode cannot do this. Unfiltered, it flags `data-slot`,
 * `htmlFor` and the like; with an attribute include list, it stops reading
 * text nested in any other prop (`<Card header={<p>Hello</p>} />`).
 *
 * Stories, tests, `tests/` helpers and the vendored shadcn ui files are
 * exempt. Text that must stay untranslated (an error boundary that renders
 * without i18n) takes an inline disable with a reason.
 *
 * A project that drops i18n removes `...lint.i18n` from its config.
 */
export const buildI18n = (sourceDir: string): Linter.Config[] => [
  {
    files: [`${sourceDir}/**/*.tsx`, `${sourceDir}/**/*.jsx`],
    ignores: [
      '**/*.test.tsx',
      '**/*.stories.tsx',
      '**/tests/**',
      `${sourceDir}/components/ui/*.tsx`,
    ],
    name: 'i18n/no-literal-string',
    plugins: {
      i18next,
      'no-literal-ui-attribute': noLiteralUiAttributePlugin,
    },
    rules: {
      'i18next/no-literal-string': ['error', {mode: 'jsx-text-only'}],
      'no-literal-ui-attribute/no-literal-ui-attribute': 'error',
    },
  },
];
