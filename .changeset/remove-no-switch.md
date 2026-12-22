---
'@gaia-harness/lint': minor
---

Remove the custom `no-switch` rule from `guardrails`: `switch` statements are now allowed. The plugin is gone, so delete any `eslint-disable` comment that names `no-switch/no-switch` and any config entry that sets it to `error` or `warn`, since ESLint reports both as errors. An entry that sets it to `off` is harmless and can be deleted.

`base` turns on `@typescript-eslint/switch-exhaustiveness-check` as an error for `.ts` and `.tsx` files. A `switch` over a union must name every member, and a `default` does not stand in for a missing one, so adding a member to a union reports every `switch` that has to handle it. A `switch` over an open type such as `string` must have a `default`. This replaces `default-case`, which is now off for TypeScript files and stays on for JavaScript.

Bump the rule plugins to their latest releases (`@tanstack/eslint-plugin-query` 5.108.9, `eslint-plugin-jest-dom` 5.12.4, `eslint-plugin-playwright` 2.12.3, `eslint-plugin-storybook` 11.0.7, `eslint-plugin-zod` 5.6.2). The bumps enable no new rule and change no rule's options.
