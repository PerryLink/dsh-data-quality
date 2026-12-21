/**
 * Shared JSON-Schema spec for the profile report's canonical value, reused by
 * `data_profile` (its output) and `data_clean` (the `diffPreview` before/after
 * snapshots). One source of truth so the two tools never drift.
 * @module dsh-data-quality/tools-profile-report-schema
 */
const SCORECARD_DIMENSION_NAMES = ['completeness', 'uniqueness', 'validity', 'consistency', 'timeliness', 'accuracy'];
/** Source-identity schema shared by reports and tool outputs. */
export const SOURCE_INFO_SCHEMA = {
    type: 'object',
    properties: {
        sha256: { type: 'string', required: true },
        bytes: { type: 'number', required: true },
        format: { type: 'string', enum: ['csv', 'tsv', 'json', 'jsonl', 'xlsx', 'xls', 'ods'], required: true },
        extension: { type: 'string', required: true },
        compressed: { type: 'boolean', required: true },
        conversion: {
            type: 'object',
            properties: {
                format: { type: 'string', enum: ['csv'], required: true },
                sheet: { type: 'string' },
                sha256: { type: 'string', required: true },
                bytes: { type: 'number', required: true },
                label: { type: 'string', required: true },
            },
            additionalProperties: false,
        },
    },
    additionalProperties: false,
};
/** Schema-evaluation result schema used by verify reports and tool outputs. */
export const SCHEMA_EVALUATION_SCHEMA = {
    type: 'object',
    properties: {
        passed: { type: 'boolean', required: true },
        score: { oneOf: [{ type: 'number' }, { type: 'null' }], required: true },
        passedChecks: { type: 'number', required: true },
        totalChecks: { type: 'number', required: true },
        checks: {
            type: 'array',
            required: true,
            items: {
                type: 'object',
                properties: {
                    check: {
                        type: 'string',
                        enum: ['column-present', 'extra-column', 'type', 'not-null', 'unique', 'range', 'pattern', 'enum'],
                        required: true,
                    },
                    column: { type: 'string' },
                    passed: { type: 'boolean', required: true },
                    checkedCount: { type: 'number', required: true },
                    failedCount: { type: 'number', required: true },
                    score: { type: 'number', required: true },
                    note: { type: 'string' },
                    evidence: {
                        type: 'array',
                        required: true,
                        items: {
                            type: 'object',
                            properties: {
                                rowIndex: { type: 'number', required: true },
                                values: { type: 'json', required: true },
                            },
                            additionalProperties: false,
                        },
                    },
                },
                additionalProperties: false,
            },
        },
    },
    additionalProperties: false,
};
/** One column card's schema. */
export const COLUMN_PROFILE_SCHEMA = {
    type: 'object',
    properties: {
        name: { type: 'string', required: true },
        inferredType: { type: 'string', enum: ['number', 'date', 'boolean', 'string', 'empty', 'mixed'], required: true },
        missing: { type: 'number', required: true },
        missingRate: { type: 'number', required: true },
        unique: { type: 'number', required: true },
        numeric: {
            type: 'object',
            properties: {
                count: { type: 'number', required: true },
                distinct: { type: 'number', required: true },
                min: { type: 'number', required: true },
                max: { type: 'number', required: true },
                mean: { type: 'number', required: true },
                median: { type: 'number', required: true },
                p25: { type: 'number', required: true },
                p75: { type: 'number', required: true },
                outliers: { type: 'number', required: true },
                sum: { type: 'number', required: true },
                stddev: { type: 'number', required: true },
            },
            additionalProperties: false,
        },
        date: {
            type: 'object',
            properties: {
                count: { type: 'number', required: true },
                min: { type: 'string', required: true },
                max: { type: 'string', required: true },
                formats: { type: 'json', required: true },
            },
            additionalProperties: false,
        },
        string: {
            type: 'object',
            properties: {
                count: { type: 'number', required: true },
                minLength: { type: 'number', required: true },
                maxLength: { type: 'number', required: true },
                whitespaceCells: { type: 'number', required: true },
            },
            additionalProperties: false,
        },
        suspectedMissing: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    value: { type: 'string', required: true },
                    count: { type: 'number', required: true },
                },
                additionalProperties: false,
            },
        },
        topValues: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    value: { type: 'string', required: true },
                    count: { type: 'number', required: true },
                },
                additionalProperties: false,
            },
        },
        notes: { type: 'array', items: { type: 'string' }, required: true },
    },
    additionalProperties: false,
};
/** The full profile report's schema. */
export const PROFILE_REPORT_SCHEMA = {
    type: 'object',
    properties: {
        schemaVersion: { type: 'number', required: true },
        dataset: { type: 'string', required: true },
        workspace: { type: 'string' },
        rowCount: { type: 'number', required: true },
        sampled: { type: 'boolean', required: true },
        profiledRows: { type: 'number', required: true },
        columnCount: { type: 'number', required: true },
        duplicateRows: { type: 'number', required: true },
        duplicateRate: { type: 'number', required: true },
        duplicateSampleRowIndexes: { type: 'array', items: { type: 'number' }, required: true },
        scorecard: {
            type: 'object',
            properties: {
                overall: { oneOf: [{ type: 'number' }, { type: 'null' }], required: true },
                weightedOverall: { oneOf: [{ type: 'number' }, { type: 'null' }], required: true },
                dimensions: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            name: { type: 'string', enum: [...SCORECARD_DIMENSION_NAMES], required: true },
                            score: { oneOf: [{ type: 'number' }, { type: 'null' }], required: true },
                            note: { type: 'string', required: true },
                        },
                        additionalProperties: false,
                    },
                    required: true,
                },
            },
            additionalProperties: false,
            required: true,
        },
        encoding: {
            type: 'object',
            properties: {
                bom: { oneOf: [{ type: 'string' }, { type: 'null' }], required: true },
                validUtf8: { type: 'boolean', required: true },
                sourceEncoding: { type: 'string', enum: ['utf-8', 'gbk'], required: true },
            },
            additionalProperties: false,
        },
        source: SOURCE_INFO_SCHEMA,
        schemaSha256: { type: 'string' },
        generatedAt: { type: 'number', required: true },
        reportKey: { type: 'string' },
        columns: { type: 'array', items: COLUMN_PROFILE_SCHEMA, required: true },
    },
    additionalProperties: false,
};
//# sourceMappingURL=profile-report-schema.js.map