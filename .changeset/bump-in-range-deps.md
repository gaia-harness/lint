---
'@gaia-harness/lint': patch
---

Bump the rule plugins to their latest in-range releases (`@eslint-react/eslint-plugin` 5.30.8, `eslint-plugin-sonarjs` 4.2.3, `eslint-plugin-zod` 5.4.0, `eslint-plugin-perfectionist` 5.14.0, `eslint-plugin-react-you-might-not-need-an-effect` 1.4.0, `eslint-plugin-jest-dom` 5.12.0, `@tanstack/eslint-plugin-query` 5.108.6, `eslint-plugin-react-refresh` 0.5.8, `eslint-config-prettier` 10.1.9, `stylelint-config-standard` 41.1.0) and `eslint-plugin-storybook` to 11.0.2 for Storybook 11. The upstream recommended sets add four rules as errors: `sonarjs/links-identical-texts-different-targets`, `zod/no-duplicate-union-members`, `zod/no-reshape-on-refined-object` and, on stories, `storybook/static-csf-properties`. sonarjs 4.2.3 dropped `sonarjs/no-empty-test-file` from its recommended set; `guardrails` keeps it on for test files, so a test file with no test still fails.
