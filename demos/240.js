/**
 * Interactive obsidian atelier SVG stage for LeetCode #240:
 * Search a 2D Matrix II.
 * Grounded strictly in `0/240. Search a 2D Matrix II.md`:
 *   - Phase 1: Binary search [top, bottom] on row endpoints matrix[midRow][0] / matrix[midRow][lastCol]
 *   - Phase 2: Binary search columns [left, right] in each remaining candidate row from top to bottom
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const STAGE_W = 920;
const STAGE_H = 548;

function parseMatrix2D(text) {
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
    const rows = matrix.length;
    const cols = matrix[0].length;
    if (matrix.some((r) => r.length !== cols)) {
        throw new Error("All rows in matrix must have the same length.");
    }
    if (rows > 8 || cols > 8) {
        throw new Error("Please keep matrix dimensions at most 8 x 8 for clear display.");
    }
    for (let r = 0; r < rows; r += 1) {
        for (let c = 1; c < cols; c += 1) {
            if (matrix[r][c] < matrix[r][c - 1]) {
                throw new Error(`Row ${r} must be sorted in ascending order.`);
            }
        }
    }
    for (let c = 0; c < cols; c += 1) {
        for (let r = 1; r < rows; r += 1) {
            if (matrix[r][c] < matrix[r - 1][c]) {
                throw new Error(`Column ${c} must be sorted in ascending order.`);
            }
        }
    }
    return matrix;
}

function renderMatrix2Svg(snap) {
    const {
        matrix,
        target,
        phase,
        top,
        bottom,
        midRow,
        left,
        right,
        midCol,
        foundCell,
        eliminatedRows,
        condText,
        condTone,
        probes,
        badgeText,
        badgeTone,
        badgeIcon,
    } = snap;

    const rows = matrix.length;
    const cols = matrix[0].length;
    const svg = createAtelierCanvas(STAGE_W, STAGE_H, `Search a 2D Matrix II: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "240. Search a 2D Matrix II",
        subtitle: `|  target = ${target}  |  Row pruning + column binary search`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Left Card: Matrix Grid
    const gridCardX = 32;
    const gridCardY = 60;
    const gridCardW = 508;
    const gridCardH = 394;
    drawCard(svg, gridCardX, gridCardY, gridCardW, gridCardH, foundCell ? PALETTE.emerald : PALETTE.border, foundCell ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: gridCardX + 20, y: gridCardY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, `MATRIX (${rows} x ${cols})`)
    );
    drawPill(svg, gridCardX + gridCardW - 76, gridCardY + 20, 114, 22, `target = ${target}`, {
        fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.5,
    });

    const gap = 6;
    const availW = gridCardW - 92;
    const availH = gridCardH - 86;
    const cellW = Math.min(70, Math.floor((availW - (cols - 1) * gap) / cols));
    const cellH = Math.min(54, Math.floor((availH - (rows - 1) * gap) / rows));
    const totalGridW = cols * cellW + (cols - 1) * gap;
    const totalGridH = rows * cellH + (rows - 1) * gap;
    const gStartX = gridCardX + 54 + (availW - totalGridW) / 2;
    const gStartY = gridCardY + 58 + (availH - totalGridH) / 2;

    // Column headers
    for (let c = 0; c < cols; c += 1) {
        const cx = gStartX + c * (cellW + gap) + cellW / 2;
        const inColRange = phase === "col" && left !== null && right !== null && c >= left && c <= right;
        svg.appendChild(
            svgEl("text", { x: cx, y: gStartY - 14, fill: inColRange ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": inColRange ? 700 : 400, "text-anchor": "middle", "dominant-baseline": "central" }, `c${c}`)
        );
    }

    // Row range bracket [top, bottom]
    if (top <= bottom && bottom >= 0 && top < rows) {
        const bx = gStartX - 36;
        const by0 = gStartY + top * (cellH + gap);
        const by1 = gStartY + bottom * (cellH + gap) + cellH;
        const bracketColor = phase === "col" ? PALETTE.teal : PALETTE.brass;
        svg.appendChild(
            svgEl("path", {
                d: `M ${bx + 7} ${by0 + 2} L ${bx} ${by0 + 2} L ${bx} ${by1 - 2} L ${bx + 7} ${by1 - 2}`,
                fill: "none",
                stroke: bracketColor,
                "stroke-width": 2.1,
                "stroke-linecap": "round",
            })
        );
    }

    for (let r = 0; r < rows; r += 1) {
        const ry = gStartY + r * (cellH + gap);
        const rCy = ry + cellH / 2;
        const isElim = eliminatedRows.has(r);
        const isMidRow = phase === "row" && r === midRow;
        const isActiveColRow = phase === "col" && r === top;

        svg.appendChild(
            svgEl("text", { x: gStartX - 16, y: rCy, fill: isMidRow ? PALETTE.brassBright : isActiveColRow ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "font-weight": isMidRow || isActiveColRow ? 700 : 400, "text-anchor": "middle", "dominant-baseline": "central" }, `r${r}`)
        );

        for (let c = 0; c < cols; c += 1) {
            const cx = gStartX + c * (cellW + gap);
            const val = matrix[r][c];
            const isFound = foundCell && foundCell[0] === r && foundCell[1] === c;
            const isMidColCell = isActiveColRow && c === midCol;
            const isColInRange = isActiveColRow && left !== null && right !== null && c >= left && c <= right;
            const isRowEndProbe = isMidRow && (c === 0 || c === cols - 1);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.3;

            if (isFound) {
                svg.appendChild(svgEl("rect", { x: cx - 3, y: ry - 3, width: cellW + 6, height: cellH + 6, rx: 10, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.4;
            } else if (isMidColCell) {
                svg.appendChild(svgEl("rect", { x: cx - 3, y: ry - 3, width: cellW + 6, height: cellH + 6, rx: 10, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.2;
            } else if (isRowEndProbe) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2;
            } else if (isColInRange) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.5;
            } else if (isMidRow) {
                fill = "#1f1d18";
                border = PALETTE.brass;
                fg = PALETTE.text;
            } else if (isElim) {
                fill = "#0c1117";
                border = PALETTE.border;
                fg = PALETTE.borderStrong;
                bw = 1;
            }

            svg.appendChild(svgEl("rect", { x: cx, y: ry, width: cellW, height: cellH, rx: 7, fill, stroke: border, "stroke-width": bw }));
            svg.appendChild(
                svgEl("text", { x: cx + cellW / 2, y: rCy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), cellW - 10, 14, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val))
            );
        }
    }

    // Right Card: Search State Inspector
    const stX = 556;
    const stW = 332;
    drawCard(svg, stX, gridCardY, stW, gridCardH, PALETTE.border, 1.4);
    svg.appendChild(svgEl("text", { x: stX + 20, y: gridCardY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SEARCH STATE"));

    drawPill(svg, stX + stW / 2, gridCardY + 56, 286, 28, phase === "col" ? "PHASE 2: COLUMN BINARY SEARCH" : phase === "done" ? "SEARCH COMPLETE" : "PHASE 1: ROW BOUNDS PRUNING", {
        fill: phase === "col" ? PALETTE.tealBg : phase === "done" ? (foundCell ? PALETTE.emeraldBg : PALETTE.crimsonBg) : PALETTE.brassBg,
        border: phase === "col" ? PALETTE.teal : phase === "done" ? (foundCell ? PALETTE.emerald : PALETTE.crimson) : PALETTE.brass,
        fg: phase === "col" ? PALETTE.tealBright : phase === "done" ? (foundCell ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
    });

    const rowBoxes = [
        { label: "top", val: String(top) },
        { label: "bottom", val: String(bottom) },
        { label: "midRow", val: midRow === null ? "-" : String(midRow) },
    ];
    rowBoxes.forEach((b, idx) => {
        const bx = stX + 20 + idx * 100;
        const by = gridCardY + 90;
        drawCard(svg, bx, by, 92, 54, phase === "row" ? PALETTE.brass : PALETTE.border, 1.3, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: bx + 46, y: by + 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, b.label));
        svg.appendChild(svgEl("text", { x: bx + 46, y: by + 37, fill: phase === "row" ? PALETTE.brassBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, b.val));
    });

    const colBoxes = [
        { label: "left", val: left === null ? "-" : String(left) },
        { label: "right", val: right === null ? "-" : String(right) },
        { label: "midCol", val: midCol === null ? "-" : String(midCol) },
    ];
    colBoxes.forEach((b, idx) => {
        const bx = stX + 20 + idx * 100;
        const by = gridCardY + 158;
        drawCard(svg, bx, by, 92, 54, phase === "col" ? PALETTE.teal : PALETTE.border, 1.3, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: bx + 46, y: by + 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, b.label));
        svg.appendChild(svgEl("text", { x: bx + 46, y: by + 37, fill: phase === "col" ? PALETTE.tealBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, b.val));
    });

    const ct = TONES[condTone] || TONES.neutral;
    drawCard(svg, stX + 20, gridCardY + 230, 292, 66, ct.border, 1.5, ct.fill, 8);
    svg.appendChild(
        svgEl("text", { x: stX + 166, y: gridCardY + 263, fill: ct.fg, "font-family": FONT_MONO, "font-size": fitFontSize(condText, 268, 12, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, condText)
    );

    drawCard(svg, stX + 20, gridCardY + 312, 292, 62, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: stX + 36, y: gridCardY + 332, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `rows pruned: ${eliminatedRows.size} / ${rows}`));
    svg.appendChild(svgEl("text", { x: stX + 36, y: gridCardY + 354, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `probes made: ${probes}`));

    // Bottom Return Card
    const retY = 468;
    const retH = 62;
    const retCy = retY + retH / 2;
    const isDone = phase === "done";
    drawCard(svg, 32, retY, 856, retH, isDone ? (foundCell ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, `searchMatrix(matrix, ${target})`));

    if (isDone && foundCell) {
        drawPill(svg, 456, retCy, 134, 34, "true", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 16, icon: "check" });
        svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "end", "dominant-baseline": "central" }, `Found at matrix[${foundCell[0]}][${foundCell[1]}] = ${target}`));
    } else if (isDone) {
        drawPill(svg, 456, retCy, 134, 34, "false", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 16, icon: "cross" });
        svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "end", "dominant-baseline": "central" }, "Not present in any candidate row"));
    } else {
        drawPill(svg, 456, retCy, 132, 32, "searching...", { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 12 });
        svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "Worst-case O(m log n) time  |  O(1) space"));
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
                    host.appendChild(renderMatrix2Svg(snap));
                },
            },
        ],
    };
}

export default {
    id: 240,
    title: "240. Search a 2D Matrix II",
    subtitle:
        "Binary searches row bounds `[top, bottom]` to prune out-of-range rows, then binary searches columns `[left, right]` in each remaining candidate row.",
    stageOnly: true,
    presets: [
        {
            name: "Found (target = 5)",
            input: { matrix: "1,4,7,11,15; 2,5,8,12,19; 3,6,9,16,22; 10,13,14,17,24; 18,21,23,26,30", target: 5 },
        },
        {
            name: "Not Found (target = 20)",
            input: { matrix: "1,4,7,11,15; 2,5,8,12,19; 3,6,9,16,22; 10,13,14,17,24; 18,21,23,26,30", target: 20 },
        },
        {
            name: "Row Prune (target = 26)",
            input: { matrix: "1,4,7,11,15; 2,5,8,12,19; 3,6,9,16,22; 10,13,14,17,24; 18,21,23,26,30", target: 26 },
        },
        {
            name: "Below Min (target = 0)",
            input: { matrix: "1,4,7,11,15; 2,5,8,12,19; 3,6,9,16,22; 10,13,14,17,24; 18,21,23,26,30", target: 0 },
        },
    ],
    fields: [
        { key: "matrix", label: "matrix (rows separated by ';')", type: "text", placeholder: "1,4,7,11,15; 2,5,8,12,19; ..." },
        { key: "target", label: "target", type: "number", placeholder: "5" },
    ],
    code: [
        "int rows = matrix.size(), cols = matrix[0].size();",
        "int lastCol = cols - 1;",
        "int top = 0, bottom = rows - 1, midRow = 0;",
        "int left = 0, right = 0, midCol = 0;",
        "",
        "while (top <= bottom) {",
        "    midRow = (bottom - top) / 2 + top;",
        "    if (matrix[midRow][lastCol] < target)",
        "        top = midRow + 1;",
        "    else if (matrix[midRow][0] > target)",
        "        bottom = midRow - 1;",
        "    else {",
        "        while (top <= bottom) {",
        "            left = 0; right = lastCol;",
        "            while (left <= right) {",
        "                midCol = (right - left) / 2 + left;",
        "                if (matrix[top][midCol] < target)",
        "                    left = midCol + 1;",
        "                else if (matrix[top][midCol] > target)",
        "                    right = midCol - 1;",
        "                else",
        "                    return true;",
        "            }",
        "            ++top;",
        "        }",
        "    }",
        "}",
        "return false;",
    ],
    randomInput() {
        const rows = 4 + Math.floor(Math.random() * 2);
        const cols = 4 + Math.floor(Math.random() * 2);
        const mat = [];
        for (let r = 0; r < rows; r += 1) {
            const row = [];
            for (let c = 0; c < cols; c += 1) {
                const fromLeft = c > 0 ? row[c - 1] : 0;
                const fromUp = r > 0 ? mat[r - 1][c] : 0;
                row.push(Math.max(fromLeft, fromUp) + 1 + Math.floor(Math.random() * 5));
            }
            mat.push(row);
        }
        const pickExisting = Math.random() < 0.7;
        const target = pickExisting
            ? mat[Math.floor(Math.random() * rows)][Math.floor(Math.random() * cols)]
            : Math.floor(Math.random() * (mat[rows - 1][cols - 1] + 4));
        return { matrix: mat.map((r) => r.join(",")).join("; "), target };
    },
    trace(input) {
        const matrix = parseMatrix2D(input?.matrix);
        const target = input?.target;
        if (!Number.isInteger(target)) {
            throw new Error("target must be an integer.");
        }

        const rows = matrix.length;
        const cols = matrix[0].length;
        const lastCol = cols - 1;
        let top = 0;
        let bottom = rows - 1;
        let midRow = 0;
        let left = null;
        let right = null;
        let midCol = null;
        let probes = 0;
        const eliminatedRows = new Set();
        const steps = [];
        let truncated = false;
        const MAX_STEPS = 160;

        function pushStep(title, note, extra) {
            if (steps.length >= MAX_STEPS) {
                truncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, {
                    matrix,
                    target,
                    top,
                    bottom,
                    midRow: extra.midRow !== undefined ? extra.midRow : midRow,
                    left: extra.left !== undefined ? extra.left : left,
                    right: extra.right !== undefined ? extra.right : right,
                    midCol: extra.midCol !== undefined ? extra.midCol : midCol,
                    foundCell: extra.foundCell || null,
                    eliminatedRows: new Set(eliminatedRows),
                    condText: extra.condText || "ready",
                    condTone: extra.condTone || "neutral",
                    probes,
                    phase: extra.phase || "row",
                    badgeText: extra.badgeText || "ROW SEARCH",
                    badgeTone: extra.badgeTone || "brass",
                    badgeIcon: extra.badgeIcon || null,
                })
            );
        }

        pushStep("Initialize row bounds", `top = 0, bottom = ${bottom}, target = ${target}.`, {
            midRow: null,
            condText: `range: rows [0 .. ${bottom}]`,
            badgeText: "READY",
            badgeTone: "neutral",
        });

        while (top <= bottom) {
            midRow = Math.floor((bottom - top) / 2) + top;
            probes += 1;

            if (matrix[midRow][lastCol] < target) {
                const maxVal = matrix[midRow][lastCol];
                pushStep(
                    `Prune rows 0..${midRow} (max ${maxVal} < ${target})`,
                    `Row ${midRow} ends at ${maxVal} < ${target}, so move top = ${midRow + 1}.`,
                    {
                        condText: `matrix[${midRow}][${lastCol}]=${maxVal} < ${target}`,
                        condTone: "crimson",
                        phase: "row",
                        badgeText: "PRUNE UP",
                        badgeTone: "crimson",
                        badgeIcon: "down",
                    }
                );
                for (let r = top; r <= midRow; r += 1) eliminatedRows.add(r);
                top = midRow + 1;
            } else if (matrix[midRow][0] > target) {
                const minVal = matrix[midRow][0];
                pushStep(
                    `Prune rows ${midRow}..${bottom} (min ${minVal} > ${target})`,
                    `Row ${midRow} starts at ${minVal} > ${target}, so move bottom = ${midRow - 1}.`,
                    {
                        condText: `matrix[${midRow}][0]=${minVal} > ${target}`,
                        condTone: "crimson",
                        phase: "row",
                        badgeText: "PRUNE DOWN",
                        badgeTone: "crimson",
                        badgeIcon: "left",
                    }
                );
                for (let r = midRow; r <= bottom; r += 1) eliminatedRows.add(r);
                bottom = midRow - 1;
            } else {
                pushStep(
                    `Candidate row range [${top} .. ${bottom}]`,
                    `Row ${midRow} spans [${matrix[midRow][0]} .. ${matrix[midRow][lastCol]}], containing ${target}. Binary search each remaining row.`,
                    {
                        condText: `${matrix[midRow][0]} <= ${target} <= ${matrix[midRow][lastCol]}`,
                        condTone: "teal",
                        phase: "row",
                        badgeText: "RANGE HIT",
                        badgeTone: "teal",
                        badgeIcon: "check",
                    }
                );

                while (top <= bottom) {
                    left = 0;
                    right = lastCol;
                    while (left <= right) {
                        midCol = Math.floor((right - left) / 2) + left;
                        probes += 1;
                        const val = matrix[top][midCol];

                        if (val < target) {
                            pushStep(
                                `r${top} c${midCol}: ${val} < ${target}`,
                                `Move left bound right to ${midCol + 1}.`,
                                {
                                    condText: `matrix[${top}][${midCol}]=${val} < ${target}`,
                                    condTone: "teal",
                                    phase: "col",
                                    badgeText: "COL SEARCH",
                                    badgeTone: "teal",
                                    badgeIcon: "right",
                                }
                            );
                            left = midCol + 1;
                        } else if (val > target) {
                            pushStep(
                                `r${top} c${midCol}: ${val} > ${target}`,
                                `Move right bound left to ${midCol - 1}.`,
                                {
                                    condText: `matrix[${top}][${midCol}]=${val} > ${target}`,
                                    condTone: "brass",
                                    phase: "col",
                                    badgeText: "COL SEARCH",
                                    badgeTone: "brass",
                                    badgeIcon: "left",
                                }
                            );
                            right = midCol - 1;
                        } else {
                            pushStep(
                                `FOUND at (${top}, ${midCol})!`,
                                `matrix[${top}][${midCol}] == ${target}, return true.`,
                                {
                                    foundCell: [top, midCol],
                                    condText: `matrix[${top}][${midCol}] == ${target}`,
                                    condTone: "emerald",
                                    phase: "done",
                                    badgeText: "FOUND",
                                    badgeTone: "emerald",
                                    badgeIcon: "check",
                                }
                            );
                            Object.assign(steps.at(-1), { result: true, computationComplete: true, playbackTruncated: truncated });
                            return steps;
                        }
                    }

                    eliminatedRows.add(top);
                    top += 1;
                }
            }
        }

        pushStep(`Not found: return false`, `Exhausted all candidate rows without finding ${target}.`, {
            midRow: null,
            left: null,
            right: null,
            midCol: null,
            condText: "return false",
            condTone: "crimson",
            phase: "done",
            badgeText: "NOT FOUND",
            badgeTone: "crimson",
            badgeIcon: "cross",
        });

        Object.assign(steps.at(-1), { result: false, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
