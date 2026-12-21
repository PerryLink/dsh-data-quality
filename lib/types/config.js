/**
 * Config schema and resolution for `dsh-data-quality`. Every tunable is a
 * validated {@link Config} field changeable from cordis.yml; the resolution
 * step validates bounds so misconfiguration fails loud at mount.
 * @module dsh-data-quality/config
 */
import z from '@deepseek-ai/schemastery';
import { DATASET_EXTENSIONS, DEFAULT_ALLOWED_EXTENSIONS, isKnownDatasetExtension } from "./formats.js";
/** The six scorecard dimension ids, in report order (kept in sync with `scorecard.ts`). */
const SCORECARD_DIMENSIONS = ['completeness', 'uniqueness', 'validity', 'consistency', 'timeliness', 'accuracy'];
/** Equal-weight defaults for {@link ScorecardWeights}. */
const EQUAL_WEIGHTS = {
    completeness: 1,
    uniqueness: 1,
    validity: 1,
    consistency: 1,
    timeliness: 1,
    accuracy: 1,
};
/** Schemastery schema: the loader validates and fills defaults before `apply`. */
export const Config = z.object({
    enabled: z.boolean().default(true),
    maxRows: z.number().default(200_000),
    maxFileSizeMB: z.number().default(64),
    defaultTolerance: z.number().default(1e-9),
    evidenceRowLimit: z.number().default(20),
    allowedExtensions: z.array(z.string()).default([...DEFAULT_ALLOWED_EXTENSIONS]),
    workspaceRoot: z.string().default(''),
    storeReports: z.boolean().default(true),
    scorecardWeights: z
        .object({
        completeness: z.number().default(1),
        uniqueness: z.number().default(1),
        validity: z.number().default(1),
        consistency: z.number().default(1),
        timeliness: z.number().default(1),
        accuracy: z.number().default(1),
    })
        .default(EQUAL_WEIGHTS),
    maxReportsPerKind: z.number().default(0),
    timelinessMaxAgeDays: z.number().default(0),
});
/** Throw unless `value` is a positive safe integer. */
function assertPositiveInt(name, value) {
    if (!Number.isSafeInteger(value) || value <= 0) {
        throw new TypeError(`${name} must be a positive safe integer, got ${String(value)}`);
    }
}
/** Throw unless `value` is a finite number in `[min, max]`. */
function assertFiniteRange(name, value, min, max) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
        throw new TypeError(`${name} must be a finite number in [${min}, ${max}], got ${String(value)}`);
    }
}
/**
 * Validate raw values and fill explicit defaults. Invalid bounds throw here —
 * misconfiguration fails loud at mount even without the Schemastery loader.
 * @param config - raw (possibly partial) plugin config.
 * @returns the fully resolved config.
 */
export function resolveConfig(config = {}) {
    const maxRows = config.maxRows ?? 200_000;
    assertPositiveInt('maxRows', maxRows);
    const maxFileSizeMB = config.maxFileSizeMB ?? 64;
    assertFiniteRange('maxFileSizeMB', maxFileSizeMB, Number.MIN_VALUE, 1024);
    const defaultTolerance = config.defaultTolerance ?? 1e-9;
    assertFiniteRange('defaultTolerance', defaultTolerance, 0, 1);
    const evidenceRowLimit = config.evidenceRowLimit ?? 20;
    assertPositiveInt('evidenceRowLimit', evidenceRowLimit);
    const allowedExtensions = (config.allowedExtensions ?? [...DEFAULT_ALLOWED_EXTENSIONS]).map((ext) => {
        if (!/^(?:\.[a-z0-9]+)+$/u.test(ext)) {
            throw new TypeError(`allowedExtensions entries must be dot-prefixed lowercase extensions, got ${JSON.stringify(ext)}`);
        }
        if (!isKnownDatasetExtension(ext)) {
            throw new TypeError(`allowedExtensions entry ${JSON.stringify(ext)} is not a supported dataset extension; choose from ${DATASET_EXTENSIONS.map((entry) => entry.extension).join(', ')}`);
        }
        return ext;
    });
    if (allowedExtensions.length === 0) {
        throw new TypeError('allowedExtensions must not be empty');
    }
    const scorecardWeights = resolveScorecardWeights(config.scorecardWeights);
    const maxReportsPerKind = config.maxReportsPerKind ?? 0;
    if (!Number.isSafeInteger(maxReportsPerKind) || maxReportsPerKind < 0) {
        throw new TypeError(`maxReportsPerKind must be a non-negative safe integer, got ${String(maxReportsPerKind)}`);
    }
    const timelinessMaxAgeDays = config.timelinessMaxAgeDays ?? 0;
    if (!Number.isFinite(timelinessMaxAgeDays) || timelinessMaxAgeDays < 0) {
        throw new TypeError(`timelinessMaxAgeDays must be a non-negative finite number, got ${String(timelinessMaxAgeDays)}`);
    }
    return {
        enabled: config.enabled ?? true,
        maxRows,
        maxFileSizeMB,
        defaultTolerance,
        evidenceRowLimit,
        allowedExtensions,
        workspaceRoot: config.workspaceRoot ?? '',
        storeReports: config.storeReports ?? true,
        scorecardWeights,
        maxReportsPerKind,
        timelinessMaxAgeDays,
    };
}
/** Resolve scorecard weights, filling defaults and rejecting non-negative violations loudly. */
function resolveScorecardWeights(weights = {}) {
    const out = {};
    for (const dimension of SCORECARD_DIMENSIONS) {
        const value = weights[dimension] ?? 1;
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
            throw new TypeError(`scorecardWeights.${dimension} must be a non-negative finite number, got ${String(value)}`);
        }
        out[dimension] = value;
    }
    return out;
}
//# sourceMappingURL=config.js.map