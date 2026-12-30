/**
 * Interactive obsidian atelier SVG stage for LeetCode #378:
 * Kth Smallest Element in a Sorted Matrix.
 * Grounded strictly in `0/378. Kth Smallest Element in a Sorted Matrix.md`:
 *   - priority_queue<vector<int>, vector<vector<int>>, greater<vector<int>>> minHeap;
 *   - Seed minHeap with {matrix[0][col], 0, col} for col = 0..n-1
 *   - while (--k): pop top, nextRow = top[1] + 1, col = top[2], push if nextRow < n
 *   - return minHeap.top()[0]
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const STAGE_W = 920;

function parseSquareMatrix(raw) {
    if (typeof raw !== "string" || !raw.trim()) {
        throw new Error("matrix must contain semicolon-separated rows of integers.");
    }
    const rows = raw
        .split(/[;\n|]+/)
        .map((r) => r.trim())
        .filter((r) => r.length > 0)
        .map((rowStr, ri) => {
            const vals = rowStr
                .split(/[\s,]+/)
                .filter((s) => s.length > 0)
                .map((s) => Number(s));
            if (vals.length === 0 || vals.some((v) => !Number.isInteger(v))) {
                throw new Error(`Row ${ri} must contain only integers.`);
            }
            return vals;
        });

    const n = rows.length;
    if (n < 1 || n > 6) {
        throw new Error("Please keep matrix size between 1 x 1 and 6 x 6 for clear viewing.");
    }
    if (rows.some((r) => r.length !== n)) {
        throw new Error(`matrix must be square (${n} rows require ${n} columns each).`);
    }
    for (let r = 0; r < n; r += 1) {
        for (let c = 1; c < n; c += 1) {
            if (rows[r][c] < rows[r][c - 1]) {
                throw new Error(`Row ${r} must be sorted in ascending order.`);
            }
        }
    }
    for (let c = 0; c < n; c += 1) {
        for (let r = 1; r < n; r += 1) {
            if (rows[r][c] < rows[r - 1][c]) {
                throw new Error(`Column ${c} must be sorted in ascending order.`);
            }
        }
    }
    return rows;
}

function sortedHeap(heap) {
    return [...heap].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
}

function randomInput() {
    const n = 3 + Math.floor(Math.random() * 2); // 3 or 4
    const mat = Array.from({ length: n }, () => Array(n).fill(0));
    for (let r = 0; r < n; r += 1) {
        for (let c = 0; c < n; c += 1) {
            const left = c > 0 ? mat[r][c - 1] : 0;
            const up = r > 0 ? mat[r - 1][c] : 0;
            const base = Math.max(left, up);
            mat[r][c] = base + Math.floor(Math.random() * 5);
        }
    }
    const matrix = mat.map((row) => row.join(", ")).join("; ");
    const k = 1 + Math.floor(Math.random() * (n * n));
    return { matrix, k };
}

function renderKthSmallestSvg(snap) {
    const { matrix, n, kInit } = snap;
    const matCardX = 32;
    const matCardY = 60;
    const matCardW = 434;
    const matCardH = 336;

    const heapCardX = 486;
    const heapCardY = 60;
    const heapCardW = 402;
    const heapCardH = 336;

    const statusY = 410;
    const statusH = 128;
    const totalH = statusY + statusH + 22;

    const svg = createAtelierCanvas(STAGE_W, totalH, `Kth Smallest Element in a Sorted Matrix: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "378. Kth Smallest in Matrix",
        subtitle: `|  ${n} x ${n} matrix  |  k = ${kInit}  |  Column min-heap`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Left Card: Sorted Matrix
    drawCard(svg, matCardX, matCardY, matCardW, matCardH);
    svg.appendChild(
        svgEl("text", { x: matCardX + 18, y: matCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "matrix")
    );
    svg.appendChild(
        svgEl("text", { x: matCardX + 80, y: matCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, "(sorted rows & cols)")
    );
    drawPill(svg, matCardX + matCardW - 60, matCardY + 20, 86, 22, `k left: ${snap.kLeft}`, {
        fill: snap.kLeft === 1 && snap.phase === "done" ? PALETTE.emeraldBg : PALETTE.brassBg,
        border: snap.kLeft === 1 && snap.phase === "done" ? PALETTE.emerald : PALETTE.brass,
        fg: snap.kLeft === 1 && snap.phase === "done" ? PALETTE.emerald : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    const gridAreaX = matCardX + 44;
    const gridAreaY = matCardY + 62;
    const gridAreaW = matCardW - 64;
    const gridAreaH = matCardH - 96;
    const gap = n <= 3 ? 12 : n === 4 ? 9 : 6;
    const cellSize = Math.floor(Math.min((gridAreaW - (n - 1) * gap) / n, (gridAreaH - (n - 1) * gap) / n, 76));
    const totalGridW = n * cellSize + (n - 1) * gap;
    const totalGridH = n * cellSize + (n - 1) * gap;
    const gx0 = matCardX + 18 + (matCardW - 36 - totalGridW) / 2 + 10;
    const gy0 = gridAreaY + (gridAreaH - totalGridH) / 2;

    const cellRects = [];
    for (let r = 0; r < n; r += 1) {
        svg.appendChild(
            svgEl("text", { x: gx0 - 16, y: gy0 + r * (cellSize + gap) + cellSize / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `r${r}`)
        );
        for (let c = 0; c < n; c += 1) {
            if (r === 0) {
                svg.appendChild(
                    svgEl("text", { x: gx0 + c * (cellSize + gap) + cellSize / 2, y: gy0 - 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `c${c}`)
                );
            }
            const x = gx0 + c * (cellSize + gap);
            const y = gy0 + r * (cellSize + gap);
            const key = `${r},${c}`;
            const isAnswer = snap.answerCell && snap.answerCell[0] === r && snap.answerCell[1] === c;
            const isPopped = snap.poppedCell && snap.poppedCell[0] === r && snap.poppedCell[1] === c;
            const isPushed = snap.pushedCell && snap.pushedCell[0] === r && snap.pushedCell[1] === c;
            const isInHeap = snap.inHeapSet.has(key);
            const isDone = snap.poppedSet.has(key);

            let fill = PALETTE.cardInner;
            let border = PALETTE.border;
            let fg = PALETTE.textSubtle;
            let bw = 1.2;

            if (isAnswer) {
                svg.appendChild(svgEl("rect", { x: x - 4, y: y - 4, width: cellSize + 8, height: cellSize + 8, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.2;
            } else if (isPopped) {
                svg.appendChild(svgEl("rect", { x: x - 3, y: y - 3, width: cellSize + 6, height: cellSize + 6, rx: 11, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 3.5 }));
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                bw = 2.0;
            } else if (isPushed) {
                svg.appendChild(svgEl("rect", { x: x - 3, y: y - 3, width: cellSize + 6, height: cellSize + 6, rx: 11, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 3.5 }));
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 2.0;
            } else if (isInHeap) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 1.6;
            } else if (isDone) {
                fill = PALETTE.indigoBg;
                border = PALETTE.borderStrong;
                fg = PALETTE.textMuted;
                bw = 1.1;
            }

            svg.appendChild(svgEl("rect", { x, y, width: cellSize, height: cellSize, rx: 9, fill, stroke: border, "stroke-width": bw }));

            const valStr = String(matrix[r][c]);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: x + cellSize / 2,
                        y: y + cellSize / 2,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(valStr, cellSize - 10, n <= 3 ? 20 : n === 4 ? 17 : 13, 9, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    valStr
                )
            );

            if (isDone && !isPopped && !isAnswer) {
                const rank = snap.popOrder.get(key);
                if (rank !== undefined) {
                    svg.appendChild(
                        svgEl("text", { x: x + cellSize - 6, y: y + 9, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.5, "text-anchor": "end", "dominant-baseline": "central" }, `#${rank}`)
                    );
                }
            }
            if (isInHeap && !isPushed && !isAnswer && !isPopped) {
                svg.appendChild(svgEl("circle", { cx: x + cellSize - 8, cy: y + 8, r: 3, fill: PALETTE.brassBright }));
            }

            cellRects.push({ r, c, x, y, w: cellSize, h: cellSize, cx: x + cellSize / 2, cy: y + cellSize / 2 });
        }
    }

    // Legend row inside matrix card
    const legY = matCardY + matCardH - 18;
    const legendItems = [
        { color: PALETTE.brass, label: "in heap" },
        { color: PALETTE.crimson, label: "popped" },
        { color: PALETTE.teal, label: "pushed" },
        { color: PALETTE.emerald, label: "answer" },
    ];
    let lx = matCardX + 26;
    for (const item of legendItems) {
        svg.appendChild(svgEl("circle", { cx: lx, cy: legY, r: 4, fill: item.color }));
        svg.appendChild(svgEl("text", { x: lx + 9, y: legY, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, item.label));
        lx += 94;
    }

    // Advance arrow between popped cell and pushed cell
    if (snap.poppedCell && snap.pushedCell) {
        const from = cellRects.find((cr) => cr.r === snap.poppedCell[0] && cr.c === snap.poppedCell[1]);
        const to = cellRects.find((cr) => cr.r === snap.pushedCell[0] && cr.c === snap.pushedCell[1]);
        if (from && to) {
            const p0 = [from.cx, from.y + from.h - 2];
            const p1 = [to.cx, to.y + 2];
            svg.appendChild(svgEl("line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: PALETTE.teal, "stroke-width": 2.4 }));
            drawArrowhead(svg, p0, p1, PALETTE.teal, 7, 4);
        }
    }

    // Right Card: minHeap frontier
    drawCard(svg, heapCardX, heapCardY, heapCardW, heapCardH, snap.phase === "done" ? PALETTE.emerald : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: heapCardX + 18, y: heapCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "minHeap")
    );
    svg.appendChild(
        svgEl("text", { x: heapCardX + 86, y: heapCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "{val, row, col}")
    );
    drawPill(svg, heapCardX + heapCardW - 54, heapCardY + 20, 74, 22, `size = ${snap.heap.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 600,
    });

    const hdrY = heapCardY + 46;
    svg.appendChild(svgEl("text", { x: heapCardX + 46, y: hdrY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, "ORDER"));
    svg.appendChild(svgEl("text", { x: heapCardX + 138, y: hdrY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, "VALUE"));
    svg.appendChild(svgEl("text", { x: heapCardX + 244, y: hdrY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, "(ROW, COL)"));
    svg.appendChild(svgEl("text", { x: heapCardX + 344, y: hdrY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "letter-spacing": "0.06em" }, "ROLE"));

    const maxVisible = 6;
    const rowH = 38;
    const rowGap = 7;
    const slotX = heapCardX + 18;
    const slotW = heapCardW - 36;
    const slotY0 = heapCardY + 58;

    let pushBeamTargetY = null;
    for (let i = 0; i < Math.max(snap.heap.length, Math.min(maxVisible, n)); i += 1) {
        if (i >= maxVisible) break;
        const sy = slotY0 + i * (rowH + rowGap);
        const scy = sy + rowH / 2;
        const entry = snap.heap[i];
        if (!entry) {
            drawCard(svg, slotX, sy, slotW, rowH, PALETTE.border, 1, PALETTE.cardInner, 8);
            svg.appendChild(svgEl("text", { x: slotX + slotW / 2, y: scy, fill: PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, i === 0 ? "empty heap" : "--"));
            continue;
        }
        const [val, r, c] = entry;
        const isTop = i === 0;
        const isNew = snap.pushedCell && snap.pushedCell[0] === r && snap.pushedCell[1] === c;
        if (isNew) pushBeamTargetY = scy;

        let sFill = PALETTE.cardInner;
        let sBorder = PALETTE.borderStrong;
        let sFg = PALETTE.text;
        let roleText = "queued";
        let roleTone = TONES.neutral;

        if (isTop && snap.phase === "done") {
            svg.appendChild(svgEl("rect", { x: slotX - 3, y: sy - 3, width: slotW + 6, height: rowH + 6, rx: 10, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
            sFill = PALETTE.emeraldBg;
            sBorder = PALETTE.emerald;
            sFg = PALETTE.emerald;
            roleText = "ANSWER";
            roleTone = TONES.emerald;
        } else if (isNew) {
            sFill = PALETTE.tealBg;
            sBorder = PALETTE.teal;
            sFg = PALETTE.tealBright;
            roleText = "PUSHED";
            roleTone = TONES.teal;
        } else if (isTop) {
            sFill = PALETTE.brassBg;
            sBorder = PALETTE.brass;
            sFg = PALETTE.brassBright;
            roleText = "TOP";
            roleTone = TONES.brass;
        }

        drawCard(svg, slotX, sy, slotW, rowH, sBorder, isTop || isNew ? 1.8 : 1.2, sFill, 8);
        svg.appendChild(svgEl("text", { x: heapCardX + 46, y: scy, fill: isTop ? sFg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, isTop ? "top()" : `#${i + 1}`));
        const valStr = String(val);
        svg.appendChild(svgEl("text", { x: heapCardX + 138, y: scy, fill: sFg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, 68, 16, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));
        svg.appendChild(svgEl("text", { x: heapCardX + 244, y: scy, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, `(${r}, ${c})`));
        drawPill(svg, heapCardX + 344, scy, 70, 21, roleText, {
            fill: roleTone.fill,
            border: roleTone.border,
            fg: roleTone.fg,
            fontFamily: FONT_UI,
            fontSize: 9.5,
            fontWeight: 700,
            icon: roleText === "ANSWER" ? "check" : null,
            iconScale: 0.72,
        });
    }

    // Beam connecting active matrix cell to heap card
    if (snap.pushedCell && pushBeamTargetY !== null) {
        const src = cellRects.find((cr) => cr.r === snap.pushedCell[0] && cr.c === snap.pushedCell[1]);
        if (src) {
            const p0 = [src.x + src.w + 2, src.cy];
            const p2 = [slotX - 4, pushBeamTargetY];
            const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2 - 14];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 5.5, "stroke-linecap": "round" }));
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.teal, "stroke-width": 2.2, "stroke-linecap": "round" }));
            drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, PALETTE.teal, 8, 4.4);
        }
    }

    // Bottom Card: Sorted Popped Stream & Return
    drawCard(svg, 32, statusY, 856, statusH, snap.phase === "done" ? PALETTE.emerald : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: statusY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "POPPED ORDER"));
    svg.appendChild(
        svgEl("text", { x: 162, y: statusY + 22, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, `(${snap.poppedList.length} / ${kInit - 1} removed before return)`)
    );

    const streamY = statusY + 56;
    const maxTiles = Math.min(snap.poppedList.length + (snap.phase === "done" ? 1 : 0), 14);
    const tileW = 48;
    const tileGap = 7;
    const startStreamX = 52;
    const visiblePopped = snap.poppedList.slice(-13);
    visiblePopped.forEach((item, idx) => {
        const tx = startStreamX + idx * (tileW + tileGap);
        drawCard(svg, tx, streamY - 17, tileW, 34, PALETTE.borderStrong, 1.2, PALETTE.indigoBg, 7);
        const s = String(item.val);
        svg.appendChild(svgEl("text", { x: tx + tileW / 2, y: streamY, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(s, tileW - 8, 13, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, s));
        svg.appendChild(svgEl("text", { x: tx + tileW / 2, y: streamY + 26, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, `#${snap.poppedList.length - visiblePopped.length + idx + 1}`));
    });
    if (snap.phase === "done" && snap.heap.length > 0 && visiblePopped.length < 15) {
        const tx = startStreamX + visiblePopped.length * (tileW + tileGap);
        drawCard(svg, tx, streamY - 17, tileW + 8, 34, PALETTE.emerald, 2.0, PALETTE.emeraldBg, 7);
        const ansStr = String(snap.heap[0][0]);
        svg.appendChild(svgEl("text", { x: tx + (tileW + 8) / 2, y: streamY, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": fitFontSize(ansStr, tileW, 14, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, ansStr));
        svg.appendChild(svgEl("text", { x: tx + (tileW + 8) / 2, y: streamY + 26, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 9, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `k=${kInit}`));
    }
    if (maxTiles === 0) {
        svg.appendChild(svgEl("text", { x: 52, y: streamY, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "No elements popped yet — seeding top row of every column."));
    }

    const retLineY = statusY + 104;
    const actionColor = snap.phase === "done" ? PALETTE.emerald : PALETTE.textMuted;
    svg.appendChild(
        svgEl("text", { x: 52, y: retLineY, fill: actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 540, 12, 9.5, true), "dominant-baseline": "central" }, snap.actionText)
    );

    if (snap.phase === "done" && snap.heap.length > 0) {
        drawPill(svg, 780, retLineY, 180, 30, `return ${snap.heap[0][0]}`, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 13.5,
            fontWeight: 700,
            icon: "check",
            iconScale: 0.9,
        });
    } else {
        drawPill(svg, 780, retLineY, 180, 28, "return ?", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 12.5,
            fontWeight: 700,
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
                    host.appendChild(renderKthSmallestSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 378,
    title: "378. Kth Smallest Element in a Sorted Matrix",
    subtitle: "Merge the `n` sorted columns with a min-heap storing `{value, row, col}`, popping `k - 1` times.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (k = 8)", input: { matrix: "1,5,9; 10,11,13; 12,13,15", k: 8 } },
        { name: "Early Stop (k = 3)", input: { matrix: "1,4,7; 2,5,8; 3,6,9", k: 3 } },
        { name: "4 x 4 Ties (k = 10)", input: { matrix: "1,3,5,7; 2,4,6,8; 4,5,9,11; 6,8,10,14", k: 10 } },
        { name: "Single Cell", input: { matrix: "-5", k: 1 } },
    ],
    fields: [
        {
            key: "matrix",
            label: "matrix (semicolon-separated sorted rows)",
            type: "text",
            placeholder: "1,5,9; 10,11,13; 12,13,15",
        },
        {
            key: "k",
            label: "k (1 to n*n)",
            type: "number",
            placeholder: "8",
        },
    ],
    code: [
        "priority_queue<vector<int>, vector<vector<int>>,",
        "               greater<vector<int>>> minHeap;",
        "int n = matrix.size();",
        "",
        "for (int col = 0; col < n; ++col)",
        "    minHeap.push({matrix[0][col], 0, col});",
        "",
        "while (--k) {",
        "    int nextRow = minHeap.top()[1] + 1;",
        "    int col = minHeap.top()[2];",
        "    minHeap.pop();",
        "",
        "    if (nextRow < n)",
        "        minHeap.push({matrix[nextRow][col], nextRow, col});",
        "}",
        "",
        "return minHeap.top()[0];",
    ],
    randomInput,
    trace(input) {
        const matrix = parseSquareMatrix(input?.matrix);
        const n = matrix.length;
        const kInit = Number(input?.k);
        if (!Number.isInteger(kInit) || kInit < 1 || kInit > n * n) {
            throw new Error(`k must be an integer between 1 and ${n * n}.`);
        }

        const steps = [];
        let heap = [];
        const inHeapSet = new Set();
        const poppedSet = new Set();
        const popOrder = new Map();
        const poppedList = [];
        const pushStep = (title, note, extra) => {
            if (steps.length >= 180) return;
            steps.push(
                makeStep(title, note, {
                    matrix,
                    n,
                    kInit,
                    heap: sortedHeap(heap),
                    inHeapSet: new Set(inHeapSet),
                    poppedSet: new Set(poppedSet),
                    popOrder: new Map(popOrder),
                    poppedList: poppedList.map((x) => ({ ...x })),
                    ...extra,
                })
            );
        };

        for (let col = 0; col < n; col += 1) {
            const val = matrix[0][col];
            heap.push([val, 0, col]);
            inHeapSet.add(`0,${col}`);
            pushStep(
                `Seed column ${col}: push {${val}, 0, ${col}}`,
                `Add top element matrix[0][${col}] = ${val} into minHeap.`,
                {
                    kLeft: kInit,
                    phase: "seed",
                    badgeText: `SEED col=${col}`,
                    badgeTone: "teal",
                    badgeIcon: "down",
                    poppedCell: null,
                    pushedCell: [0, col],
                    answerCell: null,
                    actionText: `minHeap.push({${val}, 0, ${col}})`,
                }
            );
        }

        let k = kInit;
        let popCount = 0;
        while (k - 1 > 0) {
            k -= 1;
            heap = sortedHeap(heap);
            const [val, row, col] = heap.shift();
            const key = `${row},${col}`;
            inHeapSet.delete(key);
            poppedSet.add(key);
            popCount += 1;
            popOrder.set(key, popCount);
            poppedList.push({ val, row, col });

            const nextRow = row + 1;
            if (nextRow < n) {
                const nextVal = matrix[nextRow][col];
                heap.push([nextVal, nextRow, col]);
                inHeapSet.add(`${nextRow},${col}`);
                pushStep(
                    `Pop ${val} (${row}, ${col}) -> push ${nextVal} (${nextRow}, ${col})`,
                    `After popping #${popCount} smallest (${val}), push next cell down in column ${col}. k is now ${k}.`,
                    {
                        kLeft: k,
                        phase: "loop",
                        badgeText: `POP #${popCount}`,
                        badgeTone: "brass",
                        badgeIcon: "right",
                        poppedCell: [row, col],
                        pushedCell: [nextRow, col],
                        answerCell: null,
                        actionText: `pop {${val},${row},${col}}  ->  push {${nextVal},${nextRow},${col}}`,
                    }
                );
            } else {
                pushStep(
                    `Pop ${val} (${row}, ${col}) — column ${col} exhausted`,
                    `nextRow = ${nextRow} == n, so nothing new is pushed from column ${col}. k is now ${k}.`,
                    {
                        kLeft: k,
                        phase: "loop",
                        badgeText: `POP #${popCount}`,
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                        poppedCell: [row, col],
                        pushedCell: null,
                        answerCell: null,
                        actionText: `pop {${val},${row},${col}}  (nextRow = ${nextRow} >= n)`,
                    }
                );
            }
        }

        heap = sortedHeap(heap);
        const [ansVal, ansR, ansC] = heap[0];
        pushStep(
            `Return minHeap.top()[0] = ${ansVal}`,
            `Completed ${kInit - 1} pops; ${ansVal} at (${ansR}, ${ansC}) is the #${kInit} smallest element.`,
            {
                kLeft: 1,
                phase: "done",
                badgeText: "COMPLETE",
                badgeTone: "emerald",
                badgeIcon: "check",
                poppedCell: null,
                pushedCell: null,
                answerCell: [ansR, ansC],
                actionText: `k == 1 -> return minHeap.top()[0] = ${ansVal} at (${ansR}, ${ansC})`,
            }
        );

        Object.assign(steps[steps.length - 1], { result: ansVal, computationComplete: true });
        return steps;
    },
};
