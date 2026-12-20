<div align="center">

<img src="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-tool-card-2026-12-13.png" width="100%" alt="dsh-data-quality real tool-result card: the data_profile call expanded in the DeepSeek Harness Web UI, showing its input arguments and the tool's real output">

<sub>Historical real screenshot (2026-12-13, DSH <code>dsh-v0.3.0-rc.1</code>, captured before the built-in Web client cards): the Web UI rendering the <code>data_profile</code> tool result on the shipped <code>fixtures/dirty-fund-holdings.csv</code> — 10 rows x 6 columns, 1 duplicate row (10.0%), mixed-type notes for the nav/nav_date/holding_value columns, and the six-dimension DAMA scorecard (completeness 96.7%, uniqueness 90.0%, validity 91.4%, consistency 87.9%, timeliness 100.0%, accuracy undetermined). The session is a host-validated v4 fixture built from the tool's real output, not a mockup.</sub>

# dsh-data-quality

Current version `0.3.40`.

**Stop making the model do the math — hand it a CSV and get back a profile, a clean dataset, and a report you can re-open.**

A deterministic data-quality plugin for DeepSeek Harness: four tools, custom table schemas and quality gates, deterministic profiling/cleaning/verification, a six-dimension DAMA scorecard, traceable workspace-identified reports, optional command/skill/Web cards, and gzip/Office inputs — all computed in pure TypeScript inside the harness process.

Last verified on DeepSeek Harness `dsh-v0.3.0-rc.4` (2026-12-18).

[Install](#three-step-setup) · [Configuration](#configuration) · [FAQ](#faq) · [简体中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%3E%3D0.2.2--0%20%3C0.4.0--0-4B67B4?style=flat-square&labelColor=2B3245)](#compatibility)
[![npm](https://img.shields.io/npm/v/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-data-quality/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-data-quality/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%5E24.22.3%20%7C%7C%20%3E%3D26.13.1-339933?style=flat-square&labelColor=2B3245)](#compatibility)

[![Stars](https://img.shields.io/github/stars/PerryLink/dsh-data-quality?style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-data-quality/stargazers)
[![npm downloads](https://img.shields.io/npm/dm/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-data-quality?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-data-quality?ref=badge)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/PerryLink/dsh-data-quality/badge)](https://securityscorecards.dev/viewer/?uri=github.com/PerryLink/dsh-data-quality)
[![DSH Market](https://img.shields.io/badge/DSH_Market-listed-4B67B4?style=flat-square&labelColor=2B3245)](https://dsh.market/)
[![Gitee](https://img.shields.io/badge/Gitee-mirror-C71D23?style=flat-square&labelColor=2B3245&logo=gitee)](https://gitee.com/perrylink/dsh-data-quality)

```sh
dsh plugin --profile <name> add dsh-data-quality
```

</div>

<sub>Community plugin, not affiliated with DeepSeek. Canonical repository: <https://github.com/PerryLink/dsh-data-quality> (Gitee is a mirror).</sub>

## What it is

Give the model a workspace dataset (CSV/TSV/JSON/JSONL, their `.gz` variants, or Office workbooks through the optional OfficeKit) and `dsh-data-quality` reads it into a structured dataset, then computes everything you should know with pure functions: rows and columns, which columns are mixed-type, what is missing, what is duplicated, what the numeric/date/string distributions look like — and finally a six-dimension DAMA scorecard. Cleaning, verification, and schema contracts are expressed declaratively; every run persists a traceable report to the `data_quality` storage domain and returns a `reportKey`, so every number the model shows you can be re-opened rather than "felt". All computation is TypeScript inside the harness process: no network, no credentials, no model calls; Office conversion, when enabled, is delegated to the host's OfficeKit service.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-flow-v5-dark.svg">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-flow-v5-light.svg" width="100%" alt="dsh-data-quality structure: one read-only dataset (.csv/.tsv/.json/.jsonl under maxRows 200000 and maxFileSizeMB 64) fans out to the profile, clean, and verify deterministic instruments; clean also writes the clean-diff before/after profile and hands its output table to verify; all runs fan into the data_quality report ledger keyed by the deterministic reportKey, data_report reopens or exports reports, and the read-back wire checks citations against the snapshot as verified / mismatch / not-found / unverifiable">
</picture>

## Three-step setup

1. **Install** (pick one channel):

   ```sh
   # git channel (latest main; equivalent to git+https://github.com/PerryLink/dsh-data-quality.git)
   dsh plugin --profile web add github:PerryLink/dsh-data-quality
   # npm channel (published releases)
   dsh plugin --profile web add dsh-data-quality
   # tarball channel: pnpm pack in this repo, then
   dsh plugin --profile web add ./dsh-data-quality-<version>.tgz
   ```

   The first `add` on the git channel fails because pnpm blocks the package's `prepare` build. Copy the exact key pnpm prints into the profile's `pnpm-workspace.yaml` and re-run:

   ```yaml
   allowBuilds:
     'dsh-data-quality': true
   ```

   Restart the profile after installing (bundles activate on restart).

2. **Minimal config** (sane defaults; raise the guards as needed):

   ```yaml
   - insert:
       - id: dsh-data-quality
         name: dsh-data-quality
         config:
           maxRows: 200000
           maxFileSizeMB: 64
   ```

3. **Verify it mounts**:

   ```sh
   dsh --profile web --dump-config | grep -A2 'id: dsh-data-quality'
   ```

   Then, in a workspace containing a CSV, ask the agent:

   > Profile `holdings.csv`, then clean it by trimming whitespace, deduplicating on `fund_code`, and normalizing the `holding_value` column's unit suffixes to base units; finally verify `fund_code` is unique and not null.

**Uninstall**: `dsh plugin --profile web remove dsh-data-quality` (or remove the row from the profile patch).

## Core capabilities

- **`ctx.dataQuality` service** — a Cordis service other plugins may optionally consume (`inject = ['dataQuality']`). It implements the frozen `verifyCitations(request)` contract and the workspace-aware `verifyCitationsIn(workspace, request, options?)` companion (numbers/strings cited in a document are checked against a dataset snapshot with relative-tolerance comparison and `verified` / `mismatch` / `not-found` / `unverifiable` statuses). It also exposes the profile/clean/verify operations behind the tools, `getReport` / `listReports` (filter/order/paginate), `renderReportHtml` / `exportReportHtml`, and `compareReports`.
- **`data_profile` tool** — row/column counts, inferred column types, missing rates, unique counts, numeric distributions (including `sum` and population `stddev`), IQR outliers, date-range/format summaries, string length/whitespace summaries, suspected missing-value sentinels, hex-encoded source identity, and full-table sha256 content-hash duplicate detection. A deterministic DAMA six-dimension scorecard (completeness, uniqueness, validity, consistency, timeliness, accuracy) is included; accuracy is undetermined without a declared schema and is never fabricated. Pass `industryPreset`, an inline `schema`, or a `schemaPath` table contract to make accuracy determinable; accuracy then scores schema checks (presence, type, nullable, unique, range, pattern, enum) instead of just column-type agreement. Optional deterministic systematic sampling.
- **`data_clean` tool** — ordered declarative cleaning rules: `dedupe`, `fill-missing`, `coerce-type`, `normalize-unit`, `trim`, `map-values` (booleans are coerced to real booleans and logs count only cells that actually change). Returns a per-rule audit log, a pre-delivery contract summary, and a bounded preview; writes only when `outputPath` is given, never overwrites the source, supports `ifExists: "fail"|"overwrite"` and reports `replaced`. Cleaned output may be `.csv`/`.tsv`/`.json`/`.jsonl`, optionally `.gz`; Office output is rejected.
- **`data_verify` tool** — declarative row rules (`not-null`, `unique`, `range`, `regex`, `enum`, `cross-column`, `freshness`), optional table-schema checks (`schema` or `schemaPath`; rules may be omitted for a schema-only gate), and metric expectations over `rowCount`, `columnCount`, `columnSum`, `columnMean`, `uniqueCount`, `nullCount`, `missingRate`, `duplicateRate`, `distinctCount`, and `schemaConformance`. Expectations support equality with relative tolerance or `<=`/`>=`/`<`/`>` thresholds; a failing rule/gate is a normal `passed: false` result, never a tool error.
- **`data_report` tool** — read persisted reports back: by exact `reportKey`, or by `kind` with `workspace`/`dataset`/`since` filters, ordering, and limit/offset pagination. Offline HTML rendering covers profile, clean, verify, and citations reports; give `outputPath` to write an atomic workspace file and return `htmlPath`/`htmlBytes` instead of putting the document into the model context.
- **Durable, traceable reports** — every profile/clean/verify/citation run persists to the `data_quality` storage domain with `workspace`, `sourceSha256`/`sourceBytes`, `schemaVersion` (all report kinds), `schemaSha256` where relevant, and a per-provider `sequence`; the report key folds workspace/source/sequence identity in, so same-millisecond and multi-workspace collisions no longer overwrite reports. Clean reports also persist the bounded preview and contract summary; each clean run additionally persists a `clean-diff` before/after profile report. Optional `maxReportsPerKind` retention keeps the newest N per kind.
- **Input breadth and optional host integration** — gzip text datasets and output; Office workbooks (`.xls`/`.xlsx`/`.ods`) via the optional `ctx.officeKit` bridge (xlsx→csv, optional `sheet`). Workspace paths follow `ctx.workingDirectory`; writes go through the optional `ctx.fs` provider with the session sandbox policy and an atomic fallback. A `/data-quality` command (list/latest/show/html/diff) and the `data-quality-workflow` skill mount only when `ctx.commands` / `ctx.skills` exist. The optional Web client bundle registers four keyed `tool.call.toolview` cards using durable `presentationMeta`.
- **Session events** — on hosts that can carry them safely, runs append `data-quality/profile` / `data-quality/clean` / `data-quality/verify` events (with the `ignorable` marker where supported). On the published `0.3.0-rc.4` line an external plugin still cannot safely stamp unknown session events as ignorable, so the append is skipped by design — the storage-domain report is always the durable copy (see "Known limitations").

```text
holdings.csv ──data_profile──▶ report ──data_clean──▶ outputPath
                   │                                  │
                   └──── data_quality domain · reportKey ──┴──data_verify──▶ passed / evidence rows
```

### Tools & surfaces

#### `data_profile({ path, sample?, industryPreset?, schema?, schemaPath?, sheet? })`

Profiles a workspace dataset. `path` is workspace-relative (`.csv`/`.tsv`/`.json`/`.jsonl` and their `.gz` variants, plus `.xlsx`/`.xls`/`.ods` through the optional `officeKit`; JSON must be an array of flat objects; `sheet` selects an Office worksheet). `sample` takes every `ceil(N/sample)`-th row for the column cards (deterministic; row counts stay exact). `industryPreset` (`retail`/`saas`/`fund`/`real-estate`/`e-commerce`/`healthcare`/`logistics`/`manufacturing`/`energy`) injects that industry's expected columns; an inline `schema` or workspace `schemaPath` JSON contract gives a stronger, explicit contract (they are mutually exclusive with `industryPreset` and with each other). Unknown presets, malformed schemas, and unsafe regexes fail loud. Returns the structured report — row/column counts, duplicate rate and bounded row indexes, numeric distributions (now including `sum`/`stddev`), date ranges and format counts, string lengths/whitespace, suspected missing sentinels, file `encoding`, workspace/source hash, schema identity, and the weighted six-dimension DAMA scorecard — and renders a human-readable per-column summary plus scorecard.

#### `data_clean({ path, rules, outputPath?, dryRun?, sheet?, ifExists? })`

Applies `rules` in array order, each seeing the previous rule's output. Rule reference:

| Rule | Extra fields | Semantics |
|---|---|---|
| `dedupe` | `columns?` | Remove rows whose key-column values duplicate an earlier row (first kept; all columns when omitted). |
| `fill-missing` | `column`, `strategy`, `value?` | Fill missing cells: `constant` (needs `value`), `mean`/`median` (numeric columns), `forward` (previous non-missing). |
| `coerce-type` | `column`, `to` | Coerce to `number`/`date` (ISO)/`boolean`; failures become missing and are counted in the log. |
| `normalize-unit` | `column`, `factors` | Strip a unit suffix and multiply by the matching factor; plain numerics convert too. |
| `trim` | `columns?` | Trim whitespace of string cells (all columns when omitted). |
| `map-values` | `column`, `map`, `else?` | Exact-match mapping; unmapped values stay (`keep`, default) or become `missing`. |

The unit map is a plain suffix-to-multiplier object — the fixture's example:

```json
{"万": 10000, "亿": 100000000}
```

The source file is **never** overwritten. With `outputPath` the cleaned dataset is written there (workspace-confined, format by extension, optionally `.gz`; Office output is rejected); without it the run is preview-only. Existing outputs fail only with `ifExists: "fail"`; the default is an atomic overwrite and the result reports `replaced`. With `dryRun: true` no file is written and nothing is persisted — the result returns the per-column cleaning plan and the expected `contract`/`diffPreview`. The result also carries a pre-delivery `contract` summary, source/output hashes, and a `clean-diff` before/after profile report persisted to the storage domain. Boolean coercion produces real booleans, and per-rule affected-row counts include only cells that actually changed.

#### `data_report({ key?, kind?, format?, workspace?, dataset?, since?, limit?, offset?, order?, includeReports?, outputPath? })`

Reads persisted reports back from the storage domain. Pass `key` (the exact `reportKey` a prior run returned) to fetch one report, or `kind` (`profile`/`clean`/`clean-diff`/`verify`/`citations`) to list reports; exactly one of `key`/`kind` is required. Listings accept a workspace/dataset filter, an ISO `since`, `order` (`asc`/`desc`), and `limit`/`offset`; malformed keys/queries fail loud. `format: html` (with `key`) renders profile, clean, verify, or citations reports as self-contained offline HTML documents — inline CSS/JS, no external requests, scorecards, evidence tables, and schema checks. With `outputPath`, the HTML is atomically written to the workspace and returned as `htmlPath`/`htmlBytes`; without it, the document is returned inline. Profile drift comparison uses `ctx.dataQuality.compareReports` and `/data-quality diff`.

#### `data_verify({ path, rules?, expectations?, schema?, schemaPath?, sheet? })`

Evaluates verification rules. Rule reference:

| Rule | Extra fields | Semantics |
|---|---|---|
| `not-null` | `column` | Fail missing cells (null/empty/whitespace). |
| `unique` | `columns` | Fail every row whose key combination repeats (missing participates). |
| `range` | `column`, `min?`, `max?` | Fail missing/unparseable cells and values outside the inclusive bounds (at least one bound required). |
| `regex` | `column`, `pattern`, `flags?` | Fail missing or non-matching cells (bounded JS regex; unsafe nested quantifiers are rejected). |
| `enum` | `column`, `values` | Fail cells whose trimmed text is not listed. |
| `cross-column` | `left`, `op`, `rightColumn?`, `value?` | Compare per row: numeric when both sides parse, dates compare as epochs, strings only for `==`/`!=` (exactly one of `rightColumn`/`value`). |
| `freshness` | `column`, `maxAgeDays`, `asOf?` | Fail dates older than `maxAgeDays` before `asOf` (default: now); unparseable/missing fails. |

`expectations` reconciles deterministic metrics against expected values: `rowCount`, `columnCount`, `columnSum`, `columnMean`, `uniqueCount`, `nullCount`, `missingRate`, `duplicateRate`, `distinctCount`, and `schemaConformance` (each with `column` except where it has no column, plus `expected` and optional `tolerance` in [0, 1] or a `<=`/`>=`/`<`/`>` comparator). Each expectation yields `passed` plus `actual`/`expected`/`tolerance`; a mismatch is a normal `passed: false` verdict, never a tool error. `tolerance` applies only to equality; invalid metrics, missing columns, and out-of-range tolerances fail loud. A `schema`/`schemaPath` contract is checked per row and reported with per-check evidence; rules may be omitted when a schema is supplied.

A missing cell fails every rule that reads it. Evidence is capped at `evidenceRowLimit` failing rows per rule.

#### `ctx.dataQuality` (for other plugins)

```ts
const result = await ctx.dataQuality.verifyCitations({
  dataset: 'holdings.csv',          // resolved against workspaceRoot
  citations: [
    { id: 'c1', path: 'rows[3].nav', value: 1.234, tolerance: 0.01 },
    { id: 'c2', path: 'summary.annualReturn', value: '12.34%' },
  ],
})
// result.results[i] = { id, status: 'verified' | 'mismatch' | 'not-found' | 'unverifiable', actual?, note? }
```

Locators walk the dataset document: CSV/TSV load as `{ columns, rows }` (so `rows[3].nav` resolves), JSON is the parsed value, JSONL the array of parsed lines. Numbers compare with relative tolerance (`|a-b| <= tolerance * max(|a|, |b|)`); a CSV string cell that parses numerically compares as a number; strings compare exactly; incomparable type pairs are `unverifiable`. `verifyCitationsIn(workspace, request, { sheet? })` resolves against an explicit workspace instead of service `workspaceRoot`. The service also exposes the profile/clean/verify operations (the same implementations the tools call), `listReports`/`getReport`, `renderReportHtml`/`exportReportHtml`, and `compareReports`.

### Examples

![dsh-data-quality: illustrative terminal-output render](https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-demo.gif)

*Illustrative mockup: animated frames rendered from the real command output in this repository (not a screenshot).*

These are the plugin's real entry points; install once, then call one.

**Detailed example** — command `data_profile`, input:

```sh
data_profile({ path: "dirty-fund-holdings.csv" })
```

Output:

```text
Profile of dirty-fund-holdings.csv: 10 rows x 6 columns
Duplicate rows: 1 (10.0%); sample row indexes: 8
- nav: mixed; missing 1 (10.0%); unique 7; note: mixed types among 9 present values: 8 numeric, 1 string
Scorecard (overall 93.2%, weighted 93.2%):
```

*Observed from `README.md:147-149; test/profile.spec.ts:130-132; test/loader.spec.ts:98-99; src/profile.ts:311-315`*

**Failure branch** — input:

```text
{"path":"dirty-fund-holdings.csv","rules":[{"rule":"dedupe","columns":["nope"]}]}
```

Output:

```text
isError=true; error.message=rule 0: unknown column "nope" (columns: fund_code, fund_name, nav, nav_date, holding_value, currency)
```

*Observed from `plugins/dsh-data-quality/src/clean.ts:66-68; plugins/dsh-data-quality/fixtures/dirty-fund-holdings.csv; exercised through plugins/dsh-data-quality/test/harness.ts`*

**Brief examples**: `data_clean` · `data_verify`

## Measured data

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-evidence-en-dark.webp">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-evidence-en-light.webp" width="100%" alt="dsh-data-quality six-dimension DAMA scorecard bar chart: completeness 96.7%, uniqueness 90.0%, validity 91.4%, consistency 87.9%, timeliness 100.0%; accuracy undetermined">
</picture>

Measured on the repo's own fixture `fixtures/dirty-fund-holdings.csv` (10 rows x 6 columns): completeness 96.7% · uniqueness 90.0% · validity 91.4% · consistency 87.9% · timeliness 100.0%, weighted overall 93.2%; the sixth dimension, accuracy, is reported undetermined without a declared schema (it becomes determinable with an `industryPreset` or an inline/file table schema). This is not an accuracy benchmark — it is a deterministic, recomputable reading on the same dirty data. The data comes from the measured run recorded in `docs/assets/dsh-data-quality-evidence.png` (the repo's own engine over its own fixture, generatedAt 2026-10-09 UTC) and can be reproduced with `node scripts/loader-runner.mjs` (no API key required).

## Configuration

All keys are optional (defaults shown); invalid values fail loudly at load. Every key is settable from `cordis.yml` (the bundle ships `cordis.patch.yml` with the same defaults). An id-targeted override replaces the whole row — restate every key you need.

Most-used keys:

| Key | Default | Description |
|---|---|---|
| `enabled` | `true` | Master switch; `false` mounts nothing at all. |
| `maxRows` | `200000` | Hard row cap per dataset load; larger inputs reject loudly (use the tool's `sample` parameter). |
| `maxFileSizeMB` | `64` | Hard file-size cap in MiB per dataset load. |
| `evidenceRowLimit` | `20` | Cap on failing-row evidence (verify) and preview rows (clean) in one result. |
| `allowedExtensions` | `['.csv', '.tsv', '.json', '.jsonl', '.csv.gz', '.tsv.gz', '.json.gz', '.jsonl.gz', '.xlsx', '.xls', '.ods']` | Extensions accepted as datasets; `.gz` is decompressed and Office formats require the optional `officeKit` bridge. |
| `workspaceRoot` | `""` | Absolute root for SERVICE-level calls (e.g. `verifyCitations`) that carry no session workspace; empty = the harness process launch directory. Tool calls always use the session's workspace cwd. |
| `storeReports` | `true` | Persist run reports to the `data_quality` storage domain and return `reportKey`. |

<details>
<summary>Full configuration table (11 keys)</summary>

| Key | Default | Description |
|---|---|---|
| `enabled` | `true` | Master switch; `false` mounts nothing at all. |
| `maxRows` | `200000` | Hard row cap per dataset load; larger inputs reject loudly (use the tool's `sample` parameter). |
| `maxFileSizeMB` | `64` | Hard file-size cap in MiB per dataset load. |
| `defaultTolerance` | `1e-9` | Default relative tolerance for numeric citation comparison when a citation omits `tolerance`. |
| `evidenceRowLimit` | `20` | Cap on failing-row evidence (verify) and preview rows (clean) in one result. |
| `allowedExtensions` | `['.csv', '.tsv', '.json', '.jsonl', '.csv.gz', '.tsv.gz', '.json.gz', '.jsonl.gz', '.xlsx', '.xls', '.ods']` | Extensions accepted as datasets; `.gz` is decompressed and Office formats require the optional `officeKit` bridge. |
| `workspaceRoot` | `""` | Absolute root for SERVICE-level calls (e.g. `verifyCitations`) that carry no session workspace; empty = the harness process launch directory. Tool calls always use the session's workspace cwd. |
| `storeReports` | `true` | Persist run reports to the `data_quality` storage domain and return `reportKey`. |
| `scorecardWeights` | all 1 (equal) | Per-dimension weights (completeness/uniqueness/validity/consistency/timeliness/accuracy) for the scorecard's weighted overall total; each weight must be a non-negative number. |
| `maxReportsPerKind` | `0` | Keep at most this many persisted reports per kind (oldest removed first); `0` disables retention. |
| `timelinessMaxAgeDays` | `0` | Date cells older than this many days count as untimely in the scorecard; `0` flags only future-dated cells. |

</details>

Example override in your profile patch:

```yaml
- insert:
    - id: dsh-data-quality
      name: dsh-data-quality
      config:
        maxRows: 50000
        evidenceRowLimit: 10
        scorecardWeights:
          completeness: 2
          uniqueness: 1
```

## FAQ

<details>
<summary>Where does the data live? Can it leave the machine?</summary>

It reads workspace dataset files (allowlisted extensions only) and writes: the `data_clean` output file and optional report HTML when explicit output paths are given (workspace-confined; the input file is never overwritten), and reports in the `data_quality` storage domain under the harness data directory. **No network and no credentials**; all parsing and statistics are in-process TypeScript. Office workbooks are converted by the host's optional OfficeKit integration when it is mounted, so their conversion engine is part of that host service. Reports may contain sample cell values from your datasets (bounded by `evidenceRowLimit` and display truncation); the session log records tool arguments and results as usual. The optional Web client cards read only `tool/result.meta` and perform no host I/O.

</details>

<details>
<summary>What happens on a bare profile or a host without session events?</summary>

The plugin hard-injects `tools` and `storageDomain`: the shipped profiles (web/headless/sdk/acp) compose the storage stack (`dsh-storage` + `dsh-storage-json` + `dsh-storage-domain`) through `dsh-base`, so a bare profile must compose it itself or the plugin will not mount. Session events are adaptive — when the host does not know the `data-quality/*` vocabulary and `Session.append` cannot stamp `ignorable`, the append is skipped (it never corrupts the session log), and the `data_quality` storage-domain report remains the durable copy.

</details>

<details>
<summary>Does it fight other plugins over service keys, tool names, or slots?</summary>

No. It registers no waterfall listener, publishes a single namespaced service key (`dataQuality`), names all four tools with a `data_` prefix, and registers no `webServer` prefix or global; the bundle patch only `insert`s its own row. The optional Web client adds four `tool.call.toolview` entries keyed by its own tool names and one `data-quality` locale namespace; host-only profiles simply do not load it. The point-by-point argument is in "Interoperability with other DSH plugins".

</details>

<details>
<summary>How big is the performance overhead? What about large files?</summary>

Parsing and statistics are zero-dependency in-process TypeScript — no inference, no network, no model calls, so a typical CSV costs one file read plus one linear scan. The guards are hard: `maxRows` (default 200000) and `maxFileSizeMB` (default 64) reject oversized inputs loudly, `data_profile`'s `sample` parameter provides deterministic systematic sampling, and abort signals cancel long loads mid-stream.

</details>

<details>
<summary>Can the model get the arithmetic wrong?</summary>

No — the model does not do arithmetic here. Row counts, missing rates, quantiles, IQR outliers, duplicate rates, the scorecard, and verification verdicts are all produced by deterministic functions; same input, same output, and the only clock is the one injected for `freshness` defaults and report timestamps. The model chooses the tool and the rules, and narrates the result.

</details>

## Security boundaries

- **Path confinement** — dataset, schema, and output paths must resolve inside the session workspace (`verifyCitations` uses `workspaceRoot`, `verifyCitationsIn` an explicit workspace); `..` escapes and outside absolute paths reject, both sides are normalized before comparison (Windows slash-safe), and the root and target are re-checked through `realpath` so a pre-planted symbolic link cannot read or write outside the workspace.
- **Formula neutralization** — when `data_clean` writes CSV/TSV, string cells (headers included) starting with `=`, `+`, `-`, `@`, tab, CR, or LF get a leading `'` so Excel/WPS does not evaluate them (CWE-1236); numbers, booleans, and plain numeric text such as `-1.5` are unchanged.
- **Bounded work** — `maxRows` / `maxFileSizeMB` guards reject oversized inputs loudly; abort signals cancel long loads mid-stream.
- **No input overwrite / atomic output** — `data_clean` refuses an `outputPath` equal to the input path. Other existing output files are replaced atomically by default only when the caller passes an explicit output path; `ifExists: "fail"` refuses instead. Writes go through the optional `ctx.fs` provider with the session's resolved sandbox policy (read-only sessions are refused), dispatch the host's `fs/write-intent` gate before writing, emit `fs/observed` after success, or use a local temp-file + rename fallback; they are confined to the workspace.
- **Bounded regex** — user-supplied rule/schema patterns are length-capped and nested quantifiers such as `(a+)+$` are rejected before evaluation.
- **Deterministic computation** — same input, same output; the only clock is the one injected for `freshness` defaults and report timestamps.
- **Registrations are effects** — tool registration and the storage-domain close are Cordis effects, removed on stop/hot-reload.

## Permissions & data

- **Reads** workspace dataset files (allowlisted extensions only), plus explicitly named workspace schema/HTML-export targets.
- **Writes** only: the `data_clean` output file and optional `data_report` HTML file (explicit `outputPath`, workspace-confined, never the input), plus reports in the `data_quality` storage domain under the harness data directory.
- **No network, no credentials** — all parsing and statistics are in-process TypeScript. Office conversion is delegated to the host's optional `officeKit`; without it Office extensions are rejected.
- Reports may contain sample cell values from your datasets (bounded by `evidenceRowLimit` and display truncation); the session log records tool arguments and results as usual.

## Known limitations

- **Session events are adaptive.** On the published `0.3.0-rc.4` line an external plugin still cannot register a new session-event vocabulary or stamp the `ignorable` marker on unknown events, so appending `data-quality/*` would risk an unreadable restore. The plugin therefore appends only when the host knows the vocabulary or supports the safe `ignorable` append flag; on the current line the storage-domain report is the durable record.
- **Local execution only.** The four tools read/write the host workspace and filesystem; a session configured for a non-local execution host is not supported in this pass.
- **Optional integrations degrade clearly.** Without `ctx.officeKit`, Office inputs fail with `OFFICE_UNAVAILABLE`; without `ctx.workingDirectory`, `ctx.fs`, `ctx.sandboxPolicy`, `ctx.commands`, or `ctx.skills`, the corresponding feature is skipped, the immutable session cwd is used, or the local fallback writer is used. The Web cards are a summary projection; complete evidence remains in the tool text and offline HTML.
- **Office fidelity** follows the installed OfficeKit/LibreOffice conversion (formula/date-system/hidden-sheet semantics). The plugin validates and profiles the CSV the bridge returns.
- **CSV dialect** — comma/tab with RFC-4180 quoting, header row required, blank lines skipped, no delimiter auto-detection or comment lines; an unterminated quote at end of file fails loud; writes apply the formula neutralization above.
- **Encoding** — only UTF-8 (optional BOM) and GBK/GB18030 are accepted; GBK is transcoded to UTF-8 and reported as `encoding.sourceEncoding: "gbk"`; UTF-16, Big5, and other encodings fail loud instead of writing U+FFFD replacement characters back to the output.
- **Type parsing is strict** — numbers have no thousands separators; dates are `YYYY-MM-DD` / `YYYY/MM/DD` / ISO-like datetimes (UTC); booleans are `true/false/yes/no/1/0`. Everything else profiles as `string`/`mixed` — clean it with `coerce-type` when intended.
- **JSON must be tabular for the tools** (array of flat objects); `verifyCitations` walks arbitrary JSON documents.
- **No ML anomaly detection, no PII masking, no databases, no SQL** — rule-based suspicion notes only.

## Interoperability with other DSH plugins

Verified against the host corridor this repository declares (`>=0.2.2-0 <0.4.0-0`) and the plugin contract in `dsh-plugin-guide`.

This plugin **does not interfere** with other plugins:

- **No listener contention.** It registers no waterfall listener at all (neither `agent/pre-step` nor `tools/post-execute`), so it can neither starve nor short-circuit another plugin's chain.
- **Namespaced service key.** It publishes exactly one service key, `dataQuality`, and occupies no built-in or third-party key; consumers declare the dependency explicitly with `inject = ['dataQuality']`.
- **No tool-name collision.** The four tool names `data_profile` / `data_clean` / `data_verify` / `data_report` all carry the `data_` prefix and take no bare name owned by a shipped tool or another plugin.
- **No HTTP route collision; optional UI keys are namespaced.** The optional Web client registers four `tool.call.toolview` keys (`data_profile`/`data_clean`/`data_verify`/`data_report`) and no `webServer` prefix; host-only compositions load no client half.
- **No patch-layer collision.** The bundle patch only `insert`s its own row; it never overrides a built-in row's `config`.
- **Storage-domain isolation.** It writes only its own `data_quality` domain (JSON backend) and touches no other plugin's domain.
- **No global mutation.** It does not patch prototypes, rewrite `process.env`, or replace the global fetch dispatcher; no network requests and no plugin-owned subprocesses (optional Office conversion runs through the host's OfficeKit service).

Static evidence: this repository's historical `dsh-plugin-doctor` verification badge ([report](https://github.com/PerryLink/dsh-plugin-doctor#verified-徽章)).

## Compatibility

| Surface | Status |
|---|---|
| Harness | Current `engines.dsh >=0.2.2-0 <0.4.0-0`; DSH peer ranges cover `0.1.x`, `0.2.x` and `0.3.x` (0.4 is rejected by the upper bound; exact ranges are in `docs/compatibility.md`); verified on DeepSeek Harness `dsh-v0.3.0-rc.4` (2026-12-18): three typecheck rulers, full test suite, build, and artifact verification pass. On this line an external plugin still cannot safely stamp unknown session events as ignorable, so the adaptive append gate still skips and the storage-domain report remains the durable copy. |
| Node | `^24.22.3 \|\| >=26.13.1` |
| Package manager | `pnpm@11.7.0` |
| Platform | Windows / macOS / Linux (host plugin; optional Web client cards in Web profiles) |
| Model | Text models fully supported; no extra model capability required |

## Ecosystem & quality

- [Gitee mirror](https://gitee.com/perrylink/dsh-data-quality) (sync mirror; GitHub is canonical)
- [dshfind plugin page](https://dshfind.com/plugins/PerryLink/dsh-data-quality) (installs and ranking)
- [OpenSSF Scorecard report](https://securityscorecards.dev/viewer/?uri=github.com/PerryLink/dsh-data-quality) (driven by [.github/workflows/scorecard.yml](.github/workflows/scorecard.yml))
- [dsh-plugin-doctor verification badge](https://github.com/PerryLink/dsh-plugin-doctor#verified-徽章) (historical)
- [DSH Market](https://dsh.market/) (listed)
- **1024 store channel**: `npm i -g dsh1024` once, then `dsh1024 plugin --profile web add dsh-data-quality` (counts toward the [deepseek1024.com](https://deepseek1024.com) install ranking)
- [Ecosystem knowledge base](https://perrylink.github.io/dsh-plugin-guide/) — measured data, not marketing: plugin development guide · plugin-selection data · maintenance criteria

## Development

```sh
pnpm install                                                     # node ^24.22.3 || >=26.13.1
pnpm run typecheck && pnpm run typecheck:ci && pnpm run typecheck:checkout
pnpm test                                                        # vitest
pnpm run build                                                   # tsdown output + d.ts fixups
pnpm run verify:self-contained && pnpm run verify:artifacts     # dependency specs + shipped files
node scripts/check-readme-sync.mjs                               # five-language README consistency
pnpm pack
```

- Tests use vitest: integration flows run against the real `Context`/`Session`/`ToolRuntime`/storage-domain services, with pure engine specs and small stand-ins for the optional OfficeKit bridge and local writer fallback; every clean/verify rule has positive and negative cases and `verifyCitations` covers all four statuses.
- `scripts/loader-runner.mjs` boots the real Loader composition and executes the profile → clean → verify → report-readback chain against `fixtures/` without an API key.
- Release: `node scripts/release.mjs <x.y.z>` (never pushes; the tag triggers `release.yml`).
- The README images are generated programmatically by [`scripts/gen-readme-assets.py`](scripts/gen-readme-assets.py) (Python + Pillow): light/dark webp heroes (the six-axis DAMA radar), a hand-written two-skin SVG structure diagram, and light/dark webp for the measured chart; safe to re-run.

The README hero is a **historical real tool-result-card screenshot**, <code>docs/assets/dsh-data-quality-tool-card-2026-12-13.png</code>: the session fixture is built from the tool's genuine output by <code>make-session.mjs</code>, validated with the shipped v4 reader, rendered by the DSH <code>dsh-v0.3.0-rc.1</code> Web UI in an isolated <code>DSH_HOME</code>, and captured with Playwright at 1440×900 (2026-12-13; capture pipeline: <a href="https://github.com/PerryLink/deepseek-community-hub/blob/main/00-live/fleet-2026-12-13/assets/toolview-capture/README.md"><code>00-live/fleet-2026-12-13/assets/toolview-capture/README.md</code></a>). The constructed-input basis is recorded in <code>capture.json</code> under <code>input_constructed</code>/<code>input_construction</code>; the generated older hero, flow and demo images stay in <code>docs/assets/</code> for external links. This capture predates the optional custom Web cards; the client registration and card metadata are covered by the test suite and the build artifact check.


Topics: `dsh`, `dsh-plugin`, `deepseek-harness`, `cordis`, `data-quality`, `data-cleaning`, `data-profiling`, `data-verification`

## Family & thanks

This project is part of the DeepSeek Harness plugin family from [PerryLink](https://github.com/PerryLink) (all Apache-2.0). If it is useful, **a star helps the next person find it** — nothing is gated behind it.

- [@PerryLink](https://github.com/PerryLink) — maintenance and releases (`0.1.2`/`0.1.3`), peer-dependency upgrades, the npm version/downloads/CI badges, and recent fixes.
- **dsh-data-quality contributors** — the initial scaffold, the `ctx.dataQuality` seam and frozen `verifyCitations` contract, the deterministic dataset layer and pure engines, the `data_quality` storage-domain reports, the real-service vitest suite, the CI/compat/release workflows, and the five-language READMEs.

<details>
<summary>Expand all plugins</summary>

| Plugin | Status |
|---|---|
| **[dsh-aqua-input-check](https://github.com/PerryLink/dsh-aqua-input-check)** |  |
| **[dsh-archive-check](https://github.com/PerryLink/dsh-archive-check)** |  |
| **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** |  |
| **[dsh-autotier](https://github.com/PerryLink/dsh-autotier)** | 🧊 FROZEN — see the repo README |
| **[dsh-background-agents](https://github.com/PerryLink/dsh-background-agents)** | 🚫 RETIRED — see the repo README |
| **[dsh-bid-ca-precheck](https://github.com/PerryLink/dsh-bid-ca-precheck)** |  |
| **[dsh-bid-qual-check](https://github.com/PerryLink/dsh-bid-qual-check)** |  |
| **[dsh-budget](https://github.com/PerryLink/dsh-budget)** | 🧊 FROZEN — see the repo README |
| **[dsh-cert-mcp](https://github.com/PerryLink/dsh-cert-mcp)** | 🧊 FROZEN — see the repo README |
| **[dsh-check-pack](https://github.com/PerryLink/dsh-check-pack)** |  |
| **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** |  |
| **[dsh-claude-move](https://github.com/PerryLink/dsh-claude-move)** | 🧊 FROZEN — see the repo README |
| **[dsh-click](https://github.com/PerryLink/dsh-click)** |  |
| **[dsh-clinic](https://github.com/PerryLink/dsh-clinic)** |  |
| **[dsh-codemod](https://github.com/PerryLink/dsh-codemod)** |  |
| **[dsh-community-bench](https://github.com/PerryLink/dsh-community-bench)** | 🧊 FROZEN — see the repo README |
| **[dsh-composer-history](https://github.com/PerryLink/dsh-composer-history)** |  |
| **[dsh-contract-stance](https://github.com/PerryLink/dsh-contract-stance)** |  |
| **[dsh-customs-doc-check](https://github.com/PerryLink/dsh-customs-doc-check)** |  |
| **[dsh-data-quality](https://github.com/PerryLink/dsh-data-quality)** |  |
| **[dsh-defend](https://github.com/PerryLink/dsh-defend)** | 🧊 FROZEN — see the repo README |
| **[dsh-demurrage-ledger](https://github.com/PerryLink/dsh-demurrage-ledger)** |  |
| **[dsh-dida](https://github.com/PerryLink/dsh-dida)** |  |
| **[dsh-doublecheck](https://github.com/PerryLink/dsh-doublecheck)** |  |
| **[dsh-draw](https://github.com/PerryLink/dsh-draw)** | 🧊 FROZEN — see the repo README |
| **[dsh-drill-script-check](https://github.com/PerryLink/dsh-drill-script-check)** |  |
| **[dsh-eia-guide-check](https://github.com/PerryLink/dsh-eia-guide-check)** |  |
| **[dsh-emergency-plan](https://github.com/PerryLink/dsh-emergency-plan)** |  |
| **[dsh-essay-rubric-check](https://github.com/PerryLink/dsh-essay-rubric-check)** |  |
| **[dsh-evidence-check](https://github.com/PerryLink/dsh-evidence-check)** |  |
| **[dsh-export-ctl-check](https://github.com/PerryLink/dsh-export-ctl-check)** |  |
| **[dsh-fast](https://github.com/PerryLink/dsh-fast)** |  |
| **[dsh-fmea-table-check](https://github.com/PerryLink/dsh-fmea-table-check)** |  |
| **[dsh-forecast-penalty](https://github.com/PerryLink/dsh-forecast-penalty)** |  |
| **[dsh-fund-research](https://github.com/PerryLink/dsh-fund-research)** |  |
| **[dsh-github-bot](https://github.com/PerryLink/dsh-github-bot)** |  |
| **[dsh-gongwen-flow-check](https://github.com/PerryLink/dsh-gongwen-flow-check)** |  |
| **[dsh-gongwen-word-check](https://github.com/PerryLink/dsh-gongwen-word-check)** |  |
| **[dsh-guard-plan-qc](https://github.com/PerryLink/dsh-guard-plan-qc)** |  |
| **[dsh-hazchem-check](https://github.com/PerryLink/dsh-hazchem-check)** |  |
| **[dsh-hazplan-check](https://github.com/PerryLink/dsh-hazplan-check)** |  |
| **[dsh-hidden-risk-map](https://github.com/PerryLink/dsh-hidden-risk-map)** |  |
| **[dsh-hs-classify](https://github.com/PerryLink/dsh-hs-classify)** |  |
| **[dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check)** |  |
| **[dsh-industry-research](https://github.com/PerryLink/dsh-industry-research)** |  |
| **[dsh-lawcite-adapter](https://github.com/PerryLink/dsh-lawcite-adapter)** |  |
| **[dsh-laya](https://github.com/PerryLink/dsh-laya)** |  |
| **[dsh-lc-doc-check](https://github.com/PerryLink/dsh-lc-doc-check)** |  |
| **[dsh-learning-gap-check](https://github.com/PerryLink/dsh-learning-gap-check)** |  |
| **[dsh-library](https://github.com/PerryLink/dsh-library)** |  |
| **[dsh-local-ai](https://github.com/PerryLink/dsh-local-ai)** |  |
| **[dsh-lsp-actions](https://github.com/PerryLink/dsh-lsp-actions)** |  |
| **[dsh-mask](https://github.com/PerryLink/dsh-mask)** |  |
| **[dsh-mcp-panel](https://github.com/PerryLink/dsh-mcp-panel)** |  |
| **[dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc)** |  |
| **[dsh-memento](https://github.com/PerryLink/dsh-memento)** | 🧊 FROZEN — see the repo README |
| **[dsh-nsfc-form-check](https://github.com/PerryLink/dsh-nsfc-form-check)** |  |
| **[dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check)** |  |
| **[dsh-observe](https://github.com/PerryLink/dsh-observe)** |  |
| **[dsh-origin-rvc-check](https://github.com/PerryLink/dsh-origin-rvc-check)** |  |
| **[dsh-ota-review-check](https://github.com/PerryLink/dsh-ota-review-check)** |  |
| **[dsh-output-styles](https://github.com/PerryLink/dsh-output-styles)** |  |
| **[dsh-paper-doc-adapter](https://github.com/PerryLink/dsh-paper-doc-adapter)** |  |
| **[dsh-param-repair](https://github.com/PerryLink/dsh-param-repair)** |  |
| **[dsh-permission-rules](https://github.com/PerryLink/dsh-permission-rules)** |  |
| **[dsh-permit-report-check](https://github.com/PerryLink/dsh-permit-report-check)** |  |
| **[dsh-phocinae](https://github.com/PerryLink/dsh-phocinae)** |  |
| **[dsh-phone-inbox](https://github.com/PerryLink/dsh-phone-inbox)** |  |
| **[dsh-pipeline-check](https://github.com/PerryLink/dsh-pipeline-check)** |  |
| **[dsh-pleading-draft](https://github.com/PerryLink/dsh-pleading-draft)** |  |
| **[dsh-policy-brief-draft](https://github.com/PerryLink/dsh-policy-brief-draft)** |  |
| **[dsh-power-loss-split](https://github.com/PerryLink/dsh-power-loss-split)** |  |
| **[dsh-power-ticket-check](https://github.com/PerryLink/dsh-power-ticket-check)** |  |
| **[dsh-ppap-check](https://github.com/PerryLink/dsh-ppap-check)** |  |
| **[dsh-primer](https://github.com/PerryLink/dsh-primer)** |  |
| **[dsh-protest-deadline](https://github.com/PerryLink/dsh-protest-deadline)** |  |
| **[dsh-railway-window](https://github.com/PerryLink/dsh-railway-window)** |  |
| **[dsh-reach](https://github.com/PerryLink/dsh-reach)** | 🧊 FROZEN — see the repo README |
| **[dsh-repair-order-qc](https://github.com/PerryLink/dsh-repair-order-qc)** |  |
| **[dsh-research-report](https://github.com/PerryLink/dsh-research-report)** |  |
| **[dsh-review-reply-check](https://github.com/PerryLink/dsh-review-reply-check)** |  |
| **[dsh-rulefile-check](https://github.com/PerryLink/dsh-rulefile-check)** |  |
| **[dsh-safety-brief-check](https://github.com/PerryLink/dsh-safety-brief-check)** |  |
| **[dsh-scaffold](https://github.com/PerryLink/dsh-scaffold)** |  |
| **[dsh-score](https://github.com/PerryLink/dsh-score)** | 🧊 FROZEN — see the repo README |
| **[dsh-security-pack](https://github.com/PerryLink/dsh-security-pack)** |  |
| **[dsh-session-pin](https://github.com/PerryLink/dsh-session-pin)** | 🚫 RETIRED — see the repo README |
| **[dsh-session-sync](https://github.com/PerryLink/dsh-session-sync)** |  |
| **[dsh-site-log-check](https://github.com/PerryLink/dsh-site-log-check)** |  |
| **[dsh-soe-decision-check](https://github.com/PerryLink/dsh-soe-decision-check)** |  |
| **[dsh-soilwater-check](https://github.com/PerryLink/dsh-soilwater-check)** |  |
| **[dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check)** |  |
| **[dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter)** |  |
| **[dsh-talk](https://github.com/PerryLink/dsh-talk)** |  |
| **[dsh-team-rooms](https://github.com/PerryLink/dsh-team-rooms)** | 🚫 RETIRED — see the repo README |
| **[dsh-tender-extract](https://github.com/PerryLink/dsh-tender-extract)** |  |
| **[dsh-tender-matrix](https://github.com/PerryLink/dsh-tender-matrix)** |  |
| **[dsh-test-drive](https://github.com/PerryLink/dsh-test-drive)** |  |
| **[dsh-warranty-calc](https://github.com/PerryLink/dsh-warranty-calc)** |  |

</details>

## License

[LICENSE](LICENSE) (Apache License 2.0) © 2026 dsh-data-quality contributors

<p align="center"><sub>Apache-2.0 · Community plugin, not affiliated with DeepSeek.</sub></p>
