export default {
    id: 85,
    title: "85. Maximal Rectangle",
    subtitle:
        "Sweeps columns left to right, accumulating horizontal runs of `'1'` into `heights[i]` and solving each column with a monotonic stack `st`.",
    presets: [
        { name: "Example 1", input: { matrix: "10100;10111;11111;10010" } },
        { name: "Single Zero", input: { matrix: "0" } },
        { name: "Single One", input: { matrix: "1" } },
        { name: "Full Block", input: { matrix: "111;111;111" } },
    ],
    fields: [
        { key: "matrix", label: "matrix (rows separated by ;, chars 0/1)", type: "text", placeholder: "10100;10111;11111;10010" },
    ],
    code: [
        "int maximalRectangle(vector<vector<char>>& matrix) {",
        "    int rows = matrix.size(), cols = matrix[0].size();",
        "    vector<int> heights(rows);",
        "    int maxArea = 0;",
        "    for (int j = 0; j < cols; ++j) {",
        "        stack<int> st;",
        "        for (int i = 0; i < rows; ++i) {",
        "            if (matrix[i][j] == '1') ++heights[i];",
        "            else heights[i] = 0;",
        "            while (st.size() && heights[i] < heights[st.top()]) {",
        "                int topIdx = st.top(); st.pop();",
        "                int area = heights[topIdx] * (st.size() ? i - st.top() - 1 : i);",
        "                maxArea = max(maxArea, area);",
        "            }",
        "            st.push(i);",
        "        }",
        "        while (st.size()) {",
        "            int topIdx = st.top(); st.pop();",
        "            int area = heights[topIdx] * (st.size() ? rows - st.top() - 1 : rows);",
        "            maxArea = max(maxArea, area);",
        "        }",
        "    }",
        "    return maxArea;",
        "}",
    ],
    trace(input) {
        const raw = typeof input?.matrix === "string" ? input.matrix.trim() : "";
        const rowStrings = raw.split(/[;\n]+/).map((r) => r.trim()).filter(Boolean);
        if (rowStrings.length < 1 || rowStrings.length > 8) {
            throw new Error("matrix must have between 1 and 8 rows separated by ';'.");
        }
        const cols = rowStrings[0].length;
        if (cols < 1 || cols > 8) {
            throw new Error("matrix must have between 1 and 8 columns.");
        }
        for (const row of rowStrings) {
            if (row.length !== cols || !/^[01]+$/.test(row)) {
                throw new Error("Every row must have the same length and contain only '0' and '1'.");
            }
        }

        const matrix = rowStrings.map((r) => r.split(""));
        const rows = matrix.length;
        const heights = new Array(rows).fill(0);
        let maxArea = 0;
        let bestRect = null;
        let bestHist = null;
        const steps = [];
        const MAX_TRACE_STEPS = 130;

        const buildGridView = (curCol = -1, curRow = -1, rect = null) => {
            const states = matrix.map((row, r) =>
                row.map((ch, c) => {
                    if (rect && r >= rect.r1 && r <= rect.r2 && c >= rect.c1 && c <= rect.c2) return "found";
                    if (r === curRow && c === curCol) return "active";
                    if (c === curCol) return ch === "1" ? "highlight" : "muted";
                    return ch === "1" ? "default" : "muted";
                })
            );
            return {
                type: "grid",
                label: "Binary matrix",
                colHeaders: Array.from({ length: cols }, (_, c) => `c${c}`),
                rowHeaders: Array.from({ length: rows }, (_, r) => `r${r}`),
                rows: matrix,
                states,
            };
        };

        const buildHeightsView = (curRow = -1, overlay = null, vals = heights, labelText = "heights (consecutive '1's ending at column j)") => ({
            type: "bars",
            label: labelText,
            maxValue: rows,
            items: vals.map((v, r) => ({
                value: v,
                label: `r${r}`,
                state: r === curRow ? "active" : v > 0 ? "highlight" : "muted",
            })),
            pointers: curRow >= 0 ? [{ index: curRow, name: "i", position: "top" }] : [],
            overlays: overlay ? [overlay] : [],
        });

        const buildStackView = (st) => ({
            type: "queue",
            label: "Column stack `st` (rowIdx:height)",
            frontLabel: "bottom",
            backLabel: "top",
            emptyText: "empty",
            items: st.map((idx, pos) => ({
                value: `${idx}:${heights[idx]}`,
                tag: pos === st.length - 1 ? "top" : undefined,
                state: pos === st.length - 1 ? "highlight" : "default",
            })),
        });

        const pushStep = (step) => {
            if (steps.length < MAX_TRACE_STEPS) steps.push(step);
        };

        for (let j = 0; j < cols; j += 1) {
            const st = [];
            for (let i = 0; i < rows; i += 1) {
                if (matrix[i][j] === "1") heights[i] += 1;
                else heights[i] = 0;

                while (st.length > 0 && heights[i] < heights[st[st.length - 1]]) {
                    const topIdx = st.pop();
                    const h = heights[topIdx];
                    const topRow = st.length > 0 ? st[st.length - 1] : -1;
                    const width = st.length > 0 ? i - topRow - 1 : i;
                    const area = h * width;
                    const rect = h > 0 ? { r1: topRow + 1, r2: i - 1, c1: j - h + 1, c2: j } : null;
                    const improved = area > maxArea;
                    if (improved) {
                        maxArea = area;
                        bestRect = rect;
                        bestHist = { from: topRow + 1, to: i - 1, height: h, width, area, col: j, snapshot: [...heights] };
                    }
                    const rectOverlay = h > 0 && width > 0 ? {
                        from: topRow + 1,
                        to: i - 1,
                        height: h,
                        mode: "rect",
                        state: improved ? "found" : "active",
                        label: `${h}×${width}=${area}`,
                    } : null;
                    pushStep({
                        title: `Col \`${j}\`, row \`${i}\`: pop \`topIdx = ${topIdx}\` -> area \`${area}\``,
                        note: `\`heights[${topIdx}] = ${h}\` across rows \`[${topRow + 1}, ${i - 1}]\` (span \`${width}\`). \`maxArea = ${maxArea}\`.`,
                        activeLine: 12,
                        vars: { j, i, topIdx, area, maxArea },
                        views: [
                            {
                                type: "kv",
                                label: "Pop Evaluation",
                                items: [
                                    { label: "col j / row i", value: `${j} / ${i}` },
                                    { label: "Run width", value: h },
                                    { label: "Row span", value: width },
                                    { label: "area", value: area },
                                    { label: "maxArea", value: maxArea, accent: true },
                                ],
                            },
                            buildGridView(j, i, rect),
                            buildHeightsView(i, rectOverlay),
                            buildStackView(st),
                        ],
                    });
                }

                st.push(i);
            }

            pushStep({
                title: `Updated \`heights\` after column \`${j}\``,
                note: `Flushing remaining stack entries using \`rows = ${rows}\` as the bottom boundary.`,
                activeLine: 16,
                vars: { j, stackSize: st.length, maxArea },
                views: [
                    {
                        type: "kv",
                        label: "Column Summary",
                        items: [
                            { label: "Column j", value: j },
                            { label: "Stack size", value: st.length },
                            { label: "maxArea", value: maxArea, accent: true },
                        ],
                    },
                    buildGridView(j, -1, bestRect),
                    buildHeightsView(-1),
                    buildStackView(st),
                ],
            });

            while (st.length > 0) {
                const topIdx = st.pop();
                const h = heights[topIdx];
                const topRow = st.length > 0 ? st[st.length - 1] : -1;
                const width = st.length > 0 ? rows - topRow - 1 : rows;
                const area = h * width;
                const rect = h > 0 ? { r1: topRow + 1, r2: rows - 1, c1: j - h + 1, c2: j } : null;
                const improved = area > maxArea;
                if (improved) {
                    maxArea = area;
                    bestRect = rect;
                    bestHist = { from: topRow + 1, to: rows - 1, height: h, width, area, col: j, snapshot: [...heights] };
                }
                const rectOverlay = h > 0 && width > 0 ? {
                    from: topRow + 1,
                    to: rows - 1,
                    height: h,
                    mode: "rect",
                    state: improved ? "found" : "active",
                    label: `${h}×${width}=${area}`,
                } : null;
                pushStep({
                    title: `Col \`${j}\` flush: pop \`topIdx = ${topIdx}\` -> area \`${area}\``,
                    note: `\`heights[${topIdx}] = ${h}\` across rows \`[${topRow + 1}, ${rows - 1}]\` (span \`${width}\`). \`maxArea = ${maxArea}\`.`,
                    activeLine: 19,
                    vars: { j, topIdx, area, maxArea },
                    views: [
                        {
                            type: "kv",
                            label: "Flush Evaluation",
                            items: [
                                { label: "Column j", value: j },
                                { label: "Run width", value: h },
                                { label: "Row span", value: width },
                                { label: "area", value: area },
                                { label: "maxArea", value: maxArea, accent: true },
                            ],
                        },
                        buildGridView(j, -1, rect),
                        buildHeightsView(topIdx, rectOverlay),
                        buildStackView(st),
                    ],
                });
            }
        }

        steps.push({
            title: `Return \`maxArea = ${maxArea}\``,
            note: bestRect
                ? `Best rectangle covers rows \`[${bestRect.r1}, ${bestRect.r2}]\` and columns \`[${bestRect.c1}, ${bestRect.c2}]\`.`
                : "No `'1'` cells exist in the matrix, so the maximal rectangle area is `0`.",
            activeLine: 22,
            vars: { maxArea },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Dimensions", value: `${rows} × ${cols}` },
                        { label: "maxArea", value: maxArea, accent: true },
                    ],
                },
                buildGridView(-1, -1, bestRect),
                bestHist
                    ? buildHeightsView(
                        -1,
                        {
                            from: bestHist.from,
                            to: bestHist.to,
                            height: bestHist.height,
                            mode: "rect",
                            state: "found",
                            label: `${bestHist.height}×${bestHist.width}=${bestHist.area}`,
                        },
                        bestHist.snapshot,
                        `heights at best column j = ${bestHist.col}`
                    )
                    : buildHeightsView(-1),
            ],
        });

        return steps;
    },
};
