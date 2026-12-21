/**
 * Bounded user-regex compilation shared by verification rules and table
 * schemas. JavaScript regexes are synchronous; this module cannot make an
 * arbitrary pattern safe, so it rejects oversized patterns and the common
 * nested-quantifier shape that causes catastrophic backtracking, and leaves a
 * documented residual risk for the rest.
 * @module dsh-data-quality/regex
 */
/** Maximum accepted regex source length (characters). */
export declare const MAX_REGEX_PATTERN_LENGTH = 512;
/**
 * Validate and compile one user-supplied regex.
 * @param pattern - regex source.
 * @param flags - optional flags.
 * @returns the compiled pattern.
 * @throws {Error} for an oversized, nested-quantifier, or syntactically invalid pattern.
 */
export declare function compileUserRegex(pattern: string, flags?: string): RegExp;
//# sourceMappingURL=regex.d.ts.map