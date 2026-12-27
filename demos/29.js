const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

export default {
    id: 29,
    title: "29. Divide Two Integers",
    subtitle:
        "Uses 64-bit `llabs` magnitudes and doubles `multiple` / `power` while `(multiple << 1) <= absDividend` to avoid signed 32-bit overflow.",
    presets: [
        { name: "Example 1 (10 / 3)", input: { dividend: 10, divisor: 3 } },
        { name: "Example 2 (7 / -3)", input: { dividend: 7, divisor: -3 } },
        { name: "Multi-Shift (43 / 5)", input: { dividend: 43, divisor: 5 } },
        { name: "INT_MIN / 2", input: { dividend: -2147483648, divisor: 2 } },
        { name: "Overflow Guard", input: { dividend: -2147483648, divisor: -1 } },
    ],
    fields: [
        { key: "dividend", label: "dividend (32-bit int)", type: "number", min: INT_MIN, max: INT_MAX, placeholder: "43" },
        { key: "divisor", label: "divisor (non-zero 32-bit int)", type: "number", min: INT_MIN, max: INT_MAX, placeholder: "5" },
    ],
    code: [
        "int divide(int dividend, int divisor) {",
        "    if (dividend == INT_MIN && divisor == -1)",
        "        return INT_MAX;",
        "    long long absDividend = llabs((long long)dividend);",
        "    long long absDivisor = llabs((long long)divisor);",
        "    long long quotient = 0;",
        "    while (absDividend >= absDivisor) {",
        "        long long multiple = absDivisor;",
        "        long long power = 1;",
        "        while ((multiple << 1) <= absDividend) {",
        "            multiple <<= 1;",
        "            power <<= 1;",
        "        }",
        "        quotient += power;",
        "        absDividend -= multiple;",
        "    }",
        "    return (dividend > 0) == (divisor > 0) ? quotient : -quotient;",
        "}",
    ],
    trace(input) {
        const dividend = input?.dividend;
        const divisor = input?.divisor;
        if (!Number.isInteger(dividend) || dividend < INT_MIN || dividend > INT_MAX) {
            throw new Error("dividend must be a 32-bit signed integer.");
        }
        if (!Number.isInteger(divisor) || divisor < INT_MIN || divisor > INT_MAX || divisor === 0) {
            throw new Error("divisor must be a non-zero 32-bit signed integer.");
        }

        const steps = [];
        if (dividend === INT_MIN && divisor === -1) {
            steps.push({
                title: "`dividend == INT_MIN && divisor == -1` — Return `INT_MAX`",
                note: "`2147483648` overflows 32-bit signed int, so return `2147483647`.",
                activeLine: 2,
                vars: { dividend, divisor, returnValue: INT_MAX },
                views: [
                    {
                        type: "kv",
                        label: "Overflow Guard",
                        items: [
                            { label: "dividend", value: dividend },
                            { label: "divisor", value: divisor },
                            { label: "Return", value: INT_MAX, accent: true },
                        ],
                    },
                ],
            });
            return steps;
        }

        let absDividend = BigInt(Math.abs(dividend));
        const absDivisor = BigInt(Math.abs(divisor));
        let quotient = 0n;
        const chunks = [];

        steps.push({
            title: `Init \`absDividend = ${absDividend}\`, \`absDivisor = ${absDivisor}\``,
            note: "Cast to `long long` before `llabs(...)` so `INT_MIN` is represented safely without overflow.",
            activeLine: 5,
            vars: { absDividend: absDividend.toString(), absDivisor: absDivisor.toString(), quotient: "0" },
            views: [
                {
                    type: "kv",
                    label: "Division State",
                    items: [
                        { label: "absDividend", value: absDividend.toString() },
                        { label: "absDivisor", value: absDivisor.toString() },
                        { label: "quotient", value: "0" },
                    ],
                },
            ],
        });

        while (absDividend >= absDivisor) {
            let multiple = absDivisor;
            let power = 1n;
            while ((multiple << 1n) <= absDividend) {
                multiple <<= 1n;
                power <<= 1n;
            }
            quotient += power;
            absDividend -= multiple;
            chunks.push(`${power}×${absDivisor}=${multiple}`);

            steps.push({
                title: `Doubled to \`multiple = ${multiple}\` (\`power = ${power}\`) $\\to$ subtract`,
                note: `Next doubled value \`${multiple << 1n}\` exceeds dividend; add \`${power}\` to \`quotient\`, leaving \`absDividend = ${absDividend}\`.`,
                activeLine: 14,
                vars: {
                    multiple: multiple.toString(),
                    power: power.toString(),
                    absDividend: absDividend.toString(),
                    quotient: quotient.toString(),
                },
                views: [
                    {
                        type: "kv",
                        label: "Double & Subtract",
                        items: [
                            { label: "power", value: power.toString() },
                            { label: "multiple", value: multiple.toString() },
                            { label: "quotient", value: quotient.toString(), accent: true },
                            { label: "Remaining absDividend", value: absDividend.toString() },
                        ],
                    },
                    {
                        type: "array",
                        label: "Subtracted Chunks",
                        items: chunks.map((c, idx) => ({ value: c, state: idx === chunks.length - 1 ? "active" : "found" })),
                    },
                ],
            });
        }

        const sameSign = (dividend > 0) === (divisor > 0);
        const signedResult = sameSign ? quotient : -quotient;

        steps.push({
            title: `Apply sign $\\to$ Return \`${signedResult}\``,
            note: sameSign
                ? "Dividend and divisor share the same sign, so return `+quotient`."
                : "Dividend and divisor have opposite signs, so negate `quotient`.",
            activeLine: 16,
            vars: {
                quotient: quotient.toString(),
                remainder: absDividend.toString(),
                result: signedResult.toString(),
            },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Same Sign", value: String(sameSign) },
                        { label: "Remainder", value: absDividend.toString() },
                        { label: "Return", value: signedResult.toString(), accent: true },
                    ],
                },
                ...(chunks.length > 0
                    ? [{ type: "array", label: "Subtracted Chunks", items: chunks.map((c) => ({ value: c, state: "found" })) }]
                    : []),
            ],
        });

        return steps;
    },
};
