const MAX_TRACE_STEPS = 120;

function boardSnapshot(board, highlight = null) {
    const n = board.length;
    const rows = [];
    const states = [];
    for (let r = 0; r < n; r += 1) {
        const rowVals = [];
        const rowStates = [];
        for (let c = 0; c < n; c += 1) {
            const val = board[r][c];
            rowVals.push(val);
            let st = val === "Q" ? "found" : "default";
            if (highlight && highlight.row === r && highlight.col === c) {
                st = highlight.state;
            } else if (highlight && highlight.conflict && highlight.conflict.r === r && highlight.conflict.c === c) {
                st = "removed";
            }
            rowStates.push(st);
        }
        rows.push(rowVals);
        states.push(rowStates);
    }
    return { rows, states };
}

function headers(n) {
    return Array.from({ length: n }, (_, i) => String(i));
}

export default {
    id: 51,
    title: "51. N-Queens — Row-by-Row Backtracking",
    subtitle:
        "Places one queen per row via `dfs(board, row, n, results)`, rejecting columns or upward diagonals flagged by `hasConflict(board, row, col)`.",
    presets: [
        { name: "n = 4 (2 solutions)", input: { n: 4 } },
        { name: "n = 1 (1 solution)", input: { n: 1 } },
        { name: "n = 3 (0 solutions)", input: { n: 3 } },
        { name: "n = 5 (10 solutions)", input: { n: 5 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (board size, 1–8)",
            type: "number",
            placeholder: "4",
            min: 1,
            max: 8,
        },
    ],
    code: [
        "bool hasConflict(vector<string> &board, int row, int col) {",
        "    for (const auto &line : board)",
        "        if (line[col] != '.') return true;",
        "    for (int r = row, c = col; c >= 0 && r >= 0; --r, --c)",
        "        if (board[r][c] != '.') return true;",
        "    for (int r = row, c = col; c < n && r >= 0; --r, ++c)",
        "        if (board[r][c] != '.') return true;",
        "    return false;",
        "}",
        "void dfs(vector<string> &board, int row, int n, vector<vector<string>> &results) {",
        "    if (row == n) { results.push_back(board); return; }",
        "    for (int col = 0; col < n; ++col) {",
        "        if (hasConflict(board, row, col)) continue;",
        "        board[row][col] = 'Q';",
        "        dfs(board, row + 1, n, results);",
        "        board[row][col] = '.';",
        "    }",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 8) {
            throw new Error("n must be an integer between 1 and 8.");
        }

        const board = Array.from({ length: n }, () => Array(n).fill("."));
        const results = [];
        const steps = [];
        let truncated = false;
        let checks = 0;

        const pushStep = (step) => {
            if (steps.length >= MAX_TRACE_STEPS) {
                truncated = true;
                return;
            }
            steps.push(step);
        };

        const hdrs = headers(n);

        function findConflict(row, col) {
            for (let r = 0; r < n; r += 1) {
                if (board[r][col] !== ".") {
                    return { r, c: col, reason: `column ${col}` };
                }
            }
            for (let r = row, c = col; r >= 0 && c >= 0; r -= 1, c -= 1) {
                if (board[r][c] !== ".") {
                    return { r, c, reason: "top-left main diagonal" };
                }
            }
            for (let r = row, c = col; r >= 0 && c < n; r -= 1, c += 1) {
                if (board[r][c] !== ".") {
                    return { r, c, reason: "top-right anti-diagonal" };
                }
            }
            return null;
        }

        const initSnap = boardSnapshot(board);
        pushStep({
            title: `Initialize ${n}×${n} empty board`,
            note: "Start `dfs(board, 0, n, results)` with all cells set to `'.'`.",
            activeLine: 9,
            vars: { n, row: 0, "results.size()": 0 },
            views: [
                {
                    type: "kv",
                    label: "Search State",
                    items: [
                        { label: "n", value: n },
                        { label: "row", value: 0 },
                        { label: "Solutions Found", value: 0, accent: true },
                    ],
                },
                {
                    type: "grid",
                    label: "board",
                    colHeaders: hdrs,
                    rowHeaders: hdrs,
                    rows: initSnap.rows,
                    states: initSnap.states,
                },
            ],
        });

        function dfs(row) {
            if (row === n) {
                const solCopy = board.map((r) => r.join(""));
                results.push(solCopy);
                const snap = boardSnapshot(board);
                pushStep({
                    title: `Solution #${results.length} found!`,
                    note: `Reached \`row == ${n}\`; append snapshot of \`board\` to \`results\`.`,
                    activeLine: 10,
                    vars: { row, "results.size()": results.length },
                    views: [
                        {
                            type: "kv",
                            label: "Search State",
                            items: [
                                { label: "Event", value: "Solution Recorded" },
                                { label: "row", value: row },
                                { label: "Solutions Found", value: results.length, accent: true },
                            ],
                        },
                        {
                            type: "grid",
                            label: "board",
                            colHeaders: hdrs,
                            rowHeaders: hdrs,
                            rows: snap.rows,
                            states: snap.states,
                        },
                    ],
                });
                return;
            }

            for (let col = 0; col < n; col += 1) {
                checks += 1;
                const conflict = findConflict(row, col);
                if (conflict) {
                    const line = conflict.reason.startsWith("column")
                        ? 2
                        : conflict.reason.includes("main")
                          ? 4
                          : 6;
                    const snap = boardSnapshot(board, {
                        row,
                        col,
                        state: "highlight",
                        conflict: { r: conflict.r, c: conflict.c },
                    });
                    pushStep({
                        title: `Reject (${row}, ${col}) — ${conflict.reason} conflict`,
                        note: `\`hasConflict(board, ${row}, ${col})\` finds an existing queen at \`(${conflict.r}, ${conflict.c})\` on the ${conflict.reason}.`,
                        activeLine: line,
                        vars: { row, col, conflictAt: `(${conflict.r}, ${conflict.c})`, "results.size()": results.length },
                        views: [
                            {
                                type: "kv",
                                label: "Search State",
                                items: [
                                    { label: "Candidate", value: `(${row}, ${col})` },
                                    { label: "Conflict", value: conflict.reason },
                                    { label: "Checks", value: checks },
                                    { label: "Solutions Found", value: results.length },
                                ],
                            },
                            {
                                type: "grid",
                                label: "board",
                                colHeaders: hdrs,
                                rowHeaders: hdrs,
                                rows: snap.rows,
                                states: snap.states,
                            },
                        ],
                    });
                    continue;
                }

                board[row][col] = "Q";
                const placedSnap = boardSnapshot(board, { row, col, state: "active" });
                pushStep({
                    title: `Place 'Q' at (${row}, ${col})`,
                    note: `\`hasConflict(board, ${row}, ${col})\` returned \`false\`. Set \`board[${row}][${col}] = 'Q'\` and recurse to row \`${row + 1}\`.`,
                    activeLine: 13,
                    vars: { row, col, nextRow: row + 1, "results.size()": results.length },
                    views: [
                        {
                            type: "kv",
                            label: "Search State",
                            items: [
                                { label: "Action", value: `Place (${row}, ${col})` },
                                { label: "row", value: row },
                                { label: "col", value: col },
                                { label: "Solutions Found", value: results.length },
                            ],
                        },
                        {
                            type: "grid",
                            label: "board",
                            colHeaders: hdrs,
                            rowHeaders: hdrs,
                            rows: placedSnap.rows,
                            states: placedSnap.states,
                        },
                    ],
                });

                dfs(row + 1);

                board[row][col] = ".";
                const backSnap = boardSnapshot(board, { row, col, state: "muted" });
                pushStep({
                    title: `Backtrack from (${row}, ${col})`,
                    note: `Restore \`board[${row}][${col}] = '.'\` and continue scanning row \`${row}\`.`,
                    activeLine: 15,
                    vars: { row, col, "results.size()": results.length },
                    views: [
                        {
                            type: "kv",
                            label: "Search State",
                            items: [
                                { label: "Action", value: `Backtrack (${row}, ${col})` },
                                { label: "row", value: row },
                                { label: "col", value: col },
                                { label: "Solutions Found", value: results.length },
                            ],
                        },
                        {
                            type: "grid",
                            label: "board",
                            colHeaders: hdrs,
                            rowHeaders: hdrs,
                            rows: backSnap.rows,
                            states: backSnap.states,
                        },
                    ],
                });
            }
        }

        dfs(0);

        const finalBoard = results.length > 0
            ? results[0].map((r) => [...r])
            : Array.from({ length: n }, () => Array(n).fill("."));
        const finalSnap = boardSnapshot(finalBoard);
        const preview = results.slice(0, 6).map((sol, idx) => ({
            value: `#${idx + 1}: [${sol.map((r) => r.indexOf("Q")).join(",")}]`,
            tag: "cols",
            state: "found",
        }));

        steps.push({
            title: `Complete — ${results.length} distinct solution${results.length === 1 ? "" : "s"}`,
            note: truncated
                ? `Trace capped at ${MAX_TRACE_STEPS} intermediate steps; full DFS completed with \`${results.length}\` solutions across \`${checks}\` placement checks.`
                : `Full DFS finished after \`${checks}\` placement checks with \`${results.length}\` valid board${results.length === 1 ? "" : "s"}.`,
            activeLine: 10,
            vars: { n, checks, "results.size()": results.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "n", value: n },
                        { label: "Total Solutions", value: results.length, accent: true },
                        { label: "Placement Checks", value: checks },
                        { label: "Trace Capped", value: truncated ? "Yes" : "No" },
                    ],
                },
                {
                    type: "grid",
                    label: results.length > 0 ? "Sample Solution #1" : "No Valid Board",
                    colHeaders: hdrs,
                    rowHeaders: hdrs,
                    rows: finalSnap.rows,
                    states: finalSnap.states,
                },
                {
                    type: "queue",
                    label: "Recorded Solutions (queen col per row, up to 6)",
                    frontLabel: "First",
                    backLabel: results.length > 6 ? `+${results.length - 6} more` : "Last",
                    emptyText: "No valid placements",
                    items: preview,
                },
            ],
        });

        return steps;
    },
};
