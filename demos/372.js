/**
 * Interactive universal obsidian atelier visualization for LeetCode #372: Super Pow.
 * Grounded strictly in `0/372. Super Pow.md`:
 *   - MOD = 1337
 *   - modPow(base, exp): binary exponentiation modulo 1337
 *   - superPow(a, b): scan b from right to left; result = (result * modPow(a, b[i])) % MOD; a = modPow(a, 10);
 */

const MOD = 1337;

function modPowValue(base, exp) {
    let res = 1;
    let b = ((base % MOD) + MOD) % MOD;
    let e = exp;
    while (e > 0) {
        if (e & 1) res = (res * b) % MOD;
        b = (b * b) % MOD;
        e >>= 1;
    }
    return res;
}

function makeDigitItems(digits, activeIdx) {
    return digits.map((d, idx) => {
        let state = "default";
        if (activeIdx === -1) state = "found";
        else if (idx === activeIdx) state = "active";
        else if (idx > activeIdx) state = "found";
        return { value: d, state };
    });
}

function makeExpBits(exp) {
    const bits = exp.toString(2).split("");
    return bits.map((ch, idx) => ({
        value: ch,
        state: idx === bits.length - 1 ? (ch === "1" ? "found" : "highlight") : ch === "1" ? "active" : "muted",
    }));
}

export default {
    id: 372,
    title: "372. Super Pow — Decimal Lifting & Binary Exponentiation",
    subtitle:
        "Processes exponent array `b` right-to-left, folding `modPow(a, b[i])` into `result` and lifting `a = modPow(a, 10)` mod $1337$.",
    presets: [
        { name: "Example 1 (2^3)", input: { a: 2, b: [3] } },
        { name: "Example 2 (2^10)", input: { a: 2, b: [1, 0] } },
        { name: "Example 3 (2147483647^200)", input: { a: 2147483647, b: [2, 0, 0] } },
        { name: "Multi-Digit (3^456)", input: { a: 3, b: [4, 5, 6] } },
    ],
    fields: [
        { key: "a", label: "a (positive integer)", type: "number", min: 1, max: 2147483647, placeholder: "2" },
        { key: "b", label: "b (digits 0..9, comma-separated)", type: "array", placeholder: "1, 0" },
    ],
    code: [
        "static constexpr int MOD = 1337;",
        "int modPow(int base, int exp) {",
        "    int res = 1; base %= MOD;",
        "    while (exp) {",
        "        if (exp & 1) res = (res * base) % MOD;",
        "        base = (base * base) % MOD;",
        "        exp >>= 1;",
        "    }",
        "    return res;",
        "}",
        "int superPow(int a, vector<int>& b) {",
        "    int result = 1; a %= MOD;",
        "    for (int i = b.size() - 1; i >= 0; --i) {",
        "        result = (result * modPow(a, b[i])) % MOD;",
        "        a = modPow(a, 10);",
        "    }",
        "    return result;",
        "}",
    ],
    randomInput() {
        const a = 2 + Math.floor(Math.random() * 500);
        const len = 2 + Math.floor(Math.random() * 3);
        const b = Array.from({ length: len }, (_, idx) => (idx === 0 ? 1 + Math.floor(Math.random() * 9) : Math.floor(Math.random() * 10)));
        return { a, b };
    },
    trace(input) {
        const aInput = Number(input?.a);
        const b = input?.b;

        if (!Number.isInteger(aInput) || aInput < 1) {
            throw new Error("a must be a positive integer.");
        }
        if (!Array.isArray(b) || b.length === 0 || b.length > 16) {
            throw new Error("b must contain between 1 and 16 decimal digits.");
        }
        if (!b.every((d) => Number.isInteger(d) && d >= 0 && d <= 9)) {
            throw new Error("Every element of b must be an integer digit from 0 to 9.");
        }

        const steps = [];
        let a = aInput % MOD;
        let result = 1;

        steps.push({
            title: `Initialize result = 1, a = ${aInput} % ${MOD} = ${a}`,
            note: "Process `b` from the least significant digit to the most significant digit.",
            vars: { MOD, a, result, i: b.length - 1 },
            views: [
                {
                    type: "kv",
                    label: "superPow State",
                    items: [
                        { label: "MOD", value: String(MOD) },
                        { label: "a (a^(10^k) mod 1337)", value: String(a), accent: true },
                        { label: "result", value: String(result), accent: true },
                        { label: "digits left", value: String(b.length) },
                    ],
                },
                {
                    type: "array",
                    label: "Exponent digits b (right-to-left)",
                    items: makeDigitItems(b, b.length - 1),
                    pointers: [{ index: b.length - 1, name: "i", color: "highlight" }],
                },
            ],
        });

        for (let i = b.length - 1; i >= 0; i -= 1) {
            const digit = b[i];

            // Trace binary exponentiation for modPow(a, digit)
            let res = 1;
            let base = a;
            let exp = digit;
            if (exp === 0) {
                steps.push({
                    title: `i = ${i}: modPow(${a}, 0) = 1`,
                    note: `Digit b[${i}] = 0 contributes factor 1 to result.`,
                    vars: { i, digit, result, a, modPow: 1 },
                    views: [
                        {
                            type: "kv",
                            label: `Digit b[${i}] = 0`,
                            items: [
                                { label: "base", value: String(a) },
                                { label: "exp (digit)", value: "0" },
                                { label: "modPow result", value: "1", accent: true },
                                { label: "running result", value: String(result), accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "Exponent digits b",
                            items: makeDigitItems(b, i),
                            pointers: [{ index: i, name: "i", color: "highlight" }],
                        },
                    ],
                });
            } else {
                while (exp > 0) {
                    const odd = (exp & 1) === 1;
                    const prevRes = res;
                    const prevBase = base;
                    const prevExp = exp;
                    if (odd) res = (res * base) % MOD;
                    base = (base * base) % MOD;
                    exp >>= 1;

                    steps.push({
                        title: `i = ${i}: modPow(${a}, ${digit}) — exp=${prevExp} (${odd ? "odd" : "even"})`,
                        note: odd
                            ? `Lowest bit is 1: res = (${prevRes} * ${prevBase}) % ${MOD} = ${res}; square base to ${base}.`
                            : `Lowest bit is 0: skip multiply (res = ${res}); square base to ${base}.`,
                        vars: { i, digit, exp: prevExp, res, base, result },
                        views: [
                            {
                                type: "kv",
                                label: `modPow(${a}, ${digit}) Step`,
                                items: [
                                    { label: "prev exp & 1", value: odd ? "1 (multiply)" : "0 (skip)", accent: odd },
                                    { label: "res", value: String(res), accent: true },
                                    { label: "next base", value: String(base) },
                                    { label: "next exp", value: String(exp) },
                                ],
                            },
                            {
                                type: "array",
                                label: `Current exp (${prevExp}) in binary`,
                                items: makeExpBits(prevExp),
                            },
                            {
                                type: "array",
                                label: "Exponent digits b",
                                items: makeDigitItems(b, i),
                                pointers: [{ index: i, name: "i", color: "highlight" }],
                            },
                        ],
                    });
                }
            }

            const prevResult = result;
            result = (result * res) % MOD;
            const prevA = a;
            a = modPowValue(a, 10);

            steps.push({
                title: `i = ${i}: result = (${prevResult} * ${res}) % ${MOD} = ${result}`,
                note: i > 0
                    ? `Lift base for next decimal digit: a = modPow(${prevA}, 10) = ${a}.`
                    : `Finished all digits; return result = ${result}.`,
                vars: { i, digit, factor: res, result, nextA: a },
                views: [
                    {
                        type: "kv",
                        label: i > 0 ? "Fold Factor & Lift Base" : "Final Folding",
                        items: [
                            { label: "factor modPow", value: String(res) },
                            { label: "result", value: String(result), accent: true },
                            { label: "prev a", value: String(prevA) },
                            { label: "a^10 mod 1337", value: String(a), accent: i > 0 },
                        ],
                    },
                    {
                        type: "array",
                        label: "Exponent digits b",
                        items: makeDigitItems(b, i - 1),
                        pointers: i > 0 ? [{ index: i - 1, name: "next", color: "#0f766e" }] : [],
                    },
                ],
            });
        }

        steps.push({
            title: `Return ${result}`,
            note: `${aInput}^[${b.join("")}] mod ${MOD} = ${result}.`,
            vars: { result, MOD },
            views: [
                {
                    type: "kv",
                    label: "Complete",
                    items: [
                        { label: "a", value: String(aInput) },
                        { label: "b", value: b.join("") },
                        { label: "MOD", value: String(MOD) },
                        { label: "return result", value: String(result), accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "Processed digits b",
                    items: makeDigitItems(b, -1),
                },
            ],
        });

        Object.assign(steps[steps.length - 1], { result, computationComplete: true });
        return steps;
    },
};
