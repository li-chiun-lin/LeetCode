/**
 * Interactive visualization for LeetCode #326: Power of Three.
 * Grounded strictly in `0/326. Power of Three.md`:
 *   - if (n == 0) return false;
 *   - double exponent = log10(n) / log10(3);
 *   - return exponent == roundf(exponent);
 */

function buildPowerBars(n) {
    const maxPow = n > 0 ? Math.min(19, Math.max(5, Math.ceil(Math.log10(n) / Math.log10(3)) + 1)) : 5;
    const startPow = Math.max(0, maxPow - 7);
    const items = [];
    let matchIdx = -1;
    let closeIdx = -1;

    for (let p = startPow; p <= maxPow; p += 1) {
        const val = 3 ** p;
        const isExact = n === val;
        if (isExact) matchIdx = items.length;
        if (!isExact && n > 0 && closeIdx === -1 && val > n) {
            closeIdx = items.length;
        }
        items.push({
            value: p + 1,
            label: `3^${p}`,
            state: isExact ? "found" : "default",
        });
    }

    const pointers = [];
    if (matchIdx !== -1) {
        pointers.push({ index: matchIdx, name: `n=${n}`, color: "#15803d", position: "top" });
    } else if (closeIdx !== -1) {
        pointers.push({ index: closeIdx, name: `n<3^${startPow + closeIdx}`, color: "#d97706", position: "top" });
    }

    return {
        type: "bars",
        label: "Nearby powers of 3 (bar height = exponent + 1)",
        items,
        pointers,
    };
}

function fmtNum(val) {
    if (Number.isNaN(val)) return "NaN";
    if (!Number.isFinite(val)) return String(val);
    return Number.isInteger(val) ? String(val) : val.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
}

export default {
    id: 326,
    title: "326. Power of Three — Base-10 Logarithm",
    subtitle: "Checks whether `log10(n) / log10(3)` equals `roundf(exponent)` in $O(1)$ time and space.",
    presets: [
        { name: "Example 1 (27)", input: { n: 27 } },
        { name: "Zero (0)", input: { n: 0 } },
        { name: "Not Power (45)", input: { n: 45 } },
        { name: "Larger Power (243)", input: { n: 243 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (integer)",
            type: "number",
            placeholder: "27",
        },
    ],
    code: [
        "if (n == 0)",
        "    return false;",
        "",
        "double exponent = log10(n) / log10(3);",
        "",
        "return exponent == roundf(exponent);",
    ],
    randomInput() {
        const roll = Math.random();
        if (roll < 0.45) {
            const p = Math.floor(Math.random() * 11);
            return { n: 3 ** p };
        }
        if (roll < 0.6) {
            return { n: roll < 0.5 ? 0 : -(3 ** Math.floor(Math.random() * 5)) };
        }
        const base = 3 ** (1 + Math.floor(Math.random() * 6));
        const delta = Math.random() < 0.5 ? -1 : 2;
        return { n: Math.max(2, base + delta) };
    },
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n)) {
            throw new Error("n must be an integer.");
        }
        if (n < -2147483648 || n > 2147483647) {
            throw new Error("n must fit in a 32-bit signed integer.");
        }

        const steps = [];
        const log3 = Math.log10(3);
        const barsView = buildPowerBars(n);

        steps.push({
            title: `Check zero guard for n = ${n}`,
            note: n === 0
                ? "`n == 0` triggers the early guard and returns `false` because `log10(0)` is undefined."
                : "`n != 0`, so proceed to compute `log10(n) / log10(3)`.",
            vars: { n, "n == 0": String(n === 0) },
            views: [
                {
                    type: "kv",
                    label: "Guard Check",
                    items: [
                        { label: "n", value: String(n), accent: true },
                        { label: "n == 0", value: String(n === 0) },
                        { label: "Status", value: n === 0 ? "return false" : "proceed" },
                    ],
                },
                barsView,
            ],
        });

        if (n === 0) {
            Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
            return steps;
        }

        const logN = n > 0 ? Math.log10(n) : NaN;
        const exponent = logN / log3;

        steps.push({
            title: "Compute change-of-base logarithm",
            note: n > 0
                ? `Base-10 ratio: \`log10(${n}) / log10(3) = ${fmtNum(logN)} / ${fmtNum(log3)} = ${fmtNum(exponent)}\`.`
                : `Because \`n = ${n} < 0\`, \`log10(${n})\` yields \`NaN\`, so \`exponent\` is \`NaN\`.`,
            vars: {
                n,
                "log10(n)": fmtNum(logN),
                "log10(3)": fmtNum(log3),
                exponent: fmtNum(exponent),
            },
            views: [
                {
                    type: "kv",
                    label: "Logarithm Evaluation",
                    items: [
                        { label: "log10(n)", value: fmtNum(logN) },
                        { label: "log10(3)", value: fmtNum(log3) },
                        { label: "exponent", value: fmtNum(exponent), accent: true },
                    ],
                },
                barsView,
            ],
        });

        const rounded = Number.isNaN(exponent) ? NaN : Math.fround(Math.round(exponent));
        const isPower = exponent === rounded;

        steps.push({
            title: `Compare exponent == roundf(exponent): return ${isPower}`,
            note: isPower
                ? `\`${fmtNum(exponent)} == ${fmtNum(rounded)}\` is true, confirming \`${n} = 3^${rounded}\`.`
                : Number.isNaN(exponent)
                  ? "`NaN == NaN` evaluates to `false` in IEEE-754 floating point."
                  : `\`${fmtNum(exponent)} != ${fmtNum(rounded)}\`, so \`${n}\` is not an exact power of three.`,
            vars: {
                exponent: fmtNum(exponent),
                "roundf(exponent)": fmtNum(rounded),
                return: String(isPower),
            },
            views: [
                {
                    type: "kv",
                    label: "Final Comparison",
                    items: [
                        { label: "exponent", value: fmtNum(exponent) },
                        { label: "roundf(exponent)", value: fmtNum(rounded) },
                        { label: "Result", value: isPower ? "true" : "false", accent: true },
                    ],
                },
                barsView,
            ],
        });

        Object.assign(steps[steps.length - 1], { result: isPower, computationComplete: true });
        return steps;
    },
};
