function cloneGrid(grid) {
    return grid.map((row) => [...row]);
}

function emptyStates(m, n, fill = "default") {
    return Array.from({ length: m }, () => Array(n).fill(fill));
}

function makeHeaders(prefix, count) {
    return Array.from({ length: count }, (_, i) => `${prefix}${i}`);
}

export default {
    id: 62,
    title: "62. Unique Paths — 2D Dynamic Programming Table",
    subtitle:
        "Seeds row `0` and column `0` with `1`, then fills `dp[i][j] = dp[i - 1][j] + dp[i][j - 1]` in $O(m \\cdot n)$ time and space.",
    presets: [
        { name: "Example 1 (3×7)", input: { m: 3, n: 7 } },
        { name: "Example 2 (3×2)", input: { m: 3, n: 2 } },
        { name: "Square (4×4)", input: { m: 4, n: 4 } },
        { name: "Single Row (1×5)", input: { m: 1, n: 5 } },
    ],
    fields: [
        { key: "m", label: "m (rows, 1 to 10)", type: "number", min: 1, max: 10, placeholder: "3" },
        { key: "n", label: "n (cols, 1 to 10)", type: "number", min: 1, max: 10, placeholder: "7" },
    ],
    code: [
        "int uniquePaths(int m, int n) {",
        "    vector<vector<int>> dp(m, vector<int>(n, 1));",
        "    for (int i = 1; i < m; ++i)",
        "        for (int j = 1; j < n; ++j)",
        "            dp[i][j] = dp[i - 1][j] + dp[i][j - 1];",
        "    return dp[m - 1][n - 1];",
        "}",
    ],
    trace(input) {
        const m = input?.m;
        const n = input?.n;

        if (!Number.isInteger(m) || m < 1 || m > 10) {
            throw new Error("m must be an integer between 1 and 10.");
        }
        if (!Number.isInteger(n) || n < 1 || n > 10) {
            throw new Error("n must be an integer between 1 and 10.");
        }

        const dp = Array.from({ length: m }, () => Array(n).fill(1));
        const rowHeaders = makeHeaders("r", m);
        const colHeaders = makeHeaders("c", n);
        const steps = [];

        const initStates = emptyStates(m, n, "muted");
        for (let j = 0; j < n; j += 1) initStates[0][j] = "highlight";
        for (let i = 0; i < m; i += 1) initStates[i][0] = "highlight";

        steps.push({
            title: "Initialize `dp` Table with `1`s",
            note: "Every cell in row `0` and column `0` has exactly `1` unique path (only right or only down). Interior cells will be overwritten.",
            activeLine: 1,
            vars: { m, n },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Init" },
                        { label: "Grid", value: `${m} × ${n}` },
                        { label: "Base border", value: "1" },
                    ],
                },
                {
                    type: "grid",
                    label: "dp Table",
                    rowHeaders,
                    colHeaders,
                    rows: cloneGrid(dp),
                    states: initStates,
                },
            ],
        });

        for (let i = 1; i < m; i += 1) {
            for (let j = 1; j < n; j += 1) {
                const fromTop = dp[i - 1][j];
                const fromLeft = dp[i][j - 1];
                dp[i][j] = fromTop + fromLeft;

                const states = emptyStates(m, n, "default");
                for (let r = 0; r < m; r += 1) {
                    for (let c = 0; c < n; c += 1) {
                        if (r === 0 || c === 0 || r < i || (r === i && c < j)) {
                            states[r][c] = "default";
                        } else {
                            states[r][c] = "muted";
                        }
                    }
                }
                states[i - 1][j] = "highlight";
                states[i][j - 1] = "highlight";
                states[i][j] = "active";

                steps.push({
                    title: `Compute \`dp[${i}][${j}] = ${fromTop} + ${fromLeft} = ${dp[i][j]}\``,
                    note: "Adds paths from above (`dp[" + (i - 1) + "][" + j + "] = " + fromTop + "`) and from the left (`dp[" + i + "][" + (j - 1) + "] = " + fromLeft + "`).",
                    activeLine: 4,
                    vars: { i, j, "dp[i-1][j]": fromTop, "dp[i][j-1]": fromLeft, "dp[i][j]": dp[i][j] },
                    views: [
                        {
                            type: "kv",
                            label: "Execution State",
                            items: [
                                { label: "Cell", value: `(${i}, ${j})` },
                                { label: "From top", value: fromTop },
                                { label: "From left", value: fromLeft },
                                { label: "dp[i][j]", value: dp[i][j], accent: true },
                            ],
                        },
                        {
                            type: "grid",
                            label: "dp Table",
                            rowHeaders,
                            colHeaders,
                            rows: cloneGrid(dp),
                            states,
                        },
                    ],
                });
            }
        }

        const doneStates = emptyStates(m, n, "default");
        doneStates[0][0] = "highlight";
        doneStates[m - 1][n - 1] = "found";

        steps.push({
            title: `Return \`dp[${m - 1}][${n - 1}] = ${dp[m - 1][n - 1]}\``,
            note: "There are `" + dp[m - 1][n - 1] + "` unique paths from `(0, 0)` to `(" + (m - 1) + ", " + (n - 1) + ")`.",
            activeLine: 5,
            vars: { result: dp[m - 1][n - 1] },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Grid", value: `${m} × ${n}` },
                        { label: "Unique Paths", value: dp[m - 1][n - 1], accent: true },
                    ],
                },
                {
                    type: "grid",
                    label: "Completed dp Table",
                    rowHeaders,
                    colHeaders,
                    rows: cloneGrid(dp),
                    states: doneStates,
                },
            ],
        });

        return steps;
    },
};
