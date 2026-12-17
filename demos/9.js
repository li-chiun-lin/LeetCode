function digitsOf(num, highlightLast = false, state = "default") {
    const chars = String(num).split("");
    return chars.map((d, idx) => ({
        value: d,
        state: highlightLast && idx === chars.length - 1 ? "active" : state,
    }));
}

export default {
    id: 9,
    title: "9. Palindrome Number — Full Digit Reversal",
    subtitle:
        "Rejects negatives (`x < 0`), builds `reversed` digit by digit from `remaining`, and checks `reversed == x`.",
    presets: [
        { name: "Palindrome", input: { x: 121 } },
        { name: "Negative", input: { x: -121 } },
        { name: "Not Palindrome", input: { x: 10 } },
        { name: "Even Palindrome", input: { x: 1221 } },
    ],
    fields: [{ key: "x", label: "x (integer)", type: "number", placeholder: "121" }],
    code: [
        "long reversed = 0;",
        "int remaining = x;",
        "if (x < 0) return false;",
        "while (remaining) {",
        "    reversed *= 10;",
        "    reversed += remaining % 10;",
        "    remaining /= 10;",
        "}",
        "return reversed == x;",
    ],
    trace(input) {
        const x = input?.x;
        if (!Number.isInteger(x) || !Number.isSafeInteger(x)) {
            throw new Error("x must be a valid integer.");
        }

        const steps = [];
        let reversed = 0;
        let remaining = x;

        steps.push({
            title: "Initialize `reversed = 0`, `remaining = " + x + "`",
            note: "Copy `x` into `remaining` so we can peel digits off `remaining` and compare `reversed == x` at the end.",
            activeLine: 1,
            vars: { x, remaining, reversed },
            views: [
                {
                    type: "kv",
                    label: "State",
                    items: [
                        { label: "Original x", value: x },
                        { label: "remaining", value: remaining },
                        { label: "reversed", value: 0 },
                    ],
                },
                { type: "array", label: "Digits of x", items: digitsOf(x) },
            ],
        });

        if (x < 0) {
            steps.push({
                title: "Negative input `x = " + x + " < 0` — Return `false`",
                note: "A negative sign cannot appear at the end of a number, so return `false` immediately.",
                activeLine: 2,
                vars: { x, result: "false" },
                views: [
                    {
                        type: "kv",
                        label: "Final Result",
                        items: [
                            { label: "Original x", value: x },
                            { label: "Result", value: "false", accent: true },
                        ],
                    },
                    { type: "array", label: "Digits of x", items: digitsOf(x, false, "removed") },
                ],
            });
            return steps;
        }

        while (remaining > 0) {
            const d = remaining % 10;
            const prevRev = reversed;
            reversed = reversed * 10 + d;
            remaining = Math.floor(remaining / 10);

            steps.push({
                title: "Extract digit `" + d + "` $\\to$ `reversed = " + reversed + "`",
                note: "`reversed = " + prevRev + " * 10 + " + d + " = " + reversed + "`, and `remaining = " + remaining + "`.",
                activeLine: 5,
                vars: { digit: d, reversed, remaining },
                views: [
                    {
                        type: "kv",
                        label: "Digit Reversal",
                        items: [
                            { label: "Original x", value: x },
                            { label: "remaining", value: remaining },
                            { label: "reversed", value: reversed, accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "remaining",
                        items: remaining > 0 ? digitsOf(remaining, true) : [{ value: "0", state: "muted" }],
                    },
                    { type: "array", label: "Built reversed", items: digitsOf(reversed, true) },
                ],
            });
        }

        const isPal = reversed === x;
        steps.push({
            title: "Compare `reversed == x`: `" + reversed + " == " + x + "` $\\to$ `" + isPal + "`",
            note: isPal
                ? "`reversed` equals `x`, so `" + x + "` is a palindrome."
                : "`reversed = " + reversed + "` differs from `x = " + x + "`, so return `false`.",
            activeLine: 8,
            vars: { reversed, x, result: String(isPal) },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Original x", value: x },
                        { label: "reversed", value: reversed },
                        { label: "Result", value: String(isPal), accent: true },
                    ],
                },
                { type: "array", label: "Original x", items: digitsOf(x, false, isPal ? "found" : "default") },
                { type: "array", label: "reversed", items: digitsOf(reversed, false, isPal ? "found" : "removed") },
            ],
        });

        return steps;
    },
};
