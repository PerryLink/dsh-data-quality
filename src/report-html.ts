/**
 * Self-contained offline HTML renderers for persisted data-quality reports.
 *
 * `data_report` (with `format: html`) turns a profile or clean report into a
 * single `.html` file that opens offline: every style rule and every script is
 * inlined, there are no external requests (no CDN, no `<link>`, no `<script
 * src>`), and all dataset values are HTML-escaped before they reach the
 * markup. The document carries the DAMA six-dimension scorecard, the
 * per-column profile summary, the per-rule cleaning summary, verification
 * evidence, and citation-check results.
 *
 * Pure and deterministic: the only clock is the report's own `generatedAt`;
 * nothing here reads the filesystem or the network.
 * @module dsh-data-quality/report-html
 */

import type { ProfileReport } from './profile.ts'
import type { VerifyReport } from './verify.ts'
import type { CitationCheckPersisted } from './service.ts'
import { REPORT_SCHEMA_VERSION } from './version.ts'

/** Minimal structural view of a clean report's per-rule audit + row contract. */
export interface CleanReportHtml {
  readonly inputRows: number
  readonly outputRows: number
  readonly logs: ReadonlyArray<{ readonly rule: string; readonly affectedRows: number; readonly detail: string }>
  readonly schemaVersion?: number
  readonly workspace?: string
  readonly source?: { readonly sha256: string }
  readonly generatedAt?: number
}

/** Escape text for safe embedding in an HTML document. */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Render a 0..1 rate as a percentage string, or `—` when undetermined. */
function pct(score: number | null): string {
  return score === null ? '—' : `${(score * 100).toFixed(1)}%`
}

/** Render the report identity line shared by HTML documents. */
function identityMeta(report: {
  readonly workspace?: string | undefined
  readonly source?: { readonly sha256: string } | undefined
  readonly generatedAt?: number | undefined
}): string {
  const parts: string[] = []
  if (report.generatedAt !== undefined) parts.push(`generated ${new Date(report.generatedAt).toISOString()}`)
  if (report.workspace !== undefined) parts.push(`workspace ${report.workspace}`)
  if (report.source !== undefined) parts.push(`source sha256 ${report.source.sha256.slice(0, 16)}…`)
  return parts.join(' · ')
}

/** The shared document shell: inline CSS + inline JS, no external requests. */
function shell(title: string, body: string, script: string): string {
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    `<title>${escapeHtml(title)}</title>`,
    '<style>',
    '  :root { --ink: #1a1f2e; --muted: #6b7280; --line: #e5e7eb; --accent: #0f766e; --fail: #b91c1c; --warn: #b45309; --pass: #15803d; }',
    '  * { box-sizing: border-box; }',
    '  body { margin: 0; padding: 24px; font: 14px/1.5 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--ink); background: #f8fafc; }',
    '  header { margin-bottom: 20px; }',
    '  h1 { font-size: 20px; margin: 0 0 4px; }',
    '  .meta { color: var(--muted); font-size: 12px; }',
    '  section { background: #fff; border: 1px solid var(--line); border-radius: 8px; padding: 16px 20px; margin-bottom: 16px; }',
    '  h2 { font-size: 15px; margin: 0 0 12px; }',
    '  table { border-collapse: collapse; width: 100%; font-size: 13px; }',
    '  th, td { text-align: left; padding: 6px 10px; border-top: 1px solid var(--line); vertical-align: top; }',
    '  th { color: var(--muted); font-weight: 600; }',
    '  .score-cell { font-variant-numeric: tabular-nums; }',
    '  .dim-fail { color: var(--fail); font-weight: 600; }',
    '  .dim-warn { color: var(--warn); }',
    '  .dim-pass { color: var(--pass); }',
    '  .dim-undetermined { color: var(--muted); }',
    '  button { cursor: pointer; font: inherit; }',
    '</style>',
    '</head>',
    '<body>',
    body,
    '<script>',
    script,
    '</script>',
    '</body>',
    '</html>',
    '',
  ].join('\n')
}

/** The DAMA six-dimension scorecard section. */
function scorecardSection(report: ProfileReport): string {
  const rows = report.scorecard.dimensions.map((dimension) => {
    const cls = dimension.score === null
      ? 'dim-undetermined'
      : dimension.score >= 0.9 ? 'dim-pass'
        : dimension.score >= 0.7 ? 'dim-warn'
          : 'dim-fail'
    return `<tr><td>${escapeHtml(dimension.name)}</td><td class="score-cell ${cls}">${pct(dimension.score)}</td><td>${escapeHtml(dimension.note)}</td></tr>`
  }).join('\n')
  const overall = report.scorecard.overall
  const weighted = report.scorecard.weightedOverall
  return [
    '<section>',
    '<h2>DAMA six-dimension quality scorecard</h2>',
    '<table>',
    '<thead><tr><th>Dimension</th><th>Score</th><th>Note</th></tr></thead>',
    '<tbody>',
    rows,
    '</tbody>',
    '</table>',
    `<p class="meta" id="summary-text">overall ${pct(overall)} · weighted ${pct(weighted)}</p>`,
    '</section>',
  ].join('\n')
}

/** The per-column profile summary table. */
function columnsSection(report: ProfileReport): string {
  const rows = report.columns.map((column) => {
    const numeric = column.numeric
    const numericCell = numeric === undefined
      ? '—'
      : `min ${numeric.min} · p25 ${numeric.p25} · median ${numeric.median} · p75 ${numeric.p75} · max ${numeric.max} · mean ${numeric.mean}${numeric.outliers > 0 ? ` · ${numeric.outliers} IQR outliers` : ''}`
    const top = column.topValues === undefined
      ? '—'
      : column.topValues.map((entry) => `${escapeHtml(entry.value)} ×${entry.count}`).join(', ')
    const notes = column.notes.length === 0 ? '' : `<p class="meta">${column.notes.map(escapeHtml).join('; ')}</p>`
    return [
      '<tr>',
      `<td>${escapeHtml(column.name)}</td>`,
      `<td>${escapeHtml(column.inferredType)}</td>`,
      `<td class="score-cell">${column.missing}</td>`,
      `<td class="score-cell">${(column.missingRate * 100).toFixed(1)}%</td>`,
      `<td class="score-cell">${column.unique}</td>`,
      `<td>${numericCell}</td>`,
      `<td>${top}</td>`,
      `<td>${notes}</td>`,
      '</tr>',
    ].join('')
  }).join('\n')
  return [
    '<section>',
    '<h2>Column profile</h2>',
    '<table>',
    '<thead><tr><th>Column</th><th>Type</th><th>Missing</th><th>Missing rate</th><th>Unique</th><th>Numeric distribution</th><th>Top values</th><th>Notes</th></tr></thead>',
    '<tbody>',
    rows,
    '</tbody>',
    '</table>',
    '</section>',
  ].join('\n')
}

/**
 * Render a profile report as a self-contained offline HTML document.
 * @param report - the profile report (already persisted/returned by data_profile).
 * @returns the complete single-file HTML.
 */
export function renderProfileHtml(report: ProfileReport): string {
  const identity = identityMeta({ workspace: report.workspace, source: report.source })
  const body = [
    '<header>',
    `<h1>Data profile: ${escapeHtml(report.dataset)}</h1>`,
    `<p class="meta">${report.rowCount} rows × ${report.columnCount} columns · generated ${new Date(report.generatedAt).toISOString()} · schema v${REPORT_SCHEMA_VERSION} · report ${report.reportKey ?? '(unpersisted)'}${identity === '' ? '' : ` · ${identity}`}</p>`,
    '<button id="copy-summary" type="button">Copy summary</button>',
    '</header>',
    scorecardSection(report),
    columnsSection(report),
  ].join('\n')
  const script = [
    "const button = document.getElementById('copy-summary');",
    'if (button) {',
    '  button.addEventListener("click", () => {',
    '    const text = document.getElementById("summary-text");',
    '    if (text && navigator.clipboard) navigator.clipboard.writeText(text.textContent || "");',
    '  });',
    '}',
  ].join('\n')
  return shell(`Data profile: ${report.dataset}`, body, script)
}

/** The per-rule cleaning summary table (for clean/clean-diff reports). */
function cleaningSection(report: CleanReportHtml): string {
  const rows = report.logs.map((log) => {
    return `<tr><td>${escapeHtml(log.rule)}</td><td class="score-cell">${log.affectedRows}</td><td>${escapeHtml(log.detail)}</td></tr>`
  }).join('\n')
  const removed = report.inputRows - report.outputRows
  return [
    '<section>',
    '<h2>Cleaning summary</h2>',
    `<p class="meta" id="summary-text">input ${report.inputRows} rows · output ${report.outputRows} rows · removed ${removed} rows</p>`,
    '<table>',
    '<thead><tr><th>Rule</th><th>Affected rows</th><th>Detail</th></tr></thead>',
    '<tbody>',
    rows,
    '</tbody>',
    '</table>',
    '</section>',
  ].join('\n')
}

/**
 * Render a clean report as a self-contained offline HTML document (the
 * per-rule cleaning summary table).
 * @param report - the clean report (logs + input/output row counts).
 * @param dataset - the dataset label for the document title.
 * @returns the complete single-file HTML.
 */
export function renderCleanHtml(report: CleanReportHtml, dataset: string): string {
  const body = [
    '<header>',
    `<h1>Cleaning report: ${escapeHtml(dataset)}</h1>`,
    `<p class="meta">schema v${REPORT_SCHEMA_VERSION}${identityMeta(report) === '' ? '' : ` · ${identityMeta(report)}`}</p>`,
    '</header>',
    cleaningSection(report),
  ].join('\n')
  const script = "// no interactive behavior needed; everything renders without external requests\n"
  return shell(`Cleaning report: ${dataset}`, body, script)
}

/** Status label with a stable CSS class. */
function verdictCell(passed: boolean): string {
  return `<td class="${passed ? 'dim-pass' : 'dim-fail'}">${passed ? 'PASS' : 'FAIL'}</td>`
}

/** Render one array of values as an escaped line. */
function evidenceLine(values: Record<string, unknown>): string {
  return Object.entries(values).map(([column, value]) => `${column}=${JSON.stringify(value)}`).join(', ')
}

/**
 * Render a verify report as a self-contained offline HTML document.
 * @param report - persisted verify report.
 * @returns the complete single-file HTML.
 */
export function renderVerifyHtml(report: VerifyReport): string {
  const ruleRows = report.rules.map((rule) => {
    const evidence = rule.evidence.length === 0
      ? '—'
      : `<details><summary>${rule.evidence.length} row(s)</summary><pre>${rule.evidence.map((row) => `row ${row.rowIndex}: ${escapeHtml(evidenceLine(row.values))}`).join('\n')}</pre></details>`
    return [
      '<tr>',
      `<td>${rule.ruleIndex}</td>`,
      `<td>${escapeHtml(rule.rule)}</td>`,
      verdictCell(rule.passed),
      `<td class="score-cell">${rule.failedCount}/${rule.checkedCount}</td>`,
      `<td>${evidence}</td>`,
      '</tr>',
    ].join('')
  }).join('\n')
  const expectationRows = report.expectations.map((expectation) =>
    `<tr><td>${escapeHtml(expectation.metric)}${expectation.column === undefined ? '' : `(${escapeHtml(expectation.column)})`}</td>` +
    `<td class="score-cell">${expectation.actual}</td><td>${escapeHtml(expectation.comparator ?? '==')}</td>` +
    `<td class="score-cell">${expectation.expected}</td>` +
    ((expectation.comparator ?? '==') === '==' ? `<td class="score-cell">${expectation.tolerance}</td>` : '<td>—</td>') +
    `${verdictCell(expectation.passed)}</tr>`).join('\n')
  const schemaSection = report.schema === undefined ? '' : [
    '<section>',
    `<h2>Schema conformance — ${report.schema.passed ? 'PASS' : 'FAIL'} (${report.schema.passedChecks}/${report.schema.totalChecks} checks${report.schema.score === null ? '' : `, score ${(report.schema.score * 100).toFixed(1)}%`})</h2>`,
    `<p class="meta">schema sha256 ${escapeHtml(report.schemaSha256 ?? '(unavailable)')}</p>`,
    '<table>',
    '<thead><tr><th>Check</th><th>Column</th><th>Result</th><th>Failed/checked</th><th>Note / evidence</th></tr></thead>',
    '<tbody>',
    report.schema.checks.map((check) => `<tr><td>${escapeHtml(check.check)}</td><td>${escapeHtml(check.column ?? '—')}</td>${verdictCell(check.passed)}<td class="score-cell">${check.failedCount}/${check.checkedCount}</td><td>${escapeHtml(check.note ?? '')}${check.evidence.length === 0 ? '' : `<details><summary>${check.evidence.length} row(s)</summary><pre>${check.evidence.map((row) => `row ${row.rowIndex}: ${escapeHtml(evidenceLine(row.values))}`).join('\n')}</pre></details>`}</td></tr>`).join('\n'),
    '</tbody>',
    '</table>',
    '</section>',
  ].join('\n')
  const body = [
    '<header>',
    `<h1>Verification: ${escapeHtml(report.dataset)} — ${report.passed ? 'PASSED' : 'FAILED'}</h1>`,
    `<p class="meta">${report.rowCount} rows · generated ${new Date(report.generatedAt).toISOString()} · schema v${REPORT_SCHEMA_VERSION}${identityMeta({ workspace: report.workspace, source: report.source }) === '' ? '' : ` · ${identityMeta({ workspace: report.workspace, source: report.source })}`}</p>`,
    '</header>',
    '<section>',
    '<h2>Summary</h2>',
    `<p class="meta" id="summary-text">rules ${report.rules.filter((rule) => rule.passed).length}/${report.rules.length} passed · expectations ${report.expectations.filter((expectation) => expectation.passed).length}/${report.expectations.length} passed` +
      (report.schema === undefined ? '' : ` · schema ${report.schema.passedChecks}/${report.schema.totalChecks}`) + '</p>',
    '</section>',
    '<section>',
    '<h2>Rule results</h2>',
    '<table>',
    '<thead><tr><th>#</th><th>Rule</th><th>Result</th><th>Failed/checked</th><th>Evidence</th></tr></thead>',
    '<tbody>',
    ruleRows,
    '</tbody>',
    '</table>',
    '</section>',
    report.expectations.length === 0 ? '' : [
      '<section>',
      '<h2>Metric expectations</h2>',
      '<table>',
      '<thead><tr><th>Metric</th><th>Actual</th><th>Op</th><th>Expected</th><th>Tolerance</th><th>Result</th></tr></thead>',
      '<tbody>',
      expectationRows,
      '</tbody>',
      '</table>',
      '</section>',
    ].join('\n'),
    schemaSection,
  ].join('\n')
  return shell(`Verification: ${report.dataset}`, body, "// no interactive behavior needed; everything renders without external requests\n")
}

/**
 * Render a persisted citation-check report as a self-contained HTML document.
 * @param report - persisted citations report.
 * @returns the complete single-file HTML.
 */
export function renderCitationsHtml(report: CitationCheckPersisted): string {
  const rows = report.results.map((result) => [
    '<tr>',
    `<td>${escapeHtml(result.id)}</td>`,
    `<td class="${result.status === 'verified' ? 'dim-pass' : result.status === 'mismatch' ? 'dim-fail' : 'dim-warn'}">${escapeHtml(result.status)}</td>`,
    `<td>${result.actual === undefined ? '—' : escapeHtml(String(result.actual))}</td>`,
    `<td>${escapeHtml(result.note ?? '')}</td>`,
    '</tr>',
  ].join('')).join('\n')
  const body = [
    '<header>',
    `<h1>Citation check: ${escapeHtml(report.dataset)}</h1>`,
    `<p class="meta">checked ${report.checked} · verified ${report.verified} · mismatch ${report.mismatched} · not-found ${report.notFound} · unverifiable ${report.unverifiable} · generated ${new Date(report.generatedAt).toISOString()}</p>`,
    '</header>',
    '<section>',
    '<h2>Citations</h2>',
    '<table>',
    '<thead><tr><th>Id</th><th>Status</th><th>Actual</th><th>Note</th></tr></thead>',
    '<tbody>',
    rows,
    '</tbody>',
    '</table>',
    '</section>',
  ].join('\n')
  return shell(`Citation check: ${report.dataset}`, body, "// no interactive behavior needed; everything renders without external requests\n")
}
