# @gaia-harness/lint

## Dependency updates ride every release

Any change that will lead to a new release also updates the outdated dependencies, so they ship in the same release.

1. Before opening the release PR, run `pnpm outdated` and bump every package it lists with `pnpm up --latest <packages>`, except the held ones below.
2. A package younger than the 3-day `minimumReleaseAge` in `pnpm-workspace.yaml` will not install: leave it for the next release.
3. Read the changelog of every major bump. A bump whose `engines.node` drops a Node line that `package.json` `engines` still supports stays on its current major until this package drops that line.
4. Diff the effective composed config (`eslint --print-config` with `examples/consumer-eslint.config.mjs`) before and after the bump: upstream recommended sets can add or drop rules. Turn back on any rule this package relies on that a bump dropped, and list every newly enabled rule in the changeset.
5. The release level is the maintainer's call, not the size of the bump: a dependency-only release is a patch.

Held until the maintainer takes them on, never part of a routine bump: `eslint` (with `@eslint/js`), `typescript`, `eslint-plugin-unicorn`.
