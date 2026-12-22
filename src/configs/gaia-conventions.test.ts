/**
 * GAIA conventions through the composed config. Several blocks set
 * `no-restricted-syntax` and `no-restricted-imports`, and flat config replaces
 * options wholesale, so each overlap is checked: route modules, test files and
 * vendored ui must keep the selectors they are meant to have.
 */
import {ESLint, type Linter} from 'eslint';
import tseslint from 'typescript-eslint';
import {describe, expect, test} from 'vitest';
import gaiaLint, {type GaiaLintOptions} from '../index.js';

const COMPONENT = 'app/components/probe/index.tsx';
const ROUTE = 'app/routes/probe.tsx';
const TEST_FILE = 'app/components/probe/tests/index.test.tsx';
const VENDORED = 'app/components/ui/field.tsx';

// These read a real Tailwind entry file or theme, and have no part here.
const THEME_RULE = /^(?:better-tailwindcss|shadcn)\//;

const withoutThemeRules = (config: Linter.Config): Linter.Config =>
  config.rules ?
    {
      ...config,
      rules: Object.fromEntries(
        Object.entries(config.rules).filter(([rule]) => !THEME_RULE.test(rule)),
      ),
    }
  : config;

const compose = (opts?: GaiaLintOptions, withRouter = true): ESLint => {
  const lint = gaiaLint(opts);

  return new ESLint({
    overrideConfig: [
      ...lint.base,
      ...lint.react,
      ...(withRouter ? lint.reactRouter : []),
      ...lint.testing,
      ...lint.styleHygiene,
      ...lint.guardrails,
      ...lint.i18n,
      ...lint.zod,
      ...lint.prettier,
      ...lint.shadcn().map(withoutThemeRules),
      tseslint.configs.disableTypeChecked as Linter.Config,
      {languageOptions: {parserOptions: {project: null, projectService: false}}},
    ],
    overrideConfigFile: true,
  });
};

const full = compose();

const messagesFor = async (
  ruleId: string,
  code: string,
  filePath = COMPONENT,
  eslint = full,
): Promise<string[]> => {
  const [result] = await eslint.lintText(code, {filePath});
  expect(result.messages.filter(({fatal}) => fatal)).toEqual([]);

  return result.messages
    .filter((message) => message.ruleId === ruleId)
    .map(({message}) => message);
};

const syntax = async (
  code: string,
  filePath?: string,
  eslint?: ESLint,
): Promise<string[]> =>
  messagesFor('no-restricted-syntax', code, filePath, eslint);

const MEMO = 'export const a = useMemo(() => 1, []);';
const DEFAULT_FUNCTION = 'export default function Foo() { return 1; }';
const META = "export const meta = () => [{title: 'x'}];";

describe('no-restricted-syntax conventions', () => {
  test.each([
    ['Boolean(x)', 'export const a = Boolean(b);', '!!value'],
    [
      'Context.Consumer',
      'export const A = () => <Ctx.Consumer>{render}</Ctx.Consumer>;',
      'use(Context)',
    ],
    [
      'a className template literal',
      'export const A = () => <p className={`p-4 ${b}`} />;',
      'Use `cn`',
    ],
    ['React. in a type', 'export type A = React.ReactNode;', 'by name'],
    [
      'React. in an interface heritage',
      "export interface A extends React.ComponentProps<'a'> {}",
      'by name',
    ],
    [
      'useState<T | null>(null)',
      'export const a = useState<User | null>(null);',
      'useState<T>()',
    ],
    ['useMemo', MEMO, 'React Compiler'],
    ['useCallback', 'export const a = useCallback(() => 1, []);', 'React Compiler'],
    ['memo', 'export const A = memo(B);', 'React Compiler'],
    ['React.useMemo', 'export const a = React.useMemo(() => 1, []);', 'React Compiler'],
  ])('%s is reported', async (_name, code, expected) => {
    const messages = await syntax(code);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain(expected);
  });

  test.each([
    ['point-free Boolean', 'export const a = b.filter(Boolean);'],
    ['inline !!', 'export const a = !!b;'],
    ['a cn className', "export const A = () => <p className={cn('p-4', b)} />;"],
    ['a named type', 'export type A = ReactNode;'],
    ['useState<T>()', 'export const a = useState<User>();'],
    ['callback-ref state', 'export const a = useState<HTMLDivElement | null>(null);'],
    ['nullable state that starts set', 'export const a = useState<User | null>(user);'],
    ['meta outside a route', META],
  ])('%s passes', async (_name, code) => {
    expect(await syntax(code)).toEqual([]);
  });

  test('reactCompiler: false allows manual memo and keeps the rest', async () => {
    const eslint = compose({reactCompiler: false});
    expect(await syntax(MEMO, COMPONENT, eslint)).toEqual([]);
    expect(await syntax(MEMO, ROUTE, eslint)).toEqual([]);
    expect(await syntax('export const a = Boolean(b);', COMPONENT, eslint)).toHaveLength(1);
  });
});

describe('without a UI: base, testing, styleHygiene, guardrails, prettier', () => {
  const lint = gaiaLint({sourceDir: 'src'});
  const plain = new ESLint({
    overrideConfig: [
      ...lint.base,
      ...lint.testing,
      ...lint.styleHygiene,
      ...lint.guardrails,
      ...lint.prettier,
      tseslint.configs.disableTypeChecked as Linter.Config,
      {languageOptions: {parserOptions: {project: null, projectService: false}}},
    ],
    overrideConfigFile: true,
  });

  // ESLint throws on an enabled rule whose plugin is not loaded.
  test.each(['src/cli.ts', 'src/cli.test.ts', 'src/cli.mjs'])(
    '%s lints without the react block',
    async (file) => {
      expect(await syntax('export const a = Boolean(b);', file, plain)).toHaveLength(1);
      expect(await syntax(DEFAULT_FUNCTION, file, plain)).toHaveLength(1);
    },
  );

  test('the general react-doctor rules are on, and no React plugin rule is', async () => {
    const {rules} = (await plain.calculateConfigForFile('src/cli.ts')) as {
      rules: Record<string, [number, ...unknown[]]>;
    };
    const enabled = Object.keys(rules).filter((rule) => rules[rule][0] !== 0);

    expect(enabled).toContain('react-doctor/js-hoist-intl');
    expect(
      enabled.filter((rule) =>
        /^(?:react|react-hooks|react-refresh|jsx-a11y|@eslint-react)\//.test(rule),
      ),
    ).toEqual([]);
  });

  test('shell text, PATH commands and file modes pass', async () => {
    const reported = async (code: string): Promise<(string | null)[]> => {
      const [result] = await plain.lintText(code, {filePath: 'src/cli.ts'});
      return result.messages
        .map(({ruleId}) => ruleId)
        .filter((ruleId) =>
          /bitwise|template|os-command/.test(ruleId ?? 'fatal'),
        );
    };
    expect(
      await reported(
        "import {execFileSync} from 'node:child_process';\n\nexport const a = execFileSync('git', ['log']);\nexport const b = 'echo ${HOME}';\nexport const c = (mode: number) => mode & 0o777;\n",
      ),
    ).toEqual([]);
    expect(
      await reported("export const a = (name: string) => 'Hi ${name}';\n"),
    ).toEqual(['no-forgotten-template/no-forgotten-template']);
  });

  test('React selectors are not applied', async () => {
    expect(await syntax('export const a = memo(b);', 'src/cli.ts', plain)).toEqual([]);
    expect(await syntax('export type A = React.ReactNode;', 'src/cli.ts', plain)).toEqual([]);
  });
});

describe('route modules', () => {
  test.each([
    ['a const', META],
    ['a function', 'export function meta() { return []; }'],
    ['a specifier', 'const meta = () => []; export {meta};'],
  ])('a meta export as %s is reported', async (_name, code) => {
    const messages = await syntax(code, ROUTE);
    expect(messages.some((message) => message.includes('`meta`'))).toBe(true);
  });

  test('root.tsx is covered', async () => {
    expect(await syntax(META, 'app/root.tsx')).toHaveLength(1);
  });

  test('is off without reactRouter', async () => {
    expect(await syntax(META, ROUTE, compose(undefined, false))).toEqual([]);
  });

  test('the base selectors survive the route block', async () => {
    expect(await syntax(MEMO, ROUTE)).toHaveLength(1);
    expect(await syntax(DEFAULT_FUNCTION, ROUTE)).toHaveLength(1);
  });
});

describe('vendored ui', () => {
  test('conventions are off, render safety stays on', async () => {
    expect(await syntax(MEMO, VENDORED)).toEqual([]);
    expect(await syntax('export type A = React.ReactNode;', VENDORED)).toEqual([]);
    expect(await syntax(DEFAULT_FUNCTION, VENDORED)).toHaveLength(1);
  });
});

describe('React 19 form hooks', () => {
  const RULE = 'no-restricted-imports';
  const FORM_HOOK = "import {useActionState} from 'react';";

  test.each([
    ['useActionState', FORM_HOOK],
    ['useOptimistic', "import {useOptimistic} from 'react';"],
    ['useFormStatus', "import {useFormStatus} from 'react-dom';"],
  ])('%s is reported', async (_name, code) => {
    const messages = await messagesFor(RULE, code);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain('React Router forms');
  });

  test('the shared bans survive the router block', async () => {
    expect(await messagesFor(RULE, "import type {FC} from 'react';")).toHaveLength(1);
    expect(
      await messagesFor(RULE, "import {parseWithZod} from '@conform-to/zod';"),
    ).toHaveLength(1);
  });

  test('other imports pass', async () => {
    expect(
      await messagesFor(RULE, "import {use} from 'react';\nimport {createPortal} from 'react-dom';"),
    ).toEqual([]);
  });

  test('is off without reactRouter', async () => {
    expect(
      await messagesFor(RULE, FORM_HOOK, COMPONENT, compose(undefined, false)),
    ).toEqual([]);
  });
});

describe('react-doctor/no-generic-handler-names', () => {
  const RULE = 'react-doctor/no-generic-handler-names';

  test('a handler named after its event is reported', async () => {
    expect(
      await messagesFor(RULE, 'export const A = () => <Button onClick={handleClick} />;'),
    ).toHaveLength(1);
  });

  test('a handler named after its action passes', async () => {
    expect(
      await messagesFor(RULE, 'export const A = () => <Button onClick={handleOpenMenu} />;'),
    ).toEqual([]);
  });
});

describe('no-raw-form-control', () => {
  const RULE = 'no-raw-form-control/no-raw-form-control';
  const RAW = 'export const A = () => <textarea />;';

  test('is on in source, off in tests and vendored ui', async () => {
    expect(await messagesFor(RULE, RAW)).toHaveLength(1);
    expect(await messagesFor(RULE, RAW, TEST_FILE)).toEqual([]);
    expect(await messagesFor(RULE, RAW, VENDORED)).toEqual([]);
  });
});

describe('zod enums', () => {
  test('z.nativeEnum gets the z.literal message only', async () => {
    const code = "import {z} from 'zod';\n\nexport const A = z.nativeEnum(B);";
    const messages = await messagesFor('no-zod-enum/no-zod-enum', code);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain('z.literal');
    expect(await messagesFor('zod/no-native-enum', code)).toEqual([]);
  });
});
