# dsh-data-quality — Completion Summary

Standalone DeepSeek Harness plugin repository (`dsh-data-quality`): deterministic
data profiling, cleaning, verification, schema contracts, quality gates, and
report readback for the agent harness, built as the full three-layer capability
seam (Service Definition / local Provider / four model tool Consumers) with
durable workspace-identified report storage, optional host integrations, and an
optional Web client face.

## Capability seam

- **`ctx.dataQuality` service** (`src/service.ts`) — `DataQualityService extends Service`, registered under `dataQuality`. It exposes:
  - the frozen cross-plugin `verifyCitations(request)` contract (byte-stable; change only with an ecosystem migration);
  - `verifyCitationsIn(workspace, request, options?)` for session-workspace citation checks, including optional Office sheets;
  - `profileDataset`, `cleanDataset`, `verifyDataset` (the tool pipeline);
  - `getReport`, `listReports` with workspace/dataset/since filters plus order/limit/offset;
  - `renderReportHtml`, `exportReportHtml`, and `compareReports`.
- **Local deterministic Provider** (`src/provider-local.ts`) — orchestrates loading, pure engines, schema evaluation, persistence, retention, and adaptive session events. No I/O or clock in the engines; TypeScript `private` fields only (ECMA `#` fields throw on Cordis' proxied receiver).
- **Consumers** (`src/tools/*.ts`) — `data_profile`, `data_clean`, `data_verify`, `data_report`; all computation goes through the service. `workspaceOf(exec, ctx)` prefers `ctx.workingDirectory` and falls back to the immutable session header cwd.

## Engines and modules

- `src/dataset.ts` — workspace-confined path resolution, size/row guards, CSV/TSV/JSON/JSONL parsing, gzip text wrappers, deterministic sampling, strict scalar parsers, source identity, Office/unsupported-format seam.
- `src/profile.ts` / `src/clean.ts` / `src/verify.ts` — pure deterministic engines: profile depth (numeric sum/stddev, date/string shape, suspected missing sentinels), six clean rules, seven verify rules, expectation gates, citation checking.
- `src/schema.ts` / `src/regex.ts` / `src/presets.ts` — typed table contracts (`number`/`date`/`boolean`/`string`, required/nullable/unique/bounds/pattern/enum, `allowExtraColumns`), detached self-contained evaluation with evidence, bounded user-regex compilation, industry presets.
- `src/scorecard.ts` / `src/compare.ts` — DAMA six-dimension scorecard with schema-backed accuracy and `timelinessMaxAgeDays`; profile/report comparison.
- `src/report-html.ts` / `src/presentation.ts` — self-contained HTML for profile, clean, verify, and citations reports; compact `tool/result.meta` projections for the Web cards.
- `src/office.ts` — optional `ctx.officeKit` bridge converting xlsx/xls/ods to CSV.
- `src/store.ts` — versioned `data_quality` storage-domain record schema, workspace/source/schema/sequence identity, deterministic report keys (legacy keys still parse), retention support.
- `src/events.ts` — `data-quality/profile|clean|verify` session events plus the adaptive append gate.
- `src/workspace-output.ts` — atomic writes through optional `ctx.fs` with sandbox-policy checks and `fs/observed`, or a local temp-file + rename fallback; `ifExists` conflict handling.
- `src/commands.ts` / `src/skills.ts` — optional `/data-quality` command (`list`, `latest`, `show`, `html`, `diff`) and the bundled `data-quality-workflow` skill.
- `src/client/index.js` — Web client card face: one locale namespace and four keyed `tool.call.toolview` registrations; built as lazy-CJS `lib/client.js`.
- `src/config.ts` — Schemastery schema plus explicit `resolveConfig`; numeric bounds fail loud at mount.
- `src/errors.ts` / `src/formats.ts` — stable `HarnessError` codes and dataset extension/format helpers.
- `src/tools/*.ts` — the four `defineTool` Consumers; `tools/profile-report-schema.ts` and `tools/schema-dsl.ts` keep the output contracts and model-facing docs aligned.

## Model tools

| Tool | Input | Output |
|---|---|---|
| `data_profile` | dataset path, sample?, industryPreset?, schema?, schemaPath?, sheet? | row/column counts, per-column cards, duplicates, source identity, DAMA scorecard, reportKey |
| `data_clean` | dataset path, rules[], outputPath?, dryRun?, sheet?, ifExists? | cleaned rows or file output, per-rule audit log, contract/diff preview, hashes, reportKey |
| `data_verify` | dataset path, rules?, expectations?, schema?, schemaPath?, sheet? | verdict `passed`, per-rule evidence, schema checks, metric expectations, reportKey |
| `data_report` | key?, kind?, format?, filters/order/pagination, outputPath? | report records, text/HTML rendering, optional atomic HTML file (`htmlPath`/`htmlBytes`) |

## Configuration

All keys live in `src/config.ts`, `cordis.patch.yml`, and the five-language README configuration tables: `enabled`, `maxRows`, `maxFileSizeMB`, `defaultTolerance`, `evidenceRowLimit`, `allowedExtensions` (csv/tsv/json/jsonl, their gzip variants, xlsx/xls/ods), `workspaceRoot`, `storeReports`, `scorecardWeights`, `maxReportsPerKind`, `timelinessMaxAgeDays`.

## Integration surfaces

- **Citations and reports** — `verifyCitations` remains frozen; `verifyCitationsIn` resolves a dataset under a session workspace. Report records carry workspace/source/schema/version/sequence identity; `/data-quality` and `data_report` read, export, and compare them.
- **Inputs** — gzip-compressed text datasets; Office workbooks through optional `ctx.officeKit` (otherwise `OFFICE_UNAVAILABLE`).
- **Writes** — `data_clean` output, optional report HTML; atomic, workspace-confined, never the input, honoring the session sandbox policy where available.
- **Optional host services** — `ctx.workingDirectory`, `ctx.fs`, `ctx.sandboxPolicy`, `ctx.officeKit`, `ctx.commands`, `ctx.skills`; absence degrades explicitly and leaves a host-only composition working.
- **Web** — optional client cards in Web profiles; headless/SDK profiles do not load them.

## Verification

- `pnpm run check` — lint, typecheck (test tsconfig included), tests, version sync, self-contained bundle check, lockfile drift.
- `pnpm run build` then `pnpm run verify:artifacts` — host and client bundles; syntax, ESM import, lazy-CJS factory, plugin face, bundle patch.
- CI matrix: Node 24 on Linux/macOS/Windows; compat workflow probes the `0.2.2-rc.5` floor and the current `0.3.0-rc.3` line.
- The plugin API was last verified against `dsh-v0.3.0-rc.3` (2026-12-16) with Cordis 4.2.0.
- Manual rc.3 smoke: a packed tarball installed into a temporary profile beside dsh-base/dsh-headless 0.3.0-rc.3; `--dump-config` showed the plugin row and config defaults, and the local checkout CLI headless run reached the expected keyless `MISSING_CREDENTIAL` abort.
- Client cards now have registration, SSR, and missing/legacy-metadata fallback tests; the profile writes through `ctx.fs` dispatch `fs/write-intent` and emit `fs/observed`.

## Release state

- The repository checkout is at `0.3.36`. This upgrade pass did not bump the package version, commit, tag, push, or publish; the changes are recorded under `[Unreleased]` in `CHANGELOG.md`.
- For the next release: commit the feature work, run `node scripts/release.mjs <version>` (it bumps `package.json`/`src/version.ts`, stamps the changelog, re-runs the gate, commits and tags), sync the five README version lines if required, then push the tag so `.github/workflows/release.yml` publishes.

## Known limitations

- Session events remain adaptive; on `0.3.0-rc.3` unknown events cannot safely be marked ignorable, so the storage-domain report is the durable artifact.
- Local execution host only; remote execution-host support is not implemented.
- Optional integrations degrade: no OfficeKit means Office inputs are rejected; no `ctx.fs`/`sandboxPolicy` means the local fallback writer; no `workingDirectory` means the immutable session cwd.
- The Web cards are a summary projection; complete evidence remains in the tool text, stored report, and offline HTML export.
- No ML anomaly detection, PII masking, databases, or SQL.
