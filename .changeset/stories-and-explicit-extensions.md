---
"@gaia-harness/lint": patch
---

Stop reporting `sonarjs/no-empty-test-file` on Storybook stories. `guardrails` now applies it to `*.test.*` files only, since a CSF stories file declares no `test()` calls by design, and every stories file failed under 3.3.1.

`testing` replaces `import-x/no-useless-path-segments` with `explicit-extension-imports/no-useless-path-segments`, the same rule minus any report that would strip an explicit file extension. Since import-x 4.20.0 the upstream rule reports `'../index.js'` as `'..'` in a TypeScript project, and its autofix leaves a directory import that NodeNext ESM cannot resolve. An extensionless `'../index'` is still rewritten to `'..'`. A disable comment that names the old rule id in a test file now needs the new id.

`max-lines` also exempts `__tests__/` folders, alongside the existing `test/` exemption: test helpers there are test harness, not shipped code.
