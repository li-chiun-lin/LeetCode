const INT_MAX = 2147483647;
const INT_MIN = -2147483648;
const LIMIT = Math.floor(INT_MAX / 10);

function digitItems(num, highlightLast = false, state = "default") {
    const digits = String(num).split("");
    return digits.map((d, idx) => ({
        value: d,
        state: highlightLast && idx === digits.length - 1 ? "active" : state,
    }));
}

export default {
    id: 7,
    title: "7. Reverse Integer — Pop Digits with Overflow Guard",
    subtitle:
        "Normalizes `sign`, pops `x % 10` onto `reversed`, and guards against 32-bit overflow with `reversed > INT_MAX / 10`.",
    presets: [
        { name: "Example 1", input: { x: 123 } },
        { name: "Negative", input: { x: -123 } },
        { name: "Trailing Zero", input: { x: 120 } },
        { name: "32-bit Overflow", input: { x: 1534236469 } },
        { name: "INT_MIN", input: { x: -2147483648 } },
    ],
    fields: [
        {
            key: "x",
            label: "x (signed 32-bit integer)",
            type: "number",
            min: INT_MIN,
            max: INT_MAX,
            placeholder: "123",
        },
    ],
    code: [
        "int reversed = 0, sign = 1;",
        "if (x < INT_MAX * -1) return 0;",
        "if (x < 0) { sign = -1; x *= sign; }",
        "while (x > 0) {",
        "    if (reversed > INT_MAX / 10) return 0;",
        "    reversed = (reversed * 10) + (x % 10);",
        "    x /= 10;",
        "}",
        "return reversed * sign;",
    ],
    trace(input) {
        let x = input?.x;
        if (!Number.isInteger(x) || x < INT_MIN || x > INT_MAX) {
            throw new Error(`x must be an integer in [${INT_MIN}, ${INT_MAX}].`);
        }

        const steps = [];
        let reversed = 0;
        let sign = 1;

        steps.push({
            title: "Initialize `reversed = 0`, `sign = 1`",
            note: "Check `x < INT_MAX * -1` ($-2147483647$) first so negating `INT_MIN` never causes signed overflow.",
            activeLine: 0,
            vars: { x, reversed, sign, "INT_MAX / 10": LIMIT },
            views: [
                {
                    type: "kv",
                    label: "State",
                    items: [
                        { label: "x", value: x },
                        { label: "reversed", value: 0 },
                        { label: "sign", value: 1 },
                        { label: "INT_MAX / 10", value: LIMIT },
                    ],
                },
            ],
        });

        if (x < -INT_MAX) {
            steps.push({
                title: "Guard Triggered — `x < INT_MAX * -1`, return `0`",
                note: "`x = " + x + "` cannot be negated within signed 32-bit `int`, so return $0$ immediately.",
                activeLine: 1,
                vars: { x, result: 0 },
                views: [
                    {
                        type: "kv",
                        label: "Overflow Guard",
                        items: [
                            { label: "x", value: x },
                            { label: "-INT_MAX", value: -INT_MAX },
                            { label: "Result", value: 0, accent: true },
                        ],
                    },
                ],
            });
            return steps;
        }

        if (x < 0) {
            sign = -1;
            x *= sign;
            steps.push({
                title: "Record `sign = -1` and negate `x` $\\to$ `" + x + "`",
                note: "Save `sign = -1` and work with positive `x = " + x + "`.",
                activeLine: 2,
                vars: { x, reversed, sign },
                views: [
                    {
                        type: "kv",
                        label: "Sign Normalized",
                        items: [
                            { label: "sign", value: -1, accent: true },
                            { label: "Positive x", value: x },
                            { label: "reversed", value: reversed },
                        ],
                    },
                    { type: "array", label: "Digits of x", items: digitItems(x, true) },
                ],
            });
        }

        while (x > 0) {
            if (reversed > LIMIT) {
                steps.push({
                    title: "Overflow Guard — `reversed = " + reversed + " > " + LIMIT + "`, return `0`",
                    note: "Multiplying `reversed` by $10$ would exceed `INT_MAX` ($" + INT_MAX + "$). Return $0$.",
                    activeLine: 4,
                    vars: { reversed, "INT_MAX / 10": LIMIT, result: 0 },
                    views: [
                        {
                            type: "kv",
                            label: "Overflow Detected",
                            items: [
                                { label: "reversed", value: reversed },
                                { label: "INT_MAX / 10", value: LIMIT },
                                { label: "Result", value: 0, accent: true },
                            ],
                        },
                        { type: "array", label: "Remaining x", items: digitItems(x, false, "muted") },
                        { type: "array", label: "reversed digits", items: digitItems(reversed, false, "removed") },
                    ],
                });
                return steps;
            }

            const d = x % 10;
            const prevRev = reversed;
            reversed = reversed * 10 + d;
            x = Math.floor(x / 10);

            steps.push({
                title: "Pop `" + d + "` from `x` $\\to$ `reversed = " + reversed + "`",
                note: "`reversed = " + prevRev + " * 10 + " + d + " = " + reversed + "`, and remaining `x = " + x + "`.",
                activeLine: 5,
                vars: { popped: d, reversed, x, sign },
                views: [
                    {
                        type: "kv",
                        label: "Digit Shift",
                        items: [
                            { label: "sign", value: sign },
                            { label: "Popped (x % 10)", value: d },
                            { label: "New reversed", value: reversed, accent: true },
                            { label: "Remaining x", value: x },
                        ],
                    },
                    {
                        type: "array",
                        label: "Remaining x",
                        items: x > 0 ? digitItems(x, true) : [{ value: "0", state: "muted" }],
                    },
                    { type: "array", label: "Built reversed", items: digitItems(reversed, true, "default") },
                ],
            });
        }

        const result = reversed * sign;
        steps.push({
            title: "Return `reversed * sign = " + result + "`",
            note: "All digits processed. Multiply `reversed = " + reversed + "` by `sign = " + sign + "` to get $" + result + "$.",
            activeLine: 8,
            vars: { reversed, sign, result },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "reversed", value: reversed },
                        { label: "sign", value: sign },
                        { label: "Result", value: result, accent: true },
                    ],
                },
                { type: "array", label: "Final Digits", items: digitItems(result, false, "found") },
            ],
        });

        return steps;
    },
};
