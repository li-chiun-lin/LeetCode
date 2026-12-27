const MAX_TRACE_STEPS = 140;

function makeDpGrid(dp, word1, word2, active = null, deps = [], finalHighlight = false) {
    const m = word1.length;
    const n = word2.length;
    const colHeaders = ['""', ...word2.split("")];
    const rowHeaders = ['""', ...word1.split("")];
    const depSet = new Set(deps.map(([r, c]) => `${r},${c}`));

    const rows = dp.map((row) => row.map((v) => (v === null ? "·" : String(v))));
    const states = dp.map((row, r) =>
        row.map((v, c) => {
            if (finalHighlight && r === m && c === n) return "found";
            if (active && r === active[0] && c === active[1]) return "active";
            if (depSet.has(`${r},${c}`)) return "highlight";
            if (v === null) return "muted";
            return "default";
        })
    );

    return {
        type: "grid",
        label: "dp[i][j] Table (rows: word1, cols: word2)",
        colHeaders,
        rowHeaders,
        rows,
        states,
    };
}

export default {
    id: 72,
    title: "72. Edit Distance — 2D Dynamic Programming",
    subtitle:
        "Fills `dp[i][j]` using `deleteCost`, `insertCost`, and `replaceCost` to find the minimum edits from `word1` to `word2` in $O(m \\cdot n)$.",
    presets: [
        { name: "horse -> ros", input: { word1: "horse", word2: "ros" } },
        { name: "intention -> execution", input: { word1: "intention", word2: "execution" } },
        { name: "Empty Source", input: { word1: "", word2: "abc" } },
        { name: "Same Words", input: { word1: "code", word2: "code" } },
    ],
    fields: [
        {
            key: "word1",
            label: "word1",
            type: "text",
            placeholder: "horse",
        },
        {
            key: "word2",
            label: "word2",
            type: "text",
            placeholder: "ros",
        },
    ],
    code: [
        "int m = word1.size(), n = word2.size();",
        "vector<vector<int>> dp(m + 1, vector<int>(n + 1));",
        "for (int i = 0; i <= m; ++i) dp[i][0] = i;",
        "for (int j = 0; j <= n; ++j) dp[0][j] = j;",
        "",
        "for (int i = 1; i <= m; ++i)",
        "    for (int j = 1; j <= n; ++j) {",
        "        if (word1[i - 1] == word2[j - 1])",
        "            dp[i][j] = dp[i - 1][j - 1];",
        "        else {",
        "            int deleteCost = dp[i - 1][j];",
        "            int insertCost = dp[i][j - 1];",
        "            int replaceCost = dp[i - 1][j - 1];",
        "            dp[i][j] = min(min(deleteCost, insertCost), replaceCost) + 1;",
        "        }",
        "    }",
        "return dp[m][n];",
    ],
    trace(input) {
        const word1 = String(input?.word1 ?? "").trim();
        const word2 = String(input?.word2 ?? "").trim();

        if (word1.length > 10 || word2.length > 10) {
            throw new Error("Please keep both word1 and word2 at most 10 characters for clear table visualization.");
        }

        const m = word1.length;
        const n = word2.length;
        const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(null));
        const steps = [];
        let truncated = false;

        const pushStep = (step) => {
            if (steps.length < MAX_TRACE_STEPS - 1) {
                steps.push(step);
            } else {
                truncated = true;
            }
        };

        for (let i = 0; i <= m; i += 1) dp[i][0] = i;
        for (let j = 0; j <= n; j += 1) dp[0][j] = j;

        pushStep({
            title: "Initialize Base Row and Base Column",
            note: "Set `dp[i][0] = i` (delete all $i$ characters) and `dp[0][j] = j` (insert all $j$ characters).",
            activeLine: 3,
            vars: { m, n, word1: word1 || '""', word2: word2 || '""' },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Base Cases" },
                        { label: "word1 (m)", value: `${word1 || '""'} (${m})` },
                        { label: "word2 (n)", value: `${word2 || '""'} (${n})` },
                    ],
                },
                makeDpGrid(dp, word1, word2),
            ],
        });

        for (let i = 1; i <= m; i += 1) {
            for (let j = 1; j <= n; j += 1) {
                const c1 = word1[i - 1];
                const c2 = word2[j - 1];
                if (c1 === c2) {
                    dp[i][j] = dp[i - 1][j - 1];
                    pushStep({
                        title: `Match at (${i}, ${j}): '${c1}' == '${c2}'`,
                        note: "Characters match, so copy diagonal `dp[" + (i - 1) + "][" + (j - 1) + "] = " + dp[i][j] + "` with $0$ extra edits.",
                        activeLine: 8,
                        vars: { i, j, "word1[i-1]": c1, "word2[j-1]": c2, "dp[i][j]": dp[i][j] },
                        views: [
                            {
                                type: "kv",
                                label: "Transition",
                                items: [
                                    { label: "Cell", value: `dp[${i}][${j}]` },
                                    { label: "Compare", value: `'${c1}' == '${c2}'` },
                                    { label: "Rule", value: "Copy diagonal" },
                                    { label: "Value", value: dp[i][j], accent: true },
                                ],
                            },
                            makeDpGrid(dp, word1, word2, [i, j], [[i - 1, j - 1]]),
                        ],
                    });
                } else {
                    const deleteCost = dp[i - 1][j];
                    const insertCost = dp[i][j - 1];
                    const replaceCost = dp[i - 1][j - 1];
                    const best = Math.min(deleteCost, insertCost, replaceCost);
                    dp[i][j] = best + 1;
                    pushStep({
                        title: `Mismatch at (${i}, ${j}): '${c1}' != '${c2}'`,
                        note: "Take $\\min(" + deleteCost + ", " + insertCost + ", " + replaceCost + ") + 1 = " + dp[i][j] + "$ from `deleteCost`, `insertCost`, and `replaceCost`.",
                        activeLine: 13,
                        vars: { i, j, deleteCost, insertCost, replaceCost, "dp[i][j]": dp[i][j] },
                        views: [
                            {
                                type: "kv",
                                label: "Transition",
                                items: [
                                    { label: "deleteCost", value: `${deleteCost} (up)` },
                                    { label: "insertCost", value: `${insertCost} (left)` },
                                    { label: "replaceCost", value: `${replaceCost} (diag)` },
                                    { label: `dp[${i}][${j}]`, value: dp[i][j], accent: true },
                                ],
                            },
                            makeDpGrid(dp, word1, word2, [i, j], [
                                [i - 1, j],
                                [i, j - 1],
                                [i - 1, j - 1],
                            ]),
                        ],
                    });
                }
            }
        }

        const noteSuffix = truncated ? " (Intermediate steps capped for playback; table computed in full.)" : "";
        steps.push({
            title: "Return `dp[" + m + "][" + n + "] = " + dp[m][n] + "`",
            note: "Minimum edit distance to convert `" + (word1 || '""') + "` into `" + (word2 || '""') + "` is $" + dp[m][n] + "$." + noteSuffix,
            activeLine: 16,
            vars: { m, n, result: dp[m][n] },
            views: [
                {
                    type: "kv",
                    label: "Result",
                    items: [
                        { label: "Phase", value: "Solved" },
                        { label: "word1", value: word1 || '""' },
                        { label: "word2", value: word2 || '""' },
                        { label: "Min Edits", value: dp[m][n], accent: true },
                    ],
                },
                makeDpGrid(dp, word1, word2, null, [], true),
            ],
        });

        return steps;
    },
};
