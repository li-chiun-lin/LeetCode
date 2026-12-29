/**
 * Bespoke Atelier SVG visualization for LeetCode #79: Word Search.
 * Grounded strictly in `0/79. Word Search.md`:
 *   - Scan board (i, j) for board[i][j] == word[0], launch dfs(board, word, i, j, 0)
 *   - Return false on out-of-bounds or board[row][col] != word[index]
 *   - Return true when index == word.size() - 1
 *   - Advance index, mark board[row][col] = '-' in place
 *   - Explore orthogonal neighbors: down (r+1,c), up (r-1,c), right (r,c+1), left (r,c-1)
 *   - Restore board[row][col] = word[index - 1] on backtrack
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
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

const MAX_TRACE_STEPS = 140;
const CANVAS_W = 920;

const DIRS = [
    { key: "D", label: "down", dr: 1, dc: 0, expr: "(r+1, c)" },
    { key: "U", label: "up", dr: -1, dc: 0, expr: "(r-1, c)" },
    { key: "R", label: "right", dr: 0, dc: 1, expr: "(r, c+1)" },
    { key: "L", label: "left", dr: 0, dc: -1, expr: "(r, c-1)" },
];

function parseBoard(text) {
    if (typeof text !== "string" || text.trim().length === 0) {
        throw new Error("board must be provided as semicolon-separated rows.");
    }
    const rawRows = text
        .split(/[;\n|]+/)
        .map((r) => r.trim())
        .filter((r) => r.length > 0);
    const board = rawRows.map((rowStr, ri) => {
        const tokens =
            rowStr.includes(",") || /\s/.test(rowStr)
                ? rowStr.split(/[\s,]+/).filter((t) => t.length > 0)
                : rowStr.split("");
        if (tokens.length === 0 || tokens.some((t) => t.length !== 1)) {
            throw new Error(`Row ${ri} must contain single characters.`);
        }
        if (tokens.some((t) => !/^[A-Za-z]$/.test(t))) {
            throw new Error(`Row ${ri} must contain only English letters (A-Z, a-z).`);
        }
        return tokens;
    });
    const cols = board[0].length;
    if (board.some((r) => r.length !== cols)) {
        throw new Error("All rows in board must have the same length.");
    }
    if (board.length > 6 || cols > 6) {
        throw new Error("Please keep board dimensions at most 6 x 6 for clear visualization.");
    }
    return board;
}

function cloneBoard(board) {
    return board.map((r) => [...r]);
}

function computeProbes(board, m, n, row, col, nextChar) {
    return DIRS.map((d) => {
        const nr = row + d.dr;
        const nc = col + d.dc;
        if (nr < 0 || nc < 0 || nr >= m || nc >= n) {
            return { ...d, nr, nc, state: "oob", tag: "OOB" };
        }
        const ch = board[nr][nc];
        if (ch === "-") {
            return { ...d, nr, nc, state: "visited", tag: "USED '-'" };
        }
        if (ch === nextChar) {
            return { ...d, nr, nc, state: "match", tag: `MATCH '${ch}'` };
        }
        return { ...d, nr, nc, state: "mismatch", tag: `!= '${nextChar}' (${ch})` };
    });
}

function renderWordTape(svg, x, y, w, word, activeIdx, phase) {
    const len = word.length;
    const perRow = len <= 8 ? len : Math.ceil(len / 2);
    const rows = len <= 8 ? 1 : 2;
    const gap = perRow <= 5 ? 8 : 5;
    const tileW = Math.min(40, Math.floor((w - 32 - (perRow - 1) * gap) / perRow));
    const tileH = rows === 1 ? 38 : 28;
    const rowGap = rows === 1 ? 18 : 22;
    const cardH = rows === 1 ? 100 : 134;

    const border = phase === "found" ? PALETTE.emerald : phase === "not_found" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, x, y, w, cardH, border, phase === "found" || phase === "not_found" ? 1.6 : 1.4);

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
            "WORD TAPE"
        )
    );

    const idxLabel =
        phase === "found"
            ? `${len}/${len} matched`
            : phase === "not_found"
              ? "no full match"
              : `idx = ${activeIdx} / ${len - 1}`;
    drawPill(svg, x + w - 68, y + 18, 108, 20, idxLabel, {
        fill: phase === "found" ? PALETTE.emeraldBg : phase === "not_found" ? PALETTE.crimsonBg : PALETTE.brassBg,
        border: phase === "found" ? PALETTE.emerald : phase === "not_found" ? PALETTE.crimson : PALETTE.brass,
        fg: phase === "found" ? PALETTE.emerald : phase === "not_found" ? PALETTE.crimsonBright : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 9.6,
        fontWeight: 700,
    });

    const startY = y + (rows === 1 ? 42 : 36);
    for (let r = 0; r < rows; r += 1) {
        const s = r * perRow;
        const e = Math.min(len, s + perRow);
        const count = e - s;
        const totalRowW = count * tileW + (count - 1) * gap;
        const rowX = x + (w - totalRowW) / 2;
        const ty = startY + r * (tileH + rowGap);

        for (let i = s; i < e; i += 1) {
            const local = i - s;
            const tx = rowX + local * (tileW + gap);
            const ch = word[i];

            const isMatched = phase === "found" || (phase !== "not_found" && i < activeIdx);
            const isActive = phase !== "found" && phase !== "not_found" && i === activeIdx;

            let tFill = PALETTE.cardInner;
            let tBorder = PALETTE.borderStrong;
            let tFg = PALETTE.textSubtle;
            let bw = 1.2;

            if (isMatched) {
                tFill = PALETTE.emeraldBg;
                tBorder = PALETTE.emerald;
                tFg = PALETTE.emerald;
                bw = 1.7;
            } else if (isActive) {
                svg.appendChild(
                    svgEl("rect", {
                        x: tx - 2.5,
                        y: ty - 2.5,
                        width: tileW + 5,
                        height: tileH + 5,
                        rx: 8,
                        fill: "none",
                        stroke: PALETTE.brassGlow,
                        "stroke-width": 3,
                    })
                );
                tFill = PALETTE.brassBg;
                tBorder = PALETTE.brassBright;
                tFg = PALETTE.brassBright;
                bw = 2.0;
            } else if (phase === "not_found") {
                tBorder = PALETTE.border;
                tFg = PALETTE.textSubtle;
            }

            svg.appendChild(
                svgEl("rect", {
                    x: tx,
                    y: ty,
                    width: tileW,
                    height: tileH,
                    rx: 6,
                    fill: tFill,
                    stroke: tBorder,
                    "stroke-width": bw,
                })
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: tx + tileW / 2,
                        y: ty + tileH / 2,
                        fill: tFg,
                        "font-family": FONT_MONO,
                        "font-size": rows === 1 ? 15 : 12.5,
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    ch
                )
            );

            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: tx + tileW / 2,
                        y: ty + tileH + 9.5,
                        fill: isActive ? PALETTE.brassBright : isMatched ? PALETTE.emerald : PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 8.8,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    String(i)
                )
            );
        }
    }

    return cardH;
}

function renderProbesCard(svg, x, y, w, probes, nextChar, phase) {
    const h = 186;
    drawCard(svg, x, y, w, h, PALETTE.border, 1.4);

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
            "DIRECTION PROBES"
        )
    );
    const seekTxt = nextChar ? `seek '${nextChar}'` : "D → U → R → L";
    drawPill(svg, x + w - 58, y + 18, 92, 20, seekTxt, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: nextChar ? PALETTE.brassBright : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 9.6,
        fontWeight: 600,
    });

    const list = probes || DIRS.map((d) => ({ ...d, nr: null, nc: null, state: "idle", tag: "IDLE" }));

    list.forEach((p, idx) => {
        const ry = y + 36 + idx * 35;
        const rh = 29;
        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let keyColor = PALETTE.textSubtle;
        let pillFill = PALETTE.card;
        let pillBorder = PALETTE.borderStrong;
        let pillFg = PALETTE.textSubtle;
        let icon = null;

        if (p.state === "match") {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            keyColor = PALETTE.brassBright;
            pillFill = PALETTE.brassGlow;
            pillBorder = PALETTE.brassBright;
            pillFg = PALETTE.brassBright;
            icon = "check";
        } else if (p.state === "visited") {
            fill = PALETTE.indigoBg;
            border = "#334766";
            keyColor = PALETTE.indigo;
            pillFill = PALETTE.cardInner;
            pillBorder = PALETTE.indigo;
            pillFg = PALETTE.indigo;
        } else if (p.state === "oob" || p.state === "mismatch") {
            fill = "#16161d";
            border = "#3b2628";
            keyColor = PALETTE.crimsonBright;
            pillFill = PALETTE.crimsonBg;
            pillBorder = PALETTE.crimson;
            pillFg = PALETTE.crimsonBright;
            icon = "cross";
        }

        drawCard(svg, x + 14, ry, w - 28, rh, border, p.state === "match" ? 1.5 : 1.1, fill, 7);

        // Direction badge pill D/U/R/L
        svg.appendChild(
            svgEl("rect", {
                x: x + 22,
                y: ry + 5,
                width: 22,
                height: 19,
                rx: 5,
                fill: PALETTE.bg,
                stroke: border,
                "stroke-width": 1,
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + 33,
                    y: ry + rh / 2,
                    fill: keyColor,
                    "font-family": FONT_MONO,
                    "font-size": 11,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                p.key
            )
        );

        const coordTxt = p.nr !== null && p.nc !== null ? `(${p.nr}, ${p.nc})` : p.expr;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + 54,
                    y: ry + rh / 2,
                    fill: p.state === "idle" ? PALETTE.textSubtle : PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "dominant-baseline": "central",
                },
                `${p.label.padEnd(5, " ")} ${coordTxt}`
            )
        );

        const pText = phase === "found" || phase === "not_found" ? "DONE" : p.tag;
        const pw = Math.max(66, Math.min(118, Math.ceil(estTextWidth(pText, 9.2, true) + (icon ? 24 : 14))));
        drawPill(svg, x + w - 22 - pw / 2, ry + rh / 2, pw, 19, pText, {
            fill: pillFill,
            border: pillBorder,
            fg: pillFg,
            fontFamily: FONT_MONO,
            fontSize: 9.2,
            fontWeight: 700,
            icon: phase === "found" || phase === "not_found" ? null : icon,
            iconScale: 0.72,
        });
    });

    return h;
}

function renderStatusCard(svg, x, y, w, h, path, origBoard, phase, activeCell, restoredChar) {
    const border =
        phase === "found"
            ? PALETTE.emerald
            : phase === "backtrack"
              ? PALETTE.crimson
              : phase === "expand"
                ? PALETTE.teal
                : PALETTE.border;
    drawCard(svg, x, y, w, h, border, phase === "found" || phase === "backtrack" ? 1.6 : 1.4);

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
            "PATH & STATUS"
        )
    );

    const statusBadge =
        phase === "found"
            ? { text: "MATCHED", tone: TONES.emerald }
            : phase === "backtrack"
              ? { text: "BACKTRACK", tone: TONES.crimson }
              : phase === "expand"
                ? { text: "MARK '-'", tone: TONES.teal }
                : phase === "not_found"
                  ? { text: "RETURN false", tone: TONES.crimson }
                  : { text: "SCANNING", tone: TONES.neutral };

    drawPill(svg, x + w - 62, y + 18, 98, 20, statusBadge.text, {
        fill: statusBadge.tone.fill,
        border: statusBadge.tone.border,
        fg: statusBadge.tone.fg,
        fontFamily: FONT_MONO,
        fontSize: 9.2,
        fontWeight: 700,
    });

    const pathStr =
        path.length === 0
            ? "(empty)"
            : path.length <= 5
              ? path.map(([r, c]) => `(${r},${c})`).join(" → ")
              : `${path.slice(0, 2).map(([r, c]) => `(${r},${c})`).join(" → ")} → … → ${path.slice(-2).map(([r, c]) => `(${r},${c})`).join(" → ")}`;

    svg.appendChild(
        svgEl(
            "text",
            {
                x: x + 16,
                y: y + 48,
                fill: phase === "found" ? PALETTE.emerald : path.length > 0 ? PALETTE.text : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(pathStr, w - 32, 11, 8.8, true),
                "font-weight": 600,
                "dominant-baseline": "central",
            },
            pathStr
        )
    );

    let subNote = "DFS marks active cells '-' in place";
    if (phase === "backtrack" && activeCell) {
        subNote = `Restored board[${activeCell[0]}][${activeCell[1]}] = '${restoredChar}'`;
    } else if (phase === "expand" && activeCell) {
        const ch = origBoard[activeCell[0]][activeCell[1]];
        subNote = `board[${activeCell[0]}][${activeCell[1]}] ('${ch}') -> '-'`;
    } else if (phase === "found") {
        subNote = `len = ${path.length} cells matched with zero reuse`;
    } else if (phase === "not_found") {
        subNote = "Every word[0] origin exhausted";
    }

    svg.appendChild(
        svgEl(
            "text",
            {
                x: x + 16,
                y: y + 72,
                fill: phase === "backtrack" ? PALETTE.crimsonBright : phase === "found" ? PALETTE.emerald : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(subNote, w - 32, 10, 8.4, true),
                "dominant-baseline": "central",
            },
            subNote
        )
    );
}

function renderWordSearchSvg(snap) {
    const {
        origBoard,
        board,
        word,
        m,
        n,
        path,
        winningPath,
        activeCell,
        activeIdx,
        phase,
        badgeText,
        badgeTone,
        badgeIcon,
        probes,
        restoredChar,
        actionTag,
        actionTone,
        actionText,
        actionRight,
    } = snap;

    const mainY = 58;
    const leftX = 32;
    const leftW = 472;
    const rightX = 522;
    const rightW = 366;

    const rightGap = 12;
    const wordRows = word.length <= 8 ? 1 : 2;
    const wordCardH = wordRows === 1 ? 100 : 134;
    const probeCardH = 186;
    const statusCardH = 92;
    const rightTotalH = wordCardH + rightGap + probeCardH + rightGap + statusCardH;
    const cardH = Math.max(402, rightTotalH);

    const botY = mainY + cardH + 12;
    const botH = 66;
    const totalH = botY + botH + 20;

    const svg = createAtelierCanvas(CANVAS_W, totalH, `Word Search "${word}": ${badgeText}`);

    // Status-only header badge (no problem title or subtitle inside SVG)
    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: CANVAS_W,
    });

    // ─── Left Card: Letter Grid Board ───
    const boardOutline =
        phase === "found"
            ? PALETTE.emerald
            : phase === "backtrack" || phase === "not_found"
              ? PALETTE.crimson
              : phase === "expand"
                ? PALETTE.brass
                : PALETTE.border;
    drawCard(svg, leftX, mainY, leftW, cardH, boardOutline, boardOutline === PALETTE.border ? 1.4 : 1.7);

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
                "font-size": 11.2,
                "dominant-baseline": "central",
            },
            `${m} × ${n}`
        )
    );
    drawPill(svg, leftX + leftW - 76, mainY + 21, 114, 22, `visited = '-'`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.tealBright,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 600,
    });

    // Dynamic cell sizing handling any non-square 1..6 x 1..6 grid
    const maxDim = Math.max(m, n);
    const gap = maxDim <= 3 ? 16 : maxDim === 4 ? 14 : maxDim === 5 ? 11 : 9;
    const availW = 392;
    const availH = cardH - 122;
    const cellSize = Math.max(
        34,
        Math.min(82, Math.floor((availW - (n - 1) * gap) / n), Math.floor((availH - (m - 1) * gap) / m))
    );
    const gridW = n * cellSize + (n - 1) * gap;
    const gridH = m * cellSize + (m - 1) * gap;
    const gridX = leftX + Math.round((leftW - gridW) / 2) + 8;
    const gridY = mainY + 56 + Math.round((cardH - 96 - gridH) / 2);

    const tileRect = (r, c) => ({
        x: gridX + c * (cellSize + gap),
        y: gridY + r * (cellSize + gap),
        cx: gridX + c * (cellSize + gap) + cellSize / 2,
        cy: gridY + r * (cellSize + gap) + cellSize / 2,
    });

    // Coordinate labels
    for (let c = 0; c < n; c += 1) {
        const { cx } = tileRect(0, c);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: gridY - 14,
                    fill: activeCell && activeCell[1] === c ? PALETTE.brassBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.2,
                    "font-weight": activeCell && activeCell[1] === c ? 700 : 500,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `c${c}`
            )
        );
    }
    for (let r = 0; r < m; r += 1) {
        const { cy } = tileRect(r, 0);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: gridX - 18,
                    y: cy,
                    fill: activeCell && activeCell[0] === r ? PALETTE.brassBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.2,
                    "font-weight": activeCell && activeCell[0] === r ? 700 : 500,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `r${r}`
            )
        );
    }

    // Lookup map for path order badges
    const displayPath = winningPath || path || [];
    const orderMap = new Map();
    displayPath.forEach(([pr, pc], idx) => {
        orderMap.set(`${pr},${pc}`, idx);
    });
    const winSet = winningPath ? new Set(winningPath.map(([pr, pc]) => `${pr},${pc}`)) : null;

    // Draw glowing directional segments in gaps between consecutive path cells (below badges/letters)
    if (displayPath.length > 1) {
        const trailGroup = svgEl("g");
        const isWin = Boolean(winningPath);
        const lineColor = isWin ? PALETTE.emerald : PALETTE.tealBright;
        const glowColor = isWin ? PALETTE.emeraldGlow : PALETTE.tealGlow;
        for (let k = 0; k < displayPath.length - 1; k += 1) {
            const [r1, c1] = displayPath[k];
            const [r2, c2] = displayPath[k + 1];
            const a = tileRect(r1, c1);
            const b = tileRect(r2, c2);
            const dx = b.cx - a.cx;
            const dy = b.cy - a.cy;
            const dist = Math.hypot(dx, dy) || 1;
            const ux = dx / dist;
            const uy = dy / dist;
            const p0 = [a.cx + ux * (cellSize * 0.44), a.cy + uy * (cellSize * 0.44)];
            const p1 = [b.cx - ux * (cellSize * 0.44), b.cy - uy * (cellSize * 0.44)];

            trailGroup.appendChild(
                svgEl("line", {
                    x1: p0[0],
                    y1: p0[1],
                    x2: p1[0],
                    y2: p1[1],
                    stroke: glowColor,
                    "stroke-width": 7,
                    "stroke-linecap": "round",
                })
            );
            drawArrowSegment(trailGroup, p0, p1, lineColor, {
                width: 2.3,
                headLen: Math.min(7.5, Math.max(5.5, gap * 0.65)),
                headHalfW: 3.8,
            });
        }
        svg.appendChild(trailGroup);
    }

    // Draw subtle probe highlight lines on matching neighbor cells during expand
    if (phase === "expand" && activeCell && probes) {
        const [ar, ac] = activeCell;
        const a = tileRect(ar, ac);
        for (const p of probes) {
            if (p.state !== "match") continue;
            const b = tileRect(p.nr, p.nc);
            const dx = b.cx - a.cx;
            const dy = b.cy - a.cy;
            const dist = Math.hypot(dx, dy) || 1;
            const ux = dx / dist;
            const uy = dy / dist;
            const p0 = [a.cx + ux * (cellSize * 0.48), a.cy + uy * (cellSize * 0.48)];
            const p1 = [b.cx - ux * (cellSize * 0.48), b.cy - uy * (cellSize * 0.48)];
            svg.appendChild(
                svgEl("line", {
                    x1: p0[0],
                    y1: p0[1],
                    x2: p1[0],
                    y2: p1[1],
                    stroke: PALETTE.brass,
                    "stroke-width": 1.6,
                    "stroke-dasharray": "3 3",
                    "stroke-opacity": "0.85",
                })
            );
        }
    }

    // Draw grid letter tiles
    for (let r = 0; r < m; r += 1) {
        for (let c = 0; c < n; c += 1) {
            const tr = tileRect(r, c);
            const key = `${r},${c}`;
            const curVal = board[r][c];
            const origVal = origBoard[r][c];
            const isWinTile = Boolean(winSet && winSet.has(key));
            const isActive = Boolean(activeCell && activeCell[0] === r && activeCell[1] === c);
            const isVisited = curVal === "-";
            const orderIdx = orderMap.get(key);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.3;

            if (isWinTile) {
                svg.appendChild(
                    svgEl("rect", {
                        x: tr.x - 3,
                        y: tr.y - 3,
                        width: cellSize + 6,
                        height: cellSize + 6,
                        rx: 12,
                        fill: "none",
                        stroke: PALETTE.emeraldGlow,
                        "stroke-width": 3.5,
                    })
                );
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.1;
            } else if (isActive && phase === "expand") {
                svg.appendChild(
                    svgEl("rect", {
                        x: tr.x - 3,
                        y: tr.y - 3,
                        width: cellSize + 6,
                        height: cellSize + 6,
                        rx: 12,
                        fill: "none",
                        stroke: PALETTE.brassGlow,
                        "stroke-width": 3.5,
                    })
                );
                fill = PALETTE.brassBg;
                border = PALETTE.brassBright;
                fg = PALETTE.brassBright;
                bw = 2.1;
            } else if (isActive && phase === "backtrack") {
                svg.appendChild(
                    svgEl("rect", {
                        x: tr.x - 2.5,
                        y: tr.y - 2.5,
                        width: cellSize + 5,
                        height: cellSize + 5,
                        rx: 11,
                        fill: "none",
                        stroke: PALETTE.crimsonGlow,
                        "stroke-width": 3.2,
                    })
                );
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimsonBright;
                fg = PALETTE.crimsonBright;
                bw = 2.0;
            } else if (isVisited) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.7;
            } else if (phase === "not_found") {
                border = PALETTE.border;
                fg = PALETTE.textSubtle;
            } else if (phase === "scan" && origVal === word[0]) {
                border = PALETTE.indigo;
                fill = PALETTE.indigoBg;
                fg = PALETTE.text;
            }

            const rx = cellSize >= 56 ? 10 : 8;
            svg.appendChild(
                svgEl("rect", {
                    x: tr.x,
                    y: tr.y,
                    width: cellSize,
                    height: cellSize,
                    rx,
                    fill,
                    stroke: border,
                    "stroke-width": bw,
                })
            );

            // Primary letter glyph
            const fontSize = Math.max(14, Math.min(26, Math.round(cellSize * 0.42)));
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: tr.cx,
                        y: tr.cy + (isVisited && cellSize >= 44 ? 1 : 0),
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fontSize,
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    origVal
                )
            );

            // Visited sentinel '-' micro tag in top-right corner
            if (isVisited && !isWinTile) {
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: tr.x + cellSize - 6,
                            y: tr.y + 8,
                            fill: isActive ? PALETTE.brassBright : PALETTE.tealBright,
                            "font-family": FONT_MONO,
                            "font-size": cellSize >= 52 ? 10.5 : 8.5,
                            "font-weight": 700,
                            "text-anchor": "end",
                            "dominant-baseline": "central",
                        },
                        "-"
                    )
                );
            }

            // Path order circular badge in top-left corner
            if (orderIdx !== undefined) {
                const br = cellSize >= 54 ? 9 : 7.2;
                const bcx = tr.x + br + 3;
                const bcy = tr.y + br + 3;
                svg.appendChild(
                    svgEl("circle", {
                        cx: bcx,
                        cy: bcy,
                        r: br,
                        fill: isWinTile ? PALETTE.emerald : isActive ? PALETTE.brassBright : PALETTE.tealBright,
                        stroke: PALETTE.bg,
                        "stroke-width": 1.3,
                    })
                );
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: bcx,
                            y: bcy,
                            fill: PALETTE.bg,
                            "font-family": FONT_MONO,
                            "font-size": cellSize >= 54 ? 9.5 : 8,
                            "font-weight": 700,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        String(orderIdx)
                    )
                );
            }
        }
    }

    // Legend strip along bottom of board card
    const legY = mainY + cardH - 22;
    const legend = [
        { label: "Visited '-'", color: PALETTE.tealBright },
        { label: "Active", color: PALETTE.brassBright },
        { label: "Matched", color: PALETTE.emerald },
        { label: "Backtrack", color: PALETTE.crimsonBright },
    ];
    let lx = leftX + 24;
    for (const item of legend) {
        svg.appendChild(svgEl("circle", { cx: lx, cy: legY, r: 4, fill: item.color }));
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: lx + 8,
                    y: legY,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_UI,
                    "font-size": 10.4,
                    "dominant-baseline": "central",
                },
                item.label
            )
        );
        lx += estTextWidth(item.label, 10.4, false) + 32;
    }

    // ─── Right Column Cards ───
    const wordH = renderWordTape(svg, rightX, mainY, rightW, word, activeIdx, phase);
    const probeY = mainY + wordH + rightGap;
    const nextChar =
        phase === "found" || phase === "not_found"
            ? null
            : activeIdx >= 0 && activeIdx < word.length
              ? word[activeIdx]
              : null;
    const pH = renderProbesCard(svg, rightX, probeY, rightW, probes, nextChar, phase);
    const statusY = probeY + pH + rightGap;
    renderStatusCard(svg, rightX, statusY, rightW, statusCardH, displayPath, origBoard, phase, activeCell, restoredChar);

    // ─── Bottom Card: In-Canvas Action / Status Narration ───
    const actToneObj = TONES[actionTone] || TONES.neutral;
    drawCard(svg, 32, botY, CANVAS_W - 64, botH, actToneObj.border, actionTone === "neutral" ? 1.4 : 1.7);
    const botCy = botY + botH / 2;

    drawPill(svg, 100, botCy, 108, 26, actionTag, {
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
                x: 168,
                y: botCy,
                fill: actionTone === "neutral" ? PALETTE.textMuted : actToneObj.fg,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(actionText, 470, 12.2, 9.4, true),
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
                "font-size": fitFontSize(actionRight, 215, 10.6, 8.6, true),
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
                    host.appendChild(renderWordSearchSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 79,
    title: "79. Word Search — Backtracking DFS",
    subtitle:
        "Starts `dfs` from cells matching `word[0]`, marks visited cells with `'-'`, explores 4 neighbors, and restores on backtrack.",
    stageOnly: true,
    presets: [
        { name: "Found: ABCCED", input: { board: "ABCE; SFCS; ADEE", word: "ABCCED" } },
        { name: "Found: SEE", input: { board: "ABCE; SFCS; ADEE", word: "SEE" } },
        { name: "Not Found: ABCB", input: { board: "ABCE; SFCS; ADEE", word: "ABCB" } },
        { name: "Single Cell Match", input: { board: "A", word: "A" } },
    ],
    fields: [
        {
            key: "board",
            label: "board (rows separated by ';')",
            type: "text",
            placeholder: "ABCE; SFCS; ADEE",
        },
        {
            key: "word",
            label: "word",
            type: "text",
            placeholder: "ABCCED",
        },
    ],
    code: [
        "bool dfs(vector<vector<char>>& board, string &word, int row, int col, int index) {",
        "    if (row < 0 || col < 0 || row >= board.size() || col >= board[0].size() ||",
        "        board[row][col] != word[index])",
        "        return false;",
        "    if (index == word.size() - 1) return true;",
        "    ++index;",
        "    board[row][col] = '-';",
        "    bool found = dfs(board, word, row + 1, col, index) ||",
        "                 dfs(board, word, row - 1, col, index) ||",
        "                 dfs(board, word, row, col + 1, index) ||",
        "                 dfs(board, word, row, col - 1, index);",
        "    board[row][col] = word[index - 1];",
        "    return found;",
        "}",
        "bool exist(vector<vector<char>>& board, string word) {",
        "    int m = board.size(), n = board[0].size();",
        "    for (int i = 0; i < m; ++i)",
        "        for (int j = 0; j < n; ++j)",
        "            if (board[i][j] == word[0] && dfs(board, word, i, j, 0))",
        "                return true;",
        "    return false;",
        "}",
    ],
    trace(input) {
        const origBoard = parseBoard(input?.board);
        const word = String(input?.word ?? "").trim();
        if (word.length === 0) {
            throw new Error("word must be a non-empty string.");
        }
        if (!/^[A-Za-z]+$/.test(word)) {
            throw new Error("word must contain only English letters (A-Z, a-z).");
        }
        if (word.length > 16) {
            throw new Error("Please keep word length at most 16 characters for clear visualization.");
        }

        const board = cloneBoard(origBoard);
        const m = board.length;
        const n = board[0].length;
        const steps = [];
        let truncated = false;
        const path = [];
        let winningPath = null;
        let visits = 0;

        const pushStep = (buildStep) => {
            if (steps.length < MAX_TRACE_STEPS - 1) steps.push(buildStep());
            else truncated = true;
        };

        pushStep(() =>
            makeStep(
                `Scan \`board\` for Starting Letter '${word[0]}'`,
                "Launch `dfs(board, word, i, j, 0)` from every cell matching `word[0]`.",
                18,
                { m, n, word, startChar: word[0] },
                {
                    origBoard,
                    board: cloneBoard(board),
                    word,
                    m,
                    n,
                    path: [],
                    winningPath: null,
                    activeCell: null,
                    activeIdx: 0,
                    phase: "scan",
                    badgeText: "SCANNING",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    probes: null,
                    restoredChar: null,
                    actionTag: "SCAN",
                    actionTone: "neutral",
                    actionText: `Scan ${m}×${n} grid for word[0] = '${word[0]}'`,
                    actionRight: `O(m*n*3^L) time  |  O(L) stack`,
                }
            )
        );

        function dfs(row, col, index) {
            if (row < 0 || col < 0 || row >= m || col >= n || board[row][col] !== word[index]) {
                return false;
            }

            visits += 1;
            path.push([row, col]);

            if (index === word.length - 1) {
                winningPath = path.map((p) => [...p]);
                const pathText = winningPath.map(([r, c]) => `(${r},${c})`).join(" → ");
                const snapPath = path.map((p) => [...p]);
                const snapBoard = cloneBoard(board);
                pushStep(() =>
                    makeStep(
                        `Matched Final Letter '${word[index]}' at \`(${row}, ${col})\``,
                        "Completed `" + word + "` along path " + pathText + ".",
                        4,
                        { row, col, index, result: true },
                        {
                            origBoard,
                            board: snapBoard,
                            word,
                            m,
                            n,
                            path: snapPath,
                            winningPath: snapPath,
                            activeCell: [row, col],
                            activeIdx: index,
                            phase: "found",
                            badgeText: "MATCH FOUND",
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            probes: null,
                            restoredChar: null,
                            actionTag: "COMPLETE",
                            actionTone: "emerald",
                            actionText: `index == ${word.length - 1} at (${row},${col}) -> return true`,
                            actionRight: `path len = ${snapPath.length}  |  visits = ${visits}`,
                        }
                    )
                );
                path.pop();
                return true;
            }

            const nextIndex = index + 1;
            board[row][col] = "-";
            const snapBoard = cloneBoard(board);
            const snapPath = path.map((p) => [...p]);
            const snapProbes = computeProbes(board, m, n, row, col, word[nextIndex]);

            pushStep(() =>
                makeStep(
                    `Match '${word[index]}' at \`(${row}, ${col})\` — Mark \`'-'\``,
                    "Explore down, up, right, and left looking for `word[" + nextIndex + "] = '" + word[nextIndex] + "'`.",
                    6,
                    { row, col, index: nextIndex, nextChar: word[nextIndex] },
                    {
                        origBoard,
                        board: snapBoard,
                        word,
                        m,
                        n,
                        path: snapPath,
                        winningPath: null,
                        activeCell: [row, col],
                        activeIdx: nextIndex,
                        phase: "expand",
                        badgeText: "EXPLORING",
                        badgeTone: "brass",
                        badgeIcon: "right",
                        probes: snapProbes,
                        restoredChar: null,
                        actionTag: "EXPAND",
                        actionTone: "brass",
                        actionText: `board[${row}][${col}] = '-'  ->  probe D/U/R/L for '${word[nextIndex]}'`,
                        actionRight: `depth = ${snapPath.length}  |  idx = ${nextIndex}/${word.length - 1}`,
                    }
                )
            );

            const found =
                dfs(row + 1, col, nextIndex) ||
                dfs(row - 1, col, nextIndex) ||
                dfs(row, col + 1, nextIndex) ||
                dfs(row, col - 1, nextIndex);

            board[row][col] = word[nextIndex - 1];
            path.pop();

            if (!found) {
                const backBoard = cloneBoard(board);
                const backPath = path.map((p) => [...p]);
                const restored = word[index];
                pushStep(() =>
                    makeStep(
                        `Backtrack from \`(${row}, ${col})\` — Restore '${restored}'`,
                        "None of the four neighbors matched the remainder of `word`; restore cell so other paths may reuse it.",
                        11,
                        { row, col, index, restored },
                        {
                            origBoard,
                            board: backBoard,
                            word,
                            m,
                            n,
                            path: backPath,
                            winningPath: null,
                            activeCell: [row, col],
                            activeIdx: index,
                            phase: "backtrack",
                            badgeText: "BACKTRACK",
                            badgeTone: "crimson",
                            badgeIcon: "left",
                            probes: computeProbes(backBoard, m, n, row, col, word[nextIndex]),
                            restoredChar: restored,
                            actionTag: "RESTORE",
                            actionTone: "crimson",
                            actionText: `Restore board[${row}][${col}] = '${restored}'  ->  return false`,
                            actionRight: `depth = ${backPath.length}  |  idx = ${index}`,
                        }
                    )
                );
            }

            return found;
        }

        let exists = false;
        for (let i = 0; i < m && !exists; i += 1) {
            for (let j = 0; j < n && !exists; j += 1) {
                if (board[i][j] === word[0] && dfs(i, j, 0)) {
                    exists = true;
                }
            }
        }

        const noteSuffix = truncated ? " (Intermediate steps capped for playback; search ran to completion.)" : "";
        steps.push(
            makeStep(
                exists ? `Return \`true\` — Found "${word}"` : `Return \`false\` — "${word}" Not Found`,
                (exists
                    ? "Path: " + winningPath.map(([r, c]) => `(${r},${c})`).join(" → ") + "."
                    : "Checked every starting cell matching `'" + word[0] + "'` with no complete match.") + noteSuffix,
                exists ? 19 : 20,
                { word, result: exists },
                {
                    origBoard,
                    board: cloneBoard(origBoard),
                    word,
                    m,
                    n,
                    path: winningPath ? winningPath.map((p) => [...p]) : [],
                    winningPath: winningPath ? winningPath.map((p) => [...p]) : null,
                    activeCell: null,
                    activeIdx: exists ? word.length : 0,
                    phase: exists ? "found" : "not_found",
                    badgeText: exists ? "RETURN true" : "RETURN false",
                    badgeTone: exists ? "emerald" : "crimson",
                    badgeIcon: exists ? "check" : "cross",
                    probes: null,
                    restoredChar: null,
                    actionTag: "RESULT",
                    actionTone: exists ? "emerald" : "crimson",
                    actionText: exists
                        ? `exist(board, "${word}") -> true`
                        : `exist(board, "${word}") -> false`,
                    actionRight: `${m}×${n} grid  |  ${visits} visits${truncated ? "  |  capped" : ""}`,
                }
            )
        );

        Object.assign(steps.at(-1), { result: exists, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
