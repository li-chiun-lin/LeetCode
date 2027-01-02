/**
 * Parametric exercise generators for Binary Search.
 * Strictly follows algorithms/binary-search.md:
 *   - 0-indexed sorted ascending array
 *   - half-open interval [lo, hi)
 *   - mid = lo + Math.floor((hi - lo) / 2)
 */

import {
    formatArray,
    parseIntInput,
    parseIntListInput,
    pick,
    randInt,
    randSortedInts,
} from "./helpers.js?v=65012c739a";

function buildSortedWithDuplicates(rng) {
    const len = randInt(rng, 6, 10);
    const poolMax = randInt(rng, 10, 22);
    const values = randSortedInts(rng, len, 1, poolMax, true);
    if (new Set(values).size === values.length) {
        const idx = randInt(rng, 0, len - 2);
        values[idx + 1] = values[idx];
    }
    return values;
}

function chooseTarget(rng, values) {
    const mode = pick(rng, ["existing", "duplicate", "gap", "below", "above"]);
    if (mode === "below") return Math.max(0, values[0] - randInt(rng, 1, 3));
    if (mode === "above") return values[values.length - 1] + randInt(rng, 1, 3);
    if (mode === "duplicate") {
        const dups = values.filter((v, i) => i > 0 && v === values[i - 1]);
        if (dups.length > 0) return pick(rng, dups);
    }
    if (mode === "gap") {
        const gaps = [];
        for (let i = 0; i < values.length - 1; i += 1) {
            if (values[i + 1] - values[i] > 1) {
                gaps.push(randInt(rng, values[i] + 1, values[i + 1] - 1));
            }
        }
        if (gaps.length > 0) return pick(rng, gaps);
    }
    return pick(rng, values);
}

function traceLowerBound(values, target) {
    let lo = 0;
    let hi = values.length;
    const steps = [];
    while (lo < hi) {
        const mid = lo + Math.floor((hi - lo) / 2);
        const val = values[mid];
        if (val < target) {
            steps.push([steps.length + 1, lo, hi, mid, val, `${val} < ${target} -> lo = ${mid + 1}`]);
            lo = mid + 1;
        } else {
            steps.push([steps.length + 1, lo, hi, mid, val, `${val} >= ${target} -> hi = ${mid}`]);
            hi = mid;
        }
    }
    return { result: lo, steps };
}

function traceExactSearch(values, target) {
    let lo = 0;
    let hi = values.length;
    const mids = [];
    const steps = [];
    let foundIdx = -1;
    while (lo < hi) {
        const mid = lo + Math.floor((hi - lo) / 2);
        const val = values[mid];
        mids.push(mid);
        if (val === target) {
            steps.push([steps.length + 1, lo, hi, mid, val, `match -> return ${mid}`]);
            foundIdx = mid;
            break;
        }
        if (val < target) {
            steps.push([steps.length + 1, lo, hi, mid, val, `${val} < ${target} -> lo = ${mid + 1}`]);
            lo = mid + 1;
        } else {
            steps.push([steps.length + 1, lo, hi, mid, val, `${val} > ${target} -> hi = ${mid}`]);
            hi = mid;
        }
    }
    return { foundIdx, mids, steps };
}

export default {
    slug: "binary-search",
    title: "Binary Search",
    generators: [
        {
            id: "lower-bound-index",
            label: "Lower-bound index",
            generate(rng) {
                const values = buildSortedWithDuplicates(rng);
                const target = chooseTarget(rng, values);
                const { result, steps } = traceLowerBound(values, target);
                const idxRow = values.map((_, i) => String(i));
                const valRow = values.map(String);

                return {
                    promptBlocks: [
                        {
                            type: "text",
                            text: `Using half-open bounds \`[lo, hi)\` with \`mid = lo + floor((hi - lo) / 2)\`, what does **lower-bound search** return for \`target = ${target}\` in the 0-indexed sorted array below?`,
                        },
                        {
                            type: "table",
                            headers: ["index", ...idxRow],
                            rows: [["value", ...valRow]],
                        },
                        {
                            type: "text",
                            text: "Convention: return the first index `i` in `[0, n]` such that `values[i] >= target` (so return `n` when every element is strictly smaller than `target`).",
                        },
                    ],
                    input: {
                        placeholder: `e.g. ${Math.min(2, values.length)}`,
                        hint: `Integer in [0, ${values.length}]`,
                        check(raw) {
                            const parsed = parseIntInput(raw);
                            if (parsed === null) {
                                return { status: "invalid", message: "Enter a single integer index." };
                            }
                            if (parsed === result) {
                                return { status: "correct", message: `Correct — lower bound is index ${result}.` };
                            }
                            return {
                                status: "incorrect",
                                message: `Not quite (you entered ${parsed}). Try tracing [lo, hi) again or reveal the worked steps.`,
                            };
                        },
                    },
                    answerSummary: `Index ${result}`,
                    explanationBlocks: [
                        {
                            type: "table",
                            headers: ["Step", "lo", "hi", "mid", "values[mid]", "Update"],
                            rows: steps.map((row) => row.map(String)),
                        },
                        {
                            type: "text",
                            text:
                                result === values.length
                                    ? `Loop ends with \`lo == hi == ${result}\`. No element is \`>= ${target}\`, so the lower bound is \`n = ${result}\`.`
                                    : `Loop ends with \`lo == hi == ${result}\`, pointing at the first element \`values[${result}] = ${values[result]} >= ${target}\`.`,
                        },
                    ],
                    meta: { kind: "lower-bound-index", values, target, expected: result },
                };
            },
        },
        {
            id: "exact-mid-sequence",
            label: "Trace visited mid indices",
            generate(rng) {
                const len = randInt(rng, 7, 11);
                const values = randSortedInts(rng, len, 1, 30, false);
                const target = pick(rng, [
                    pick(rng, values),
                    pick(rng, values),
                    values[randInt(rng, 0, len - 1)] + (rng() < 0.5 ? 1 : -1),
                ]);
                const { foundIdx, mids, steps } = traceExactSearch(values, target);

                return {
                    promptBlocks: [
                        {
                            type: "text",
                            text: `Run **exact binary search** on the 0-indexed sorted array \`${formatArray(values)}\` for \`target = ${target}\`, using half-open bounds \`[lo, hi)\` initialized to \`[0, ${len})\` and \`mid = lo + floor((hi - lo) / 2)\`.`,
                        },
                        {
                            type: "text",
                            text: "List every `mid` index inspected, in order, separated by spaces or commas (stop immediately when `values[mid] == target`).",
                        },
                    ],
                    input: {
                        placeholder: "e.g. 4, 2, 3",
                        hint: "Sequence of 0-based indices",
                        check(raw) {
                            const parsed = parseIntListInput(raw);
                            if (!parsed || parsed.length === 0) {
                                return { status: "invalid", message: "Enter one or more integers separated by spaces or commas." };
                            }
                            const match =
                                parsed.length === mids.length &&
                                parsed.every((val, i) => val === mids[i]);
                            if (match) {
                                return {
                                    status: "correct",
                                    message: `Correct — visited mid indices are ${mids.join(", ")}.`,
                                };
                            }
                            return {
                                status: "incorrect",
                                message: `Not quite (you entered ${parsed.join(", ")}). Check half-open bound updates or reveal the worked trace.`,
                            };
                        },
                    },
                    answerSummary: `${mids.join(", ")} (${foundIdx === -1 ? "not found" : `found at index ${foundIdx}`})`,
                    explanationBlocks: [
                        {
                            type: "table",
                            headers: ["Step", "lo", "hi", "mid", "values[mid]", "Action"],
                            rows: steps.map((row) => row.map(String)),
                        },
                        {
                            type: "text",
                            text:
                                foundIdx === -1
                                    ? `The loop finishes with \`lo == hi\`, so \`${target}\` is absent after inspecting indices \`${mids.join(", ")}\`.`
                                    : `Target \`${target}\` matches at index \`${foundIdx}\` after inspecting indices \`${mids.join(", ")}\`.`,
                        },
                    ],
                    meta: { kind: "exact-mid-sequence", values, target, expectedMids: mids, foundIdx },
                };
            },
        },
    ],
};
