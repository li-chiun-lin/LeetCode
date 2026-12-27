const MAX_TRACE_STEPS = 120;

function parseObstacleGrid(raw) {
    const text = String(raw ?? "").trim();
    if (!text) {
        throw new Error("grid cannot be empty. Use semicolon-separated rows like 0,0,0;0,1,0;0,0,0.");
    }
    const rowStrings = text.split(";").map((s) => s.trim()).filter(Boolean);
    if (rowStrings.length < 1 || rowStrings.length > 8) {
        throw new Error("grid must have between 1 and 8 rows.");
    }
    const grid = rowStrings.map((rowStr, ri) => {
        const vals = rowStr.split(",").map((s) => s.trim());
        if (vals.length < 1 || vals.length > 8) {
            throw new Error(`Row ${ri} must have between 1 and 8 columns.`);
        }
        return vals.map((token) => {
            if (token !== "0" && token !== "1") {
                throw new Error(`Invalid cell "${token}" in row ${ri}. Only 0 and 1 are allowed.`);
            }
            return Number(token);
        });
    });
    const cols = grid[0].length;
    if (!grid.every((r) => r.length === cols)) {
        throw new Error("All rows in grid must have the same number of columns.");
    }
    return grid;
}

function cloneGrid(grid) {
    return grid.map((row) => [...row]);
}

function makeHeaders(prefix, count) {
    return Array.from({ length: count }, (_, i) => `${prefix}${i}`);
}

function buildObstacleStates(obstacleGrid, activeR = -1, activeC = -1) {
    return obstacleGrid.map((row, r) =>
        row.map((val, c) => {
            if (val === 1) return "removed";
            if (r === activeR && c === activeC) return "active";
            return "default";
        })
    );
}

function buildStackQueue(stack) {
    return stack.map((item, idx) => ({
        value: item,
        tag: idx === stack.length - 1 ? "top" : undefined,
        state: idx === stack.length - 1 ? "active" : "default",
    }));
}

const approach1 = {
    name: "Approach 1: Top-Down DFS + Memoization",
    subtitle:
        "Recurses from `(m - 1, n - 1)` upward and left with `dp[0][0] = 1`, caching positive counts in `dp` (zero-path cells are not cached separately).",
    code: [
        "int dfs(vector<vector<int>>& obstacleGrid, int i, int j, vector<vector<int>>& dp) {",
        "    if (i < 0 || j < 0 || obstacleGrid[i][j])",
        "        return 0;",
        "    if (dp[i][j])",
        "        return dp[i][j];",
        "    return dp[i][j] = dfs(obstacleGrid, i - 1, j, dp) + dfs(obstacleGrid, i, j - 1, dp);",
        "}",
        "int uniquePathsWithObstacles(vector<vector<int>>& obstacleGrid) {",
        "    int m = obstacleGrid.size(), n = obstacleGrid[0].size();",
        "    vector<vector<int>> dp(m, vector<int>(n));",
        "    dp[0][0] = 1;",
        "    return dfs(obstacleGrid, m - 1, n - 1, dp);",
        "}",
    ],
    trace(input) {
        const obstacleGrid = parseObstacleGrid(input?.grid);
        const m = obstacleGrid.length;
        const n = obstacleGrid[0].length;
        const dp = Array.from({ length: m }, () => Array(n).fill(0));
        const rowHeaders = makeHeaders("r", m);
        const colHeaders = makeHeaders("c", n);
        const callStack = [];
        const steps = [];
        let calls = 0;
        let truncated = false;

        function pushStep(step) {
            if (steps.length < MAX_TRACE_STEPS) {
                steps.push(step);
            } else {
                truncated = true;
            }
        }

        function dpStates(activeR = -1, activeC = -1, done = false) {
            return dp.map((row, r) =>
                row.map((val, c) => {
                    if (obstacleGrid[r][c] === 1) return "removed";
                    if (done && r === m - 1 && c === n - 1) return "found";
                    if (r === activeR && c === activeC) return "active";
                    if (val > 0) return "highlight";
                    return "muted";
                })
            );
        }

        dp[0][0] = 1;
        pushStep({
            title: "Seed `dp[0][0] = 1`",
            note: "Initializes `dp` to all zeros and sets `dp[0][0] = 1`. If `obstacleGrid[0][0] == 1`, the obstacle check in `dfs` still returns `0` before checking `dp`.",
            activeLine: 10,
            vars: { m, n, "dp[0][0]": 1 },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Init" },
                        { label: "Grid", value: `${m} × ${n}` },
                        { label: "DFS calls", value: 0 },
                    ],
                },
                {
                    type: "grid",
                    label: "obstacleGrid (red = 1)",
                    rowHeaders,
                    colHeaders,
                    rows: cloneGrid(obstacleGrid),
                    states: buildObstacleStates(obstacleGrid),
                },
                {
                    type: "grid",
                    label: "dp Memo Table",
                    rowHeaders,
                    colHeaders,
                    rows: cloneGrid(dp),
                    states: dpStates(0, 0),
                },
            ],
        });

        function dfs(i, j) {
            calls += 1;
            const frame = `(${i},${j})`;
            callStack.push(frame);

            if (i < 0 || j < 0 || obstacleGrid[i][j] === 1) {
                const reason = i < 0 || j < 0 ? "out of bounds" : "obstacle";
                pushStep({
                    title: `\`dfs(${i}, ${j})\` → \`0\` (${reason})`,
                    note: `Hit base condition (${reason}), returning \`0\`.`,
                    activeLine: 2,
                    vars: { i, j, reason, calls },
                    views: [
                        {
                            type: "kv",
                            label: "Execution State",
                            items: [
                                { label: "Call", value: `dfs(${i}, ${j})` },
                                { label: "Return", value: 0 },
                                { label: "Reason", value: reason },
                                { label: "Total calls", value: calls },
                            ],
                        },
                        {
                            type: "queue",
                            label: "Recursion Call Stack",
                            frontLabel: "Bottom",
                            backLabel: "Top",
                            items: buildStackQueue(callStack),
                        },
                        {
                            type: "grid",
                            label: "dp Memo Table",
                            rowHeaders,
                            colHeaders,
                            rows: cloneGrid(dp),
                            states: dpStates(i >= 0 && j >= 0 ? i : -1, i >= 0 && j >= 0 ? j : -1),
                        },
                    ],
                });
                callStack.pop();
                return 0;
            }

            if (dp[i][j] > 0) {
                pushStep({
                    title: `Memo Hit \`dp[${i}][${j}] = ${dp[i][j]}\``,
                    note: `Positive cached value found at \`(${i}, ${j})\`, returning \`${dp[i][j]}\` immediately.`,
                    activeLine: 4,
                    vars: { i, j, "dp[i][j]": dp[i][j], calls },
                    views: [
                        {
                            type: "kv",
                            label: "Execution State",
                            items: [
                                { label: "Call", value: `dfs(${i}, ${j})` },
                                { label: "Memo hit", value: dp[i][j], accent: true },
                                { label: "Total calls", value: calls },
                            ],
                        },
                        {
                            type: "queue",
                            label: "Recursion Call Stack",
                            frontLabel: "Bottom",
                            backLabel: "Top",
                            items: buildStackQueue(callStack),
                        },
                        {
                            type: "grid",
                            label: "dp Memo Table",
                            rowHeaders,
                            colHeaders,
                            rows: cloneGrid(dp),
                            states: dpStates(i, j),
                        },
                    ],
                });
                callStack.pop();
                return dp[i][j];
            }

            const up = dfs(i - 1, j);
            const left = dfs(i, j - 1);
            dp[i][j] = up + left;

            pushStep({
                title: `Store \`dp[${i}][${j}] = ${up} + ${left} = ${dp[i][j]}\``,
                note: `Combined results from \`dfs(${i - 1}, ${j}) = ${up}\` and \`dfs(${i}, ${j - 1}) = ${left}\`.`,
                activeLine: 5,
                vars: { i, j, up, left, "dp[i][j]": dp[i][j], calls },
                views: [
                    {
                        type: "kv",
                        label: "Execution State",
                        items: [
                            { label: "Cell", value: `(${i}, ${j})` },
                            { label: "up + left", value: `${up} + ${left}` },
                            { label: "dp[i][j]", value: dp[i][j], accent: true },
                            { label: "Total calls", value: calls },
                        ],
                    },
                    {
                        type: "queue",
                        label: "Recursion Call Stack",
                        frontLabel: "Bottom",
                        backLabel: "Top",
                        items: buildStackQueue(callStack),
                    },
                    {
                        type: "grid",
                        label: "dp Memo Table",
                        rowHeaders,
                        colHeaders,
                        rows: cloneGrid(dp),
                        states: dpStates(i, j),
                    },
                ],
            });

            callStack.pop();
            return dp[i][j];
        }

        const result = dfs(m - 1, n - 1);
        steps.push({
            title: `Return \`${result}\``,
            note: truncated
                ? `Completed in ${calls} DFS calls (intermediate trace capped at ${MAX_TRACE_STEPS} steps). Total unique paths: \`${result}\`.`
                : `Completed in ${calls} DFS calls. Total unique paths: \`${result}\`.`,
            activeLine: 11,
            vars: { result, totalCalls: calls },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Total DFS calls", value: calls },
                        { label: "Unique Paths", value: result, accent: true },
                    ],
                },
                {
                    type: "grid",
                    label: "obstacleGrid (red = 1)",
                    rowHeaders,
                    colHeaders,
                    rows: cloneGrid(obstacleGrid),
                    states: buildObstacleStates(obstacleGrid),
                },
                {
                    type: "grid",
                    label: "Final dp Table",
                    rowHeaders,
                    colHeaders,
                    rows: cloneGrid(dp),
                    states: dpStates(-1, -1, true),
                },
            ],
        });

        return steps;
    },
};

const approach2 = {
    name: "Approach 2: Bottom-Up DP (Padded Table)",
    subtitle:
        "Uses an `(m + 1) × (n + 1)` zero-padded `dp` table seeded with `dp[1][1] = 1` and updates open cells with `+=` in $O(m \\cdot n)$ time.",
    code: [
        "int uniquePathsWithObstacles(vector<vector<int>>& obstacleGrid) {",
        "    int m = obstacleGrid.size(), n = obstacleGrid[0].size();",
        "    vector<vector<int>> dp(m + 1, vector<int>(n + 1));",
        "    if (obstacleGrid[0][0] || obstacleGrid[m - 1][n - 1])",
        "        return 0;",
        "    dp[1][1] = 1;",
        "    for (int i = 0; i < m; ++i)",
        "        for (int j = 0; j < n; ++j)",
        "            if (obstacleGrid[i][j] == 0) {",
        "                long long paths = (long long)dp[i + 1][j + 1] + dp[i][j + 1] + dp[i + 1][j];",
        "                dp[i + 1][j + 1] = min<long long>(paths, INT_MAX);",
        "            }",
        "    return dp[m][n];",
        "}",
    ],
    trace(input) {
        const obstacleGrid = parseObstacleGrid(input?.grid);
        const m = obstacleGrid.length;
        const n = obstacleGrid[0].length;
        const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
        const obsRowH = makeHeaders("r", m);
        const obsColH = makeHeaders("c", n);
        const dpRowH = makeHeaders("r", m + 1);
        const dpColH = makeHeaders("c", n + 1);
        const steps = [];

        if (obstacleGrid[0][0] === 1 || obstacleGrid[m - 1][n - 1] === 1) {
            steps.push({
                title: "Early Exit — Start or Destination Blocked",
                note: "Either `obstacleGrid[0][0]` or `obstacleGrid[" + (m - 1) + "][" + (n - 1) + "]` is `1`, so no valid path exists.",
                activeLine: 4,
                vars: { m, n, result: 0 },
                views: [
                    {
                        type: "kv",
                        label: "Final Result",
                        items: [
                            { label: "Status", value: "Blocked" },
                            { label: "Unique Paths", value: 0, accent: true },
                        ],
                    },
                    {
                        type: "grid",
                        label: "obstacleGrid (red = 1)",
                        rowHeaders: obsRowH,
                        colHeaders: obsColH,
                        rows: cloneGrid(obstacleGrid),
                        states: buildObstacleStates(obstacleGrid),
                    },
                ],
            });
            return steps;
        }

        dp[1][1] = 1;
        const initDpStates = dp.map((row, r) =>
            row.map((_, c) => {
                if (r === 1 && c === 1) return "active";
                if (r === 0 || c === 0) return "muted";
                return "default";
            })
        );

        steps.push({
            title: "Seed Padded Origin `dp[1][1] = 1`",
            note: "Row `0` and column `0` act as zero padding so `dp[i][j + 1]` and `dp[i + 1][j]` never go out of bounds.",
            activeLine: 5,
            vars: { m, n, "dp[1][1]": 1 },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Init" },
                        { label: "dp size", value: `${m + 1} × ${n + 1}` },
                        { label: "dp[1][1]", value: 1 },
                    ],
                },
                {
                    type: "grid",
                    label: "obstacleGrid (red = 1)",
                    rowHeaders: obsRowH,
                    colHeaders: obsColH,
                    rows: cloneGrid(obstacleGrid),
                    states: buildObstacleStates(obstacleGrid, 0, 0),
                },
                {
                    type: "grid",
                    label: "Padded dp Table",
                    rowHeaders: dpRowH,
                    colHeaders: dpColH,
                    rows: cloneGrid(dp),
                    states: initDpStates,
                },
            ],
        });

        for (let i = 0; i < m; i += 1) {
            for (let j = 0; j < n; j += 1) {
                const blocked = obstacleGrid[i][j] === 1;
                const states = dp.map((row, r) =>
                    row.map((_, c) => {
                        if (r === 0 || c === 0) return "muted";
                        if (obstacleGrid[r - 1][c - 1] === 1) return "removed";
                        return "default";
                    })
                );

                if (!blocked) {
                    const prev = dp[i + 1][j + 1];
                    const fromTop = dp[i][j + 1];
                    const fromLeft = dp[i + 1][j];
                    dp[i + 1][j + 1] = Math.min(prev + fromTop + fromLeft, 2147483647);
                    states[i][j + 1] = "highlight";
                    states[i + 1][j] = "highlight";
                    states[i + 1][j + 1] = "active";

                    steps.push({
                        title: `Update \`dp[${i + 1}][${j + 1}] = ${prev} + ${fromTop} + ${fromLeft} = ${dp[i + 1][j + 1]}\``,
                        note: `Open cell \`(${i}, ${j})\`: saturating sum from above (\`${fromTop}\`) and left (\`${fromLeft}\`), preserving seeded \`1\` at \`(1, 1)\`.`,
                        activeLine: 10,
                        vars: { i, j, fromTop, fromLeft, "dp[i+1][j+1]": dp[i + 1][j + 1] },
                        views: [
                            {
                                type: "kv",
                                label: "Execution State",
                                items: [
                                    { label: "Cell", value: `(${i}, ${j})` },
                                    { label: "From top", value: fromTop },
                                    { label: "From left", value: fromLeft },
                                    { label: "dp[i+1][j+1]", value: dp[i + 1][j + 1], accent: true },
                                ],
                            },
                            {
                                type: "grid",
                                label: "obstacleGrid (red = 1)",
                                rowHeaders: obsRowH,
                                colHeaders: obsColH,
                                rows: cloneGrid(obstacleGrid),
                                states: buildObstacleStates(obstacleGrid, i, j),
                            },
                            {
                                type: "grid",
                                label: "Padded dp Table",
                                rowHeaders: dpRowH,
                                colHeaders: dpColH,
                                rows: cloneGrid(dp),
                                states,
                            },
                        ],
                    });
                } else {
                    states[i + 1][j + 1] = "removed";
                    steps.push({
                        title: `Skip Obstacle at \`(${i}, ${j})\``,
                        note: `\`obstacleGrid[${i}][${j}] == 1\`, so \`dp[${i + 1}][${j + 1}]\` stays \`0\`.`,
                        activeLine: 8,
                        vars: { i, j, obstacle: 1 },
                        views: [
                            {
                                type: "kv",
                                label: "Execution State",
                                items: [
                                    { label: "Cell", value: `(${i}, ${j})` },
                                    { label: "Status", value: "Obstacle (0 paths)" },
                                ],
                            },
                            {
                                type: "grid",
                                label: "obstacleGrid (red = 1)",
                                rowHeaders: obsRowH,
                                colHeaders: obsColH,
                                rows: cloneGrid(obstacleGrid),
                                states: buildObstacleStates(obstacleGrid, i, j),
                            },
                            {
                                type: "grid",
                                label: "Padded dp Table",
                                rowHeaders: dpRowH,
                                colHeaders: dpColH,
                                rows: cloneGrid(dp),
                                states,
                            },
                        ],
                    });
                }
            }
        }

        const doneStates = dp.map((row, r) =>
            row.map((_, c) => {
                if (r === m && c === n) return "found";
                if (r === 0 || c === 0) return "muted";
                if (obstacleGrid[r - 1][c - 1] === 1) return "removed";
                return "default";
            })
        );

        steps.push({
            title: `Return \`dp[${m}][${n}] = ${dp[m][n]}\``,
            note: `Bottom-up dynamic programming complete. Total unique paths: \`${dp[m][n]}\`.`,
            activeLine: 12,
            vars: { result: dp[m][n] },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Grid", value: `${m} × ${n}` },
                        { label: "Unique Paths", value: dp[m][n], accent: true },
                    ],
                },
                {
                    type: "grid",
                    label: "Final Padded dp Table",
                    rowHeaders: dpRowH,
                    colHeaders: dpColH,
                    rows: cloneGrid(dp),
                    states: doneStates,
                },
            ],
        });

        return steps;
    },
};

export default {
    id: 63,
    title: "63. Unique Paths II",
    presets: [
        { name: "Example 1 (3×3)", input: { grid: "0,0,0;0,1,0;0,0,0" } },
        { name: "Example 2 (2×2)", input: { grid: "0,1;0,0" } },
        { name: "Blocked Start", input: { grid: "1,0;0,0" } },
        { name: "Blocked End", input: { grid: "0,0;0,1" } },
        { name: "Dead-End Pocket", input: { grid: "0,0,0,0;0,1,1,0;0,0,1,0" } },
    ],
    fields: [
        {
            key: "grid",
            label: "obstacleGrid (rows separated by ';', 0 or 1)",
            type: "text",
            placeholder: "0,0,0;0,1,0;0,0,0",
        },
    ],
    approaches: [approach1, approach2],
};
