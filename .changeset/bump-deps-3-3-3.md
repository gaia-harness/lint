---
'@gaia-harness/lint': patch
---

Bump the rule plugins to their latest releases (`@eslint-react/eslint-plugin` 5.30.9, `@tanstack/eslint-plugin-query` 5.108.7, `eslint-config-prettier` 10.2.0, `eslint-plugin-better-tailwindcss` 4.12.0, `eslint-plugin-jest-dom` 5.12.1, `eslint-plugin-storybook` 11.0.5, `eslint-plugin-zod` 5.5.0) and `stylelint-order` to 9.0.0. No rule is newly enabled and no rule's options change; `eslint-config-prettier` 10.2.0 turns off more formatting rules that Prettier owns. `eslint-plugin-prefer-arrow-functions` stays at 3.10.2, because 4.0.0 requires Node 24 and this package still supports Node 22.
