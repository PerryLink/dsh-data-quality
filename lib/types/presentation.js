/**
 * Durable, replay-safe presentation projections for the Web client tool
 * cards. These objects are persisted on `tool/result.meta`; they contain only
 * lossless JSON and never perform I/O. The browser card reads them through the
 * keyed `tool.call.toolview` slot and opens recorded workspace paths.
 * @module dsh-data-quality/presentation
 */
/** Convert a JSON value without retaining undefined members. */
function asJson(value) {
    return JSON.parse(JSON.stringify(value));
}
/** Project one profile report. */
export function profilePresentationMeta(report) {
    return {
        kind: 'data-profile',
        dataset: report.dataset,
        ...(report.workspace === undefined ? {} : { workspace: report.workspace }),
        rows: report.rowCount,
        columns: report.columnCount,
        duplicateRows: report.duplicateRows,
        sampled: report.sampled,
        overall: report.scorecard.overall,
        weightedOverall: report.scorecard.weightedOverall,
        dimensions: report.scorecard.dimensions.map((dimension) => ({ name: dimension.name, score: dimension.score })),
        ...(report.schemaSha256 === undefined ? {} : { schemaSha256: report.schemaSha256 }),
        ...(report.source === undefined ? {} : { sourceSha256: report.source.sha256 }),
        ...(report.reportKey === undefined ? {} : { reportKey: report.reportKey }),
    };
}
/** Project one clean run. */
export function cleanPresentationMeta(report) {
    return {
        kind: 'data-clean',
        dataset: report.dataset,
        ...(report.workspace === undefined ? {} : { workspace: report.workspace }),
        inputRows: report.inputRows,
        outputRows: report.outputRows,
        removedRows: report.inputRows - report.outputRows,
        ruleCount: report.logs.length,
        dryRun: report.dryRun,
        ...(report.outputPath === undefined ? {} : { outputPath: report.outputPath }),
        ...(report.replaced === undefined ? {} : { replaced: report.replaced }),
        ...(report.outputSource === undefined ? {} : { outputSha256: report.outputSource.sha256 }),
        ...(report.source === undefined ? {} : { sourceSha256: report.source.sha256 }),
        ...(report.reportKey === undefined ? {} : { reportKey: report.reportKey }),
    };
}
/** Project one verify report. */
export function verifyPresentationMeta(report) {
    return {
        kind: 'data-verify',
        dataset: report.dataset,
        ...(report.workspace === undefined ? {} : { workspace: report.workspace }),
        passed: report.passed,
        rows: report.rowCount,
        ruleTotal: report.rules.length,
        ruleFailed: report.rules.filter((rule) => !rule.passed).length,
        expectationTotal: report.expectations.length,
        expectationFailed: report.expectations.filter((expectation) => !expectation.passed).length,
        ...(report.schema === undefined ? {} : {
            schemaPassed: report.schema.passed,
            schemaChecks: { passed: report.schema.passedChecks, total: report.schema.totalChecks },
        }),
        ...(report.schemaSha256 === undefined ? {} : { schemaSha256: report.schemaSha256 }),
        ...(report.source === undefined ? {} : { sourceSha256: report.source.sha256 }),
        ...(report.reportKey === undefined ? {} : { reportKey: report.reportKey }),
    };
}
/** Project one data_report result. */
export function reportPresentationMeta(value) {
    const records = value.records.map((record) => ({
        key: record.key,
        kind: record.kind,
        dataset: record.dataset,
        at: record.at,
        ...(record.workspace === undefined ? {} : { workspace: record.workspace }),
    }));
    return {
        kind: 'data-report',
        ...(value.reportKind === undefined ? {} : { reportKind: value.reportKind }),
        ...(value.key === undefined ? {} : { key: value.key }),
        ...(value.format === undefined ? {} : { format: value.format }),
        ...(value.htmlPath === undefined ? {} : { htmlPath: value.htmlPath }),
        ...(value.htmlBytes === undefined ? {} : { htmlBytes: value.htmlBytes }),
        records: records.slice(0, 12),
        totalRecords: value.records.length,
    };
}
/** Convert a presentation projection into a lossless JSON value. */
export function presentationJson(value) {
    return asJson(value);
}
//# sourceMappingURL=presentation.js.map