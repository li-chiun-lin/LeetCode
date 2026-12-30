/**
 * Interactive obsidian atelier SVG visualization for LeetCode #200: Number of Islands.
 * Grounded strictly in `0/200. Number of Islands.md`:
 *   - int islandCount = 0;
 *   - int rows = grid.size(), cols = grid[0].size();
 *   - int rowDirs[4] = {1, 0, -1, 0}, colDirs[4] = {0, 1, 0, -1};
 *   - Outer row/col scan skipping '0'; on '1', push {row, col}, sink to '0', BFS flood-fill, ++islandCount.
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
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const ROW_DIRS = [1, 0, -1, 0];
const COL_DIRS = [0, 1, 0, -1];
const DIR_NAMES = ["D", "R", "U", "L"];
const DIR_LABELS = ["Down", "Right", "Up", "Left"];

const ISLAND_ACCENTS = [
    { fill: "#142a2e", border: "#4db8ac", text: "#5ed2c5" },
    { fill: "#17253a", border: "#7c9eda", text: "#9db9eb" },
    { fill: "#282115", border: "#d9a04e", text: "#f2c472" },
    { fill: "#183429", border: "#66d48f", text: "#88e3a8" },
    { fill: "#2b1b24", border: "#d96b7c", text: "#f299a7" },
];

function islandStyle(islandId) {
    return ISLAND_ACCENTS[(islandId - 1) % ISLAND_ACCENTS.length];
}

function parseGrid(raw) {
    if (Array.isArray(raw)) {
        const rows = raw.map((row) =>
            Array.isArray(row)
                ? row.map((ch) => String(ch).trim())
                : String(row)
                      .trim()
                      .replace(/[\s,]+/g, "")
                      .split("")
        );
        return validateParsedGrid(rows);
    }

    const str = String(raw ?? "").trim();
    if (!str) {
        throw new Error("grid must not be empty. Example: 11110; 11010; 11000; 00000");
    }

    let rows;
    if (str.startsWith("[")) {
        let parsed;
        try {
            parsed = JSON.parse(str.replace(/'/g, '"'));
        } catch {
            throw new Error("Invalid JSON grid. Use semicolon-separated rows like 1100; 0110; 0001.");
        }
        if (!Array.isArray(parsed)) {
            throw new Error("JSON grid must be a 2D array of '0' and '1'.");
        }
        rows = parsed.map((row) =>
            Array.isArray(row) ? row.map((c) => String(c).trim()) : String(row).trim().split("")
        );
    } else {
        rows = str
            .split(/[;\n|]+/)
            .map((line) => line.replace(/[\s,]+/g, ""))
            .filter((line) => line.length > 0)
            .map((line) => line.split(""));
    }

    return validateParsedGrid(rows);
}

function validateParsedGrid(rows) {
    if (rows.length === 0 || rows[0].length === 0) {
        throw new Error("grid must contain at least 1 row and 1 column.");
    }
    const numRows = rows.length;
    const numCols = rows[0].length;
    if (numRows > 8 || numCols > 10) {
        throw new Error("Please keep grid size at most 8 rows x 10 cols for clear visualization.");
    }
    for (let r = 0; r < numRows; r += 1) {
        if (rows[r].length !== numCols) {
            throw new Error(`Row ${r} has length ${rows[r].length}, expected ${numCols}.`);
        }
        for (let c = 0; c < numCols; c += 1) {
            if (rows[r][c] !== "0" && rows[r][c] !== "1") {
                throw new Error(`Invalid cell '${rows[r][c]}' at (${r}, ${c}). Use only '0' and '1'.`);
            }
        }
    }
    return rows;
}

function cloneGrid(g) {
    return g.map((row) => row.slice());
}

function cloneIds(ids) {
    return ids.map((row) => row.slice());
}

function computeGridLayout(rows, cols, cardX, cardY, cardW, cardH) {
    const padLeft = 46;
    const padRight = 24;
    const padTop = 58;
    const padBottom = 30;
    const availW = cardW - padLeft - padRight;
    const availH = cardH - padTop - padBottom;
    const gap = Math.max(4, Math.min(8, Math.floor(Math.min(availW / cols, availH / rows) * 0.12)));
    const maxCellW = Math.floor((availW - (cols - 1) * gap) / cols);
    const maxCellH = Math.floor((availH - (rows - 1) * gap) / rows);
    const cellSize = Math.max(26, Math.min(68, maxCellW, maxCellH));
    const totalW = cols * cellSize + (cols - 1) * gap;
    const totalH = rows * cellSize + (rows - 1) * gap;
    const startX = cardX + padLeft + (availW - totalW) / 2;
    const startY = cardY + padTop + (availH - totalH) / 2;
    return { cellSize, gap, startX, startY, totalW, totalH };
}

function drawWaterWave(parent, cx, cy, halfW, color) {
    const d = `M ${cx - halfW} ${cy} Q ${cx - halfW * 0.5} ${cy - 3.2} ${cx} ${cy} Q ${cx + halfW * 0.5} ${cy + 3.2} ${cx + halfW} ${cy}`;
    parent.appendChild(
        svgEl("path", {
            d,
            fill: "none",
            stroke: color,
            "stroke-width": 1.15,
            "stroke-linecap": "round",
            opacity: 0.55,
        })
    );
}

function drawCompass(svg, x, y, w, h, snap) {
    drawCard(svg, x, y, w, h, snap.curCell ? PALETTE.borderStrong : PALETTE.border, 1.4);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: x + 16,
                y: y + 18,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "4-DIR BFS PROBE"
        )
    );

    const curText = snap.curCell ? `(${snap.curCell[0]}, ${snap.curCell[1]})` : "idle";
    drawPill(svg, x + w - 48, y + 18, 72, 20, curText, {
        fill: snap.curCell ? PALETTE.brassBg : PALETTE.cardInner,
        border: snap.curCell ? PALETTE.brass : PALETTE.border,
        fg: snap.curCell ? PALETTE.brassBright : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 700,
    });

    const rowY0 = y + 36;
    const rowH = 26;
    const rowGap = 5;
    const checks = snap.dirChecks || [];

    for (let dir = 0; dir < 4; dir += 1) {
        const info = checks[dir] || null;
        const ry = rowY0 + dir * (rowH + rowGap);
        const rcy = ry + rowH / 2;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let statusText = "--";
        let statusColor = PALETTE.textSubtle;

        if (info) {
            if (info.status === "enqueued") {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                statusText = "SINK + PUSH";
                statusColor = PALETTE.emerald;
            } else if (info.status === "water") {
                fill = PALETTE.cardInner;
                border = PALETTE.borderStrong;
                statusText = "grid == '0'";
                statusColor = PALETTE.textSubtle;
            } else if (info.status === "oob") {
                fill = PALETTE.crimsonBg;
                border = "#5a2b2f";
                statusText = "OUT";
                statusColor = PALETTE.crimsonBright;
            }
        }

        drawCard(svg, x + 14, ry, w - 28, rowH, border, info?.status === "enqueued" ? 1.5 : 1.1, fill, 7);

        const dirLabel = `${DIR_NAMES[dir]} (${ROW_DIRS[dir] >= 0 ? `+${ROW_DIRS[dir]}` : ROW_DIRS[dir]},${COL_DIRS[dir] >= 0 ? `+${COL_DIRS[dir]}` : COL_DIRS[dir]})`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + 24,
                    y: rcy,
                    fill: info?.status === "enqueued" ? PALETTE.emerald : PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": 10.2,
                    "font-weight": 700,
                    "dominant-baseline": "central",
                },
                dirLabel
            )
        );

        const coordText = info ? `(${info.r}, ${info.c})` : DIR_LABELS[dir];
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + 132,
                    y: rcy,
                    fill: info?.status === "enqueued" ? PALETTE.text : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.2,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                coordText
            )
        );

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + w - 24,
                    y: rcy,
                    fill: statusColor,
                    "font-family": FONT_MONO,
                    "font-size": 9.8,
                    "font-weight": 700,
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                statusText
            )
        );
    }

    // Outer loop counters strip
    const stripY = rowY0 + 4 * (rowH + rowGap) + 6;
    drawCard(svg, x + 14, stripY, w - 28, 30, PALETTE.border, 1.1, PALETTE.cardInner, 7);
    const scanText = snap.scanCell ? `scan (row, col) = (${snap.scanCell[0]}, ${snap.scanCell[1]})` : "scan complete";
    svg.appendChild(
        svgEl(
            "text",
            {
                x: x + w / 2,
                y: stripY + 15,
                fill: PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(scanText, w - 42, 10.8, 9, true),
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            scanText
        )
    );
}

function drawQueueCard(svg, x, y, w, h, snap) {
    const queue = snap.queue || [];
    const newlyPushedSet = new Set((snap.pushedCells || []).map(([r, c]) => `${r},${c}`));
    const activeBorder = newlyPushedSet.size > 0 ? PALETTE.teal : queue.length > 0 ? PALETTE.borderStrong : PALETTE.border;
    drawCard(svg, x, y, w, h, activeBorder, 1.4);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: x + 16,
                y: y + 18,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 13.5,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            "bfsQueue"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: x + 90,
                y: y + 18,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "dominant-baseline": "central",
            },
            "FIFO"
        )
    );
    drawPill(svg, x + w - 46, y + 18, 68, 20, `size = ${queue.length}`, {
        fill: PALETTE.cardInner,
        border: queue.length > 0 ? PALETTE.teal : PALETTE.border,
        fg: queue.length > 0 ? PALETTE.tealBright : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 700,
    });

    const laneX = x + 14;
    const laneY = y + 36;
    const laneW = w - 28;
    const laneH = h - 50;
    drawCard(svg, laneX, laneY, laneW, laneH, PALETTE.border, 1.1, PALETTE.cardInner, 8);

    if (queue.length === 0) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: laneX + laneW / 2,
                    y: laneY + laneH / 2,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 11,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "empty queue"
            )
        );
        return;
    }

    const cols = 3;
    const maxVisible = 9;
    const chipGapX = 8;
    const chipGapY = 6;
    const chipW = Math.floor((laneW - 20 - (cols - 1) * chipGapX) / cols);
    const chipH = 24;
    const showOverflow = queue.length > maxVisible;
    const visibleCount = showOverflow ? maxVisible - 1 : queue.length;

    svg.appendChild(
        svgEl(
            "text",
            {
                x: laneX + 10,
                y: laneY + 11,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 8.6,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "FRONT"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: laneX + laneW - 10,
                y: laneY + 11,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 8.6,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            "BACK"
        )
    );

    const gridTop = laneY + 23;
    for (let idx = 0; idx < visibleCount; idx += 1) {
        const [qr, qc] = queue[idx];
        const colIdx = idx % cols;
        const rowIdx = Math.floor(idx / cols);
        const cx = laneX + 10 + colIdx * (chipW + chipGapX) + chipW / 2;
        const cy = gridTop + rowIdx * (chipH + chipGapY) + chipH / 2;
        const isNew = newlyPushedSet.has(`${qr},${qc}`);
        const isFront = idx === 0 && !isNew;

        drawPill(svg, cx, cy, chipW, chipH, `(${qr},${qc})`, {
            fill: isNew ? PALETTE.emeraldBg : isFront ? PALETTE.brassBg : PALETTE.tealBg,
            border: isNew ? PALETTE.emerald : isFront ? PALETTE.brass : PALETTE.teal,
            fg: isNew ? PALETTE.emerald : isFront ? PALETTE.brassBright : PALETTE.tealBright,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
            fontWeight: 700,
            strokeWidth: isFront || isNew ? 1.5 : 1.1,
        });
    }

    if (showOverflow) {
        const idx = visibleCount;
        const colIdx = idx % cols;
        const rowIdx = Math.floor(idx / cols);
        const cx = laneX + 10 + colIdx * (chipW + chipGapX) + chipW / 2;
        const cy = gridTop + rowIdx * (chipH + chipGapY) + chipH / 2;
        drawPill(svg, cx, cy, chipW, chipH, `+${queue.length - visibleCount}`, {
            fill: PALETTE.card,
            border: PALETTE.borderStrong,
            fg: PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
            dashed: "3 2",
        });
    }
}

function renderIslandsSvg(snap) {
    const { grid, islandIds, rows, cols } = snap;
    const width = 920;
    const mainY = 60;
    const mainH = 382;
    const leftX = 32;
    const leftW = 548;
    const rightX = 594;
    const rightW = 294;
    const returnY = mainY + mainH + 14;
    const returnH = 66;
    const totalH = returnY + returnH + 22;

    const svg = createAtelierCanvas(width, totalH, `Number of Islands state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "200. Number of Islands",
        subtitle: `|  ${rows} x ${cols} grid  |  BFS flood-fill`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // Left Card: Grid
    const gridOutline = snap.phase === "complete" ? PALETTE.emerald : snap.phase === "new-island" ? PALETTE.brass : PALETTE.border;
    drawCard(svg, leftX, mainY, leftW, mainH, gridOutline, snap.phase === "complete" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: leftX + 20,
                y: mainY + 20,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 14.5,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            "grid"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: leftX + 62,
                y: mainY + 20,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 11,
                "dominant-baseline": "central",
            },
            "('1' = land, '0' = water / sunk)"
        )
    );

    const countLabel = `islandCount = ${snap.islandCount}`;
    const countPillW = Math.max(120, Math.ceil(estTextWidth(countLabel, 11, true) + 24));
    drawPill(svg, leftX + leftW - 18 - countPillW / 2, mainY + 20, countPillW, 24, countLabel, {
        fill: snap.phase === "complete" ? PALETTE.emeraldBg : PALETTE.brassBg,
        border: snap.phase === "complete" ? PALETTE.emerald : PALETTE.brass,
        fg: snap.phase === "complete" ? PALETTE.emerald : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 11,
        fontWeight: 700,
    });

    const layout = computeGridLayout(rows, cols, leftX, mainY, leftW, mainH);
    const { cellSize, gap, startX, startY } = layout;

    const queuedSet = new Set((snap.queue || []).map(([r, c]) => `${r},${c}`));
    const pushedSet = new Set((snap.pushedCells || []).map(([r, c]) => `${r},${c}`));
    const curKey = snap.curCell ? `${snap.curCell[0]},${snap.curCell[1]}` : null;
    const scanKey = snap.scanCell ? `${snap.scanCell[0]},${snap.scanCell[1]}` : null;

    // Column & row indices
    for (let c = 0; c < cols; c += 1) {
        const cx = startX + c * (cellSize + gap) + cellSize / 2;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: startY - 11,
                    fill: snap.scanCell && snap.scanCell[1] === c ? PALETTE.brassBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(c)
            )
        );
    }
    for (let r = 0; r < rows; r += 1) {
        const cy = startY + r * (cellSize + gap) + cellSize / 2;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: startX - 14,
                    y: cy,
                    fill: snap.scanCell && snap.scanCell[0] === r ? PALETTE.brassBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10,
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                String(r)
            )
        );
    }

    const cellCenters = [];
    for (let r = 0; r < rows; r += 1) {
        const rowCenters = [];
        for (let c = 0; c < cols; c += 1) {
            const x = startX + c * (cellSize + gap);
            const y = startY + r * (cellSize + gap);
            const cx = x + cellSize / 2;
            const cy = y + cellSize / 2;
            rowCenters.push([cx, cy]);

            const key = `${r},${c}`;
            const val = grid[r][c];
            const islId = islandIds[r][c];
            const isCur = key === curKey;
            const isPushed = pushedSet.has(key);
            const isQueued = queuedSet.has(key);
            const isScan = key === scanKey && snap.phase === "skip-water";
            const isSeed = key === scanKey && snap.phase === "new-island";

            let fill = "#0a1118";
            let border = "#1f2e3f";
            let fg = "#53687e";
            let bw = 1.2;

            if (val === "1") {
                // Unvisited land
                fill = "#242a22";
                border = "#b58b47";
                fg = PALETTE.brassBright;
                bw = 1.5;
            } else if (islId > 0) {
                const st = islandStyle(islId);
                fill = st.fill;
                border = st.border;
                fg = st.text;
                bw = 1.5;
            }

            if (isScan) {
                border = PALETTE.borderStrong;
                fg = PALETTE.textMuted;
                bw = 1.6;
            }

            if (isQueued && !isPushed && !isCur) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.7;
            }

            if (isPushed || isSeed) {
                svg.appendChild(
                    svgEl("rect", {
                        x: x - 3,
                        y: y - 3,
                        width: cellSize + 6,
                        height: cellSize + 6,
                        rx: 10,
                        fill: "none",
                        stroke: PALETTE.emeraldGlow,
                        "stroke-width": 3.2,
                    })
                );
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.0;
            }

            if (isCur) {
                svg.appendChild(
                    svgEl("rect", {
                        x: x - 3.5,
                        y: y - 3.5,
                        width: cellSize + 7,
                        height: cellSize + 7,
                        rx: 10,
                        fill: "none",
                        stroke: PALETTE.brassGlow,
                        "stroke-width": 3.8,
                    })
                );
                fill = PALETTE.brassBg;
                border = PALETTE.brassBright;
                fg = PALETTE.brassBright;
                bw = 2.2;
            }

            svg.appendChild(
                svgEl("rect", {
                    x,
                    y,
                    width: cellSize,
                    height: cellSize,
                    rx: Math.max(6, Math.min(9, cellSize * 0.16)),
                    fill,
                    stroke: border,
                    "stroke-width": bw,
                })
            );

            // Subtle wave ornament on original untouched water
            if (val === "0" && islId === 0 && cellSize >= 32) {
                drawWaterWave(svg, cx, cy + cellSize * 0.24, cellSize * 0.22, isScan ? PALETTE.textMuted : "#3a5570");
            }

            const fontSize = Math.max(12, Math.min(20, Math.round(cellSize * 0.36)));
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: islId > 0 || val === "0" ? cy - (cellSize >= 34 ? 2 : 0) : cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fontSize,
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    val
                )
            );

            // Island badge inside sunk cells
            if (islId > 0 && cellSize >= 32) {
                const st = islandStyle(islId);
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: x + cellSize - 5,
                            y: y + cellSize - 7,
                            fill: isCur ? PALETTE.brassBright : isPushed || isSeed ? PALETTE.emerald : st.text,
                            "font-family": FONT_MONO,
                            "font-size": cellSize >= 46 ? 9.2 : 7.8,
                            "font-weight": 700,
                            "text-anchor": "end",
                            "dominant-baseline": "central",
                            opacity: 0.9,
                        },
                        `I${islId}`
                    )
                );
            }

            // Corner queue dot
            if (isQueued && cellSize >= 30) {
                svg.appendChild(
                    svgEl("circle", {
                        cx: x + 8,
                        cy: y + 8,
                        r: cellSize >= 44 ? 3.2 : 2.5,
                        fill: isPushed ? PALETTE.emerald : PALETTE.tealBright,
                    })
                );
            }
        }
        cellCenters.push(rowCenters);
    }

    // Legend bar inside left card bottom
    const legendY = mainY + mainH - 13;
    const legendItems = [
        { color: "#b58b47", label: "'1' land" },
        { color: "#3a5570", label: "'0' water" },
        { color: PALETTE.brassBright, label: "cur" },
        { color: PALETTE.teal, label: "queued" },
        { color: PALETTE.emerald, label: "sunk+push" },
    ];
    let lx = leftX + 24;
    for (const item of legendItems) {
        svg.appendChild(svgEl("circle", { cx: lx, cy: legendY, r: 4, fill: item.color }));
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: lx + 8,
                    y: legendY,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_UI,
                    "font-size": 10,
                    "dominant-baseline": "central",
                },
                item.label
            )
        );
        lx += estTextWidth(item.label, 10, false) + 34;
    }

    // Right Column: 4-dir compass + BFS Queue
    drawCompass(svg, rightX, mainY, rightW, 204, snap);
    drawQueueCard(svg, rightX, mainY + 216, rightW, 166, snap);

    // Bottom Return Card
    const retCy = returnY + returnH / 2;
    const retBorder = snap.phase === "complete" ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, leftX, returnY, width - 64, returnH, retBorder, snap.phase === "complete" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: leftX + 20,
                y: retCy,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "RETURN"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: leftX + 86,
                y: retCy,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 12,
                "dominant-baseline": "central",
            },
            "numIslands(grid)"
        )
    );

    const isDone = snap.phase === "complete";
    drawPill(svg, 410, retCy, isDone ? 116 : 98, 36, isDone ? String(snap.islandCount) : `${snap.islandCount} ...`, {
        fill: isDone ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: isDone ? PALETTE.emerald : PALETTE.borderStrong,
        fg: isDone ? PALETTE.emerald : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 18,
        fontWeight: 700,
        icon: isDone ? "check" : null,
        iconScale: 0.92,
        strokeWidth: 1.6,
    });

    svg.appendChild(
        svgEl(
            "text",
            {
                x: width - 52,
                y: retCy,
                fill: isDone ? PALETTE.emerald : snap.statusColor || PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(snap.statusText, 380, 11.2, 8.8, true),
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            snap.statusText
        )
    );

    // Top-layer BFS beams from curCell to enqueued neighbors
    if (snap.curCell && Array.isArray(snap.dirChecks)) {
        const [cr, cc] = snap.curCell;
        const p0 = cellCenters[cr]?.[cc];
        if (p0) {
            const beamGroup = svgEl("g", { class: "pv-atelier-beam" });
            for (const info of snap.dirChecks) {
                if (info.status === "enqueued") {
                    const p1 = cellCenters[info.r]?.[info.c];
                    if (p1) {
                        const dx = p1[0] - p0[0];
                        const dy = p1[1] - p0[1];
                        const dist = Math.hypot(dx, dy) || 1;
                        const ux = dx / dist;
                        const uy = dy / dist;
                        const start = [p0[0] + ux * (cellSize * 0.24), p0[1] + uy * (cellSize * 0.24)];
                        const end = [p1[0] - ux * (cellSize * 0.24), p1[1] - uy * (cellSize * 0.24)];
                        drawArrowSegment(beamGroup, start, end, PALETTE.emerald, {
                            width: 2.6,
                            headLen: 8,
                            headHalfW: 4.5,
                        });
                    }
                }
            }
            svg.appendChild(beamGroup);
        }
    }

    // Small check icon on newly discovered seed cell
    if (snap.phase === "new-island" && snap.scanCell) {
        const [sr, sc] = snap.scanCell;
        const pt = cellCenters[sr]?.[sc];
        if (pt) {
            drawVectorIcon(svg, pt[0] + cellSize * 0.3, pt[1] - cellSize * 0.3, "check", PALETTE.emerald, 0.72);
        }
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
                    host.appendChild(renderIslandsSvg(snap));
                },
            },
        ],
    };
}

function randInt(lo, hi) {
    return lo + Math.floor(Math.random() * (hi - lo + 1));
}

export default {
    id: 200,
    title: "200. Number of Islands — BFS Flood Fill",
    subtitle:
        "Scans the grid for unvisited `'1'` cells, sinks each connected island to `'0'` via `bfsQueue`, and increments `islandCount`.",
    stageOnly: true,
    presets: [
        {
            name: "Example 1 (1 Island)",
            input: { grid: "11110; 11010; 11000; 00000" },
        },
        {
            name: "Example 2 (3 Islands)",
            input: { grid: "11000; 11000; 00100; 00011" },
        },
        {
            name: "Archipelago (6)",
            input: { grid: "10101; 00000; 01100; 10010" },
        },
        {
            name: "Spiral Island",
            input: { grid: "11111; 00001; 11101; 10001; 11111" },
        },
    ],
    fields: [
        {
            key: "grid",
            label: "grid (rows separated by ';', only '0' and '1')",
            type: "text",
            placeholder: "11110; 11010; 11000; 00000",
        },
    ],
    code: [
        "int islandCount = 0;",
        "int rows = grid.size(), cols = grid[0].size();",
        "int rowDirs[4] = {1, 0, -1, 0};",
        "int colDirs[4] = {0, 1, 0, -1};",
        "",
        "for (int row = 0; row < rows; ++row) {",
        "    for (int col = 0; col < cols; ++col) {",
        "        if (grid[row][col] == '0') continue;",
        "        queue<pair<int, int>> bfsQueue;",
        "        bfsQueue.push({row, col});",
        "        grid[row][col] = '0';",
        "        while (bfsQueue.size()) {",
        "            int curRow = bfsQueue.front().first;",
        "            int curCol = bfsQueue.front().second;",
        "            bfsQueue.pop();",
        "            for (int dir = 0; dir < 4; ++dir) {",
        "                int nextRow = curRow + rowDirs[dir];",
        "                int nextCol = curCol + colDirs[dir];",
        "                if (nextCol >= 0 && nextRow >= 0 && nextRow < rows && nextCol < cols &&",
        "                    grid[nextRow][nextCol] == '1') {",
        "                    grid[nextRow][nextCol] = '0';",
        "                    bfsQueue.push({nextRow, nextCol});",
        "                }",
        "            }",
        "        }",
        "        ++islandCount;",
        "    }",
        "}",
        "return islandCount;",
    ],
    randomInput() {
        const rows = randInt(3, 5);
        const cols = randInt(4, 6);
        const landProb = 0.35 + Math.random() * 0.25;
        const lines = [];
        for (let r = 0; r < rows; r += 1) {
            let line = "";
            for (let c = 0; c < cols; c += 1) {
                line += Math.random() < landProb ? "1" : "0";
            }
            lines.push(line);
        }
        // Guarantee at least one land cell so BFS is always interesting
        const rr = randInt(0, rows - 1);
        const cc = randInt(0, cols - 1);
        const chars = lines[rr].split("");
        chars[cc] = "1";
        lines[rr] = chars.join("");
        return { grid: lines.join("; ") };
    },
    trace(input) {
        const grid = parseGrid(input?.grid);
        const rows = grid.length;
        const cols = grid[0].length;
        const islandIds = Array.from({ length: rows }, () => Array(cols).fill(0));
        const steps = [];
        let playbackTruncated = false;
        let islandCount = 0;
        const MAX_STEPS = 175;
        const pushStep = (title, note, snap) => {
            if (steps.length < MAX_STEPS) {
                steps.push(makeStep(title, note, snap));
            } else {
                playbackTruncated = true;
            }
        };

        pushStep(
            "Initialize grid scan",
            `Set \`islandCount = 0\`, \`rows = ${rows}\`, \`cols = ${cols}\`. Ready to scan row-major order.`,
            {
                grid: cloneGrid(grid),
                islandIds: cloneIds(islandIds),
                rows,
                cols,
                islandCount,
                badgeText: "READY",
                badgeTone: "neutral",
                badgeIcon: null,
                phase: "idle",
                scanCell: null,
                curCell: null,
                queue: [],
                pushedCells: [],
                dirChecks: [],
                statusText: "O(m*n) time  |  O(min(m,n)) space",
                statusColor: PALETTE.textSubtle,
            }
        );

        let skippedBatch = 0;
        for (let row = 0; row < rows; row += 1) {
            for (let col = 0; col < cols; col += 1) {
                if (grid[row][col] === "0") {
                    skippedBatch += 1;
                    // Keep trace crisp and well within 180 steps on larger grids
                    if (rows * cols <= 20 || skippedBatch === 1) {
                        pushStep(
                            `Skip (${row}, ${col}): grid[${row}][${col}] == '0'`,
                            `Cell (${row}, ${col}) is water or already sunk; continue outer scan.`,
                            {
                                grid: cloneGrid(grid),
                                islandIds: cloneIds(islandIds),
                                rows,
                                cols,
                                islandCount,
                                badgeText: "SKIP '0'",
                                badgeTone: "neutral",
                                badgeIcon: null,
                                phase: "skip-water",
                                scanCell: [row, col],
                                curCell: null,
                                queue: [],
                                pushedCells: [],
                                dirChecks: [],
                                statusText: `grid[${row}][${col}] == '0' -> continue`,
                                statusColor: PALETTE.textMuted,
                            }
                        );
                    }
                    continue;
                }

                skippedBatch = 0;
                const activeIslandId = islandCount + 1;
                const bfsQueue = [[row, col]];
                grid[row][col] = "0";
                islandIds[row][col] = activeIslandId;

                pushStep(
                    `Island #${activeIslandId} found at (${row}, ${col})`,
                    `Sank \`grid[${row}][${col}] = '0'\` and pushed \`(${row}, ${col})\` into \`bfsQueue\`.`,
                    {
                        grid: cloneGrid(grid),
                        islandIds: cloneIds(islandIds),
                        rows,
                        cols,
                        islandCount,
                        badgeText: `ISLAND #${activeIslandId}`,
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        phase: "new-island",
                        scanCell: [row, col],
                        curCell: null,
                        queue: bfsQueue.map((p) => p.slice()),
                        pushedCells: [[row, col]],
                        dirChecks: [],
                        statusText: `Sank (${row}, ${col}) -> pushed to bfsQueue`,
                        statusColor: PALETTE.emerald,
                    }
                );

                while (bfsQueue.length > 0) {
                    const [curRow, curCol] = bfsQueue.shift();
                    const dirChecks = [];
                    const pushedCells = [];

                    for (let dir = 0; dir < 4; dir += 1) {
                        const nextRow = curRow + ROW_DIRS[dir];
                        const nextCol = curCol + COL_DIRS[dir];
                        if (nextCol >= 0 && nextRow >= 0 && nextRow < rows && nextCol < cols) {
                            if (grid[nextRow][nextCol] === "1") {
                                grid[nextRow][nextCol] = "0";
                                islandIds[nextRow][nextCol] = activeIslandId;
                                bfsQueue.push([nextRow, nextCol]);
                                pushedCells.push([nextRow, nextCol]);
                                dirChecks.push({ r: nextRow, c: nextCol, status: "enqueued" });
                            } else {
                                dirChecks.push({ r: nextRow, c: nextCol, status: "water" });
                            }
                        } else {
                            dirChecks.push({ r: nextRow, c: nextCol, status: "oob" });
                        }
                    }

                    const pushedSummary =
                        pushedCells.length > 0
                            ? `enqueued ${pushedCells.map(([r, c]) => `(${r},${c})`).join(", ")}`
                            : "no unvisited land neighbors";

                    pushStep(
                        `Pop (${curRow}, ${curCol}) — ${pushedCells.length} pushed`,
                        `Checked 4 cardinal directions from \`(${curRow}, ${curCol})\`: ${pushedSummary}.`,
                        {
                            grid: cloneGrid(grid),
                            islandIds: cloneIds(islandIds),
                            rows,
                            cols,
                            islandCount,
                            badgeText: pushedCells.length > 0 ? "FLOOD FILL" : "DEQUEUE",
                            badgeTone: pushedCells.length > 0 ? "teal" : "indigo",
                            badgeIcon: null,
                            phase: "bfs-expand",
                            scanCell: [row, col],
                            curCell: [curRow, curCol],
                            queue: bfsQueue.map((p) => p.slice()),
                            pushedCells,
                            dirChecks,
                            statusText: `(${curRow},${curCol}) -> ${pushedSummary}`,
                            statusColor: pushedCells.length > 0 ? PALETTE.tealBright : PALETTE.textMuted,
                        }
                    );
                }

                islandCount += 1;
                pushStep(
                    `Island #${islandCount} sunk -> ++islandCount`,
                    `\`bfsQueue\` is empty. Increment \`islandCount\` to ${islandCount} and resume scanning.`,
                    {
                        grid: cloneGrid(grid),
                        islandIds: cloneIds(islandIds),
                        rows,
                        cols,
                        islandCount,
                        badgeText: `COUNT = ${islandCount}`,
                        badgeTone: "brass",
                        badgeIcon: "check",
                        phase: "island-done",
                        scanCell: [row, col],
                        curCell: null,
                        queue: [],
                        pushedCells: [],
                        dirChecks: [],
                        statusText: `bfsQueue empty -> islandCount = ${islandCount}`,
                        statusColor: PALETTE.brassBright,
                    }
                );
            }
        }

        // Guarantee final return step even if MAX_STEPS was approached
        const finalSnap = {
            grid: cloneGrid(grid),
            islandIds: cloneIds(islandIds),
            rows,
            cols,
            islandCount,
            badgeText: "COMPLETE",
            badgeTone: "emerald",
            badgeIcon: "check",
            phase: "complete",
            scanCell: null,
            curCell: null,
            queue: [],
            pushedCells: [],
            dirChecks: [],
            statusText: `Found ${islandCount} ${islandCount === 1 ? "island" : "islands"}  |  O(m*n) time`,
            statusColor: PALETTE.emerald,
        };
        steps.push(
            makeStep(
                `Complete: return ${islandCount}`,
                `All ${rows * cols} cells scanned and every island sunk to '0'. Returned \`${islandCount}\`.`,
                finalSnap
            )
        );

        Object.assign(steps.at(-1), { result: islandCount, computationComplete: true, playbackTruncated });
        return steps;
    },
};
