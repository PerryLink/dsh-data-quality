/**
 * The `data_report` model tool: read persisted profile/clean-diff reports
 * back from the `data_quality` storage domain, by exact `reportKey` or by
 * `kind` with workspace/dataset/time filters. Deterministic read-only
 * consumption — no model arithmetic.
 * @module dsh-data-quality/tools/report
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { DataQualityError } from "../errors.js";
import { REPORT_KINDS } from "../store.js";
import { reportPresentationMeta, presentationJson } from "../presentation.js";
import { workspaceOf } from "./shared.js";
/** Project a stored report into the model-facing canonical value. */
function toView(record, includeReport) {
    return {
        key: record.key,
        kind: record.kind,
        at: record.at,
        dataset: record.dataset,
        ...(record.workspace === undefined ? {} : { workspace: record.workspace }),
        ...(includeReport ? { report: record.report } : {}),
    };
}
/** Human-readable report summary for the tool's Native render. */
function renderReportText(value) {
    const lines = [];
    if (value.key !== undefined) {
        const record = value.records[0];
        lines.push(record === undefined
            ? `No report for ${value.key}`
            : `Report ${value.key} [${record.kind}] ${record.dataset}${record.workspace === undefined ? '' : ` in ${record.workspace}`} @ ${new Date(record.at).toISOString()}${record.report === undefined ? ' (envelope only)' : ''}`);
        if (value.htmlPath !== undefined)
            lines.push(`HTML written to ${value.htmlPath} (${value.htmlBytes ?? 0} bytes)`);
        return lines.join('\n');
    }
    lines.push(`Reports of kind ${value.kind ?? ''} (${value.records.length})`);
    for (const record of value.records) {
        lines.push(`- ${record.key} [${record.kind}] ${record.dataset}${record.workspace === undefined ? '' : ` in ${record.workspace}`} @ ${new Date(record.at).toISOString()}${record.report === undefined ? ' (envelope only)' : ''}`);
    }
    return lines.join('\n');
}
/**
 * Build the `data_report` tool definition against a mounted service.
 * @param service - the mounted ctx.dataQuality implementation.
 * @param ctx - plugin context (optional working-directory lookup).
 * @returns the tool definition to register.
 */
export function defineReportTool(service, ctx) {
    return defineTool({
        name: 'data_report',
        description: [
            'Read persisted data-quality reports back from the data_quality storage domain (deterministic, read-only).',
            'Pass key (the exact reportKey a prior run returned) to fetch one report, or kind to list persisted reports of that kind, ordered chronologically by default (order: desc reverses). Listing supports workspace, dataset, since (ISO date), limit, and offset filters; includeReports: true returns full report bodies (default false keeps envelopes). Missing keys and unknown kinds fail loudly.',
            'format: html renders one report (key required) as a self-contained offline HTML document. Give outputPath to write the HTML file atomically inside the workspace and return its path/byte count instead of putting the whole document into the model context; otherwise the HTML string is returned for compatibility. Profile, clean, verify, and citations reports are supported; clean-diff HTML remains unsupported.',
            'Report records and any outputPath belong to the local-host workspace; remote execution hosts are not supported.',
        ].join('\n'),
        parameters: {
            key: { type: 'string', description: 'Exact storage reportKey (e.g. 20260819000000000-profile-1a2b3c4d); fetches that one report.' },
            kind: { type: 'string', enum: [...REPORT_KINDS], description: 'Report kind to list (profile/clean/clean-diff/verify/citations).' },
            format: { type: 'string', enum: ['json', 'html'], description: 'Output format; defaults to json (or html when outputPath is given).' },
            includeReports: { type: 'boolean', description: 'When listing by kind, also return the full stored report bodies. Default false: envelopes only. A key lookup always returns the full report.' },
            dataset: { type: 'string', description: 'Listing filter: exact workspace-relative dataset path.' },
            workspace: { type: 'string', description: 'Listing filter: exact absolute workspace root stored with the run.' },
            since: { type: 'string', description: 'Listing filter: only reports generated at or after this ISO-8601 date/time.' },
            limit: { type: 'number', description: 'Maximum number of listed reports after filtering/ordering.' },
            offset: { type: 'number', description: 'Number of filtered/ordered reports to skip before returning rows.' },
            order: { type: 'string', enum: ['asc', 'desc'], description: 'Chronological order for kind listings; default asc.' },
            outputPath: { type: 'string', description: 'Workspace-relative HTML output path (requires key and format html; the file is written atomically).' },
        },
        output: {
            schema: {
                type: 'object',
                properties: {
                    key: { type: 'string' },
                    kind: { type: 'string', enum: [...REPORT_KINDS] },
                    reportKind: { type: 'string', enum: [...REPORT_KINDS] },
                    format: { type: 'string', enum: ['json', 'html'] },
                    records: {
                        type: 'array',
                        items: {
                            type: 'object',
                            properties: {
                                key: { type: 'string', required: true },
                                kind: { type: 'string', enum: [...REPORT_KINDS], required: true },
                                at: { type: 'number', required: true },
                                dataset: { type: 'string', required: true },
                                workspace: { type: 'string' },
                                report: { type: 'json', description: 'Full stored report; omitted from kind listings unless includeReports is true.' },
                            },
                            additionalProperties: false,
                        },
                        required: true,
                    },
                    html: { type: 'string', description: 'Self-contained offline HTML (present only when format: html and outputPath is omitted).' },
                    htmlPath: { type: 'string', description: 'Workspace-relative HTML file path when outputPath was requested.' },
                    htmlBytes: { type: 'number', description: 'Byte length of the written HTML file.' },
                },
                additionalProperties: false,
            },
            render: (_args, value) => {
                const view = value;
                if (view.html !== undefined)
                    return [{ type: 'text', text: view.html }];
                return [{ type: 'text', text: renderReportText(view) }];
            },
            presentationMeta: (_args, value) => presentationJson(reportPresentationMeta(value)),
        },
        isConcurrencySafe: (args) => args.outputPath === undefined,
        async execute(args, exec) {
            const hasKey = args.key !== undefined;
            const hasKind = args.kind !== undefined;
            if (hasKey === hasKind) {
                throw new DataQualityError('INVALID_REQUEST', 'data_report needs exactly one of key/kind');
            }
            const format = (args.format ?? (args.outputPath !== undefined ? 'html' : 'json'));
            if (format !== 'json' && format !== 'html') {
                throw new DataQualityError('INVALID_REQUEST', `unsupported report format ${JSON.stringify(format)}`);
            }
            if (args.outputPath !== undefined && !hasKey) {
                throw new DataQualityError('INVALID_REQUEST', 'data_report outputPath requires key (one report)');
            }
            if (args.outputPath !== undefined && format !== 'html') {
                throw new DataQualityError('INVALID_REQUEST', 'data_report outputPath requires format: html');
            }
            if (hasKey) {
                const key = args.key;
                const record = await service.getReport(key);
                if (args.outputPath !== undefined) {
                    const exported = await service.exportReportHtml(key, {
                        workspace: workspaceOf(exec, ctx),
                        outputPath: args.outputPath,
                        session: exec.agent?.session,
                        actor: exec,
                        signal: exec.signal,
                    });
                    return {
                        key,
                        reportKind: record.kind,
                        format: 'html',
                        records: [toView(record, true)],
                        htmlPath: exported.path,
                        htmlBytes: exported.bytes,
                    };
                }
                if (format === 'html') {
                    const rendered = await service.renderReportHtml(key);
                    return {
                        key,
                        reportKind: record.kind,
                        format: 'html',
                        records: [toView(record, true)],
                        html: rendered.html,
                    };
                }
                return { key, reportKind: record.kind, format: 'json', records: [toView(record, true)] };
            }
            if (format === 'html') {
                throw new DataQualityError('INVALID_REQUEST', 'data_report html format requires key (exactly one report)');
            }
            const kind = args.kind;
            let since;
            if (args.since !== undefined) {
                const parsed = Date.parse(args.since);
                if (!Number.isFinite(parsed)) {
                    throw new DataQualityError('REPORT_QUERY_INVALID', `since must be an ISO-8601 date/time, got ${JSON.stringify(args.since)}`);
                }
                since = parsed;
            }
            const records = await service.listReports(kind, {
                ...(args.workspace === undefined ? {} : { workspace: args.workspace }),
                ...(args.dataset === undefined ? {} : { dataset: args.dataset }),
                ...(since === undefined ? {} : { since }),
                ...(args.order === undefined ? {} : { order: args.order }),
                ...(args.limit === undefined ? {} : { limit: args.limit }),
                ...(args.offset === undefined ? {} : { offset: args.offset }),
            });
            return {
                kind,
                format: 'json',
                records: records.map((record) => toView(record, args.includeReports === true)),
            };
        },
    });
}
//# sourceMappingURL=report.js.map