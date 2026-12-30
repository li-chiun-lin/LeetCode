/**
 * Interactive bespoke atelier SVG visualization for LeetCode #289: Game of Life.
 * Grounded strictly in `0/289. Game of Life.md`:
 *   - 8-direction offsets rowDirs/colDirs
 *   - countLiveNeighbors inspects only bit 0 (board[nr][nc] & 1)
 *   - Pass 1 (scan): sets bit 1 (board[row][col] |= 2) if next state is live
 *   - Pass 2 (transfer): shifts every cell right (board[row][col] >>= 1)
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

const ROW_DIRS = [1, 1, 1, -1, -1, -1, 0, 0];
const COL_DIRS = [1, 0, -1, 1, 0, -1, 1, -1];

function parseBoard(raw) {
    const str = String(raw ?? "").trim();
    if (!str) {
        throw new Error("board cannot be empty.");
    }
    const rowStrings = str.split(";").map((r) => r.trim()).filter(Boolean);
    if (rowStrings.length === 0) {
        throw new Error("board must contain at least one row.");
    }
    const board = rowStrings.map((rowStr, rIdx) => {
        const tokens = /[\s,]/.test(rowStr)
            ? rowStr.split(/[\s,]+/).filter(Boolean)
            : rowStr.split("");
        if (tokens.length === 0) {
            throw new Error(`Row ${rIdx} is empty.`);
        }
        return tokens.map((tok) => {
            if (tok !== "0" && tok !== "1") {
                throw new Error(`Invalid cell "${tok}" in row ${rIdx}. Use only 0 and 1.`);
            }
            return Number(tok);
        });
    });

    const rows = board.length;
    const cols = board[0].length;
    if (!board.every((r) => r.length === cols)) {
        throw new Error("All rows in board must have the same length.");
    }
    if (rows > 8 || cols > 8 || rows * cols > 64) {
        throw new Error("Please keep board dimensions at most 8x8 for clear visualization.");
    }
    return board;
}

function cloneBoard(b) {
    return b.map((row) => row.slice());
}

function countBits(board, bitMask) {
    let total = 0;
    for (const row of board) {
        for (const cell of row) {
            if (cell & bitMask) total += 1;
        }
    }
    return total;
}

function toTwoBit(val) {
    return `${(val >> 1) & 1}${val & 1}`;
}

function renderLifeSvg(snap) {
    const { board, rows, cols } = snap;
    const totalH = 516;
    const svg = createAtelierCanvas(920, totalH, `Game of Life: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "289. Game of Life",
        subtitle: `|  ${rows} x ${cols} grid  |  In-place 2-bit state encoding`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Left Card: Grid stage
    const gridCardX = 32;
    const gridCardY = 60;
    const gridCardW = 508;
    const gridCardH = 368;
    drawCard(svg, gridCardX, gridCardY, gridCardW, gridCardH, snap.phase === "done" ? PALETTE.emerald : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: gridCardX + 18, y: gridCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "board")
    );
    const passLabel = snap.phase === "scan" ? "PASS 1: |= 2 (next state -> bit 1)" : snap.phase === "shift" ? "PASS 2: >>= 1 (promote bit 1)" : snap.phase === "done" ? "NEXT GENERATION READY" : "INITIAL STATE";
    drawPill(svg, gridCardX + gridCardW - 134, gridCardY + 20, 232, 22, passLabel, {
        fill: PALETTE.cardInner,
        border: snap.phase === "scan" ? PALETTE.brass : snap.phase === "shift" ? PALETTE.teal : snap.phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.phase === "scan" ? PALETTE.brassBright : snap.phase === "shift" ? PALETTE.tealBright : snap.phase === "done" ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.2,
    });

    const availW = gridCardW - 56;
    const availH = gridCardH - 72;
    const gap = Math.max(4, Math.min(10, Math.floor(42 / Math.max(rows, cols))));
    const cellSize = Math.min(72, Math.floor((Math.min(availW - (cols - 1) * gap, availH - (rows - 1) * gap)) / Math.max(rows, cols)));
    const gridW = cols * cellSize + (cols - 1) * gap;
    const gridH = rows * cellSize + (rows - 1) * gap;
    const originX = gridCardX + (gridCardW - gridW) / 2;
    const originY = gridCardY + 46 + (availH - gridH) / 2;

    const neighborSet = new Map();
    if (snap.neighbors) {
        for (const nb of snap.neighbors) {
            neighborSet.set(`${nb.r},${nb.c}`, nb.live);
        }
    }

    const cellCenters = Array.from({ length: rows }, () => Array(cols).fill(null));
    for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
            const x = originX + c * (cellSize + gap);
            const y = originY + r * (cellSize + gap);
            const cx = x + cellSize / 2;
            const cy = y + cellSize / 2;
            cellCenters[r][c] = [cx, cy];

            const val = board[r][c];
            const isCurBit = (val & 1) === 1;
            const isNextBit = ((val >> 1) & 1) === 1;
            const isActive = snap.activeCell && snap.activeCell[0] === r && snap.activeCell[1] === c;
            const key = `${r},${c}`;
            const isNeighbor = neighborSet.has(key);
            const neighborLive = neighborSet.get(key) === true;
            const isShifted = snap.shiftedSet && snap.shiftedSet.has(key);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let bw = 1.2;

            if (snap.phase === "scan") {
                if (isActive) {
                    fill = PALETTE.brassBg; border = PALETTE.brassBright; bw = 2.4;
                } else if (isNeighbor) {
                    fill = neighborLive ? PALETTE.emeraldBg : PALETTE.card;
                    border = neighborLive ? PALETTE.emerald : PALETTE.borderStrong;
                    bw = neighborLive ? 1.8 : 1.2;
                } else if (val === 3) {
                    fill = PALETTE.tealBg; border = PALETTE.teal;
                } else if (val === 2) {
                    fill = PALETTE.indigoBg; border = PALETTE.indigo;
                } else if (val === 1) {
                    fill = "#1b2833"; border = PALETTE.borderStrong;
                }
            } else if (snap.phase === "shift") {
                if (isActive) {
                    fill = PALETTE.tealBg; border = PALETTE.tealBright; bw = 2.4;
                } else if (isShifted) {
                    fill = val === 1 ? PALETTE.emeraldBg : PALETTE.cardInner;
                    border = val === 1 ? PALETTE.emerald : PALETTE.border;
                } else {
                    fill = val >= 2 ? PALETTE.indigoBg : PALETTE.card;
                    border = val >= 2 ? PALETTE.indigo : PALETTE.borderStrong;
                }
            } else {
                fill = val === 1 ? PALETTE.emeraldBg : PALETTE.cardInner;
                border = val === 1 ? PALETTE.emerald : PALETTE.borderStrong;
                bw = val === 1 ? 1.7 : 1.2;
            }

            if (isActive) {
                svg.appendChild(svgEl("rect", { x: x - 3, y: y - 3, width: cellSize + 6, height: cellSize + 6, rx: 10, fill: "none", stroke: snap.phase === "shift" ? PALETTE.tealGlow : PALETTE.brassGlow, "stroke-width": 4 }));
            }

            svg.appendChild(svgEl("rect", { x, y, width: cellSize, height: cellSize, rx: Math.max(5, Math.min(9, cellSize * 0.14)), fill, stroke: border, "stroke-width": bw }));

            // Living indicator dot/orb
            const dotR = Math.max(5, Math.min(11, cellSize * 0.19));
            const dotY = snap.phase === "scan" && cellSize >= 38 ? cy - cellSize * 0.14 : cy;
            const showDotLive = snap.phase === "scan" ? isCurBit : val === 1 || (snap.phase === "shift" && !isShifted && isNextBit);
            if (snap.phase === "done" || snap.phase === "idle" || isShifted) {
                svg.appendChild(svgEl("circle", { cx, cy: dotY, r: dotR, fill: val === 1 ? PALETTE.emerald : "none", stroke: val === 1 ? PALETTE.emerald : PALETTE.borderStrong, "stroke-width": 1.4 }));
            } else if (snap.phase === "scan") {
                svg.appendChild(svgEl("circle", { cx, cy: dotY, r: dotR, fill: showDotLive ? (isNextBit ? PALETTE.emerald : PALETTE.brass) : "none", stroke: isNextBit ? PALETTE.emerald : isCurBit ? PALETTE.brass : PALETTE.borderStrong, "stroke-width": isNextBit ? 2 : 1.3 }));
            } else {
                svg.appendChild(svgEl("circle", { cx, cy: dotY, r: dotR * 0.9, fill: isNextBit ? PALETTE.teal : "none", stroke: isNextBit ? PALETTE.tealBright : PALETTE.borderStrong, "stroke-width": 1.4 }));
            }

            // Show compact numeric value or 2-bit code when cell fits
            if (cellSize >= 32) {
                const label = snap.phase === "scan" || (snap.phase === "shift" && !isShifted) ? `${val} (${toTwoBit(val)})` : String(val);
                const lblY = snap.phase === "scan" && cellSize >= 38 ? cy + cellSize * 0.24 : y + cellSize - 10;
                if (cellSize >= 42 || snap.phase !== "done") {
                    svg.appendChild(
                        svgEl("text", { x: cx, y: lblY, fill: isActive ? PALETTE.text : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(label, cellSize - 6, cellSize >= 52 ? 10.5 : 8.5, 7, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, label)
                    );
                }
            }
        }
    }

    // Neighbor rays on top layer during scan
    if (snap.phase === "scan" && snap.activeCell && snap.neighbors) {
        const [ar, ac] = snap.activeCell;
        const [ax, ay] = cellCenters[ar][ac];
        for (const nb of snap.neighbors) {
            if (!nb.live) continue;
            const [nx, ny] = cellCenters[nb.r][nb.c];
            svg.appendChild(svgEl("line", { x1: ax, y1: ay, x2: nx, y2: ny, stroke: PALETTE.emerald, "stroke-width": 1.6, "stroke-opacity": 0.55, "stroke-dasharray": "4 3" }));
        }
    }

    // Right Panel: Inspector + 2-Bit Legend
    const panelX = 556;
    const panelY = 60;
    const panelW = 332;
    drawCard(svg, panelX, panelY, panelW, 224, snap.phase === "scan" && snap.willLive ? PALETTE.emerald : PALETTE.border, 1.4);
    svg.appendChild(svgEl("text", { x: panelX + 18, y: panelY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, snap.phase === "shift" ? "BIT-SHIFT TRANSFER" : "CELL INSPECTOR"));

    if (snap.phase === "scan" && snap.activeCell) {
        const [ar, ac] = snap.activeCell;
        drawCard(svg, panelX + 18, panelY + 38, panelW - 36, 36, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: panelX + panelW / 2, y: panelY + 56, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `(${ar}, ${ac})   cur = ${snap.curBit}   liveNbrs = ${snap.liveNeighbors}`));

        drawCard(svg, panelX + 18, panelY + 86, panelW - 36, 56, snap.willLive ? PALETTE.emerald : PALETTE.crimson, 1.3, snap.willLive ? PALETTE.emeraldBg : PALETTE.crimsonBg, 8);
        svg.appendChild(svgEl("text", { x: panelX + panelW / 2, y: panelY + 104, fill: snap.willLive ? PALETTE.emerald : PALETTE.crimsonBright, "font-family": FONT_UI, "font-size": 12, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.ruleName));
        svg.appendChild(svgEl("text", { x: panelX + panelW / 2, y: panelY + 126, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 11.2, "text-anchor": "middle", "dominant-baseline": "central" }, snap.bitOpText));

        svg.appendChild(svgEl("text", { x: panelX + 18, y: panelY + 166, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `before: ${snap.beforeVal} (${toTwoBit(snap.beforeVal)})`));
        svg.appendChild(svgEl("text", { x: panelX + 18, y: panelY + 190, fill: snap.willLive ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "dominant-baseline": "central" }, `after : ${snap.afterVal} (${toTwoBit(snap.afterVal)})`));
    } else if (snap.phase === "shift" && snap.activeCell) {
        const [ar, ac] = snap.activeCell;
        drawCard(svg, panelX + 18, panelY + 42, panelW - 36, 40, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: panelX + panelW / 2, y: panelY + 62, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `board[${ar}][${ac}] >>= 1`));

        drawCard(svg, panelX + 18, panelY + 98, panelW - 36, 56, PALETTE.teal, 1.3, PALETTE.tealBg, 8);
        svg.appendChild(svgEl("text", { x: panelX + panelW / 2, y: panelY + 126, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `${snap.beforeVal} (${toTwoBit(snap.beforeVal)})  >>  1  =  ${snap.afterVal}`));
        svg.appendChild(svgEl("text", { x: panelX + panelW / 2, y: panelY + 184, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, snap.afterVal === 1 ? "Final state: LIVE (1)" : "Final state: DEAD (0)"));
    } else {
        svg.appendChild(svgEl("text", { x: panelX + panelW / 2, y: panelY + 104, fill: PALETTE.text, "font-family": FONT_UI, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.phase === "done" ? "Simulation Complete" : "Ready to Scan"));
        svg.appendChild(svgEl("text", { x: panelX + panelW / 2, y: panelY + 132, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, snap.phase === "done" ? "All cells shifted to final 0/1 state" : "Neighbors read only bit 0 (cell & 1)"));
    }

    // 2-Bit Encoding Legend Card
    const legY = 298;
    const legH = 130;
    drawCard(svg, panelX, legY, panelW, legH);
    svg.appendChild(svgEl("text", { x: panelX + 18, y: legY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "2-BIT STATE ENCODING  (next | cur)"));

    const codes = [
        ["0 (00)", "dead -> dead", PALETTE.textSubtle, PALETTE.cardInner, PALETTE.border],
        ["1 (01)", "live -> dead", PALETTE.brassBright, PALETTE.brassBg, PALETTE.brass],
        ["2 (10)", "dead -> live", PALETTE.indigo, PALETTE.indigoBg, PALETTE.indigo],
        ["3 (11)", "live -> live", PALETTE.emerald, PALETTE.emeraldBg, PALETTE.emerald],
    ];
    codes.forEach(([code, desc, fg, bg, br], idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = panelX + 16 + col * 154;
        const by = legY + 38 + row * 40;
        drawCard(svg, bx, by, 146, 32, br, 1.1, bg, 7);
        svg.appendChild(svgEl("text", { x: bx + 10, y: by + 16, fill: fg, "font-family": FONT_MONO, "font-size": 10.2, "font-weight": 700, "dominant-baseline": "central" }, code));
        svg.appendChild(svgEl("text", { x: bx + 138, y: by + 16, fill: PALETTE.text, "font-family": FONT_UI, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, desc));
    });

    // Bottom Summary Card
    const botY = 442;
    drawCard(svg, 32, botY, 856, 54, snap.phase === "done" ? PALETTE.emerald : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);
    const liveNow = countBits(board, 1);
    const summaryLeft = `live (bit 0) = ${liveNow}   |   ${snap.progressText}`;
    svg.appendChild(svgEl("text", { x: 52, y: botY + 27, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(summaryLeft, 480, 12, 9.5, true), "dominant-baseline": "central" }, summaryLeft));
    const rightTxt = "O(m * n) time  |  O(1) extra space";
    const rightW = Math.max(220, estTextWidth(rightTxt, 10.5, true) + 24);
    svg.appendChild(svgEl("text", { x: 868, y: botY + 27, fill: snap.phase === "done" ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(rightTxt, rightW, 11.2, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, rightTxt));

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
                    host.appendChild(renderLifeSvg(snap));
                },
            },
        ],
    };
}

function randInt(lo, hi) {
    return lo + Math.floor(Math.random() * (hi - lo + 1));
}

export default {
    id: 289,
    title: "289. Game of Life — In-Place 2-Bit Encoding",
    subtitle:
        "Packs current (`bit 0`) and next (`bit 1`) cell states into each integer so simultaneous updates require $O(1)$ extra space.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (4x3)", input: { board: "010; 001; 111; 000" } },
        { name: "Blinker (3x3)", input: { board: "010; 010; 010" } },
        { name: "Beacon (4x4)", input: { board: "1100; 1100; 0011; 0011" } },
        { name: "Example 2 (2x2)", input: { board: "11; 10" } },
    ],
    fields: [
        {
            key: "board",
            label: "board (rows separated by ';', values 0 and 1)",
            type: "text",
            placeholder: "010; 001; 111; 000",
        },
    ],
    code: [
        "int rowDirs[8] = {1, 1, 1, -1, -1, -1, 0, 0};",
        "int colDirs[8] = {1, 0, -1, 1, 0, -1, 1, -1};",
        "",
        "for (int row = 0; row < rows; ++row)",
        "    for (int col = 0; col < cols; ++col) {",
        "        int liveNeighbors = countLiveNeighbors(board, row, col);",
        "        if (board[row][col] & 1) {",
        "            if (liveNeighbors == 2 || liveNeighbors == 3)",
        "                board[row][col] |= 2;",
        "        } else if (liveNeighbors == 3) {",
        "            board[row][col] |= 2;",
        "        }",
        "    }",
        "",
        "for (int row = 0; row < rows; ++row)",
        "    for (int col = 0; col < cols; ++col)",
        "        board[row][col] >>= 1;",
    ],
    randomInput() {
        const rows = randInt(3, 5);
        const cols = randInt(3, 5);
        const p = 0.35 + Math.random() * 0.25;
        const lines = [];
        for (let r = 0; r < rows; r += 1) {
            let line = "";
            for (let c = 0; c < cols; c += 1) {
                line += Math.random() < p ? "1" : "0";
            }
            lines.push(line);
        }
        return { board: lines.join("; ") };
    },
    trace(input) {
        const board = parseBoard(input?.board);
        const rows = board.length;
        const cols = board[0].length;
        const totalCells = rows * cols;
        const steps = [];

        steps.push(
            makeStep(
                "Initial generation",
                `Loaded \`${rows} x ${cols}\` board. Pass 1 writes each cell's next state into bit 1 (\`|= 2\`) while reading neighbors via bit 0 (\`& 1\`).`,
                {
                    board: cloneBoard(board),
                    rows,
                    cols,
                    phase: "idle",
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    activeCell: null,
                    neighbors: [],
                    shiftedSet: new Set(),
                    progressText: `0 / ${totalCells} cells scanned`,
                }
            )
        );

        let scanned = 0;
        for (let r = 0; r < rows; r += 1) {
            for (let c = 0; c < cols; c += 1) {
                scanned += 1;
                const neighbors = [];
                let liveNeighbors = 0;
                for (let d = 0; d < 8; d += 1) {
                    const nr = r + ROW_DIRS[d];
                    const nc = c + COL_DIRS[d];
                    if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
                    const live = (board[nr][nc] & 1) === 1;
                    if (live) liveNeighbors += 1;
                    neighbors.push({ r: nr, c: nc, live });
                }

                const beforeVal = board[r][c];
                const curBit = beforeVal & 1;
                let willLive = false;
                let ruleName = "";
                if (curBit === 1) {
                    if (liveNeighbors < 2) {
                        ruleName = "Under-population (dies)";
                    } else if (liveNeighbors <= 3) {
                        ruleName = "Survival (lives on)";
                        willLive = true;
                    } else {
                        ruleName = "Over-population (dies)";
                    }
                } else if (liveNeighbors === 3) {
                    ruleName = "Reproduction (born)";
                    willLive = true;
                } else {
                    ruleName = "Stays dead";
                }

                if (willLive) {
                    board[r][c] |= 2;
                }
                const afterVal = board[r][c];
                const bitOpText = willLive ? `board[${r}][${c}] |= 2` : `bit 1 stays 0`;

                steps.push(
                    makeStep(
                        `Scan (${r}, ${c}): ${liveNeighbors} live neighbor${liveNeighbors === 1 ? "" : "s"}`,
                        `\`board[${r}][${c}]\` was \`${beforeVal}\` (${toTwoBit(beforeVal)}). ${ruleName} -> \`${afterVal}\` (${toTwoBit(afterVal)}).`,
                        {
                            board: cloneBoard(board),
                            rows,
                            cols,
                            phase: "scan",
                            badgeText: `SCAN ${scanned}/${totalCells}`,
                            badgeTone: willLive ? "emerald" : "brass",
                            badgeIcon: willLive ? "check" : null,
                            activeCell: [r, c],
                            neighbors,
                            shiftedSet: new Set(),
                            curBit,
                            liveNeighbors,
                            willLive,
                            ruleName,
                            bitOpText,
                            beforeVal,
                            afterVal,
                            progressText: `Pass 1: ${scanned} / ${totalCells} scanned`,
                        }
                    )
                );
            }
        }

        const shiftedSet = new Set();
        let shifted = 0;
        for (let r = 0; r < rows; r += 1) {
            for (let c = 0; c < cols; c += 1) {
                shifted += 1;
                const beforeVal = board[r][c];
                board[r][c] >>= 1;
                const afterVal = board[r][c];
                shiftedSet.add(`${r},${c}`);

                steps.push(
                    makeStep(
                        `Shift (${r}, ${c}): ${beforeVal} >> 1 = ${afterVal}`,
                        `Discarded old bit 0 and promoted bit 1: \`board[${r}][${c}]\` becomes \`${afterVal}\`.`,
                        {
                            board: cloneBoard(board),
                            rows,
                            cols,
                            phase: "shift",
                            badgeText: `SHIFT ${shifted}/${totalCells}`,
                            badgeTone: "teal",
                            badgeIcon: "right",
                            activeCell: [r, c],
                            neighbors: [],
                            shiftedSet: new Set(shiftedSet),
                            beforeVal,
                            afterVal,
                            progressText: `Pass 2: ${shifted} / ${totalCells} shifted`,
                        }
                    )
                );
            }
        }

        steps.push(
            makeStep(
                "Next generation complete",
                `Both passes finished in place. Live cells in the new generation: \`${countBits(board, 1)}\`.`,
                {
                    board: cloneBoard(board),
                    rows,
                    cols,
                    phase: "done",
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    activeCell: null,
                    neighbors: [],
                    shiftedSet: new Set(shiftedSet),
                    progressText: `${totalCells} / ${totalCells} finalized`,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: board, computationComplete: true });
        return steps;
    },
};
