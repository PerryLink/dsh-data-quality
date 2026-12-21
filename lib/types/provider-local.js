/**
 * The local deterministic Provider of the `ctx.dataQuality` seam: orchestrates
 * dataset loading (including gzip and the optional Office bridge), the pure
 * engines, durable report persistence, workspace-aware report queries, and
 * adaptive `data-quality/*` session events. All computation is TypeScript in
 * this process — no model arithmetic.
 * @module dsh-data-quality/provider-local
 */
import path from 'node:path';
import { promisify } from 'node:util';
import { gzip as gzipCallback } from 'node:zlib';
import { datasetSourceOf, loadDocument, loadTable, readDatasetFile, resolveWorkspaceFilePathReal, resolveWorkspacePathReal, throwIfAborted, } from "./dataset.js";
import { DatasetError } from "./dataset.js";
import { applyCleanRules, serializeDelimited } from "./clean.js";
import { computeCleanContract, computeCleanProfileDiff } from "./contract.js";
import { compareProfiles } from "./compare.js";
import { profileTable } from "./profile.js";
import { checkCitations, verifyTable } from "./verify.js";
import { appendDataQualityEvent } from "./events.js";
import { isValidReportKey, REPORT_KINDS, } from "./store.js";
import { resolveIndustryPreset } from "./presets.js";
import { truncateRow } from "./present.js";
import { DataQualityService, } from "./service.js";
import { DataQualityError } from "./errors.js";
import { matchDatasetExtension } from "./formats.js";
import { loadOfficeTable } from "./office.js";
import { parseTableSchema } from "./schema.js";
import { writeWorkspaceFile } from "./workspace-output.js";
import { REPORT_SCHEMA_VERSION } from "./version.js";
import { renderCitationsHtml, renderCleanHtml, renderProfileHtml, renderVerifyHtml, } from "./report-html.js";
const gzipAsync = promisify(gzipCallback);
/**
 * The local deterministic `dataQuality` implementation. Mounted by the plugin
 * entry; third-party plugins consume it through `ctx.dataQuality`.
 */
export class LocalDataQualityService extends DataQualityService {
    config;
    deps;
    reportSequence = 0;
    /**
     * @param ctx - the plugin context.
     * @param config - the resolved plugin config.
     * @param deps - store handle plus the injected clock.
     */
    constructor(ctx, config, deps) {
        super(ctx);
        this.config = config;
        this.deps = deps;
    }
    /** The absolute root for service-level calls without a session workspace. */
    serviceRoot() {
        return this.config.workspaceRoot !== '' ? path.resolve(this.config.workspaceRoot) : process.cwd();
    }
    /** Resolve a dataset path and load its table, going through the optional Office bridge when needed. */
    async loadTableFor(workspace, dataset, sheet, session, signal) {
        const absolutePath = await resolveWorkspacePathReal(workspace, dataset, this.config);
        const info = matchDatasetExtension(absolutePath);
        if (info?.office === true) {
            const table = await loadOfficeTable(this.ctx, absolutePath, this.config, signal, {
                sheet,
                owner: session?.id,
            });
            return { absolutePath, table };
        }
        const table = await loadTable(absolutePath, this.config, signal);
        return { absolutePath, table };
    }
    /** Load a citation document, including an Office conversion to a table document. */
    async loadDocumentFor(workspace, dataset, sheet, session, signal) {
        const absolutePath = await resolveWorkspacePathReal(workspace, dataset, this.config);
        const info = matchDatasetExtension(absolutePath);
        if (info?.office === true) {
            const table = await loadOfficeTable(this.ctx, absolutePath, this.config, signal, {
                sheet,
                owner: session?.id,
            });
            return {
                kind: 'table',
                columns: table.columns,
                rows: table.rows,
                ...(table.source === undefined ? {} : { source: table.source }),
            };
        }
        return loadDocument(absolutePath, this.config, signal);
    }
    /** Resolve an inline schema or a workspace schema file. */
    async resolveSchema(schema, schemaPath, workspace, signal) {
        if (schema !== undefined && schemaPath !== undefined) {
            throw new DataQualityError('INVALID_REQUEST', 'specify at most one of schema and schemaPath');
        }
        if (schema !== undefined)
            return parseTableSchema(schema, 'schema');
        if (schemaPath === undefined)
            return undefined;
        const absolutePath = await resolveWorkspaceFilePathReal(workspace, schemaPath);
        const info = matchDatasetExtension(absolutePath);
        if (info === undefined || info.format !== 'json') {
            throw new DataQualityError('SCHEMA_INVALID', `schemaPath ${JSON.stringify(schemaPath)} must name a .json schema file`);
        }
        let parsed;
        try {
            const { text } = await readDatasetFile(absolutePath, this.config, signal);
            parsed = JSON.parse(text);
        }
        catch (error) {
            if (error instanceof DatasetError && error.code === 'not-found') {
                throw new DataQualityError('SCHEMA_NOT_FOUND', `schema file not found: ${JSON.stringify(schemaPath)}`, { cause: error });
            }
            if (error instanceof SyntaxError) {
                throw new DataQualityError('SCHEMA_INVALID', `schema file ${JSON.stringify(schemaPath)} is not valid JSON: ${error.message}`, { cause: error });
            }
            throw error;
        }
        return parseTableSchema(parsed, `schema file ${JSON.stringify(schemaPath)}`);
    }
    /** Persist one report when persistence is on; returns the storage key. */
    async persist(kind, dataset, report, meta) {
        const store = this.deps.store;
        if (store === undefined)
            return undefined;
        this.reportSequence += 1;
        const record = {
            kind,
            at: meta.at,
            dataset,
            report,
            workspace: meta.workspace,
            ...(meta.source === undefined ? {} : { sourceSha256: meta.source.sha256, sourceBytes: meta.source.bytes }),
            ...(meta.schemaSha256 === undefined ? {} : { schemaSha256: meta.schemaSha256 }),
            schemaVersion: meta.schemaVersion ?? REPORT_SCHEMA_VERSION,
            sequence: this.reportSequence,
        };
        const key = await store.put(record);
        await this.prune(kind);
        return key;
    }
    /** Keep at most the configured number of reports of one kind. */
    async prune(kind) {
        const limit = this.config.maxReportsPerKind;
        const store = this.deps.store;
        if (limit <= 0 || store === undefined)
            return;
        const records = store.list(kind);
        if (records.length <= limit)
            return;
        const ordered = [...records].sort((left, right) => left.at - right.at ||
            (left.sequence ?? 0) - (right.sequence ?? 0) ||
            (left.key < right.key ? -1 : left.key > right.key ? 1 : 0));
        const remove = ordered.slice(0, ordered.length - limit);
        for (const record of remove)
            await store.delete(record.key);
    }
    /** Emit the adaptive session event when the call carries a session. */
    emitEvent(session, kind, dataset, reportKey, summary) {
        if (session === undefined)
            return;
        appendDataQualityEvent(session, `data-quality/${kind}`, {
            kind,
            dataset,
            ...(reportKey !== undefined ? { reportKey } : {}),
            summary,
        });
    }
    /** @inheritdoc DataQualityService.profileDataset */
    async profileDataset(request) {
        throwIfAborted(request.signal);
        if (request.industryPreset !== undefined && (request.schema !== undefined || request.schemaPath !== undefined)) {
            throw new DataQualityError('INVALID_REQUEST', 'choose at most one of industryPreset, schema, or schemaPath');
        }
        const schema = await this.resolveSchema(request.schema, request.schemaPath, request.workspace, request.signal);
        let declaredSchema;
        if (request.industryPreset !== undefined) {
            try {
                declaredSchema = resolveIndustryPreset(request.industryPreset).columns;
            }
            catch (error) {
                throw new DataQualityError('INDUSTRY_PRESET_UNKNOWN', error instanceof Error ? error.message : String(error), { cause: error });
            }
        }
        const { table } = await this.loadTableFor(request.workspace, request.dataset, request.sheet, request.session, request.signal);
        const report = profileTable(table, {
            dataset: request.dataset,
            workspace: request.workspace,
            sample: request.sample,
            generatedAt: this.deps.now(),
            signal: request.signal,
            duplicateSampleLimit: this.config.evidenceRowLimit,
            ...(declaredSchema === undefined ? {} : { declaredSchema }),
            ...(schema === undefined ? {} : { schema }),
            scorecardWeights: this.config.scorecardWeights,
            timelinessMaxAgeDays: this.config.timelinessMaxAgeDays,
        });
        const reportKey = await this.persist('profile', request.dataset, report, {
            workspace: request.workspace,
            at: report.generatedAt,
            source: report.source,
            schemaSha256: report.schemaSha256,
            schemaVersion: report.schemaVersion,
        });
        this.emitEvent(request.session, 'profile', request.dataset, reportKey, { rows: report.rowCount, columns: report.columnCount });
        return { ...report, ...(reportKey !== undefined ? { reportKey } : {}) };
    }
    /** @inheritdoc DataQualityService.cleanDataset */
    async cleanDataset(request) {
        throwIfAborted(request.signal);
        if (request.ifExists !== undefined && request.ifExists !== 'overwrite' && request.ifExists !== 'fail') {
            throw new DataQualityError('INVALID_REQUEST', `ifExists must be "overwrite" or "fail", got ${JSON.stringify(request.ifExists)}`);
        }
        const dryRun = request.dryRun === true;
        const { absolutePath: absoluteInput, table } = await this.loadTableFor(request.workspace, request.dataset, request.sheet, request.session, request.signal);
        const result = applyCleanRules(table, request.rules, { signal: request.signal });
        let writtenPath;
        let replaced;
        let outputSource;
        if (!dryRun && request.outputPath !== undefined) {
            const outputAbsolute = await resolveWorkspacePathReal(request.workspace, request.outputPath, this.config);
            if (outputAbsolute === absoluteInput) {
                throw new DataQualityError('OUTPUT_CONFLICT', `outputPath ${JSON.stringify(request.outputPath)} would overwrite the input dataset; choose a different path`);
            }
            const info = matchDatasetExtension(outputAbsolute);
            if (info === undefined || info.office || !['csv', 'tsv', 'json', 'jsonl'].includes(info.format)) {
                throw new DataQualityError('INVALID_REQUEST', `outputPath ${JSON.stringify(request.outputPath)} must end in .csv, .tsv, .json, or .jsonl (optionally .gz)`);
            }
            const text = serializeCleanOutput(info.format, result.columns, result.rows);
            const written = await writeWorkspaceFile(this.ctx, {
                workspace: request.workspace,
                absolutePath: outputAbsolute,
                ...(info.compressed ? { bytes: await gzipAsync(Buffer.from(text, 'utf8')) } : { text }),
                ...(request.ifExists === undefined ? {} : { ifExists: request.ifExists }),
                ...(request.session === undefined ? {} : { session: request.session }),
                ...(request.actor === undefined ? {} : { actor: request.actor }),
                ...(request.signal === undefined ? {} : { signal: request.signal }),
            });
            writtenPath = request.outputPath;
            replaced = written.replaced;
            outputSource = datasetSourceOf(written.bytes, written.sha256, info);
        }
        const generatedAt = this.deps.now();
        const contract = computeCleanContract(result, request.rules, { signal: request.signal });
        const outputTable = {
            columns: result.columns,
            rows: result.rows,
            ...(table.encoding !== undefined ? { encoding: table.encoding } : {}),
            ...(outputSource === undefined ? {} : { source: outputSource }),
        };
        const diff = computeCleanProfileDiff(table, outputTable, {
            dataset: request.dataset,
            workspace: request.workspace,
            generatedAt,
            scorecardWeights: this.config.scorecardWeights,
            timelinessMaxAgeDays: this.config.timelinessMaxAgeDays,
            signal: request.signal,
        });
        const preview = { columns: result.columns, rows: result.rows.slice(0, this.config.evidenceRowLimit).map((row) => truncateRow(row)) };
        if (dryRun) {
            this.emitEvent(request.session, 'clean', request.dataset, undefined, { rows: result.outputRows, columns: result.columns.length, rules: result.logs.length });
            return {
                schemaVersion: REPORT_SCHEMA_VERSION,
                dataset: request.dataset,
                workspace: request.workspace,
                inputRows: result.inputRows,
                outputRows: result.outputRows,
                dryRun: true,
                logs: result.logs,
                contract,
                preview,
                diffPreview: diff,
                ...(table.source === undefined ? {} : { source: table.source }),
                generatedAt,
            };
        }
        const cleanReport = {
            schemaVersion: REPORT_SCHEMA_VERSION,
            dataset: request.dataset,
            workspace: request.workspace,
            inputRows: result.inputRows,
            outputRows: result.outputRows,
            dryRun: false,
            logs: result.logs,
            contract,
            preview,
            ...(writtenPath === undefined ? {} : { outputPath: writtenPath }),
            ...(replaced === undefined ? {} : { replaced }),
            ...(table.source === undefined ? {} : { source: table.source }),
            ...(outputSource === undefined ? {} : { outputSource }),
            generatedAt,
        };
        const reportKey = await this.persist('clean', request.dataset, cleanReport, {
            workspace: request.workspace,
            at: generatedAt,
            source: table.source,
            schemaVersion: REPORT_SCHEMA_VERSION,
        });
        await this.persist('clean-diff', request.dataset, diff, {
            workspace: request.workspace,
            at: generatedAt,
            source: table.source,
            schemaVersion: REPORT_SCHEMA_VERSION,
        });
        this.emitEvent(request.session, 'clean', request.dataset, reportKey, { rows: result.outputRows, columns: result.columns.length, rules: result.logs.length });
        return { ...cleanReport, ...(reportKey !== undefined ? { reportKey } : {}) };
    }
    /** @inheritdoc DataQualityService.getReport */
    async getReport(key) {
        if (!isValidReportKey(key)) {
            throw new DataQualityError('REPORT_KEY_INVALID', `invalid reportKey ${JSON.stringify(key)}: expected the deterministic <timestamp>-<kind>-<fingerprint> format`);
        }
        const store = this.deps.store;
        if (store === undefined) {
            throw new DataQualityError('REPORT_STORAGE_DISABLED', 'report storage is disabled (storeReports is false); no persisted reports to read');
        }
        const record = store.get(key);
        if (record === undefined) {
            throw new DataQualityError('REPORT_NOT_FOUND', `no persisted report found for reportKey ${JSON.stringify(key)}`);
        }
        return { key, ...record };
    }
    /** @inheritdoc DataQualityService.listReports */
    async listReports(kind, options = {}) {
        if (!REPORT_KINDS.includes(kind)) {
            throw new DataQualityError('REPORT_QUERY_INVALID', `unknown report kind ${JSON.stringify(kind)}; expected one of ${REPORT_KINDS.join(', ')}`);
        }
        const { workspace, dataset, since, order = 'asc', limit, offset } = options;
        if (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 0)) {
            throw new DataQualityError('REPORT_QUERY_INVALID', `limit must be a non-negative safe integer, got ${String(limit)}`);
        }
        if (offset !== undefined && (!Number.isSafeInteger(offset) || offset < 0)) {
            throw new DataQualityError('REPORT_QUERY_INVALID', `offset must be a non-negative safe integer, got ${String(offset)}`);
        }
        if (since !== undefined && (typeof since !== 'number' || !Number.isFinite(since))) {
            throw new DataQualityError('REPORT_QUERY_INVALID', `since must be a finite epoch-ms number, got ${String(since)}`);
        }
        if (order !== 'asc' && order !== 'desc') {
            throw new DataQualityError('REPORT_QUERY_INVALID', `order must be "asc" or "desc", got ${JSON.stringify(order)}`);
        }
        const store = this.deps.store;
        if (store === undefined) {
            throw new DataQualityError('REPORT_STORAGE_DISABLED', 'report storage is disabled (storeReports is false); no persisted reports to read');
        }
        const records = store.list(kind)
            .filter((record) => (workspace === undefined || record.workspace === workspace) &&
            (dataset === undefined || record.dataset === dataset) &&
            (since === undefined || record.at >= since))
            .sort((left, right) => left.at - right.at ||
            (left.sequence ?? 0) - (right.sequence ?? 0) ||
            (left.key < right.key ? -1 : left.key > right.key ? 1 : 0));
        if (order === 'desc')
            records.reverse();
        const start = offset ?? 0;
        const end = limit === undefined ? undefined : start + limit;
        return records.slice(start, end);
    }
    /** Render one persisted report record as self-contained HTML. */
    renderReportRecord(record) {
        switch (record.kind) {
            case 'profile':
                return renderProfileHtml(record.report);
            case 'clean':
                return renderCleanHtml(record.report, record.dataset);
            case 'verify':
                return renderVerifyHtml(record.report);
            case 'citations':
                return renderCitationsHtml(record.report);
            case 'clean-diff':
                throw new DataQualityError('REPORT_HTML_UNSUPPORTED', `data_report html format does not support kind "${record.kind}" (profile/clean/verify/citations only)`);
        }
    }
    /** @inheritdoc DataQualityService.renderReportHtml */
    async renderReportHtml(key) {
        const record = await this.getReport(key);
        return { reportKey: key, kind: record.kind, html: this.renderReportRecord(record) };
    }
    /** @inheritdoc DataQualityService.exportReportHtml */
    async exportReportHtml(key, request) {
        const { html } = await this.renderReportHtml(key);
        const absolutePath = await resolveWorkspaceFilePathReal(request.workspace, request.outputPath);
        const written = await writeWorkspaceFile(this.ctx, {
            workspace: request.workspace,
            absolutePath,
            text: html,
            ...(request.session === undefined ? {} : { session: request.session }),
            ...(request.actor === undefined ? {} : { actor: request.actor }),
            ...(request.signal === undefined ? {} : { signal: request.signal }),
        });
        return { reportKey: key, path: request.outputPath, bytes: written.bytes.byteLength, replaced: written.replaced };
    }
    /** @inheritdoc DataQualityService.compareReports */
    async compareReports(beforeKey, afterKey) {
        const before = await this.getReport(beforeKey);
        const after = await this.getReport(afterKey);
        if (before.kind !== 'profile' || after.kind !== 'profile') {
            throw new DataQualityError('REPORT_COMPARE_INVALID', `compareReports needs two profile reports, got ${before.kind} and ${after.kind}`);
        }
        return {
            beforeReportKey: beforeKey,
            afterReportKey: afterKey,
            ...compareProfiles(before.report, after.report),
        };
    }
    /** @inheritdoc DataQualityService.verifyDataset */
    async verifyDataset(request) {
        throwIfAborted(request.signal);
        const schema = await this.resolveSchema(request.schema, request.schemaPath, request.workspace, request.signal);
        const { table } = await this.loadTableFor(request.workspace, request.dataset, request.sheet, request.session, request.signal);
        const outcome = verifyTable(table, request.rules, {
            evidenceRowLimit: this.config.evidenceRowLimit,
            now: this.deps.now,
            signal: request.signal,
            expectations: request.expectations,
            defaultTolerance: this.config.defaultTolerance,
            ...(schema === undefined ? {} : { schema }),
        });
        const report = {
            ...outcome,
            dataset: request.dataset,
            workspace: request.workspace,
        };
        const failedRules = report.rules.filter((rule) => !rule.passed).length;
        const failedExpectations = report.expectations.filter((expectation) => !expectation.passed).length;
        const reportKey = await this.persist('verify', request.dataset, report, {
            workspace: request.workspace,
            at: report.generatedAt,
            source: report.source,
            schemaSha256: report.schemaSha256,
            schemaVersion: report.schemaVersion,
        });
        this.emitEvent(request.session, 'verify', request.dataset, reportKey, {
            rows: report.rowCount,
            rules: report.rules.length,
            failedRules,
            passed: report.passed,
            expectations: report.expectations.length,
            failedExpectations,
        });
        return { ...report, ...(reportKey !== undefined ? { reportKey } : {}) };
    }
    /** @inheritdoc DataQualityService.verifyCitations */
    async verifyCitations(request) {
        return this.verifyCitationsIn(this.serviceRoot(), request);
    }
    /** @inheritdoc DataQualityService.verifyCitationsIn */
    async verifyCitationsIn(workspace, request, options = {}) {
        const document = await this.loadDocumentFor(workspace, request.dataset, options.sheet, undefined, undefined);
        const result = checkCitations(document, request.citations, this.config.defaultTolerance);
        const verified = result.results.filter((entry) => entry.status === 'verified').length;
        const mismatched = result.results.filter((entry) => entry.status === 'mismatch').length;
        const notFound = result.results.filter((entry) => entry.status === 'not-found').length;
        const unverifiable = result.results.filter((entry) => entry.status === 'unverifiable').length;
        const persisted = {
            schemaVersion: REPORT_SCHEMA_VERSION,
            dataset: request.dataset,
            workspace,
            checked: result.results.length,
            verified,
            mismatched,
            notFound,
            unverifiable,
            results: result.results,
            ...(document.source === undefined ? {} : { source: document.source }),
            generatedAt: this.deps.now(),
        };
        await this.persist('citations', request.dataset, persisted, {
            workspace,
            at: persisted.generatedAt,
            source: document.source,
            schemaVersion: REPORT_SCHEMA_VERSION,
        });
        return result;
    }
}
/** Serialize cleaned rows in one text format. */
function serializeCleanOutput(format, columns, rows) {
    if (format === 'csv')
        return serializeDelimited(columns, rows, ',');
    if (format === 'tsv')
        return serializeDelimited(columns, rows, '\t');
    if (format === 'jsonl')
        return `${rows.map((row) => JSON.stringify(row)).join('\n')}\n`;
    if (format === 'json')
        return `${JSON.stringify(rows, null, 2)}\n`;
    throw new DataQualityError('INVALID_REQUEST', `unsupported cleaned output format ${JSON.stringify(format)}`);
}
//# sourceMappingURL=provider-local.js.map