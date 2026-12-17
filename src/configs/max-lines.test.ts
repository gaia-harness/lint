/**
 * Config-level proof of the file size limits (`max-lines/scripts` and
 * `max-lines/jsx` in guardrails) through the real composed bundle: the
 * thresholds, that blank lines and comments do not count, and the exempt
 * paths. The vendored shadcn exemption is proved in shadcn.test.ts, which
 * composes the Tailwind fixture `shadcn()` needs.
 *
 * Composed the way comment-hygiene.test.ts composes it, with type-aware
 * parsing off because the probe paths do not exist on disk. Every case asserts
 * one result with no fatal message before any rule id is read.
 */
import {ESLint, type Linter} from 'eslint';
import tseslint from 'typescript-eslint';
import {describe, expect, it} from 'vitest';
import gaiaLint from '../index.js';
import {MAX_JSX_LINES, MAX_SCRIPT_LINES} from './guardrails.js';

const MAX_LINES = 'max-lines';

const lint = gaiaLint();

const composition: Linter.Config[] = [
  ...lint.base,
  ...lint.react,
  ...lint.testing,
  ...lint.guardrails,
  tseslint.configs.disableTypeChecked as Linter.Config,
  {languageOptions: {parserOptions: {project: null, projectService: false}}},
];

const eslint = new ESLint({overrideConfig: composition, overrideConfigFile: true});

/** A module of exactly `count` lines of code. */
const codeLines = (count: number): string =>
  Array.from({length: count}, (_, index) => `export const v${index} = ${index};`)
    .join('\n')
    .concat('\n');

const maxLinesReported = async (
  code: string,
  filePath: string,
): Promise<boolean> => {
  const results = await eslint.lintText(code, {filePath});
  expect(results).toHaveLength(1);
  const [result] = results;
  const fatal = result.messages.filter((message) => message.fatal === true);
  expect(fatal).toEqual([]);
  return result.messages.some((message) => message.ruleId === MAX_LINES);
};

describe('max-lines', () => {
  it.each([
    ['app/utils/probe.ts'],
    ['app/services/probe.server.ts'],
    ['app/hooks/useProbe.ts'],
    ['server/probe.ts'],
    ['app/utils/probe.js'],
  ])(`allows ${MAX_SCRIPT_LINES} lines of code in %s`, async (filePath) => {
    expect(await maxLinesReported(codeLines(MAX_SCRIPT_LINES), filePath)).toBe(
      false,
    );
  });

  it.each([
    ['app/utils/probe.ts'],
    ['app/services/probe.server.ts'],
    ['app/hooks/useProbe.ts'],
    ['server/probe.ts'],
    ['app/utils/probe.js'],
  ])(`reports ${MAX_SCRIPT_LINES + 1} lines of code in %s`, async (filePath) => {
    expect(
      await maxLinesReported(codeLines(MAX_SCRIPT_LINES + 1), filePath),
    ).toBe(true);
  });

  it.each([['app/components/Probe/index.tsx'], ['app/routes/probe.jsx']])(
    `allows ${MAX_JSX_LINES} lines of code in %s`,
    async (filePath) => {
      expect(await maxLinesReported(codeLines(MAX_JSX_LINES), filePath)).toBe(
        false,
      );
    },
  );

  it.each([['app/components/Probe/index.tsx'], ['app/routes/probe.jsx']])(
    `reports ${MAX_JSX_LINES + 1} lines of code in %s`,
    async (filePath) => {
      expect(
        await maxLinesReported(codeLines(MAX_JSX_LINES + 1), filePath),
      ).toBe(true);
    },
  );

  it('does not count blank lines or comments', async () => {
    const padded = codeLines(MAX_SCRIPT_LINES)
      .split('\n')
      .map((line) => `// Explains the next value.\n\n${line}`)
      .join('\n');
    expect(await maxLinesReported(padded, 'app/utils/probe.ts')).toBe(false);
  });

  it.each([
    ['app/utils/probe.test.ts'],
    ['app/components/Probe/index.test.tsx'],
    ['app/components/Probe/index.stories.tsx'],
    ['app/types/probe.d.ts'],
    ['vitest.config.ts'],
    ['.playwright/probe.ts'],
    ['.storybook/probe.ts'],
    ['test/probe.ts'],
    ['src/audit/__tests__/probe-world.ts'],
    ['app/languages/en/common.ts'],
  ])('exempts %s', async (filePath) => {
    expect(await maxLinesReported(codeLines(MAX_JSX_LINES + 1), filePath)).toBe(
      false,
    );
  });
});
