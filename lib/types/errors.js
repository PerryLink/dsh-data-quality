/**
 * Stable, HarnessError-based failures for report, schema, output, and
 * optional-service operations. Dataset/Clean/Verify rule errors keep their own
 * classes for backwards-compatible exports; they all extend HarnessError too.
 * @module dsh-data-quality/errors
 */
import { HarnessError } from '@deepseek-ai/dsh-error';
/**
 * One data-quality domain failure with a stable programmatic code.
 */
export class DataQualityError extends HarnessError {
    /**
     * @param code - stable routing code.
     * @param message - human-readable detail.
     * @param options - optional cause chain.
     */
    constructor(code, message, options) {
        super(message, code, options);
        this.name = 'DataQualityError';
    }
}
//# sourceMappingURL=errors.js.map