const DIR_NAMES = ["Right (0, 1)", "Down (1, 0)", "Left (0, -1)", "Up (-1, 0)"];
const DIRS = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
];

export default {
    id: 59,
    title: "59. Spiral Matrix II — Clockwise Fill",
    subtitle:
        "Writes `num = 1..n²` into an $n \\times n$ `result` grid, turning clockwise with `dir[dirIdx]` and incrementing `layer` at each left wall.",
    presets: [
        { name: "n = 3", input: { n: 3 } },
        { name: "n = 4", input: { n: 4 } },
        { name: "n = 1", input: { n: 1 } },
        { name: "n = 5", input: { n: 5 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (matrix size, 1–7)",
            type: "number",
            placeholder: "3",
            min: 1,
            max: 7,
        },
    ],
    code: [
        "int total = n * n;",
        "int dir[4][2] = {{0, 1}, {1, 0}, {0, -1}, {-1, 0}};",
        "int dirIdx = 0, num = 1, r = 0, c = 0, layer = 0;",
        "while (num <= total) {",
        "    result[r][c] = num++;",
        "    switch (dirIdx) {",
        "        case 0: if (c == n - 1 - layer) dirIdx = 1; break;",
        "        case 1: if (r == n - 1 - layer) dirIdx = 2; break;",
        "        case 2: if (c == layer) { ++layer; dirIdx = 3; } break;",
        "        case 3: if (r == layer) dirIdx = 0; break;",
        "    }",
        "    r += dir[dirIdx][0];",
        "    c += dir[dirIdx][1];",
        "}",
        "return result;",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 7) {
            throw new Error("n must be an integer between 1 and 7.");
        }

        const total = n * n;
        const hdrs = Array.from({ length: n }, (_, i) => String(i));
        const grid = Array.from({ length: n }, () => Array(n).fill(0));
        const steps = [];

        const makeSnapshot = (curR, curC) => ({
            rows: grid.map((row) => row.map((v) => (v === 0 ? "·" : v))),
            states: grid.map((row, ri) =>
                row.map((v, ci) => {
                    if (ri === curR && ci === curC) return "active";
                    if (v > 0) return "found";
                    return "muted";
                }),
            ),
        });

        let dirIdx = 0;
        let num = 1;
        let r = 0;
        let c = 0;
        let layer = 0;

        const initSnap = makeSnapshot(0, 0);
        steps.push({
            title: `Initialize ${n}×${n} zeroed grid (total = ${total})`,
            note: "Start at `(0, 0)` moving right with `num = 1` and `layer = 0`.",
            activeLine: 2,
            vars: { n, total, dirIdx, num, r, c, layer },
            views: [
                {
                    type: "kv",
                    label: "Fill State",
                    items: [
                        { label: "Next num", value: 1, accent: true },
                        { label: "Direction", value: DIR_NAMES[dirIdx] },
                        { label: "layer", value: layer },
                        { label: "Position", value: "(0, 0)" },
                    ],
                },
                {
                    type: "grid",
                    label: "result",
                    colHeaders: hdrs,
                    rowHeaders: hdrs,
                    rows: initSnap.rows,
                    states: initSnap.states,
                },
            ],
        });

        while (num <= total) {
            grid[r][c] = num;
            const placedR = r;
            const placedC = c;
            const placedVal = num;
            num += 1;

            const prevDir = dirIdx;
            let activeLine = 4;
            switch (dirIdx) {
                case 0:
                    if (c === n - 1 - layer) {
                        dirIdx = 1;
                        activeLine = 6;
                    }
                    break;
                case 1:
                    if (r === n - 1 - layer) {
                        dirIdx = 2;
                        activeLine = 7;
                    }
                    break;
                case 2:
                    if (c === layer) {
                        layer += 1;
                        dirIdx = 3;
                        activeLine = 8;
                    }
                    break;
                case 3:
                    if (r === layer) {
                        dirIdx = 0;
                        activeLine = 9;
                    }
                    break;
                default:
                    break;
            }

            const turned = prevDir !== dirIdx;
            const snap = makeSnapshot(placedR, placedC);
            steps.push({
                title: `Write result[${placedR}][${placedC}] = ${placedVal}${turned ? ` → turn ${DIR_NAMES[dirIdx].split(" ")[0]}` : ""}`,
                note: turned
                    ? `Placed \`${placedVal}\` at \`(${placedR}, ${placedC})\`, hit boundary, turned \`${DIR_NAMES[dirIdx]}\` (now \`layer = ${layer}\`).`
                    : `Placed \`${placedVal}\` at \`(${placedR}, ${placedC})\` and keep moving \`${DIR_NAMES[dirIdx]}\`.`,
                activeLine,
                vars: { placed: `(${placedR}, ${placedC})`, num: placedVal, dirIdx, layer },
                views: [
                    {
                        type: "kv",
                        label: "Fill State",
                        items: [
                            { label: "Wrote", value: placedVal, accent: true },
                            { label: "Cell", value: `(${placedR}, ${placedC})` },
                            { label: "Direction", value: DIR_NAMES[dirIdx] },
                            { label: "layer", value: layer },
                        ],
                    },
                    {
                        type: "grid",
                        label: "result",
                        colHeaders: hdrs,
                        rowHeaders: hdrs,
                        rows: snap.rows,
                        states: snap.states,
                    },
                ],
            });

            r += DIRS[dirIdx][0];
            c += DIRS[dirIdx][1];
        }

        const finalSnap = makeSnapshot(-1, -1);
        steps.push({
            title: `Complete — filled 1 through ${total}`,
            note: `Returned ${n}×${n} matrix in spiral order.`,
            activeLine: 14,
            vars: { n, total },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Size", value: `${n}×${n}` },
                        { label: "Values Written", value: total, accent: true },
                    ],
                },
                {
                    type: "grid",
                    label: "result",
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
