import path from 'node:path';
import type {Linter} from 'eslint';
import noRelativeImportPaths from 'eslint-plugin-no-relative-import-paths';
import * as regexp from 'eslint-plugin-regexp';
import sonarjs from 'eslint-plugin-sonarjs';
import cnConditionalPlugin from '../plugins/cn-conditional.js';
import noEnumPlugin from '../plugins/no-enum.js';
import noForgottenTemplatePlugin from '../plugins/no-forgotten-template.js';
import noJsxIifePlugin from '../plugins/no-jsx-iife.js';
import noNullRenderPlugin from '../plugins/no-null-render.js';
import noZodEnumPlugin from '../plugins/no-zod-enum.js';
import {
  REACT_DOCTOR_GUARDRAIL_RULES,
  REACT_DOCTOR_PLUGINS,
} from './react-doctor.js';

const buildSonarConfig = (sourceDir: string): Linter.Config[] => [
  sonarjs.configs!.recommended as Linter.Config,
  {
    name: 'sonarjs',
    rules: {
      'sonarjs/cognitive-complexity': 'error',
      // Off: `@typescript-eslint/no-deprecated` in `base` reports every use
      // of a `@deprecated` symbol this one does, plus re-exports it misses.
      // It only adds a second report on the import line.
      'sonarjs/deprecation': 'off',
      // Off with sonarjs/todo-tag: both match the word anywhere in a comment,
      // so they flag prose. no-warning-comments in style-hygiene bans a
      // comment that opens with TODO or FIXME instead.
      'sonarjs/fixme-tag': 'off',
      'sonarjs/no-commented-code': 'error',
      'sonarjs/no-nested-conditional': 'off',
      'sonarjs/no-nested-functions': 'off',
      // Off: tools live in different places per machine and CI runner, so a
      // script has to find `git` or `pnpm` through PATH.
      'sonarjs/no-os-command-from-path': 'off',
      'sonarjs/no-selector-parameter': 'off',
      'sonarjs/regex-complexity': 'off',
      'sonarjs/todo-tag': 'off',
    },
  },
  {
    files: ['**/*.tsx', '**/hooks/*.ts?(x)'],
    name: 'sonarjs/react-files',
    rules: {
      'sonarjs/cognitive-complexity': 'off',
      'sonarjs/function-return-type': 'off',
    },
  },
  {
    files: ['**/*.test.ts?(x)', '**/*.stories.ts?(x)'],
    name: 'sonarjs/test-files',
    rules: {
      'sonarjs/no-duplicate-string': 'off',
      'sonarjs/no-identical-functions': 'off',
    },
  },
  {
    // Test files only: a story declares no test() calls by design.
    files: ['**/*.test.ts?(x)'],
    name: 'sonarjs/empty-test-file',
    rules: {
      // Dropped from recommended in sonarjs 4.2.3. A test file with no test passes
      // the run while proving nothing, so GAIA keeps it.
      'sonarjs/no-empty-test-file': 'error',
    },
  },
  {
    files: [`${sourceDir}/languages/**/*.ts`, 'eslint.config.mjs'],
    name: 'sonarjs/credential-checks',
    rules: {
      'sonarjs/no-hardcoded-credentials': 'off',
      'sonarjs/no-hardcoded-passwords': 'off',
    },
  },
];

/**
 * Regex correctness. The recommended set catches patterns that can backtrack
 * catastrophically on hostile input (ReDoS), alternatives and character
 * classes that can never match, misleading capture groups, and needless
 * escapes or quantifiers. sonarjs covers only a few of these.
 */
const regexpConfig: Linter.Config[] = [
  {...regexp.configs['flat/recommended'], name: 'regexp'},
];

/**
 * Curated react-doctor rules (see `react-doctor.ts`) for security and
 * defensive-JS classes the sonarjs and regexp sets miss: auth tokens in web
 * storage, secrets in client code, unescaped dynamic `RegExp` input, path
 * prefix containment, `window.open` without `noopener`, throwing parse calls
 * and NaN-producing input parses, and similar.
 */
const reactDoctorGuardrailsConfig: Linter.Config[] = [
  {
    files: ['**/*.ts?(x)', '**/*.js?(x)'],
    name: 'react-doctor/guardrails',
    plugins: REACT_DOCTOR_PLUGINS,
    rules: REACT_DOCTOR_GUARDRAIL_RULES,
  },
];

/**
 * With React Compiler, `js-hoist-intl` is off where components and hooks live.
 * It asks for a `useMemo` that the manual memo ban in `restricted-syntax.ts`
 * rejects, so a formatter built from the user's locale could satisfy neither.
 * The compiler already caches the result, and it compiles a hook wherever the
 * file lives, so `use-*` files count outside a hooks folder too. Other files keep the rule: the
 * compiler skips plain functions, so a formatter there is rebuilt per call.
 *
 * This lives here, not in `react`, because `guardrails` is spread later and
 * would turn the rule back on.
 */
const buildCompilerIntlConfig = (sourceDir: string): Linter.Config[] => [
  {
    files: [
      '**/*.{jsx,tsx}',
      '**/use-*.{js,ts}',
      `${sourceDir}/**/hooks/**/*.{js,ts}`,
    ],
    name: 'react-doctor/react-compiler-intl',
    rules: {'react-doctor/js-hoist-intl': 'off'},
  },
];

const cnConditionalConfig: Linter.Config[] = [
  {
    files: ['**/*.ts?(x)', '**/*.js?(x)'],
    name: 'cn-conditional',
    plugins: {'cn-conditional': cnConditionalPlugin},
    rules: {'cn-conditional/cn-conditional': 'error'},
  },
];

const noEnumConfig: Linter.Config[] = [
  {
    files: ['**/*.ts?(x)'],
    name: 'no-enum',
    plugins: {'no-enum': noEnumPlugin},
    rules: {
      'no-enum/no-enum': 'error',
    },
  },
];

/**
 * Replaces the core rule, which reports any `${...}` in a plain string and so
 * flags shell and GitHub Actions text. Ours reports only a name that is a
 * variable in scope, which is what a forgotten backtick looks like.
 */
const noForgottenTemplateConfig: Linter.Config[] = [
  {
    files: ['**/*.ts?(x)', '**/*.js?(x)', '**/*.mjs'],
    name: 'no-forgotten-template',
    plugins: {'no-forgotten-template': noForgottenTemplatePlugin},
    rules: {
      'no-forgotten-template/no-forgotten-template': 'error',
      'no-template-curly-in-string': 'off',
    },
  },
];

const noJsxIifeConfig: Linter.Config[] = [
  {
    files: ['**/*.tsx', '**/*.jsx'],
    name: 'no-jsx-iife',
    plugins: {'no-jsx-iife': noJsxIifePlugin},
    rules: {'no-jsx-iife/no-jsx-iife': 'error'},
  },
];

const noNullRenderConfig: Linter.Config[] = [
  {
    files: ['**/*.tsx', '**/*.jsx'],
    name: 'no-null-render',
    plugins: {'no-null-render': noNullRenderPlugin},
    rules: {'no-null-render/no-null-render': 'error'},
  },
];

const noZodEnumConfig: Linter.Config[] = [
  {
    files: ['**/*.ts?(x)'],
    name: 'no-zod-enum',
    plugins: {'no-zod-enum': noZodEnumPlugin},
    rules: {'no-zod-enum/no-zod-enum': 'error'},
  },
];

/**
 * Architecture-boundary enforcement for GAIA's canonical `app/` layout.
 *
 * Imports may only flow from a higher layer to a lower one:
 *
 *   routes -> pages -> components -> { hooks, state } -> services -> utils -> types
 *
 * `types/` is a pure leaf importable by everyone. Each zone names a lower
 * layer as `target` and the higher layers it must not import as `from`, so a
 * lower-importing-higher edge (the wrong direction) is reported. `routes`
 * appears in every `from` set, which encodes "nothing may import a route".
 *
 * Zone `target`/`from` paths resolve against `process.cwd()` (the consuming
 * project's root where eslint runs), not this package's location in
 * node_modules, so `./${sourceDir}/...` correctly points at the consumer's
 * source tree. `import-x@4.16.2` accepts `from`/`target` as string arrays,
 * which collapses the higher->lower pairs into one zone per target layer.
 *
 * `app/middleware`, `app/sessions.server`, `app/assets`, `app/languages`, and
 * `app/styles` are intentionally left unconstrained (server/asset dirs).
 *
 * The UI layers (pages, components, hooks/state) are exempted from the boundary
 * when importing a typed data-endpoint route (`routes/actions.*`,
 * `routes/resources.*`, or the older `routes/actions+`/`routes/resources+`
 * group folders, still accepted on the 2.x line). These are no-UI, typed data
 * endpoints the UI is explicitly meant to consume (e.g.
 * `useFetcher<typeof action>`). `import-x/no-restricted-paths` cannot
 * distinguish a type-only import, so without this carve-out it flags a
 * component's `import type {action}` from a typed endpoint.
 *
 * These three zones use glob-mode `from` (every entry is a `**` glob), because
 * import-x resolves a plain-mode `except` as a descendant path of `from`, which
 * cannot match a sibling flat route file. In glob mode `except` entries are
 * matched as absolute-path globs against the resolved import path, so they are
 * built from `process.cwd()` (the same default basePath import-x resolves
 * `from` against) rather than written as `**`-relative patterns: a leading `**`
 * does not cross a dot-prefixed path segment, so a `**`-relative pattern goes
 * silently dark under a dot-directory checkout (e.g. a `.claude/worktrees/`
 * worktree). Matching is by basename prefix, not a list of GAIA's endpoint
 * files. The services, utils, and types zones get no exemption, so the
 * carve-out stays within the UI layer.
 */
const buildNoRestrictedPathsConfig = (
  sourceDir: string,
): Linter.Config[] => {
  const dir = (layer: string): string => `./${sourceDir}/${layer}`;
  const globDir = (layer: string): string => `./${sourceDir}/${layer}/**`;
  // Absolute, forward-slash, anchored where import-x resolves `from`
  // (its basePath defaults to process.cwd()).
  const routesDir = path
    .resolve(process.cwd(), sourceDir, 'routes')
    .split(path.sep)
    .join('/');
  const dataEndpoints = [
    `${routesDir}/actions.*`,
    `${routesDir}/resources.*`,
    // Older `+` group folders stay exempt through the 2.x line.
    `${routesDir}/actions+/**`,
    `${routesDir}/resources+/**`,
  ];

  return [
    {
      files: [`${sourceDir}/**/!(*.test|*.stories).ts?(x)`],
      name: 'import-x/architecture-boundaries',
      rules: {
        'import-x/no-restricted-paths': [
          'error',
          {
            zones: [
              {
                except: dataEndpoints,
                from: [globDir('routes')],
                message:
                  'Pages may only be imported by routes; a page must not import a route (import direction is routes -> pages -> components). Typed `actions.*`/`resources.*` data-endpoint routes are exempt (the older `actions+`/`resources+` folders are still accepted).',
                target: dir('pages'),
              },
              {
                except: dataEndpoints,
                from: [globDir('routes'), globDir('pages')],
                message:
                  'Reusable components must not depend on page- or route-level code (import direction is routes -> pages -> components). Typed `actions.*`/`resources.*` data-endpoint routes are exempt (the older `actions+`/`resources+` folders are still accepted).',
                target: dir('components'),
              },
              {
                except: dataEndpoints,
                from: [globDir('routes'), globDir('pages'), globDir('components')],
                message:
                  'Hooks and state sit below the UI tree; they must not import components, pages, or routes. Typed `actions.*`/`resources.*` data-endpoint routes are exempt (the older `actions+`/`resources+` folders are still accepted).',
                target: [dir('hooks'), dir('state')],
              },
              {
                from: [
                  dir('routes'),
                  dir('pages'),
                  dir('components'),
                  dir('hooks'),
                  dir('state'),
                ],
                message:
                  'The service/data layer sits below the UI and orchestration layers; it must not import components, pages, routes, hooks, or state.',
                target: dir('services'),
              },
              {
                from: [
                  dir('routes'),
                  dir('pages'),
                  dir('components'),
                  dir('hooks'),
                  dir('state'),
                  dir('services'),
                ],
                message:
                  'Utils are near-leaves; they may import only types and other utils.',
                target: dir('utils'),
              },
              {
                from: [
                  dir('routes'),
                  dir('pages'),
                  dir('components'),
                  dir('hooks'),
                  dir('state'),
                  dir('services'),
                  dir('utils'),
                ],
                message:
                  'Types are a pure leaf; they must not import any other app layer.',
                target: dir('types'),
              },
            ],
          },
        ],
      },
    },
  ];
};

/** Counts lines of code only, so trimming documentation never fixes a report. */
const MAX_LINES_OPTIONS = {skipBlankLines: true, skipComments: true};

/** Size limits for a non-JSX module and for a JSX module. */
export const MAX_SCRIPT_LINES = 300;
export const MAX_JSX_LINES = 400;

/**
 * Test, story and test-harness files, type declarations, root-level tool
 * config, and translation dictionaries are long by nature, not by accretion.
 */
const buildMaxLinesIgnores = (sourceDir: string): string[] => [
  '**/*.test.*',
  '**/*.stories.*',
  '**/*.d.ts',
  '**/__tests__/**',
  './*.{js,ts}',
  '.playwright/**',
  '.storybook/**',
  'test/**',
  `${sourceDir}/languages/**`,
];

/**
 * File size limits for every source file, frontend and backend alike. The
 * rules above measure one function or one component at a time, so a module can
 * collect many small functions and pass them all. A long file also costs an
 * agent context on every read.
 *
 * `.ts` and `.js` files stop at 300 lines of code. `.tsx` and `.jsx` files get
 * 400: `react-doctor/no-giant-component` already allows a 300-line component,
 * and the extra 100 covers imports, prop types, small helpers and a route
 * module's loader and action. Keeping the gap small means renaming a long
 * module to `.tsx` buys little room.
 */
const buildMaxLinesConfig = (sourceDir: string): Linter.Config[] => {
  const ignores = buildMaxLinesIgnores(sourceDir);
  return [
    {
      files: ['**/*.{js,ts}'],
      ignores,
      name: 'max-lines/scripts',
      rules: {
        'max-lines': ['error', {...MAX_LINES_OPTIONS, max: MAX_SCRIPT_LINES}],
      },
    },
    {
      files: ['**/*.{jsx,tsx}'],
      ignores,
      name: 'max-lines/jsx',
      rules: {
        'max-lines': ['error', {...MAX_LINES_OPTIONS, max: MAX_JSX_LINES}],
      },
    },
  ];
};

const buildNoRelativeImportPathsConfig = (
  sourceDir: string,
): Linter.Config[] => [
  {
    name: 'no-relative-import-paths',
    plugins: {
      'no-relative-import-paths': noRelativeImportPaths,
    },
    rules: {
      'no-relative-import-paths/no-relative-import-paths': [
        'error',
        {
          allowedDepth: 2,
          allowSameFolder: true,
          prefix: '~',
          rootDir: sourceDir,
        },
      ],
    },
  },
];

export const buildGuardrails = (
  sourceDir: string,
  {reactCompiler}: {reactCompiler: boolean},
): Linter.Config[] => [
  ...buildSonarConfig(sourceDir),
  ...regexpConfig,
  ...reactDoctorGuardrailsConfig,
  ...(reactCompiler ? buildCompilerIntlConfig(sourceDir) : []),
  ...cnConditionalConfig,
  ...noEnumConfig,
  ...noForgottenTemplateConfig,
  ...noJsxIifeConfig,
  ...noNullRenderConfig,
  ...noZodEnumConfig,
  ...buildNoRestrictedPathsConfig(sourceDir),
  ...buildNoRelativeImportPathsConfig(sourceDir),
  ...buildMaxLinesConfig(sourceDir),
];
