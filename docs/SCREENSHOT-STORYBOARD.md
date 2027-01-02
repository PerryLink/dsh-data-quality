# Screenshot Storyboard — `dsh-data-quality`

## Existing Visual Assets (Preserved)

1. **`docs/assets/dsh-data-quality-tool-card-2026-12-13.png`**
   - **Role**: Primary hero visual in `README*.md` and `docs/MARKET-{zh,en}.md`.
   - **Focus**: Real DSH Web UI tool card showing `data_profile` on `fixtures/dirty-fund-holdings.csv` (10 rows × 6 columns, 10.0% duplicates, mixed-type warnings, and the 6-dimension DAMA scorecard).
2. **`docs/assets/dsh-data-quality-flow-v5-light.svg`** (and dark/v1/evidence/hero `.webp`/`.png`/`.gif` assets)
   - **Role**: Architecture & workflow diagram illustrating pure TypeScript profiling, cleaning, schema contract verification, offline HTML reporting, and `ctx.dataQuality` cross-plugin service.

## Planned Capture / Refresh Guidelines

- **Viewport**: 1440×900 desktop window, light theme, using sanitized synthetic fixtures (`fixtures/dirty-fund-holdings.csv`).
- **Shot A (DAMA Scorecard Card)**: Expanded `data_profile` tool card with 6-dimension DAMA scores and row-level evidence samples.
- **Shot B (Before/After Report Diff)**: `data_clean` followed by `data_report` / `compareReports` showing quality score deltas without overwriting the source CSV.
