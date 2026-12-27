function parseCostGrid(raw) {
    const text = String(raw ?? "").trim();
    if (!text) {
        throw new Error("grid cannot be empty. Use semicolon-separated rows like 1,3,1;1,5,1;4,2,1.");
    }
    const rowStrings = text.split(";").map((s) => s.trim()).filter(Boolean);
    if (rowStrings.length < 1 || rowStrings.length > 8) {
        throw new Error("grid must have between 1 and 8 rows.");
    }
    const grid = rowStrings.map((rowStr, ri) => {
        const tokens = rowStr.split(",").map((s) => s.trim());
        if (tokens.length < 1 || tokens.length > 8) {
            throw new Error(`Row ${ri} must have between 1 and 8 columns.`);
        }
        return tokens.map((tok) => {
            const num = Number(tok);
            if (tok === "" || !Number.isInteger(num) || num < 0) {
                throw new Error(`Invalid cost "${tok}" in row ${ri}. Use non-negative integers.`);
            }
            return num;
        });
    });
    const cols = grid[0].length;
    if (!grid.every((r) => r.length === cols)) {
        throw new Error("All rows in grid must have the same number of columns.");
    }
    return grid;
}

function makeHeaders(prefix, count) {
    return Array.from({ length: count }, (_, i) => `${prefix}${i}`);
}

function formatDp(dp) {
    return dp.map((row) => row.map((v) => (v === Infinity ? "∞" : v)));
}

export default {
    id: 64,
    title: "64. Minimum Path Sum — Padded DP Table",
    subtitle:
        "Pads `dp` with `∞` sentinels, seeds `dp[0][1] = dp[1][0] = 0`, and computes `dp[i][j] = min(dp[i - 1][j], dp[i][j - 1]) + grid[i - 1][j - 1]`.",
    presets: [
        { name: "Example 1 (3×3)", input: { grid: "1,3,1;1,5,1;4,2,1" } },
        { name: "Example 2 (2×3)", input: { grid: "1,2,3;4,5,6" } },
        { name: "Single Cell", input: { grid: "5" } },
        { name: "Detour Cheaper", input: { grid: "1,9,1;1,9,1;1,1,1" } },
    ],
    fields: [
        {
            key: "grid",
            label: "grid (rows separated by ';', non-negative ints)",
            type: "text",
            placeholder: "1,3,1;1,5,1;4,2,1",
        },
    ],
    code: [
        "int minPathSum(vector<vector<int>>& grid) {",
        "    int m = grid.size();",
        "    int n = grid[0].size();",
        "    vector<vector<int>> dp(m + 1, vector<int>(n + 1, INT_MAX));",
        "    dp[0][1] = 0;",
        "    dp[1][0] = 0;",
        "    for (int i = 1; i <= m; ++i)",
        "        for (int j = 1; j <= n; ++j)",
        "            dp[i][j] = min(dp[i - 1][j], dp[i][j - 1]) + grid[i - 1][j - 1];",
        "    return dp[m][n];",
        "}",
    ],
    trace(input) {
        const grid = parseCostGrid(input?.grid);
        const m = grid.length;
        const n = grid[0].length;
        const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(Infinity));
        const gRowH = makeHeaders("r", m);
        const gColH = makeHeaders("c", n);
        const dpRowH = makeHeaders("r", m + 1);
        const dpColH = makeHeaders("c", n + 1);
        const steps = [];

        dp[0][1] = 0;
        dp[1][0] = 0;

        const initDpStates = dp.map((row, r) =>
            row.map((_, c) => {
                if ((r === 0 && c === 1) || (r === 1 && c === 0)) return "highlight";
                if (r === 0 || c === 0) return "muted";
                return "default";
            })
        );

        steps.push({
            title: "Initialize Padded `dp` Table and Seed `0` Borders",
            note: "All border cells hold `∞` (`INT_MAX`) except `dp[0][1] = 0` and `dp[1][0] = 0`, so `(1, 1)` starts cleanly at `0 + grid[0][0]`.",
            activeLine: 5,
            vars: { m, n, "dp[0][1]": 0, "dp[1][0]": 0 },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Init" },
                        { label: "Grid", value: `${m} × ${n}` },
                        { label: "Sentinels", value: "INT_MAX (∞)" },
                    ],
                },
                {
                    type: "grid",
                    label: "Input grid",
                    rowHeaders: gRowH,
                    colHeaders: gColH,
                    rows: grid,
                    states: grid.map((r) => r.map(() => "default")),
                },
                {
                    type: "grid",
                    label: "Padded dp Table",
                    rowHeaders: dpRowH,
                    colHeaders: dpColH,
                    rows: formatDp(dp),
                    states: initDpStates,
                },
            ],
        });

        for (let i = 1; i <= m; i += 1) {
            for (let j = 1; j <= n; j += 1) {
                const topVal = dp[i - 1][j];
                const leftVal = dp[i][j - 1];
                const bestPrev = Math.min(topVal, leftVal);
                const cellCost = grid[i - 1][j - 1];
                dp[i][j] = bestPrev + cellCost;

                const gStates = grid.map((row, r) =>
                    row.map((_, c) => (r === i - 1 && c === j - 1 ? "active" : "default"))
                );
                const dpStates = dp.map((row, r) =>
                    row.map((_, c) => {
                        if (r === i && c === j) return "active";
                        if (r === i - 1 && c === j) return topVal <= leftVal ? "highlight" : "muted";
                        if (r === i && c === j - 1) return leftVal <= topVal ? "highlight" : "muted";
                        if (r === 0 || c === 0) return "muted";
                        if (dp[r][c] === Infinity) return "muted";
                        return "default";
                    })
                );

                const topText = topVal === Infinity ? "∞" : String(topVal);
                const leftText = leftVal === Infinity ? "∞" : String(leftVal);

                steps.push({
                    title: `Compute \`dp[${i}][${j}] = min(${topText}, ${leftText}) + ${cellCost} = ${dp[i][j]}\``,
                    note: `Adds cell cost \`grid[${i - 1}][${j - 1}] = ${cellCost}\` to the smaller neighbor \`${bestPrev}\`.`,
                    activeLine: 8,
                    vars: { i, j, fromTop: topText, fromLeft: leftText, cellCost, "dp[i][j]": dp[i][j] },
                    views: [
                        {
                            type: "kv",
                            label: "Execution State",
                            items: [
                                { label: "dp cell", value: `(${i}, ${j})` },
                                { label: "min(top, left)", value: `${bestPrev} of (${topText}, ${leftText})` },
                                { label: "grid cost", value: cellCost },
                                { label: "dp[i][j]", value: dp[i][j], accent: true },
                            ],
                        },
                        {
                            type: "grid",
                            label: "Input grid",
                            rowHeaders: gRowH,
                            colHeaders: gColH,
                            rows: grid,
                            states: gStates,
                        },
                        {
                            type: "grid",
                            label: "Padded dp Table",
                            rowHeaders: dpRowH,
                            colHeaders: dpColH,
                            rows: formatDp(dp),
                            states: dpStates,
                        },
                    ],
                });
            }
        }

        const doneStates = dp.map((row, r) =>
            row.map((_, c) => {
                if (r === m && c === n) return "found";
                if (r === 0 || c === 0) return "muted";
                return "default";
            })
        );

        steps.push({
            title: `Return \`dp[${m}][${n}] = ${dp[m][n]}\``,
            note: `Minimum path sum from top-left to bottom-right is \`${dp[m][n]}\`.`,
            activeLine: 9,
            vars: { result: dp[m][n] },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Grid", value: `${m} × ${n}` },
                        { label: "Minimum Sum", value: dp[m][n], accent: true },
                    ],
                },
                {
                    type: "grid",
                    label: "Final Padded dp Table",
                    rowHeaders: dpRowH,
                    colHeaders: dpColH,
                    rows: formatDp(dp),
                    states: doneStates,
                },
            ],
        });

        return steps;
    },
};
