/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #304: Range Sum Query 2D - Immutable.
 * Grounded strictly in `0/304. Range Sum Query 2D - Immutable.md`:
 *   - prefixSum = vector<vector<int>>(rows + 1, vector<int>(cols + 1));
 *   - For r = 1..rows: rowSum = 0; for c = 1..cols: rowSum += matrix[r-1][c-1];
 *       prefixSum[r][c] = rowSum + prefixSum[r-1][c];
 *   - sumRegion(row1, col1, row2, col2): ++row2; ++col2;
 *       return prefixSum[row2][col2] - prefixSum[row1][col2] - prefixSum[row2][col1] + prefixSum[row1][col1];
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseIntMatrix(raw) {
    const text = String(raw ?? "").trim();
    if (!text) {
        throw new Error("matrix cannot be empty. Example: 3,0,1,4,2; 5,6,3,2,1; 1,2,0,1,5");
    }
    let grid;
    if (text.startsWith("[")) {
        try {
            grid = JSON.parse(text);
        } catch {
            throw new Error("Invalid JSON 2D array for matrix.");
        }
    } else {
        grid = text
            .split(/[;\n]+/)
            .map((r) => r.trim())
            .filter(Boolean)
            .map((r) => r.split(/[,\s]+/).filter(Boolean).map(Number));
    }
    if (!Array.isArray(grid) || grid.length === 0 || grid.length > 6) {
        throw new Error("matrix must have between 1 and 6 rows.");
    }
    const cols = Array.isArray(grid[0]) ? grid[0].length : 0;
    if (cols === 0 || cols > 6) {
        throw new Error("matrix must have between 1 and 6 columns.");
    }
    for (let r = 0; r < grid.length; r += 1) {
        if (!Array.isArray(grid[r]) || grid[r].length !== cols || !grid[r].every((v) => Number.isInteger(v))) {
            throw new Error("All matrix rows must have equal length and contain only integers.");
        }
    }
    return grid;
}

function parseRectQueries(raw, rows, cols) {
    const text = String(raw ?? "").trim();
    if (!text) return [[0, 0, rows - 1, cols - 1]];
    const tokens = text.split(/[;\n]+/).map((t) => t.trim()).filter(Boolean);
    const out = tokens.map((tok) => {
        const nums = tok.replaceAll("[", "").replaceAll("]", "").split(/[,\s:]+/).filter(Boolean).map(Number);
        if (nums.length !== 4 || !nums.every(Number.isInteger)) {
            throw new Error(`Invalid region "${tok}". Use format row1,col1,row2,col2.`);
        }
        const [r1, c1, r2, c2] = nums;
        if (r1 < 0 || c1 < 0 || r2 >= rows || c2 >= cols || r1 > r2 || c1 > c2) {
            throw new Error(`Region (${r1},${c1},${r2},${c2}) out of bounds for ${rows}x${cols} matrix.`);
        }
        return [r1, c1, r2, c2];
    });
    if (out.length > 5) {
        throw new Error("Please enter at most 5 queries for clear visualization.");
    }
    return out;
}

function renderSvg(snap) {
    const { matrix, prefixSum, rows, cols } = snap;
    const pRows = rows + 1;
    const pCols = cols + 1;

    const cardY = 60;
    const matCell = Math.min(54, Math.floor(290 / Math.max(rows, cols)));
    const pCell = Math.min(48, Math.floor(332 / Math.max(pRows, pCols)));
    const gridAreaH = Math.max(rows * matCell + 34, pRows * pCell + 34);
    const cardH = Math.max(250, gridAreaH + 62);
    const botY = cardY + cardH + 12;
    const botH = 98;
    const totalH = botY + botH + 22;

    const svg = createAtelierCanvas(920, totalH, `Range Sum Query 2D: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "304. Range Sum Query 2D - Immutable",
        subtitle: `|  ${rows} x ${cols} matrix  |  4-corner inclusion-exclusion`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Left Card: Input matrix
    drawCard(svg, 32, cardY, 396, cardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: cardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "matrix")
    );
    svg.appendChild(
        svgEl("text", { x: 112, y: cardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, `(${rows} x ${cols})`)
    );
    if (snap.buildCell) {
        drawPill(svg, 356, cardY + 20, 114, 22, `rowSum = ${snap.rowSum}`, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
        });
    }

    const mGap = 4;
    const mW = cols * matCell + (cols - 1) * mGap;
    const mH = rows * matCell + (rows - 1) * mGap;
    const mx0 = 32 + (396 - mW) / 2 + 8;
    const my0 = cardY + 46 + (cardH - 58 - mH) / 2;

    for (let c = 0; c < cols; c += 1) {
        svg.appendChild(
            svgEl("text", { x: mx0 + c * (matCell + mGap) + matCell / 2, y: my0 - 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, String(c))
        );
    }
    for (let r = 0; r < rows; r += 1) {
        svg.appendChild(
            svgEl("text", { x: mx0 - 14, y: my0 + r * (matCell + mGap) + matCell / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, String(r))
        );
        for (let c = 0; c < cols; c += 1) {
            const x = mx0 + c * (matCell + mGap);
            const y = my0 + r * (matCell + mGap);
            const val = matrix[r][c];

            const isBuild = snap.buildCell && snap.buildCell[0] === r && snap.buildCell[1] === c;
            const inRowPrefix = snap.buildCell && snap.buildCell[0] === r && c < snap.buildCell[1];
            const inQuery =
                snap.query &&
                r >= snap.query[0] &&
                r <= snap.query[2] &&
                c >= snap.query[1] &&
                c <= snap.query[3];

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.2;

            if (isBuild) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.0;
            } else if (inRowPrefix) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.text;
                bw = 1.2;
            } else if (inQuery) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.9;
            }

            svg.appendChild(svgEl("rect", { x, y, width: matCell, height: matCell, rx: 6, fill, stroke: border, "stroke-width": bw }));
            svg.appendChild(
                svgEl("text", { x: x + matCell / 2, y: y + matCell / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), matCell - 8, 14.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val))
            );
        }
    }

    // Right Card: Padded prefixSum table
    drawCard(svg, 444, cardY, 444, cardH);
    svg.appendChild(
        svgEl("text", { x: 464, y: cardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "prefixSum")
    );
    svg.appendChild(
        svgEl("text", { x: 550, y: cardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, `(${pRows} x ${pCols} padded)`)
    );

    const pGap = 3;
    const pW = pCols * pCell + (pCols - 1) * pGap;
    const pH = pRows * pCell + (pRows - 1) * pGap;
    const px0 = 444 + (444 - pW) / 2 + 8;
    const py0 = cardY + 46 + (cardH - 58 - pH) / 2;

    const q = snap.query;
    const corners = q
        ? {
              br: `${q[2] + 1},${q[3] + 1}`,
              top: `${q[0]},${q[3] + 1}`,
              left: `${q[2] + 1},${q[1]}`,
              tl: `${q[0]},${q[1]}`,
          }
        : null;

    for (let c = 0; c < pCols; c += 1) {
        svg.appendChild(
            svgEl("text", { x: px0 + c * (pCell + pGap) + pCell / 2, y: py0 - 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(c))
        );
    }

    for (let r = 0; r < pRows; r += 1) {
        svg.appendChild(
            svgEl("text", { x: px0 - 14, y: py0 + r * (pCell + pGap) + pCell / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(r))
        );
        for (let c = 0; c < pCols; c += 1) {
            const x = px0 + c * (pCell + pGap);
            const y = py0 + r * (pCell + pGap);
            const val = prefixSum[r][c];
            const key = `${r},${c}`;

            const isBuildTarget = snap.buildCell && snap.buildCell[0] + 1 === r && snap.buildCell[1] + 1 === c;
            const isBuildAbove = snap.buildCell && snap.buildCell[0] === r && snap.buildCell[1] + 1 === c;

            let fill = r === 0 || c === 0 ? PALETTE.card : PALETTE.cardInner;
            let border = val === null ? PALETTE.border : PALETTE.borderStrong;
            let fg = val === null ? PALETTE.textSubtle : r === 0 || c === 0 ? PALETTE.textMuted : PALETTE.text;
            let bw = 1.1;
            let tag = null;

            if (isBuildTarget) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 2.0;
            } else if (isBuildAbove) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 1.8;
            } else if (corners) {
                if (key === corners.br) {
                    fill = PALETTE.emeraldBg;
                    border = PALETTE.emerald;
                    fg = PALETTE.emerald;
                    bw = 2.2;
                    tag = "+";
                } else if (key === corners.top || key === corners.left) {
                    fill = PALETTE.crimsonBg;
                    border = PALETTE.crimson;
                    fg = PALETTE.crimsonBright;
                    bw = 2.0;
                    tag = "-";
                } else if (key === corners.tl) {
                    fill = PALETTE.brassBg;
                    border = PALETTE.brass;
                    fg = PALETTE.brassBright;
                    bw = 2.0;
                    tag = "+";
                }
            }

            svg.appendChild(svgEl("rect", { x, y, width: pCell, height: pCell, rx: 5, fill, stroke: border, "stroke-width": bw }));
            const disp = val === null ? "--" : String(val);
            svg.appendChild(
                svgEl("text", { x: x + pCell / 2, y: y + pCell / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(disp, pCell - 6, 12.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, disp)
            );
            if (tag) {
                svg.appendChild(
                    svgEl("circle", { cx: x + pCell - 6, cy: y + 6, r: 6, fill: border })
                );
                svg.appendChild(
                    svgEl("text", { x: x + pCell - 6, y: y + 6, fill: PALETTE.bg, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, tag)
                );
            }
        }
    }

    // Bottom Card: Formula & Query History
    drawCard(svg, 32, botY, 856, botH, snap.query ? PALETTE.emerald : PALETTE.border, snap.query ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: botY + 24, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, snap.query ? "INCLUSION-EXCLUSION" : "BUILD STEP")
    );
    svg.appendChild(
        svgEl("text", { x: 194, y: botY + 24, fill: snap.formulaColor || PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.formulaText, 530, 12.8, 9.2, true), "font-weight": 700, "dominant-baseline": "central" }, snap.formulaText)
    );
    if (snap.queryResult !== null && snap.queryResult !== undefined) {
        drawPill(svg, 804, botY + 24, 118, 30, `= ${snap.queryResult}`, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 15,
            icon: "check",
            iconScale: 0.85,
        });
    }

    svg.appendChild(
        svgEl("text", { x: 52, y: botY + 68, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.05em", "dominant-baseline": "central" }, "LOG")
    );
    const log = snap.queryLog || [];
    if (log.length === 0) {
        svg.appendChild(svgEl("text", { x: 96, y: botY + 68, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.2, "dominant-baseline": "central" }, "No sumRegion queries executed yet"));
    } else {
        let cx = 96;
        log.forEach((entry, idx) => {
            const lbl = `(${entry.r1},${entry.c1}..${entry.r2},${entry.c2}) = ${entry.ans}`;
            const w = Math.max(118, Math.ceil(estTextWidth(lbl, 10.5, true) + 20));
            if (cx + w > 870) return;
            const isCur = idx === log.length - 1 && Boolean(snap.query);
            drawPill(svg, cx + w / 2, botY + 68, w, 24, lbl, {
                fill: isCur ? PALETTE.emeraldBg : PALETTE.cardInner,
                border: isCur ? PALETTE.emerald : PALETTE.borderStrong,
                fg: isCur ? PALETTE.emerald : PALETTE.textMuted,
                fontFamily: FONT_MONO,
                fontSize: 10.2,
            });
            cx += w + 8;
        });
    }

    return svg;
}

function makeStep(title, note, snap) {
    return {
        title,
        note,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderSvg(snap));
                },
            },
        ],
    };
}

function cloneTable(tbl) {
    return tbl.map((row) => row.slice());
}

export default {
    id: 304,
    title: "304. Range Sum Query 2D - Immutable — 2D Prefix Sums",
    subtitle:
        "Builds a padded `(rows + 1) x (cols + 1)` prefix table using running `rowSum + prefixSum[r-1][c]`, answering each rectangle in $O(1)$.",
    stageOnly: true,
    presets: [
        {
            name: "Example 1 (5x5)",
            input: {
                matrix: "3,0,1,4,2; 5,6,3,2,1; 1,2,0,1,5; 4,1,0,1,7; 1,0,3,0,5",
                queries: "2,1,4,3; 1,1,2,2; 1,2,2,4",
            },
        },
        {
            name: "Small 3x3",
            input: { matrix: "1,2,3; 4,5,6; 7,8,9", queries: "0,0,1,1; 1,1,2,2; 0,2,2,2" },
        },
        {
            name: "With Negatives",
            input: { matrix: "3,-1,2,4; -2,5,0,-3; 1,4,-2,6", queries: "0,1,2,2; 1,0,2,3" },
        },
        {
            name: "Single Row",
            input: { matrix: "2,4,-1,5,3", queries: "0,1,0,3; 0,0,0,4" },
        },
    ],
    fields: [
        {
            key: "matrix",
            label: "matrix (rows separated by ';', max 6x6)",
            type: "text",
            placeholder: "3,0,1,4,2; 5,6,3,2,1; 1,2,0,1,5",
        },
        {
            key: "queries",
            label: "sumRegion queries (r1,c1,r2,c2 separated by ';')",
            type: "text",
            placeholder: "2,1,4,3; 1,1,2,2",
        },
    ],
    code: [
        "class NumMatrix {",
        "    vector<vector<int>> prefixSum;",
        "public:",
        "    NumMatrix(vector<vector<int>>& matrix) {",
        "        int rows = matrix.size(), cols = matrix[0].size(), rowSum = 0;",
        "        prefixSum = vector<vector<int>>(rows + 1, vector<int>(cols + 1));",
        "        for (int r = 1; r <= rows; ++r) {",
        "            rowSum = 0;",
        "            for (int c = 1; c <= cols; ++c) {",
        "                rowSum += matrix[r - 1][c - 1];",
        "                prefixSum[r][c] = rowSum + prefixSum[r - 1][c];",
        "            }",
        "        }",
        "    }",
        "    int sumRegion(int row1, int col1, int row2, int col2) {",
        "        ++row2; ++col2;",
        "        return prefixSum[row2][col2] - prefixSum[row1][col2]",
        "             - prefixSum[row2][col1] + prefixSum[row1][col1];",
        "    }",
        "};",
    ],
    randomInput() {
        const rows = 3 + Math.floor(Math.random() * 2);
        const cols = 3 + Math.floor(Math.random() * 2);
        const mRows = [];
        for (let r = 0; r < rows; r += 1) {
            mRows.push(Array.from({ length: cols }, () => Math.floor(Math.random() * 14) - 4).join(","));
        }
        const queries = [];
        for (let i = 0; i < 2; i += 1) {
            const r1 = Math.floor(Math.random() * rows);
            const r2 = r1 + Math.floor(Math.random() * (rows - r1));
            const c1 = Math.floor(Math.random() * cols);
            const c2 = c1 + Math.floor(Math.random() * (cols - c1));
            queries.push(`${r1},${c1},${r2},${c2}`);
        }
        return { matrix: mRows.join("; "), queries: queries.join("; ") };
    },
    trace(input) {
        const matrix = parseIntMatrix(input?.matrix);
        const rows = matrix.length;
        const cols = matrix[0].length;
        const queries = parseRectQueries(input?.queries, rows, cols);

        const prefixSum = Array.from({ length: rows + 1 }, (_, r) =>
            Array.from({ length: cols + 1 }, (__, c) => (r === 0 || c === 0 ? 0 : null))
        );
        const steps = [];

        steps.push(
            makeStep(
                `Initialize (${rows + 1} x ${cols + 1}) prefixSum`,
                "Top row and left column stay 0 as boundary sentinels so every rectangle formula avoids bounds checks.",
                {
                    matrix,
                    prefixSum: cloneTable(prefixSum),
                    rows,
                    cols,
                    buildCell: null,
                    rowSum: 0,
                    query: null,
                    queryResult: null,
                    queryLog: [],
                    badgeText: "INIT",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    formulaText: "prefixSum[r][c] = rowSum + prefixSum[r - 1][c]",
                    formulaColor: PALETTE.textMuted,
                }
            )
        );

        for (let r = 1; r <= rows; r += 1) {
            let rowSum = 0;
            for (let c = 1; c <= cols; c += 1) {
                const cell = matrix[r - 1][c - 1];
                rowSum += cell;
                const above = prefixSum[r - 1][c];
                prefixSum[r][c] = rowSum + above;
                steps.push(
                    makeStep(
                        `Build prefixSum[${r}][${c}] = ${prefixSum[r][c]}`,
                        `rowSum = ${rowSum} (includes matrix[${r - 1}][${c - 1}] = ${cell}); add above cell prefixSum[${r - 1}][${c}] = ${above}.`,
                        {
                            matrix,
                            prefixSum: cloneTable(prefixSum),
                            rows,
                            cols,
                            buildCell: [r - 1, c - 1],
                            rowSum,
                            query: null,
                            queryResult: null,
                            queryLog: [],
                            badgeText: `BUILD (${r},${c})`,
                            badgeTone: "teal",
                            badgeIcon: "right",
                            formulaText: `prefixSum[${r}][${c}] = ${rowSum} + ${above} = ${prefixSum[r][c]}`,
                            formulaColor: PALETTE.tealBright,
                        }
                    )
                );
            }
        }

        const queryLog = [];
        const answers = [];
        queries.forEach(([r1, c1, r2, c2], qi) => {
            const br = prefixSum[r2 + 1][c2 + 1];
            const top = prefixSum[r1][c2 + 1];
            const left = prefixSum[r2 + 1][c1];
            const tl = prefixSum[r1][c1];
            const ans = br - top - left + tl;
            answers.push(ans | 0);
            queryLog.push({ r1, c1, r2, c2, ans });
            const isLast = qi === queries.length - 1;
            steps.push(
                makeStep(
                    `sumRegion(${r1}, ${c1}, ${r2}, ${c2}) -> ${ans}`,
                    `Shift lower-right to (${r2 + 1}, ${c2 + 1}): ${br} - ${top} - ${left} + ${tl} = ${ans}.`,
                    {
                        matrix,
                        prefixSum: cloneTable(prefixSum),
                        rows,
                        cols,
                        buildCell: null,
                        rowSum: 0,
                        query: [r1, c1, r2, c2],
                        queryResult: ans,
                        queryLog: queryLog.slice(),
                        badgeText: isLast ? "COMPLETE" : `QUERY ${qi + 1}/${queries.length}`,
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        formulaText: `${br} - (${top}) - (${left}) + (${tl}) = ${ans}`,
                        formulaColor: PALETTE.emerald,
                    }
                )
            );
        });

        Object.assign(steps[steps.length - 1], { result: answers, computationComplete: true });
        return steps;
    },
};
