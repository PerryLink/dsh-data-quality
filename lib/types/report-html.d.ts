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
import type { ProfileReport } from './profile.js';
import type { VerifyReport } from './verify.js';
import type { CitationCheckPersisted } from './service.js';
/** Minimal structural view of a clean report's per-rule audit + row contract. */
export interface CleanReportHtml {
    readonly inputRows: number;
    readonly outputRows: number;
    readonly logs: ReadonlyArray<{
        readonly rule: string;
        readonly affectedRows: number;
        readonly detail: string;
    }>;
    readonly schemaVersion?: number;
    readonly workspace?: string;
    readonly source?: {
        readonly sha256: string;
    };
    readonly generatedAt?: number;
}
/**
 * Render a profile report as a self-contained offline HTML document.
 * @param report - the profile report (already persisted/returned by data_profile).
 * @returns the complete single-file HTML.
 */
export declare function renderProfileHtml(report: ProfileReport): string;
/**
 * Render a clean report as a self-contained offline HTML document (the
 * per-rule cleaning summary table).
 * @param report - the clean report (logs + input/output row counts).
 * @param dataset - the dataset label for the document title.
 * @returns the complete single-file HTML.
 */
export declare function renderCleanHtml(report: CleanReportHtml, dataset: string): string;
/**
 * Render a verify report as a self-contained offline HTML document.
 * @param report - persisted verify report.
 * @returns the complete single-file HTML.
 */
export declare function renderVerifyHtml(report: VerifyReport): string;
/**
 * Render a persisted citation-check report as a self-contained HTML document.
 * @param report - persisted citations report.
 * @returns the complete single-file HTML.
 */
export declare function renderCitationsHtml(report: CitationCheckPersisted): string;
//# sourceMappingURL=report-html.d.ts.map