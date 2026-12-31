---
'@gaia-harness/lint': patch
---

Let Prettier wrap grouped exports. `styleHygiene` no longer puts each name on a separate line, so `eslint --fix` can finish without a circular fix warning.
