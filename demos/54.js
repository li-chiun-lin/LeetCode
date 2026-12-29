/**
 * Interactive Atelier SVG visualization for LeetCode #54: Spiral Matrix.
 * Grounded strictly in `0/54. Spiral Matrix.md`:
 *   - 4-direction table: right (0, 1), down (1, 0), left (0, -1), up (-1, 0)
 *   - Start at (0, 0), dirIdx = 0, layer = 0, result[0] = matrix[0][0]
 *   - Turn clockwise on layer walls; increment layer on left-wall turn before moving up.
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const DIR_NAMES = ["Right (0, 1)", "Down (1, 0)", "Left (0, -1)", "Up (-1, 0)"];
const DIR_SHORT = ["RIGHT", "DOWN", "LEFT", "UP"];
const DIRS = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
];
const DIR_TONES = [TONES.brass, TONES.teal, TONES.indigo, TONES.crimson];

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

function drawDirArrowIcon(parent, cx, cy, dirIdx, color, len = 6) {
    if (dirIdx === 0) {
        drawArrowSegment(parent, [cx - len, cy], [cx + len, cy], color, { width: 2, headLen: 5.5, headHalfW: 3.4 });
    } else if (dirIdx === 1) {
        drawArrowSegment(parent, [cx, cy - len], [cx, cy + len], color, { width: 2, headLen: 5.5, headHalfW: 3.4 });
    } else if (dirIdx === 2) {
        drawArrowSegment(parent, [cx + len, cy], [cx - len, cy], color, { width: 2, headLen: 5.5, headHalfW: 3.4 });
    } else {
        drawArrowSegment(parent, [cx, cy + len], [cx, cy - len], color, { width: 2, headLen: 5.5, headHalfW: 3.4 });
    }
}

function computeGridLayout(rowCount, colCount, boxX, boxY, boxW, boxH) {
    const padL = 72;
    const padR = 72;
    const padT = 56;
    const padB = 46;
    const availW = boxW - padL - padR;
    const availH = boxH - padT - padB;
    const gap = Math.max(4, Math.min(10, Math.floor(42 / Math.max(rowCount, colCount))));
    const maxDim = Math.max(rowCount, colCount);
    const idealCell = maxDim <= 2 ? 78 : maxDim <= 3 ? 68 : maxDim <= 4 ? 58 : maxDim <= 6 ? 46 : 36;
    const cellW = Math.floor((availW - (colCount - 1) * gap) / colCount);
    const cellH = Math.floor((availH - (rowCount - 1) * gap) / rowCount);
    const cell = Math.max(28, Math.min(idealCell, cellW, cellH));
    const gridW = colCount * cell + (colCount - 1) * gap;
    const gridH = rowCount * cell + (rowCount - 1) * gap;
    const originX = boxX + padL + (availW - gridW) / 2;
    const originY = boxY + padT + (availH - gridH) / 2;

    const cellRect = (r, c) => {
        const x = originX + c * (cell + gap);
        const y = originY + r * (cell + gap);
        return { x, y, w: cell, h: cell, cx: x + cell / 2, cy: y + cell / 2 };
    };

    return { rowCount, colCount, cell, gap, gridW, gridH, originX, originY, cellRect };
}

function computeResultLayout(total, cardX, cardY, cardW) {
    const innerW = cardW - 36;
    const perRow = total <= 12 ? Math.max(total, 1) : 16;
    const rows = Math.max(1, Math.ceil(total / perRow));
    const gap = total <= 12 ? 8 : 5;
    const tileW = Math.max(36, Math.min(58, Math.floor((innerW - (perRow - 1) * gap) / perRow)));
    const tileH = rows === 1 ? 38 : rows === 2 ? 34 : 30;
    const rowGap = 16;
    const cardH = 44 + rows * tileH + (rows - 1) * rowGap + 18;
    return { perRow, rows, gap, tileW, tileH, rowGap, cardH, startX: cardX + 18, startY: cardY + 42 };
}

function renderSpiralSvg(snap) {
    const W = 920;
    const { matrix, visited, path, curR, curC, prevR, prevC, dirIdx, layer, turned, done, result, wallInfo } = snap;
    const rowCount = matrix.length;
    const colCount = matrix[0].length;
    const total = rowCount * colCount;

    const stageY = 58;
    const stageH = rowCount >= 7 ? 386 : rowCount >= 5 ? 364 : 336;
    const narrY = stageY + stageH + 12;
    const narrH = 52;
    const resY = narrY + narrH + 12;
    const resLayout = computeResultLayout(total, 32, resY, 856);
    const totalH = resY + resLayout.cardH + 20;

    const svg = createAtelierCanvas(W, totalH, `Spiral Matrix: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // Left Card: Matrix Grid + Boundary Rails + Spiral Trail
    const leftX = 32;
    const leftW = 556;
    const activeTone = done ? TONES.emerald : DIR_TONES[dirIdx];
    drawCard(svg, leftX, stageY, leftW, stageH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: leftX + 18, y: stageY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "matrix")
    );
    svg.appendChild(
        svgEl("text", { x: leftX + 78, y: stageY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(${rowCount}×${colCount})`)
    );

    const layerTxt = done ? "ALL LAYERS PEELED" : `layer = ${layer}`;
    const layerPillW = Math.max(88, Math.ceil(estTextWidth(layerTxt, 10.5, true) + 20));
    drawPill(svg, leftX + leftW - 18 - layerPillW / 2, stageY + 20, layerPillW, 22, layerTxt, {
        fill: done ? PALETTE.emeraldBg : PALETTE.brassBg,
        border: done ? PALETTE.emerald : PALETTE.brass,
        fg: done ? PALETTE.emerald : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    const geom = computeGridLayout(rowCount, colCount, leftX, stageY + 24, leftW, stageH - 28);

    // Subtle matrix indices (placed neatly just outside cell box)
    for (let c = 0; c < colCount; c += 1) {
        const cx = geom.originX + c * (geom.cell + geom.gap) + geom.cell / 2;
        svg.appendChild(
            svgEl("text", { x: cx, y: geom.originY - 12, fill: c === curC && !done ? activeTone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": c === curC && !done ? 700 : 500, "text-anchor": "middle", "dominant-baseline": "central" }, String(c))
        );
    }
    for (let r = 0; r < rowCount; r += 1) {
        const cy = geom.originY + r * (geom.cell + geom.gap) + geom.cell / 2;
        svg.appendChild(
            svgEl("text", { x: geom.originX - 13, y: cy, fill: r === curR && !done ? activeTone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": r === curR && !done ? 700 : 500, "text-anchor": "end", "dominant-baseline": "central" }, String(r))
        );
    }

    // Cells base layer (backgrounds & borders)
    const activeTrailPts = path.map(([pr, pc]) => {
        const rect = geom.cellRect(pr, pc);
        return [rect.cx, rect.cy];
    });

    for (let r = 0; r < rowCount; r += 1) {
        for (let c = 0; c < colCount; c += 1) {
            const rect = geom.cellRect(r, c);
            const isCur = !done && r === curR && c === curC;
            const isVis = visited[r][c];
            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let bw = 1.2;

            if (done) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                bw = 1.3;
            } else if (isCur) {
                svg.appendChild(svgEl("rect", { x: rect.x - 3, y: rect.y - 3, width: rect.w + 6, height: rect.h + 6, rx: 11, fill: "none", stroke: activeTone.glow, "stroke-width": 3.5 }));
                fill = activeTone.fill;
                border = activeTone.border;
                bw = 2.2;
            } else if (isVis) {
                fill = "#16282a";
                border = PALETTE.teal;
                bw = 1.2;
            }
            svg.appendChild(svgEl("rect", { x: rect.x, y: rect.y, width: rect.w, height: rect.h, rx: geom.cell >= 46 ? 9 : 6, fill, stroke: border, "stroke-width": bw }));
        }
    }

    // Subtle spiral path trail behind numeric labels
    if (activeTrailPts.length >= 2) {
        const trailD = activeTrailPts.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(" ");
        svg.appendChild(svgEl("path", { d: trailD, fill: "none", stroke: done ? PALETTE.emeraldGlow : PALETTE.tealGlow, "stroke-width": geom.cell >= 46 ? 8 : 5, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.72 }));
        svg.appendChild(svgEl("path", { d: trailD, fill: "none", stroke: done ? PALETTE.emerald : PALETTE.teal, "stroke-width": geom.cell >= 46 ? 2.2 : 1.6, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.65 }));
    }

    // Directional active arrow from previous cell to current cell
    if (!done && prevR !== null && prevC !== null) {
        const pRect = geom.cellRect(prevR, prevC);
        const cRect = geom.cellRect(curR, curC);
        const dx = cRect.cx - pRect.cx;
        const dy = cRect.cy - pRect.cy;
        const dist = Math.hypot(dx, dy) || 1;
        const trim = Math.min(geom.cell * 0.28, dist * 0.28);
        const sPt = [pRect.cx + (dx / dist) * trim, pRect.cy + (dy / dist) * trim];
        const ePt = [cRect.cx - (dx / dist) * (trim * 0.7), cRect.cy - (dy / dist) * (trim * 0.7)];
        svg.appendChild(svgEl("line", { x1: sPt[0], y1: sPt[1], x2: ePt[0], y2: ePt[1], stroke: activeTone.glow, "stroke-width": 6.5, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("line", { x1: sPt[0], y1: sPt[1], x2: ePt[0], y2: ePt[1], stroke: activeTone.fg, "stroke-width": 2.4, "stroke-linecap": "round" }));
        drawArrowhead(svg, sPt, ePt, activeTone.fg, 7.5, 4.2);
    }

    // Glowing boundary wall markers (brass top/bottom rails, teal left/right rails)
    const topWall = layer;
    const bottomWall = rowCount - 1 - layer;
    const leftWall = layer;
    const rightWall = colCount - 1 - layer;
    const hasValidWalls = !done && topWall <= bottomWall && leftWall <= rightWall;

    if (hasValidWalls) {
        const xL = geom.originX + leftWall * (geom.cell + geom.gap) - 4;
        const xR = geom.originX + rightWall * (geom.cell + geom.gap) + geom.cell + 4;
        const yT = geom.originY + topWall * (geom.cell + geom.gap) - 4;
        const yB = geom.originY + bottomWall * (geom.cell + geom.gap) + geom.cell + 4;

        // Brass horizontal rails (top / bottom)
        const railG = svgEl("g");
        railG.appendChild(svgEl("line", { x1: xL, y1: yT, x2: xR, y2: yT, stroke: PALETTE.brassGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        railG.appendChild(svgEl("line", { x1: xL, y1: yT, x2: xR, y2: yT, stroke: PALETTE.brassBright, "stroke-width": 2.2, "stroke-linecap": "round" }));

        railG.appendChild(svgEl("line", { x1: xL, y1: yB, x2: xR, y2: yB, stroke: PALETTE.brassGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        railG.appendChild(svgEl("line", { x1: xL, y1: yB, x2: xR, y2: yB, stroke: PALETTE.brassBright, "stroke-width": 2.2, "stroke-linecap": "round" }));

        // Teal vertical rails (left / right)
        railG.appendChild(svgEl("line", { x1: xL, y1: yT, x2: xL, y2: yB, stroke: PALETTE.tealGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        railG.appendChild(svgEl("line", { x1: xL, y1: yT, x2: xL, y2: yB, stroke: PALETTE.tealBright, "stroke-width": 2.2, "stroke-linecap": "round" }));

        railG.appendChild(svgEl("line", { x1: xR, y1: yT, x2: xR, y2: yB, stroke: PALETTE.tealGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        railG.appendChild(svgEl("line", { x1: xR, y1: yT, x2: xR, y2: yB, stroke: PALETTE.tealBright, "stroke-width": 2.2, "stroke-linecap": "round" }));
        svg.appendChild(railG);

        // Edge pill labels placed outside the matrix frame to avoid overlap on 1xN / Nx1 / inner layers
        const topPillY = Math.max(stageY + 42, geom.originY - 30);
        const botPillY = Math.min(stageY + stageH - 15, geom.originY + geom.gridH + 22);
        const leftPillX = leftX + 33;
        const rightPillX = leftX + leftW - 34;

        // Leader ticks connecting pill labels to tightening rails
        const midX = (xL + xR) / 2;
        const midY = (yT + yB) / 2;

        drawPill(svg, midX, topPillY, 64, 16, `top=${topWall}`, { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9, fontWeight: 700, strokeWidth: 1.1 });
        drawPill(svg, midX, botPillY, 72, 16, `bottom=${bottomWall}`, { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9, fontWeight: 700, strokeWidth: 1.1 });
        drawPill(svg, leftPillX, midY, 52, 16, `left=${leftWall}`, { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 9, fontWeight: 700, strokeWidth: 1.1 });
        drawPill(svg, rightPillX, midY, 56, 16, `right=${rightWall}`, { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 9, fontWeight: 700, strokeWidth: 1.1 });
    }

    // Cell value labels (drawn cleanly on top of trail & borders)
    for (let r = 0; r < rowCount; r += 1) {
        for (let c = 0; c < colCount; c += 1) {
            const rect = geom.cellRect(r, c);
            const valStr = String(matrix[r][c]);
            const isCur = !done && r === curR && c === curC;
            const isVis = visited[r][c];
            const baseFont = geom.cell >= 64 ? 19 : geom.cell >= 50 ? 16 : geom.cell >= 38 ? 13 : 11;
            const fg = done ? PALETTE.emerald : isCur ? activeTone.fg : isVis ? PALETTE.tealBright : PALETTE.text;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: rect.cx,
                        y: rect.cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(valStr, rect.w - 8, baseFont, 8.5, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    valStr
                )
            );
        }
    }

    // Right Card: Direction Compass & Wall Telemetry
    const rightX = 602;
    const rightW = 286;
    drawCard(svg, rightX, stageY, rightW, stageH, PALETTE.border, 1.4);

    svg.appendChild(
        svgEl("text", { x: rightX + 18, y: stageY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.2, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DIRECTION & WALLS")
    );

    // 4-direction vector pills (2x2)
    const dirGridY = stageY + 38;
    const dirW = (rightW - 44) / 2;
    const dirH = 38;
    DIR_SHORT.forEach((lbl, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = rightX + 18 + col * (dirW + 8);
        const by = dirGridY + row * (dirH + 7);
        const isAct = !done && dirIdx === i;
        const t = DIR_TONES[i];
        if (isAct) {
            svg.appendChild(svgEl("rect", { x: bx - 2.5, y: by - 2.5, width: dirW + 5, height: dirH + 5, rx: 10, fill: "none", stroke: t.glow, "stroke-width": 3 }));
        }
        drawCard(svg, bx, by, dirW, dirH, isAct ? t.border : PALETTE.border, isAct ? 1.8 : 1.1, isAct ? t.fill : PALETTE.cardInner, 8);
        drawDirArrowIcon(svg, bx + 19, by + dirH / 2, i, isAct ? t.fg : PALETTE.textSubtle, 6);
        svg.appendChild(svgEl("text", { x: bx + 34, y: by + 13, fill: isAct ? t.fg : PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "dominant-baseline": "central" }, lbl));
        const vecTxt = `(${DIRS[i][0]}, ${DIRS[i][1]})`;
        svg.appendChild(svgEl("text", { x: bx + 34, y: by + 27, fill: isAct ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "dominant-baseline": "central" }, vecTxt));
    });

    // Cursor & Layer telemetry tiles
    const tY = dirGridY + 2 * (dirH + 7) + 12;
    const kv = [
        { k: "(r, c)", v: done ? "DONE" : `(${curR}, ${curC})`, c: done ? PALETTE.emerald : activeTone.fg },
        { k: "layer", v: String(layer), c: PALETTE.brassBright },
        { k: "dirIdx", v: String(dirIdx), c: activeTone.fg },
        { k: "visited", v: `${result.length} / ${total}`, c: done ? PALETTE.emerald : PALETTE.tealBright },
    ];
    kv.forEach((item, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = rightX + 18 + col * (dirW + 8);
        const by = tY + row * 39;
        drawCard(svg, bx, by, dirW, 33, PALETTE.border, 1.1, PALETTE.cardInner, 7);
        svg.appendChild(svgEl("text", { x: bx + 9, y: by + 16.5, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "dominant-baseline": "central" }, item.k));
        svg.appendChild(svgEl("text", { x: bx + dirW - 9, y: by + 16.5, fill: item.c, "font-family": FONT_MONO, "font-size": 11.8, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, item.v));
    });

    // Wall check card
    const wY = tY + 86;
    const wH = stageH - (wY - stageY) - 18;
    const wBorder = done ? PALETTE.emerald : turned ? PALETTE.brass : PALETTE.border;
    drawCard(svg, rightX + 18, wY, rightW - 36, Math.max(70, wH), wBorder, turned ? 1.6 : 1.2, done ? PALETTE.emeraldBg : PALETTE.cardInner, 9);
    svg.appendChild(
        svgEl("text", { x: rightX + 30, y: wY + 18, fill: done ? PALETTE.emerald : turned ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.6, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, done ? "TRAVERSAL COMPLETE" : turned ? "WALL HIT → TURNED" : "ACTIVE WALL CHECK")
    );
    svg.appendChild(
        svgEl("text", { x: rightX + 30, y: wY + 38, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(wallInfo.expr, rightW - 60, 11.2, 8.8, true), "font-weight": 600, "dominant-baseline": "central" }, wallInfo.expr)
    );
    svg.appendChild(
        svgEl("text", { x: rightX + 30, y: wY + 58, fill: done ? PALETTE.emerald : turned ? PALETTE.brassBright : PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(wallInfo.detail, rightW - 60, 10.6, 8.5, true), "dominant-baseline": "central" }, wallInfo.detail)
    );
    if (wH >= 96) {
        const wallsSummary = `T=${topWall}  B=${bottomWall}  L=${leftWall}  R=${rightWall}`;
        svg.appendChild(
            svgEl("text", { x: rightX + 30, y: wY + wH - 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, hasValidWalls ? wallsSummary : "all walls closed")
        );
    }

    // Narration Strip
    const narrTone = done ? TONES.emerald : turned ? TONES.brass : activeTone;
    drawCard(svg, 32, narrY, 856, narrH, done ? PALETTE.emerald : PALETTE.border, 1.3, PALETTE.card, 11);
    const nCy = narrY + narrH / 2;
    const nBadge = done ? "DONE" : snap.isSeed ? "SEED" : turned ? `TURN ${DIR_SHORT[dirIdx]}` : `STEP ${DIR_SHORT[dirIdx]}`;
    const nBadgeW = Math.max(88, Math.ceil(estTextWidth(nBadge, 10, false) + 22));
    drawPill(svg, 48 + nBadgeW / 2, nCy, nBadgeW, 24, nBadge, {
        fill: narrTone.fill,
        border: narrTone.border,
        fg: narrTone.fg,
        fontFamily: FONT_UI,
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: "0.05em",
    });
    const nTextX = 48 + nBadgeW + 16;
    svg.appendChild(
        svgEl("text", { x: nTextX, y: nCy, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 535, 11.8, 9, true), "font-weight": 600, "dominant-baseline": "central" }, snap.actionText)
    );
    svg.appendChild(
        svgEl("text", { x: 870, y: nCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "text-anchor": "end", "dominant-baseline": "central" }, "O(m·n) time | O(1) aux")
    );

    // Bottom Result Sequence Strip
    drawCard(svg, 32, resY, 856, resLayout.cardH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 50, y: resY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "result")
    );
    svg.appendChild(
        svgEl("text", { x: 106, y: resY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, `(spiral output sequence)`)
    );
    drawPill(svg, 816, resY + 20, 108, 22, `${result.length} / ${total}`, {
        fill: done ? PALETTE.emeraldBg : PALETTE.tealBg,
        border: done ? PALETTE.emerald : PALETTE.teal,
        fg: done ? PALETTE.emerald : PALETTE.tealBright,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    for (let i = 0; i < total; i += 1) {
        const row = Math.floor(i / resLayout.perRow);
        const col = i % resLayout.perRow;
        const tx = resLayout.startX + col * (resLayout.tileW + resLayout.gap);
        const ty = resLayout.startY + row * (resLayout.tileH + resLayout.rowGap);
        const hasVal = i < result.length;
        const isLast = !done && hasVal && i === result.length - 1;

        let tFill = PALETTE.cardInner;
        let tBorder = PALETTE.border;
        let tFg = PALETTE.textSubtle;
        let tBw = 1;
        if (done) {
            tFill = PALETTE.emeraldBg;
            tBorder = PALETTE.emerald;
            tFg = PALETTE.emerald;
            tBw = 1.3;
        } else if (isLast) {
            svg.appendChild(svgEl("rect", { x: tx - 2, y: ty - 2, width: resLayout.tileW + 4, height: resLayout.tileH + 4, rx: 8, fill: "none", stroke: activeTone.glow, "stroke-width": 2.8 }));
            tFill = activeTone.fill;
            tBorder = activeTone.border;
            tFg = activeTone.fg;
            tBw = 1.8;
        } else if (hasVal) {
            tFill = PALETTE.tealBg;
            tBorder = PALETTE.teal;
            tFg = PALETTE.tealBright;
            tBw = 1.2;
        }

        svg.appendChild(
            svgEl("rect", {
                x: tx,
                y: ty,
                width: resLayout.tileW,
                height: resLayout.tileH,
                rx: 6,
                fill: tFill,
                stroke: tBorder,
                "stroke-width": tBw,
                "stroke-dasharray": hasVal ? null : "3 3",
            })
        );
        const txt = hasVal ? String(result[i]) : "·";
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tx + resLayout.tileW / 2,
                    y: ty + resLayout.tileH / 2,
                    fill: tFg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(txt, resLayout.tileW - 6, resLayout.rows === 1 ? 13 : 10.5, 8, true),
                    "font-weight": hasVal ? 700 : 400,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                txt
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tx + resLayout.tileW / 2,
                    y: ty + resLayout.tileH + 8,
                    fill: isLast ? activeTone.fg : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 8.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(i)
            )
        );
    }

    return svg;
}

export default {
    id: 54,
    title: "54. Spiral Matrix — Layer-Shrinking Simulation",
    subtitle:
        "Walks clockwise using `dir[dirIdx]` and increments `layer` on each left-wall turn to peel the $m \\times n$ `matrix` into `result`.",
    stageOnly: true,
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

        const visited = Array.from({ length: rowCount }, () => Array(colCount).fill(false));
        const cloneVisited = () => visited.map((row) => [...row]);
        const path = [];
        const result = [];
        const steps = [];

        const makeStep = (title, note, activeLine, vars, snapData) => ({
            title,
            note,
            activeLine,
            vars,
            views: [
                {
                    type: "custom",
                    frameless: true,
                    render(host) {
                        host.appendChild(renderSpiralSvg(snapData));
                    },
                },
            ],
        });

        let dirIdx = 0;
        let idx = 1;
        let r = 0;
        let c = 0;
        let layer = 0;

        visited[0][0] = true;
        path.push([0, 0]);
        result.push(matrix[0][0]);

        steps.push(
            makeStep(
                `Seed result[0] = matrix[0][0] = ${matrix[0][0]}`,
                `Start at \`(0, 0)\` moving \`${DIR_NAMES[dirIdx]}\` with \`layer = 0\`.`,
                4,
                { dirIdx, r, c, layer, idx },
                {
                    matrix,
                    visited: cloneVisited(),
                    path: path.map((p) => [...p]),
                    curR: r,
                    curC: c,
                    prevR: null,
                    prevC: null,
                    dirIdx,
                    layer,
                    turned: false,
                    isSeed: true,
                    done: false,
                    result: [...result],
                    wallInfo: {
                        expr: `c == ${colCount - 1 - layer}  (right wall)`,
                        detail: total === 1 ? "single cell — complete" : `seeded result[0] = ${matrix[0][0]}`,
                    },
                    badgeText: "SEED (0, 0)",
                    badgeTone: "brass",
                    badgeIcon: "right",
                    actionText: `result[0] = matrix[0][0] = ${matrix[0][0]} · start moving RIGHT`,
                }
            )
        );

        while (idx < total) {
            const prevDir = dirIdx;
            const prevR = r;
            const prevC = c;
            let turnLine = 12;
            let wallExpr = "";
            let wallDetail = "";

            switch (dirIdx) {
                case 0:
                    wallExpr = `c (${c}) == right (${colCount - 1 - layer})`;
                    if (c === colCount - 1 - layer) {
                        dirIdx = 1;
                        turnLine = 7;
                        wallDetail = "HIT → turn DOWN (1, 0)";
                    } else {
                        wallDetail = "clear → continue RIGHT";
                    }
                    break;
                case 1:
                    wallExpr = `r (${r}) == bottom (${rowCount - 1 - layer})`;
                    if (r === rowCount - 1 - layer) {
                        dirIdx = 2;
                        turnLine = 8;
                        wallDetail = "HIT → turn LEFT (0, -1)";
                    } else {
                        wallDetail = "clear → continue DOWN";
                    }
                    break;
                case 2:
                    wallExpr = `c (${c}) == left (${layer})`;
                    if (c === layer) {
                        layer += 1;
                        dirIdx = 3;
                        turnLine = 9;
                        wallDetail = `HIT → ++layer (${layer}), turn UP`;
                    } else {
                        wallDetail = "clear → continue LEFT";
                    }
                    break;
                case 3:
                    wallExpr = `r (${r}) == top (${layer})`;
                    if (r === layer) {
                        dirIdx = 0;
                        turnLine = 10;
                        wallDetail = "HIT → turn RIGHT (0, 1)";
                    } else {
                        wallDetail = "clear → continue UP";
                    }
                    break;
                default:
                    break;
            }

            r += DIRS[dirIdx][0];
            c += DIRS[dirIdx][1];
            visited[r][c] = true;
            path.push([r, c]);
            result.push(matrix[r][c]);
            const turned = prevDir !== dirIdx;

            steps.push(
                makeStep(
                    turned
                        ? `Turn ${DIR_NAMES[dirIdx]} → read matrix[${r}][${c}] = ${matrix[r][c]}`
                        : `Step ${DIR_NAMES[dirIdx]} → read matrix[${r}][${c}] = ${matrix[r][c]}`,
                    turned
                        ? `Hit layer wall; switched direction to \`${DIR_NAMES[dirIdx]}\` (now \`layer = ${layer}\`), then appended \`${matrix[r][c]}\`.`
                        : `Stepped to \`(${r}, ${c})\` and appended \`${matrix[r][c]}\` to \`result[${idx}]\`.`,
                    turned ? turnLine : 14,
                    { dirIdx, r, c, layer, idx, val: matrix[r][c] },
                    {
                        matrix,
                        visited: cloneVisited(),
                        path: path.map((p) => [...p]),
                        curR: r,
                        curC: c,
                        prevR,
                        prevC,
                        dirIdx,
                        layer,
                        turned,
                        isSeed: false,
                        done: false,
                        result: [...result],
                        wallInfo: { expr: wallExpr, detail: wallDetail },
                        badgeText: turned ? `TURN ${DIR_SHORT[dirIdx]}` : `MOVE ${DIR_SHORT[dirIdx]}`,
                        badgeTone: dirIdx === 0 ? "brass" : dirIdx === 1 ? "teal" : dirIdx === 2 ? "indigo" : "crimson",
                        badgeIcon: dirIdx === 0 ? "right" : dirIdx === 1 ? "down" : dirIdx === 2 ? "left" : null,
                        actionText: turned
                            ? `Turn ${DIR_SHORT[dirIdx]} (layer=${layer}) → result[${idx}] = matrix[${r}][${c}] = ${matrix[r][c]}`
                            : `Step ${DIR_SHORT[dirIdx]} → result[${idx}] = matrix[${r}][${c}] = ${matrix[r][c]}`,
                    }
                )
            );

            idx += 1;
        }

        steps.push(
            makeStep(
                `Complete — Collected all ${total} elements`,
                `Spiral traversal finished: \`[${result.join(", ")}]\`.`,
                5,
                { total, result: `[${result.join(", ")}]` },
                {
                    matrix,
                    visited: cloneVisited(),
                    path: path.map((p) => [...p]),
                    curR: r,
                    curC: c,
                    prevR: null,
                    prevC: null,
                    dirIdx,
                    layer,
                    turned: false,
                    isSeed: false,
                    done: true,
                    result: [...result],
                    wallInfo: {
                        expr: `collected ${total} / ${total}`,
                        detail: "spiral order complete ✓",
                    },
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    actionText: `All ${total} elements collected in clockwise spiral order`,
                }
            )
        );

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
