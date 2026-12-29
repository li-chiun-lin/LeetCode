/**
 * Bespoke Atelier SVG visualization for LeetCode #51: N-Queens.
 * Grounded strictly in `0/51. N-Queens.md`:
 *   - Row-by-row backtracking via dfs(board, row, n, results)
 *   - hasConflict(board, row, col):
 *       1) column col across all rows
 *       2) top-left main diagonal (r--, c--) while r >= 0 && c >= 0
 *       3) top-right anti-diagonal (r--, c++) while r >= 0 && c < n
 *   - Place 'Q', recurse on row + 1, restore '.' on backtrack
 *   - Record snapshot into results when row == n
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
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const MAX_TRACE_STEPS = 120;
const CANVAS_W = 920;

function drawQueenCrown(parent, cx, cy, size, fill, stroke, jewelFill = null) {
    const s = size / 44;
    const d = [
        `M ${(cx - 13 * s).toFixed(2)} ${(cy + 9 * s).toFixed(2)}`,
        `L ${(cx - 16 * s).toFixed(2)} ${(cy - 7 * s).toFixed(2)}`,
        `L ${(cx - 7 * s).toFixed(2)} ${(cy + 1 * s).toFixed(2)}`,
        `L ${cx.toFixed(2)} ${(cy - 12 * s).toFixed(2)}`,
        `L ${(cx + 7 * s).toFixed(2)} ${(cy + 1 * s).toFixed(2)}`,
        `L ${(cx + 16 * s).toFixed(2)} ${(cy - 7 * s).toFixed(2)}`,
        `L ${(cx + 13 * s).toFixed(2)} ${(cy + 9 * s).toFixed(2)}`,
        "Z",
    ].join(" ");

    parent.appendChild(
        svgEl("path", {
            d,
            fill,
            stroke,
            "stroke-width": Math.max(1.1, 1.8 * s).toFixed(2),
            "stroke-linejoin": "round",
        })
    );
    // Base band
    parent.appendChild(
        svgEl("rect", {
            x: cx - 13 * s,
            y: cy + 10.5 * s,
            width: 26 * s,
            height: Math.max(2.2, 3.6 * s),
            rx: Math.max(1, 1.6 * s),
            fill: stroke,
        })
    );
    // Tiny tip jewels
    const jr = Math.max(1.1, 2.0 * s);
    const jColor = jewelFill || stroke;
    const tips = [
        [cx - 16 * s, cy - 8.2 * s],
        [cx, cy - 13.4 * s],
        [cx + 16 * s, cy - 8.2 * s],
    ];
    for (const [tx, ty] of tips) {
        parent.appendChild(svgEl("circle", { cx: tx, cy: ty, r: jr, fill: jColor }));
    }
}

function drawMiniBoard(parent, x, y, size, solRows, n, label) {
    const pad = 4;
    const inner = size - pad * 2;
    const cell = inner / n;
    drawCard(parent, x, y, size, size, PALETTE.emerald, 1.2, PALETTE.cardInner, 7);

    for (let r = 0; r < n; r += 1) {
        const rowStr = solRows[r];
        for (let c = 0; c < n; c += 1) {
            const tx = x + pad + c * cell;
            const ty = y + pad + r * cell;
            const isLight = (r + c) % 2 === 0;
            const hasQ = rowStr[c] === "Q";
            parent.appendChild(
                svgEl("rect", {
                    x: tx,
                    y: ty,
                    width: cell,
                    height: cell,
                    fill: hasQ ? PALETTE.emeraldBg : isLight ? "#172230" : "#0e151e",
                })
            );
            if (hasQ) {
                parent.appendChild(
                    svgEl("circle", {
                        cx: tx + cell / 2,
                        cy: ty + cell / 2,
                        r: Math.max(1.6, cell * 0.30),
                        fill: PALETTE.emerald,
                    })
                );
            }
        }
    }

    const colSeq = solRows.map((r) => r.indexOf("Q")).join(",");
    parent.appendChild(
        svgEl(
            "text",
            {
                x: x + size / 2,
                y: y + size + 10.5,
                fill: PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(`${label} [${colSeq}]`, size + 24, 9.2, 7.6, true),
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            `${label} [${colSeq}]`
        )
    );
}

function renderCheckRow(svg, x, y, w, h, title, expr, statusObj) {
    let border = PALETTE.border;
    let fill = PALETTE.cardInner;
    let pillFill = PALETTE.card;
    let pillBorder = PALETTE.borderStrong;
    let pillFg = PALETTE.textSubtle;
    let pillText = "IDLE";
    let pillIcon = null;

    if (statusObj.state === "clear") {
        border = "#245742";
        fill = "#11211b";
        pillFill = PALETTE.emeraldBg;
        pillBorder = PALETTE.emerald;
        pillFg = PALETTE.emerald;
        pillText = "CLEAR";
        pillIcon = "check";
    } else if (statusObj.state === "conflict") {
        border = PALETTE.crimson;
        fill = PALETTE.crimsonBg;
        pillFill = PALETTE.crimsonGlow;
        pillBorder = PALETTE.crimson;
        pillFg = PALETTE.crimsonBright;
        pillText = `HIT (${statusObj.r},${statusObj.c})`;
        pillIcon = "cross";
    } else if (statusObj.state === "skipped") {
        border = PALETTE.border;
        fill = "#0c1219";
        pillFill = PALETTE.card;
        pillBorder = PALETTE.border;
        pillFg = PALETTE.textSubtle;
        pillText = "SKIP";
    } else if (statusObj.state === "checking") {
        border = PALETTE.brass;
        fill = PALETTE.brassBg;
        pillFill = PALETTE.brassGlow;
        pillBorder = PALETTE.brass;
        pillFg = PALETTE.brassBright;
        pillText = "ACTIVE";
    }

    drawCard(svg, x, y, w, h, border, statusObj.state === "conflict" ? 1.7 : 1.2, fill, 8);

    // Label badge on left
    const tagColors = {
        col: PALETTE.brassBright,
        diag1: PALETTE.indigo,
        diag2: PALETTE.tealBright,
    };
    svg.appendChild(
        svgEl(
            "text",
            {
                x: x + 12,
                y: y + h / 2,
                fill: statusObj.state === "skipped" ? PALETTE.textSubtle : tagColors[title] || PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 12,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            title
        )
    );

    svg.appendChild(
        svgEl(
            "text",
            {
                x: x + 64,
                y: y + h / 2,
                fill: statusObj.state === "skipped" ? PALETTE.textSubtle : PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(expr, w - 182, 10.5, 8.6, true),
                "dominant-baseline": "central",
            },
            expr
        )
    );

    const pillW = Math.max(82, Math.min(106, Math.ceil(estTextWidth(pillText, 9.6, true) + (pillIcon ? 26 : 16))));
    drawPill(svg, x + w - 10 - pillW / 2, y + h / 2, pillW, 21, pillText, {
        fill: pillFill,
        border: pillBorder,
        fg: pillFg,
        fontFamily: FONT_MONO,
        fontSize: 9.6,
        fontWeight: 700,
        icon: pillIcon,
        iconScale: 0.76,
    });
}

function renderNQueensSvg(snap) {
    const {
        n,
        board,
        phase,
        badgeText,
        badgeTone,
        badgeIcon,
        row,
        col,
        conflict,
        checkStatus,
        rays,
        resultsCount,
        solutionPreviews,
        checks,
        actionTag,
        actionTone,
        actionText,
        actionRight,
        truncated,
    } = snap;

    const mainY = 58;
    const leftX = 32;
    const leftW = 446;
    const rightX = 496;
    const rightW = 392;

    const checkCardH = 190;
    const solCardH = 248;
    const rightGap = 12;
    const cardH = Math.max(450, checkCardH + rightGap + solCardH);

    const botY = mainY + cardH + 12;
    const botH = 66;
    const totalH = botY + botH + 20;

    const svg = createAtelierCanvas(CANVAS_W, totalH, `N-Queens n=${n}: ${badgeText}`);

    // Status-only header badge (no problem title or subtitle inside SVG)
    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: CANVAS_W,
    });

    // ─── Left Card: NxN Obsidian Chessboard ───
    const boardOutline =
        phase === "solution" || (phase === "complete" && resultsCount > 0)
            ? PALETTE.emerald
            : phase === "conflict" || (phase === "complete" && resultsCount === 0)
              ? PALETTE.crimson
              : phase === "place"
                ? PALETTE.brass
                : PALETTE.border;

    drawCard(svg, leftX, mainY, leftW, cardH, boardOutline, boardOutline === PALETTE.border ? 1.4 : 1.7);

    // Card header bar
    svg.appendChild(
        svgEl(
            "text",
            {
                x: leftX + 20,
                y: mainY + 21,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 14,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            "board"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: leftX + 74,
                y: mainY + 21,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 11.5,
                "dominant-baseline": "central",
            },
            `${n} × ${n}`
        )
    );
    const placedCount = board.reduce((acc, r) => acc + r.filter((ch) => ch === "Q").length, 0);
    drawPill(svg, leftX + leftW - 68, mainY + 21, 98, 22, `queens: ${placedCount}/${n}`, {
        fill: placedCount === n ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: placedCount === n ? PALETTE.emerald : PALETTE.borderStrong,
        fg: placedCount === n ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
        fontWeight: 600,
    });

    // Compute board geometry tightly inside left card
    const maxGridPx = 328;
    const desiredMaxCell = n === 1 ? 116 : n === 2 ? 98 : n === 3 ? 84 : 74;
    const cellSize = Math.min(desiredMaxCell, Math.floor(maxGridPx / n));
    const gridPx = cellSize * n;
    const gridX = leftX + Math.round((leftW - gridPx) / 2) + 8;
    const gridY = mainY + 56 + Math.round((318 - gridPx) / 2);

    const cellCenter = (r, c) => [gridX + c * cellSize + cellSize / 2, gridY + r * cellSize + cellSize / 2];

    // Subtle board frame behind tiles
    drawCard(svg, gridX - 4, gridY - 4, gridPx + 8, gridPx + 8, PALETTE.borderStrong, 1.5, "#090f15", 8);

    // Draw alternating obsidian chessboard tiles
    for (let r = 0; r < n; r += 1) {
        const isActiveRow = row !== null && r === row && phase !== "complete" && phase !== "solution" && phase !== "init";
        for (let c = 0; c < n; c += 1) {
            const tx = gridX + c * cellSize;
            const ty = gridY + r * cellSize;
            const isLight = (r + c) % 2 === 0;
            let tileFill = isLight ? "#192433" : "#0e151f";
            let tileStroke = "#223041";
            if (isActiveRow) {
                tileFill = isLight ? "#202731" : "#151b24";
            }
            svg.appendChild(
                svgEl("rect", {
                    x: tx,
                    y: ty,
                    width: cellSize,
                    height: cellSize,
                    fill: tileFill,
                    stroke: tileStroke,
                    "stroke-width": 0.9,
                })
            );
        }
    }

    // Active row subtle side indicator arrow
    if (row !== null && row >= 0 && row < n && phase !== "complete" && phase !== "solution" && phase !== "init") {
        const ry = gridY + row * cellSize + cellSize / 2;
        svg.appendChild(
            svgEl("rect", {
                x: gridX - 3,
                y: gridY + row * cellSize,
                width: gridPx + 6,
                height: cellSize,
                fill: "none",
                stroke: phase === "conflict" ? PALETTE.crimson : PALETTE.brass,
                "stroke-width": 1.1,
                "stroke-opacity": "0.38",
                "stroke-dasharray": "4 3",
            })
        );
        drawVectorIcon(svg, gridX - 32, ry, "right", phase === "conflict" ? PALETTE.crimsonBright : PALETTE.brassBright, 0.78);
    }

    // Column & row headers
    for (let i = 0; i < n; i += 1) {
        const isColHi = col !== null && i === col && phase !== "complete" && phase !== "solution" && phase !== "init";
        const isRowHi = row !== null && i === row && phase !== "complete" && phase !== "solution" && phase !== "init";
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: gridX + i * cellSize + cellSize / 2,
                    y: gridY - 14,
                    fill: isColHi ? (phase === "conflict" ? PALETTE.crimsonBright : PALETTE.brassBright) : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "font-weight": isColHi ? 700 : 500,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `c${i}`
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: gridX - 18,
                    y: gridY + i * cellSize + cellSize / 2,
                    fill: isRowHi ? (phase === "conflict" ? PALETTE.crimsonBright : PALETTE.brassBright) : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "font-weight": isRowHi ? 700 : 500,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `r${i}`
            )
        );
    }

    // Live Attack Rays (clipped cleanly to board bounds)
    if (rays && rays.length > 0) {
        const rayGroup = svgEl("g");
        for (const ray of rays) {
            const [x1, y1] = cellCenter(ray.r1, ray.c1);
            const [x2, y2] = cellCenter(ray.r2, ray.c2);
            const isCrit = ray.tone === "crimson";
            const isBrass = ray.tone === "brass";
            const strokeColor = isCrit ? PALETTE.crimson : isBrass ? PALETTE.brass : ray.tone === "emerald" ? PALETTE.emerald : PALETTE.teal;
            const glowColor = isCrit ? "#d94b3d" : isBrass ? "#d9a04e" : ray.tone === "emerald" ? "#66d48f" : "#4db8ac";

            // Soft translucent attack band
            rayGroup.appendChild(
                svgEl("line", {
                    x1,
                    y1,
                    x2,
                    y2,
                    stroke: glowColor,
                    "stroke-width": Math.max(7, cellSize * 0.24),
                    "stroke-linecap": "round",
                    "stroke-opacity": isCrit ? "0.24" : "0.14",
                })
            );
            // Crisp center ray line
            rayGroup.appendChild(
                svgEl("line", {
                    x1,
                    y1,
                    x2,
                    y2,
                    stroke: strokeColor,
                    "stroke-width": isCrit ? 2.6 : 1.7,
                    "stroke-linecap": "round",
                    "stroke-dasharray": isCrit ? null : "5 4",
                    "stroke-opacity": isCrit ? "0.95" : "0.78",
                })
            );
        }
        svg.appendChild(rayGroup);
    }

    // Draw trial / conflict / backtrack cell highlights + glow
    if (conflict) {
        const [cx, cy] = cellCenter(conflict.r, conflict.c);
        const tx = gridX + conflict.c * cellSize;
        const ty = gridY + conflict.r * cellSize;
        svg.appendChild(
            svgEl("rect", {
                x: tx + 1.5,
                y: ty + 1.5,
                width: cellSize - 3,
                height: cellSize - 3,
                rx: 6,
                fill: PALETTE.crimsonBg,
                "fill-opacity": "0.85",
                stroke: PALETTE.crimson,
                "stroke-width": 2.4,
            })
        );
        svg.appendChild(
            svgEl("circle", {
                cx,
                cy,
                r: Math.max(10, cellSize * 0.36),
                fill: "none",
                stroke: PALETTE.crimsonGlow,
                "stroke-width": 4,
            })
        );
    }

    if (row !== null && col !== null && row >= 0 && row < n && col >= 0 && col < n && phase !== "init" && phase !== "complete") {
        const tx = gridX + col * cellSize;
        const ty = gridY + row * cellSize;
        const [cx, cy] = cellCenter(row, col);

        if (phase === "conflict") {
            svg.appendChild(
                svgEl("rect", {
                    x: tx + 1.5,
                    y: ty + 1.5,
                    width: cellSize - 3,
                    height: cellSize - 3,
                    rx: 6,
                    fill: PALETTE.crimsonBg,
                    "fill-opacity": "0.72",
                    stroke: PALETTE.crimsonBright,
                    "stroke-width": 2.2,
                })
            );
            drawVectorIcon(svg, cx, cy, "cross", PALETTE.crimsonBright, Math.max(0.95, cellSize / 46));
        } else if (phase === "place") {
            svg.appendChild(
                svgEl("rect", {
                    x: tx - 2,
                    y: ty - 2,
                    width: cellSize + 4,
                    height: cellSize + 4,
                    rx: 8,
                    fill: "none",
                    stroke: PALETTE.brassGlow,
                    "stroke-width": 4,
                })
            );
            svg.appendChild(
                svgEl("rect", {
                    x: tx + 1.5,
                    y: ty + 1.5,
                    width: cellSize - 3,
                    height: cellSize - 3,
                    rx: 6,
                    fill: PALETTE.brassBg,
                    stroke: PALETTE.brassBright,
                    "stroke-width": 2.2,
                })
            );
        } else if (phase === "backtrack") {
            svg.appendChild(
                svgEl("rect", {
                    x: tx + 2.5,
                    y: ty + 2.5,
                    width: cellSize - 5,
                    height: cellSize - 5,
                    rx: 6,
                    fill: PALETTE.indigoBg,
                    "fill-opacity": "0.62",
                    stroke: PALETTE.indigo,
                    "stroke-width": 1.8,
                    "stroke-dasharray": "4 3",
                })
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: cy,
                        fill: PALETTE.indigo,
                        "font-family": FONT_MONO,
                        "font-size": Math.max(10, Math.round(cellSize * 0.28)),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    "."
                )
            );
        }
    }

    // Draw placed Queens with vector crown markers
    for (let r = 0; r < n; r += 1) {
        for (let c = 0; c < n; c += 1) {
            if (board[r][c] !== "Q") continue;
            const [cx, cy] = cellCenter(r, c);
            const isConflictQ = Boolean(conflict && conflict.r === r && conflict.c === c);
            const isTrialQ = phase === "place" && row === r && col === c;
            const isSolQ = phase === "solution" || (phase === "complete" && resultsCount > 0);

            if (isSolQ) {
                const tx = gridX + c * cellSize;
                const ty = gridY + r * cellSize;
                svg.appendChild(
                    svgEl("rect", {
                        x: tx + 1.5,
                        y: ty + 1.5,
                        width: cellSize - 3,
                        height: cellSize - 3,
                        rx: 6,
                        fill: PALETTE.emeraldBg,
                        "fill-opacity": "0.86",
                        stroke: PALETTE.emerald,
                        "stroke-width": 1.6,
                    })
                );
            }

            const crownSize = Math.max(24, Math.min(46, cellSize * 0.68));
            if (isConflictQ) {
                drawQueenCrown(svg, cx, cy, crownSize, "#5c2023", PALETTE.crimsonBright, PALETTE.crimson);
            } else if (isTrialQ) {
                drawQueenCrown(svg, cx, cy, crownSize, "#473517", PALETTE.brassBright, PALETTE.brass);
            } else if (isSolQ) {
                drawQueenCrown(svg, cx, cy, crownSize, "#1a4634", PALETTE.emerald, "#9ef0bd");
            } else {
                drawQueenCrown(svg, cx, cy, crownSize, "#1a2f3a", PALETTE.tealBright, PALETTE.teal);
            }
        }
    }

    // Legend strip along bottom of board card
    const legY = mainY + cardH - 22;
    const legendItems = [
        { label: "Placed Q", color: PALETTE.tealBright },
        { label: "Trial", color: PALETTE.brassBright },
        { label: "Conflict", color: PALETTE.crimsonBright },
        { label: "Solution", color: PALETTE.emerald },
    ];
    let lx = leftX + 26;
    for (const item of legendItems) {
        svg.appendChild(svgEl("circle", { cx: lx, cy: legY, r: 4.2, fill: item.color }));
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: lx + 9,
                    y: legY,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_UI,
                    "font-size": 10.5,
                    "dominant-baseline": "central",
                },
                item.label
            )
        );
        lx += estTextWidth(item.label, 10.5, false) + 34;
    }

    // ─── Right Top Card: Conflict Check Badges ───
    const checkBorder = phase === "conflict" ? PALETTE.crimson : phase === "place" ? PALETTE.brass : PALETTE.border;
    drawCard(svg, rightX, mainY, rightW, checkCardH, checkBorder, phase === "conflict" || phase === "place" ? 1.6 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: rightX + 18,
                y: mainY + 21,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.8,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "CONFLICT CHECK"
        )
    );

    const candText = row !== null && col !== null && phase !== "complete" && phase !== "solution" ? `try (${row}, ${col})` : `row = ${row ?? "-"}`;
    const candTone = phase === "conflict" ? TONES.crimson : phase === "place" ? TONES.brass : TONES.neutral;
    drawPill(svg, rightX + rightW - 64, mainY + 21, 96, 22, candText, {
        fill: candTone.fill,
        border: candTone.border,
        fg: candTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
        fontWeight: 700,
    });

    const diag1Expr = row !== null && col !== null && phase !== "init" && phase !== "complete" ? `r-c = ${row - col} (up-L)` : "r-c const (up-L)";
    const diag2Expr = row !== null && col !== null && phase !== "init" && phase !== "complete" ? `r+c = ${row + col} (up-R)` : "r+c const (up-R)";
    const colExpr = col !== null && phase !== "init" && phase !== "complete" ? `line[${col}] != '.'` : "line[col] != '.'";

    renderCheckRow(svg, rightX + 16, mainY + 42, rightW - 32, 36, "col", colExpr, checkStatus.col);
    renderCheckRow(svg, rightX + 16, mainY + 86, rightW - 32, 36, "diag1", diag1Expr, checkStatus.diag1);
    renderCheckRow(svg, rightX + 16, mainY + 130, rightW - 32, 36, "diag2", diag2Expr, checkStatus.diag2);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: rightX + 18,
                y: mainY + 178,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 9.8,
                "dominant-baseline": "central",
            },
            "Checks run upward only on diagonals (below is '.')"
        )
    );

    // ─── Right Bottom Card: Found Solutions & Mini Thumbnails ───
    const solY = mainY + checkCardH + rightGap;
    const solBorder = resultsCount > 0 && (phase === "solution" || phase === "complete") ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, rightX, solY, rightW, solCardH, solBorder, solBorder === PALETTE.emerald ? 1.6 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: rightX + 18,
                y: solY + 21,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.8,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "SOLUTIONS"
        )
    );

    drawPill(svg, rightX + rightW - 142, solY + 21, 90, 22, `found: ${resultsCount}`, {
        fill: resultsCount > 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: resultsCount > 0 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: resultsCount > 0 ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
        fontWeight: 700,
    });
    drawPill(svg, rightX + rightW - 56, solY + 21, 74, 22, `chk: ${checks}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 600,
    });

    if (solutionPreviews.length === 0) {
        drawCard(svg, rightX + 18, solY + 46, rightW - 36, 134, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rightX + rightW / 2,
                    y: solY + 104,
                    fill: phase === "complete" ? PALETTE.crimsonBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 12,
                    "font-weight": 600,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                phase === "complete" ? "0 valid placements exist" : "No valid board recorded yet"
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rightX + rightW / 2,
                    y: solY + 126,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_UI,
                    "font-size": 10.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                phase === "complete"
                    ? `Exhausted all checks for n = ${n}`
                    : `Snapshots appear when row == ${n}`
            )
        );
    } else {
        const shown = solutionPreviews.slice(0, 6);
        const thumbSize = 62;
        const colGap = 52;
        const rowGap = 28;
        const colsPerRow = 3;
        const gridTotalW = colsPerRow * thumbSize + (colsPerRow - 1) * colGap;
        const startX = rightX + Math.round((rightW - gridTotalW) / 2);
        const startY = solY + 42;

        shown.forEach((solRows, idx) => {
            const tr = Math.floor(idx / colsPerRow);
            const tc = idx % colsPerRow;
            const tx = startX + tc * (thumbSize + colGap);
            const ty = startY + tr * (thumbSize + rowGap);
            drawMiniBoard(svg, tx, ty, thumbSize, solRows, n, `#${idx + 1}`);
        });
    }

    const solFoot =
        resultsCount > 6
            ? `Showing first 6 of ${resultsCount} valid boards (+${resultsCount - 6} more)`
            : truncated
              ? `Trace capped at ${MAX_TRACE_STEPS} steps; full DFS completed`
              : "Mini boards record queen column indices per row";
    svg.appendChild(
        svgEl(
            "text",
            {
                x: rightX + 18,
                y: solY + solCardH - 14,
                fill: resultsCount > 6 ? PALETTE.emerald : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 9.8,
                "dominant-baseline": "central",
            },
            solFoot
        )
    );

    // ─── Bottom Card: In-Canvas Step Action / Status Narration ───
    const actToneObj = TONES[actionTone] || TONES.neutral;
    drawCard(svg, 32, botY, CANVAS_W - 64, botH, actToneObj.border, actionTone === "neutral" ? 1.4 : 1.7);
    const botCy = botY + botH / 2;

    drawPill(svg, 98, botCy, 102, 26, actionTag, {
        fill: actToneObj.fill,
        border: actToneObj.border,
        fg: actToneObj.fg,
        fontFamily: FONT_UI,
        fontSize: 10.2,
        fontWeight: 700,
        letterSpacing: "0.05em",
    });

    svg.appendChild(
        svgEl(
            "text",
            {
                x: 164,
                y: botCy,
                fill: actionTone === "neutral" ? PALETTE.textMuted : actToneObj.fg,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(actionText, 480, 12.2, 9.5, true),
                "font-weight": 600,
                "dominant-baseline": "central",
            },
            actionText
        )
    );

    svg.appendChild(
        svgEl(
            "text",
            {
                x: CANVAS_W - 50,
                y: botCy,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(actionRight, 210, 10.8, 8.8, true),
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            actionRight
        )
    );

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
                    host.appendChild(renderNQueensSvg(snap));
                },
            },
        ],
    };
}

function cloneBoard(board) {
    return board.map((row) => [...row]);
}

function buildIdleChecks() {
    return {
        col: { state: "idle" },
        diag1: { state: "idle" },
        diag2: { state: "idle" },
    };
}

function buildRaysForCell(row, col, n, conflict, mode) {
    const rays = [];
    // Column ray: top edge to bottom edge when checking/conflict, or queen->row
    if (mode === "conflict" && conflict) {
        if (conflict.kind === "col") {
            rays.push({ r1: conflict.r, c1: col, r2: row, c2: col, tone: "crimson" });
        } else {
            rays.push({ r1: 0, c1: col, r2: n - 1, c2: col, tone: "brass" });
        }

        if (conflict.kind === "diag1") {
            rays.push({ r1: conflict.r, c1: conflict.c, r2: row, c2: col, tone: "crimson" });
        } else if (conflict.kind === "diag2") {
            const k1 = Math.min(row, col);
            if (k1 > 0) rays.push({ r1: row - k1, c1: col - k1, r2: row, c2: col, tone: "brass" });
        }

        if (conflict.kind === "diag2") {
            rays.push({ r1: conflict.r, c1: conflict.c, r2: row, c2: col, tone: "crimson" });
        }
        return rays;
    }

    if (mode === "place") {
        // Subtle brass/teal rays showing guarded lines extending outward
        if (n > 1) {
            rays.push({ r1: 0, c1: col, r2: n - 1, c2: col, tone: "brass" });
            const k1 = Math.min(row, col);
            const k2 = Math.min(n - 1 - row, n - 1 - col);
            if (k1 + k2 > 0) rays.push({ r1: row - k1, c1: col - k1, r2: row + k2, c2: col + k2, tone: "teal" });
            const a1 = Math.min(row, n - 1 - col);
            const a2 = Math.min(n - 1 - row, col);
            if (a1 + a2 > 0) rays.push({ r1: row - a1, c1: col + a1, r2: row + a2, c2: col - a2, tone: "teal" });
        }
    }
    return rays;
}

export default {
    id: 51,
    title: "51. N-Queens — Row-by-Row Backtracking",
    subtitle:
        "Places one queen per row via `dfs(board, row, n, results)`, rejecting columns or upward diagonals flagged by `hasConflict(board, row, col)`.",
    stageOnly: true,
    presets: [
        { name: "n = 4 (2 solutions)", input: { n: 4 } },
        { name: "n = 1 (1 solution)", input: { n: 1 } },
        { name: "n = 3 (0 solutions)", input: { n: 3 } },
        { name: "n = 5 (10 solutions)", input: { n: 5 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (board size, 1–8)",
            type: "number",
            placeholder: "4",
            min: 1,
            max: 8,
        },
    ],
    code: [
        "bool hasConflict(vector<string> &board, int row, int col) {",
        "    for (const auto &line : board)",
        "        if (line[col] != '.') return true;",
        "    for (int r = row, c = col; c >= 0 && r >= 0; --r, --c)",
        "        if (board[r][c] != '.') return true;",
        "    for (int r = row, c = col; c < n && r >= 0; --r, ++c)",
        "        if (board[r][c] != '.') return true;",
        "    return false;",
        "}",
        "void dfs(vector<string> &board, int row, int n, vector<vector<string>> &results) {",
        "    if (row == n) { results.push_back(board); return; }",
        "    for (int col = 0; col < n; ++col) {",
        "        if (hasConflict(board, row, col)) continue;",
        "        board[row][col] = 'Q';",
        "        dfs(board, row + 1, n, results);",
        "        board[row][col] = '.';",
        "    }",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 8) {
            throw new Error("n must be an integer between 1 and 8.");
        }

        const board = Array.from({ length: n }, () => Array(n).fill("."));
        const results = [];
        const steps = [];
        let truncated = false;
        let checks = 0;

        const pushStep = (step) => {
            if (steps.length >= MAX_TRACE_STEPS) {
                truncated = true;
                return;
            }
            steps.push(step);
        };

        function findConflict(row, col) {
            // Exact C++ order: column across all rows, then main diag (-1,-1), then anti-diag (-1,+1)
            for (let r = 0; r < n; r += 1) {
                if (board[r][col] !== ".") {
                    return {
                        r,
                        c: col,
                        kind: "col",
                        reason: `column ${col}`,
                        line: 2,
                        checks: {
                            col: { state: "conflict", r, c: col },
                            diag1: { state: "skipped" },
                            diag2: { state: "skipped" },
                        },
                    };
                }
            }
            for (let r = row, c = col; r >= 0 && c >= 0; r -= 1, c -= 1) {
                if (board[r][c] !== ".") {
                    return {
                        r,
                        c,
                        kind: "diag1",
                        reason: "top-left main diagonal",
                        line: 4,
                        checks: {
                            col: { state: "clear" },
                            diag1: { state: "conflict", r, c },
                            diag2: { state: "skipped" },
                        },
                    };
                }
            }
            for (let r = row, c = col; r >= 0 && c < n; r -= 1, c += 1) {
                if (board[r][c] !== ".") {
                    return {
                        r,
                        c,
                        kind: "diag2",
                        reason: "top-right anti-diagonal",
                        line: 6,
                        checks: {
                            col: { state: "clear" },
                            diag1: { state: "clear" },
                            diag2: { state: "conflict", r, c },
                        },
                    };
                }
            }
            return null;
        }

        pushStep(
            makeStep(
                `Initialize ${n}×${n} empty board`,
                "Start `dfs(board, 0, n, results)` with all cells set to `'.'`.",
                9,
                { n, row: 0, "results.size()": 0 },
                {
                    n,
                    board: cloneBoard(board),
                    phase: "init",
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    row: 0,
                    col: null,
                    conflict: null,
                    checkStatus: buildIdleChecks(),
                    rays: [],
                    resultsCount: 0,
                    solutionPreviews: [],
                    checks: 0,
                    actionTag: "INIT",
                    actionTone: "neutral",
                    actionText: `dfs(board, row=0, n=${n}, results)`,
                    actionRight: "O(n! * n) time  |  O(n^2) space",
                    truncated: false,
                }
            )
        );

        function dfs(row) {
            if (row === n) {
                const solCopy = board.map((r) => r.join(""));
                results.push(solCopy);
                pushStep(
                    makeStep(
                        `Solution #${results.length} found!`,
                        `Reached \`row == ${n}\`; append snapshot of \`board\` to \`results\`.`,
                        10,
                        { row, "results.size()": results.length },
                        {
                            n,
                            board: cloneBoard(board),
                            phase: "solution",
                            badgeText: `SOLUTION #${results.length}`,
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            row,
                            col: null,
                            conflict: null,
                            checkStatus: {
                                col: { state: "clear" },
                                diag1: { state: "clear" },
                                diag2: { state: "clear" },
                            },
                            rays: [],
                            resultsCount: results.length,
                            solutionPreviews: results.slice(0, 6),
                            checks,
                            actionTag: "RECORDED",
                            actionTone: "emerald",
                            actionText: `row == ${n} -> results.push_back(board)  (#${results.length})`,
                            actionRight: `cols: [${solCopy.map((r) => r.indexOf("Q")).join(",")}]`,
                            truncated,
                        }
                    )
                );
                return;
            }

            for (let col = 0; col < n; col += 1) {
                checks += 1;
                const conflict = findConflict(row, col);
                if (conflict) {
                    pushStep(
                        makeStep(
                            `Reject (${row}, ${col}) — ${conflict.reason} conflict`,
                            `\`hasConflict(board, ${row}, ${col})\` finds an existing queen at \`(${conflict.r}, ${conflict.c})\` on the ${conflict.reason}.`,
                            conflict.line,
                            { row, col, conflictAt: `(${conflict.r}, ${conflict.c})`, "results.size()": results.length },
                            {
                                n,
                                board: cloneBoard(board),
                                phase: "conflict",
                                badgeText: "CONFLICT",
                                badgeTone: "crimson",
                                badgeIcon: "cross",
                                row,
                                col,
                                conflict: { r: conflict.r, c: conflict.c },
                                checkStatus: conflict.checks,
                                rays: buildRaysForCell(row, col, n, conflict, "conflict"),
                                resultsCount: results.length,
                                solutionPreviews: results.slice(0, 6),
                                checks,
                                actionTag: "REJECT",
                                actionTone: "crimson",
                                actionText: `hasConflict(${row}, ${col}) -> true  (${conflict.kind} hit at (${conflict.r}, ${conflict.c}))`,
                                actionRight: `check #${checks}  |  skip col ${col}`,
                                truncated,
                            }
                        )
                    );
                    continue;
                }

                board[row][col] = "Q";
                pushStep(
                    makeStep(
                        `Place 'Q' at (${row}, ${col})`,
                        `\`hasConflict(board, ${row}, ${col})\` returned \`false\`. Set \`board[${row}][${col}] = 'Q'\` and recurse to row \`${row + 1}\`.`,
                        13,
                        { row, col, nextRow: row + 1, "results.size()": results.length },
                        {
                            n,
                            board: cloneBoard(board),
                            phase: "place",
                            badgeText: "PLACED Q",
                            badgeTone: "brass",
                            badgeIcon: "check",
                            row,
                            col,
                            conflict: null,
                            checkStatus: {
                                col: { state: "clear" },
                                diag1: { state: "clear" },
                                diag2: { state: "clear" },
                            },
                            rays: buildRaysForCell(row, col, n, null, "place"),
                            resultsCount: results.length,
                            solutionPreviews: results.slice(0, 6),
                            checks,
                            actionTag: "PLACE",
                            actionTone: "brass",
                            actionText: `board[${row}][${col}] = 'Q'  ->  recurse dfs(row=${row + 1})`,
                            actionRight: `check #${checks}  |  safe`,
                            truncated,
                        }
                    )
                );

                dfs(row + 1);

                board[row][col] = ".";
                pushStep(
                    makeStep(
                        `Backtrack from (${row}, ${col})`,
                        `Restore \`board[${row}][${col}] = '.'\` and continue scanning row \`${row}\`.`,
                        15,
                        { row, col, "results.size()": results.length },
                        {
                            n,
                            board: cloneBoard(board),
                            phase: "backtrack",
                            badgeText: "BACKTRACK",
                            badgeTone: "indigo",
                            badgeIcon: "left",
                            row,
                            col,
                            conflict: null,
                            checkStatus: buildIdleChecks(),
                            rays: [],
                            resultsCount: results.length,
                            solutionPreviews: results.slice(0, 6),
                            checks,
                            actionTag: "RESTORE",
                            actionTone: "indigo",
                            actionText: `board[${row}][${col}] = '.'  ->  next col ${col + 1 < n ? col + 1 : "(end row)"}`,
                            actionRight: `row = ${row}  |  found = ${results.length}`,
                            truncated,
                        }
                    )
                );
            }
        }

        dfs(0);

        const finalBoard =
            results.length > 0
                ? results[0].map((r) => [...r])
                : Array.from({ length: n }, () => Array(n).fill("."));

        const hasSol = results.length > 0;
        steps.push(
            makeStep(
                `Complete — ${results.length} distinct solution${results.length === 1 ? "" : "s"}`,
                truncated
                    ? `Trace capped at ${MAX_TRACE_STEPS} intermediate steps; full DFS completed with \`${results.length}\` solutions across \`${checks}\` placement checks.`
                    : `Full DFS finished after \`${checks}\` placement checks with \`${results.length}\` valid board${results.length === 1 ? "" : "s"}.`,
                10,
                { n, checks, "results.size()": results.length },
                {
                    n,
                    board: finalBoard,
                    phase: "complete",
                    badgeText: hasSol ? "COMPLETE" : "NO SOLUTION",
                    badgeTone: hasSol ? "emerald" : "crimson",
                    badgeIcon: hasSol ? "check" : "cross",
                    row: null,
                    col: null,
                    conflict: null,
                    checkStatus: hasSol
                        ? { col: { state: "clear" }, diag1: { state: "clear" }, diag2: { state: "clear" } }
                        : buildIdleChecks(),
                    rays: [],
                    resultsCount: results.length,
                    solutionPreviews: results.slice(0, 6),
                    checks,
                    actionTag: "RESULT",
                    actionTone: hasSol ? "emerald" : "crimson",
                    actionText: hasSol
                        ? `Returned ${results.length} distinct solution${results.length === 1 ? "" : "s"} (showing #1)`
                        : `Returned {} — no valid ${n}×${n} placement`,
                    actionRight: `${checks} checks${truncated ? "  |  capped" : ""}`,
                    truncated,
                }
            )
        );

        Object.assign(steps.at(-1), { result: results, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
