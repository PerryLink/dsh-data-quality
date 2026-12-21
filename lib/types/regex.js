/**
 * Bounded user-regex compilation shared by verification rules and table
 * schemas. JavaScript regexes are synchronous; this module cannot make an
 * arbitrary pattern safe, so it rejects oversized patterns and the common
 * nested-quantifier shape that causes catastrophic backtracking, and leaves a
 * documented residual risk for the rest.
 * @module dsh-data-quality/regex
 */
/** Maximum accepted regex source length (characters). */
export const MAX_REGEX_PATTERN_LENGTH = 512;
/** Flags accepted by the rule/schema interfaces. */
const ALLOWED_FLAGS = /^[dgimsuvy]*$/u;
/**
 * Whether a pattern likely has a quantified group whose body already contains
 * an unbounded quantifier (the `(a+)+$` / `(?:x*)+` shape). This is a
 * conservative syntactic heuristic, not a general regex-safety proof.
 * @param pattern - regex source.
 * @returns true for the nested-quantifier shape.
 */
function hasNestedQuantifier(pattern) {
    let depth = 0;
    const groupHasQuantifier = [];
    let inClass = false;
    let escaped = false;
    for (let index = 0; index < pattern.length; index += 1) {
        const character = pattern[index];
        if (escaped) {
            escaped = false;
            continue;
        }
        if (character === '\\') {
            escaped = true;
            continue;
        }
        if (inClass) {
            if (character === ']')
                inClass = false;
            continue;
        }
        if (character === '[') {
            inClass = true;
            continue;
        }
        if (character === '(') {
            depth += 1;
            groupHasQuantifier[depth] = false;
            continue;
        }
        if (character === ')') {
            const hasInner = groupHasQuantifier[depth] === true;
            groupHasQuantifier[depth] = false;
            depth = Math.max(0, depth - 1);
            const next = pattern[index + 1];
            if (hasInner && (next === '+' || next === '*' || next === '{'))
                return true;
            if (groupHasQuantifier[depth] === true)
                groupHasQuantifier[depth] = true;
            continue;
        }
        if (character === '+' || character === '*' || character === '?' || character === '{') {
            if (depth > 0)
                groupHasQuantifier[depth] = true;
        }
    }
    return false;
}
/**
 * Validate and compile one user-supplied regex.
 * @param pattern - regex source.
 * @param flags - optional flags.
 * @returns the compiled pattern.
 * @throws {Error} for an oversized, nested-quantifier, or syntactically invalid pattern.
 */
export function compileUserRegex(pattern, flags = '') {
    if (pattern.length > MAX_REGEX_PATTERN_LENGTH) {
        throw new Error(`pattern is ${pattern.length} characters, above the ${MAX_REGEX_PATTERN_LENGTH}-character cap`);
    }
    if (!ALLOWED_FLAGS.test(flags))
        throw new Error(`unsupported regex flags ${JSON.stringify(flags)}`);
    if (hasNestedQuantifier(pattern)) {
        throw new Error('pattern contains a nested quantifier that can cause catastrophic backtracking (rewrite the group without a quantified repetition inside it)');
    }
    return new RegExp(pattern, flags);
}
//# sourceMappingURL=regex.js.map