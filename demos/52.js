const MAX_TRACE_STEPS = 120;

function headers(n) {
    return Array.from({ length: n }, (_, i) => String(i));
}

function toBin(mask, width) {
    return (mask >>> 0).toString(2).padStart(width, "0");
}

function boolBoardSnapshot(board, highlight = null) {
    const n = board.length;
    const rows = [];
    const states = [];
    for (let r = 0; r < n; r += 1) {
        const rv = [];
        const rs = [];
        for (let c = 0; c < n; c += 1) {
            rv.push(board[r][c] ? "Q" : ".");
            let st = board[r][c] ? "found" : "default";
            if (highlight && highlight.row === r && highlight.col === c) {
                st = highlight.state;
            } else if (highlight && highlight.conflict && highlight.conflict.r === r && highlight.conflict.c === c) {
                st = "removed";
            }
            rs.push(st);
        }
        rows.push(rv);
        states.push(rs);
    }
    return { rows, states };
}

function maskBoardSnapshot(n, queens, colMask, antiMask, diagMask, activeRow = -1, activeCol = -1, activeState = "active") {
    const rows = [];
    const states = [];
    for (let r = 0; r < n; r += 1) {
        const rv = [];
        const rs = [];
        for (let c = 0; c < n; c += 1) {
            const hasQ = queens[r] === c;
            const attacked =
                r < activeRow
                    ? false
                    : Boolean(
                          (colMask & (1 << c)) ||
                              (antiMask & (1 << (r + c))) ||
                              (diagMask & (1 << (r - c + n))),
                      );
            rv.push(hasQ ? "Q" : attacked && r === activeRow ? "×" : ".");
            if (r === activeRow && c === activeCol) {
                rs.push(activeState);
            } else if (hasQ) {
                rs.push("found");
            } else if (attacked && r >= activeRow) {
                rs.push("muted");
            } else {
                rs.push("default");
            }
        }
        rows.push(rv);
        states.push(rs);
    }
    return { rows, states };
}

const approach1 = {
    name: "Approach 1: Board Backtracking",
    subtitle:
        "Scans `board` via `hasConflict(board, row, col)` along the column and both upward diagonals, counting placements with `count += dfs(board, row + 1)`.",
    code: [
        "bool hasConflict(vector<vector<bool>> &board, int row, int col) {",
        "    for (int r = 0; r < board.size(); ++r)",
        "        if (board[r][col]) return true;",
        "    for (int r = row, c = col; r >= 0 && c >= 0; --r, --c)",
        "        if (board[r][c]) return true;",
        "    for (int r = row, c = col; r >= 0 && c < board.size(); --r, ++c)",
        "        if (board[r][c]) return true;",
        "    return false;",
        "}",
        "int dfs(vector<vector<bool>> &board, int row) {",
        "    if (row == board.size()) return 1;",
        "    int count = 0;",
        "    for (int col = 0; col < board[row].size(); ++col) {",
        "        if (hasConflict(board, row, col)) continue;",
        "        board[row][col] = true;",
        "        count += dfs(board, row + 1);",
        "        board[row][col] = false;",
        "    }",
        "    return count;",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 8) {
            throw new Error("n must be an integer between 1 and 8.");
        }

        const board = Array.from({ length: n }, () => Array(n).fill(false));
        const hdrs = headers(n);
        const steps = [];
        let truncated = false;
        let checks = 0;
        let totalFound = 0;

        const pushStep = (step) => {
            if (steps.length >= MAX_TRACE_STEPS) {
                truncated = true;
                return;
            }
            steps.push(step);
        };

        function findConflict(row, col) {
            for (let r = 0; r < n; r += 1) {
                if (board[r][col]) return { r, c: col, reason: `column ${col}` };
            }
            for (let r = row, c = col; r >= 0 && c >= 0; r -= 1, c -= 1) {
                if (board[r][c]) return { r, c, reason: "top-left main diagonal" };
            }
            for (let r = row, c = col; r >= 0 && c < n; r -= 1, c += 1) {
                if (board[r][c]) return { r, c, reason: "top-right anti-diagonal" };
            }
            return null;
        }

        const initSnap = boolBoardSnapshot(board);
        pushStep({
            title: `Start board backtracking for n = ${n}`,
            note: "Allocate an $n \\times n$ boolean `board` initialized to `false` and call `dfs(board, 0)`.",
            activeLine: 9,
            vars: { n, row: 0, totalFound: 0 },
            views: [
                {
                    type: "kv",
                    label: "Approach 1 State",
                    items: [
                        { label: "n", value: n },
                        { label: "row", value: 0 },
                        { label: "Solutions", value: 0, accent: true },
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
                totalFound += 1;
                const snap = boolBoardSnapshot(board);
                pushStep({
                    title: `Valid placement #${totalFound} (return 1)`,
                    note: `Reached \`row == ${n}\`; return \`1\` to increment caller's \`count\`.`,
                    activeLine: 10,
                    vars: { row, totalFound },
                    views: [
                        {
                            type: "kv",
                            label: "Approach 1 State",
                            items: [
                                { label: "Event", value: "Return 1" },
                                { label: "row", value: row },
                                { label: "Total Found", value: totalFound, accent: true },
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
                return 1;
            }

            let count = 0;
            for (let col = 0; col < n; col += 1) {
                checks += 1;
                const conflict = findConflict(row, col);
                if (conflict) {
                    const line = conflict.reason.startsWith("column")
                        ? 2
                        : conflict.reason.includes("main")
                          ? 4
                          : 6;
                    const snap = boolBoardSnapshot(board, {
                        row,
                        col,
                        state: "highlight",
                        conflict: { r: conflict.r, c: conflict.c },
                    });
                    pushStep({
                        title: `Skip (${row}, ${col}) — ${conflict.reason}`,
                        note: `\`hasConflict\` hits queen at \`(${conflict.r}, ${conflict.c})\`.`,
                        activeLine: line,
                        vars: { row, col, count, checks },
                        views: [
                            {
                                type: "kv",
                                label: "Approach 1 State",
                                items: [
                                    { label: "Candidate", value: `(${row}, ${col})` },
                                    { label: "Conflict", value: conflict.reason },
                                    { label: "Row count", value: count },
                                    { label: "Total Found", value: totalFound },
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

                board[row][col] = true;
                const placedSnap = boolBoardSnapshot(board, { row, col, state: "active" });
                pushStep({
                    title: `Place queen at (${row}, ${col})`,
                    note: `Set \`board[${row}][${col}] = true\` and recurse to row \`${row + 1}\`.`,
                    activeLine: 14,
                    vars: { row, col, count, totalFound },
                    views: [
                        {
                            type: "kv",
                            label: "Approach 1 State",
                            items: [
                                { label: "Action", value: `Place (${row}, ${col})` },
                                { label: "Row count", value: count },
                                { label: "Total Found", value: totalFound },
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

                count += dfs(row + 1);
                board[row][col] = false;
            }
            return count;
        }

        const total = dfs(0);
        const finalSnap = boolBoardSnapshot(board);
        steps.push({
            title: `Done — totalNQueens(${n}) = ${total}`,
            note: truncated
                ? `Trace capped at ${MAX_TRACE_STEPS} steps; full board search completed in \`${checks}\` checks and returned \`${total}\`.`
                : `Finished all branches in \`${checks}\` checks and returned \`${total}\`.`,
            activeLine: 18,
            vars: { n, checks, result: total },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "n", value: n },
                        { label: "totalNQueens(n)", value: total, accent: true },
                        { label: "Placement Checks", value: checks },
                        { label: "Trace Capped", value: truncated ? "Yes" : "No" },
                    ],
                },
                {
                    type: "grid",
                    label: "board (restored after backtracking)",
                    colHeaders: hdrs,
                    rowHeaders: hdrs,
                    rows: finalSnap.rows,
                    states: finalSnap.states,
                },
            ],
        });

        return steps;
    },
};

const approach2 = {
    name: "Approach 2: Bitmask Backtracking",
    subtitle:
        "Tracks occupied lines in $O(1)$ using `colMask`, `antiMask` (bit `row + col`), and `diagMask` (bit `row - col + n`) passed by value.",
    code: [
        "int dfs(int n, int colMask, int antiMask, int diagMask, int row) {",
        "    if (row == n) return 1;",
        "    int count = 0;",
        "    for (int col = 0; col < n; ++col) {",
        "        int colBit = 1 << col;",
        "        int antiBit = 1 << (row + col);",
        "        int diagBit = 1 << (row - col + n);",
        "        if (colMask & colBit) continue;",
        "        if (antiMask & antiBit) continue;",
        "        if (diagMask & diagBit) continue;",
        "        count += dfs(n, colMask | colBit, antiMask | antiBit, diagMask | diagBit, row + 1);",
        "    }",
        "    return count;",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 8) {
            throw new Error("n must be an integer between 1 and 8.");
        }

        const hdrs = headers(n);
        const diagWidth = 2 * n;
        const queens = Array(n).fill(-1);
        const steps = [];
        let truncated = false;
        let checks = 0;
        let totalFound = 0;

        const pushStep = (step) => {
            if (steps.length >= MAX_TRACE_STEPS) {
                truncated = true;
                return;
            }
            steps.push(step);
        };

        const initSnap = maskBoardSnapshot(n, queens, 0, 0, 0, 0, -1);
        pushStep({
            title: `Start bitmask backtracking for n = ${n}`,
            note: "All three masks start at `0`: `colMask`, `antiMask`, and `diagMask`.",
            activeLine: 0,
            vars: { n, row: 0, colMask: 0, antiMask: 0, diagMask: 0 },
            views: [
                {
                    type: "kv",
                    label: "Bitmasks",
                    items: [
                        { label: "colMask", value: toBin(0, n) },
                        { label: "antiMask", value: toBin(0, diagWidth) },
                        { label: "diagMask", value: toBin(0, diagWidth) },
                        { label: "Solutions", value: 0, accent: true },
                    ],
                },
                {
                    type: "grid",
                    label: "Board & Attacked Cells",
                    colHeaders: hdrs,
                    rowHeaders: hdrs,
                    rows: initSnap.rows,
                    states: initSnap.states,
                },
            ],
        });

        function dfs(colMask, antiMask, diagMask, row) {
            if (row === n) {
                totalFound += 1;
                const snap = maskBoardSnapshot(n, queens, colMask, antiMask, diagMask, n, -1);
                pushStep({
                    title: `Valid placement #${totalFound} (return 1)`,
                    note: `Reached \`row == ${n}\` with all queens non-attacking; return \`1\`.`,
                    activeLine: 1,
                    vars: { row, totalFound, colMask: toBin(colMask, n) },
                    views: [
                        {
                            type: "kv",
                            label: "Bitmasks",
                            items: [
                                { label: "colMask", value: toBin(colMask, n) },
                                { label: "antiMask", value: toBin(antiMask, diagWidth) },
                                { label: "diagMask", value: toBin(diagMask, diagWidth) },
                                { label: "Total Found", value: totalFound, accent: true },
                            ],
                        },
                        {
                            type: "grid",
                            label: "Board",
                            colHeaders: hdrs,
                            rowHeaders: hdrs,
                            rows: snap.rows,
                            states: snap.states,
                        },
                    ],
                });
                return 1;
            }

            let count = 0;
            for (let col = 0; col < n; col += 1) {
                checks += 1;
                const colBit = 1 << col;
                const antiBit = 1 << (row + col);
                const diagBit = 1 << (row - col + n);

                let blockedLine = -1;
                let reason = "";
                if (colMask & colBit) {
                    blockedLine = 7;
                    reason = `colMask bit ${col}`;
                } else if (antiMask & antiBit) {
                    blockedLine = 8;
                    reason = `antiMask bit ${row + col}`;
                } else if (diagMask & diagBit) {
                    blockedLine = 9;
                    reason = `diagMask bit ${row - col + n}`;
                }

                if (blockedLine !== -1) {
                    const snap = maskBoardSnapshot(n, queens, colMask, antiMask, diagMask, row, col, "removed");
                    pushStep({
                        title: `Skip (${row}, ${col}) — ${reason} is set`,
                        note: `Bitwise conflict check at \`(${row}, ${col})\` blocked in $O(1)$ by \`${reason}\`.`,
                        activeLine: blockedLine,
                        vars: { row, col, reason, checks },
                        views: [
                            {
                                type: "kv",
                                label: "Bitmasks",
                                items: [
                                    { label: "colMask", value: toBin(colMask, n) },
                                    { label: "antiMask", value: toBin(antiMask, diagWidth) },
                                    { label: "diagMask", value: toBin(diagMask, diagWidth) },
                                    { label: "Blocked By", value: reason },
                                ],
                            },
                            {
                                type: "grid",
                                label: "Board & Attacked Cells",
                                colHeaders: hdrs,
                                rowHeaders: hdrs,
                                rows: snap.rows,
                                states: snap.states,
                            },
                        ],
                    });
                    continue;
                }

                queens[row] = col;
                const nextCol = colMask | colBit;
                const nextAnti = antiMask | antiBit;
                const nextDiag = diagMask | diagBit;
                const snap = maskBoardSnapshot(n, queens, nextCol, nextAnti, nextDiag, row, col, "active");
                pushStep({
                    title: `Place (${row}, ${col}) and OR masks`,
                    note: `Recurse to row \`${row + 1}\` with \`colBit = 1<<${col}\`, \`antiBit = 1<<${row + col}\`, \`diagBit = 1<<${row - col + n}\`.`,
                    activeLine: 10,
                    vars: { row, col, colMask: toBin(nextCol, n), antiMask: toBin(nextAnti, diagWidth), diagMask: toBin(nextDiag, diagWidth) },
                    views: [
                        {
                            type: "kv",
                            label: "Updated Bitmasks",
                            items: [
                                { label: "colMask", value: toBin(nextCol, n) },
                                { label: "antiMask", value: toBin(nextAnti, diagWidth) },
                                { label: "diagMask", value: toBin(nextDiag, diagWidth) },
                                { label: "Total Found", value: totalFound },
                            ],
                        },
                        {
                            type: "grid",
                            label: "Board & Attacked Cells",
                            colHeaders: hdrs,
                            rowHeaders: hdrs,
                            rows: snap.rows,
                            states: snap.states,
                        },
                    ],
                });

                count += dfs(nextCol, nextAnti, nextDiag, row + 1);
                queens[row] = -1;
            }
            return count;
        }

        const total = dfs(0, 0, 0, 0);
        const finalSnap = maskBoardSnapshot(n, Array(n).fill(-1), 0, 0, 0, -1, -1);
        steps.push({
            title: `Done — totalNQueens(${n}) = ${total}`,
            note: truncated
                ? `Trace capped at ${MAX_TRACE_STEPS} steps; full bitmask search completed in \`${checks}\` checks and returned \`${total}\`.`
                : `Finished all branches in \`${checks}\` $O(1)$ bitmask checks and returned \`${total}\`.`,
            activeLine: 12,
            vars: { n, checks, result: total },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "n", value: n },
                        { label: "totalNQueens(n)", value: total, accent: true },
                        { label: "Bitmask Checks", value: checks },
                        { label: "Trace Capped", value: truncated ? "Yes" : "No" },
                    ],
                },
                {
                    type: "grid",
                    label: "Board",
                    colHeaders: hdrs,
                    rowHeaders: hdrs,
                    rows: finalSnap.rows,
                    states: finalSnap.states,
                },
            ],
        });

        return steps;
    },
};

export default {
    id: 52,
    title: "52. N-Queens II — Counting Solutions",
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
    approaches: [approach1, approach2],
};
