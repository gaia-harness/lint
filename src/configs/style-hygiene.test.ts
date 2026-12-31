/**
 * Config-level proof of GAIA's file and folder naming conventions through the
 * real composed bundle: kebab-case component and page folders, flat kebab
 * files in `components/ui/`, `page.tsx` route pages, `use-*.ts` hooks, and the
 * kebab transform on `canonical/filename-match-exported` for component and
 * page files only.
 *
 * The bundle is composed from `gaiaLint()` the way
 * `examples/consumer-eslint.config.mjs` does, minus `betterTailwind` (it needs
 * a CSS entry point) and `ignores`. The probe paths do not exist on disk, so
 * the last config blocks switch type-aware parsing off. Every case asserts one
 * result, no fatal message, and no "File ignored" warning before any count is
 * read, so a parse failure or an ignored path fails the test instead of passing
 * a zero-count case.
 */
import {ESLint, type Linter} from 'eslint';
import tseslint from 'typescript-eslint';
import {describe, expect, it} from 'vitest';
import gaiaLint from '../index.js';

const FILENAME_RULE = 'check-file/filename-naming-convention';
const FOLDER_RULE = 'check-file/folder-naming-convention';
const MATCH_EXPORTED_RULE = 'canonical/filename-match-exported';

const compose = (lint: ReturnType<typeof gaiaLint>): Linter.Config[] => [
  ...lint.base,
  ...lint.react,
  ...lint.reactRouter,
  ...lint.testing,
  ...lint.storybook,
  ...lint.playwright,
  ...lint.styleHygiene,
  ...lint.guardrails,
  ...lint.prettier,
  // An unused disable directive is a warning, so the `state/index.tsx` case
  // fails if the scoped kebab transform ever stops the directive being used.
  {linterOptions: {reportUnusedDisableDirectives: 'warn'}},
  tseslint.configs.disableTypeChecked as Linter.Config,
  {languageOptions: {parserOptions: {project: null, projectService: false}}},
];

const eslint = new ESLint({
  overrideConfig: compose(gaiaLint()),
  overrideConfigFile: true,
});

const nodeFilesEslint = new ESLint({
  overrideConfig: compose(
    gaiaLint({
      nodeFiles: {
        exclude: ['app/**/hooks/**'],
        include: ['app/**/*.test.ts', 'test/**/*.test.ts'],
      },
    }),
  ),
  overrideConfigFile: true,
});

const lintFile = async (
  code: string,
  filePath: string,
  linter: ESLint = eslint,
): Promise<ESLint.LintResult> => {
  const results = await linter.lintText(code, {filePath});
  expect(results, `one result for ${filePath}`).toHaveLength(1);
  const [result] = results;
  const fatal = result.messages.filter((message) => message.fatal === true);
  expect(fatal, `fatal messages at ${filePath}`).toEqual([]);
  const ignored = result.messages.filter((message) =>
    message.message.startsWith('File ignored'),
  );
  expect(ignored, `ignore warnings at ${filePath}`).toEqual([]);
  return result;
};

const isNamingRule = (ruleId: null | string): boolean =>
  ruleId !== null &&
  (ruleId.startsWith('check-file/') || ruleId === MATCH_EXPORTED_RULE);

const namingMessages = async (code: string, filePath: string) => {
  const result = await lintFile(code, filePath);
  return result.messages.filter((message) => isNamingRule(message.ruleId));
};

const ruleIds = async (
  code: string,
  filePath: string,
  linter?: ESLint,
): Promise<string[]> => {
  const result = await lintFile(code, filePath, linter);
  return result.messages.map((message) => message.ruleId ?? '');
};

const component = (name: string): string =>
  `const ${name} = () => null;\n\nexport default ${name};\n`;

const hook = (name: string): string =>
  `export const ${name} = (): boolean => true;\n`;

const story = (title: string): string =>
  `const meta = {title: '${title}'};\n\nexport default meta;\n`;

const ACCEPT_CASES: [filePath: string, code: string][] = [
  [
    'app/components/ui/probe-widget.tsx',
    'export const ProbeWidget = () => null;\n',
  ],
  [
    'app/components/ui/tests/probe-widget.stories.tsx',
    story('Components/UI/ProbeWidget'),
  ],
  ['app/components/probe-card/index.tsx', component('ProbeCard')],
  ['app/pages/probe/page.tsx', component('ProbePage')],
  ['app/pages/probe/probe-panel/index.tsx', component('ProbePanel')],
  ['app/hooks/use-probe.ts', hook('useProbe')],
  // Real GAIA tree shapes
  ['app/components/errors/error-stack/index.tsx', component('ErrorStack')],
  [
    'app/components/errors/root-error-boundary/index.tsx',
    component('RootErrorBoundary'),
  ],
  [
    'app/components/document/meta-hydrated/index.tsx',
    component('MetaHydrated'),
  ],
  [
    'app/components/probe-card/utils/x.ts',
    'export const x = (): number => 1;\n',
  ],
  [
    'app/components/probe-card/tests/stack.ts',
    "export const stack = 'Error: probe';\n",
  ],
  ['app/pages/index/page.tsx', component('IndexPage')],
  ['app/pages/index/tests/page.stories.tsx', story('Pages/Index')],
  [
    'app/hooks/tests/use-theme.test.ts',
    "import {expect, test} from 'vitest';\n\ntest('probe', () => {\n  expect(true).toBe(true);\n});\n",
  ],
  [
    'app/components/probe-card/hooks/use-probe-card.ts',
    hook('useProbeCard'),
  ],
  // A folder whose name extends a reserved subfolder name is a component
  ['app/components/ui-kit/index.tsx', component('UiKit')],
];

const REJECT_CASES: [filePath: string, ruleId: string, code: string][] = [
  ['app/components/ProbeWidget/index.tsx', FOLDER_RULE, component('ProbeWidget')],
  ['app/hooks/useProbe.ts', FILENAME_RULE, hook('useProbe')],
  ['app/pages/Probe/page.tsx', FOLDER_RULE, component('ProbePage')],
  [
    'app/components/ui/ProbeWidget.tsx',
    FILENAME_RULE,
    'export const ProbeWidget = () => null;\n',
  ],
  [
    'app/components/ui/probe-folder/index.tsx',
    FOLDER_RULE,
    component('ProbeFolder'),
  ],
  ['app/components/probe-flat.tsx', FILENAME_RULE, component('ProbeFlat')],
  [
    'app/components/probe-mismatch/index.tsx',
    MATCH_EXPORTED_RULE,
    component('Wrong'),
  ],
  // A folder whose name extends a reserved subfolder name still needs index.tsx
  [
    'app/components/statement/statement-row.tsx',
    FILENAME_RULE,
    component('StatementRow'),
  ],
];

it('leaves grouped exports alone when Prettier is enabled', async () => {
  const fixer = new ESLint({
    fix: true,
    overrideConfig: compose(gaiaLint()),
    overrideConfigFile: true,
  });
  const source = `const DAYS = [1, 2] as const;
const DURATIONS = [15, 30, 45] as const;
const GOALS = [10, 20] as const;

export { DAYS, DURATIONS, GOALS };
`;
  const result = await lintFile(source, 'app/options.ts', fixer);
  expect(result.messages).toEqual([]);
  expect(result.output).toBeUndefined();
});

describe('style hygiene naming conventions', () => {
  it.each(ACCEPT_CASES)('accepts %s', async (filePath, code) => {
    expect(await namingMessages(code, filePath)).toEqual([]);
  });

  it.each(REJECT_CASES)(
    'rejects %s with %s',
    async (filePath, ruleId, code) => {
      expect(await ruleIds(code, filePath)).toContain(ruleId);
    },
  );

  it('keeps exact matching for app/i18n.ts exporting i18n', async () => {
    const result = await lintFile(
      'const i18n = new Map<string, string>();\n\nexport default i18n;\n',
      'app/i18n.ts',
    );
    expect(result.messages).toEqual([]);
    expect(result.errorCount).toBe(0);
    expect(result.warningCount).toBe(0);
  });

  // Code that runs in Node, where `CSS` is undefined, would crash on the
  // rule's CSS.escape autofix; browser code keeps it. `nodeFilesEslint`
  // lints through a bundle built with the `nodeFiles` option.
  it.each([
    ['.playwright/e2e/probe.spec.ts', eslint, []],
    ['app/utils/probe.server.ts', eslint, []],
    ['app/sessions.server/probe.ts', eslint, []],
    ['app/utils/probe.ts', eslint, ['unicorn/require-css-escape']],
    ['app/utils/tests/probe.test.ts', eslint, ['unicorn/require-css-escape']],
    ['app/utils/tests/probe.test.ts', nodeFilesEslint, []],
    ['test/probe.test.ts', nodeFilesEslint, []],
    [
      'app/hooks/tests/use-probe.test.ts',
      nodeFilesEslint,
      ['unicorn/require-css-escape'],
    ],
    ['app/utils/probe.ts', nodeFilesEslint, ['unicorn/require-css-escape']],
  ])('scopes require-css-escape at %s', async (filePath, linter, expected) => {
    const ids = await ruleIds(
      'export const find = (root: ParentNode, name: string) =>\n  root.querySelector(`[name="${name}"]`);\n',
      filePath,
      linter,
    );
    expect(ids.filter((id) => id === 'unicorn/require-css-escape')).toEqual(
      expected,
    );
  });

  // A Playwright spec runs in Node, but the function it passes to
  // `evaluate` and its sibling methods runs in the browser, where the rule
  // applies.
  it.each([
    [
      'an evaluate callback',
      'await page.evaluate((name) => document.querySelector(`[name="${name}"]`), name);',
      ['browser-callback-css-escape/require-css-escape'],
    ],
    [
      'a $eval callback',
      "await page.$eval('main', (main, name) => main.querySelector(`[name=\"${name}\"]`), name);",
      ['browser-callback-css-escape/require-css-escape'],
    ],
    [
      'spec code outside a callback',
      'parsed.querySelector(`[name="${name}"]`);',
      [],
    ],
    [
      'a callback to another method',
      'names.map((name) => parsed.querySelector(`[name="${name}"]`));',
      [],
    ],
  ])('reports require-css-escape in a Playwright spec only inside a browser callback: %s', async (_, statement, expected) => {
    const ids = await ruleIds(
      `declare const page: any, parsed: any, name: string, names: string[];\n${statement}\nexport {};\n`,
      '.playwright/e2e/probe.spec.ts',
    );
    expect(ids.filter((id) => id.endsWith('require-css-escape'))).toEqual(
      expected,
    );
  });

  it('keeps the disable directive in app/state/index.tsx used', async () => {
    const result = await lintFile(
      `/* eslint-disable canonical/filename-match-exported -- state barrel */\n${component('State')}`,
      'app/state/index.tsx',
    );
    expect(result.messages).toEqual([]);
    expect(result.errorCount).toBe(0);
    expect(result.warningCount).toBe(0);
  });
});
