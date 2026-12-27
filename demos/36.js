function parseSudoku(raw) {
    const rows = String(raw ?? "").trim().split("/");
    if (rows.length !== 9 || rows.some((r) => r.length !== 9 || /[^1-9.]/.test(r))) {
        throw new Error("board must have 9 '/'-separated rows of 9 chars ('1'-'9' or '.').");
    }
    return rows.map((r) => [...r]);
}

function maskDigits(mask) {
    const digits = [];
    for (let d = 0; d < 9; d += 1) {
        if (mask & (1 << d)) digits.push(d + 1);
    }
    return digits.length ? `{${digits.join(",")}}` : "∅";
}

export default {
    id: 36,
    title: "36. Valid Sudoku",
    subtitle:
        "Validates every cell in a single $9 \\times 9$ pass using 9-bit bitmasks (`rowMask`, `colMask`, `boxMask`).",
    presets: [
        {
            name: "Valid Board",
            input: { board: "53..7..../6..195.../.98....6./8...6...3/4..8.3..1/7...2...6/.6....28./...419..5/....8..79" },
        },
        {
            name: "Col Duplicate (Ex 2)",
            input: { board: "83..7..../6..195.../.98....6./8...6...3/4..8.3..1/7...2...6/.6....28./...419..5/....8..79" },
        },
        {
            name: "Box Duplicate",
            input: { board: "53..7..../68.195.../.98....6./8...6...3/4..8.3..1/7...2...6/.6....28./...419..5/....8..79" },
        },
        {
            name: "Row Duplicate",
            input: { board: "53..7...5/6..195.../.98....6./8...6...3/4..8.3..1/7...2...6/.6....28./...419..5/....8..79" },
        },
    ],
    fields: [
        { key: "board", label: "board (9 rows separated by '/')", type: "text", placeholder: "53..7..../6..195.../..." },
    ],
    code: [
        "bool isValidSudoku(vector<vector<char>>& board) {",
        "    int rowMask[9] = {0}, colMask[9] = {0}, boxMask[9] = {0};",
        "    for (int r = 0; r < 9; ++r) {",
        "        for (int c = 0; c < 9; ++c) {",
        "            if (board[r][c] == '.') continue;",
        "            int bit = 1 << (board[r][c] - '1');",
        "            int boxIdx = (r / 3) * 3 + (c / 3);",
        "            if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[boxIdx] & bit))",
        "                return false;",
        "            rowMask[r] |= bit; colMask[c] |= bit; boxMask[boxIdx] |= bit;",
        "        }",
        "    }",
        "    return true;",
        "}",
    ],
    trace(input) {
        const board = parseSudoku(input?.board);
        const headers = ["0", "1", "2", "3", "4", "5", "6", "7", "8"];
        const rowMask = new Array(9).fill(0);
        const colMask = new Array(9).fill(0);
        const boxMask = new Array(9).fill(0);
        const steps = [];

        for (let r = 0; r < 9; r += 1) {
            for (let c = 0; c < 9; c += 1) {
                const ch = board[r][c];
                if (ch === ".") continue;
                const bit = 1 << (Number(ch) - 1);
                const boxIdx = Math.floor(r / 3) * 3 + Math.floor(c / 3);
                const conflicts = [];
                if (rowMask[r] & bit) conflicts.push(`rowMask[${r}]`);
                if (colMask[c] & bit) conflicts.push(`colMask[${c}]`);
                if (boxMask[boxIdx] & bit) conflicts.push(`boxMask[${boxIdx}]`);

                if (conflicts.length > 0) {
                    const states = Array.from({ length: 9 }, (_, ri) =>
                        Array.from({ length: 9 }, (_, ci) => {
                            if (ri === r && ci === c) return "removed";
                            const bi = Math.floor(ri / 3) * 3 + Math.floor(ci / 3);
                            if (ri === r || ci === c || bi === boxIdx) return "highlight";
                            return ri < r ? "found" : "default";
                        })
                    );
                    steps.push({
                        title: `Conflict at \`(${r}, ${c})\` digit \`'${ch}'\` (${conflicts.join(" & ")}) — Return \`false\``,
                        note: `Bit \`1 << ${Number(ch) - 1}\` already set in \`${conflicts.join(" and ")}\`.`,
                        activeLine: 8,
                        vars: { r, c, boxIdx, digit: ch, conflict: conflicts.join(", ") },
                        views: [
                            {
                                type: "kv",
                                label: "Bitmask Collision",
                                items: [
                                    { label: "Cell", value: `(${r}, ${c})` },
                                    { label: "boxIdx", value: boxIdx },
                                    { label: "Digit", value: ch },
                                    { label: "Collision", value: conflicts.join(", "), accent: true },
                                ],
                            },
                            { type: "grid", label: `Board (conflict at (${r}, ${c}))`, colHeaders: headers, rowHeaders: headers, rows: board, states },
                        ],
                    });
                    return steps;
                }

                rowMask[r] |= bit;
                colMask[c] |= bit;
                boxMask[boxIdx] |= bit;
            }

            const states = Array.from({ length: 9 }, (_, ri) =>
                Array.from({ length: 9 }, (_, ci) => {
                    if (ri === r) return board[ri][ci] !== "." ? "active" : "highlight";
                    return ri < r && board[ri][ci] !== "." ? "found" : "default";
                })
            );
            steps.push({
                title: `Row \`${r}\` scanned cleanly (\`rowMask[${r}] = ${maskDigits(rowMask[r])}\`)`,
                note: `Updated \`rowMask[${r}]\`, \`colMask[0..8]\`, and overlapping \`boxMask\` entries in one pass.`,
                activeLine: 9,
                vars: { r, rowDigits: maskDigits(rowMask[r]) },
                views: [
                    {
                        type: "kv",
                        label: "Single-Pass Bitmask State",
                        items: [
                            { label: "Row Completed", value: r, accent: true },
                            { label: `rowMask[${r}]`, value: maskDigits(rowMask[r]) },
                        ],
                    },
                    { type: "grid", label: `Board (row ${r} complete)`, colHeaders: headers, rowHeaders: headers, rows: board, states },
                ],
            });
        }

        steps.push({
            title: "All 81 cells valid in single pass — Return `true`",
            note: "No bit collisions across rows, columns, or $3 \\times 3$ sub-boxes.",
            activeLine: 12,
            vars: { valid: true },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Return", value: "true", accent: true }] },
                {
                    type: "grid",
                    label: "Valid Sudoku Board",
                    colHeaders: headers,
                    rowHeaders: headers,
                    rows: board,
                    states: board.map((row) => row.map((v) => (v !== "." ? "found" : "default"))),
                },
            ],
        });

        return steps;
    },
};
