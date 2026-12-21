/**
 * Built-in industry profile presets: a deterministic registry of expected
 * column lists (name -> declared type) per industry. When `data_profile` is
 * called with `industryPreset`, the preset's columns feed the scorecard's
 * `declaredSchema` so the `accuracy` dimension becomes determinable instead
 * of undetermined. Unknown preset ids fail loud.
 * @module dsh-data-quality/presets
 */
import type { InferredType } from './profile.js';
/** One industry preset: an id, a human label, and the expected columns with their declared types. */
export interface IndustryPreset {
    readonly id: string;
    readonly label: string;
    /** Expected column name -> declared type (fed to the scorecard as `declaredSchema`). */
    readonly columns: Readonly<Record<string, InferredType>>;
}
/** The built-in industry preset registry. */
export declare const INDUSTRY_PRESETS: Readonly<Record<string, IndustryPreset>>;
/** The preset ids, for diagnostics and documentation. */
export declare const INDUSTRY_PRESET_IDS: readonly string[];
/**
 * Resolve an industry preset id to its registry entry, failing loud on an
 * unknown id.
 * @param id - the requested preset id.
 * @returns the preset.
 */
export declare function resolveIndustryPreset(id: string): IndustryPreset;
//# sourceMappingURL=presets.d.ts.map