---
'@gaia-harness/lint': patch
---

Report two kinds of raw color the `shadcn` group missed.

- `shadcn/no-raw-colors` now rejects `white` and `black` (`bg-white`, `border-white/60`). They do not change with the theme, so they break dark mode the way `bg-gray-100` does. Vendored ui files may still use them.
- New rule `no-raw-color-string/no-raw-color-string` reports a raw Tailwind color, `white` or `black` in strings `shadcn/no-raw-colors` cannot follow, such as an object of classes looked up by a prop (`TONES[tone]`). It is on for source files except tests.
