/**
 * `dsh-data-quality` — deterministic data profiling, cleaning, and
 * verification for DeepSeek Harness. Mounts the `ctx.dataQuality` capability
 * seam (Service Definition in `service.ts`, local Provider in
 * `provider-local.ts`), registers the `data_profile` / `data_clean` /
 * `data_verify` / `data_report` model tools (Consumers — all computation goes
 * through the service layer), persists workspace-aware run reports to the
 * `data_quality` storage domain, optionally registers the data-quality
 * workflow skill and `/data-quality` command, and appends adaptive
 * `data-quality/*` session events on hosts that can carry them.
 *
 * Function plugin — no default export (the Loader unwraps
 * `exports.default ?? exports`, and a stray default would discard
 * `name`/`inject`/`Config`/`apply`).
 * @module dsh-data-quality
 */
import { resolveConfig } from "./config.js";
import { dataQualityDomainSpec, reportKeyOf } from "./store.js";
import { LocalDataQualityService } from "./provider-local.js";
import { defineProfileTool } from "./tools/profile.js";
import { defineCleanTool } from "./tools/clean.js";
import { defineVerifyTool } from "./tools/verify.js";
import { defineReportTool } from "./tools/report.js";
import { VERSION } from "./version.js";
import { registerDataQualityCommand } from "./commands.js";
import { registerDataQualitySkill } from "./skills.js";
export const name = 'data-quality';
/** The four model tools and the durable report domain. */
export const inject = ['tools', 'storageDomain'];
export { Config, resolveConfig } from "./config.js";
export { VERSION } from "./version.js";
export { DataQualityService, } from "./service.js";
export { LocalDataQualityService } from "./provider-local.js";
export { computeCleanContract, computeCleanProfileDiff } from "./contract.js";
export { parseLocator, checkCitations, verifyExpectations, VerifyExpectationError } from "./verify.js";
export { profileTable, renderProfileText, detectDuplicateRows, countDuplicateRows, numericProfile } from "./profile.js";
export { computeScorecard } from "./scorecard.js";
export { INDUSTRY_PRESETS, INDUSTRY_PRESET_IDS, resolveIndustryPreset } from "./presets.js";
export { applyCleanRules, serializeDelimited } from "./clean.js";
export { verifyTable, renderVerifyText } from "./verify.js";
export { DatasetError, loadTable, loadDocument, readDatasetFile, detectEncoding, parseDelimited, parseJsonTable, resolveWorkspacePath, resolveWorkspacePathReal, sampleRows, isMissing, parseNumeric, parseDate, parseDateCell, dateFormatOf, parseBoolean, } from "./dataset.js";
export { dataQualityDomainSpec, reportKeyOf, reportRecordSchema, isValidReportKey } from "./store.js";
export { DATA_QUALITY_EVENT_TYPES, appendDataQualityEvent } from "./events.js";
export { MAX_CELL_TEXT, truncateCell, truncateRow } from "./present.js";
export { renderProfileHtml, renderCleanHtml, renderVerifyHtml, renderCitationsHtml } from "./report-html.js";
export { REPORT_SCHEMA_VERSION } from "./version.js";
export { DataQualityError } from "./errors.js";
export { DATASET_EXTENSIONS, DEFAULT_ALLOWED_EXTENSIONS, isKnownDatasetExtension, matchDatasetExtension, } from "./formats.js";
export { SchemaError, evaluateSchema, parseTableSchema, schemaSha256, } from "./schema.js";
export { compareProfiles } from "./compare.js";
export { MAX_REGEX_PATTERN_LENGTH, compileUserRegex } from "./regex.js";
export { loadOfficeTable, officeKitOf } from "./office.js";
export { datasetSourceOf, readFileBytesCapped, resolveWorkspaceFilePath, resolveWorkspaceFilePathReal } from "./dataset.js";
export { REPORT_KINDS } from "./store.js";
/**
 * Mount the seam: resolve config (fail loud), open the report domain, publish
 * `ctx.dataQuality`, and register the four tools. Optional command/skill
 * surfaces mount only when their services exist. With `enabled: false` the
 * plugin registers nothing and stays inert.
 * @param ctx - the plugin context (host).
 * @param config - raw plugin config.
 */
export async function apply(ctx, config = {}) {
    const fiber = ctx.fiber;
    if (fiber?.isDisposed || fiber?.signal?.aborted || fiber?.uid === null)
        return;
    const resolved = resolveConfig(config);
    const logger = ctx.logger('data-quality');
    if (!resolved.enabled) {
        logger.info('disabled: enabled is false — no service or tools are mounted');
        return;
    }
    let store;
    let domain;
    if (resolved.storeReports) {
        domain = await ctx.storageDomain.open(dataQualityDomainSpec);
        // Disposal during the open await: the fiber is gone, so nothing may be
        // registered any more — release the freshly opened handle instead of
        // leaking it (the storage facility is single-open per name, so an
        // unreleased handle also blocks a later remount).
        if (fiber?.isDisposed || fiber?.signal?.aborted || fiber?.uid === null) {
            await domain.close();
            return;
        }
        const reports = domain.table('reports');
        store = {
            put: async (record) => {
                const key = reportKeyOf(record);
                await reports.put(key, record);
                return key;
            },
            get: (key) => reports.get(key),
            list: (kind) => [...reports.entries()]
                .filter(([, record]) => record.kind === kind)
                .sort(([keyA], [keyB]) => (keyA < keyB ? -1 : keyA > keyB ? 1 : 0))
                .map(([key, record]) => ({ key, ...record })),
            delete: (key) => reports.delete(key),
        };
    }
    // Service Provider: constructs the local DataQualityService (which publishes ctx.dataQuality) and registers the four model tools below through ctx.tools.register. The registrations live in one effect whose disposer unregisters them in reverse order, so an unmount during apply can neither lose a registration nor leave one behind.
    const service = new LocalDataQualityService(ctx, resolved, { store, now: Date.now });
    ctx.effect(() => {
        const disposers = [
            ctx.tools.register(defineProfileTool(service, ctx)),
            ctx.tools.register(defineCleanTool(service, ctx)),
            ctx.tools.register(defineVerifyTool(service, ctx)),
            ctx.tools.register(defineReportTool(service, ctx)),
        ];
        return () => {
            for (const dispose of disposers.reverse())
                dispose();
        };
    }, 'dsh-data-quality: tools');
    ctx.inject(['skills'], (child) => {
        const childFiber = child.fiber;
        if (fiber?.isDisposed || fiber?.signal?.aborted || childFiber?.isDisposed || childFiber?.signal?.aborted)
            return;
        registerDataQualitySkill(child);
    });
    ctx.inject(['commands'], (child) => {
        const childFiber = child.fiber;
        if (fiber?.isDisposed || fiber?.signal?.aborted || childFiber?.isDisposed || childFiber?.signal?.aborted)
            return;
        registerDataQualityCommand(child, service);
    });
    logger.info(`dsh-data-quality ${VERSION} mounted: ctx.dataQuality + data_profile/data_clean/data_verify/data_report`);
    if (domain !== undefined) {
        const handle = domain;
        ctx.effect(() => async () => {
            await handle.close();
        }, 'dsh-data-quality: storage domain');
    }
}
//# sourceMappingURL=index.js.map