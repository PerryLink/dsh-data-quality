# AGENTS.md

Standalone DeepSeek Harness plugin repository (`dsh-data-quality`). Development follows the dsh-plugin-guide skill and the official plugin contract; this file records repo-local decisions.

## Layout

- `src/index.ts` — function-plugin contract (`name`/`inject`/`Config`/`apply`; NO default export). Injects `tools` and `storageDomain`. Async `apply`: resolves config, opens the `data_quality` domain, constructs the service (publishes `ctx.dataQuality`), registers the four tools (`data_profile`, `data_clean`, `data_verify`, `data_report`), conditionally mounts `/data-quality` via `ctx.inject(['commands'])` and the `data-quality-workflow` skill via `ctx.inject(['skills'])`, and closes the domain from one `ctx.effect` disposer. `workingDirectory`, `fs`, `sandboxPolicy`, and `officeKit` are looked up lazily and are optional.
- `src/service.ts` — the Service Definition: the frozen cross-plugin `CitationCheckRequest`/`CitationCheckResult` contract (byte-stable; change only with an ecosystem migration), the workspace-aware `verifyCitationsIn`, report listing/HTML/export/comparison types, the abstract `DataQualityService`, and the `Context` declaration merge.
- `src/provider-local.ts` — the local deterministic Provider: orchestrates loading, engines, persistence, and the adaptive session events. Uses TypeScript `private` (never ECMA `#` fields — cordis proxies service access and `#` fields throw on the proxy receiver).
- `src/dataset.ts` — workspace-confined path resolution, size/row guards, hand-rolled CSV/TSV/JSON/JSONL parsers, gzip wrappers, deterministic systematic sampling, strict scalar parsers, source identity, and the Office/unsupported-format seam. Cells are `JsonValue`.
- `src/profile.ts` / `src/clean.ts` / `src/verify.ts` — the pure engines. No I/O, no clock, no RNG; timestamps and the freshness clock are injected.
- `src/schema.ts` / `src/regex.ts` / `src/presets.ts` — typed table-schema parsing, digesting, and self-contained evaluation; bounded user-regex compilation; industry schema presets.
- `src/compare.ts` / `src/scorecard.ts` / `src/report-html.ts` / `src/presentation.ts` — profile/report comparison, DAMA scorecard, self-contained HTML renderers (profile/clean/verify/citations), and the compact `tool/result.meta` projections used by the Web cards.
- `src/office.ts` — optional `ctx.officeKit` bridge for xlsx/xls/ods→csv conversion.
- `src/formats.ts` / `src/errors.ts` — extension/format helpers and the stable `DataQualityError` code vocabulary.
- `src/config.ts` — Schemastery schema + explicit `resolveConfig` (no hidden `?? default` in run paths). Numeric bounds fail loud at mount.
- `src/store.ts` — the `data_quality` storage-domain declaration (zod record schema) and the deterministic report-key format (now folding workspace/source/sequence identity; legacy keys still parse).
- `src/events.ts` — the `data-quality/*` `SessionEventMap` merge plus the adaptive append gate.
- `src/present.ts` — display truncation for tool-facing row payloads (safety invariant, not a tunable).
- `src/tools/*.ts` — the four `defineTool` Consumers; all computation goes through the service layer. `workspaceOf(exec, ctx)` prefers `ctx.workingDirectory.get(session)` and falls back to the immutable session header cwd.
- `src/workspace-output.ts` — atomic local/`ctx.fs` writes with sandbox-policy, `fs/write-intent` dispatch, `fs/observed` emission, and `ifExists` handling.
- `src/commands.ts` / `src/skills.ts` — optional `/data-quality` command and bundled workflow skill.
- `src/client/index.js` — optional Web client: locale namespace plus four keyed `tool.call.toolview` cards; built by `tsdown.client.config.ts` into lazy-CJS `lib/client.js`.
- `scripts/` — `prepare.mjs` (host + declaration + client build), `fix-dts.mjs`, `verify-self-contained.mjs`, `verify-artifacts.mjs` (checks both bundles and greps for leftover `.ts` imports), `check-readme-sync.mjs` (five-language gate), `check-version-sync.mjs`, `loader-runner.mjs` (real Loader composition + keyless chain), `release.mjs`, `changelog-section.mjs`.
- `test/` — vitest; REAL `Context`/`SessionStore`/`Session`/`SystemPrompt`/`ToolRuntime`, real fs/working-directory/commands/skills services, and the REAL storage seam (dsh-storage + dsh-storage-json + dsh-storage-domain) from the 0.3.0-rc.3 peers. Engine specs are pure; small stand-ins cover the optional OfficeKit bridge and the local writer fallback. Client registration and SSR card rendering include missing/legacy-metadata fallback tests.
- `fixtures/` — small dirty datasets for the loader-runner smoke.

## Hard rules applied here

- **Deterministic computation.** Same input, same output; floats never compare with raw `===` (relative tolerance); the only clock is injected (`now` for reports and `freshness` defaults).
- **Session events are adaptive.** On `0.3.0-rc.3` external plugins still cannot register a new session-event vocabulary or put a safe `ignorable` marker on unknown events, so appending `data-quality/*` would make the persistence coordinator refuse the log on restore. `src/events.ts` appends only when the host knows the vocabulary or supports the `ignorable` append flag (source probe, fails safe); the storage-domain report is always the durable copy.
- **Path confinement.** Dataset/output paths resolve inside the session workspace; both sides go through `path.resolve` before the containment check (Windows slash trap), and local reads/writes are re-checked through `realpath`.
- **Optional host services.** `workingDirectory`, `fs`, `sandboxPolicy`, `officeKit`, `commands`, and `skills` are optional lookups; missing services degrade explicitly (local cwd, local atomic writer, Office unavailable, no command/skill). The plugin must keep working in a host-only composition with just `tools` and `storageDomain`.
- **Local execution only.** Remote execution-host support is not implemented; do not claim it in docs or tests.
- **Fail loud.** Misconfiguration, malformed files, unknown columns, invalid rules, oversized inputs, and path escapes all throw actionable errors; a failing `data_verify` verdict is a normal `passed: false` result, never a tool error.
- **No tunables hardcoded.** Every knob is a validated `Config` field with a default in `src/config.ts`, an inline comment in `cordis.patch.yml`, and a row in the five-language README configuration table. `MAX_CELL_TEXT` is a documented display-safety invariant, not a tunable.
- **This plugin registers no waterfall listeners.** If one is ever added, allow/passthrough MUST call `next()`.

## Checks

`pnpm run typecheck && pnpm run typecheck:ci && pnpm run typecheck:checkout && pnpm test && pnpm run build && pnpm run verify:self-contained && pnpm run verify:artifacts && node scripts/check-readme-sync.mjs && pnpm run check:lockfile && pnpm pack`

- `typecheck` resolves `@deepseek-ai/*` through the installed 0.3.0-rc.3 peers; `typecheck:ci` clears `skipLibCheck` and enables `verbatimModuleSyntax` against the published types; `typecheck:checkout` compiles the same file set against the local harness checkout's built types through `tsconfig.checkout.json` (no paths in the other two, so this is the only ruler that sees the checkout). All three must stay green.

## Release

`node scripts/release.mjs <x.y.z>` bumps package.json + `src/version.ts`, stamps the CHANGELOG `[Unreleased]` section, re-runs the full gate, and commits + tags (never pushes). `git push origin main --follow-tags` triggers `.github/workflows/release.yml`, which re-runs the gate, publishes to npm with provenance, and creates the GitHub Release from the stamped CHANGELOG section.

## Docs

- Five-language READMEs (`README.md`, `README-en.md`, `README-es.md`, `README-pt.md`, `README-hi.md`) — keep all five in sync; the English file is the source of truth and translated `## ` headings are allowed, while section count, install command, switcher, and config keys must match. `scripts/check-readme-sync.mjs` (CI) is the enforcer.
- GitHub topics `dsh`, `dsh-plugin`, `deepseek-harness`, `cordis`, `data-quality`, `data-cleaning`, `data-profiling`, `data-verification` (mirror `package.json` keywords).
- License is Apache-2.0 (`LICENSE` + the package.json `license` field). `THIRD_PARTY_NOTICES.md` documents the build-time dependencies.
