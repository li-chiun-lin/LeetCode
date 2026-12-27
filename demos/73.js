function parseMatrix(text) {
    if (typeof text !== "string" || text.trim().length === 0) {
        throw new Error("matrix must be provided as semicolon-separated rows of integers.");
    }
    const rawRows = text
        .split(/[;\n|]+/)
        .map((r) => r.trim())
        .filter((r) => r.length > 0);
    if (rawRows.length === 0) {
        throw new Error("matrix must contain at least 1 row.");
    }
    const matrix = rawRows.map((rowStr, ri) => {
        const vals = rowStr
            .split(/[\s,]+/)
            .filter((s) => s.length > 0)
            .map((s) => Number(s));
        if (vals.length === 0 || vals.some((v) => !Number.isInteger(v))) {
            throw new Error(`Row ${ri} must contain only integers separated by commas.`);
        }
        return vals;
    });
    const cols = matrix[0].length;
    if (matrix.some((r) => r.length !== cols)) {
        throw new Error("All rows in matrix must have the same length.");
    }
    if (matrix.length > 8 || cols > 8) {
        throw new Error("Please keep matrix dimensions at most 8 x 8 for clear visualization.");
    }
    return matrix;
}

function cloneMatrix(m) {
    return m.map((r) => [...r]);
}

function makeMatrixView(matrix, states, label = "matrix") {
    return {
        type: "grid",
        label,
        colHeaders: matrix[0].map((_, c) => `c${c}`),
        rowHeaders: matrix.map((_, r) => `r${r}`),
        rows: matrix.map((r) => r.map((v) => String(v))),
        states,
    };
}

function makeStates(m, n, fill = "default") {
    return Array.from({ length: m }, () => Array(n).fill(fill));
}

export default {
    id: 73,
    title: "73. Set Matrix Zeroes — In-Place Markers & Bitmask",
    subtitle:
        "Reuses row `0` and column `0` as markers and tracks original border zeroes in bitmask `flag` for $O(1)$ extra space.",
    presets: [
        { name: "Center Zero (3x3)", input: { matrix: "1,1,1; 1,0,1; 1,1,1" } },
        { name: "First Row Zeroes", input: { matrix: "0,1,2,0; 3,4,5,2; 1,3,1,5" } },
        { name: "First Col Zero", input: { matrix: "1,2,3; 0,4,5; 6,7,8" } },
        { name: "No Zeroes", input: { matrix: "1,2; 3,4" } },
    ],
    fields: [
        {
            key: "matrix",
            label: "matrix (rows separated by ';')",
            type: "text",
            placeholder: "1,1,1; 1,0,1; 1,1,1",
        },
    ],
    code: [
        "int m = matrix.size(), n = matrix[0].size();",
        "int flag = 0;",
        "if (matrix[0][0] == 0) flag = 3;",
        "for (int r = 0; r < m; ++r)",
        "    if (matrix[r][0] == 0) { flag |= 1; break; }",
        "for (int c = 0; c < n; ++c)",
        "    if (matrix[0][c] == 0) { flag |= 2; break; }",
        "for (int r = 1; r < m; ++r)",
        "    for (int c = 1; c < n; ++c)",
        "        if (matrix[r][c] == 0) { matrix[r][0] = 0; matrix[0][c] = 0; }",
        "for (int r = 1; r < m; ++r)",
        "    if (matrix[r][0] == 0)",
        "        for (int c = 1; c < n; ++c) matrix[r][c] = 0;",
        "for (int c = 1; c < n; ++c)",
        "    if (matrix[0][c] == 0)",
        "        for (int r = 1; r < m; ++r) matrix[r][c] = 0;",
        "if (flag & 1) for (int r = 0; r < m; ++r) matrix[r][0] = 0;",
        "if (flag & 2) for (int c = 0; c < n; ++c) matrix[0][c] = 0;",
    ],
    trace(input) {
        const matrix = parseMatrix(input?.matrix);
        const m = matrix.length;
        const n = matrix[0].length;
        let flag = 0;
        const steps = [];

        const flagLabel = () => `${flag} (col0: ${flag & 1 ? "yes" : "no"}, row0: ${flag & 2 ? "yes" : "no"})`;

        steps.push({
            title: "Initial Matrix & `flag = 0`",
            note: "Bit `1` of `flag` records if column `0` originally has a `0`; bit `2` records if row `0` originally has a `0`.",
            activeLine: 1,
            vars: { m, n, flag },
            views: [
                {
                    type: "kv",
                    label: "Marker State",
                    items: [
                        { label: "Phase", value: "Init" },
                        { label: "Size", value: `${m} × ${n}` },
                        { label: "flag", value: flagLabel() },
                    ],
                },
                makeMatrixView(cloneMatrix(matrix), makeStates(m, n)),
            ],
        });

        if (matrix[0][0] === 0) flag = 3;
        for (let r = 0; r < m; r += 1) {
            if (matrix[r][0] === 0) {
                flag |= 1;
                break;
            }
        }
        for (let c = 0; c < n; c += 1) {
            if (matrix[0][c] === 0) {
                flag |= 2;
                break;
            }
        }

        const borderStates = makeStates(m, n);
        for (let r = 0; r < m; r += 1) borderStates[r][0] = flag & 1 ? "highlight" : "active";
        for (let c = 0; c < n; c += 1) borderStates[0][c] = flag & 2 ? "highlight" : "active";
        if (matrix[0][0] === 0) borderStates[0][0] = "removed";

        steps.push({
            title: "Scan First Column & First Row into `flag`",
            note: "Finished checking border lines. `flag` is now `" + flag + "` (binary `" + flag.toString(2).padStart(2, "0") + "`).",
            activeLine: 6,
            vars: { flag, zeroCol0: Boolean(flag & 1), zeroRow0: Boolean(flag & 2) },
            views: [
                {
                    type: "kv",
                    label: "Marker State",
                    items: [
                        { label: "Phase", value: "Check Borders" },
                        { label: "flag", value: flagLabel(), accent: true },
                    ],
                },
                makeMatrixView(cloneMatrix(matrix), borderStates),
            ],
        });

        const markedCells = [];
        for (let r = 1; r < m; r += 1) {
            for (let c = 1; c < n; c += 1) {
                if (matrix[r][c] === 0) {
                    matrix[r][0] = 0;
                    matrix[0][c] = 0;
                    markedCells.push([r, c]);
                }
            }
        }

        const markStates = makeStates(m, n);
        for (const [r, c] of markedCells) {
            markStates[r][c] = "active";
            markStates[r][0] = "highlight";
            markStates[0][c] = "highlight";
        }

        steps.push({
            title: "Mark Inner Zeroes in Row `0` & Column `0`",
            note: markedCells.length
                ? "Found $" + markedCells.length + "$ inner zero(es); set `matrix[r][0] = 0` and `matrix[0][c] = 0` as markers."
                : "No inner zeroes found in rows `1..m-1`, columns `1..n-1`.",
            activeLine: 9,
            vars: { innerZeroes: markedCells.length, flag },
            views: [
                {
                    type: "kv",
                    label: "Marker State",
                    items: [
                        { label: "Phase", value: "Mark" },
                        { label: "Inner zeroes", value: markedCells.length },
                        { label: "flag", value: flagLabel() },
                    ],
                },
                makeMatrixView(cloneMatrix(matrix), markStates),
            ],
        });

        const rowZeroStates = makeStates(m, n);
        for (let r = 1; r < m; r += 1) {
            if (matrix[r][0] === 0) {
                rowZeroStates[r][0] = "highlight";
                for (let c = 1; c < n; c += 1) {
                    matrix[r][c] = 0;
                    rowZeroStates[r][c] = "removed";
                }
            }
        }

        steps.push({
            title: "Zero Out Marked Inner Rows",
            note: "For each row `r >= 1` with `matrix[r][0] == 0`, set all inner cells `matrix[r][1..n-1] = 0`.",
            activeLine: 12,
            vars: { flag },
            views: [
                {
                    type: "kv",
                    label: "Marker State",
                    items: [
                        { label: "Phase", value: "Zero Marked Rows" },
                        { label: "flag", value: flagLabel() },
                    ],
                },
                makeMatrixView(cloneMatrix(matrix), rowZeroStates),
            ],
        });

        const colZeroStates = makeStates(m, n);
        for (let c = 1; c < n; c += 1) {
            if (matrix[0][c] === 0) {
                colZeroStates[0][c] = "highlight";
                for (let r = 1; r < m; r += 1) {
                    matrix[r][c] = 0;
                    colZeroStates[r][c] = "removed";
                }
            }
        }

        steps.push({
            title: "Zero Out Marked Inner Columns",
            note: "For each column `c >= 1` with `matrix[0][c] == 0`, set all inner cells `matrix[1..m-1][c] = 0`.",
            activeLine: 15,
            vars: { flag },
            views: [
                {
                    type: "kv",
                    label: "Marker State",
                    items: [
                        { label: "Phase", value: "Zero Marked Columns" },
                        { label: "flag", value: flagLabel() },
                    ],
                },
                makeMatrixView(cloneMatrix(matrix), colZeroStates),
            ],
        });

        const finalStates = makeStates(m, n);
        if (flag & 1) {
            for (let r = 0; r < m; r += 1) {
                matrix[r][0] = 0;
                finalStates[r][0] = "removed";
            }
        }
        if (flag & 2) {
            for (let c = 0; c < n; c += 1) {
                matrix[0][c] = 0;
                finalStates[0][c] = "removed";
            }
        }
        for (let r = 0; r < m; r += 1) {
            for (let c = 0; c < n; c += 1) {
                if (matrix[r][c] === 0 && finalStates[r][c] === "default") finalStates[r][c] = "found";
            }
        }

        steps.push({
            title: "Apply `flag` to First Column & First Row — Done",
            note: "Cleared first column (`flag & 1` = `" + (flag & 1) + "`) and first row (`flag & 2` = `" + (flag & 2 ? 1 : 0) + "`). Matrix updated in place.",
            activeLine: flag & 2 ? 17 : 16,
            vars: { flag, done: true },
            views: [
                {
                    type: "kv",
                    label: "Marker State",
                    items: [
                        { label: "Phase", value: "Solved" },
                        { label: "flag", value: flagLabel(), accent: true },
                    ],
                },
                makeMatrixView(cloneMatrix(matrix), finalStates),
            ],
        });

        return steps;
    },
};
