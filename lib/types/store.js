/**
 * Durable report storage over the harness storage domain. The `data_quality`
 * domain keeps one record per profile/clean/verify/citations run, keyed by an
 * injected timestamp plus a path fingerprint, so reports survive a restart
 * and stay queryable without touching the session log.
 * @module dsh-data-quality/store
 */
import z from 'zod';
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain';
import { pathFingerprint } from "./dataset.js";
/** The persisted report kinds in display/canonical order. */
export const REPORT_KINDS = ['profile', 'clean', 'clean-diff', 'verify', 'citations'];
/** Zod schema of one persisted report record (durable-boundary validation). */
export const reportRecordSchema = z.object({
    kind: z.enum(REPORT_KINDS),
    at: z.number().int().nonnegative(),
    dataset: z.string(),
    report: z.record(z.string(), z.unknown()),
    workspace: z.string().optional(),
    sourceSha256: z.string().optional(),
    sourceBytes: z.number().int().nonnegative().optional(),
    schemaSha256: z.string().optional(),
    schemaVersion: z.number().int().nonnegative().optional(),
    sequence: z.number().int().nonnegative().optional(),
});
/** The `dsh-data-quality` storage-domain declaration. */
export const dataQualityDomainSpec = defineDomain({
    name: 'data_quality',
    version: 1,
    tables: {
        reports: domainTable(reportRecordSchema),
    },
});
/** Well-formed report-key shape: `<17-digit timestamp>-<kind>-<8-hex fingerprint>`. */
const REPORT_KEY_PATTERN = /^\d{17}-(?:profile|clean|verify|citations|clean-diff)-[0-9a-f]{8}$/u;
/**
 * Whether `key` is a well-formed, path-safe storage report key. Rejects any
 * key with separators, traversal, or unexpected characters before it can be
 * handed to the storage backend.
 * @param key - candidate report key.
 * @returns whether the key matches the deterministic report-key format.
 */
export function isValidReportKey(key) {
    return REPORT_KEY_PATTERN.test(key);
}
/** Pad to two digits for the key timestamp. */
function pad2(value) {
    return String(value).padStart(2, '0');
}
/**
 * Build the storage key for one run: `YYYYMMDDHHmmssSSS-<kind>-<pathFp>`.
 * UTC digits keep the key timezone-independent and filename-safe everywhere.
 * @param record - the report envelope.
 * @returns the deterministic key.
 */
export function reportKeyOf(record) {
    const date = new Date(record.at);
    const stamp = `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
        `${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}${String(date.getUTCMilliseconds()).padStart(3, '0')}`;
    const identity = record.workspace === undefined &&
        record.sourceSha256 === undefined &&
        record.sequence === undefined
        ? record.dataset
        : [record.workspace ?? '', record.dataset, record.sourceSha256 ?? '', record.sequence ?? ''].join('\0');
    return `${stamp}-${record.kind}-${pathFingerprint(identity)}`;
}
//# sourceMappingURL=store.js.map