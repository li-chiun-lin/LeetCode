/**
 * Interactive GIF-parity atelier SVG visualization for LeetCode #6: Zigzag Conversion.
 * Grounded strictly in `0/6. Zigzag Conversion.md`:
 *   - vector<string> rows(numRows, "");
 *   - int i = 0, rowIdx = 0;
 *   - Downward sweep: for rowIdx = 0 .. numRows - 1 while i < s.size()
 *   - Diagonal upward sweep: for rowIdx = numRows - 2 .. 1 while i < s.size()
 *   - Concatenate rows[0..numRows-1] into result.
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const ROW_THEMES = [
    { name: "rows[0]", fg: "#e8b45c", border: "#d9a04e", fill: "#282115", glow: "#4a381a", tone: "brass" },
    { name: "rows[1]", fg: "#5ed2c5", border: "#4db8ac", fill: "#12282a", glow: "#1a4446", tone: "teal" },
    { name: "rows[2]", fg: "#f48e82", border: "#e87a6e", fill: "#2d181b", glow: "#4e2326", tone: "crimson" },
    { name: "rows[3]", fg: "#9cb9ec", border: "#7c9eda", fill: "#162134", glow: "#223454", tone: "indigo" },
    { name: "rows[4]", fg: "#8bd4a8", border: "#5aa87b", fill: "#15271f", glow: "#1f3e30", tone: "emerald" },
    { name: "rows[5]", fg: "#e6b873", border: "#c48d3f", fill: "#2a2013", glow: "#44321c", tone: "brass" },
    { name: "rows[6]", fg: "#d6a4e0", border: "#ad72ba", fill: "#251829", glow: "#3d2645", tone: "indigo" },
    { name: "rows[7]", fg: "#a6bfd6", border: "#7592ad", fill: "#17222d", glow: "#243647", tone: "neutral" },
];

function getRowTheme(r) {
    return ROW_THEMES[r % ROW_THEMES.length];
}

function computeZigzagPositions(n, numRows) {
    const coords = [];
    const phases = [];
    let i = 0;
    let col = 0;
    while (i < n) {
        let rowIdx = 0;
        while (rowIdx < numRows && i < n) {
            coords.push({ r: rowIdx, c: col });
            phases.push("DOWN");
            rowIdx += 1;
            i += 1;
        }
        rowIdx = numRows - 2;
        while (rowIdx >= 1 && i < n) {
            col += 1;
            coords.push({ r: rowIdx, c: col });
            phases.push("UP");
            rowIdx -= 1;
            i += 1;
        }
        col += 1;
    }
    const totalCols = Math.max(
        1,
        coords.reduce((acc, p) => Math.max(acc, p.c + 1), 0)
    );
    return { coords, phases, totalCols };
}

function computeStripLayout(n, maxInnerW, baseW, baseH, baseGap, canvasW = 920) {
    if (n <= 0) {
        return { tileW: baseW, tileH: baseH, gap: baseGap, totalW: 0, startX: canvasW / 2 };
    }
    const needed = n * baseW + (n - 1) * baseGap;
    if (needed <= maxInnerW) {
        return { tileW: baseW, tileH: baseH, gap: baseGap, totalW: needed, startX: (canvasW - needed) / 2 };
    }
    const gap = n > 24 ? 3 : n > 18 ? 4 : 5;
    const tileW = Math.max(20, Math.floor((maxInnerW - (n - 1) * gap) / n));
    const tileH = Math.min(baseH, Math.max(28, Math.round(baseH - (baseW - tileW) * 0.25)));
    const totalW = n * tileW + (n - 1) * gap;
    return { tileW, tileH, gap, totalW, startX: (canvasW - totalW) / 2 };
}

function formatChar(ch) {
    if (ch === " ") return "' '";
    return `'${ch}'`;
}

function renderZigzagSvg(snap) {
    const {
        chars,
        numRows,
        coords,
        totalCols,
        rowCols,
        finalRows,
        finalResult,
        rowOffsets,
        phase,
        placedCount,
        activeK,
        sweepDir,
        activeRowSweep,
        revealedInRow,
        resultLen,
        stepLabel,
        statusText,
    } = snap;

    const W = 920;
    const padX = 32;
    const innerW = W - padX * 2;
    const n = chars.length;

    // Header badge matching exact two-sweep phases
    let badgeText = "TWO-SWEEP SIM";
    let badgeTone = "neutral";
    let badgeIcon = null;
    if (phase === "done") {
        badgeText = "COMPLETE";
        badgeTone = "emerald";
        badgeIcon = "check";
    } else if (phase === "concat" && activeRowSweep >= 0) {
        const rc = getRowTheme(activeRowSweep);
        badgeText = `JOIN ${rc.name}`;
        badgeTone = rc.tone;
        badgeIcon = null;
    } else if (sweepDir === "DOWN") {
        badgeText = "SWEEP DOWN";
        badgeTone = "brass";
        badgeIcon = "down";
    } else if (sweepDir === "UP") {
        badgeText = "DIAGONAL UP";
        badgeTone = "crimson";
        badgeIcon = "up_right";
    }

    // Dynamic vertical layout (exact 920x520 parity for numRows <= 3)
    const inY = 66;
    const inH = 66;
    const midY = 150;
    const rowStep =
        numRows <= 2 ? 68 : numRows === 3 ? 65 : numRows === 4 ? 60 : numRows === 5 ? 56 : numRows === 6 ? 54 : numRows === 7 ? 50 : 48;
    const bandH = Math.min(56, Math.max(38, rowStep - 8));
    const bufH = Math.min(52, Math.max(38, rowStep - 8));
    const midH = numRows <= 3 ? 244 : Math.max(244, 40 + 16 + numRows * rowStep);

    const gridX0 = padX;
    const gridW = 560;
    const gridX1 = gridX0 + gridW;
    const bufX0 = gridX1 + 18;
    const bufX1 = W - padX;
    const bufW = bufX1 - bufX0;

    const resY = midY + midH + 18;
    const resH = 86;
    const totalH = resY + resH + 22;

    const svg = createAtelierCanvas(W, totalH, `Zigzag Conversion state: ${badgeText}`);

    // 1. Header
    drawAtelierHeader(svg, {
        title: "6. Zigzag Conversion",
        subtitle: `|  numRows = ${numRows}  |  Two-sweep row buffers`,
        badgeText,
        badgeTone,
        badgeIcon,
        width: W,
    });

    // 2. Top Card: INPUT STRING s
    drawCard(svg, padX, inY, innerW, inH, PALETTE.border, 1.3, PALETTE.card, 10);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: padX + 14,
                y: inY + 14,
                fill: PALETTE.brass,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "INPUT STRING  s"
        )
    );
    if (stepLabel) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: W - padX - 14,
                    y: inY + 14,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(stepLabel, 540, 12, 9.2, true),
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                stepLabel
            )
        );
    }

    const inStrip = computeStripLayout(n, innerW - 28, 38, 34, 6, W);
    const inCy = inY + inH / 2 + 8;
    const inCenter = (k) => [inStrip.startX + k * (inStrip.tileW + inStrip.gap) + inStrip.tileW / 2, inCy];
    const inFontBase = inStrip.tileW >= 32 ? 16 : inStrip.tileW >= 25 ? 14 : 12;

    for (let k = 0; k < n; k += 1) {
        const ch = chars[k];
        const [cx, cy] = inCenter(k);
        const x0 = cx - inStrip.tileW / 2;
        const y0 = cy - inStrip.tileH / 2;
        const rc = getRowTheme(coords[k].r);

        let fill = PALETTE.cardInner;
        let out = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.1;

        if (k === activeK && phase === "place") {
            svg.appendChild(
                svgEl("rect", {
                    x: x0 - 3,
                    y: y0 - 3,
                    width: inStrip.tileW + 6,
                    height: inStrip.tileH + 6,
                    rx: 8,
                    fill: "none",
                    stroke: rc.glow,
                    "stroke-width": 3,
                })
            );
            fill = rc.glow;
            out = rc.border;
            fg = "#fffaf0";
            bw = 2.0;
        } else if (k < placedCount) {
            fill = PALETTE.cardInner;
            out = PALETTE.border;
            fg = PALETTE.textSubtle;
            bw = 1.0;
        }

        svg.appendChild(
            svgEl("rect", {
                x: x0,
                y: y0,
                width: inStrip.tileW,
                height: inStrip.tileH,
                rx: 6,
                fill,
                stroke: out,
                "stroke-width": bw,
            })
        );
        if (ch === " ") {
            svg.appendChild(
                svgEl("line", {
                    x1: cx - inStrip.tileW * 0.22,
                    y1: cy + inStrip.tileH * 0.22,
                    x2: cx + inStrip.tileW * 0.22,
                    y2: cy + inStrip.tileH * 0.22,
                    stroke: fg,
                    "stroke-width": 1.3,
                    "stroke-opacity": 0.45,
                    "stroke-linecap": "round",
                })
            );
        } else {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(ch, inStrip.tileW - 4, inFontBase, 9.5, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    ch
                )
            );
        }
    }

    // 3. Middle-Left Card: ZIGZAG PATH
    drawCard(svg, gridX0, midY, gridW, midH, PALETTE.border, 1.3, PALETTE.card, 10);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: gridX0 + 14,
                y: midY + 16,
                fill: PALETTE.brass,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "ZIGZAG PATH"
        )
    );
    if (statusText) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: gridX1 - 14,
                    y: midY + 16,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(statusText, 380, 11.5, 9.0, true),
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                statusText
            )
        );
    }

    // Grid coordinates scaled cleanly to fit band width and row height
    const bandX0 = gridX0 + 42;
    const bandX1 = gridX1 - 16;
    const bandW = bandX1 - bandX0;
    const usableW = bandW - 16;
    const maxCellSize = Math.min(50, bandH - 6);

    let cellW = maxCellSize;
    let colStep = 0;
    if (totalCols > 1) {
        if (totalCols <= 7 && (totalCols - 1) * 70 + maxCellSize <= usableW) {
            colStep = 70;
            cellW = maxCellSize;
        } else {
            const minGap = totalCols > 20 ? 2 : totalCols > 12 ? 4 : 8;
            cellW = Math.min(maxCellSize, Math.max(14, Math.floor((usableW - (totalCols - 1) * minGap) / totalCols)));
            colStep = (usableW - cellW) / (totalCols - 1);
            if (colStep > 70) colStep = 70;
        }
    }
    const cellH = totalCols > 15 ? Math.min(maxCellSize, Math.max(cellW, Math.min(30, cellW + 10))) : cellW;
    const cellRx = Math.min(10, Math.max(4, Math.round(cellW * 0.2)));
    const cellFontSize = cellW >= 42 ? 21 : cellW >= 32 ? 17 : cellW >= 24 ? 14 : cellW >= 18 ? 11.5 : 9.8;

    const gridContentW = (totalCols - 1) * colStep;
    const gridContentH = (numRows - 1) * rowStep;
    const gridOriginX = (bandX0 + bandX1) / 2 - gridContentW / 2;
    const gridOriginY = (midY + 38 + (midY + midH - 14)) / 2 - gridContentH / 2;
    const gridCenter = (r, c) => [gridOriginX + c * colStep, gridOriginY + r * rowStep];

    let concatBeamRight = null;
    let concatBeamY = null;
    let concatBeamColor = null;

    // Horizontal row bands + row labels
    for (let r = 0; r < numRows; r += 1) {
        const rc = getRowTheme(r);
        const [, gy] = gridCenter(r, 0);
        const isSweepRow = phase === "concat" && r === activeRowSweep;
        svg.appendChild(
            svgEl("rect", {
                x: bandX0,
                y: gy - bandH / 2,
                width: bandW,
                height: bandH,
                rx: 8,
                fill: rc.border,
                "fill-opacity": isSweepRow ? "0.22" : "0.08",
            })
        );

        // Synced row sweep outline during concatenation
        if (isSweepRow && revealedInRow > 0 && rowCols[r].length > 0) {
            const lastCol = rowCols[r][Math.min(revealedInRow, rowCols[r].length) - 1];
            const [lastGx] = gridCenter(r, lastCol);
            const rightEdge = Math.min(bandX1, lastGx + cellW / 2 + 6);
            svg.appendChild(
                svgEl("rect", {
                    x: bandX0,
                    y: gy - bandH / 2,
                    width: Math.max(12, rightEdge - bandX0),
                    height: bandH,
                    rx: 8,
                    fill: "none",
                    stroke: rc.fg,
                    "stroke-width": 2.0,
                    "stroke-opacity": 0.9,
                })
            );
            concatBeamRight = rightEdge;
            concatBeamY = gy;
            concatBeamColor = rc.fg;
        }

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: gridX0 + 24,
                    y: gy,
                    fill: rc.fg,
                    "font-family": FONT_MONO,
                    "font-size": numRows <= 5 ? 14 : 12.5,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `r${r}`
            )
        );
    }

    // Subtle placeholder dots along zigzag path
    for (let k = 0; k < n; k += 1) {
        const [gx, gy] = gridCenter(coords[k].r, coords[k].c);
        svg.appendChild(svgEl("circle", { cx: gx, cy: gy, r: totalCols > 18 ? 2 : 3, fill: PALETTE.border }));
    }

    // Crimson zigzag connector lines across placed nodes
    if (placedCount >= 2) {
        for (let k = 1; k < placedCount; k += 1) {
            const p0 = gridCenter(coords[k - 1].r, coords[k - 1].c);
            const p1 = gridCenter(coords[k].r, coords[k].c);
            const isNewestSeg = phase === "place" && k === activeK;
            svg.appendChild(
                svgEl("line", {
                    x1: p0[0],
                    y1: p0[1],
                    x2: p1[0],
                    y2: p1[1],
                    stroke: isNewestSeg ? PALETTE.brassBright : PALETTE.crimson,
                    "stroke-width": isNewestSeg ? 3.1 : totalCols > 18 ? 1.8 : 2.6,
                    "stroke-opacity": isNewestSeg ? 0.95 : 0.72,
                    "stroke-linecap": "round",
                })
            );
        }
    }

    // Placed grid cells
    const rowSeen = Array(numRows).fill(0);
    for (let k = 0; k < placedCount; k += 1) {
        const { r, c } = coords[k];
        const idxInRow = rowSeen[r];
        rowSeen[r] += 1;
        const rc = getRowTheme(r);
        const [gx, gy] = gridCenter(r, c);
        const isActiveNode = phase === "place" && k === activeK;
        const isConcatRevealed = phase === "concat" && r === activeRowSweep && idxInRow < revealedInRow;
        const isDone = phase === "done";

        const x0 = gx - cellW / 2;
        const y0 = gy - cellH / 2;

        if (isActiveNode) {
            svg.appendChild(
                svgEl("rect", {
                    x: x0 - 4,
                    y: y0 - 4,
                    width: cellW + 8,
                    height: cellH + 8,
                    rx: cellRx + 3,
                    fill: "none",
                    stroke: PALETTE.brassGlow,
                    "stroke-width": 4,
                })
            );
        } else if (isConcatRevealed) {
            svg.appendChild(
                svgEl("rect", {
                    x: x0 - 3,
                    y: y0 - 3,
                    width: cellW + 6,
                    height: cellH + 6,
                    rx: cellRx + 2,
                    fill: "none",
                    stroke: rc.glow,
                    "stroke-width": 3,
                })
            );
        }

        const fill = isActiveNode || isConcatRevealed ? rc.glow : rc.fill;
        const out = isDone ? PALETTE.emerald : isActiveNode ? PALETTE.brassBright : isConcatRevealed ? rc.fg : rc.border;
        const lw = isActiveNode || isConcatRevealed ? 2.4 : 1.7;
        const fg = isActiveNode || isConcatRevealed ? "#fffaf2" : rc.fg;

        svg.appendChild(
            svgEl("rect", {
                x: x0,
                y: y0,
                width: cellW,
                height: cellH,
                rx: cellRx,
                fill,
                stroke: out,
                "stroke-width": lw,
            })
        );

        const ch = chars[k];
        if (ch === " ") {
            svg.appendChild(
                svgEl("line", {
                    x1: gx - cellW * 0.22,
                    y1: gy + cellH * 0.2,
                    x2: gx + cellW * 0.22,
                    y2: gy + cellH * 0.2,
                    stroke: fg,
                    "stroke-width": 1.4,
                    "stroke-opacity": 0.5,
                    "stroke-linecap": "round",
                })
            );
        } else {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: gx,
                        y: gy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": cellFontSize,
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    ch
                )
            );
        }
    }

    // 4. Middle-Right Card: ROW BUFFERS
    drawCard(svg, bufX0, midY, bufW, midH, PALETTE.border, 1.3, PALETTE.card, 10);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: bufX0 + 14,
                y: midY + 16,
                fill: PALETTE.brass,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "ROW BUFFERS"
        )
    );

    const curRows = Array(numRows).fill("");
    for (let k = 0; k < placedCount; k += 1) {
        curRows[coords[k].r] += chars[k];
    }

    const activeRow = phase === "place" && activeK >= 0 ? coords[activeK].r : activeRowSweep;
    const bufInnerX0 = bufX0 + 14;
    const bufInnerW = bufW - 28;
    const bufInnerRight = bufInnerX0 + bufInnerW;
    const compactBuf = bufH < 46;

    for (let r = 0; r < numRows; r += 1) {
        const rc = getRowTheme(r);
        const [, gy] = gridCenter(r, 0);
        const by0 = gy - bufH / 2;
        const isHi = r === activeRow;
        const isDone = phase === "done";

        if (isHi && !isDone) {
            svg.appendChild(
                svgEl("rect", {
                    x: bufInnerX0 - 2.5,
                    y: by0 - 2.5,
                    width: bufInnerW + 5,
                    height: bufH + 5,
                    rx: 10,
                    fill: "none",
                    stroke: rc.glow,
                    "stroke-width": 3,
                })
            );
        }

        drawCard(
            svg,
            bufInnerX0,
            by0,
            bufInnerW,
            bufH,
            isDone ? PALETTE.emerald : isHi ? rc.border : PALETTE.border,
            isHi ? 2.1 : 1.1,
            isHi ? rc.glow : PALETTE.cardInner,
            8
        );

        const topTextY = by0 + (compactBuf ? 12 : 14);
        const botTextY = by0 + bufH - (compactBuf ? 12 : 16);

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: bufInnerX0 + 12,
                    y: topTextY,
                    fill: rc.fg,
                    "font-family": FONT_MONO,
                    "font-size": compactBuf ? 10 : 11,
                    "font-weight": 700,
                    "dominant-baseline": "central",
                },
                `rows[${r}]`
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: bufInnerRight - 10,
                    y: topTextY,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": compactBuf ? 9.5 : 10.5,
                    "font-weight": 600,
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                `len=${curRows[r].length}`
            )
        );

        const valStr = `"${curRows[r]}"`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: bufInnerX0 + 12,
                    y: botTextY,
                    fill: curRows[r] ? PALETTE.text : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, bufInnerW - 22, compactBuf ? 12.5 : 15, 7.6, true),
                    "font-weight": 700,
                    "dominant-baseline": "central",
                },
                valStr
            )
        );
    }

    // 5. Bottom Card: CONCATENATED RESULT
    const resOutline = phase === "done" ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, padX, resY, innerW, resH, resOutline, phase === "done" ? 1.8 : 1.3, PALETTE.card, 10);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: padX + 14,
                y: resY + 15,
                fill: phase === "done" ? PALETTE.emerald : PALETTE.brass,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "CONCATENATED RESULT"
        )
    );
    const rightResLabel = phase === "done" ? `"${finalResult}"` : `${resultLen} / ${finalResult.length} chars`;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: W - padX - 14,
                y: resY + 15,
                fill: phase === "done" ? PALETTE.emerald : PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(rightResLabel, 560, 14, 9.0, true),
                "font-weight": 700,
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            rightResLabel
        )
    );

    const resStrip = computeStripLayout(finalResult.length, innerW - 28, 38, 36, 6, W);
    const resCy = resY + 49;
    const resFontBase = resStrip.tileW >= 32 ? 18 : resStrip.tileW >= 25 ? 15 : 12.5;

    for (let idx = 0; idx < finalResult.length; idx += 1) {
        const rx = resStrip.startX + idx * (resStrip.tileW + resStrip.gap) + resStrip.tileW / 2;
        const x0 = rx - resStrip.tileW / 2;
        const y0 = resCy - resStrip.tileH / 2;
        const ownerR = rowOffsets.findIndex(([lo, hi]) => lo <= idx && idx < hi);
        const rc = getRowTheme(Math.max(0, ownerR));

        if (idx < resultLen) {
            const isActiveJoin = phase === "concat" && ownerR === activeRowSweep;
            svg.appendChild(
                svgEl("rect", {
                    x: x0,
                    y: y0,
                    width: resStrip.tileW,
                    height: resStrip.tileH,
                    rx: 6,
                    fill: isActiveJoin ? rc.glow : rc.fill,
                    stroke: isActiveJoin ? rc.fg : rc.border,
                    "stroke-width": isActiveJoin ? 2.1 : 1.7,
                })
            );
            const ch = finalResult[idx];
            const fg = isActiveJoin ? "#fffaf2" : rc.fg;
            if (ch === " ") {
                svg.appendChild(
                    svgEl("line", {
                        x1: rx - resStrip.tileW * 0.22,
                        y1: resCy + resStrip.tileH * 0.22,
                        x2: rx + resStrip.tileW * 0.22,
                        y2: resCy + resStrip.tileH * 0.22,
                        stroke: fg,
                        "stroke-width": 1.3,
                        "stroke-opacity": 0.45,
                        "stroke-linecap": "round",
                    })
                );
            } else {
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: rx,
                            y: resCy,
                            fill: fg,
                            "font-family": FONT_MONO,
                            "font-size": fitFontSize(ch, resStrip.tileW - 4, resFontBase, 9.5, true),
                            "font-weight": 700,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        ch
                    )
                );
            }
        } else {
            svg.appendChild(
                svgEl("rect", {
                    x: x0,
                    y: y0,
                    width: resStrip.tileW,
                    height: resStrip.tileH,
                    rx: 6,
                    fill: PALETTE.cardInner,
                    stroke: PALETTE.border,
                    "stroke-width": 1,
                })
            );
            svg.appendChild(svgEl("circle", { cx: rx, cy: resCy, r: 2.2, fill: PALETTE.borderStrong }));
        }
    }

    // Crisp colored underline bracket bars per row
    if (resultLen > 0) {
        const barY = resCy + resStrip.tileH / 2 + 7;
        for (let r = 0; r < numRows; r += 1) {
            const [lo, hi] = rowOffsets[r];
            const visHi = Math.min(hi, resultLen);
            if (visHi <= lo) continue;
            const rc = getRowTheme(r);
            const bx0 = resStrip.startX + lo * (resStrip.tileW + resStrip.gap);
            const bx1 = resStrip.startX + (visHi - 1) * (resStrip.tileW + resStrip.gap) + resStrip.tileW;
            svg.appendChild(
                svgEl("line", {
                    x1: bx0,
                    y1: barY,
                    x2: bx1,
                    y2: barY,
                    stroke: rc.border,
                    "stroke-width": 2.4,
                    "stroke-linecap": "round",
                })
            );
        }
    }

    // 6. Top-Layer Arcs & Transfer Beams (drawn AFTER all cards so nothing clips them)
    if (phase === "place" && activeK >= 0) {
        const { r, c } = coords[activeK];
        const rc = getRowTheme(r);
        const [sx, sy] = inCenter(activeK);
        const [tx, ty] = gridCenter(r, c);
        const p0 = [sx, sy + inStrip.tileH / 2 + 2];
        const p2 = [tx, ty - cellH / 2 - 2];
        const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2 - 12];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;

        const arcG = svgEl("g", { class: "pv-atelier-beam" });
        arcG.appendChild(
            svgEl("path", {
                d,
                fill: "none",
                stroke: rc.glow,
                "stroke-width": 6,
                "stroke-opacity": 0.65,
                "stroke-linecap": "round",
            })
        );
        arcG.appendChild(
            svgEl("path", {
                d,
                fill: "none",
                stroke: rc.fg,
                "stroke-width": 2.1,
                "stroke-dasharray": "6 4",
                "stroke-linecap": "round",
            })
        );
        arcG.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 3.4, fill: rc.fg }));
        drawArrowhead(arcG, quadBezierPoint(p0, p1, p2, 0.86), p2, rc.fg, 8.2, 4.4);
        svg.appendChild(arcG);

        // Subtle horizontal transfer indicator from active cell to owning row buffer if room allows
        const rowRight = bandX1;
        const beamG = svgEl("g", { class: "pv-atelier-beam" });
        const [, gy] = gridCenter(r, 0);
        const bp0 = [Math.min(rowRight + 1, tx + cellW / 2 + 3), gy];
        const bp1 = [bufInnerX0 - 3, gy];
        if (bp1[0] - bp0[0] > 14 && tx + cellW / 2 < bandX1) {
            beamG.appendChild(
                svgEl("line", {
                    x1: bp0[0],
                    y1: bp0[1],
                    x2: bp1[0] - 6,
                    y2: bp1[1],
                    stroke: rc.border,
                    "stroke-width": 1.6,
                    "stroke-dasharray": "4 3",
                    "stroke-opacity": 0.72,
                    "stroke-linecap": "round",
                })
            );
            drawArrowhead(beamG, bp0, bp1, rc.fg, 6.8, 3.6);
            svg.appendChild(beamG);
        }
    } else if (phase === "concat" && concatBeamRight !== null && concatBeamY !== null && concatBeamColor !== null) {
        const bp0 = [concatBeamRight + 2, concatBeamY];
        const bp1 = [bufInnerX0 - 3, concatBeamY];
        if (bp1[0] - bp0[0] > 10) {
            const beamG = svgEl("g", { class: "pv-atelier-beam" });
            beamG.appendChild(
                svgEl("line", {
                    x1: bp0[0],
                    y1: bp0[1],
                    x2: bp1[0] - 5,
                    y2: bp1[1],
                    stroke: concatBeamColor,
                    "stroke-width": 2.4,
                    "stroke-linecap": "round",
                })
            );
            drawArrowhead(beamG, bp0, bp1, concatBeamColor, 7.6, 4.1);
            svg.appendChild(beamG);
        }
    }

    return svg;
}

function makeStep(title, note, activeLine, vars, snap) {
    return {
        title,
        note,
        activeLine,
        vars,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderZigzagSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 6,
    title: "6. Zigzag Conversion — Row Buffer Placement",
    subtitle:
        "Alternates downward (`rowIdx: 0` $\\to$ `numRows - 1`) and upward diagonal (`numRows - 2` $\\to$ `1`) passes, then joins `rows` into `result`.",
    stageOnly: true,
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

        const finalRows = Array(numRows).fill("");
        const rowCols = Array.from({ length: numRows }, () => []);
        for (let k = 0; k < chars.length; k += 1) {
            const { r, c } = coords[k];
            finalRows[r] += chars[k];
            rowCols[r].push(c);
        }
        const finalResult = finalRows.join("");

        const rowOffsets = [];
        let acc = 0;
        for (let r = 0; r < numRows; r += 1) {
            rowOffsets.push([acc, acc + finalRows[r].length]);
            acc += finalRows[r].length;
        }

        const baseSnap = {
            chars,
            numRows,
            coords,
            totalCols,
            rowCols,
            finalRows,
            finalResult,
            rowOffsets,
        };

        const steps = [];

        // 1. Intro step
        steps.push(
            makeStep(
                `Initialize rows with ${numRows} empty strings`,
                `Allocate vector<string> rows(${numRows}, "") and start at i = 0.`,
                0,
                { i: 0, numRows },
                {
                    ...baseSnap,
                    phase: "intro",
                    placedCount: 0,
                    activeK: -1,
                    sweepDir: "READY",
                    activeRowSweep: -1,
                    revealedInRow: 0,
                    resultLen: 0,
                    stepLabel: "i = 0",
                    statusText: numRows === 1 ? "Single row horizontal pass" : "Ready to sweep down",
                }
            )
        );

        // 2. Two-sweep placement matching 0/6. Zigzag Conversion.md
        let i = 0;
        while (i < chars.length) {
            let rowIdx = 0;
            while (rowIdx < numRows && i < chars.length) {
                const ch = chars[i];
                const curRow = rowIdx;
                const curI = i;
                const pos = coords[curI];
                rowIdx += 1;
                i += 1;

                steps.push(
                    makeStep(
                        `Downward: s[${curI}] = ${formatChar(ch)} -> rows[${curRow}]`,
                        `Vertical downward sweep places ${formatChar(ch)} at row ${curRow}, col ${pos.c}.`,
                        5,
                        { i: curI, rowIdx: curRow, char: ch },
                        {
                            ...baseSnap,
                            phase: "place",
                            placedCount: i,
                            activeK: curI,
                            sweepDir: "DOWN",
                            activeRowSweep: -1,
                            revealedInRow: 0,
                            resultLen: 0,
                            stepLabel: `i = ${curI}  |  ${formatChar(ch)} -> rows[${curRow}]`,
                            statusText: `rowIdx = ${curRow}, col = ${pos.c}`,
                        }
                    )
                );
            }

            rowIdx = numRows - 2;
            while (rowIdx >= 1 && i < chars.length) {
                const ch = chars[i];
                const curRow = rowIdx;
                const curI = i;
                const pos = coords[curI];
                rowIdx -= 1;
                i += 1;

                steps.push(
                    makeStep(
                        `Diagonal up: s[${curI}] = ${formatChar(ch)} -> rows[${curRow}]`,
                        `Diagonal upward sweep places ${formatChar(ch)} at row ${curRow}, col ${pos.c}.`,
                        8,
                        { i: curI, rowIdx: curRow, char: ch },
                        {
                            ...baseSnap,
                            phase: "place",
                            placedCount: i,
                            activeK: curI,
                            sweepDir: "UP",
                            activeRowSweep: -1,
                            revealedInRow: 0,
                            resultLen: 0,
                            stepLabel: `i = ${curI}  |  ${formatChar(ch)} -> rows[${curRow}]`,
                            statusText: `rowIdx = ${curRow}, col = ${pos.c}`,
                        }
                    )
                );
            }
        }

        // 3. Ready to concatenate transition step
        steps.push(
            makeStep(
                `All ${chars.length} characters placed — begin concatenation`,
                "Zigzag placement complete; join each rowStr in rows from top to bottom.",
                10,
                { placed: chars.length, result: "" },
                {
                    ...baseSnap,
                    phase: "mid",
                    placedCount: chars.length,
                    activeK: -1,
                    sweepDir: "READY",
                    activeRowSweep: -1,
                    revealedInRow: 0,
                    resultLen: 0,
                    stepLabel: `${chars.length} / ${chars.length} placed`,
                    statusText: "Zigzag complete - join rows",
                }
            )
        );

        // 4. Row-by-row concatenation sweep
        let runningLen = 0;
        for (let r = 0; r < numRows; r += 1) {
            const rowStr = finalRows[r];
            runningLen += rowStr.length;
            const statusTxt = rowStr.length > 0 ? `Append rows[${r}] = "${rowStr}"` : `rows[${r}] = "" (empty)`;
            steps.push(
                makeStep(
                    `Concatenate rows[${r}] = "${rowStr}"`,
                    `Append rows[${r}] (${rowStr.length} char${rowStr.length === 1 ? "" : "s"}) to result.`,
                    11,
                    { row: r, rowStr, result: finalResult.slice(0, runningLen) },
                    {
                        ...baseSnap,
                        phase: "concat",
                        placedCount: chars.length,
                        activeK: -1,
                        sweepDir: "READY",
                        activeRowSweep: r,
                        revealedInRow: rowStr.length,
                        resultLen: runningLen,
                        stepLabel: `Concat row ${r}`,
                        statusText: statusTxt,
                    }
                )
            );
        }

        // 5. Final complete step
        steps.push(
            makeStep(
                `Return "${finalResult}"`,
                `Joined rows[0..${numRows - 1}] top-to-bottom to produce result = "${finalResult}".`,
                12,
                { result: finalResult },
                {
                    ...baseSnap,
                    phase: "done",
                    placedCount: chars.length,
                    activeK: -1,
                    sweepDir: "READY",
                    activeRowSweep: -1,
                    revealedInRow: 0,
                    resultLen: chars.length,
                    stepLabel: "Done",
                    statusText: "Returned top-to-bottom",
                }
            )
        );

        Object.assign(steps.at(-1), { result: finalResult, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
