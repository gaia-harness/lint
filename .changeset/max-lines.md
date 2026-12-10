---
'@gaia-harness/lint': minor
---

`guardrails` limits file size with `max-lines`, as an error, counting lines of code only (blank lines and comments are skipped). `.ts` and `.js` files allow 300 lines and `.tsx` and `.jsx` files allow 400, which is the 300 lines `react-doctor/no-giant-component` allows a component plus room for imports, types and a route's loader and action. The limit covers frontend and backend files anywhere in the project. Test and story files, `.d.ts`, root-level config files, `.playwright/**`, `.storybook/**`, `test/**` and `${sourceDir}/languages/**` are exempt, and `shadcn()` turns it off for the vendored ui files. A project with a file over the limit now fails lint: split the module, or disable the rule for that file with the reason.
