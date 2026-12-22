---
'@gaia-harness/lint': patch
---

Turn off `react-doctor/js-hoist-intl` in JSX files, in `use-*` files anywhere and in `hooks` folders under `sourceDir` when `reactCompiler` is true, the default. The rule asked for a `useMemo` that the manual memo ban rejects, so a formatter that depends on the user's locale could not pass both. React Compiler already caches such a formatter's result. The rule still reports in other files, which the compiler does not cover, and everywhere with `reactCompiler: false`.

Disable comments for the rule in those files are now reported as unused; `eslint --fix` removes them.
