# dsh-data-quality

> Stop asking the model to do mental math on tables—feed in workspace data and get back auditable profiles, cleaning, verification, schema contracts, and reports.

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

[![npm](https://img.shields.io/npm/v/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality) [![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-data-quality/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-data-quality/actions/workflows/ci.yml) [![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![npm downloads](https://img.shields.io/npm/dm/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality) [![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-data-quality?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-data-quality?ref=badge)

```sh
dsh plugin --profile web add dsh-data-quality
```

> Community plugin, unaffiliated with DeepSeek. Canonical repository: [PerryLink/dsh-data-quality](https://github.com/PerryLink/dsh-data-quality) ([Gitee mirror](https://gitee.com/perrylink/dsh-data-quality)).

![dsh-data-quality real tool result card: expanded data_profile arguments and six-dimension DAMA scorecard in DeepSeek Harness Web UI](docs/assets/dsh-data-quality-tool-card-2026-12-13.png)

*Historical real capture (2026-12-13, DSH `dsh-v0.3.0-rc.1`): `data_profile` output on bundled `fixtures/dirty-fund-holdings.csv` showing 10 rows × 6 columns, 10.0% duplicate rate, mixed-type warnings, and the 6-dimension DAMA scorecard (completeness 96.7%, uniqueness 90.0%, validity 91.4%, consistency 87.9%, timeliness 100.0%, overall 93.2%).*

<!-- automd:npm-downloads -->
> npm total downloads: **18,909** (2026-08-19 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-08-19:2026-12-21/dsh-data-quality); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

## Introduction

`dsh-data-quality` is a deterministic data-quality plugin for DeepSeek Harness. All profiling, deduplication, schema contract checks, and 6-dimension DAMA scoring run in pure TypeScript inside the host process—providing 4 dedicated tools, the `/data-quality` command, the `data-quality-workflow` skill, the `ctx.dataQuality` service, offline HTML report export, and Web tool cards.

## Quick Start

1. Install the plugin into your target profile:

```sh
dsh plugin --profile web add dsh-data-quality
```

2. Restart the DSH profile.
3. Try a first prompt in chat: `/data-quality Run data_profile on ./data/sales.csv to generate a 6-dimension DAMA scorecard and flag dirty rows`, then follow up with `data_clean`, `data_verify`, or `data_report`.

## Core Capabilities

- **Deterministic 6-Dimension DAMA Scorecard**: Computes completeness, uniqueness, validity, consistency, timeliness, and accuracy in pure TypeScript (leaving accuracy undetermined when no schema contract is supplied).
- **Multi-Format Ingestion**: Supports CSV, TSV, JSON, JSONL, and `.gz` compressed files natively, plus Office workbooks when `ctx.officeKit` is installed.
- **Citation Verification & Report Diffing**: Exposes `verifyCitations`, `verifyCitationsIn`, and `compareReports` on `ctx.dataQuality` to verify numbers cited in prose against source data and track before/after cleaning gains.
- **Auditable Offline Reports & Web Cards**: `data_report` generates self-contained offline HTML reports with evidence row samples alongside structured Web UI tool cards.

## How It Works

![dsh-data-quality workflow: workspace files enter the pure TypeScript engine for profiling, cleaning, schema verification, and offline reporting while exposing ctx.dataQuality to peer plugins](docs/assets/dsh-data-quality-flow-v5-light.svg)

Files are parsed within `workspaceRoot` and `allowedExtensions` boundaries by a deterministic TypeScript engine. Every flagged issue retains bounded evidence rows (`evidenceRowLimit`), and reports can be persisted for cross-run comparison.

## Commands, Tools & UI

| Surface | Kind | Purpose |
|---|---|---|
| `data_profile` | Tool | Compute column profiles, mixed types, duplicates, and the 6-dimension DAMA scorecard |
| `data_clean` | Tool | Apply explicit deterministic cleaning rules and write a cleaned output file |
| `data_verify` | Tool | Validate data against a schema contract and quality gates |
| `data_report` | Tool | Produce traceable Markdown or offline HTML quality reports |
| `/data-quality` | Slash command | Trigger quick dataset checks and inspect stored reports |
| `data-quality-workflow` | Skill | Guide the model through a profile → verify → clean → re-verify loop |

## Configuration

The 7 most common configuration keys are listed below. For all 11 keys, types, and defaults, see [docs/configuration.md](docs/configuration.md).

| Key | Type | Default | Description |
|---|---|---|---|
| `enabled` | `boolean` | `true` | Enable data-quality tools, commands, and service |
| `maxRows` | `number` | `200000` | Maximum number of rows parsed per dataset |
| `maxFileSizeMB` | `number` | `50` | Maximum single-file size in megabytes |
| `evidenceRowLimit` | `number` | `20` | Maximum sample evidence rows attached per issue category |
| `allowedExtensions` | `string[]` | `[".csv", ".tsv", ".json", ".jsonl", ".gz"]` | Allowlist of readable file extensions |
| `workspaceRoot` | `string` | `""` | Root directory boundary for data access (defaults to active workspace) |
| `storeReports` | `boolean` | `true` | Persist generated reports for later `compareReports` comparisons |

## Security Boundaries, Permissions & Known Limitations

- **Declared Permissions**: `filesystem:read`, `filesystem:write`, `session:read`, `session:write`, `native-code:none`.
- **Path & Size Guardrails**: Reads are confined to `workspaceRoot` and `allowedExtensions`, and files exceeding `maxFileSizeMB` or `maxRows` are rejected early to prevent memory exhaustion.
- **Accuracy Precondition**: Without an explicit schema contract or ground-truth reference, the `accuracy` dimension remains undetermined rather than fabricating a score.

## Compatibility

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Protocol `harness-profile` · License `Apache-2.0`
<!-- /automd:compat -->

## Extensions & Advanced Usage

- **Cross-Plugin Citation Checks**: Downstream writing or research plugins can inject `ctx.dataQuality` and call `verifyCitationsIn` to verify numeric claims against source tables before finalizing output.
- **Office Workbook Integration**: When `ctx.officeKit` is present, `.xlsx` worksheets can be profiled and verified directly without manual CSV export.

## FAQ

**Q: Why is `accuracy` marked undetermined in `data_profile`?**
Accuracy requires an explicit schema contract or reference rule set; pass a contract to `data_verify` to evaluate accuracy.

**Q: Does `data_clean` overwrite the original file in place?**
By default it writes to a new output path and keeps the source file intact so `compareReports` can diff before-and-after metrics.

## Ecosystem & Interoperability

`dsh-data-quality` is part of the PerryLink DSH plugin family and composes cleanly with `dsh-office-kit` and `dsh-param-repair`. See the full 99-plugin catalog in [docs/family.md](docs/family.md).

## Development & License

```sh
pnpm install
pnpm run check
```

Licensed under [Apache-2.0](LICENSE).

<!-- automd:footer -->
