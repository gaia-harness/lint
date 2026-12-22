---
'@gaia-harness/lint': minor
---

Add rules for conventions GAIA's app template described only in prose. Each one can report code that passed before.

`base` no longer needs `react`. A project without a UI, such as a CLI, can now drop `...lint.react`; before, ESLint refused to load `base` without it. The JSX selectors that `base` set in `no-restricted-syntax` moved to `react`, and four `react-doctor` rules that apply to any TypeScript (`async-parallel`, `js-hoist-intl`, `no-fetch-response-used-without-status-check`, `no-spread-accumulator-in-reduce`) moved from `react` to `guardrails`. A project that spreads both sees no difference. Spread `react` after `base`: both set `no-restricted-syntax`, and the last one wins.

`base` adds a `no-restricted-syntax` selector for `Boolean(value)` (use `!!value`; `filter(Boolean)` passes).

`react` adds selectors for `<Context.Consumer>`, a template literal in `className`, the `React.` namespace in types, `useState<T | null>(null)` (element and ref types are exempt), and a manual `useMemo`, `useCallback` or `memo`. The memo ban assumes React Compiler. Without it, pass the new `reactCompiler: false` option to `gaiaLint`.

`react` also turns on `react-doctor/no-generic-handler-names` as a warning.

`reactRouter` bans `useActionState`, `useOptimistic` and `useFormStatus` in favor of React Router forms, and a `meta` export from a route module.

`i18n` adds `no-literal-ui-attribute`, which reports literal text in `alt`, `aria-label`, `placeholder` and `title`.

`shadcn()` adds `no-raw-form-control`, which reports a raw `button`, `input`, `label`, `select` or `textarea` outside tests, stories and the vendored ui files. An `input` with a static type of `hidden`, `file` or `range` passes.

`no-zod-enum` now also reports `z.nativeEnum`, and `zod/no-native-enum` is off, because its message recommended `z.enum()`, which `no-zod-enum` bans.

Three rules that mostly produced disable comments are relaxed. `sonarjs/no-os-command-from-path` is off. `no-bitwise` is off for TypeScript, which already rejects `|` on booleans. `no-template-curly-in-string` is replaced by `no-forgotten-template`, which reports `${name}` in a quoted string only when `name` is a variable in scope, so shell text passes. Disable comments for the old rules are now reported as unused; `eslint --fix` removes them.
