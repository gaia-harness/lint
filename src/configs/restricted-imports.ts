/**
 * Shared `no-restricted-imports` path bans.
 *
 * Referenced by BOTH the global base config and the testing config. ESLint
 * flat config replaces a rule's options WHOLESALE across config objects (it
 * does not merge them), so a later block that re-declares
 * `no-restricted-imports` — testing.ts scopes one to test/story files — would
 * otherwise DROP these bans on the files it matches. Both call sites spread
 * this same const so the ban holds everywhere and stays DRY.
 *
 * Uses `paths` (exact specifier match), not `patterns` (glob match): only the
 * bare `@conform-to/zod` specifier is banned, while the distinct
 * `@conform-to/zod/v4` specifier stays allowed. A `patterns` entry keyed on
 * `@conform-to/zod` would wrongly also catch the `/v4` subpath.
 *
 * The `react` entry bans only the `FC` and `FunctionComponent` names
 * (`importNames`); every other `react` import stays allowed. The core rule
 * reports type-only specifiers, so `import type {FC}` is caught too.
 */
export const RESTRICTED_IMPORT_PATHS = [
  {
    importNames: ['FC', 'FunctionComponent'],
    message:
      "Do not import FC or FunctionComponent from 'react'. Type the props inline: `type ButtonProps = {...}; const Button = ({...}: ButtonProps) => ...`.",
    name: 'react',
  },
  {
    message:
      "Import from '@conform-to/zod/v4'. The bare '@conform-to/zod' specifier targets Zod v3 and throws at runtime, uncaught by typecheck, lint, and build.",
    name: '@conform-to/zod',
  },
];

/**
 * React 19 form hooks, banned in the `reactRouter` group only: React Router
 * owns form state there. Its block spreads `RESTRICTED_IMPORT_PATHS` beside
 * these. `testing` sets the rule again afterwards, so test and story files
 * keep the shared bans but not these.
 */
export const REACT_ROUTER_RESTRICTED_IMPORT_PATHS = [
  {
    importNames: ['useActionState', 'useOptimistic'],
    message:
      'Use React Router forms: `useActionData` or `fetcher.data` for the result, `fetcher.formData` for optimistic UI.',
    name: 'react',
  },
  {
    importNames: ['useFormStatus'],
    message:
      'Use React Router forms: `useNavigation().state` or `fetcher.state` for pending UI.',
    name: 'react-dom',
  },
];
