import { randInt, pick, shuffle, normalizeToken, parseIntInput } from "./helpers.js?v=65012c739a";

function integerInput(expected) {
    return {
        placeholder: "Integer",
        hint: "Enter a single whole number.",
        check(raw) {
            const value = parseIntInput(raw);
            if (value === null) return { status: "invalid", message: "Enter an integer." };
            return value === expected
                ? { status: "correct", message: "Correct!" }
                : { status: "incorrect", message: "Check your calculation." };
        },
    };
}

function loopCount(rng) {
    const pattern = pick(rng, ["halving", "triangular", "strided", "sequential"]);
    let params, expected, code, steps;
    if (pattern === "triangular") {
        const n = randInt(rng, 4, 15);
        const offset = randInt(rng, 0, 1);
        params = { n, offset };
        code = `for (int i = 0; i < n; ++i)\n    for (int j = ${offset ? "i + 1" : "i"}; j < n; ++j) ++ops;`;
        expected = n * (n + 1 - 2 * offset) / 2;
        steps = `The inner counts decrease from ${n - offset} to ${1 - offset}. Their sum is ${n} × (${n - offset} + ${1 - offset}) / 2 = ${expected}.`;
    } else if (pattern === "strided") {
        const n = randInt(rng, 10, 45);
        const start = randInt(rng, 0, 3);
        const step = randInt(rng, 2, 5);
        params = { n, start, step };
        code = `for (int i = ${start}; i < n; i += ${step}) ++ops;`;
        expected = Math.ceil((n - start) / step);
        steps = `Stop before ${n}. The number of strides is ceil((${n} − ${start}) / ${step}) = ${expected}.`;
    } else {
        const sequential = pattern === "sequential";
        const n = randInt(rng, 8, sequential ? 40 : 120);
        const b = sequential ? 2 : randInt(rng, 2, 3);
        params = { n, b };
        code = (sequential ? "for (int i = 0; i < n; ++i) ++ops;\n" : "")
            + `for (int k = n; k > 1; k /= ${b}) ++ops;`;
        const visits = [];
        for (let k = n; k > 1; k = Math.floor(k / b)) visits.push(k);
        expected = (sequential ? n : 0) + visits.length;
        steps = `Integer division by ${b} gives these k values above 1: ${visits.join(", ")}. `
            + (sequential ? `Add the linear loop for ${n} + ${visits.length} = ${expected} increments.` : `That gives ${expected} increments.`);
    }
    return {
        promptBlocks: [
            { type: "text", text: "What is the exact final value of ops?" },
            { type: "code", lang: "cpp", code: `int n = ${params.n};\nint ops = 0;\n${code}` },
        ],
        input: integerInput(expected),
        answerSummary: String(expected),
        explanationBlocks: [{ type: "text", text: steps }],
        meta: { kind: "exact-loop-count", pattern, params, expected },
    };
}

const classes = ["1", "log n", "n", "n log n", "n^2", "n^3"];

function parseClass(raw) {
    const token = normalizeToken(raw).toLowerCase().replace(/\s/g, "")
        .replace(/²/g, "^2").replace(/³/g, "^3").replace(/^o\((.*)\)$/, "$1")
        .replace(/^n[·*](?=log)/, "n").replace(/log(?:_?2)?\(n\)$/, "logn");
    return classes.find(id => id.replaceAll(" ", "") === token);
}

function simplify(rng) {
    const terms = shuffle(rng, classes).slice(0, randInt(rng, 2, 3))
        .map(classId => ({ coeff: randInt(rng, 2, 19), classId }));
    const expression = terms.map(({ coeff, classId }) => classId === "1" ? String(coeff) : `${coeff} ${classId}`).join(" + ");
    const expectedClass = classes[Math.max(...terms.map(term => classes.indexOf(term.classId)))];
    const expectedBigO = `O(${expectedClass})`;
    return {
        promptBlocks: [{ type: "text", text: `Give the tightest simplified Big-O for ${expression}.` }],
        input: {
            placeholder: "O(...)",
            hint: `Use one growth term from ${classes.join(", ")}. The O(...) wrapper is optional.`,
            check(raw) {
                const value = parseClass(raw);
                if (!value) return { status: "invalid", message: "Enter one recognized growth term." };
                return value === expectedClass
                    ? { status: "correct", message: "Correct!" }
                    : { status: "incorrect", message: "Compare the growth rates again." };
            },
        },
        answerSummary: expectedBigO,
        explanationBlocks: [
            { type: "text", text: `From slowest to fastest, the terms without coefficients are ${classes.filter(id => terms.some(t => t.classId === id)).join(", ")}. Drop constant factors and slower terms to get ${expectedBigO}.` },
        ],
        meta: { kind: "simplify-big-o", terms, expectedClass, expectedBigO },
    };
}

export default {
    slug: "time-and-space-complexity",
    title: "Time and Space Complexity (Big-O)",
    generators: [
        { id: "exact-loop-count", label: "Exact loop count", generate: loopCount },
        { id: "simplify-big-o", label: "Simplify Big-O", generate: simplify },
    ],
};
