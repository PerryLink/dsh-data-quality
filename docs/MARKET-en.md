# Data Quality (`dsh-data-quality`)

Deterministic data profiling, cleaning, verification, and quality gates for DeepSeek Harness (DSH). All profiling, deduplication, schema contract checks, and 6-dimension DAMA scoring execute in pure TypeScript inside the host process — shipping `data_profile`, `data_clean`, `data_verify`, and `data_report` tools, the `/data-quality` command, the `data-quality-workflow` skill, the `ctx.dataQuality` service, offline HTML reports, and Web tool cards.

![dsh-data-quality real tool result card](assets/dsh-data-quality-tool-card-2026-12-13.png)

## Core Capabilities

- **Deterministic 6-Dimension DAMA Scorecard**: Computes completeness, uniqueness, validity, consistency, timeliness, and accuracy in pure TypeScript (leaving `accuracy` undetermined when no schema contract is supplied).
- **Multi-Format Ingestion**: Natively reads CSV, TSV, JSON, JSONL, and `.gz` archives, plus Office `.xlsx` workbooks when `ctx.officeKit` is installed.
- **Cross-Plugin Citation Verification & Report Diffing**: Exposes `verifyCitations`, `verifyCitationsIn`, and `compareReports` on `ctx.dataQuality` to verify numbers cited in prose against source data and track before/after cleaning gains.
- **Traceable Offline Reports & Web Cards**: Attaches bounded evidence rows (`evidenceRowLimit`) to each flagged issue, exports offline HTML reports, and renders structured Web UI tool cards.

## Try This First After Install

> `/data-quality Run data_profile on ./data/sales.csv to generate a 6-dimension DAMA scorecard and flag dirty rows`

## Security Boundaries & Permissions

- **Declared Permissions**: `filesystem:read`, `filesystem:write`, `session:read`, `session:write`, `native-code:none`.
- **Path & Size Guardrails**: Access stays inside `workspaceRoot` and `allowedExtensions`; files exceeding `maxFileSizeMB` (default `50`) or `maxRows` (default `200000`) are rejected early.
- **Non-Destructive Defaults**: `data_clean` writes cleaned output to a new path by default, keeping the original file intact for `compareReports`.
