/**
 * Interactive atelier SVG visualization for LeetCode #363: Max Sum of Rectangle No Larger Than K.
 * Grounded strictly in `0/363. Max Sum of Rectangle No Larger Than K.md`:
 *   - Fix left and right columns, accumulate 1D rowSums[row] += matrix[row][right]
 *   - prefixSet = {0}; prefixSum = 0;
 *   - it = prefixSet.lower_bound(prefixSum - k);
 *   - if (it != end(prefixSet)) bestSum = max(bestSum, prefixSum - *it);
 *   - prefixSet.insert(prefixSum);
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseMatrix(raw) {
    const str = String(raw ?? "").trim();
    if (!str) throw new Error("Provide a matrix like [[1,0,1],[0,-2,3]].");
    let rows;
    if (str.startsWith("[")) {
        let parsed;
        try {
            parsed = JSON.parse(str);
        } catch {
            throw new Error("Invalid JSON matrix format. Example: [[1,0,1],[0,-2,3]]");
        }
        if (!Array.isArray(parsed) || !parsed.length || !parsed.every((r) => Array.isArray(r) && r.length > 0)) {
            throw new Error("Matrix must be a non-empty 2D array of integers.");
        }
        rows = parsed;
    } else {
        rows = str
            .split(/[;\n]+/)
            .map((r) => r.trim())
            .filter(Boolean)
            .map((r) => r.split(/[\s,]+/).filter(Boolean).map(Number));
    }
    const cols = rows[0].length;
    if (rows.some((r) => r.length !== cols)) {
        throw new Error("All matrix rows must have the same number of columns.");
    }
    if (rows.length > 6 || cols > 6) {
        throw new Error("Please keep matrix dimensions at most 6 x 6 for clear visual layout.");
    }
    if (rows.some((r) => r.some((v) => !Number.isInteger(v)))) {
        throw new Error("All matrix entries must be integers.");
    }
    return rows;
}

function renderMaxRectSvg(snap) {
    const W = 920;
    const { matrix, k, left, right, rowSums, activeRow, prefixList, targetLow, foundPrefix, bestSum, bestRect } = snap;
    const rows = matrix.length;
    const cols = matrix[0].length;

    const topY = 60;
    const topH = 228;
    const midY = 300;
    const midH = 166;
    const retY = midY + midH + 12;
    const totalH = retY + 70 + 18;

    const svg = createAtelierCanvas(W, totalH, `Max Sum of Rectangle No Larger Than K: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "363. Max Rect Sum <= K",
        subtitle: `|  ${rows}×${cols} matrix  |  k = ${k}  |  2D -> 1D prefixSet`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // 1. Top Left Card: 2D Matrix with active column band `[left..right]` and bestRect outline
    drawCard(svg, 32, topY, 558, topH);
    svg.appendChild(
        svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "MATRIX  matrix[r][c]")
    );
    const bandLabel = left !== null ? `cols [${left}..${right}]` : "idle";
    drawPill(svg, 570 - 66, topY + 20, 132, 22, bandLabel, {
        fill: left !== null ? PALETTE.brassBg : PALETTE.cardInner,
        border: left !== null ? PALETTE.brass : PALETTE.borderStrong,
        fg: left !== null ? PALETTE.brassBright : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
        fontWeight: 700,
    });

    const cellGap = 6;
    const cellW = Math.min(72, Math.floor((486 - (cols - 1) * cellGap) / cols));
    const cellH = Math.min(44, Math.floor((152 - (rows - 1) * cellGap) / rows));
    const gridW = cols * cellW + (cols - 1) * cellGap;
    const gridH = rows * cellH + (rows - 1) * cellGap;
    const gx0 = 32 + (558 - gridW) / 2;
    const gy0 = topY + 48 + (166 - gridH) / 2;

    // Column band shade
    if (left !== null && right !== null) {
        const bx = gx0 + left * (cellW + cellGap) - 5;
        const bw = (right - left + 1) * cellW + (right - left) * cellGap + 10;
        svg.appendChild(
            svgEl("rect", { x: bx, y: gy0 - 5, width: bw, height: gridH + 10, rx: 10, fill: PALETTE.brassGlow, opacity: "0.28", stroke: PALETTE.brass, "stroke-width": 1.6, "stroke-dasharray": "5 3" })
        );
    }

    for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
            const x = gx0 + c * (cellW + cellGap);
            const y = gy0 + r * (cellH + cellGap);
            const inBand = left !== null && c >= left && c <= right;
            const inActiveRow = inBand && activeRow === r;
            const inBest = bestRect && r >= bestRect.r0 && r <= bestRect.r1 && c >= bestRect.c0 && c <= bestRect.c1;

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.textMuted;
            if (inActiveRow) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
            } else if (inBand) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.text;
            } else if (inBest) {
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
            }

            drawCard(svg, x, y, cellW, cellH, border, inActiveRow ? 2 : 1.25, fill, 7);
            const vStr = String(matrix[r][c]);
            svg.appendChild(
                svgEl("text", { x: x + cellW / 2, y: y + cellH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(vStr, cellW - 8, 13.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vStr)
            );
        }
    }

    // Best rectangle overlay border
    if (bestRect) {
        const bx = gx0 + bestRect.c0 * (cellW + cellGap) - 3;
        const by = gy0 + bestRect.r0 * (cellH + cellGap) - 3;
        const bw = (bestRect.c1 - bestRect.c0 + 1) * cellW + (bestRect.c1 - bestRect.c0) * cellGap + 6;
        const bh = (bestRect.r1 - bestRect.r0 + 1) * cellH + (bestRect.r1 - bestRect.r0) * cellGap + 6;
        svg.appendChild(svgEl("rect", { x: bx, y: by, width: bw, height: bh, rx: 9, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.4 }));
    }

    // 2. Top Right Card: Compressed 1D `rowSums[0..rows-1]`
    drawCard(svg, 606, topY, 282, topH);
    svg.appendChild(
        svgEl("text", { x: 626, y: topY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "COMPRESSED rowSums")
    );

    const rsW = 148;
    const rsX = 674;
    for (let r = 0; r < rows; r += 1) {
        const ry = gy0 + r * (cellH + cellGap);
        const isAct = activeRow === r;
        const isInCurSub = activeRow !== null && snap.subStartRow !== null && r >= snap.subStartRow && r <= activeRow;
        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        if (isAct) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
        } else if (isInCurSub) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
        }
        drawCard(svg, rsX, ry, rsW, cellH, border, isAct ? 2 : 1.3, fill, 7);
        svg.appendChild(svgEl("text", { x: 636, y: ry + cellH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, `r${r}`));
        svg.appendChild(
            svgEl("text", { x: rsX + rsW / 2, y: ry + cellH / 2, fill: fg, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(rowSums[r]))
        );
        if (isAct) {
            drawVectorIcon(svg, rsX + rsW + 16, ry + cellH / 2, "left", PALETTE.brass, 0.78);
        }
    }

    // 3. Middle Card: Ordered Set `prefixSet` & `lower_bound(prefixSum - k)`
    drawCard(svg, 32, midY, 856, midH, snap.updatedBest ? PALETTE.emerald : PALETTE.border, snap.updatedBest ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ORDERED SET  prefixSet  (lower_bound(prefixSum - k))")
    );
    const statLabel = snap.prefixSum !== null ? `prefixSum = ${snap.prefixSum}  |  need >= ${targetLow}` : "prefixSet = { 0 }";
    const statW = Math.min(340, Math.max(150, estTextWidth(statLabel, 10.8, true) + 24));
    drawPill(svg, 868 - statW / 2, midY + 20, statW, 24, statLabel, {
        fill: PALETTE.cardInner,
        border: snap.prefixSum !== null ? PALETTE.brass : PALETTE.borderStrong,
        fg: snap.prefixSum !== null ? PALETTE.brassBright : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: fitFontSize(statLabel, statW - 18, 10.8, 8.2, true),
        fontWeight: 700,
    });

    // Sorted prefixSet pills
    let px = 52;
    const py = midY + 72;
    const showList = prefixList.slice(0, 12);
    showList.forEach((pVal) => {
        const txt = String(pVal);
        const pw = Math.max(48, estTextWidth(txt, 12, true) + 22);
        if (px + pw > 868) return;
        const isHit = foundPrefix !== null && pVal === foundPrefix;
        const isNew = snap.insertedPrefix !== null && pVal === snap.insertedPrefix;
        drawPill(svg, px + pw / 2, py, pw, 30, txt, {
            fill: isHit ? PALETTE.emeraldBg : isNew ? PALETTE.tealBg : PALETTE.indigoBg,
            border: isHit ? PALETTE.emerald : isNew ? PALETTE.teal : PALETTE.indigo,
            fg: isHit ? PALETTE.emerald : isNew ? PALETTE.tealBright : PALETTE.text,
            fontFamily: FONT_MONO,
            fontSize: 12,
            fontWeight: 700,
            icon: isHit ? "check" : null,
        });
        if (isHit) {
            svg.appendChild(svgEl("text", { x: px + pw / 2, y: py + 24, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 9.4, "text-anchor": "middle", "dominant-baseline": "central" }, "*it"));
        }
        px += pw + 10;
    });
    if (prefixList.length > showList.length) {
        svg.appendChild(svgEl("text", { x: Math.min(840, px + 6), y: py, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "dominant-baseline": "central" }, `+${prefixList.length - showList.length} more`));
    }

    // Formula summary bar inside middle card
    drawCard(svg, 52, midY + 112, 816, 36, snap.updatedBest ? PALETTE.emerald : PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl(
            "text",
            { x: 460, y: midY + 130, fill: snap.updatedBest ? PALETTE.emerald : snap.formulaColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.formulaText || "", 780, 12, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
            snap.formulaText || "Scanning column bands to find max rectangle sum <= k"
        )
    );

    // 4. Bottom Return Card
    const retCy = retY + 35;
    drawCard(svg, 32, retY, 856, 70, snap.isComplete ? PALETTE.emerald : PALETTE.border, snap.isComplete ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    const bestLabel = bestSum === null ? "bestSum = INT_MIN" : `bestSum = ${bestSum}`;
    drawPill(svg, 240, retCy, 206, 36, bestLabel, {
        fill: bestSum !== null && snap.isComplete ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: bestSum !== null && snap.isComplete ? PALETTE.emerald : PALETTE.borderStrong,
        fg: bestSum !== null && snap.isComplete ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 13.5,
        fontWeight: 700,
        icon: snap.isComplete ? "check" : null,
    });
    const rectInfo = bestRect ? `best rect: rows [${bestRect.r0}..${bestRect.r1}], cols [${bestRect.c0}..${bestRect.c1}]` : "no valid rectangle yet";
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.6, "text-anchor": "end", "dominant-baseline": "central" }, rectInfo));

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
                    host.appendChild(renderMaxRectSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 363,
    title: "363. Max Sum of Rectangle No Larger Than K",
    subtitle:
        "Fixes column band `[left..right]`, compresses into 1D `rowSums`, and queries `prefixSet.lower_bound(prefixSum - k)` to keep sum `<= k`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { matrix: "[[1,0,1],[0,-2,3]]", k: 2 } },
        { name: "Example 2", input: { matrix: "[[2,2,-1]]", k: 3 } },
        { name: "All Negative", input: { matrix: "[[-3,-1],[-2,-4]]", k: -2 } },
        { name: "3×3 Tight Bound", input: { matrix: "[[5,-4,-3],[4,-2,2],[-1,3,-2]]", k: 5 } },
    ],
    fields: [
        {
            key: "matrix",
            label: "matrix (JSON [[...]] or rows separated by ;)",
            type: "text",
            placeholder: "[[1,0,1],[0,-2,3]]",
        },
        {
            key: "k",
            label: "k (upper bound)",
            type: "number",
            placeholder: "2",
        },
    ],
    code: [
        "int maxSumSubmatrix(vector<vector<int>>& matrix, int k) {",
        "    int rows = matrix.size(), cols = matrix[0].size();",
        "    int bestSum = INT_MIN;",
        "    for (int left = 0; left < cols; ++left) {",
        "        vector<int> rowSums(rows);",
        "        for (int right = left; right < cols; ++right) {",
        "            for (int row = 0; row < rows; ++row)",
        "                rowSums[row] += matrix[row][right];",
        "            set<int> prefixSet = {0};",
        "            int prefixSum = 0;",
        "            for (int rowSum : rowSums) {",
        "                prefixSum += rowSum;",
        "                auto it = prefixSet.lower_bound(prefixSum - k);",
        "                if (it != end(prefixSet))",
        "                    bestSum = max(bestSum, prefixSum - *it);",
        "                prefixSet.insert(prefixSum);",
        "            }",
        "        }",
        "    }",
        "    return bestSum;",
        "}",
    ],
    randomInput() {
        const rows = 2 + Math.floor(Math.random() * 2);
        const cols = 2 + Math.floor(Math.random() * 3);
        const matrix = [];
        let minCell = Infinity;
        for (let r = 0; r < rows; r += 1) {
            const row = [];
            for (let c = 0; c < cols; c += 1) {
                const v = Math.floor(Math.random() * 10) - 4;
                row.push(v);
                if (v < minCell) minCell = v;
            }
            matrix.push(row);
        }
        const k = Math.max(minCell, Math.floor(Math.random() * 8) - 1);
        return { matrix: JSON.stringify(matrix), k };
    },
    trace(input) {
        const matrix = parseMatrix(input?.matrix);
        const k = input?.k;
        if (!Number.isInteger(k)) {
            throw new Error("k must be an integer.");
        }

        const rows = matrix.length;
        const cols = matrix[0].length;
        const totalInner = ((cols * (cols + 1)) / 2) * rows;
        const compactMode = totalInner > 140;

        const steps = [];
        let bestSum = null;
        let bestRect = null;

        steps.push(
            makeStep(
                "Initialize bestSum = INT_MIN",
                `Matrix is ${rows}×${cols} with upper bound k = ${k}.`,
                {
                    matrix,
                    k,
                    left: null,
                    right: null,
                    rowSums: new Array(rows).fill(0),
                    activeRow: null,
                    subStartRow: null,
                    prefixList: [0],
                    prefixSum: null,
                    targetLow: null,
                    foundPrefix: null,
                    insertedPrefix: null,
                    bestSum,
                    bestRect,
                    updatedBest: false,
                    formulaText: "Ready: iterate column pairs [left..right]",
                    formulaColor: PALETTE.textMuted,
                    badgeText: "INIT",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    isComplete: false,
                }
            )
        );

        for (let left = 0; left < cols; left += 1) {
            const rowSums = new Array(rows).fill(0);
            for (let right = left; right < cols; right += 1) {
                for (let r = 0; r < rows; r += 1) rowSums[r] += matrix[r][right];

                // Track prefix -> earliest row index for highlighting exact rectangle
                const prefixMap = new Map([[0, -1]]);
                const sortedPrefixes = () => [...prefixMap.keys()].sort((a, b) => a - b);
                let prefixSum = 0;

                for (let r = 0; r < rows; r += 1) {
                    prefixSum += rowSums[r];
                    const targetLow = prefixSum - k;
                    const ordered = sortedPrefixes();
                    let found = null;
                    for (const p of ordered) {
                        if (p >= targetLow) {
                            found = p;
                            break;
                        }
                    }

                    let updatedBest = false;
                    let candidate = null;
                    if (found !== null) {
                        candidate = prefixSum - found;
                        if (bestSum === null || candidate > bestSum) {
                            bestSum = candidate;
                            bestRect = { r0: prefixMap.get(found) + 1, r1: r, c0: left, c1: right };
                            updatedBest = true;
                        }
                    }

                    const subStartRow = found !== null ? prefixMap.get(found) + 1 : null;
                    if (!prefixMap.has(prefixSum)) prefixMap.set(prefixSum, r);

                    if (!compactMode || updatedBest || r === rows - 1) {
                        const formulaText =
                            found !== null
                                ? `lower_bound(${targetLow}) = ${found}  ->  candidate = ${prefixSum} - (${found}) = ${candidate}${updatedBest ? "  (NEW BEST!)" : ""}`
                                : `lower_bound(${targetLow}) = end  (no valid prefix >= ${targetLow})`;

                        if (steps.length < 178) {
                            steps.push(
                                makeStep(
                                    `cols [${left}..${right}], row ${r}: ${updatedBest ? `new best ${bestSum}` : found !== null ? `cand ${candidate}` : "miss"}`,
                                    formulaText,
                                    {
                                        matrix,
                                        k,
                                        left,
                                        right,
                                        rowSums: [...rowSums],
                                        activeRow: r,
                                        subStartRow,
                                        prefixList: sortedPrefixes(),
                                        prefixSum,
                                        targetLow,
                                        foundPrefix: found,
                                        insertedPrefix: prefixSum,
                                        bestSum,
                                        bestRect: bestRect ? { ...bestRect } : null,
                                        updatedBest,
                                        formulaText,
                                        formulaColor: found !== null ? PALETTE.tealBright : PALETTE.crimsonBright,
                                        badgeText: updatedBest ? `BEST ${bestSum}` : found !== null ? "CHECK" : "NO HIT",
                                        badgeTone: updatedBest ? "emerald" : found !== null ? "teal" : "crimson",
                                        badgeIcon: updatedBest ? "check" : found !== null ? null : "cross",
                                        isComplete: false,
                                    }
                                )
                            );
                        }
                    }
                }
            }
        }

        bestSum ??= -2147483648; // INT_MIN when no rectangle qualifies.
        steps.push(
            makeStep(
                `Complete: return ${bestSum}`,
                bestRect
                    ? `Best rectangle sum <= ${k} is ${bestSum} at rows [${bestRect.r0}..${bestRect.r1}], cols [${bestRect.c0}..${bestRect.c1}].`
                    : `Finished scanning all column bands; bestSum = ${bestSum}.`,
                {
                    matrix,
                    k,
                    left: null,
                    right: null,
                    rowSums: new Array(rows).fill(0),
                    activeRow: null,
                    subStartRow: null,
                    prefixList: [0],
                    prefixSum: null,
                    targetLow: null,
                    foundPrefix: null,
                    insertedPrefix: null,
                    bestSum,
                    bestRect: bestRect ? { ...bestRect } : null,
                    updatedBest: false,
                    formulaText: `return bestSum = ${bestSum}`,
                    formulaColor: PALETTE.emerald,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    isComplete: true,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: bestSum, computationComplete: true });
        return steps;
    },
};
