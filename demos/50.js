function fmt(num) {
    if (!Number.isFinite(num)) return String(num);
    if (num === 0) return "0";
    return String(Number(num.toPrecision(8)));
}

export default {
    id: 50,
    title: "50. Pow(x, n)",
    subtitle:
        "Computes $x^n$ recursively by halving `n` toward zero (`n / 2`, `(n + 1) / 2`, `(n - 1) / 2`), handling negative exponents including `INT_MIN` safely.",
    presets: [
        { name: "Example 1 (2^10)", input: { x: 2, n: 10 } },
        { name: "Example 2 (2.1^3)", input: { x: 2.1, n: 3 } },
        { name: "Example 3 (2^-2)", input: { x: 2, n: -2 } },
        { name: "Odd Negative (2^-5)", input: { x: 2, n: -5 } },
        { name: "Zero Power (3^0)", input: { x: 3, n: 0 } },
    ],
    fields: [
        { key: "x", label: "x (base number)", type: "number", placeholder: "2" },
        { key: "n", label: "n (32-bit integer exponent)", type: "number", min: -2147483648, max: 2147483647, placeholder: "10" },
    ],
    code: [
        "double myPow(double x, int n) {",
        "    if (n == 0) return 1.0;",
        "    else if (n == -1) return 1 / x;",
        "    else if (n % 2 == 0) {",
        "        double half = myPow(x, n / 2);",
        "        return half * half;",
        "    } else if (n < 0) {",
        "        double half = myPow(x, (n + 1) / 2);",
        "        return half * half / x;",
        "    } else {",
        "        double half = myPow(x, (n - 1) / 2);",
        "        return x * half * half;",
        "    }",
        "}",
    ],
    trace(input) {
        const x = Number(input?.x);
        const n = input?.n;
        if (!Number.isFinite(x)) {
            throw new Error("x must be a valid finite number.");
        }
        if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) {
            throw new Error("n must be a 32-bit signed integer.");
        }

        const steps = [];
        const callStack = [];

        function stackQueue() {
            return callStack.map((f, idx) => ({
                value: f,
                tag: idx === callStack.length - 1 ? "top" : undefined,
                state: idx === callStack.length - 1 ? "active" : "default",
            }));
        }

        function myPow(exp) {
            callStack.push(`pow(n=${exp})`);
            if (exp === 0) {
                steps.push({
                    title: "Base case `n == 0` — Return `1.0`",
                    note: "Any base to the 0-th power returns `1.0`.",
                    activeLine: 1,
                    vars: { n: 0, returnVal: "1" },
                    views: [
                        { type: "kv", label: "Call Frame", items: [{ label: "n", value: 0 }, { label: "Return", value: "1", accent: true }, { label: "Depth", value: callStack.length }] },
                        { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                    ],
                });
                callStack.pop();
                return 1.0;
            }

            if (exp === -1) {
                const res = 1 / x;
                steps.push({
                    title: `Base case \`n == -1\` — Return \`1 / ${fmt(x)} = ${fmt(res)}\``,
                    note: "Stop recursing at `-1` to avoid shifting further below zero.",
                    activeLine: 2,
                    vars: { n: -1, returnVal: fmt(res) },
                    views: [
                        { type: "kv", label: "Call Frame", items: [{ label: "n", value: -1 }, { label: "Return", value: fmt(res), accent: true }, { label: "Depth", value: callStack.length }] },
                        { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                    ],
                });
                callStack.pop();
                return res;
            }

            if (exp % 2 === 0) {
                const sub = Math.trunc(exp / 2);
                steps.push({
                    title: `\`n = ${exp}\` (even) $\\to$ call \`myPow(x, ${sub})\``,
                    note: "Will return `half * half` on unwind.",
                    activeLine: 4,
                    vars: { n: exp, sub },
                    views: [
                        { type: "kv", label: "Descend (Even)", items: [{ label: "n", value: exp }, { label: "Next n", value: sub, accent: true }, { label: "Depth", value: callStack.length }] },
                        { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                    ],
                });
                const half = myPow(sub);
                const res = half * half;
                steps.push({
                    title: `Unwind \`n = ${exp}\`: \`half * half = ${fmt(half)}² = ${fmt(res)}\``,
                    note: `Returned \`${fmt(res)}\`.`,
                    activeLine: 5,
                    vars: { n: exp, half: fmt(half), returnVal: fmt(res) },
                    views: [
                        { type: "kv", label: "Unwind (Even)", items: [{ label: "n", value: exp }, { label: "half", value: fmt(half) }, { label: "Return", value: fmt(res), accent: true }] },
                        { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                    ],
                });
                callStack.pop();
                return res;
            }

            if (exp < 0) {
                const sub = Math.trunc((exp + 1) / 2);
                steps.push({
                    title: `\`n = ${exp}\` (odd negative) $\\to$ call \`myPow(x, ${sub})\``,
                    note: "Steps toward `0` via `(n + 1) / 2`; will return `half * half / x`.",
                    activeLine: 7,
                    vars: { n: exp, sub },
                    views: [
                        { type: "kv", label: "Descend (Odd Neg)", items: [{ label: "n", value: exp }, { label: "Next n", value: sub, accent: true }, { label: "Depth", value: callStack.length }] },
                        { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                    ],
                });
                const half = myPow(sub);
                const res = (half * half) / x;
                steps.push({
                    title: `Unwind \`n = ${exp}\`: \`half² / x = ${fmt(res)}\``,
                    note: `Returned \`${fmt(res)}\`.`,
                    activeLine: 8,
                    vars: { n: exp, half: fmt(half), returnVal: fmt(res) },
                    views: [
                        { type: "kv", label: "Unwind (Odd Neg)", items: [{ label: "n", value: exp }, { label: "half", value: fmt(half) }, { label: "Return", value: fmt(res), accent: true }] },
                        { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                    ],
                });
                callStack.pop();
                return res;
            }

            const sub = Math.trunc((exp - 1) / 2);
            steps.push({
                title: `\`n = ${exp}\` (odd positive) $\\to$ call \`myPow(x, ${sub})\``,
                note: "Will return `x * half * half` on unwind.",
                activeLine: 10,
                vars: { n: exp, sub },
                views: [
                    { type: "kv", label: "Descend (Odd Pos)", items: [{ label: "n", value: exp }, { label: "Next n", value: sub, accent: true }, { label: "Depth", value: callStack.length }] },
                    { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                ],
            });
            const half = myPow(sub);
            const res = x * half * half;
            steps.push({
                title: `Unwind \`n = ${exp}\`: \`x * half² = ${fmt(res)}\``,
                note: `Returned \`${fmt(res)}\`.`,
                activeLine: 11,
                vars: { n: exp, half: fmt(half), returnVal: fmt(res) },
                views: [
                    { type: "kv", label: "Unwind (Odd Pos)", items: [{ label: "n", value: exp }, { label: "half", value: fmt(half) }, { label: "Return", value: fmt(res), accent: true }] },
                    { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                ],
            });
            callStack.pop();
            return res;
        }

        const ans = myPow(n);

        steps.push({
            title: `Done — \`pow(${fmt(x)}, ${n}) = ${fmt(ans)}\``,
            note: "Completed binary exponentiation in $O(\\log |n|)$ steps.",
            activeLine: n === 0 ? 1 : n === -1 ? 2 : n % 2 === 0 ? 5 : n < 0 ? 8 : 11,
            vars: { x: fmt(x), n, result: fmt(ans) },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Base x", value: fmt(x) }, { label: "Exponent n", value: n }, { label: "Result", value: fmt(ans), accent: true }] },
            ],
        });

        return steps;
    },
};
