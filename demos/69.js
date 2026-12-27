const MAX_TRACE_STEPS = 120;

export default {
    id: 69,
    title: "69. Sqrt(x) — Linear Square Scan",
    subtitle:
        "Increments `long long i` starting at `1` while `i * i <= x`, then returns `i - 1` as $\\lfloor\\sqrt{x}\\rfloor$ in $O(\\sqrt{x})$ time and $O(1)$ space.",
    presets: [
        { name: "Exact Square (4)", input: { x: 4 } },
        { name: "Truncated (8)", input: { x: 8 } },
        { name: "Zero (0)", input: { x: 0 } },
        { name: "One (1)", input: { x: 1 } },
        { name: "Larger (120)", input: { x: 120 } },
    ],
    fields: [
        {
            key: "x",
            label: "x (non-negative integer)",
            type: "number",
            min: 0,
            max: 1000000,
            placeholder: "8",
        },
    ],
    code: [
        "int mySqrt(int x) {",
        "    long long i = 1;",
        "    while (i * i <= x)",
        "        ++i;",
        "    return i - 1;",
        "}",
    ],
    trace(input) {
        const x = input?.x;
        if (!Number.isInteger(x) || x < 0 || x > 1000000) {
            throw new Error("x must be an integer between 0 and 1,000,000.");
        }

        const steps = [];
        let i = 1;
        let truncated = false;
        const history = [];

        function buildCandidateGrid(activeI, exceeded = false) {
            const window = history.slice(-10);
            const iRow = window.map((v) => v);
            const sqRow = window.map((v) => v * v);
            const states = [
                window.map((v) => (v === activeI ? (exceeded ? "removed" : "active") : "default")),
                window.map((v) => (v === activeI ? (exceeded ? "removed" : "highlight") : "default")),
            ];
            return {
                type: "grid",
                label: "Recent Candidates (i vs i²)",
                rowHeaders: ["i", "i²"],
                rows: [iRow, sqRow],
                states,
            };
        }

        function pushStep(step) {
            if (steps.length < MAX_TRACE_STEPS) {
                steps.push(step);
            } else {
                truncated = true;
            }
        }

        pushStep({
            title: "Initialize `long long i = 1`",
            note: `Using \`long long\` prevents 32-bit overflow when computing \`i * i\`. Target is \`x = ${x}\`.`,
            activeLine: 1,
            vars: { x, i, "i * i": 1 },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "x", value: x },
                        { label: "i", value: i },
                        { label: "i²", value: 1 },
                    ],
                },
            ],
        });

        while (i * i <= x) {
            const sq = i * i;
            history.push(i);
            pushStep({
                title: `Check \`${i}² = ${sq} <= ${x}\` → True, Increment \`i\``,
                note: `\`${sq} <= ${x}\` holds, so \`i\` increments from \`${i}\` to \`${i + 1}\`.`,
                activeLine: 3,
                vars: { x, i, "i * i": sq, nextI: i + 1 },
                views: [
                    {
                        type: "kv",
                        label: "Execution State",
                        items: [
                            { label: "x", value: x },
                            { label: "i", value: i },
                            { label: "i²", value: sq },
                            { label: "i² <= x?", value: "true", accent: true },
                        ],
                    },
                    buildCandidateGrid(i, false),
                ],
            });
            i += 1;
        }

        const failSq = i * i;
        history.push(i);
        const ans = i - 1;

        pushStep({
            title: `Check \`${i}² = ${failSq} <= ${x}\` → False, Exit Loop`,
            note: `First integer whose square exceeds \`${x}\` is \`i = ${i}\`.`,
            activeLine: 2,
            vars: { x, i, "i * i": failSq, stop: true },
            views: [
                {
                    type: "kv",
                    label: "Loop Exit",
                    items: [
                        { label: "x", value: x },
                        { label: "i", value: i },
                        { label: "i²", value: failSq },
                        { label: "i² <= x?", value: "false" },
                    ],
                },
                buildCandidateGrid(i, true),
            ],
        });

        steps.push({
            title: `Return \`i - 1 = ${ans}\``,
            note: truncated
                ? `Truncated square root of \`${x}\` is \`${ans}\` ($${ans}^2 = ${ans * ans} \\le ${x} < ${failSq} = ${i}^2$). Intermediate frames capped at ${MAX_TRACE_STEPS}.`
                : `Truncated square root of \`${x}\` is \`${ans}\` ($${ans}^2 = ${ans * ans} \\le ${x} < ${failSq} = ${i}^2$).`,
            activeLine: 4,
            vars: { x, result: ans },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "x", value: x },
                        { label: `${ans}²`, value: ans * ans },
                        { label: `${i}²`, value: failSq },
                        { label: "Return i - 1", value: ans, accent: true },
                    ],
                },
                buildCandidateGrid(i, true),
            ],
        });

        return steps;
    },
};
