function computeZigzagPositions(n, numRows) {
    const coords = [];
    let i = 0;
    let col = 0;
    while (i < n) {
        for (let r = 0; r < numRows && i < n; r += 1) {
            coords.push({ r, c: col });
            i += 1;
        }
        for (let r = numRows - 2; r >= 1 && i < n; r -= 1) {
            col += 1;
            coords.push({ r, c: col });
            i += 1;
        }
        col += 1;
    }
    const totalCols = Math.max(1, coords.reduce((acc, p) => Math.max(acc, p.c + 1), 0));
    return { coords, totalCols };
}

function buildZigzagGrid(chars, coords, totalCols, numRows, filledCount, activePos = null, finalMode = false) {
    const rows = Array.from({ length: numRows }, () => Array(totalCols).fill(""));
    const states = Array.from({ length: numRows }, () => Array(totalCols).fill("muted"));

    for (let k = 0; k < filledCount; k += 1) {
        const { r, c } = coords[k];
        rows[r][c] = chars[k];
        if (finalMode) {
            states[r][c] = "found";
        } else if (activePos && activePos.r === r && activePos.c === c) {
            states[r][c] = "active";
        } else {
            states[r][c] = "default";
        }
    }
    return { rows, states };
}

function buildRowMap(rowStrings, activeIdx = -1, finalMode = false) {
    return rowStrings.map((val, r) => ({
        key: `rows[${r}]`,
        value: `"${val}"`,
        state: finalMode ? "found" : r === activeIdx ? "active" : "default",
    }));
}

export default {
    id: 6,
    title: "6. Zigzag Conversion — Row Buffer Placement",
    subtitle:
        "Alternates downward (`rowIdx: 0` $\\to$ `numRows - 1`) and upward diagonal (`numRows - 2` $\\to$ `1`) passes, then joins `rows` into `result`.",
    presets: [
        { name: "Example 1", input: { s: "PAYPALISHIRING", numRows: 3 } },
        { name: "4 Rows", input: { s: "PAYPALISHIRING", numRows: 4 } },
        { name: "Single Row", input: { s: "AB", numRows: 1 } },
    ],
    fields: [
        { key: "s", label: "s (string)", type: "text", placeholder: "PAYPALISHIRING" },
        { key: "numRows", label: "numRows (1–8)", type: "number", min: 1, max: 8, placeholder: "3" },
    ],
    code: [
        "vector<string> rows(numRows, \"\");",
        "int i = 0, rowIdx = 0;",
        "while (i < s.size()) {",
        "    rowIdx = 0;",
        "    while (rowIdx < numRows && i < s.size())",
        "        rows[rowIdx++] += s[i++];",
        "    rowIdx = numRows - 2;",
        "    while (rowIdx >= 1 && i < s.size())",
        "        rows[rowIdx--] += s[i++];",
        "}",
        "string result = \"\";",
        "for (string &rowStr : rows) result += rowStr;",
        "return result;",
    ],
    trace(input) {
        const s = input?.s;
        const numRows = input?.numRows;
        if (typeof s !== "string" || s.length === 0) {
            throw new Error("s must be a non-empty string.");
        }
        if (s.length > 30) {
            throw new Error("Please enter at most 30 characters for s.");
        }
        if (!Number.isInteger(numRows) || numRows < 1 || numRows > 8) {
            throw new Error("numRows must be an integer between 1 and 8.");
        }

        const chars = [...s];
        const { coords, totalCols } = computeZigzagPositions(chars.length, numRows);
        const rowStrings = Array(numRows).fill("");
        const rowHeaders = Array.from({ length: numRows }, (_, r) => `r${r}`);
        const steps = [];

        const initGrid = buildZigzagGrid(chars, coords, totalCols, numRows, 0);
        steps.push({
            title: "Initialize `rows` with `" + numRows + "` empty strings",
            note: "Allocate `vector<string> rows(" + numRows + ", \"\")` and start at `i = 0`.",
            activeLine: 0,
            vars: { i: 0, numRows },
            views: [
                {
                    type: "kv",
                    label: "State",
                    items: [
                        { label: "Direction", value: "Init" },
                        { label: "i", value: 0 },
                        { label: "numRows", value: numRows },
                    ],
                },
                { type: "grid", label: "Zigzag Grid", rowHeaders, rows: initGrid.rows, states: initGrid.states },
                { type: "map", label: "Row Buffers (rows)", entries: buildRowMap(rowStrings) },
            ],
        });

        let i = 0;
        while (i < chars.length) {
            let rowIdx = 0;
            while (rowIdx < numRows && i < chars.length) {
                const ch = chars[i];
                const curRow = rowIdx;
                const curI = i;
                rowStrings[curRow] += ch;
                rowIdx += 1;
                i += 1;
                const pos = coords[curI];
                const g = buildZigzagGrid(chars, coords, totalCols, numRows, i, pos);

                steps.push({
                    title: "Downward — Append `s[" + curI + "] = '" + ch + "'` to `rows[" + curRow + "]`",
                    note: "Vertical downward sweep places `'" + ch + "'` at row $" + curRow + "$, column $" + pos.c + "$.",
                    activeLine: 5,
                    vars: { i: curI, rowIdx: curRow, char: ch },
                    views: [
                        {
                            type: "kv",
                            label: "State",
                            items: [
                                { label: "Direction", value: "Down ↓" },
                                { label: "i", value: curI },
                                { label: "rowIdx", value: curRow, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "Input s",
                            items: chars.map((c, k) => ({
                                value: c,
                                state: k === curI ? "active" : k < curI ? "muted" : "default",
                            })),
                            pointers: [{ index: curI, name: "i", position: "top" }],
                        },
                        { type: "grid", label: "Zigzag Grid", rowHeaders, rows: g.rows, states: g.states },
                        { type: "map", label: "Row Buffers (rows)", entries: buildRowMap(rowStrings, curRow) },
                    ],
                });
            }

            rowIdx = numRows - 2;
            while (rowIdx >= 1 && i < chars.length) {
                const ch = chars[i];
                const curRow = rowIdx;
                const curI = i;
                rowStrings[curRow] += ch;
                rowIdx -= 1;
                i += 1;
                const pos = coords[curI];
                const g = buildZigzagGrid(chars, coords, totalCols, numRows, i, pos);

                steps.push({
                    title: "Diagonal Up — Append `s[" + curI + "] = '" + ch + "'` to `rows[" + curRow + "]`",
                    note: "Diagonal upward sweep places `'" + ch + "'` at row $" + curRow + "$, column $" + pos.c + "$.",
                    activeLine: 8,
                    vars: { i: curI, rowIdx: curRow, char: ch },
                    views: [
                        {
                            type: "kv",
                            label: "State",
                            items: [
                                { label: "Direction", value: "Diagonal ↗" },
                                { label: "i", value: curI },
                                { label: "rowIdx", value: curRow, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "Input s",
                            items: chars.map((c, k) => ({
                                value: c,
                                state: k === curI ? "active" : k < curI ? "muted" : "default",
                            })),
                            pointers: [{ index: curI, name: "i", position: "top" }],
                        },
                        { type: "grid", label: "Zigzag Grid", rowHeaders, rows: g.rows, states: g.states },
                        { type: "map", label: "Row Buffers (rows)", entries: buildRowMap(rowStrings, curRow) },
                    ],
                });
            }
        }

        const result = rowStrings.join("");
        const finalGrid = buildZigzagGrid(chars, coords, totalCols, numRows, chars.length, null, true);
        steps.push({
            title: "Concatenate `rows[0.." + (numRows - 1) + "]` — Return `\"" + result + "\"`",
            note: "Join each `rowStr` in `rows` from top to bottom to produce `result = \"" + result + "\"`.",
            activeLine: 12,
            vars: { result },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Phase", value: "Concatenate" },
                        { label: "result", value: `"${result}"`, accent: true },
                    ],
                },
                { type: "grid", label: "Zigzag Grid", rowHeaders, rows: finalGrid.rows, states: finalGrid.states },
                { type: "map", label: "Row Buffers (rows)", entries: buildRowMap(rowStrings, -1, true) },
            ],
        });

        return steps;
    },
};
