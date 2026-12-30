/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #221: Maximal Square.
 * Grounded strictly in `0/221. Maximal Square.md`:
 *   - int rows = matrix.size(), cols = matrix[0].size();
 *   - vector<vector<int>> dp(rows + 1, vector<int>(cols + 1));
 *   - int maxSide = 0;
 *   - if (matrix[row][col] == '1') {
 *       dp[row + 1][col + 1] = min(min(dp[row][col + 1], dp[row + 1][col]), dp[row][col]) + 1;
 *       maxSide = max(maxSide, dp[row + 1][col + 1]);
 *     }
 *   - return maxSide * maxSide;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseBinaryMatrix(raw) {
    const text = String(raw ?? "").trim();
    if (!text) {
        throw new Error("matrix cannot be empty. Example: 1,0,1,0,0; 1,0,1,1,1; 1,1,1,1,1; 1,0,0,1,0");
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
            .map((r) => {
                if (r.includes(",") || r.includes(" ")) {
                    return r.split(/[,\s]+/).filter(Boolean);
                }
                return r.split("");
            });
    }

    if (!Array.isArray(grid) || grid.length === 0 || grid.length > 6) {
        throw new Error("matrix must have between 1 and 6 rows for clear visualization.");
    }
    const cols = Array.isArray(grid[0]) ? grid[0].length : 0;
    if (cols === 0 || cols > 6) {
        throw new Error("matrix must have between 1 and 6 columns for clear visualization.");
    }

    return grid.map((row, r) => {
        if (!Array.isArray(row) || row.length !== cols) {
            throw new Error(`Row ${r} must have exactly ${cols} entries.`);
        }
        return row.map((v) => {
            const s = String(v).trim();
            if (s !== "0" && s !== "1") {
                throw new Error(`Invalid cell value "${s}". Matrix cells must be '0' or '1'.`);
            }
            return s;
        });
    });
}

function renderMaximalSquareSvg(snap) {
    const { matrix, dp, rows, cols, active, bestCorner, maxSide, done } = snap;

    const maxDim = Math.max(rows + 1, cols + 1);
    const dpCell = Math.min(54, Math.floor(296 / maxDim));
    const dpGap = 5;
    const matCell = Math.min(60, Math.floor(306 / Math.max(rows, cols)));
    const matGap = 6;

    const matW = cols * matCell + (cols - 1) * matGap;
    const matH = rows * matCell + (rows - 1) * matGap;
    const dpW = (cols + 1) * dpCell + cols * dpGap;
    const dpH = (rows + 1) * dpCell + rows * dpGap;

    const gridY = 58;
    const gridCardH = Math.max(256, Math.max(matH, dpH) + 92);
    const barY = gridY + gridCardH + 12;
    const barH = 104;
    const totalH = barY + barH + 22;

    const svg = createAtelierCanvas(920, totalH, `Maximal Square state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "221. Maximal Square",
        subtitle: `|  ${rows} x ${cols} binary matrix  |  Padded DP table`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    const leftCard = { x: 32, y: gridY, w: 420, h: gridCardH };
    const rightCard = { x: 468, y: gridY, w: 420, h: gridCardH };
    drawCard(svg, leftCard.x, leftCard.y, leftCard.w, leftCard.h);
    drawCard(svg, rightCard.x, rightCard.y, rightCard.w, rightCard.h, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);

    svg.appendChild(svgEl("text", { x: leftCard.x + 20, y: leftCard.y + 22, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "matrix"));
    svg.appendChild(svgEl("text", { x: leftCard.x + 82, y: leftCard.y + 22, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "('0' / '1' cells)"));

    svg.appendChild(svgEl("text", { x: rightCard.x + 20, y: rightCard.y + 22, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "dp[r+1][c+1]"));
    svg.appendChild(svgEl("text", { x: rightCard.x + 132, y: rightCard.y + 22, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "(max square side)"));

    // Left grid: matrix
    const matOx = leftCard.x + (leftCard.w - matW) / 2;
    const matOy = leftCard.y + 52 + (gridCardH - 72 - matH) / 2;

    for (let c = 0; c < cols; c += 1) {
        const cx = matOx + c * (matCell + matGap) + matCell / 2;
        svg.appendChild(svgEl("text", { x: cx, y: matOy - 11, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, String(c)));
    }
    for (let r = 0; r < rows; r += 1) {
        const cy = matOy + r * (matCell + matGap) + matCell / 2;
        svg.appendChild(svgEl("text", { x: matOx - 12, y: cy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, String(r)));
    }

    const inBestSquare = (r, c) => {
        if (!bestCorner || maxSide === 0) return false;
        const [br, bc] = bestCorner;
        return r >= br - maxSide + 1 && r <= br && c >= bc - maxSide + 1 && c <= bc;
    };

    for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
            const x = matOx + c * (matCell + matGap);
            const y = matOy + r * (matCell + matGap);
            const isOne = matrix[r][c] === "1";
            const isCur = active && active[0] === r && active[1] === c;
            const isBest = inBestSquare(r, c);

            let fill = isOne ? PALETTE.indigoBg : PALETTE.cardInner;
            let border = isOne ? PALETTE.borderStrong : PALETTE.border;
            let fg = isOne ? PALETTE.text : PALETTE.textSubtle;
            let bw = 1.2;

            if (isBest) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.8;
            }
            if (isCur) {
                fill = isOne ? PALETTE.brassBg : PALETTE.crimsonBg;
                border = isOne ? PALETTE.brass : PALETTE.crimson;
                fg = isOne ? PALETTE.brassBright : PALETTE.crimsonBright;
                bw = 2.3;
                svg.appendChild(svgEl("rect", { x: x - 3, y: y - 3, width: matCell + 6, height: matCell + 6, rx: 10, fill: "none", stroke: isOne ? PALETTE.brassGlow : PALETTE.crimsonGlow, "stroke-width": 3.5 }));
            }

            svg.appendChild(svgEl("rect", { x, y, width: matCell, height: matCell, rx: 7, fill, stroke: border, "stroke-width": bw }));
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: x + matCell / 2,
                        y: y + matCell / 2,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(matrix[r][c], matCell - 12, 18, 12, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    matrix[r][c]
                )
            );
        }
    }

    // Glowing emerald bounding box around current best square
    if (bestCorner && maxSide > 0) {
        const [br, bc] = bestCorner;
        const sr = br - maxSide + 1;
        const sc = bc - maxSide + 1;
        const bx = matOx + sc * (matCell + matGap) - 3;
        const by = matOy + sr * (matCell + matGap) - 3;
        const bw = maxSide * matCell + (maxSide - 1) * matGap + 6;
        const bh = maxSide * matCell + (maxSide - 1) * matGap + 6;
        svg.appendChild(svgEl("rect", { x: bx, y: by, width: bw, height: bh, rx: 10, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 5 }));
        svg.appendChild(svgEl("rect", { x: bx, y: by, width: bw, height: bh, rx: 10, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.2, "stroke-dasharray": done ? null : "6 4" }));
    }

    // Right grid: padded dp table
    const dpOx = rightCard.x + (rightCard.w - dpW) / 2;
    const dpOy = rightCard.y + 52 + (gridCardH - 72 - dpH) / 2;
    const cellCenter = (dr, dc) => [dpOx + dc * (dpCell + dpGap) + dpCell / 2, dpOy + dr * (dpCell + dpGap) + dpCell / 2];

    for (let dc = 0; dc <= cols; dc += 1) {
        const cx = dpOx + dc * (dpCell + dpGap) + dpCell / 2;
        svg.appendChild(svgEl("text", { x: cx, y: dpOy - 11, fill: dc === 0 ? PALETTE.textSubtle : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(dc)));
    }
    for (let dr = 0; dr <= rows; dr += 1) {
        const cy = dpOy + dr * (dpCell + dpGap) + dpCell / 2;
        svg.appendChild(svgEl("text", { x: dpOx - 11, y: cy, fill: dr === 0 ? PALETTE.textSubtle : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(dr)));
    }

    const activeDp = active ? [active[0] + 1, active[1] + 1] : null;
    const isDep = (dr, dc) => {
        if (!active || !snap.showDeps) return false;
        const [r, c] = active;
        return (dr === r && dc === c + 1) || (dr === r + 1 && dc === c) || (dr === r && dc === c);
    };

    for (let dr = 0; dr <= rows; dr += 1) {
        for (let dc = 0; dc <= cols; dc += 1) {
            const x = dpOx + dc * (dpCell + dpGap);
            const y = dpOy + dr * (dpCell + dpGap);
            const isPad = dr === 0 || dc === 0;
            const val = dp[dr][dc];
            const isCurDp = activeDp && activeDp[0] === dr && activeDp[1] === dc;
            const isBestDp = bestCorner && maxSide > 0 && bestCorner[0] + 1 === dr && bestCorner[1] + 1 === dc;
            const dep = isDep(dr, dc);

            let fill = isPad ? PALETTE.cardInner : PALETTE.card;
            let border = isPad ? PALETTE.border : PALETTE.borderStrong;
            let fg = isPad ? PALETTE.textSubtle : val === null ? PALETTE.borderStrong : val > 0 ? PALETTE.text : PALETTE.textSubtle;
            let bw = 1.2;

            if (val !== null && !isPad && val > 0) {
                fill = PALETTE.indigoBg;
                fg = PALETTE.indigo;
            }
            if (isBestDp && !isCurDp) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.9;
            }
            if (dep) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.8;
            }
            if (isCurDp) {
                const isZero = matrix[active[0]][active[1]] === "0";
                fill = isZero ? PALETTE.crimsonBg : isBestDp ? PALETTE.emeraldBg : PALETTE.brassBg;
                border = isZero ? PALETTE.crimson : isBestDp ? PALETTE.emerald : PALETTE.brass;
                fg = isZero ? PALETTE.crimsonBright : isBestDp ? PALETTE.emerald : PALETTE.brassBright;
                bw = 2.2;
                svg.appendChild(svgEl("rect", { x: x - 3, y: y - 3, width: dpCell + 6, height: dpCell + 6, rx: 9, fill: "none", stroke: isZero ? PALETTE.crimsonGlow : isBestDp ? PALETTE.emeraldGlow : PALETTE.brassGlow, "stroke-width": 3.5 }));
            }

            svg.appendChild(
                svgEl("rect", {
                    x,
                    y,
                    width: dpCell,
                    height: dpCell,
                    rx: 6,
                    fill,
                    stroke: border,
                    "stroke-width": bw,
                    "stroke-dasharray": isPad ? "3 2" : null,
                })
            );

            const txt = val === null ? "-" : String(val);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: x + dpCell / 2,
                        y: y + dpCell / 2,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(txt, dpCell - 10, 15, 10, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    txt
                )
            );
        }
    }

    // Dependency arrows into dp[row + 1][col + 1]
    if (active && snap.showDeps) {
        const [r, c] = active;
        const target = cellCenter(r + 1, c + 1);
        const sources = [
            cellCenter(r, c + 1), // top
            cellCenter(r + 1, c), // left
            cellCenter(r, c), // top-left
        ];
        const beamGroup = svgEl("g");
        for (const src of sources) {
            const dx = target[0] - src[0];
            const dy = target[1] - src[1];
            const dist = Math.hypot(dx, dy);
            const ux = dx / dist;
            const uy = dy / dist;
            const p0 = [src[0] + ux * (dpCell * 0.34), src[1] + uy * (dpCell * 0.34)];
            const p1 = [target[0] - ux * (dpCell * 0.36), target[1] - uy * (dpCell * 0.36)];
            drawArrowSegment(beamGroup, p0, p1, PALETTE.tealBright, { width: 1.9, headLen: 7, headHalfW: 3.8 });
        }
        svg.appendChild(beamGroup);
    }

    // Bottom formula / metrics bar
    drawCard(svg, 32, barY, 856, barH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: barY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECURRENCE & TRACKED MAXIMUM"));

    drawCard(svg, 52, barY + 38, 522, 48, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 313,
                y: barY + 62,
                fill: snap.formulaColor || PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(snap.formulaText, 496, 13.5, 9.5, true),
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            snap.formulaText
        )
    );

    const sideLabel = `maxSide = ${maxSide}`;
    const sideW = Math.max(122, Math.ceil(estTextWidth(sideLabel, 12.5, true) + 28));
    drawPill(svg, 650, barY + 62, sideW, 38, sideLabel, {
        fill: maxSide > 0 ? PALETTE.brassBg : PALETTE.cardInner,
        border: maxSide > 0 ? PALETTE.brass : PALETTE.borderStrong,
        fg: maxSide > 0 ? PALETTE.brassBright : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 12.5,
        fontWeight: 700,
    });

    const areaVal = maxSide * maxSide;
    const areaLabel = `area = ${areaVal}`;
    const areaW = Math.max(128, Math.ceil(estTextWidth(areaLabel, 13, true) + 34));
    drawPill(svg, 800, barY + 62, areaW, 38, areaLabel, {
        fill: done ? PALETTE.emeraldBg : areaVal > 0 ? PALETTE.indigoBg : PALETTE.cardInner,
        border: done ? PALETTE.emerald : areaVal > 0 ? PALETTE.indigo : PALETTE.borderStrong,
        fg: done ? PALETTE.emerald : areaVal > 0 ? PALETTE.indigo : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 13,
        fontWeight: 700,
        icon: done ? "check" : null,
    });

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
                    host.appendChild(renderMaximalSquareSvg(snap));
                },
            },
        ],
    };
}

function cloneDp(dp) {
    return dp.map((row) => row.slice());
}

export default {
    id: 221,
    title: "221. Maximal Square — Bottom-Up 2D DP",
    subtitle: "Finds the largest all-`'1'` square side ending at each cell using its top, left, and top-left DP neighbors.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (area 4)", input: { matrix: "1,0,1,0,0; 1,0,1,1,1; 1,1,1,1,1; 1,0,0,1,0" } },
        { name: "3x3 Square (area 9)", input: { matrix: "0,1,1,1,0; 1,1,1,1,1; 0,1,1,1,1; 1,0,1,1,1; 0,0,0,1,0" } },
        { name: "Example 2 (area 1)", input: { matrix: "0,1; 1,0" } },
        { name: "All Zeros (area 0)", input: { matrix: "0,0,0; 0,0,0" } },
    ],
    fields: [
        {
            key: "matrix",
            label: "matrix (rows of 0/1, semicolon-separated or JSON)",
            type: "text",
            placeholder: "1,0,1,0,0; 1,0,1,1,1; 1,1,1,1,1; 1,0,0,1,0",
        },
    ],
    code: [
        "int rows = matrix.size();",
        "int cols = matrix[0].size();",
        "vector<vector<int>> dp(rows + 1, vector<int>(cols + 1));",
        "int maxSide = 0;",
        "",
        "for (int row = 0; row < rows; ++row)",
        "    for (int col = 0; col < cols; ++col) {",
        "        if (matrix[row][col] == '1') {",
        "            dp[row + 1][col + 1] = min(min(dp[row][col + 1], dp[row + 1][col]), dp[row][col]) + 1;",
        "            maxSide = max(maxSide, dp[row + 1][col + 1]);",
        "        }",
        "    }",
        "",
        "return maxSide * maxSide;",
    ],
    randomInput() {
        const rows = 3 + Math.floor(Math.random() * 3);
        const cols = 3 + Math.floor(Math.random() * 3);
        const lines = [];
        for (let r = 0; r < rows; r += 1) {
            const vals = [];
            for (let c = 0; c < cols; c += 1) {
                vals.push(Math.random() < 0.65 ? "1" : "0");
            }
            lines.push(vals.join(","));
        }
        return { matrix: lines.join("; ") };
    },
    trace(input) {
        const matrix = parseBinaryMatrix(input?.matrix);
        const rows = matrix.length;
        const cols = matrix[0].length;

        const dp = Array.from({ length: rows + 1 }, (_, dr) =>
            Array.from({ length: cols + 1 }, (_, dc) => (dr === 0 || dc === 0 ? 0 : null))
        );

        let maxSide = 0;
        let bestCorner = null;
        const steps = [];

        steps.push(
            makeStep(
                `Initialize (${rows + 1} x ${cols + 1}) padded dp table`,
                "Top row and left column stay 0 as sentinel borders so every cell can safely inspect top, left, and top-left neighbors.",
                {
                    matrix,
                    dp: cloneDp(dp),
                    rows,
                    cols,
                    active: null,
                    showDeps: false,
                    bestCorner: null,
                    maxSide: 0,
                    done: false,
                    badgeText: "INIT DP",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    formulaText: "dp[row+1][col+1] = min(min(top, left), diag) + 1",
                    formulaColor: PALETTE.textMuted,
                }
            )
        );

        for (let row = 0; row < rows; row += 1) {
            for (let col = 0; col < cols; col += 1) {
                const cell = matrix[row][col];
                if (cell === "1") {
                    const top = dp[row][col + 1] ?? 0;
                    const left = dp[row + 1][col] ?? 0;
                    const diag = dp[row][col] ?? 0;
                    const val = Math.min(Math.min(top, left), diag) + 1;
                    dp[row + 1][col + 1] = val;

                    const isNewMax = val > maxSide;
                    if (isNewMax) {
                        maxSide = val;
                        bestCorner = [row, col];
                    }

                    steps.push(
                        makeStep(
                            `(${row}, ${col}) = '1' -> dp[${row + 1}][${col + 1}] = ${val}`,
                            isNewMax
                                ? `New largest square of side ${val} (area ${val * val}) ending at (${row}, ${col}).`
                                : `min(min(${top}, ${left}), ${diag}) + 1 = ${val}; maxSide stays ${maxSide}.`,
                            {
                                matrix,
                                dp: cloneDp(dp),
                                rows,
                                cols,
                                active: [row, col],
                                showDeps: true,
                                bestCorner: bestCorner ? bestCorner.slice() : null,
                                maxSide,
                                done: false,
                                badgeText: isNewMax ? "NEW MAX" : "EXTEND",
                                badgeTone: isNewMax ? "emerald" : "brass",
                                badgeIcon: isNewMax ? "check" : null,
                                formulaText: `dp[${row + 1}][${col + 1}] = min(min(${top}, ${left}), ${diag}) + 1 = ${val}`,
                                formulaColor: isNewMax ? PALETTE.emerald : PALETTE.brassBright,
                            }
                        )
                    );
                } else {
                    dp[row + 1][col + 1] = 0;
                    steps.push(
                        makeStep(
                            `(${row}, ${col}) = '0' -> dp[${row + 1}][${col + 1}] = 0`,
                            "Cell is '0', so no all-'1' square can end here.",
                            {
                                matrix,
                                dp: cloneDp(dp),
                                rows,
                                cols,
                                active: [row, col],
                                showDeps: false,
                                bestCorner: bestCorner ? bestCorner.slice() : null,
                                maxSide,
                                done: false,
                                badgeText: "ZERO CELL",
                                badgeTone: "crimson",
                                badgeIcon: "cross",
                                formulaText: `matrix[${row}][${col}] == '0'  ->  dp[${row + 1}][${col + 1}] = 0`,
                                formulaColor: PALETTE.crimsonBright,
                            }
                        )
                    );
                }
            }
        }

        const area = maxSide * maxSide;
        steps.push(
            makeStep(
                `Complete: return ${maxSide} * ${maxSide} = ${area}`,
                bestCorner
                    ? `Largest square has side ${maxSide} ending at (${bestCorner[0]}, ${bestCorner[1]}), with area ${area}.`
                    : "No '1' cells found in matrix, so maximal square area is 0.",
                {
                    matrix,
                    dp: cloneDp(dp),
                    rows,
                    cols,
                    active: null,
                    showDeps: false,
                    bestCorner: bestCorner ? bestCorner.slice() : null,
                    maxSide,
                    done: true,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    formulaText: `return maxSide * maxSide = ${maxSide} * ${maxSide} = ${area}`,
                    formulaColor: PALETTE.emerald,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: area, computationComplete: true });
        return steps;
    },
};
