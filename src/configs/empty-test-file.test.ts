/**
 * `sonarjs/no-empty-test-file` left the sonarjs recommended set in 4.2.3.
 * guardrails turns it back on for test files: a test file with no test passes
 * the run while proving nothing. Story files are out of its scope: a CSF story
 * declares no test() calls by design.
 */
import {ESLint, type Linter} from 'eslint';
import tseslint from 'typescript-eslint';
import {describe, expect, it} from 'vitest';
import gaiaLint from '../index.js';

const RULE = 'sonarjs/no-empty-test-file';

const lint = gaiaLint();

const eslint = new ESLint({
  overrideConfig: [
    ...lint.base,
    ...lint.react,
    ...lint.testing,
    ...lint.guardrails,
    tseslint.configs.disableTypeChecked as Linter.Config,
    {languageOptions: {parserOptions: {project: null, projectService: false}}},
  ],
  overrideConfigFile: true,
});

const ruleIds = async (
  code: string,
  filePath = 'app/utils/probe.test.ts',
): Promise<string[]> => {
  const results = await eslint.lintText(code, {filePath});
  expect(results).toHaveLength(1);
  const [result] = results;
  const fatal = result.messages.filter((message) => message.fatal === true);
  expect(fatal).toEqual([]);
  return result.messages.map((message) => message.ruleId ?? '');
};

describe('sonarjs/no-empty-test-file', () => {
  it('reports a test file with no test', async () => {
    expect(
      await ruleIds("import {describe} from 'vitest';\n\ndescribe('probe', () => {});\n"),
    ).toContain(RULE);
  });

  it('passes a test file with a test', async () => {
    expect(
      await ruleIds(
        "import {expect, it} from 'vitest';\n\nit('works', () => {\n  expect(1).toBe(1);\n});\n",
      ),
    ).not.toContain(RULE);
  });

  it('passes a story file, which has no test by design', async () => {
    expect(
      await ruleIds(
        "export default {title: 'Probe'};\n\nexport const Default = {args: {}};\n",
        'app/components/Probe/Probe.stories.tsx',
      ),
    ).not.toContain(RULE);
  });
});
