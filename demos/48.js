function parseMatrix(raw) {
    const rowStrs = String(raw ?? "").trim().split("/").map((r) => r.trim()).filter(Boolean);
    if (rowStrs.length < 1 || rowStrs.length > 5) {
        throw new Error("matrix must be a square grid from 1x1 to 5x5 ('/'-separated rows).");
    }
    const n = rowStrs.length;
    const mat = rowStrs.map((rs, ri) => {
        const vals = rs.split(",").map((s) => s.trim()).filter(Boolean).map(Number);
        if (vals.length !== n || vals.some((v) => !Number.isInteger(v))) {
            throw new Error(`Row ${ri + 1} must contain exactly ${n} integers.`);
        }
        return vals;
    });
    return mat;
}

function gridView(label, mat, highlights = [], state = "active") {
    const n = mat.length;
    const states = Array.from({ length: n }, () => Array(n).fill("default"));
    for (const [r, c] of highlights) {
        states[r][c] = state;
    }
    const headers = Array.from({ length: n }, (_, i) => String(i));
    return { type: "grid", label, colHeaders: headers, rowHeaders: headers, rows: mat.map((r) => [...r]), states };
}

const approach1 = {
    name: "Approach 1: Concentric Layer 4-Way Cycle",
    subtitle:
        "Rotates each concentric ring clockwise using four-way swaps around `layer` with side length `size` and temporary `topVal`.",
    code: [
        "void rotateLayer(vector<vector<int>>& matrix, int layer, int size) {",
        "    int span = size - 1, topVal = 0;",
        "    for (int offset = 0; offset < span; ++offset) {",
        "        topVal = matrix[layer][layer + offset];",
        "        matrix[layer][layer + offset] = matrix[layer + span - offset][layer];",
        "        matrix[layer + span - offset][layer] = matrix[layer + span][layer + span - offset];",
        "        matrix[layer + span][layer + span - offset] = matrix[layer + offset][layer + span];",
        "        matrix[layer + offset][layer + span] = topVal;",
        "    }",
        "}",
        "void rotate(vector<vector<int>>& matrix) {",
        "    int size = matrix.size(), layer = 0;",
        "    while (size > 1) { rotateLayer(matrix, layer, size); ++layer; size -= 2; }",
        "}",
    ],
    trace(input) {
        const matrix = parseMatrix(input?.matrix);
        const steps = [];
        let size = matrix.length;
        let layer = 0;

        steps.push({
            title: `Start ${size}×${size} matrix rotation`,
            note: "Process outer rings inward (`size -= 2`) until `size <= 1`.",
            activeLine: 11,
            vars: { size, layer },
            views: [
                { type: "kv", label: "Ring State", items: [{ label: "size", value: size }, { label: "layer", value: 0 }] },
                gridView("Original Matrix", matrix),
            ],
        });

        while (size > 1) {
            const span = size - 1;
            for (let offset = 0; offset < span; offset += 1) {
                const p0 = [layer, layer + offset];
                const p1 = [layer + span - offset, layer];
                const p2 = [layer + span, layer + span - offset];
                const p3 = [layer + offset, layer + span];

                const topVal = matrix[p0[0]][p0[1]];
                matrix[p0[0]][p0[1]] = matrix[p1[0]][p1[1]];
                matrix[p1[0]][p1[1]] = matrix[p2[0]][p2[1]];
                matrix[p2[0]][p2[1]] = matrix[p3[0]][p3[1]];
                matrix[p3[0]][p3[1]] = topVal;

                steps.push({
                    title: `Ring \`layer = ${layer}\`, \`offset = ${offset}\`: rotate 4-cell cycle clockwise`,
                    note: `Cycled \`(${p0}) <- (${p1}) <- (${p2}) <- (${p3}) <- topVal (${topVal})\`.`,
                    activeLine: 7,
                    vars: { layer, size, offset, topVal },
                    views: [
                        {
                            type: "kv",
                            label: "4-Way Cycle",
                            items: [
                                { label: "layer", value: layer },
                                { label: "size", value: size },
                                { label: "offset", value: offset },
                                { label: "topVal", value: topVal, accent: true },
                            ],
                        },
                        gridView("Matrix (highlighted = rotated 4-cycle)", matrix, [p0, p1, p2, p3], "active"),
                    ],
                });
            }
            layer += 1;
            size -= 2;
        }

        steps.push({
            title: "Rotation complete (90° clockwise)",
            note: "All concentric layers rotated in-place in $O(1)$ space.",
            activeLine: 12,
            vars: { done: true },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Status", value: "Rotated 90°", accent: true }] },
                gridView(
                    "Rotated Matrix",
                    matrix,
                    Array.from({ length: matrix.length * matrix.length }, (_, k) => [Math.floor(k / matrix.length), k % matrix.length]),
                    "found"
                ),
            ],
        });

        return steps;
    },
};

const approach2 = {
    name: "Approach 2: Transpose + Row Reverse",
    subtitle:
        "Transposes the matrix across the main diagonal (`j > i`), then reverses every row left to right.",
    code: [
        "void rotate(vector<vector<int>>& matrix) {",
        "    int n = matrix.size();",
        "    for (int i = 0; i < n; ++i)",
        "        for (int j = i + 1; j < n; ++j)",
        "            swap(matrix[i][j], matrix[j][i]);",
        "    for (int i = 0; i < n; ++i)",
        "        reverse(begin(matrix[i]), end(matrix[i]));",
        "}",
    ],
    trace(input) {
        const matrix = parseMatrix(input?.matrix);
        const n = matrix.length;
        const steps = [];

        steps.push({
            title: `Start ${n}×${n} matrix (Transpose + Reverse)`,
            note: "Step 1 transposes across the diagonal; Step 2 reverses each row.",
            activeLine: 1,
            vars: { n },
            views: [
                { type: "kv", label: "Phase", items: [{ label: "Phase", value: "Initial" }, { label: "n", value: n }] },
                gridView("Original Matrix", matrix),
            ],
        });

        for (let i = 0; i < n; i += 1) {
            for (let j = i + 1; j < n; j += 1) {
                const a = matrix[i][j];
                const b = matrix[j][i];
                [matrix[i][j], matrix[j][i]] = [matrix[j][i], matrix[i][j]];
                steps.push({
                    title: `Transpose: swap \`(${i},${j}) = ${a}\` $\\leftrightarrow$ \`(${j},${i}) = ${b}\``,
                    note: "Reflect upper triangle across the main diagonal.",
                    activeLine: 4,
                    vars: { i, j },
                    views: [
                        { type: "kv", label: "Step 1: Transpose", items: [{ label: "Swapped", value: `(${i},${j}) ↔ (${j},${i})`, accent: true }] },
                        gridView("Matrix (transposing)", matrix, [[i, j], [j, i]], "highlight"),
                    ],
                });
            }
        }

        for (let i = 0; i < n; i += 1) {
            matrix[i].reverse();
            steps.push({
                title: `Reverse row \`${i}\` $\\to$ \`[${matrix[i].join(", ")}]\``,
                note: "Mirroring each transposed row completes the 90° clockwise rotation.",
                activeLine: 6,
                vars: { row: i },
                views: [
                    { type: "kv", label: "Step 2: Reverse Rows", items: [{ label: "Reversed Row", value: i, accent: true }] },
                    gridView(
                        "Matrix (reversing rows)",
                        matrix,
                        Array.from({ length: n }, (_, c) => [i, c]),
                        "active"
                    ),
                ],
            });
        }

        steps.push({
            title: "Rotation complete (90° clockwise)",
            note: "Transpose followed by row reversal rotated the matrix in-place.",
            activeLine: 7,
            vars: { done: true },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Status", value: "Rotated 90°", accent: true }] },
                gridView(
                    "Rotated Matrix",
                    matrix,
                    Array.from({ length: n * n }, (_, k) => [Math.floor(k / n), k % n]),
                    "found"
                ),
            ],
        });

        return steps;
    },
};

export default {
    id: 48,
    title: "48. Rotate Image",
    presets: [
        { name: "Example 1 (3×3)", input: { matrix: "1,2,3 / 4,5,6 / 7,8,9" } },
        { name: "Example 2 (4×4)", input: { matrix: "5,1,9,11 / 2,4,8,10 / 13,3,6,7 / 15,14,12,16" } },
        { name: "2×2", input: { matrix: "1,2 / 3,4" } },
        { name: "1×1", input: { matrix: "7" } },
    ],
    fields: [
        { key: "matrix", label: "matrix (rows separated by '/', values by ',')", type: "text", placeholder: "1,2,3 / 4,5,6 / 7,8,9" },
    ],
    approaches: [approach1, approach2],
};
