function parseMatrix(text) {
    if (typeof text !== "string" || text.trim().length === 0) {
        throw new Error("matrix must be provided as semicolon-separated rows of integers.");
    }
    const rawRows = text
        .split(/[;\n|]+/)
        .map((r) => r.trim())
        .filter((r) => r.length > 0);
    const matrix = rawRows.map((rowStr, ri) => {
        const vals = rowStr
            .split(/[\s,]+/)
            .filter((s) => s.length > 0)
            .map((s) => Number(s));
        if (vals.length === 0 || vals.some((v) => !Number.isInteger(v))) {
            throw new Error(`Row ${ri} must contain only integers.`);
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
    let prev = -Infinity;
    for (let r = 0; r < matrix.length; r += 1) {
        for (let c = 0; c < cols; c += 1) {
            if (matrix[r][c] < prev) {
                throw new Error("matrix must be sorted in row-major order.");
            }
            prev = matrix[r][c];
        }
    }
    return matrix;
}

function makeGrid(matrix, states) {
    return {
        type: "grid",
        label: "matrix",
        colHeaders: matrix[0].map((_, c) => `c${c}`),
        rowHeaders: matrix.map((_, r) => `r${r}`),
        rows: matrix.map((r) => r.map((v) => String(v))),
        states,
    };
}

export default {
    id: 74,
    title: "74. Search a 2D Matrix — Two-Phase Binary Search",
    subtitle:
        "Binary searches rows `[top, bottom]` by endpoints, then binary searches `[left, right]` in `midRow` in $O(\\log m + \\log n)$.",
    presets: [
        { name: "Found (target = 3)", input: { matrix: "1,3,5,7; 10,11,16,20; 23,30,34,60", target: 3 } },
        { name: "Not Found (target = 13)", input: { matrix: "1,3,5,7; 10,11,16,20; 23,30,34,60", target: 13 } },
        { name: "Last Cell (target = 60)", input: { matrix: "1,3,5,7; 10,11,16,20; 23,30,34,60", target: 60 } },
        { name: "Below Min (target = 0)", input: { matrix: "1,3,5,7; 10,11,16,20; 23,30,34,60", target: 0 } },
    ],
    fields: [
        {
            key: "matrix",
            label: "matrix (sorted, rows separated by ';')",
            type: "text",
            placeholder: "1,3,5,7; 10,11,16,20; 23,30,34,60",
        },
        {
            key: "target",
            label: "target",
            type: "number",
            placeholder: "3",
        },
    ],
    code: [
        "int m = matrix.size(), n = matrix[0].size();",
        "int lastCol = n - 1;",
        "int top = 0, bottom = m - 1, midRow = 0;",
        "while (top <= bottom) {",
        "    midRow = (bottom - top) / 2 + top;",
        "    if (matrix[midRow][0] > target)",
        "        bottom = midRow - 1;",
        "    else if (matrix[midRow][lastCol] < target)",
        "        top = midRow + 1;",
        "    else",
        "        break;",
        "}",
        "if (top > bottom) return false;",
        "int left = 0, right = lastCol, midCol = 0;",
        "while (left <= right) {",
        "    midCol = (right - left) / 2 + left;",
        "    if (matrix[midRow][midCol] < target)",
        "        left = midCol + 1;",
        "    else if (matrix[midRow][midCol] > target)",
        "        right = midCol - 1;",
        "    else",
        "        return true;",
        "}",
        "return false;",
    ],
    trace(input) {
        const matrix = parseMatrix(input?.matrix);
        const target = input?.target;
        if (!Number.isInteger(target)) {
            throw new Error("target must be an integer.");
        }

        const m = matrix.length;
        const n = matrix[0].length;
        const lastCol = n - 1;
        let top = 0;
        let bottom = m - 1;
        let midRow = 0;
        const steps = [];

        steps.push({
            title: "Start Phase 1: Row Binary Search",
            note: "Search rows `[0, " + bottom + "]` for a row whose range `[matrix[midRow][0], matrix[midRow][" + lastCol + "]]` contains $" + target + "$.",
            activeLine: 2,
            vars: { target, top, bottom, lastCol },
            views: [
                {
                    type: "kv",
                    label: "Search State",
                    items: [
                        { label: "Phase", value: "Row Search" },
                        { label: "target", value: target },
                        { label: "top .. bottom", value: `${top} .. ${bottom}` },
                    ],
                },
                makeGrid(matrix, Array.from({ length: m }, () => Array(n).fill("default"))),
            ],
        });

        while (top <= bottom) {
            midRow = Math.trunc((bottom - top) / 2) + top;
            const lo = matrix[midRow][0];
            const hi = matrix[midRow][lastCol];
            const states = matrix.map((_, r) =>
                Array.from({ length: n }, () => {
                    if (r < top || r > bottom) return "muted";
                    if (r === midRow) return lo <= target && target <= hi ? "highlight" : "active";
                    return "default";
                })
            );

            if (lo > target) {
                steps.push({
                    title: `Row \`midRow = ${midRow}\` Too High (\`${lo} > ${target}\`)`,
                    note: "First element `" + lo + "` exceeds `" + target + "`, so move `bottom = " + (midRow - 1) + "`.",
                    activeLine: 6,
                    vars: { top, bottom, midRow, lo, hi, target },
                    views: [
                        {
                            type: "kv",
                            label: "Search State",
                            items: [
                                { label: "Phase", value: "Row Search" },
                                { label: "midRow", value: midRow },
                                { label: "Row Range", value: `[${lo}, ${hi}]` },
                                { label: "Next", value: `bottom = ${midRow - 1}`, accent: true },
                            ],
                        },
                        makeGrid(matrix, states),
                    ],
                });
                bottom = midRow - 1;
            } else if (hi < target) {
                steps.push({
                    title: `Row \`midRow = ${midRow}\` Too Low (\`${hi} < ${target}\`)`,
                    note: "Last element `" + hi + "` is below `" + target + "`, so move `top = " + (midRow + 1) + "`.",
                    activeLine: 8,
                    vars: { top, bottom, midRow, lo, hi, target },
                    views: [
                        {
                            type: "kv",
                            label: "Search State",
                            items: [
                                { label: "Phase", value: "Row Search" },
                                { label: "midRow", value: midRow },
                                { label: "Row Range", value: `[${lo}, ${hi}]` },
                                { label: "Next", value: `top = ${midRow + 1}`, accent: true },
                            ],
                        },
                        makeGrid(matrix, states),
                    ],
                });
                top = midRow + 1;
            } else {
                steps.push({
                    title: `Candidate Row Found: \`midRow = ${midRow}\``,
                    note: "`" + target + "` lies inside `[" + lo + ", " + hi + "]`. Break out of Phase 1 and search inside row `" + midRow + "`.",
                    activeLine: 10,
                    vars: { top, bottom, midRow, lo, hi, target },
                    views: [
                        {
                            type: "kv",
                            label: "Search State",
                            items: [
                                { label: "Phase", value: "Row Found" },
                                { label: "midRow", value: midRow, accent: true },
                                { label: "Row Range", value: `[${lo}, ${hi}]` },
                            ],
                        },
                        makeGrid(matrix, states),
                    ],
                });
                break;
            }
        }

        if (top > bottom) {
            steps.push({
                title: "Return `false` — No Candidate Row",
                note: "`top` ($" + top + "$) exceeded `bottom` ($" + bottom + "$), so $" + target + "$ cannot exist in `matrix`.",
                activeLine: 12,
                vars: { top, bottom, target, result: false },
                views: [
                    {
                        type: "kv",
                        label: "Result",
                        items: [
                            { label: "Phase", value: "Finished" },
                            { label: "target", value: target },
                            { label: "Result", value: "false", accent: true },
                        ],
                    },
                    makeGrid(matrix, Array.from({ length: m }, () => Array(n).fill("muted"))),
                ],
            });
            return steps;
        }

        let left = 0;
        let right = lastCol;
        let midCol = 0;

        while (left <= right) {
            midCol = Math.trunc((right - left) / 2) + left;
            const val = matrix[midRow][midCol];
            const states = matrix.map((_, r) =>
                Array.from({ length: n }, (__, c) => {
                    if (r !== midRow) return "muted";
                    if (c < left || c > right) return "muted";
                    if (c === midCol) return val === target ? "found" : "active";
                    return "highlight";
                })
            );

            if (val < target) {
                steps.push({
                    title: `Check \`matrix[${midRow}][${midCol}] = ${val}\` (< ${target})`,
                    note: "Move right half: `left = " + (midCol + 1) + "`.",
                    activeLine: 17,
                    vars: { midRow, left, right, midCol, val, target },
                    views: [
                        {
                            type: "kv",
                            label: "Search State",
                            items: [
                                { label: "Phase", value: "Column Search" },
                                { label: "left .. right", value: `${left} .. ${right}` },
                                { label: "midCol", value: midCol },
                                { label: "val vs target", value: `${val} < ${target}`, accent: true },
                            ],
                        },
                        makeGrid(matrix, states),
                    ],
                });
                left = midCol + 1;
            } else if (val > target) {
                steps.push({
                    title: `Check \`matrix[${midRow}][${midCol}] = ${val}\` (> ${target})`,
                    note: "Move left half: `right = " + (midCol - 1) + "`.",
                    activeLine: 19,
                    vars: { midRow, left, right, midCol, val, target },
                    views: [
                        {
                            type: "kv",
                            label: "Search State",
                            items: [
                                { label: "Phase", value: "Column Search" },
                                { label: "left .. right", value: `${left} .. ${right}` },
                                { label: "midCol", value: midCol },
                                { label: "val vs target", value: `${val} > ${target}`, accent: true },
                            ],
                        },
                        makeGrid(matrix, states),
                    ],
                });
                right = midCol - 1;
            } else {
                steps.push({
                    title: `Found \`${target}\` at \`(${midRow}, ${midCol})\` — Return \`true\``,
                    note: "`matrix[" + midRow + "][" + midCol + "] == " + target + "` matches.",
                    activeLine: 21,
                    vars: { midRow, midCol, target, result: true },
                    views: [
                        {
                            type: "kv",
                            label: "Result",
                            items: [
                                { label: "Phase", value: "Solved" },
                                { label: "Position", value: `(${midRow}, ${midCol})` },
                                { label: "Result", value: "true", accent: true },
                            ],
                        },
                        makeGrid(matrix, states),
                    ],
                });
                return steps;
            }
        }

        steps.push({
            title: "Return `false` — Not in Candidate Row",
            note: "`left` ($" + left + "$) exceeded `right` ($" + right + "$) inside row `" + midRow + "`, so `" + target + "` is absent.",
            activeLine: 23,
            vars: { midRow, left, right, target, result: false },
            views: [
                {
                    type: "kv",
                    label: "Result",
                    items: [
                        { label: "Phase", value: "Finished" },
                        { label: "Searched Row", value: midRow },
                        { label: "Result", value: "false", accent: true },
                    ],
                },
                makeGrid(matrix, Array.from({ length: m }, () => Array(n).fill("muted"))),
            ],
        });

        return steps;
    },
};
