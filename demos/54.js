const DIR_NAMES = ["Right (0, 1)", "Down (1, 0)", "Left (0, -1)", "Up (-1, 0)"];
const DIRS = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
];

function parseMatrix(raw) {
    if (typeof raw !== "string" || raw.trim().length === 0) {
        throw new Error("matrix must be a non-empty semicolon-separated list of rows (e.g. 1,2,3;4,5,6).");
    }
    const rowStrs = raw
        .split(";")
        .map((r) => r.trim())
        .filter((r) => r.length > 0);
    if (rowStrs.length === 0 || rowStrs.length > 8) {
        throw new Error("matrix must have between 1 and 8 rows.");
    }
    const matrix = rowStrs.map((rowStr, ri) => {
        const vals = rowStr
            .split(",")
            .map((x) => x.trim())
            .filter((x) => x.length > 0)
            .map((x) => Number(x));
        if (vals.length === 0 || vals.length > 8) {
            throw new Error(`Row ${ri} must have between 1 and 8 integers.`);
        }
        if (!vals.every((v) => Number.isInteger(v))) {
            throw new Error(`Row ${ri} must contain only integers.`);
        }
        return vals;
    });
    const colCount = matrix[0].length;
    if (!matrix.every((r) => r.length === colCount)) {
        throw new Error("All rows in matrix must have the same number of columns.");
    }
    return matrix;
}

export default {
    id: 54,
    title: "54. Spiral Matrix — Layer-Shrinking Simulation",
    subtitle:
        "Walks clockwise using `dir[dirIdx]` and increments `layer` on each left-wall turn to peel the $m \\times n$ `matrix` into `result`.",
    presets: [
        { name: "3×3 Matrix", input: { matrix: "1,2,3; 4,5,6; 7,8,9" } },
        { name: "3×4 Matrix", input: { matrix: "1,2,3,4; 5,6,7,8; 9,10,11,12" } },
        { name: "Single Row 1×4", input: { matrix: "10,20,30,40" } },
        { name: "Single Col 4×1", input: { matrix: "1; 2; 3; 4" } },
    ],
    fields: [
        {
            key: "matrix",
            label: "matrix (rows separated by ';', values by ',')",
            type: "text",
            placeholder: "1,2,3; 4,5,6; 7,8,9",
        },
    ],
    code: [
        "int rowCount = matrixSize, colCount = matrixColSize[0];",
        "int total = rowCount * colCount;",
        "int dir[4][2] = {{0, 1}, {1, 0}, {0, -1}, {-1, 0}};",
        "int dirIdx = 0, idx = 1, r = 0, c = 0, layer = 0;",
        "result[0] = matrix[0][0];",
        "while (idx < total) {",
        "    switch (dirIdx) {",
        "        case 0: if (c == colCount - 1 - layer) dirIdx = 1; break;",
        "        case 1: if (r == rowCount - 1 - layer) dirIdx = 2; break;",
        "        case 2: if (c == layer) { ++layer; dirIdx = 3; } break;",
        "        case 3: if (r == layer) dirIdx = 0; break;",
        "    }",
        "    r += dir[dirIdx][0];",
        "    c += dir[dirIdx][1];",
        "    result[idx++] = matrix[r][c];",
        "}",
    ],
    trace(input) {
        const matrix = parseMatrix(input?.matrix);
        const rowCount = matrix.length;
        const colCount = matrix[0].length;
        const total = rowCount * colCount;
        const colHdrs = Array.from({ length: colCount }, (_, i) => String(i));
        const rowHdrs = Array.from({ length: rowCount }, (_, i) => String(i));

        const visited = Array.from({ length: rowCount }, () => Array(colCount).fill(false));
        const result = [];
        const steps = [];

        const makeGridStates = (curR, curC) =>
            matrix.map((row, ri) =>
                row.map((_, ci) => {
                    if (ri === curR && ci === curC) return "active";
                    if (visited[ri][ci]) return "found";
                    return "default";
                }),
            );

        let dirIdx = 0;
        let idx = 1;
        let r = 0;
        let c = 0;
        let layer = 0;

        visited[0][0] = true;
        result.push(matrix[0][0]);

        steps.push({
            title: `Seed result[0] = matrix[0][0] = ${matrix[0][0]}`,
            note: `Start at \`(0, 0)\` moving \`${DIR_NAMES[dirIdx]}\` with \`layer = 0\`.`,
            activeLine: 4,
            vars: { dirIdx, r, c, layer, idx },
            views: [
                {
                    type: "kv",
                    label: "Traversal State",
                    items: [
                        { label: "Direction", value: DIR_NAMES[dirIdx] },
                        { label: "(r, c)", value: `(${r}, ${c})` },
                        { label: "layer", value: layer },
                        { label: "Collected", value: `${result.length} / ${total}`, accent: true },
                    ],
                },
                {
                    type: "grid",
                    label: "matrix",
                    colHeaders: colHdrs,
                    rowHeaders: rowHdrs,
                    rows: matrix,
                    states: makeGridStates(r, c),
                },
                {
                    type: "array",
                    label: "result",
                    items: result.map((v, i) => ({ value: v, state: i === result.length - 1 ? "active" : "found" })),
                },
            ],
        });

        while (idx < total) {
            const prevDir = dirIdx;
            let turnLine = 12;
            switch (dirIdx) {
                case 0:
                    if (c === colCount - 1 - layer) {
                        dirIdx = 1;
                        turnLine = 7;
                    }
                    break;
                case 1:
                    if (r === rowCount - 1 - layer) {
                        dirIdx = 2;
                        turnLine = 8;
                    }
                    break;
                case 2:
                    if (c === layer) {
                        layer += 1;
                        dirIdx = 3;
                        turnLine = 9;
                    }
                    break;
                case 3:
                    if (r === layer) {
                        dirIdx = 0;
                        turnLine = 10;
                    }
                    break;
                default:
                    break;
            }

            r += DIRS[dirIdx][0];
            c += DIRS[dirIdx][1];
            visited[r][c] = true;
            result.push(matrix[r][c]);
            const turned = prevDir !== dirIdx;

            steps.push({
                title: turned
                    ? `Turn ${DIR_NAMES[dirIdx]} → read matrix[${r}][${c}] = ${matrix[r][c]}`
                    : `Step ${DIR_NAMES[dirIdx]} → read matrix[${r}][${c}] = ${matrix[r][c]}`,
                note: turned
                    ? `Hit layer wall; switched direction to \`${DIR_NAMES[dirIdx]}\` (now \`layer = ${layer}\`), then appended \`${matrix[r][c]}\`.`
                    : `Stepped to \`(${r}, ${c})\` and appended \`${matrix[r][c]}\` to \`result[${idx}]\`.`,
                activeLine: turned ? turnLine : 14,
                vars: { dirIdx, r, c, layer, idx, val: matrix[r][c] },
                views: [
                    {
                        type: "kv",
                        label: "Traversal State",
                        items: [
                            { label: "Direction", value: DIR_NAMES[dirIdx] },
                            { label: "(r, c)", value: `(${r}, ${c})` },
                            { label: "layer", value: layer },
                            { label: "Collected", value: `${result.length} / ${total}`, accent: true },
                        ],
                    },
                    {
                        type: "grid",
                        label: "matrix",
                        colHeaders: colHdrs,
                        rowHeaders: rowHdrs,
                        rows: matrix,
                        states: makeGridStates(r, c),
                    },
                    {
                        type: "array",
                        label: "result",
                        items: result.map((v, i) => ({ value: v, state: i === result.length - 1 ? "active" : "found" })),
                    },
                ],
            });

            idx += 1;
        }

        steps.push({
            title: `Complete — Collected all ${total} elements`,
            note: `Spiral traversal finished: \`[${result.join(", ")}]\`.`,
            activeLine: 5,
            vars: { total, result: `[${result.join(", ")}]` },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Dimensions", value: `${rowCount}×${colCount}` },
                        { label: "Elements", value: total, accent: true },
                    ],
                },
                {
                    type: "grid",
                    label: "matrix (all visited)",
                    colHeaders: colHdrs,
                    rowHeaders: rowHdrs,
                    rows: matrix,
                    states: makeGridStates(-1, -1),
                },
                {
                    type: "array",
                    label: "result",
                    items: result.map((v) => ({ value: v, state: "found" })),
                },
            ],
        });

        return steps;
    },
};
