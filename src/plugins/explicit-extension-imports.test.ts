/**
 * `explicit-extension-imports/no-useless-path-segments`, which the `testing`
 * preset runs on test files in place of `import-x/no-useless-path-segments`.
 * Since import-x 4.20.0 the upstream rule reports `'../index.js'` as `'..'` in
 * a TypeScript project, and its autofix leaves a directory import NodeNext ESM
 * cannot resolve. The wrapper keeps every other report.
 *
 * The resolver needs the imported module on disk, so the fixture is written
 * under the symlink-resolved tmpdir (on macOS `os.tmpdir()` is a `/var`
 * symlink to `/private/var`). Type-aware parsing is off: the probe test file
 * itself is linted from text.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ESLint, type Linter} from 'eslint';
import tseslint from 'typescript-eslint';
import {afterAll, beforeAll, describe, expect, it} from 'vitest';
import gaiaLint from '../index.js';

const RULE = 'explicit-extension-imports/no-useless-path-segments';
const UPSTREAM_RULE = 'import-x/no-useless-path-segments';

const PROBE = 'app/probe/sub/probe.test.ts';

let root: string;

beforeAll(() => {
  root = fs.mkdtempSync(
    path.join(fs.realpathSync(os.tmpdir()), 'gaia-explicit-extension-'),
  );
  fs.mkdirSync(path.join(root, 'app/probe/sub'), {recursive: true});
  fs.writeFileSync(
    path.join(root, 'package.json'),
    JSON.stringify({name: 'fixture', private: true, type: 'module'}),
  );
  fs.writeFileSync(
    path.join(root, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {module: 'NodeNext', moduleResolution: 'NodeNext'},
      include: ['app/**/*.ts'],
    }),
  );
  fs.writeFileSync(
    path.join(root, 'app/probe/index.ts'),
    'export const value = 1;\n',
  );
});

afterAll(() => {
  fs.rmSync(root, {force: true, recursive: true});
});

/**
 * Lints a probe test file that imports `specifier`. With `fix` the result
 * carries the fixed source in `output`, and fixed reports drop out of
 * `ruleIds`, so report assertions run without it.
 */
const lintProbe = async (
  specifier: string,
  {extra = [], fix = false}: {extra?: Linter.Config[]; fix?: boolean} = {},
): Promise<{output: string | undefined; ruleIds: string[]}> => {
  const lint = gaiaLint();
  const eslint = new ESLint({
    cwd: root,
    fix,
    overrideConfig: [
      ...lint.base,
      ...lint.react,
      ...lint.testing,
      tseslint.configs.disableTypeChecked as Linter.Config,
      {languageOptions: {parserOptions: {project: null, projectService: false}}},
      ...extra,
    ],
    overrideConfigFile: true,
  });
  const results = await eslint.lintText(
    `import {value} from '${specifier}';\n\nexport const probe = value;\n`,
    {filePath: path.join(root, PROBE)},
  );
  expect(results).toHaveLength(1);
  const [result] = results;
  expect(result.messages.filter((message) => message.fatal === true)).toEqual(
    [],
  );
  return {
    output: result.output,
    ruleIds: result.messages.map((message) => message.ruleId ?? ''),
  };
};

describe(RULE, () => {
  it('reports an extensionless index import', async () => {
    const {ruleIds} = await lintProbe('../index');
    expect(ruleIds).toContain(RULE);
    expect(ruleIds).not.toContain(UPSTREAM_RULE);
  });

  it('fixes an extensionless index import to its directory', async () => {
    const {output} = await lintProbe('../index', {fix: true});
    expect(output).toContain("from '..';");
  });

  it('does not report an index import with an explicit extension', async () => {
    const {ruleIds} = await lintProbe('../index.js');
    expect(ruleIds).not.toContain(RULE);
    expect(ruleIds).not.toContain(UPSTREAM_RULE);
  });

  it('the upstream rule reports the same explicit-extension import', async () => {
    const {ruleIds} = await lintProbe('../index.js', {
      extra: [
        {
          files: ['**/*.test.ts'],
          rules: {
            [RULE]: 'off',
            [UPSTREAM_RULE]: ['error', {noUselessIndex: true}],
          },
        },
      ],
    });
    expect(ruleIds).toContain(UPSTREAM_RULE);
  });
});
