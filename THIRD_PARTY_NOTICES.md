# Third-party notices

`dsh-data-quality` bundles third-party code only where noted below. All
TypeScript/JavaScript sources authored in this repository are licensed under
Apache-2.0 (see `LICENSE`).

| Package | Version range | License | Purpose |
|---|---|---|---|
| [zod](https://github.com/colinhacks/zod) | `4.6.6` (runtime dependency) | MIT | Runtime value schema for the `data_quality` storage-domain table; **bundled** into `lib/index.js` |
| [@deepseek-ai/cordis](https://www.npmjs.com/package/@deepseek-ai/cordis) | `^4.0.5 \|\| ~4.2.0-alpha.3` (peer) | See package | Plugin runtime |
| [@deepseek-ai/schemastery](https://www.npmjs.com/package/@deepseek-ai/schemastery) | `^3.18.5-alpha.1 \|\| ~3.20.0-alpha.3` (peer) | See package | Configuration schema |
| `@deepseek-ai/dsh-*` peers | `>=0.1.2-rc.1 <0.2.0 \|\| >=0.1.5-alpha.1 <0.2.0 \|\| >=0.1.6-0 <0.2.0 \|\| >=0.1.7-0 <0.2.0 \|\| >=0.2.0-0 <0.4.0-0 \|\| >=0.2.1-0 <0.4.0-0 \|\| >=0.2.2-0 <0.4.0-0 \|\| >=0.2.3-0 <0.4.0-0 \|\| >=0.3.0-0 <0.4.0-0` (peer) | See packages | Official harness seams (`dsh-error`, `dsh-session`, `dsh-tools`, `dsh-storage`, `dsh-storage-domain`, `dsh-storage-json`, `dsh-util-values`) |
| [react](https://react.dev/) | `^19.3.1` (devDependency) | MIT | Type/runtime baseline for the Web client bundle; **not bundled** — the browser module table supplies `react` at runtime |
| [react-dom](https://react.dev/) | `^19.3.1` (devDependency) | MIT | Test-time static rendering of the Web client cards; **not bundled** |
| [tsdown](https://github.com/rolldown/tsdown) | `^0.23.1` (devDependency) | MIT | Build-time bundling of `lib/index.js` and `lib/client.js` |
| [typescript](https://github.com/microsoft/TypeScript) | `^5.9.3` (devDependency) | Apache-2.0 | Build-time declaration emission (`lib/types/`) and type checks |
| [vitest](https://vitest.dev/) / [@vitest/coverage-v8](https://vitest.dev/) | `^3.2.7` (devDependencies) | MIT | Test runner and coverage |
| [oxlint](https://oxc.rs/) | `0.18.1` (devDependency) | MIT | Lint gate |

At runtime the plugin talks only to the optional host services listed in the
README and `docs/compatibility.md`; it performs no network requests and stores
no credentials. The published tarball contains the bundled host and client
artifacts; devDependencies are used to build and test the repository, not to run
the published plugin.
