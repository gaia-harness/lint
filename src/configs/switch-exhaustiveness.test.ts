/**
 * Config-level proof of the `switch` policy in `base`, through the composed
 * bundle: a `switch` over a union names every member even when it has a
 * `default`, a `switch` over an open type needs a `default`, and `default-case`
 * covers JavaScript only.
 *
 * The exhaustiveness rule needs the type checker, so the fixtures are written
 * to disk with a tsconfig, as in deprecation.test.ts.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ESLint} from 'eslint';
import {afterAll, beforeAll, describe, expect, it} from 'vitest';
import gaiaLint from '../index.js';

const EXHAUSTIVE = '@typescript-eslint/switch-exhaustiveness-check';
const DEFAULT_CASE = 'default-case';

const switchOver = (type: string, cases: string[], hasDefault: boolean) =>
  [
    `export const label = (kind${type && `: ${type}`}) => {`,
    '  switch (kind) {',
    ...cases.map((name) => `    case '${name}': {\n      return '${name}!';\n    }`),
    ...(hasDefault ? ["    default: {\n      return 'other';\n    }"] : []),
    '  }',
    '};',
    '',
  ].join('\n');

const UNION = "'a' | 'b' | 'c' | 'd'";
const ALL = ['a', 'b', 'c', 'd'];
const MISSING_D = ['a', 'b', 'c'];

const FIXTURES: Record<string, string> = {
  'exhaustive-with-default.ts': switchOver(UNION, ALL, true),
  'exhaustive.ts': switchOver(UNION, ALL, false),
  'javascript.js': switchOver('', MISSING_D, false),
  'missing-with-default.ts': switchOver(UNION, MISSING_D, true),
  'missing.tsx': switchOver(UNION, MISSING_D, false),
  'string-with-default.ts': switchOver('string', MISSING_D, true),
  'string.ts': switchOver('string', MISSING_D, false),
};

let directory: string;
let results: ESLint.LintResult[];

beforeAll(async () => {
  directory = fs.mkdtempSync(
    path.join(fs.realpathSync(os.tmpdir()), 'gaia-lint-switch-'),
  );
  fs.writeFileSync(
    path.join(directory, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        allowJs: true,
        module: 'nodenext',
        noEmit: true,
        strict: true,
      },
      include: ['*'],
    }),
  );
  for (const [name, code] of Object.entries(FIXTURES)) {
    fs.writeFileSync(path.join(directory, name), code);
  }
  const lint = gaiaLint();
  const eslint = new ESLint({
    cwd: directory,
    overrideConfig: [
      ...lint.base,
      ...lint.react,
      ...lint.styleHygiene,
      ...lint.guardrails,
      {
        languageOptions: {
          parserOptions: {projectService: true, tsconfigRootDir: directory},
        },
      },
    ],
    overrideConfigFile: true,
  });
  results = await eslint.lintFiles(Object.keys(FIXTURES));
}, 60_000);

afterAll(() => {
  fs.rmSync(directory, {force: true, recursive: true});
});

describe('switch policy', () => {
  it.each([
    ['exhaustive.ts', []],
    ['exhaustive-with-default.ts', []],
    ['missing.tsx', [EXHAUSTIVE]],
    ['missing-with-default.ts', [EXHAUSTIVE]],
    ['string.ts', [EXHAUSTIVE]],
    ['string-with-default.ts', []],
    ['javascript.js', [DEFAULT_CASE]],
  ])('%s reports %j', (name, expected) => {
    const result = results.find(
      ({filePath}) => path.basename(filePath) === name,
    );
    expect(result).toBeDefined();
    const messages = result?.messages ?? [];
    expect(messages.filter(({fatal}) => fatal)).toEqual([]);
    expect(
      messages
        .map(({ruleId}) => ruleId)
        .filter((ruleId) => ruleId === EXHAUSTIVE || ruleId === DEFAULT_CASE),
    ).toEqual(expected);
  });
});
