/**
 * Parametric exercise generators for Euclidean Algorithm.
 * Strictly follows algorithms/euclidean-algorithm.md:
 *   - while (y != 0) { rem = x % y; x = y; y = rem; }
 *   - gcd(a, b) = gcd(|a|, |b|)
 */

import { parseIntInput, pick, randInt } from "./helpers.js?v=65012c739a";

function traceEuclidean(a, b) {
    let x = Math.abs(a);
    let y = Math.abs(b);
    const steps = [];
    while (y !== 0) {
        const rem = x % y;
        steps.push([steps.length + 1, x, y, rem]);
        x = y;
        y = rem;
    }
    return { gcd: x, steps, iterations: steps.length };
}

function buildPair(rng, { allowNegative = false } = {}) {
    const mode = pick(rng, ["general", "swap-first", "fibonacci-like"]);
    let a;
    let b;
    if (mode === "fibonacci-like") {
        const fibPairs = [
            [34, 21],
            [55, 34],
            [89, 55],
            [144, 89],
            [233, 144],
            [377, 233],
        ];
        [a, b] = pick(rng, fibPairs);
        if (rng() < 0.4) [a, b] = [b, a];
    } else if (mode === "swap-first") {
        const g = pick(rng, [1, 2, 3, 4, 5, 6, 7, 9, 12]);
        const small = randInt(rng, 2, 12);
        const large = randInt(rng, small + 1, 26);
        a = g * small;
        b = g * large;
    } else {
        const g = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 15]);
        const m1 = randInt(rng, 2, 22);
        const m2 = randInt(rng, 2, 22);
        a = g * Math.max(m1, m2);
        b = g * Math.min(m1, m2);
        if (a === b) a += g;
    }
    if (allowNegative) {
        if (rng() < 0.35) a = -a;
        if (rng() < 0.25) b = -b;
    }
    return [a, b];
}

export default {
    slug: "euclidean-algorithm",
    title: "Euclidean Algorithm",
    generators: [
        {
            id: "compute-gcd",
            label: "Compute gcd(a, b)",
            generate(rng) {
                const [a, b] = buildPair(rng, { allowNegative: true });
                const { gcd, steps } = traceEuclidean(a, b);

                return {
                    promptBlocks: [
                        {
                            type: "text",
                            text: `Compute $\\gcd(${a}, ${b})$ using the iterative Euclidean algorithm \`while (y != 0) { rem = x % y; x = y; y = rem; }\` initialized with \`x = |${a}|\` and \`y = |${b}|\`.`,
                        },
                        {
                            type: "text",
                            text: "Convention: the greatest common divisor is always non-negative.",
                        },
                    ],
                    input: {
                        placeholder: "e.g. 21",
                        hint: "Positive integer",
                        check(raw) {
                            const parsed = parseIntInput(raw);
                            if (parsed === null || parsed < 0) {
                                return { status: "invalid", message: "Enter a non-negative integer." };
                            }
                            if (parsed === gcd) {
                                return { status: "correct", message: `Correct — gcd(${a}, ${b}) = ${gcd}.` };
                            }
                            return {
                                status: "incorrect",
                                message: `Not quite (you entered ${parsed}). Check the remainder table or reveal the worked steps.`,
                            };
                        },
                    },
                    answerSummary: String(gcd),
                    explanationBlocks: [
                        {
                            type: "table",
                            headers: ["Step", "x", "y", "x % y"],
                            rows: steps.map((row) => row.map(String)),
                        },
                        {
                            type: "text",
                            text: `When \`y\` reaches \`0\`, \`x = ${gcd}\`, so $\\gcd(${a}, ${b}) = ${gcd}$.`,
                        },
                    ],
                    meta: { kind: "compute-gcd", a, b, expected: gcd },
                };
            },
        },
        {
            id: "iteration-count",
            label: "Count modulo iterations",
            generate(rng) {
                const [a, b] = buildPair(rng, { allowNegative: false });
                const { gcd, steps, iterations } = traceEuclidean(a, b);

                return {
                    promptBlocks: [
                        {
                            type: "text",
                            text: `Starting with \`x = ${a}\` and \`y = ${b}\`, how many times does the loop body execute in:`,
                        },
                        {
                            type: "code",
                            lang: "cpp",
                            code: "int steps = 0;\nwhile (y != 0) {\n    int rem = x % y;\n    x = y;\n    y = rem;\n    ++steps;\n}",
                        },
                        {
                            type: "text",
                            text: "Note: if `x < y` initially, the first iteration swaps them via `x % y == x` and still counts as 1 step.",
                        },
                    ],
                    input: {
                        placeholder: "e.g. 4",
                        hint: "Non-negative integer",
                        check(raw) {
                            const parsed = parseIntInput(raw);
                            if (parsed === null || parsed < 0) {
                                return { status: "invalid", message: "Enter a non-negative integer." };
                            }
                            if (parsed === iterations) {
                                return { status: "correct", message: `Correct — loop runs ${iterations} times.` };
                            }
                            return {
                                status: "incorrect",
                                message: `Not quite (you entered ${parsed}). Count every modulo step until y becomes 0 (including any initial swap).`,
                            };
                        },
                    },
                    answerSummary: `${iterations} ${iterations === 1 ? "iteration" : "iterations"} (gcd = ${gcd})`,
                    explanationBlocks: [
                        {
                            type: "table",
                            headers: ["Step", "x", "y", "x % y"],
                            rows: steps.map((row) => row.map(String)),
                        },
                        {
                            type: "text",
                            text: `The loop terminates with \`y == 0\` after **${iterations}** ${iterations === 1 ? "iteration" : "iterations"}, returning \`gcd = ${gcd}\`.`,
                        },
                    ],
                    meta: { kind: "iteration-count", a, b, gcd, expected: iterations },
                };
            },
        },
    ],
};
