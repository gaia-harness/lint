# @gaia-harness/lint

GAIA's lint configuration.

## Install

```sh
pnpm add -D @gaia-harness/lint eslint prettier typescript
```

## Quick start

The block below is the actual `eslint.config.mjs` shipped by GAIA. Copy it
verbatim and adjust the override block at the bottom for your project.

```js
import gaiaLint from '@gaia-harness/lint';
import {defineConfig} from 'eslint/config';

const lint = gaiaLint();

export default defineConfig([
  ...lint.ignores,
  ...lint.base,
  ...lint.react,
  ...lint.reactRouter,
  ...lint.testing,
  ...lint.storybook,
  ...lint.playwright,
  ...lint.styleHygiene,
  ...lint.guardrails,
  ...lint.i18n, // opt-in; drop if the UI is not translated
  ...lint.zod, // opt-in; Zod 4 projects
  ...lint.betterTailwind({entryPoint: './app/styles/tailwind.css'}),
  ...lint.prettier,
  ...lint.shadcn({ui: '~/components/ui'}), // opt-in; must be last
]);
```

Drop the `reactRouter` line if you are not on React Router framework mode.
See [Router-specific rules](#router-specific-rules). Drop the `shadcn` line if
you do not use shadcn/ui; see [shadcn factory](#shadcn-factory). Drop the
`i18n` or `zod` line if the project does not translate its UI or does not use
Zod; see [i18n and Zod](#i18n-and-zod).

## Factory options

`gaiaLint(opts?)` returns a bundle of config blocks. Call it once at the
top of `eslint.config.mjs` and spread the returned configs into
`defineConfig`.

| Option      | Type     | Default | Description                                                                                                                                            |
| ----------- | -------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sourceDir` | `string` | `'app'` | Project source directory (relative to repo root). Used to scope filename conventions, hook-folder rules, and the `no-relative-import-paths` root path. |
| `nodeFiles` | `{include: string[]; exclude?: string[]}` | none | Globs of files that run in Node besides Playwright specs and `.server` files and directories (all already covered), such as a Vitest node project's tests. Turns `unicorn/require-css-escape` off there, since `CSS` is undefined in Node and its autofix would crash them. |
| `reactCompiler` | `boolean` | `true` | Whether the project runs React Compiler. When `true`, a manual `useMemo`, `useCallback` or `memo` is an error, and `react-doctor/js-hoist-intl` is off in JSX files, `use-*` files and `hooks` folders. Set it to `false` without the compiler. |

Non-GAIA projects that store source under `src/` (or any other path):

```js
const lint = gaiaLint({sourceDir: 'src'});
```

That single call rebinds `base`, `reactRouter`, `styleHygiene`, and `guardrails` to the
new source root: no per-config override blocks needed.

### Prettier config

`@gaia-harness/lint/prettier` exports the shared Prettier config. The default
export includes `prettier-plugin-tailwindcss` and its `tailwind*` options:

```js
// prettier.config.mjs
export {default} from '@gaia-harness/lint/prettier';
```

The plugin is resolved from this package, so the consumer needs no
`prettier-plugin-tailwindcss` dependency of its own, including under pnpm's
strict `node_modules`.

A project with no UI calls the `prettierConfig(opts?)` factory instead:

```js
// prettier.config.mjs
import {prettierConfig} from '@gaia-harness/lint/prettier';

export default prettierConfig({tailwind: false});
```

| Option     | Type      | Default | Description                                                                                                         |
| ---------- | --------- | ------- | ------------------------------------------------------------------------------------------------------------------- |
| `tailwind` | `boolean` | `true`  | Include `prettier-plugin-tailwindcss` and the `tailwind*` options this config sets. |

## Bundle shape

| Property         | Shape                            | Includes                                                                                                                                          | Required? |
| ---------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| `base`           | `Linter.Config[]`                | JS recommended, TypeScript (typescript-eslint), `import-x`, unused-disable-directive reporting at error, `eslint-comments` (every disable states a reason), `prefer-arrow-functions`, lodash/underscore guard, `no-restricted-imports` (bans bare `@conform-to/zod`), `no-restricted-syntax` for plain TypeScript (see [Restricted syntax](#restricted-syntax)) | required  |
| `react`          | `Linter.Config[]`                | `eslint-plugin-react`, `react-hooks`, `jsx-a11y`, `react-refresh` (Fast Refresh-safe exports), `react-you-might-not-need-an-effect` (Effect misuse), nine `@eslint-react` rules (Effect cleanup, React 19 forms), 74 curated `react-doctor` rules (SSR and hydration, HTML validity, accessibility, render and Effect correctness, performance, motion, component size and complexity, handler names), React `no-restricted-syntax` selectors, GAIA-specific React rules. See [react-doctor rules](#react-doctor-rules) | required for React apps |
| `reactRouter`    | `Linter.Config[]`                | Relaxations for React Router framework mode, route-module exports allowed by `react-refresh`, bans on React 19 form hooks and a route `meta` export, plus a TanStack Query block (`no-imperative-query-fetch` (custom), `@tanstack/eslint-plugin-query` recommended, five `react-doctor` Query rules) and 25 curated `react-doctor` router rules with the capability settings they need. Spread **after** `react`. See [Router-specific rules](#router-specific-rules) | React Router only |
| `styleHygiene`   | `Linter.Config[]`                | `canonical`, `perfectionist`, `unicorn`, `unused-imports`, `check-file`, `no-warning-comments` (bans a comment that opens with TODO or FIXME)      | required  |
| `guardrails`     | `Linter.Config[]`                | `regexp` (recommended, ReDoS included), `no-enum` (custom), `no-forgotten-template` (custom), `no-jsx-iife` (custom), `no-null-render` (custom), `no-zod-enum` (custom), `cn-conditional` (custom), `no-relative-import-paths`, `sonarjs` (`no-commented-code` included), `import-x`, `max-lines` (see [File size limits](#file-size-limits)), `prefer-arrow-functions`, 18 curated `react-doctor` security, defensive-JS and performance rules that hold in plain TypeScript | required  |
| `i18n`           | `Linter.Config[]`                | `i18next/no-literal-string` on raw JSX text and `no-literal-ui-attribute` (custom) under the source dir. See [i18n and Zod](#i18n-and-zod)                                              | optional  |
| `zod`            | `Linter.Config[]`                | `eslint-plugin-zod` recommended, minus `consistent-import` and `no-native-enum`. See [i18n and Zod](#i18n-and-zod)                                                    | optional  |
| `testing`        | `Linter.Config[]`                | Vitest + jest-dom config scoped to `*.test.*`, `*.stories.*` and `test/`                                                                          | optional  |
| `storybook`      | `Linter.Config[]`                | `eslint-plugin-storybook` scoped to `*.stories.*` and `.storybook/main.*`                                                                          | optional  |
| `playwright`     | `Linter.Config[]`                | `eslint-plugin-playwright` scoped to `.playwright/`                                                                                                | optional  |
| `prettier`       | `Linter.Config[]`                | `eslint-config-prettier`, must be **last** to disable formatting rules                                                                           | required if using Prettier |
| `shadcn`         | `(opts?) => Linter.Config[]`     | `@shadcn/lint` token rules, `no-raw-color-string` and `no-raw-form-control` (custom), four curated `react-doctor` composition rules, plus the vendored-ui exemption; see [shadcn factory](#shadcn-factory). Spread **last**, after `prettier`, with the full GAIA composition before it | optional  |
| `betterTailwind` | `(opts) => Linter.Config[]`      | `eslint-plugin-better-tailwindcss` factory; takes `entryPoint` (path to Tailwind entry CSS) and optional `ignore` (class names to skip)           | optional  |
| `ignores`        | `Iterable<Linter.Config> & ((opts?) => Linter.Config[])` | `includeIgnoreFile` helper plus GAIA defaults. Spread directly for defaults (`...lint.ignores`) or call with options to override (`...lint.ignores({extra: ['.gaia/**']})`). | recommended |

### Projects without a UI

A CLI, a server or a library leaves out `react` and every other frontend block:

```js
const lint = gaiaLint({sourceDir: 'src'});

export default defineConfig([
  ...lint.ignores,
  ...lint.base,
  ...lint.testing,
  ...lint.styleHygiene,
  ...lint.guardrails,
  ...lint.prettier,
]);
```

## Override patterns

Flat config is last-write-wins. Append override blocks **after** the
gaia-lint spreads to disable, change, or scope rules.

### Disable a rule globally

```js
export default defineConfig([
  ...lint.base,
  ...lint.react,
  {rules: {'sonarjs/cognitive-complexity': 'off'}},
]);
```

### Override on specific globs

```js
export default defineConfig([
  ...lint.base,
  ...lint.react,
  {
    files: ['app/legacy/**'],
    rules: {'sonarjs/cognitive-complexity': 'off'},
  },
]);
```

### Swap parser options

```js
export default defineConfig([
  ...lint.base,
  {
    languageOptions: {
      parserOptions: {project: './tsconfig.eslint.json'},
    },
  },
]);
```

### Add an extra plugin

```js
import myPlugin from 'eslint-plugin-my-plugin';

export default defineConfig([
  ...lint.base,
  ...lint.react,
  {
    plugins: {'my-plugin': myPlugin},
    rules: {'my-plugin/some-rule': 'error'},
  },
]);
```

## Peer dependencies

`eslint`, `prettier`, `stylelint`, and `typescript` are declared as **peer
dependencies** so consumers control their own versions and a single resolved
copy of each is installed in `node_modules`. Every other plugin
(`eslint-plugin-react`, `typescript-eslint`, `eslint-plugin-import-x`, etc.)
ships as a direct `dependency` of `@gaia-harness/lint` so consumers don't
have to install or upgrade them individually.

Supported versions:

- `eslint ^9.30.0` (`@shadcn/lint` needs 9.30 or later)
- `prettier ^3.0.0`
- `stylelint ^18.0.0`
- `typescript ^5.0.0 || ^6.0.0`

## File size limits

`guardrails` sets `max-lines` on every source file, frontend and backend
alike. It counts lines of code only (`skipBlankLines` and `skipComments`), so
deleting documentation never fixes a report.

| Files | Limit | Why |
| --- | --- | --- |
| `.ts`, `.js` | 300 | Function-level rules (`sonarjs/cognitive-complexity`) let a module collect many small functions; a long module also costs an agent context on every read. |
| `.tsx`, `.jsx` | 400 | `react-doctor/no-giant-component` already allows a 300-line component; the extra 100 covers imports, prop types, small helpers and a route module's loader and action. |

Exempt: test and story files, `.d.ts`, root-level config files (`./*.{js,ts}`),
`.playwright/**`, `.storybook/**`, `test/**`, `${sourceDir}/languages/**`, and
the vendored shadcn files when `shadcn()` is composed. Fix a report by
splitting the module along its concerns. A file that is long by nature (a
schema or a lookup table) takes an `eslint-disable max-lines` with the reason.
Committed generated code belongs in `ignores({extra})`.

## Switch statements

`switch` is allowed. In `.ts` and `.tsx` files, `base` requires it to be
exhaustive with `@typescript-eslint/switch-exhaustiveness-check`:

- A `switch` over a union must have a `case` for every member. A `default` does
  not count as handling the missing ones, so adding a member to the union
  reports every `switch` that needs a new case.
- A `default` on an exhaustive `switch` is optional, for example to throw on a
  value that breaks its type at runtime.
- A `switch` over a type that cannot be enumerated, such as `string` or
  `number`, must have a `default`.

`default-case` is off for those files and stays on for JavaScript.

## Custom rules included

These rules are implemented inside this package and ship as part of
`guardrails`.

### `no-enum`

Forbids TypeScript `enum` declarations. Enums emit runtime code, are not
tree-shakeable, conflate value and type space, and have well-known footguns
around numeric vs string enums and reverse mappings. Use a `const` object
plus a derived union type instead.

Opt out for a file or block:

```js
{files: ['src/legacy/**'], rules: {'no-enum/no-enum': 'off'}}
```

### `no-forgotten-template`

Reports a `${name}` placeholder in a quoted string when `name` is a variable in
scope, which means the backticks were forgotten. It replaces the core
`no-template-curly-in-string`, which also reports shell and GitHub Actions text
(`'echo ${HOME}'`).

### `no-jsx-iife`

Forbids IIFEs (`{(() => { ... })()}`) inside JSX expression containers in `.tsx` and `.jsx` files. IIFEs obscure intent and allocate a new function on every render. Compute the value in a variable before the return statement, or use an inline `&&` expression instead.

Opt out for a file or block:

```js
{files: ['src/legacy/**'], rules: {'no-jsx-iife/no-jsx-iife': 'off'}}
```

### `no-null-render`

Standardizes the empty render on `undefined` instead of `null` in `.tsx` and
`.jsx` files. A `return null` inside a function that provably renders JSX (it
returns a JSX element elsewhere in the same scope) is rewritten to
`return undefined`. `null` and `undefined` are identical to React's reconciler
(both, with `false`/`true`, are the same empty slot); this is a consistency
convention that picks one of two equivalent forms, not a correctness or
performance fix.

Autofixable: `--fix` rewrites `return null` → `return undefined`. The fix is
deliberately conservative and only touches a `return null` whose enclosing
function is provably a render function, so a `return null` in a loader, action,
or plain utility is never altered. `: null` ternary arms are out of scope (the
report-only `no-restricted-syntax` selectors cover those).

Opt out for a file or block:

```js
{files: ['src/legacy/**'], rules: {'no-null-render/no-null-render': 'off'}}
```

### `cn-conditional`

Holds one form for a conditional class passed to `cn` from the
[`cn`](https://www.npmjs.com/package/cn) package: `cond && 'class'` (or
`!cond && 'class'`). It reports an object argument (`cn('a', {b: c})`) and a
ternary with an empty branch (`undefined`, `null`, `false`, `''`, or an empty
template), at any depth inside array arguments, ternary branches, and `&&`,
`||`, or `??` operands. Each offending node is reported once.

Allowed: `cn('a', c && 'b')`, `cn('a', !c && 'b')`, a two-class ternary
(`cn('a', c ? 'b' : 'd')`), `||` and `??` of values, strings, identifiers,
lookups (`VARIANTS[v]`), arrays of those, spreads, and template literals. The
condition side of `&&` and a ternary's test are never inspected.

It only fires on a call to the named import `cn` from `'cn'` (an aliased import
counts). A locally declared `cn`, or a `cn` imported from any other module, is
never reported. It is not autofixable, and it is active in test, story, and
Playwright files as well as source.

Opt out for a file or block:

```js
{files: ['src/legacy/**'], rules: {'cn-conditional/cn-conditional': 'off'}}
```

## Restricted syntax

`base` sets `no-restricted-syntax` on every file except `.d.ts`:

| Reported | Use instead |
| --- | --- |
| `export default function foo() {}` | `const foo = () => {}; export default foo;` |
| `Boolean(value)` | `!!value`; `items.filter(Boolean)` passes |

`react` keeps those and adds:

| Reported | Use instead |
| --- | --- |
| `cond ? <A /> : null` | `cond && <A />` |
| `items.length && <A />` | `items.length > 0 && <A />` |
| `<Context.Consumer>` | `use(Context)` |
| a template literal in `className` | `cn` |
| `React.ReactNode` and other `React.` types | `import type {ReactNode} from 'react'` |
| `useState<T \| null>(null)` | `useState<T>()`; types ending in `Element` or `Ref` pass, since React hands `null` to a callback ref |
| `useMemo`, `useCallback`, `memo` | nothing: React Compiler memoizes. Off with `reactCompiler: false` |

A memo the compiler cannot cover takes an inline disable with its reason.
`reactRouter` adds one selector for route modules, a `meta` export: render
`<title>` and `<meta>` in the page. Vendored shadcn ui keeps only the
default-export row and the first two `react` rows.

Spread `react` after `base`, and `reactRouter` after `react`. Each sets this
rule with a longer list, and the last one wins: in the wrong order the longer
list is lost without a warning.

Flat config replaces a rule's options instead of merging them, so setting
`no-restricted-syntax` in your own config drops all of these for the files it
matches.

## Router-specific rules

`reactRouter` is opt-in because it is **subtractive**. `storybook` and
`playwright` only add rules, so spreading them can never weaken anything.
`reactRouter` turns `no-empty-pattern` **off**, and its glob
(`**/routes/**/*.tsx`) is not unique to React Router, since TanStack Router
uses a `routes/` directory too. Shipping it inside `react` silently relaxed
the rule for every file-based router that isn't React Router.

```js
...lint.react,
...lint.reactRouter,   // React Router framework mode only
```

**On React Router?** Spread it. A route module destructures nothing from its
typed props (`({}: Route.ComponentProps)`), which `no-empty-pattern` reads as
an empty pattern.

**On TanStack Router, or any other router?** Omit it, and keep the rule.
`createFileRoute(...)({component: Named})` never produces the empty-pattern
shape. You will most likely also want to ignore your generated route tree:

```js
...lint.ignores({extra: ['**/routeTree.gen.ts']}),
```

`reactRouter` also adds one rule, `no-imperative-query-fetch/no-imperative-query-fetch`,
on every TypeScript file under the source dir. It bans `ensureQueryData`,
`fetchQuery`, `prefetchQuery` and their infinite variants on any member call,
so a route has one fetch idiom: `await queryClient.query(options)` in a
clientLoader, read with `useSuspenseQuery(options)` in the component. It
matches by method name, so it fires whether or not TanStack Query is
installed.

It also bans the React 19 form hooks (`useActionState`, `useOptimistic`,
`useFormStatus`) under the source dir, because React Router owns form state:
use `useActionData`, `useNavigation` and `useFetcher`. Test and story files are
exempt.

`react` turns on `react-refresh/only-export-components`, because a module that
exports anything besides components cannot be hot-swapped and Fast Refresh
falls back to a full reload. `reactRouter` lets route modules (`**/routes/**`
and `root.tsx`) export React Router's route-module names beside their
component: `loader`, `clientLoader`, `action`, `clientAction`, `middleware`,
`clientMiddleware`, `meta`, `links`, `headers`, `handle`, `shouldRevalidate`,
`ErrorBoundary`, `HydrateFallback` and `Layout`. Any other export from a route
module is still reported; move it to its own module.

The `/.react-router/**` glob stays in the `ignores` defaults. It names a
directory that only exists in a React Router project, so it costs other
projects nothing.

## react-doctor rules

126 rules from [`eslint-plugin-react-doctor`](https://www.react.doctor/docs/configuration/eslint-and-oxlint-plugins), chosen one by one; no preset is spread. The presets turn back on rules this config turns off on purpose and carry hundreds of rules for libraries it does not cover. The plugin is pinned to an exact version because its rule set changes between releases, and ESLint fails a config that names a rule the installed plugin no longer ships. Every curated id and severity lives in `src/configs/react-doctor.ts`, grouped with the reason for each group, and a snapshot test pins the full list.

| Block | Groups |
| --- | --- |
| `react` (74) | SSR and hydration, HTML validity, accessibility, render and state purity, Effect lifecycle, performance (including images and scripts), motion and font, component and hook size and complexity, handler names |
| `reactRouter` (30) | 24 framework-mode rules (loaders, actions, middleware, sessions, cookies, search params, navigation, error UI, the server entry); five Query rules in the Query block; `no-unguarded-browser-global-at-module-scope` on source files only, not tests or stories |
| `guardrails` (18) | sequential independent awaits, `Intl` built per call (not in JSX files, `use-*` files or `hooks` folders with `reactCompiler`), spread in `reduce`, unchecked `fetch` status, auth tokens in web storage, secrets in client code, dynamic `RegExp` input, path containment, `window.open` without `noopener`, throwing and NaN-producing parses, and similar |
| `shadcn()` (4) | icon Button label, DialogContent title, InputGroup controls, TabsTrigger inside TabsList |

In `react`, the 41 rules that read only JSX (HTML validity, accessibility, images and scripts, motion and font, handler names, and two input and pointer rules) run on `.jsx` and `.tsx` files; a test checks that each still listens to JSX nodes only. The rest run on every script file, because a `.ts` hook can trip them. The same split applies to `react`'s other plugins: `eslint-plugin-react`, `jsx-a11y`, the `@stylistic` JSX rules and `@eslint-react/no-context-provider` run on `.jsx` and `.tsx`; `react-hooks`, `react-you-might-not-need-an-effect` and the other `@eslint-react` rules run everywhere. The plugins stay registered on every file.

The vendored shadcn ui files skip the four shadcn rules (they check how GAIA code composes the primitives), the three motion and font rules (registry classes), and `no-generic-handler-names` (house style).

`no-giant-component` reports a component over 300 lines. `no-high-complexity-react-function` reports a component or `use*` hook over 15 cyclomatic or cognitive complexity. Both thresholds are fixed upstream. They stand in for the sonarjs size and complexity rules, which stay off because they do not model components and hooks.

`reactRouter` also sets `settings['react-doctor'].capabilities`. The react-doctor CLI detects these per project; the standalone plugin reads them from settings, and without `react-router-framework` the router rules never recognize a route module's named exports. Once the list is set, a rule runs only when every capability it requires is listed verbatim, so an override that adds a react-doctor rule may need to extend the list.

### TanStack Query

`reactRouter`'s Query block also enables `@tanstack/eslint-plugin-query`'s recommended rules, read from its flat preset, beside `no-imperative-query-fetch`. They match TanStack Query imports, so a project without Query sees nothing. react-doctor's `query-no-rest-destructuring`, `query-stable-query-client` and `query-no-void-query-fn` stay off because the official plugin owns them. TanStack's property-order rules need `onMutate` before `onError` and `queryFn` before the page-param getters, which alphabetical order breaks. So in the object passed straight to those calls, `perfectionist/sort-objects` keeps natural order but sorts those late-binding keys into a last group: `onError` and `onSettled` for `useMutation`; `getNextPageParam` and `getPreviousPageParam` for `useInfiniteQuery`, `useSuspenseInfiniteQuery` and `infiniteQueryOptions`. Its autofix lands on the order TanStack requires. `no-void-query-fn` needs type information.

`react` also turns `react/jsx-key` back on (error, with `checkFragmentShorthand` and `warnOnDuplicates`): Airbnb's non-strict React config turns it off, and nothing else here catches a list rendered without `key`.

## i18n and Zod

Both are opt-in arrays: spread them only when the project uses the library.

`lint.i18n` turns on `i18next/no-literal-string` in `jsx-text-only` mode for
`.tsx`/`.jsx` under the source dir. It reports raw text between JSX tags
(`<p>Hello</p>`), which should come from `t()`. `no-literal-ui-attribute`
(custom) does the same for the attributes a user reads or hears: `alt`,
`aria-label`, `placeholder` and `title`. Other attributes are not checked, since
`data-slot`, `htmlFor` and `value` strings are not UI copy. Stories,
tests, `tests/` helpers and the vendored `components/ui/*.tsx` files are
exempt. Text that must stay untranslated, such as an error boundary that has to
render without i18n, takes an inline disable with a reason. A project that
drops i18n removes the line, and adds it back if it adds a language later.

`lint.zod` turns on `eslint-plugin-zod`'s recommended set for Zod 4:
conflicting or duplicate checks, `.optional()` with `.default()`, a `throw`
inside `.refine()`, a refine without an error message, `z.any()`, and the Zod 3 forms Zod 4 deprecates. `consistent-import` is off
because it wants `import * as z from 'zod'`, and GAIA writes
`import {z} from 'zod'`. `no-native-enum` is off because it recommends
`z.enum()`; `no-zod-enum` in `guardrails` reports `z.nativeEnum` instead.

## Tailwind / better-tailwindcss factory

`betterTailwind` is a factory because the underlying plugin needs to know
where your Tailwind entry CSS file lives.

```js
...lint.betterTailwind({
  entryPoint: './app/styles/tailwind.css',
  ignore: ['plain-link', 'plain-table'],
}),
```

| Option       | Type       | Required | Description                                                                                  |
| ------------ | ---------- | -------- | -------------------------------------------------------------------------------------------- |
| `entryPoint` | `string`   | yes      | Path to your Tailwind entry CSS, used by the plugin to resolve the active class set.         |
| `ignore`     | `string[]` | no       | Class names the plugin should ignore in `better-tailwindcss/no-unknown-classes` (e.g. design-system tokens, `plain-*` utility shims). |

## shadcn factory

`shadcn()` bundles [`@shadcn/lint`](https://github.com/shadcn-ui/lint) (an
exact-pinned dependency) so role tokens are the only color vocabulary, and
exempts the vendored shadcn ui files from house style. It is opt-in: omit it
and nothing shadcn-related loads.

```js
...lint.shadcn({ui: '~/components/ui'}), // the LAST entry, after ...lint.prettier
```

| Option            | Type       | Default                                | Description                                                                                                                           |
| ----------------- | ---------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `ui`              | `string`   | `'~/components/ui'`                    | Import alias of the vendored ui folder, written to the root-level `settings.shadcn.ui` (never a rule option).                         |
| `uiFiles`         | `string[]` | `[`${sourceDir}/components/ui/*.tsx`]` plus the registry helpers | Globs of the vendored files: the ui folder plus the helpers `shadcn add` writes outside it (`hooks/use-mobile.ts`, `hooks/use-highlighted-code.ts`, `utils/highlighter.tsx`). Never matches `ui/tests/**`. |
| `restyleOffFiles` | `string[]` | `[]`                                   | Fallback: globs outside ui where `shadcn/no-restyle` is off. Its block always ignores `${sourceDir}/components/ui/**`, so `ui/tests/**` stays covered. |

Blocks it returns:

- `shadcn/settings`: no `files`; registers the plugin and sets `settings.shadcn.ui`.
- `shadcn/rules`: source files. `shadcn/no-raw-colors`, `shadcn/require-static-classes`
  and `shadcn/no-inline-styles` are `error`; `shadcn/no-restyle` is
  `['error', {allow: ['layout']}]`. `shadcn/no-arbitrary-values` is `off`: an
  arbitrary value is allowed where no scale step or token fits (`grid-cols-[auto_1fr]`),
  and `better-tailwindcss/enforce-canonical-classes` (with `rootFontSize: 16`)
  rewrites one that has a scale equivalent (`w-[16px]` to `w-4`). An arbitrary
  color (hex, a CSS color function, a `color:` hint) is an error through
  `better-tailwindcss/no-restricted-classes`, since colors are role tokens.
  `shadcn/no-unknown-classes` is `off` because `better-tailwindcss/no-unknown-classes` (from `betterTailwind`)
  stays the only unknown-class rule. A marker class a library applies, such as
  sonner's `toaster`, is cleared through `betterTailwind({ignore: ['toaster']})`.
  `shadcn/no-raw-colors` also rejects `white` and `black` (`bg-white`,
  `border-white/60`), which do not change with the theme.
- `shadcn/no-raw-color-string`: source files except tests. A raw Tailwind color,
  `white` or `black` is an error in any string, which covers classes
  `shadcn/no-raw-colors` cannot follow, such as `TONES[tone]`. Undeclared tokens
  are not reported there, because ordinary words (`to-do`, `from-email`) read
  as one.
- `shadcn/no-raw-form-control`: source files except tests and stories. A raw
  `button`, `input`, `label`, `select` or `textarea` is an error; use the ui
  folder's control. An `input` with a static type of `hidden`, `file` or `range`
  passes.
- `shadcn/vendored-ui`: the `uiFiles` only. See below.
- `shadcn/restyle-fallback`: only when `restyleOffFiles` is non-empty.

**Ordering.** The vendored-ui block turns off rules owned by plugins the other
GAIA blocks register (prettier, prefer-arrow-functions, perfectionist, unicorn,
better-tailwindcss, and more), so `shadcn()` assumes the full GAIA composition
is spread before it. Spread it last, after `...lint.prettier`, so its
`prettier/prettier: off` wins on vendored files.

### Vendored ui policy

Files in `components/ui/*.tsx`, and the helpers the registry writes outside
that folder, are registry output kept byte-identical to `shadcn add`. The list
of rules off for them covers the full shadcn registry: every rule that fires on
unedited `shadcn add --all` output. Prettier and the house-style rules are off,
so lint never rewrites a vendored file, and so are the correctness-class rules
the shadcn source itself trips, each commented in `src/configs/shadcn.ts` with
the stock file it covers. `jsx-a11y/anchor-has-content` is one of them:
`PaginationLink` passes its anchor content through spread `children`, which the
rule cannot see.

Everything else stays on in vendored ui: `shadcn/no-raw-colors` and
`no-raw-color-string` (with `white` and `black` allowed, since registry files use them),
`react-hooks/rules-of-hooks`, `react-hooks/exhaustive-deps`, and every other
correctness rule. `components/ui/tests/**` is GAIA-authored and stays fully
linted, and so does any hook or util beside the registry helpers. If a later
registry item trips a rule not in the list, extend the block rather than
editing the vendored file.

## `FC` and `FunctionComponent` are banned

Importing `FC` or `FunctionComponent` from `'react'` is an error everywhere,
including test and story files (a core `no-restricted-imports` entry in the
shared path list). Type props inline instead:

```tsx
type ButtonProps = {label: string};

const Button = ({label}: ButtonProps) => <button>{label}</button>;
```

## Ignores factory

`ignores` produces a leading flat-config block that merges your
`.gitignore` plus GAIA defaults. `.gitignore` is picked up automatically
if it exists at the project root; no need to declare it.

`lint.ignores` is dual-shape: spread it directly for the default case
(no call), or call it with options to override.

```js
...lint.ignores,                                    // default: auto .gitignore + GAIA defaults
...lint.ignores({extra: ['coverage/**']}),          // + extra globs
...lint.ignores({gitignore: 'config/.gitignore'}),  // override the path
...lint.ignores({gitignore: false}),                // opt out of the merge
```

| Option     | Type              | Required | Description                                                                                                                                                                  |
| ---------- | ----------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gitignore`| `string \| false` | no       | Path to a `.gitignore` file (relative to `cwd` or absolute). Defaults to `'.gitignore'`. Silently skipped if the resolved path does not exist. Pass `false` to opt out entirely. |
| `extra`    | `string[]`        | no       | Extra ignore globs merged with GAIA defaults.                                                                                                                                |

## GAIA folder conventions baked into `check-file`

The `check-file` rules in `styleHygiene` encode GAIA's folder layout (with
`sourceDir` substituted for the literal `app/` prefix). Every folder and file
name is kebab-case:

```
<sourceDir>/
  components/
    ui/                     flat kebab-case files (button.tsx); tests/ is the only subfolder
    <name>/index.tsx        one folder per component, default export in PascalCase
      tests/                index.stories.tsx, index.test.tsx
      hooks/                use-<name>.ts
      <sub-name>/index.tsx  nested component
  pages/
    <route path>/page.tsx   route page, default export <Name>Page
      tests/                page.stories.tsx, page.test.tsx
      <name>/index.tsx      component used only by this page
  hooks/
    use-<name>.ts           camelCase export (useTheme)
    tests/use-<name>.test.ts
```

- `<sourceDir>/components/**`: kebab-case folders; component files are named
  `index.tsx`, except the flat `components/ui/` files; no component file sits
  directly in `components/`
- `<sourceDir>/pages/**`: kebab-case folders; a `.tsx` file is `page.tsx` or
  `index.tsx`
- `**/hooks/*`: hook files are kebab-case with a `use-` prefix (`use-*.ts`)
- `assets/`, `hooks/`, `state/`, `tests/`, and `utils/` are the reserved
  subfolders of a component or page folder; files in them are kebab-case
- `test/**`: test harness naming

`canonical/filename-match-exported` compares a component or page file's
default export against its kebab-case folder (`theme-switch/index.tsx` exports
`ThemeSwitch`). Outside `components/` and `pages/` it keeps exact matching, so
`i18n.ts` exports `i18n`. It is off for `pages/**/page.tsx`, stories, tests,
routes, and hook files.

For most non-GAIA layouts, passing `sourceDir` to the factory is enough:

```js
const lint = gaiaLint({sourceDir: 'src'});
```

If your project uses a different layout (for example, a non-GAIA project
that names component files in PascalCase, `Button.tsx`, instead of GAIA's
kebab-case folders with `index.tsx`), override the relevant `check-file/*` rules **after** the
`styleHygiene` spread:

```js
const lint = gaiaLint({sourceDir: 'src'});

export default defineConfig([
  ...lint.base,
  ...lint.styleHygiene,
  {
    files: ['src/components/**'],
    rules: {
      'check-file/filename-naming-convention': [
        'error',
        {'src/components/**/*.{ts,tsx}': 'PASCAL_CASE'},
      ],
    },
  },
]);
```

Or disable the GAIA `check-file` block entirely and reapply your own:

```js
{rules: {'check-file/folder-naming-convention': 'off'}}
```

## Versioning policy

This package follows SemVer.

- **Patch.** Plugin version bumps that do not change rule defaults, internal
  refactors, README fixes.
- **Minor.** New rules added, new options exposed on factories, new named
  exports, opt-in changes that do not break existing consumer configs.
- **Major.** Engine swaps (ESLint → Biome), `eslint` major version bumps,
  removal/rename of named exports, default-rule changes that introduce new
  errors in previously-clean code.

## License

MIT
