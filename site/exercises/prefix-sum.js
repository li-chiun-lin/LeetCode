/**
 * Parametric exercise generators for Prefix Sum.
 * Strictly follows algorithms/prefix-sum.md:
 *   - prefix has length n + 1 with prefix[0] = 0
 *   - prefix[i] = sum of values[0 .. i - 1]
 *   - inclusive range sum [l, r] = prefix[r + 1] - prefix[l]
 */

import {
    formatArray,
    parseIntInput,
    randInt,
} from "./helpers.js?v=65012c739a";

function buildPrefix(values) {
    const prefix = [0];
    for (const v of values) {
        prefix.push(prefix[prefix.length - 1] + v);
    }
    return prefix;
}

export default {
    slug: "prefix-sum",
    title: "Prefix Sum",
    generators: [
        {
            id: "range-sum-from-prefix",
            label: "Query from prefix table",
            generate(rng) {
                const n = randInt(rng, 5, 8);
                const values = Array.from({ length: n }, () => randInt(rng, -9, 15));
                const prefix = buildPrefix(values);
                const l = rng() < 0.25 ? 0 : randInt(rng, 0, n - 1);
                const r = randInt(rng, l, n - 1);
                const expected = prefix[r + 1] - prefix[l];

                return {
                    promptBlocks: [
                        {
                            type: "text",
                            text: `Given the length-\`${n + 1}\` prefix-sum table below (where \`prefix[0] = 0\` and \`prefix[i]\` stores the sum of the first \`i\` elements), compute the sum of the **inclusive** 0-indexed range \`[${l}, ${r}]\`.`,
                        },
                        {
                            type: "table",
                            headers: ["i", ...prefix.map((_, i) => String(i))],
                            rows: [["prefix[i]", ...prefix.map(String)]],
                        },
                        {
                            type: "text",
                            text: "Convention: use the formula `prefix[r + 1] - prefix[l]` (you do not need to reconstruct the whole array).",
                        },
                    ],
                    input: {
                        placeholder: "e.g. 14",
                        hint: "Integer (may be negative)",
                        check(raw) {
                            const parsed = parseIntInput(raw);
                            if (parsed === null) {
                                return { status: "invalid", message: "Enter a single integer." };
                            }
                            if (parsed === expected) {
                                return { status: "correct", message: `Correct — sum of [${l}, ${r}] is ${expected}.` };
                            }
                            return {
                                status: "incorrect",
                                message: `Not quite (you entered ${parsed}). Check the indices prefix[r + 1] and prefix[l].`,
                            };
                        },
                    },
                    answerSummary: String(expected),
                    explanationBlocks: [
                        {
                            type: "text",
                            text: `Plug \`l = ${l}\` and \`r = ${r}\` into \`prefix[r + 1] - prefix[l]\`:`,
                        },
                        {
                            type: "text",
                            text: `\`prefix[${r + 1}] - prefix[${l}] = ${prefix[r + 1]} - (${prefix[l]}) = ${expected}\`.`,
                        },
                        {
                            type: "text",
                            text: `Direct check over underlying slice \`values[${l}..${r}] = ${formatArray(values.slice(l, r + 1))}\` also sums to \`${expected}\`.`,
                        },
                    ],
                    meta: { kind: "range-sum-from-prefix", values, prefix, l, r, expected },
                };
            },
        },
        {
            id: "single-entry-or-diff",
            label: "Build prefix entry",
            generate(rng) {
                const n = randInt(rng, 5, 8);
                const values = Array.from({ length: n }, () => randInt(rng, -8, 14));
                const prefix = buildPrefix(values);
                const k = randInt(rng, 1, n);
                const expected = prefix[k];

                return {
                    promptBlocks: [
                        {
                            type: "text",
                            text: `For the 0-indexed array \`values = ${formatArray(values)}\`, build the length-\`${n + 1}\` prefix table starting at \`prefix[0] = 0\` (\`prefix[i]\` = sum of \`values[0..i-1]\`).`,
                        },
                        {
                            type: "text",
                            text: `What is \`prefix[${k}]\`?`,
                        },
                    ],
                    input: {
                        placeholder: "e.g. 12",
                        hint: "Integer (may be negative)",
                        check(raw) {
                            const parsed = parseIntInput(raw);
                            if (parsed === null) {
                                return { status: "invalid", message: "Enter a single integer." };
                            }
                            if (parsed === expected) {
                                return { status: "correct", message: `Correct — prefix[${k}] = ${expected}.` };
                            }
                            return {
                                status: "incorrect",
                                message: `Not quite (you entered ${parsed}). Remember prefix[${k}] stops at values[${k - 1}].`,
                            };
                        },
                    },
                    answerSummary: `prefix[${k}] = ${expected}`,
                    explanationBlocks: [
                        {
                            type: "table",
                            headers: ["i", ...prefix.map((_, i) => String(i))],
                            rows: [
                                ["values[i-1]", "—", ...values.map(String)],
                                ["prefix[i]", ...prefix.map(String)],
                            ],
                        },
                        {
                            type: "text",
                            text: `\`prefix[${k}]\` sums \`values[0..${k - 1}] = ${formatArray(values.slice(0, k))}\`, giving \`${expected}\`.`,
                        },
                    ],
                    meta: { kind: "build-prefix-entry", values, prefix, k, expected },
                };
            },
        },
    ],
};
