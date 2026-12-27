function parseSudoku(raw) {
    const rows = String(raw ?? "").trim().split("/");
    if (rows.length !== 9 || rows.some((r) => r.length !== 9 || /[^1-9.]/.test(r))) {
        throw new Error("board must have 9 '/'-separated rows of 9 chars ('1'-'9' or '.').");
    }
    return rows.map((r) => [...r]);
}

const MAX_TRACE_STEPS = 90;

export default {
    id: 37,
    title: "37. Sudoku Solver",
    subtitle:
        "Precomputes `rowMask`, `colMask`, `boxMask`, and `emptyCells`, then backtracks with $O(1)$ bitmask `usedMask` checks (`|=` / `^=`).",
    presets: [
        {
            name: "Near-Complete (6 empty)",
            input: { board: "534678912/672195348/198342567/859761423/426853791/713924856/961537284/2874196../345.8.1.." },
        },
        {
            name: "Backtrack (15 empty)",
            input: { board: "534678912/672195348/198342567/859761423/426853791/713924856/96.53.2.4/..7.19..5/....8..7." },
        },
        {
            name: "LeetCode Ex 1 (51 empty)",
            input: { board: "53..7..../6..195.../.98....6./8...6...3/4..8.3..1/7...2...6/.6....28./...419..5/....8..79" },
        },
    ],
    fields: [
        { key: "board", label: "board (9 rows separated by '/')", type: "text", placeholder: "53..7..../6..195.../..." },
    ],
    code: [
        "bool solveCell(vector<vector<char>>& board, int idx) {",
        "    if (idx == (int)emptyCells.size()) return true;",
        "    auto [row, col] = emptyCells[idx];",
        "    int boxIdx = (row / 3) * 3 + (col / 3);",
        "    int usedMask = rowMask[row] | colMask[col] | boxMask[boxIdx];",
        "    for (int d = 0; d < 9; ++d) {",
        "        int bit = 1 << d;",
        "        if (usedMask & bit) continue;",
        "        board[row][col] = '1' + d;",
        "        rowMask[row] |= bit; colMask[col] |= bit; boxMask[boxIdx] |= bit;",
        "        if (solveCell(board, idx + 1)) return true;",
        "        rowMask[row] ^= bit; colMask[col] ^= bit; boxMask[boxIdx] ^= bit;",
        "        board[row][col] = '.';",
        "    }",
        "    return false;",
        "}",
    ],
    trace(input) {
        const initial = parseSudoku(input?.board);
        const board = initial.map((r) => [...r]);
        const fixed = initial.map((r) => r.map((c) => c !== "."));
        const headers = ["0", "1", "2", "3", "4", "5", "6", "7", "8"];

        const rowMask = new Array(9).fill(0);
        const colMask = new Array(9).fill(0);
        const boxMask = new Array(9).fill(0);
        const emptyCells = [];

        for (let r = 0; r < 9; r += 1) {
            for (let c = 0; c < 9; c += 1) {
                if (board[r][c] === ".") {
                    emptyCells.push([r, c]);
                } else {
                    const bit = 1 << (Number(board[r][c]) - 1);
                    rowMask[r] |= bit;
                    colMask[c] |= bit;
                    boxMask[Math.floor(r / 3) * 3 + Math.floor(c / 3)] |= bit;
                }
            }
        }

        const steps = [];
        let totalOps = 0;
        let truncated = false;

        function snapshotStates(curR, curC, mode = "active") {
            return board.map((r, ri) =>
                r.map((val, ci) => {
                    if (ri === curR && ci === curC) return mode;
                    if (fixed[ri][ci]) return "default";
                    return val === "." ? "muted" : "found";
                })
            );
        }

        function record(stepObj) {
            totalOps += 1;
            if (steps.length < MAX_TRACE_STEPS) {
                steps.push(stepObj);
            } else {
                truncated = true;
            }
        }

        record({
            title: `Precomputed bitmasks — Collected \`${emptyCells.length}\` empty cells`,
            note: "Fixed clues are uncolored; placements turn green; empty cells are muted.",
            activeLine: 0,
            vars: { emptyCells: emptyCells.length },
            views: [
                {
                    type: "kv",
                    label: "Precomputation",
                    items: [
                        { label: "Empty Cells", value: emptyCells.length, accent: true },
                        { label: "Constraint Check", value: "O(1) bitmask" },
                    ],
                },
                { type: "grid", label: "Sudoku Board", colHeaders: headers, rowHeaders: headers, rows: board.map((r) => [...r]), states: snapshotStates(-1, -1) },
            ],
        });

        function solveCell(idx) {
            if (idx === emptyCells.length) return true;
            const [row, col] = emptyCells[idx];
            const boxIdx = Math.floor(row / 3) * 3 + Math.floor(col / 3);
            const usedMask = rowMask[row] | colMask[col] | boxMask[boxIdx];

            const candidates = [];
            for (let d = 0; d < 9; d += 1) {
                if (!(usedMask & (1 << d))) candidates.push(d);
            }

            for (const d of candidates) {
                const bit = 1 << d;
                board[row][col] = String(d + 1);
                rowMask[row] |= bit;
                colMask[col] |= bit;
                boxMask[boxIdx] |= bit;

                record({
                    title: `\`emptyCells[${idx}] = (${row}, ${col})\`: set digit \`'${d + 1}'\``,
                    note: `Valid digits from \`~usedMask\`: \`[${candidates.map((x) => x + 1).join(", ")}]\`. Set bit \`1 << ${d}\` and recurse.`,
                    activeLine: 9,
                    vars: { idx, row, col, digit: d + 1 },
                    views: [
                        {
                            type: "kv",
                            label: "Bitmask Backtrack",
                            items: [
                                { label: "Empty Index", value: `${idx} / ${emptyCells.length}` },
                                { label: "Cell", value: `(${row}, ${col})` },
                                { label: "Placed", value: d + 1, accent: true },
                                { label: "Candidates", value: candidates.map((x) => x + 1).join(", ") },
                            ],
                        },
                        { type: "grid", label: "Sudoku Board", colHeaders: headers, rowHeaders: headers, rows: board.map((r) => [...r]), states: snapshotStates(row, col, "active") },
                    ],
                });

                if (solveCell(idx + 1)) return true;

                rowMask[row] ^= bit;
                colMask[col] ^= bit;
                boxMask[boxIdx] ^= bit;
                board[row][col] = ".";
            }

            record({
                title: `\`emptyCells[${idx}] = (${row}, ${col})\`: XOR-undo & backtrack`,
                note: candidates.length
                    ? `Tried \`[${candidates.map((x) => x + 1).join(", ")}]\`; none succeeded, cleared bitmasks and reset cell to \`'.'\`.`
                    : "Zero free bits in `usedMask`; backtrack.",
                activeLine: 11,
                vars: { idx, row, col, backtrack: true },
                views: [
                    {
                        type: "kv",
                        label: "Bitmask Backtrack",
                        items: [
                            { label: "Cell", value: `(${row}, ${col})` },
                            { label: "Action", value: "XOR undo ('.')", accent: true },
                        ],
                    },
                    { type: "grid", label: "Sudoku Board", colHeaders: headers, rowHeaders: headers, rows: board.map((r) => [...r]), states: snapshotStates(row, col, "removed") },
                ],
            });
            return false;
        }

        const solved = solveCell(0);

        steps.push({
            title: solved ? "Solved Sudoku Board!" : "No Valid Solution Found",
            note: truncated
                ? `Completed in ${totalOps} operations (intermediate trace capped at ${MAX_TRACE_STEPS} steps for smooth playback).`
                : `Completed in ${totalOps} solver steps.`,
            activeLine: solved ? 1 : 14,
            vars: { solved, totalOps },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Solved", value: String(solved), accent: true },
                        { label: "Solver Steps", value: totalOps },
                    ],
                },
                {
                    type: "grid",
                    label: solved ? "Solved Board" : "Unsolvable Board",
                    colHeaders: headers,
                    rowHeaders: headers,
                    rows: board.map((r) => [...r]),
                    states: snapshotStates(-1, -1),
                },
            ],
        });

        return steps;
    },
};
