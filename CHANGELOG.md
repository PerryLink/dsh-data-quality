# Changelog

## [0.3.45] - 2027-01-02

- Docs: standardize the 11-language READMEs, market docs, and documentation gate.
- Release: patch version bump.

## [0.3.44] - 2026-12-27

- Compatibility: support DeepSeek Harness `0.4.0-rc.1` and Node `>=24.9.0 <25 || >=26.13.1`.

## [0.3.38] - 2026-12-16

### Fixed

- Cross-platform test portability: the non-dataset workspace-file assertion now compares against the canonical `realpath()` root, so the suite passes under macOS `/private/var` and Windows short temp paths. No runtime behavior change.

## [0.3.37] - 2026-12-16

### Added

- **Table schemas / data contracts.** `data_profile` and `data_verify` accept an inline `schema` or a workspace `schemaPath` (JSON). Schemas declare required/extra columns, semantic types, nullability, uniqueness, numeric bounds, string patterns, and enums; `data_profile` uses the contract for a real accuracy score, while `data_verify` returns per-check evidence and can run schema-only (omitting `rules`). Malformed schemas, conflicting selectors, missing files, and unsafe regexes fail loud with stable codes.
- **Quality gates.** `data_verify` expectations can use `missingRate`, `duplicateRate`, `distinctCount`, `columnCount`, and `schemaConformance` in addition to the original metrics, with `<=`/`>=`/`<`/`>` comparator thresholds. `tolerance` remains equality-only and a threshold mismatch stays a normal `passed: false`.
- **Workspace-aware citation verification.** New `ctx.dataQuality.verifyCitationsIn(workspace, request, options?)` resolves datasets inside the caller's session workspace (with an optional Office `sheet`); the original frozen `verifyCitations` method remains unchanged.
- **Traceable reports.** Report records now carry `workspace`, `sourceSha256`/`sourceBytes`, `schemaSha256`, `schemaVersion`, and a per-provider `sequence`. The report key folds those identities in, so two workspaces with the same relative path and two runs at the same millisecond no longer collide. Titles, list filters (`workspace`/`dataset`/`since`), ordering, pagination, and optional per-kind retention (`maxReportsPerKind`) are available through the service, `data_report`, and `/data-quality`.
- **Portable report artifacts.** `data_report` can render profile, clean, verify, and citations reports as self-contained HTML, either inline (legacy) or atomically written to a workspace `outputPath` and returned as `htmlPath`/`htmlBytes`. New service helpers `renderReportHtml` and `exportReportHtml` implement the same path for other plugins and `/data-quality html`.
- **Profile depth.** Column cards now include numeric `sum`/`stddev`, date ranges/format counts, string length/whitespace summaries, and suspected missing-value sentinels (reported, never silently erased). `timelinessMaxAgeDays` extends the scorecard's timeliness definition beyond future-dated cells.
- **Report comparison.** `compareReports(beforeKey, afterKey)` and `/data-quality diff` compare two profile reports (row/column/schema drift, duplicate-rate drift, scorecard deltas).
- **Input/output formats.** Gzip-compressed `.csv.gz`/`.tsv.gz`/`.json.gz`/`.jsonl.gz` datasets (and gzip text output). `.xls`/`.xlsx`/`.ods` datasets use the optional `ctx.officeKit` bridge (xlsx→csv, optional `sheet`); without the bridge they fail with `OFFICE_UNAVAILABLE`.
- **User and model surfaces.** Optional `/data-quality` command (list/latest/show/html/diff) and bundled `data-quality-workflow` skill, both mounted only when the corresponding host service exists. Optional Web client bundle (`dsh.client`, `exports["./client"]`) with keyed `tool.call.toolview` cards for all four tools, driven by durable `presentationMeta` projections.

### Changed

- **Host alignment.** devDependencies moved to `0.3.0-rc.3`; `dshWorkshop.compatibility.dshVersions` and the compat workflow now cover `0.3.0-rc.3` (plus the `0.2.2-rc.5` floor). README verification stamps were refreshed. `@deepseek-ai/dsh-error` and `@deepseek-ai/dsh-util-values` are declared peers.
- **Workspace resolution** follows `ctx.workingDirectory` (with the immutable session header as fallback), so worktree/forge directory moves read and write the current checkout instead of the original project.
- **Writes** go through the optional `ctx.fs` provider with the session's resolved sandbox policy, dispatch the host's `fs/write-intent` gate before writing, and emit `fs/observed`; without `ctx.fs` the writer uses a local temp-file + rename fallback. `data_clean` supports `ifExists: "fail"|"overwrite"` and reports `replaced`; output/HTML writes are atomic and workspace-confined.
- **Local-only guidance.** All four tool descriptions and the bundled skill now state that paths and writes belong to the local host workspace; remote execution hosts are not supported. Client-card SSR tests cover missing metadata and legacy/partial report metadata; a real read-only sandbox-policy session test confirms `data_clean` writes are refused, and unit tests pin the `fs/write-intent` dispatch.
- **Structured failures.** `DatasetError`, `CleanRuleError`, `VerifyRuleError`, `VerifyExpectationError`, `SchemaError`, and `DataQualityError` extend `HarnessError`; 0.3.0 exposes their stable `name`/`code` through `tool/result.error`. `coerce-type` boolean now produces real booleans, and clean logs count only changed cells.
- **More honest report metadata.** Clean, verify, verify-citations, and clean-diff reports now carry `schemaVersion`; source identity and Office conversion metadata are included in profile/clean/verify/citations reports.
- **Tooling.** Build now emits both `lib/index.js` and the lazy-CJS `lib/client.js`; artifact verification checks both. Tool metadata is marked concurrency-safe where read-only, and the profile/report tools expose compact presentation metadata.

### Fixed

- User-supplied regex rules and schema patterns are bounded (`MAX_REGEX_PATTERN_LENGTH`) and reject nested quantifiers such as `(a+)+$`; a rejected pattern is a rule/schema error, not an unbounded synchronous search.
- Report storage no longer rewrites a report when a new run has the same millisecond and identity; keys include the provider sequence.
- `README`/`SUMMARY`/AGENTS text and package metadata now say four tools (`data_report` included) instead of three.

## [0.3.36] - 2026-12-15

### Fixed

- Security, correctness, documentation, and DSH 0.3.x compatibility fixes from the 2026-12-14 audit; peer dependencies aligned to the 0.3 line.
- Docs: refresh the verified-host row in all five READMEs to `dsh-v0.3.0-rc.1` (2026-12-12). No code/API change.

## [0.3.35] - 2026-12-13

### Changed

- Docs: the five-language README hero is now a **real tool-result-card screenshot** instead of an illustrative banner — `docs/assets/dsh-data-quality-tool-card-2026-12-13.png`, captured with Playwright from the live DeepSeek Harness `dsh-v0.3.0-rc.1` Web UI rendering a fixture session whose tool result is this plugin's genuine `data_profile` output on the shipped `fixtures/dirty-fund-holdings.csv` (10 rows x 6 columns, 1 duplicate row / 10.0%, UTF-8) with the six-dimension DAMA scorecard (completeness 96.7%, uniqueness 90.0%, validity 91.4%, consistency 87.9%, timeliness 100.0%, accuracy undetermined); the same turn really called `data_verify` (not-null / unique / range / enum) and its per-row failure evidence is in the fixture session. `capture.json` and `screenshots.json` record the capture as `real: true` with the session fixture, generation command, selectors, assertions, sha256 and the `input_constructed` basis. README version lines synced to 0.3.35. Generated banner/flow/demo images stay in docs/assets. No code/API change.

## [0.3.34] - 2026-12-13

### Changed

- Image assets are now labelled as **Illustrative mockup** (frames rendered from real command output, not screenshots): README captions/alt text were corrected, and `capture.json`/`screenshots.json` record the illustrative flag. No code/API change.

## [0.3.33] - 2026-12-13

### Changed

- README language filenames switched from `README.<lang>.md` to `README-<lang>.md` so the npm package page selects `README.md` (npm takes the alphabetically last `README*` file). Five-language switch links, `package.json#files`, and packaging checks were updated accordingly. No code/API change.

## [0.3.32] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-rc.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.3.31] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-alpha.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-alpha.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

### Tooling

- **One declared host corridor, one version source.** `engines.dsh` is now the single range `>=0.2.2-0 <0.3.0` (the appended `>=0.2.3-0 <0.3.0-0` arm is gone), `engines.node` matches the 0.2.3-alpha.4 host floor (`^24.22.3 || >=26.13.1`), and `dsh.manifestVersion` is declared as `1`. `src/version.ts` now reports the package version (`0.3.30`) instead of the stale `0.3.22`; `scripts/check-version-sync.mjs` (`pnpm run check:version`, wired into `pnpm run check`) fails when the five READMEs, `src/version.ts`, or `dshWorkshop.compatibility.dshVersions` drift from `package.json`, and `scripts/check-published.mjs` (`pnpm run check:published`, advisory) compares the repository version with the npm `latest` tag. The compat workflow probes `0.2.2-rc.5` (npm latest) and `0.2.3-alpha.4` (npm alpha) with Node 24. `peerDependencies` ranges are left as-is; the host reads `engines.dsh` alone.

### Fixed

- **CSV formula injection (CWE-1236).** `data_clean` output no longer emits spreadsheet-evaluable text unchanged: string cells (and header names) starting with `=`, `+`, `-`, `@`, tab, CR, or LF get a leading `'`. Plain numbers, booleans, and numeric text such as `-1.5` are unchanged, and the behaviour is documented in the five READMEs.
- **GBK/GB18030 input is transcoded instead of silently corrupted.** Dataset bytes are decoded as strict UTF-8 first, then with a fatal GBK/GB18030 decoder; a successful GBK read reports `encoding.sourceEncoding: "gbk"`. Bytes that decode as neither now fail with `code: "encoding"` instead of being rewritten as U+FFFD, and a Node.js build without full ICU says so explicitly.
- **Symbolic links can no longer escape the workspace.** `resolveWorkspacePathReal` re-checks the root and target through `realpath` (resolving the deepest existing ancestor for not-yet-created output paths); the tools and `verifyCitations` use it for reads and writes.
- **Unterminated quoted fields now fail loud.** `parseDelimited` raises a `malformed` error at end of file instead of silently merging fields.

## [0.3.26] - 2026-11-05

### Changed

- **Host 0.2.2 line support.** devDependencies move from 0.2.1-rc.2 to 0.2.2-rc.1, cordis to 4.1.0 / include 1.1.0 / loader 1.1.0, and schemastery to ~3.19.0 so a single copy resolves against `@deepseek-ai/dsh-llm` 0.2.2. `engines.dsh` appends `>=0.2.2-0 <0.3.0` (append-only) and `engines.node` becomes `^22.19.0 || >=24.9.0`.

### Fixed

- **Tool dispatch tests use the 0.2.2 batch executor.** `ctx.tools.execute()` now takes `{ calls, signal }` and returns `{ results }`; the native executor is mounted in the test harness and listed in the loader composition rows because raw batch execution moved behind a pluggable executor in 0.2.2.
- **Loader composition surfaces row failures again.** cordis 4.1.0 settles a failed row on its fiber instead of rejecting `loader.await()`; the runner awaits every row fiber so a broken row fails loud.
- Add `@deepseek-ai/dsh-package-manifest`: `@deepseek-ai/dsh-llm` 0.2.2's published types import it but its manifest does not declare it.

## [0.3.24] - 2026-10-24

### Fixed

- **Ignore dependabot's `zod` bump until the host packages move past 4.4.3.** The npm-minor-patch group pulled `zod@4.6.7` alongside the host's `4.4.3`; the duplicated `ZodType` identity breaks `tsc`.

## [0.3.23] - 2026-10-18

### Changed

- Move `tsdown`/`typescript` (and `@types/react` where present) from runtime dependencies to devDependencies. Git installs still build: pnpm installs devDependencies for a git dependency and runs `prepare`; npm tarballs ship the built `lib/`. The runtime tree no longer carries the build chain.

## [0.3.22] - 2026-10-18

### Changed

- **`data_report` kind listings return envelopes by default.** The tool now returns `key/kind/at/dataset` only unless `includeReports: true`; a `key` lookup still returns the full report. This keeps a 96-row listing from dumping every report body into the model context.

## [0.3.21] - 2026-10-18

### Changed

- Add a 1280×720 hero and a 960×540, 4-second terminal GIF rendered from the test run; `screenshots.json` is an object array and `capture.json` records the command.

## [0.3.20] - 2026-10-18

### Changed

- Compatibility: `engines.dsh` -> `>=0.2.1-0 <0.3.0`; devDependencies to `0.2.1-rc.2`; add `@deepseek-ai/dsh-working-directory`; pin `zod` to `4.4.3` so the published peer tree has one zod copy.

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.19] - 2026-10-10

### Changed

- The README now carries the terminal demo and an animated version of it: the same
  real run, shown assembling line by line. The static image stays as the primary
  one, because a crawler or an assistant can read a PNG and cannot read a GIF.

  Both frames are that plugin's own output — the card is generated by running its
  code over its own fixture, not drawn by hand.


## [0.3.18] - 2026-10-05

### Changed

- Correct the release date in the previous section, which was stamped with the literal string `undefined` by the release stamper. No content or behaviour change; the version is bumped only because npm will not republish an existing version.


## [Unreleased]

## [0.3.43] - 2026-12-24

- Compatibility: align with DeepSeek Harness 0.4.0-alpha.1 (`dsh-v0.4.0-alpha.1`); refresh devDependencies/toolchain pins, append-only peer/engines clauses, and the five-language README verification stamps.

## [0.3.42] - 2026-12-23

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.3.41] - 2026-12-21

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.3.40] - 2026-12-20

- Add v2 modules, tests and main-entry wiring.


## [0.3.39] - 2026-12-18

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.4 and refresh the README verification stamps; devDependencies/toolchain pins are aligned to 0.3.0-rc.4 (engines.dsh/peers only append >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.4 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.3.30] - 2026-11-22

### Changed

- Marketplace display metadata: icon, localized title/description, author.

## [0.3.29] - 2026-11-22

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.1 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.3.28] - 2026-11-18

## [0.3.17] - 2026-10-04

Release notes were not recorded; this section is retained to keep the version history continuous.

## [0.3.16] - 2026-10-04


### Changed

- Host pins move to `0.2.1-alpha.1`; re-verified against that host line. Every `@deepseek-ai/dsh-*` dev/test dependency now pins `0.2.1-alpha.1`, the `dshWorkshop.compatibility.dshVersions` timeline appends `0.2.1-alpha.1`, and the compatibility baseline in every README records the `dsh-v0.2.1-alpha.1` host. The declared host ranges (`engines.dsh` and the `peerDependencies` union) gain the `|| >=0.2.0-0 <0.3.0 || >=0.2.1-0 <0.3.0` clauses: the previous upper bound was `<0.2.0`, which under semver rejects every 0.2.x host, so the probe host itself was not installable. Nothing was narrowed — the `0.1.x` clauses are unchanged, in place and in order.

## [0.3.15] - 2026-09-25

### Changed

- Host pins move to `0.1.7-rc.2`; re-verified against that host line. Every `@deepseek-ai/dsh-*` dev/test dependency now pins `0.1.7-rc.2`, the `dshWorkshop.compatibility.dshVersions` timeline appends `0.1.7-rc.2`, and the compatibility baseline in every README records the `dsh-v0.1.7-rc.2` host. The declared host ranges (`engines.dsh` and the `peerDependencies` union) are deliberately **unchanged** — they already admit `0.1.7-rc.2`, and a range is what the manifest accepts, not what has been tested.

## [0.3.14] - 2026-09-24
### Changed

- Move the `@deepseek-ai/dsh-*` host pins to the published `0.1.7-rc.1` line and re-verify this plugin against that host line.
- `dshWorkshop.compatibility.dshVersions` records `0.1.7-rc.1`; the five-language README compatibility rows name `dsh-v0.1.7-rc.1`.

## [0.3.13] - 2026-09-23

### Added

- `typecheck:checkout` (`tsc -p tsconfig.checkout.json --noEmit`) compiles the same `src` + `test` + `vitest.config.ts` program as `typecheck`, with the 13 `@deepseek-ai/*` packages this repo imports mapped to the local harness checkout's built type faces instead of the installed published ones. Every `@deepseek-ai/*` specifier under `src/` and `test/` was enumerated first and every mapped path verified to exist on disk. The repo previously had no checkout ruler, so nothing compiled against the checkout. It complements, not replaces, `typecheck` (installed published faces) and `typecheck:ci` (published faces, `skipLibCheck` off). Two failures the ruler surfaced were ruler-construction bugs rather than repo defects and were fixed without touching `src/` or any test. `AGENTS.md`'s checks chain and ruler note now name all three rulers.

### Changed

- Move the verified baseline to the published `0.1.7-alpha.2` line: all ten `@deepseek-ai/dsh-*` dev/test pins move from `0.1.5-rc.2` to `0.1.7-alpha.2`, `@deepseek-ai/cordis` to `^4.0.4` and `@deepseek-ai/schemastery` to `^3.18.4`. The schemastery caret also converges the tree on the single `3.18.4` copy the harness packages resolve, so the repo's copy can no longer fall behind the host's. The `@deepseek-ai/cordis` peer stays `^4.0.2`, which already admits `4.0.4`.
- Every declared host range gains `|| >=0.1.7-0 <0.2.0`: the five `@deepseek-ai/dsh-*` peer bands now read `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0 || >=0.1.6-0 <0.2.0 || >=0.1.7-0 <0.2.0`. This is a correctness fix, not a tightening: under npm semver's prerelease rule a comparator set whose only prerelease comparators sit on earlier `[major, minor, patch]` tuples cannot admit a later alpha, so the three-clause band excluded the very host line this release targets. No existing segment moved and nothing was narrowed.
- `dshWorkshop.compatibility.dshVersions` records `0.1.7-alpha.2`; the five-language README compatibility rows name `dsh-v0.1.7-alpha.2` and quote the four-clause band; the `compat.yml` profile smoke installs the `0.1.7-alpha.2` CLI and bundle.

### Fixed

- `THIRD_PARTY_NOTICES.md` stated a peer surface from several lines back — `@deepseek-ai/dsh-*` at `0.1.1-rc.2`, `@deepseek-ai/cordis` `^4.0.1` and `@deepseek-ai/schemastery` `^3.18.0`. The table now matches what `package.json` actually declares: the four-clause `@deepseek-ai/dsh-*` band, `^4.0.2` and `^3.18.2`.

## [0.3.12] - 2026-09-19

### Added

- `pnpm run check:lockfile` (`scripts/check-lockfile-drift.mjs`) fails fast when `package.json` and `pnpm-lock.yaml` disagree; the probe is read-only and the documented checks chain runs it alongside the other gates.

### Changed

- The release workflow now publishes through **npm trusted publishing** (OIDC) instead of the long-lived `NPM_TOKEN` secret: `setup-node` no longer sets `registry-url` (its empty `_authToken` line made the registry answer 404 on PUT), npm is upgraded to >= 11.5.1 before publishing, and the "NPM_TOKEN is not set -> skip" guard is gone so a missing publisher cannot turn a release into a silent no-op.
## [0.3.11] - 2026-09-18

### Fixed

- Hold the four tool registrations (`data_profile` / `data_clean` / `data_verify` / `data_report`) in one effect whose disposer unregisters them in reverse order, and release a storage domain that finishes opening after the plugin fiber was already disposed. An unmount during `apply` can no longer lose the registrations (the previous shape registered them outside any effect, so an interrupt left nothing to roll back) nor leak the freshly opened domain handle. No user-visible behavior change.

### Docs

- Refresh the append-gate contract in `src/events.ts` for the 0.1.6-alpha.2 line: `Session.append<T>(type, data, ...opts)` takes a third argument only for surface-eligible event types, and that argument is a `SurfaceIntent`, never an `ignorable` envelope — a non-surface `data-quality/*` type has no third parameter at all, so the gate still skips and the storage-domain report stays the durable copy.

## [0.3.10] - 2026-09-12

### Changed

- Rename the four translated READMEs to `README-<lang>.md`. npm selects the package-page readme as the first markdown file matching its `{README,README.*}` glob (`@npmcli/package-json`, publish path), and that glob order puts `README.<lang>.md` ahead of `README.md` — so npm was serving the Simplified-Chinese file for this package too (measured on 15/15 sampled packages of the family). The new names sit outside the glob, so the English source is served again. No content changed apart from the language-switcher link each translation holds to its siblings, and the repo readme gate still passes. Takes effect with the next release; an already-published version cannot gain a corrected readme retroactively.
- Pin the `@deepseek-ai/dsh-*` dev/test dependencies to the published `0.1.5-rc.2` line and record `0.1.5-rc.2` in `dshWorkshop.compatibility.dshVersions`; the monthly Compat workflow now runs against `0.1.5-rc.2`. The peer range `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0` is unchanged, so no supported host line is dropped.

### Fixed

- The release workflow claimed provenance but never passed the flag: it runs `npm publish --access public`, and npm only attests a token-based publish when `--provenance` is given explicitly. The publish step is now `npm publish --access public --provenance`, matching the rest of the family. Takes effect from the next release; an already-published version cannot gain attestations retroactively.

## [0.3.9] - 2026-09-10

### Changed

- Pin the `@deepseek-ai/dsh-*` dev/test dependencies to the published `0.1.5-rc.1` line and record `0.1.5-rc.1` in `dshWorkshop.compatibility.dshVersions`; the monthly Compat workflow now runs against `0.1.5-rc.1`. The peer range `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0` is unchanged, so no supported host line is dropped.

### Docs

- Refresh the five-language README compatibility baseline to `dsh-v0.1.5-rc.1` (verified 2026-09-10).

## [0.3.8] - 2026-09-09

### Changed

- Align the `@deepseek-ai/dsh-*` peer ranges to `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0` and pin the dev/test dependencies to the published `0.1.5-alpha.1` line: adaptation to DeepSeek Harness `dsh-v0.1.5-alpha.1` (session format V3, `ctx.agent` removal, `Inbox` type-only interface); runtime behavior is unchanged for every supported host line.
- Record `0.1.5-alpha.1` in `dshWorkshop.compatibility.dshVersions`.

### Docs

- Refresh the five-language README compatibility baseline to `dsh-v0.1.5-alpha.1` (verified 2026-09-09).

## [0.3.7] - 2026-09-07

### Fixed

- Align the `@deepseek-ai/dsh-*` peer ranges to `>=0.1.2-rc.1 <0.2.0`: the older `>=0.1.0-rc.8 <0.2.0` band resolved to only the `0.1.0-rc.8` prerelease under registry-driven resolution and broke fresh tarball installs; no behavior change.

### Docs

- Refresh the five-language README support-version wording: the verified GitHub tag `dsh-v0.1.3-alpha.1` now leads the compatibility claim, while npm `0.1.2-rc.1` stays the published dependency-pin line (peers `>=0.1.2-rc.1 <0.2.0`); no behavior change.


## [0.3.6] - 2026-09-04

### Fixed

- Remove the `storage` / `storage-json` / `storage-domain` rows from the bundle patch: the shipped profiles compose that stack through `dsh-base`, so the inserted rows collided with the same ids and made the profile refuse to boot (`duplicate loader entry id: storage`). The patch now mounts only the plugin row; bare profiles compose the storage stack themselves.

## [0.3.5] - 2026-09-04

### Changed

- Align the devDependency pins to the published dsh `0.1.2-rc.1` line, bump the `dshWorkshop` compatibility list and the compat CI harness probes, and refresh the adaptive-event facts (rc.1 re-adopts the `ignorable` envelope, but `Session.append` still cannot stamp it — the gate still skips); no behavior change.

## [0.3.4] - 2026-09-02

### Docs

- Sync the five-language READMEs to the 0.1.2-alpha.5 facts; no behavior change.

## [0.3.3] - 2026-09-02

### Changed

- Align the devDependency pins to the published dsh 0.1.2-alpha.5 line and re-verify the adaptation claims; no behavior change.

## [0.3.2] - 2026-09-01

### Changed

- Align devDeps pins to the published dsh 0.1.2-alpha.2 line (0.1.1-rc.2 -> 0.1.2-alpha.2); no behavior change to envelope/gating semantics.
- Align devDeps pins to the published dsh 0.1.2-alpha.3 line (0.1.2-alpha.2 -> 0.1.2-alpha.3), widen the `dsh-storage-json` peer to `>=0.1.0-rc.8 <0.2.0`, and align `cordis`/`schemastery` to `^4.0.2`/`^3.18.2`. The adaptive event gate keeps failing safe on `0.1.2-alpha.3` (`Session.append` still cannot stamp the `ignorable` marker); the five-language READMEs record the alpha.3 fact.

## [0.3.1] - 2026-08-30

### Fixed

- Tests and the loader runner no longer import the `CallId` brand from `@deepseek-ai/dsh-llm` (renamed to `ToolCallId` on host master): the call-id brand is now derived from the `dsh-tools` execution contract, staying green on both the published rc line and the 0.1.2-alpha.1 checkout.
- The adaptive-append comments now state the 0.1.2-alpha.1 reality (the `ignorable` envelope was removed, so the probe fails safe and the append is skipped). Behavior unchanged.

## [0.3.0] - 2026-08-26

### Added

- **Self-contained offline HTML report.** `data_report` gains `format: html` (with `key`): a profile or clean report renders as a single `.html` file with inlined CSS/JS, no external requests (no CDN, `<link>`, or `<script src>`), the DAMA six-dimension scorecard, the per-column profile summary table, and the per-rule cleaning summary table. Dataset values are HTML-escaped before reaching the markup.
- **Versioned report schema.** The profile report now carries `schemaVersion` (a new `REPORT_SCHEMA_VERSION = 1`), declared in the profile report's JSON schema so future consumers can detect an incompatible persisted record instead of misreading it.

## [0.2.0] - 2026-08-23

### Added

- DAMA six-dimension quality scorecard in `data_profile`: completeness, uniqueness, validity, consistency, timeliness, and accuracy (limited declared-schema definition; accuracy is reported undetermined without a declared schema rather than fabricated). The scorecard flows through the profile report, the persisted storage-domain record, and the tool result.
- Full-row sha256 content-hash duplicate detection in `data_profile`, reporting the duplicate rate plus a bounded sample of 0-based duplicate row indexes (capped by `evidenceRowLimit`).
- Pre-delivery contract validation summary on `data_clean` (dedupe before/after row comparison, uniqueness regression, non-null and type regressions) plus a persisted clean before/after profile diff report under the new `clean-diff` storage record kind.
- `data_report` tool plus `ctx.dataQuality.getReport`/`listReports` query methods to read persisted reports back by `reportKey` (path-safe validation, missing records fail loud) or by `kind`, ordered chronologically.
- `data_clean` `dryRun` parameter: no file written and no report persisted, returning the per-column cleaning plan (in `contract.columnDecisions`) plus the expected `contract`/`diffPreview`.
- Numeric distribution `count`/`distinct` fields on numeric column profiles.
- Config `scorecardWeights` (six per-dimension weights, non-negative, equal by default) driving a `weightedOverall` scorecard total.
- Per-column decision trace in the clean contract (`columnDecisions`: strategy + affected rows), persisted with the clean report.
- File-encoding reporting in `data_profile` (`encoding`: UTF-8 BOM presence and validity; invalid UTF-8 is reported, not fatal).
- Built-in industry profile presets (`retail`, `saas`, `fund`, `real-estate`, `e-commerce`, `healthcare`, `logistics`, `manufacturing`, `energy`) via the `data_profile` `industryPreset` parameter, feeding the scorecard `accuracy` dimension; unknown ids fail loud.
- Metric reconciliation on `data_verify`: optional `expectations` (rowCount/columnSum/columnMean/uniqueCount/nullCount, each with `column`, `expected`, optional relative `tolerance`) reconcile deterministic computed values; a mismatch is a normal `passed: false` verdict with actual/expected/tolerance detail, while invalid metrics, columns, and out-of-range tolerances fail loud. Results flow into the verify report and its persisted record.

### Deviations

Documented, deliberate non-goals for this repository (recorded rather than silently omitted):

- **Native xlsx** — a real Excel parser needs a new dependency (or a sidecar); this repo keeps a zero-dependency parsing contract, so CSV/TSV/JSON/JSONL are the supported dataset formats, now with UTF-8/BOM encoding detection.
- **SQL / DuckDB access** — database drivers are out of scope for the zero-dependency, in-process TypeScript seam; tabular datasets are files.
- **`qsv` as an alternative parser** — an external binary violates the no-external-processes contract.
- **Slot client report panel** — a browser report panel needs a client half and bundle changes; the consumption path is covered by the `data_report` tool plus storage-domain persistence instead.
- **Computer-use fallback collection** — macOS-only and brittle; the regular filesystem capability already covers the supported collection path.

## [0.1.3] - 2026-08-23

### Changed

- Persist the bounded clean `preview` in the durable `clean` report so the model-visible canonical result is fully reconstructable from its `reportKey` (model-visible ⟺ logged).

## [0.1.2] - 2026-08-22

### Changed

- Bumped the `@deepseek-ai/dsh-*` dev dependencies to the 0.1.1-rc.2 release line (peers stay `>=0.1.0-rc.8 <0.2.0`; no rc.2-only API is used) and re-verified the full gate against the published 0.1.1-rc.2 types. Compatibility metadata (`dshWorkshop.compatibility.dshVersions`) now advertises `0.1.1-rc.2`, and the CI compat workflow pins the `dsh`/`dsh-base`/`dsh-headless` installs to 0.1.1-rc.2. Session-event behavior is unchanged: 0.1.1-rc.2 still exposes no plugin event-registration surface and no `ignorable` append option, so the adaptive gate keeps skipping the append and the storage-domain report stays the durable record.

## [0.1.1] - 2026-08-21

### Changed

- Bumped the `@deepseek-ai/dsh-*` peer and dev dependencies to the 0.1.0-rc.8 release line (peers now `>=0.1.0-rc.8 <0.2.0`) and re-verified the full gate against the published rc.8 types. Session-event behavior is unchanged: rc.8 still exposes no plugin event-registration surface and no `ignorable` append option, so the adaptive gate keeps skipping the append and the storage-domain report stays the durable record.

## [0.1.0] - 2026-08-19

### Added

- The `ctx.dataQuality` capability seam (Service Definition / local deterministic Provider / tool Consumers) with the frozen cross-plugin `verifyCitations(request)` contract for document-number ↔ dataset checks (verified / mismatch / not-found / unverifiable, relative-tolerance numeric comparison).
- `data_profile` tool: deterministic dataset profiling (row/column counts, inferred types, missing rates, unique counts, numeric distributions, IQR outliers, mixed-type notes, duplicate-row counts) over workspace CSV/TSV/JSON/JSONL, with optional systematic sampling.
- `data_clean` tool: ordered declarative cleaning rules (`dedupe`, `fill-missing`, `coerce-type`, `normalize-unit`, `trim`, `map-values`) with a per-rule audit log; the source file is never overwritten and cleaned output writes only inside the workspace.
- `data_verify` tool: declarative verification rules (`not-null`, `unique`, `range`, `regex`, `enum`, `cross-column`, `freshness`) with capped failing-row evidence; overall failure is a normal `passed: false` result, never a tool error.
- Durable report persistence to the `data_quality` storage domain (keyed by run timestamp + dataset fingerprint), adaptive `data-quality/profile|clean|verify` session events on hosts that can carry them safely, fail-loud Schemastery config, and workspace-confined path resolution (escape + extension + size + row guards).
