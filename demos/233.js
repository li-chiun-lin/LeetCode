/**
 * Interactive place-value counting visualization for LeetCode #233: Number of Digit One.
 * Grounded strictly in `0/233. Number of Digit One.md`:
 *   int totalOnes = 0;
 *   long long cycle = 0;
 *   long long placeValue = 1;
 *   while (placeValue <= n) {
 *       cycle = placeValue * 10;
 *       totalOnes += (n / cycle) * placeValue + min(max(n % cycle - placeValue + 1, 0LL), placeValue);
 *       placeValue = cycle;
 *   }
 *   return totalOnes;
 */

function placeName(pv) {
    if (pv === 1) return "1s";
    if (pv === 10) return "10s";
    if (pv === 100) return "100s";
    if (pv === 1000) return "1000s";
    return `10^${Math.round(Math.log10(pv))}`;
}

function buildDigitStrip(n, activePos) {
    const str = String(n);
    const items = str.split("");
    const states = items.map((_, i) => {
        const posFromRight = items.length - 1 - i;
        if (activePos === null) return "default";
        if (posFromRight === activePos) return items[i] === "1" ? "found" : "active";
        return posFromRight < activePos ? "muted" : "default";
    });
    return {
        type: "array",
        label: `Decimal digits of n = ${n}`,
        items,
        states,
        pointers: activePos !== null ? [{ index: items.length - 1 - activePos, label: `10^${activePos}` }] : [],
    };
}

function buildBreakdownGrid(history, activeRowIdx) {
    const colHeaders = ["placeValue", "cycle", "fullCycles", "fullContrib", "remainder", "partial", "added", "totalOnes"];
    const rowHeaders = history.map((h) => placeName(h.placeValue));
    const rows = history.map((h) => [
        String(h.placeValue),
        String(h.cycle),
        String(h.fullCycles),
        String(h.fullContrib),
        String(h.remainder),
        String(h.partialContrib),
        `+${h.added}`,
        String(h.runningTotal),
    ]);
    const states = history.map((_, r) =>
        colHeaders.map((__, c) => {
            if (activeRowIdx === null) return c === 7 ? "found" : "default";
            if (r === activeRowIdx) {
                if (c === 6 || c === 7) return "found";
                return c === 0 || c === 3 || c === 5 ? "active" : "highlight";
            }
            return "muted";
        })
    );
    return {
        type: "grid",
        label: "Place-value contribution table",
        colHeaders,
        rowHeaders,
        rows,
        states,
    };
}

export default {
    id: 233,
    title: "233. Number of Digit One",
    subtitle: "Counts digit `1` occurrences independently at each decimal place (`1`, `10`, `100`, ...) in $O(\\log_{10} n)$ time.",
    presets: [
        { name: "Example 1 (n = 13)", input: { n: 13 } },
        { name: "Partial Block (n = 234)", input: { n: 234 } },
        { name: "Exact Boundary (n = 100)", input: { n: 100 } },
        { name: "Zero (n = 0)", input: { n: 0 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (integer, 0..1000000000)",
            type: "number",
            min: 0,
            max: 1000000000,
            placeholder: "13",
        },
    ],
    code: [
        "int totalOnes = 0;",
        "long long cycle = 0;",
        "long long placeValue = 1;",
        "",
        "while (placeValue <= n) {",
        "    cycle = placeValue * 10;",
        "    totalOnes += (n / cycle) * placeValue",
        "               + min(max(n % cycle - placeValue + 1, 0LL), placeValue);",
        "    placeValue = cycle;",
        "}",
        "",
        "return totalOnes;",
    ],
    randomInput() {
        const tier = Math.random();
        if (tier < 0.35) return { n: 10 + Math.floor(Math.random() * 90) };
        if (tier < 0.75) return { n: 100 + Math.floor(Math.random() * 9900) };
        return { n: 10000 + Math.floor(Math.random() * 900000) };
    },
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 0 || n > 1000000000) {
            throw new Error("n must be an integer between 0 and 1000000000.");
        }

        const steps = [];
        const history = [];
        let totalOnes = 0;
        let cycle = 0;
        let placeValue = 1;
        let pos = 0;

        steps.push({
            title: `Initialize totalOnes = 0, placeValue = 1`,
            note: n === 0
                ? "`placeValue = 1 > n = 0`, so the loop never executes and returns `0`."
                : `Iterate over each decimal place of \`n = ${n}\`, summing full cycles and the trailing partial cycle.`,
            vars: { n, placeValue, cycle, totalOnes },
            views: [
                {
                    type: "kv",
                    label: "State",
                    items: [
                        { label: "n", value: `${n}` },
                        { label: "placeValue", value: "1" },
                        { label: "cycle", value: "0" },
                        { label: "totalOnes", value: "0", accent: true },
                    ],
                },
                buildDigitStrip(n, n === 0 ? null : 0),
            ],
        });

        while (placeValue <= n) {
            cycle = placeValue * 10;
            const fullCycles = Math.floor(n / cycle);
            const fullContrib = fullCycles * placeValue;
            const remainder = n % cycle;
            const rawPartial = remainder - placeValue + 1;
            const partialContrib = Math.min(Math.max(rawPartial, 0), placeValue);
            const added = fullContrib + partialContrib;
            totalOnes += added;

            const digitChar = String(Math.floor(n / placeValue) % 10);
            history.push({
                placeValue,
                cycle,
                fullCycles,
                fullContrib,
                remainder,
                partialContrib,
                added,
                runningTotal: totalOnes,
            });

            steps.push({
                title: `Place ${placeName(placeValue)} (digit = ${digitChar}): +${added} -> totalOnes = ${totalOnes}`,
                note: `Full cycles: \`(${n} / ${cycle}) * ${placeValue} = ${fullCycles} * ${placeValue} = ${fullContrib}\`. ` +
                    `Remainder \`${remainder}\`: \`min(max(${remainder} - ${placeValue} + 1, 0), ${placeValue}) = ${partialContrib}\`.`,
                vars: {
                    placeValue,
                    cycle,
                    "n / cycle": fullCycles,
                    "n % cycle": remainder,
                    partial: partialContrib,
                    totalOnes,
                },
                views: [
                    {
                        type: "kv",
                        label: `Place ${placeName(placeValue)} Formula`,
                        items: [
                            { label: "full cycles", value: `${fullCycles} × ${placeValue} = ${fullContrib}` },
                            { label: "partial clamp", value: `clamp(${rawPartial}, 0, ${placeValue}) = ${partialContrib}`, accent: partialContrib > 0 },
                            { label: "added here", value: `+${added}`, accent: true },
                            { label: "totalOnes", value: `${totalOnes}`, accent: true },
                        ],
                    },
                    buildDigitStrip(n, pos),
                    buildBreakdownGrid(history, history.length - 1),
                ],
            });

            placeValue = cycle;
            pos += 1;
        }

        const finalViews = [
            {
                type: "kv",
                label: "Result",
                items: [
                    { label: "n", value: `${n}` },
                    { label: "places checked", value: `${history.length}` },
                    { label: "return totalOnes", value: `${totalOnes}`, accent: true },
                    { label: "complexity", value: "O(log10 n) time | O(1) space" },
                ],
            },
            buildDigitStrip(n, null),
        ];
        if (history.length > 0) {
            finalViews.push(buildBreakdownGrid(history, null));
        }

        steps.push({
            title: `Return totalOnes = ${totalOnes}`,
            note: `\`placeValue = ${placeValue} > ${n}\` ends the loop. Digit \`1\` appears \`${totalOnes}\` time${totalOnes === 1 ? "" : "s"} in \`[0, ${n}]\`.`,
            vars: { n, placeValue, totalOnes },
            views: finalViews,
        });

        Object.assign(steps.at(-1), { result: totalOnes, computationComplete: true });
        return steps;
    },
};
