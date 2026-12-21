/**
 * Service Definition of the `dsh-data-quality` capability seam: the
 * `ctx.dataQuality` surface other plugins may optionally consume, plus the
 * internal request/report types the local Provider and the tool Consumers
 * share. The {@link CitationCheckRequest} / {@link CitationCheckResult}
 * citation contract is FROZEN for cross-plugin consumers — change it only
 * with a coordinated ecosystem migration.
 * @module dsh-data-quality/service
 */
import { Service } from '@deepseek-ai/cordis';
/**
 * The `ctx.dataQuality` service. The local Provider implements deterministic
 * TypeScript computation; Consumers (the three tools and third-party plugins)
 * never re-implement the math.
 */
export class DataQualityService extends Service {
    /**
     * Register as `dataQuality` on the context.
     * @param ctx - the plugin context.
     */
    constructor(ctx) {
        super(ctx, 'dataQuality');
    }
}
//# sourceMappingURL=service.js.map