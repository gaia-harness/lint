import type {Linter} from 'eslint';
import {buildBase} from './configs/base.js';
import {
  betterTailwind,
  type GaiaLintBetterTailwindOptions,
} from './configs/better-tailwind.js';
import {buildGuardrails} from './configs/guardrails.js';
import {buildI18n} from './configs/i18n.js';
import {ignores, type GaiaLintIgnoresOptions} from './configs/ignores.js';
import {playwright} from './configs/playwright.js';
import {prettier} from './configs/prettier.js';
import {buildReact} from './configs/react.js';
import {buildReactRouter} from './configs/react-router.js';
import {buildShadcn, type GaiaLintShadcnOptions} from './configs/shadcn.js';
import {storybook} from './configs/storybook.js';
import {
  buildStyleHygiene,
  type GaiaLintNodeFiles,
} from './configs/style-hygiene.js';
import {testing} from './configs/testing.js';
import {zod} from './configs/zod.js';

export type {
  GaiaLintBetterTailwindOptions,
  GaiaLintIgnoresOptions,
  GaiaLintNodeFiles,
  GaiaLintShadcnOptions,
};

export type GaiaLintOptions = {
  /**
   * Globs of files that run in Node beyond Playwright specs and `.server`
   * files and directories (all already covered), such as a Vitest node project's tests.
   * `unicorn/require-css-escape` is off for them: `CSS` is undefined in
   * Node, so the rule's autofix would crash them.
   */
  nodeFiles?: GaiaLintNodeFiles;
  /**
   * Whether the project runs React Compiler. When true, a manual `useMemo`,
   * `useCallback` or `memo` is an error, and `react-doctor/js-hoist-intl` is off
   * in JSX files, `use-*` files and `hooks` folders. Set it to false without
   * the compiler, where manual memoization is still the right tool.
   *
   * @default true
   */
  reactCompiler?: boolean;
  /**
   * Application source directory (relative to project root). Used to scope
   * file-path-based rules — filename conventions, hook-folder scoping,
   * `no-relative-import-paths` root, etc.
   *
   * @default 'app'
   */
  sourceDir?: string;
};

/**
 * Dual-shape `ignores` accessor. Spread it directly for the default
 * configuration (`...lint.ignores`) or call it to override
 * (`...lint.ignores({extra: ['coverage/**']})`).
 */
export type GaiaLintIgnores = ((
  opts?: GaiaLintIgnoresOptions,
) => Linter.Config[]) &
  Iterable<Linter.Config>;

export type GaiaLintBundle = {
  base: Linter.Config[];
  betterTailwind: (opts: GaiaLintBetterTailwindOptions) => Linter.Config[];
  guardrails: Linter.Config[];
  /**
   * Opt-in translation rules for projects that translate their UI: literal JSX
   * text, and literal `alt`, `aria-label`, `placeholder` and `title`. Drop it when the project drops i18n.
   */
  i18n: Linter.Config[];
  ignores: GaiaLintIgnores;
  playwright: Linter.Config[];
  prettier: Linter.Config[];
  react: Linter.Config[];
  reactRouter: Linter.Config[];
  /**
   * Opt-in `@shadcn/lint` token rules plus the vendored-ui exemption. Assumes
   * the full GAIA composition is spread before it and must be the LAST entry,
   * after `...lint.prettier`.
   */
  shadcn: (opts?: GaiaLintShadcnOptions) => Linter.Config[];
  storybook: Linter.Config[];
  styleHygiene: Linter.Config[];
  testing: Linter.Config[];
  /** Opt-in `eslint-plugin-zod` recommended rules, for Zod 4 projects. */
  zod: Linter.Config[];
};

const buildIgnoresAccessor = (): GaiaLintIgnores => {
  const defaults = ignores();
  const accessor = ((opts?: GaiaLintIgnoresOptions) => ignores(opts)) as
    | ((opts?: GaiaLintIgnoresOptions) => Linter.Config[]) &
        Iterable<Linter.Config> & {[Symbol.iterator]?: () => Iterator<Linter.Config>};
  accessor[Symbol.iterator] = () => defaults[Symbol.iterator]();
  return accessor as GaiaLintIgnores;
};

/**
 * GAIA lint configuration factory.
 *
 * Call once at the top of your `eslint.config.mjs` to bind a `sourceDir`,
 * then spread the returned configs into `defineConfig`. Defaults to GAIA's
 * `'app'` layout; pass `{sourceDir: 'src'}` (or any other value) for
 * projects that store source elsewhere.
 *
 * @example
 * const lint = gaiaLint();                       // GAIA / app/
 * const lint = gaiaLint({sourceDir: 'src'});     // src/
 */
const gaiaLint = (opts?: GaiaLintOptions): GaiaLintBundle => {
  const sourceDir = opts?.sourceDir ?? 'app';
  const compilerOptions = {reactCompiler: opts?.reactCompiler ?? true};
  return {
    base: buildBase(sourceDir),
    betterTailwind,
    guardrails: buildGuardrails(sourceDir, compilerOptions),
    i18n: buildI18n(sourceDir),
    ignores: buildIgnoresAccessor(),
    playwright,
    prettier,
    react: buildReact(compilerOptions),
    reactRouter: buildReactRouter(sourceDir, compilerOptions),
    shadcn: (shadcnOpts) => buildShadcn(sourceDir, shadcnOpts),
    storybook,
    styleHygiene: buildStyleHygiene(sourceDir, opts?.nodeFiles),
    testing,
    zod,
  };
};

export default gaiaLint;
