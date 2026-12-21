/**
 * The `data_verify` model tool: declarative verification rules through
 * `ctx.dataQuality.verifyDataset`. A failing dataset is a normal result
 * (`passed: false` with evidence), never a tool error.
 * @module dsh-data-quality/tools/verify
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { renderVerifyText } from "../verify.js";
import { SCHEMA_EVALUATION_SCHEMA, SOURCE_INFO_SCHEMA } from "./profile-report-schema.js";
import { SHEET_PARAM_DESCRIPTION, TABLE_SCHEMA_PARAM } from "./schema-dsl.js";
import { presentationJson, verifyPresentationMeta } from "../presentation.js";
import { workspaceOf } from "./shared.js";
const EXPECTATION_METRICS = ['rowCount', 'columnSum', 'columnMean', 'uniqueCount', 'nullCount', 'missingRate', 'duplicateRate', 'distinctCount', 'columnCount', 'schemaConformance'];
const EXPECTATION_SCHEMA = {
    type: 'array',
    items: {
        type: 'object',
        properties: {
            metric: { type: 'string', enum: [...EXPECTATION_METRICS], required: true, description: 'Metric to reconcile: rowCount/columnSum/columnMean/uniqueCount/nullCount/missingRate/duplicateRate/distinctCount/columnCount/schemaConformance.' },
            column: { type: 'string', description: 'Required for the column-addressed metrics; omitted for rowCount/duplicateRate/columnCount/schemaConformance.' },
            expected: { type: 'number', required: true, description: 'The expected value to reconcile against.' },
            tolerance: { type: 'number', description: 'Optional relative tolerance in [0, 1] for comparator "=="; defaults to defaultTolerance.' },
            comparator: { type: 'string', enum: ['==', '<=', '>=', '<', '>'], description: 'Comparison operator against expected; default "==".' },
        },
        additionalProperties: false,
        description: 'Reconcile a deterministic computed metric against an expected value with relative tolerance or a threshold comparator.',
    },
    description: 'Optional metric expectations; each yields passed true or passed false with actual/expected/tolerance detail.',
};
const EXPECTATION_RESULT_SCHEMA = {
    type: 'array',
    items: {
        type: 'object',
        properties: {
            metric: { type: 'string', enum: [...EXPECTATION_METRICS], required: true },
            column: { type: 'string' },
            expected: { type: 'number', required: true },
            actual: { type: 'number', required: true },
            tolerance: { type: 'number', required: true },
            comparator: { type: 'string', enum: ['==', '<=', '>=', '<', '>'], required: true },
            passed: { type: 'boolean', required: true },
        },
        additionalProperties: false,
    },
};
const VERIFY_RULE_SCHEMA = {
    type: 'array',
    items: {
        oneOf: [
            {
                type: 'object',
                properties: {
                    rule: { type: 'string', const: 'not-null', required: true },
                    column: { type: 'string', required: true },
                },
                additionalProperties: false,
                description: 'Fail rows where the column is missing (null/empty/whitespace).',
            },
            {
                type: 'object',
                properties: {
                    rule: { type: 'string', const: 'unique', required: true },
                    columns: { type: 'array', items: { type: 'string' }, required: true, description: 'Key columns; every row whose key repeats fails.' },
                },
                additionalProperties: false,
                description: 'Fail rows whose key-column combination appears more than once.',
            },
            {
                type: 'object',
                properties: {
                    rule: { type: 'string', const: 'range', required: true },
                    column: { type: 'string', required: true },
                    min: { type: 'number' },
                    max: { type: 'number' },
                },
                additionalProperties: false,
                description: 'Fail rows where the numeric cell is missing, unparseable, or outside [min, max] (inclusive; at least one bound required).',
            },
            {
                type: 'object',
                properties: {
                    rule: { type: 'string', const: 'regex', required: true },
                    column: { type: 'string', required: true },
                    pattern: { type: 'string', required: true },
                    flags: { type: 'string', description: 'Optional JS regex flags, e.g. "i".' },
                },
                additionalProperties: false,
                description: 'Fail rows where the cell is missing or does not match the pattern (full JS regex semantics; pattern length is capped and nested quantifiers are rejected).',
            },
            {
                type: 'object',
                properties: {
                    rule: { type: 'string', const: 'enum', required: true },
                    column: { type: 'string', required: true },
                    values: { type: 'array', items: { type: 'string' }, required: true },
                },
                additionalProperties: false,
                description: 'Fail rows where the trimmed cell text is not one of the allowed values.',
            },
            {
                type: 'object',
                properties: {
                    rule: { type: 'string', const: 'cross-column', required: true },
                    left: { type: 'string', required: true, description: 'Left column name.' },
                    op: { type: 'string', enum: ['<', '<=', '==', '!=', '>=', '>'], required: true },
                    rightColumn: { type: 'string', description: 'Compare against another column…' },
                    value: { oneOf: [{ type: 'number' }, { type: 'string' }], description: '…or against this literal (exactly one of rightColumn/value).' },
                },
                additionalProperties: false,
                description: 'Compare two columns (e.g. startDate < endDate) or a column against a literal. Numeric when both sides parse, string equality for ==/!= otherwise.',
            },
            {
                type: 'object',
                properties: {
                    rule: { type: 'string', const: 'freshness', required: true },
                    column: { type: 'string', required: true, description: 'Date column (YYYY-MM-DD, YYYY/MM/DD, or ISO datetime).' },
                    maxAgeDays: { type: 'number', required: true, description: 'Fail rows whose date is older than this many days before asOf.' },
                    asOf: { type: 'string', description: 'Reference date; defaults to the current date.' },
                },
                additionalProperties: false,
                description: 'Fail rows whose date cell is missing, unparseable, or older than maxAgeDays before asOf.',
            },
        ],
    },
    description: 'Verification rules; a missing cell fails every rule that reads it.',
};
/**
 * Build the `data_verify` tool definition against a mounted service.
 * @param service - the mounted ctx.dataQuality implementation.
 * @param ctx - plugin context (optional working-directory lookup).
 * @returns the tool definition to register.
 */
export function defineVerifyTool(service, ctx) {
    return defineTool({
        name: 'data_verify',
        description: [
            'Verify a workspace CSV/TSV/JSON/JSONL dataset (optionally gzip-compressed; Office workbooks when ctx.officeKit is mounted) against declarative quality rules and/or a table schema with deterministic TypeScript computation (no mental math).',
            'Rules: not-null, unique (column group), range (numeric bounds), regex, enum, cross-column (e.g. startDate < endDate), freshness (date column within N days of asOf). A missing cell fails every rule that reads it.',
            'Pass schema (or schemaPath) for contract checks: required/extra columns, semantic types, nullable, unique, numeric min/max, string pattern, and enum constraints, each with capped row evidence. A schema alone is enough; rules may be omitted when schema is supplied.',
            'Optional expectations reconcile deterministic metrics (rowCount/columnCount/columnSum/columnMean/uniqueCount/nullCount/missingRate/duplicateRate/distinctCount/schemaConformance) against expected values with relative tolerance or threshold comparators (<=, >=, <, >); a mismatch is a normal passed: false with actual/expected/tolerance detail, never a tool error.',
            'Returns per-rule pass/fail with capped failing-row evidence, schema check results, and expectation outcomes. Overall failure is a NORMAL result with passed: false — not a tool error. The full report persists to the data_quality storage domain (reportKey).',
            'Paths resolve in the current local-host session workspace only; remote execution hosts are not supported.',
        ].join('\n'),
        parameters: {
            path: { type: 'string', required: true, description: 'Workspace-relative dataset path (.csv/.tsv/.json/.jsonl, optionally .gz; .xls/.xlsx/.ods with ctx.officeKit).' },
            rules: { ...VERIFY_RULE_SCHEMA, description: 'Declarative verification rules; may be omitted when schema or schemaPath is supplied.' },
            expectations: { ...EXPECTATION_SCHEMA, description: 'Optional metric expectations to reconcile; see the metric list in the schema description.' },
            schema: TABLE_SCHEMA_PARAM,
            schemaPath: { type: 'string', description: 'Optional workspace-relative path to a JSON table-schema file (mutually exclusive with schema).' },
            sheet: { type: 'string', description: SHEET_PARAM_DESCRIPTION },
        },
        output: {
            schema: {
                type: 'object',
                properties: {
                    schemaVersion: { type: 'number', required: true },
                    dataset: { type: 'string', required: true },
                    workspace: { type: 'string' },
                    passed: { type: 'boolean', required: true },
                    rowCount: { type: 'number', required: true },
                    generatedAt: { type: 'number', required: true },
                    reportKey: { type: 'string' },
                    source: SOURCE_INFO_SCHEMA,
                    schemaSha256: { type: 'string' },
                    schema: SCHEMA_EVALUATION_SCHEMA,
                    rules: {
                        type: 'array',
                        items: {
                            type: 'object',
                            properties: {
                                ruleIndex: { type: 'number', required: true },
                                rule: { type: 'string', enum: ['not-null', 'unique', 'range', 'regex', 'enum', 'cross-column', 'freshness'], required: true },
                                passed: { type: 'boolean', required: true },
                                failedCount: { type: 'number', required: true },
                                checkedCount: { type: 'number', required: true },
                                evidence: {
                                    type: 'array',
                                    items: {
                                        type: 'object',
                                        properties: {
                                            rowIndex: { type: 'number', required: true },
                                            values: { type: 'json', required: true },
                                        },
                                        additionalProperties: false,
                                    },
                                    required: true,
                                },
                            },
                            additionalProperties: false,
                        },
                        required: true,
                    },
                    expectations: { ...EXPECTATION_RESULT_SCHEMA, required: true },
                },
                additionalProperties: false,
            },
            render: (_args, value) => [{ type: 'text', text: renderVerifyText(value) }],
            presentationMeta: (_args, value) => presentationJson(verifyPresentationMeta(value)),
        },
        isConcurrencySafe: () => true,
        async execute(args, exec) {
            return service.verifyDataset({
                dataset: args.path,
                rules: (args.rules ?? []),
                ...(args.expectations !== undefined ? { expectations: args.expectations } : {}),
                ...(args.schema !== undefined ? { schema: args.schema } : {}),
                ...(args.schemaPath !== undefined ? { schemaPath: args.schemaPath } : {}),
                ...(args.sheet !== undefined ? { sheet: args.sheet } : {}),
                workspace: workspaceOf(exec, ctx),
                session: exec.agent?.session,
                signal: exec.signal,
            });
        },
    });
}
//# sourceMappingURL=verify.js.map