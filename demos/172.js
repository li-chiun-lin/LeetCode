/**
 * Interactive step-by-step visualization for LeetCode #172: Factorial Trailing Zeroes.
 * Grounded strictly in `0/172. Factorial Trailing Zeroes.md`:
 *   int zeroCount = 0;
 *   for (int i = 5; i <= n; ++i) {
 *       int remaining = i;
 *       while (remaining % 5 == 0) {
 *           ++zeroCount;
 *           remaining /= 5;
 *       }
 *   }
 *   return zeroCount;
 */

function makeViews(kvItems, factorsList, activeMult) {
    const windowSize = 16;
    const shown = factorsList.length > windowSize ? factorsList.slice(factorsList.length - windowSize) : factorsList;
    const labelSuffix =
        factorsList.length > windowSize
            ? ` (latest ${windowSize} of ${factorsList.length} multiples of 5)`
            : "";

    return [
        {
            type: "kv",
            label: "Loop & Factor State",
            items: kvItems,
        },
        {
            type: "bars",
            label: `Factors of 5 per Multiple${labelSuffix}`,
            maxValue: Math.max(2, ...shown.map((x) => x.factors)),
            emptyText: "No multiples of 5 processed yet",
            items: shown.map((x) => ({
                value: x.factors,
                label: String(x.num),
                state: x.num === activeMult ? "active" : x.factors >= 2 ? "highlight" : "found",
            })),
        },
    ];
}

export default {
    id: 172,
    title: "172. Factorial Trailing Zeroes",
    subtitle:
        "Iterates `i` from `5` to `n` and divides out every factor of `5` in `remaining = i` to count trailing zeroes in `n!`.",
    presets: [
        { name: "n = 25 (double factor)", input: { n: 25 } },
        { name: "n = 10 -> 2 zeroes", input: { n: 10 } },
        { name: "n = 5 -> 1 zero", input: { n: 5 } },
        { name: "n = 3 -> 0 zeroes", input: { n: 3 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (integer, 0 to 125)",
            type: "number",
            min: 0,
            max: 125,
            placeholder: "25",
        },
    ],
    code: [
        "int zeroCount = 0;",
        "",
        "for (int i = 5; i <= n; ++i) {",
        "    int remaining = i;",
        "    while (remaining % 5 == 0) {",
        "        ++zeroCount;",
        "        remaining /= 5;",
        "    }",
        "}",
        "",
        "return zeroCount;",
    ],
    randomInput() {
        const pool = [0, 3, 5, 10, 14, 15, 20, 24, 25, 30, 35, 45, 50, 60];
        if (Math.random() < 0.45) {
            return { n: pool[Math.floor(Math.random() * pool.length)] };
        }
        return { n: Math.floor(Math.random() * 61) };
    },
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 0 || n > 125) {
            throw new Error("n must be an integer between 0 and 125 for clear step pacing.");
        }

        const steps = [];
        let zeroCount = 0;
        const multiples = [];

        steps.push({
            title: `Initialize zeroCount = 0 for n = ${n}`,
            note: "Each trailing zero in `n!` comes from a factor of `5` paired with an abundant factor of `2`.",
            vars: { n, zeroCount: 0 },
            views: makeViews(
                [
                    { label: "n", value: n },
                    { label: "i", value: n >= 5 ? 5 : "-" },
                    { label: "remaining", value: "-" },
                    { label: "zeroCount", value: 0, accent: true },
                ],
                multiples,
                null
            ),
        });

        let skipStart = null;
        const flushSkipped = (endIdx) => {
            if (skipStart === null) return;
            const rangeText = skipStart === endIdx ? `${skipStart}` : `${skipStart}..${endIdx}`;
            steps.push({
                title: `Skip i = ${rangeText} (not divisible by 5)`,
                note: `None of \`${rangeText}\` has \`remaining % 5 == 0\`, so \`zeroCount\` stays \`${zeroCount}\`.`,
                vars: { skipped: rangeText, zeroCount },
                views: makeViews(
                    [
                        { label: "n", value: n },
                        { label: "i", value: rangeText },
                        { label: "remaining % 5", value: "!= 0" },
                        { label: "zeroCount", value: zeroCount, accent: true },
                    ],
                    multiples,
                    null
                ),
            });
            skipStart = null;
        };

        for (let i = 5; i <= n; i += 1) {
            if (i % 5 !== 0) {
                if (skipStart === null) skipStart = i;
                continue;
            }
            flushSkipped(i - 1);

            let remaining = i;
            const entry = { num: i, factors: 0 };
            multiples.push(entry);

            while (remaining % 5 === 0) {
                const before = remaining;
                zeroCount += 1;
                remaining = Math.floor(remaining / 5);
                entry.factors += 1;

                steps.push({
                    title: `i = ${i}: ${before} % 5 == 0 -> zeroCount = ${zeroCount}`,
                    note: `Divide \`remaining\` from \`${before}\` to \`${remaining}\` (factor #${entry.factors} of 5 inside \`${i}\`).`,
                    vars: { i, remaining: `${before} -> ${remaining}`, zeroCount },
                    views: makeViews(
                        [
                            { label: "n", value: n },
                            { label: "i", value: i, accent: true },
                            { label: "remaining", value: `${before} -> ${remaining}` },
                            { label: `factors in ${i}`, value: entry.factors },
                            { label: "zeroCount", value: zeroCount, accent: true },
                        ],
                        multiples,
                        i
                    ),
                });
            }
        }
        flushSkipped(n);

        steps.push({
            title: `Complete: return ${zeroCount}`,
            note: `\`${n}!\` has \`${zeroCount}\` trailing zero${zeroCount === 1 ? "" : "es"} across \`${multiples.length}\` multiple${multiples.length === 1 ? "" : "s"} of 5.`,
            vars: { n, multiplesOf5: multiples.length, zeroCount },
            views: makeViews(
                [
                    { label: "n", value: n },
                    { label: "multiples of 5", value: multiples.length },
                    { label: "returned zeroCount", value: zeroCount, accent: true },
                ],
                multiples,
                null
            ),
        });

        Object.assign(steps.at(-1), { result: zeroCount, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
