/**
 * Interactive atelier SVG visualization for LeetCode #130: Surrounded Regions.
 * Grounded strictly in `0/130. Surrounded Regions.md`:
 *   - Phase 1: markBorderRegion from left & right border columns (i, 0) and (i, cols - 1)
 *   - Phase 2: markBorderRegion from top & bottom border rows (0, j) and (rows - 1, j)
 *   - BFS marks visited[row][col] = true on pop (skipping duplicates if already visited)
 *   - Phase 3: flip every 'O' with !visited[i][j] to 'X'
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
    svgEl,
} from "../site/atelier_svg.js";

function parseBoard(raw) {
    const rows = String(raw ?? "")
        .split(",")
        .map((r) => r.trim().toUpperCase().replace(/\s+/g, ""))
        .filter((r) => r.length > 0);
    if (rows.length === 0) throw new Error("board must contain at least one row.");
    if (rows.length > 9) throw new Error("Please use at most 9 rows for clear board layout.");
    const cols = rows[0].length;
    if (cols === 0 || cols > 9) throw new Error("Each row must have 1 to 9 characters.");
    for (const r of rows) {
        if (r.length !== cols) throw new Error("All board rows must have equal length.");
        if (!/^[XO]+$/.test(r)) throw new Error("board cells must contain only 'X' or 'O'.");
    }
    return rows.map((r) => r.split(""));
}

function renderSurroundedSvg(snap) {
    const W = 920;
    const rows = snap.board.length;
    const cols = snap.board[0].length;
    const mainY = 58;
    const mainH = 382;
    const totalH = mainY + mainH + 22;

    const svg = createAtelierCanvas(W, totalH, `Surrounded Regions state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "130. Surrounded Regions",
        subtitle: `|  ${rows} x ${cols} board  |  Border BFS + capture sweep`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Left Main Card: Board Matrix
    const boardCardW = 506;
    drawCard(svg, 32, mainY, boardCardW, mainH);
    svg.appendChild(
        svgEl("text", { x: 52, y: mainY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "BOARD MATRIX  ('X' WALL  |  'O' REGION)")
    );

    const gridAvailW = boardCardW - 76;
    const gridAvailH = mainH - 92;
    const gap = 5;
    const cellSize = Math.max(24, Math.min(58, Math.floor(Math.min((gridAvailW - (cols - 1) * gap) / cols, (gridAvailH - (rows - 1) * gap) / rows))));
    const totalGW = cols * cellSize + (cols - 1) * gap;
    const totalGH = rows * cellSize + (rows - 1) * gap;
    const gx0 = 32 + (boardCardW - totalGW) / 2;
    const gy0 = mainY + 48 + (gridAvailH - totalGH) / 2;

    // Subtle border highlight frame during border phases
    if (snap.phase === "border-cols" || snap.phase === "border-rows" || snap.phase === "bfs") {
        svg.appendChild(
            svgEl("rect", {
                x: gx0 - 6,
                y: gy0 - 6,
                width: totalGW + 12,
                height: totalGH + 12,
                rx: 10,
                fill: "none",
                stroke: PALETTE.brass,
                "stroke-width": 1.6,
                "stroke-dasharray": "6 4",
                "stroke-opacity": 0.7,
            })
        );
    }

    const qSet = new Set(snap.queue.map(([r, c]) => `${r},${c}`));

    for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
            const x = gx0 + c * (cellSize + gap);
            const y = gy0 + r * (cellSize + gap);
            const cx = x + cellSize / 2;
            const cy = y + cellSize / 2;
            const ch = snap.board[r][c];
            const isVis = snap.visited[r][c];
            const isQueued = qSet.has(`${r},${c}`);
            const isCurr = snap.curr && snap.curr[0] === r && snap.curr[1] === c;
            const isFlipped = snap.flippedSet.has(`${r},${c}`);
            const isJustFlipped = snap.justFlipped && snap.justFlipped[0] === r && snap.justFlipped[1] === c;

            let fill = PALETTE.cardInner;
            let border = PALETTE.border;
            let fg = PALETTE.textSubtle;
            let bw = 1.2;

            if (isJustFlipped || isFlipped) {
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                bw = isJustFlipped ? 2.4 : 1.7;
            } else if (isCurr) {
                svg.appendChild(svgEl("rect", { x: x - 3, y: y - 3, width: cellSize + 6, height: cellSize + 6, rx: 9, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
                fill = PALETTE.brassBg;
                border = PALETTE.brassBright;
                fg = PALETTE.brassBright;
                bw = 2.3;
            } else if (isVis) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.8;
            } else if (isQueued) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 1.9;
            } else if (ch === "O") {
                fill = "#182230";
                border = PALETTE.borderStrong;
                fg = PALETTE.text;
                bw = 1.5;
            } else {
                fill = "#0c1218";
                border = "#202c3a";
                fg = "#526477";
                bw = 1.1;
            }

            svg.appendChild(svgEl("rect", { x, y, width: cellSize, height: cellSize, rx: 7, fill, stroke: border, "stroke-width": bw }));

            const label = isFlipped ? "X" : ch;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": Math.max(12, Math.floor(cellSize * 0.44)),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    label
                )
            );

            // Safe corner dot for visited border-connected O cells
            if (isVis && !isFlipped) {
                svg.appendChild(svgEl("circle", { cx: x + cellSize - 7, cy: y + 7, r: 2.8, fill: PALETTE.emerald }));
            }
            // Tiny border corner indicator when flipped from O->X
            if (isFlipped && cellSize >= 32) {
                svg.appendChild(svgEl("text", { x: x + cellSize - 5, y: y + 9, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 7.5, "text-anchor": "end", "dominant-baseline": "central" }, "O->X"));
            }
        }
    }

    // Active BFS neighbor probe arrow
    if (snap.curr && snap.probe) {
        const [r0, c0] = snap.curr;
        const [r1, c1] = snap.probe;
        const p0 = [gx0 + c0 * (cellSize + gap) + cellSize / 2, gy0 + r0 * (cellSize + gap) + cellSize / 2];
        const p1 = [gx0 + c1 * (cellSize + gap) + cellSize / 2, gy0 + r1 * (cellSize + gap) + cellSize / 2];
        drawArrowSegment(svg, p0, p1, PALETTE.tealBright, { width: 2.4, headLen: 7.5, headHalfW: 4.2 });
    }

    // Row/Col indices
    for (let r = 0; r < rows; r += 1) {
        svg.appendChild(svgEl("text", { x: gx0 - 14, y: gy0 + r * (cellSize + gap) + cellSize / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, String(r)));
    }
    for (let c = 0; c < cols; c += 1) {
        svg.appendChild(svgEl("text", { x: gx0 + c * (cellSize + gap) + cellSize / 2, y: gy0 - 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, String(c)));
    }

    // Legend bar at bottom of board card
    const legY = mainY + mainH - 19;
    const legendItems = [
        { label: "safe 'O'", color: PALETTE.emerald },
        { label: "queued", color: PALETTE.indigo },
        { label: "active", color: PALETTE.brassBright },
        { label: "captured O->X", color: PALETTE.crimsonBright },
    ];
    let lx = 58;
    legendItems.forEach((it) => {
        svg.appendChild(svgEl("circle", { cx: lx, cy: legY, r: 4.2, fill: it.color }));
        svg.appendChild(svgEl("text", { x: lx + 9, y: legY, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10, "dominant-baseline": "central" }, it.label));
        lx += 94 + (it.label.length > 9 ? 24 : 0);
    });

    // Right Side Panels
    const rx = 554;
    const rw = 334;

    // Top Right Card: Phase & Counters
    drawCard(svg, rx, mainY, rw, 150);
    svg.appendChild(svgEl("text", { x: rx + 18, y: mainY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "PHASE & STATS"));

    const statBoxes = [
        { label: "safe 'O'", val: snap.safeCount, color: PALETTE.emerald, bg: PALETTE.emeraldBg, border: PALETTE.emerald },
        { label: "captured", val: snap.flippedSet.size, color: PALETTE.crimsonBright, bg: PALETTE.crimsonBg, border: PALETTE.crimson },
        { label: "unvisited O", val: snap.unvisitedO, color: PALETTE.brassBright, bg: PALETTE.brassBg, border: PALETTE.brass },
    ];
    statBoxes.forEach((sb, i) => {
        const bx = rx + 16 + i * 102;
        drawCard(svg, bx, mainY + 38, 96, 56, sb.border, 1.3, sb.bg, 8);
        svg.appendChild(svgEl("text", { x: bx + 48, y: mainY + 54, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 9.2, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, sb.label));
        svg.appendChild(svgEl("text", { x: bx + 48, y: mainY + 76, fill: sb.color, "font-family": FONT_MONO, "font-size": 20, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(sb.val)));
    });

    const phaseLabel =
        snap.phase === "border-cols"
            ? "Phase 1: Left & Right borders"
            : snap.phase === "border-rows"
              ? "Phase 2: Top & Bottom borders"
              : snap.phase === "bfs"
                ? "markBorderRegion() BFS flood"
                : snap.phase === "capture"
                  ? "Phase 3: Capture unvisited 'O'"
                  : "Complete: board updated in place";
    drawCard(svg, rx + 16, mainY + 106, rw - 32, 30, PALETTE.border, 1.1, PALETTE.cardInner, 7);
    svg.appendChild(svgEl("text", { x: rx + rw / 2, y: mainY + 121, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 10.6, "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" }, phaseLabel));

    // Mid Right Card: bfsQueue
    const qY = mainY + 162;
    drawCard(svg, rx, qY, rw, 134);
    svg.appendChild(svgEl("text", { x: rx + 18, y: qY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "bfsQueue  (row, col)"));
    drawPill(svg, rx + rw - 48, qY + 18, 68, 20, `|Q|=${snap.queue.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.6,
    });
    drawCard(svg, rx + 16, qY + 36, rw - 32, 82, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    if (snap.queue.length === 0) {
        svg.appendChild(svgEl("text", { x: rx + rw / 2, y: qY + 77, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "queue empty"));
    } else {
        const shown = snap.queue.slice(0, 8);
        shown.forEach(([rr, cc], idx) => {
            const colI = idx % 4;
            const rowI = Math.floor(idx / 4);
            const px = rx + 26 + colI * 71 + 32;
            const py = qY + 58 + rowI * 34;
            drawPill(svg, px, py, 64, 24, `(${rr},${cc})`, {
                fill: idx === 0 ? PALETTE.brassBg : PALETTE.indigoBg,
                border: idx === 0 ? PALETTE.brass : PALETTE.indigo,
                fg: idx === 0 ? PALETTE.brassBright : PALETTE.text,
                fontFamily: FONT_MONO,
                fontSize: 10.2,
            });
        });
        if (snap.queue.length > shown.length) {
            svg.appendChild(svgEl("text", { x: rx + rw - 24, y: qY + 109, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "end", "dominant-baseline": "central" }, `+${snap.queue.length - shown.length} more`));
        }
    }

    // Bottom Right Card: Rule Reminder / Final Badge
    const fY = qY + 146;
    const fH = mainH - 162 - 146;
    drawCard(svg, rx, fY, rw, fH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.3);
    drawPill(svg, rx + rw / 2, fY + fH / 2, rw - 44, 34, snap.done ? `DONE  |  ${snap.flippedSet.size} captured` : "Keep 'O' iff visited from border", {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 11.4,
        icon: snap.done ? "check" : null,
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
                    host.appendChild(renderSurroundedSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 130,
    title: "130. Surrounded Regions — Border BFS Capture",
    subtitle:
        "Flood-fills from border `'O'` cells via `markBorderRegion()` to mark safe cells in `visited`, then flips every unvisited `'O'` to `'X'`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { board: "XXXX, XOOX, XXOX, XOXX" } },
        { name: "Two Regions", input: { board: "XXXXX, XOOXX, XXOXX, XOXXO, XXOOO" } },
        { name: "Hollow Ring", input: { board: "XXXXX, XOOOX, XOXOX, XOOOX, XXXXX" } },
        { name: "Single Cell O", input: { board: "O" } },
    ],
    fields: [{ key: "board", label: "board (comma-separated rows of X and O)", type: "text", placeholder: "XXXX, XOOX, XXOX, XOXX" }],
    code: [
        "int dx[4] = {0, 0, 1, -1}, dy[4] = {1, -1, 0, 0};",
        "void markBorderRegion(board, startRow, startCol, visited) {",
        "    if (board[startRow][startCol] != 'O' || visited[startRow][startCol]) return;",
        "    bfsQueue.push({startRow, startCol});",
        "    while (!bfsQueue.empty()) {",
        "        auto [row, col] = bfsQueue.front(); bfsQueue.pop();",
        "        if (visited[row][col]) continue;",
        "        visited[row][col] = true;",
        "        for (int d = 0; d < 4; ++d) {",
        "            int nr = row + dx[d], nc = col + dy[d];",
        "            if (inBounds && board[nr][nc] == 'O' && !visited[nr][nc])",
        "                bfsQueue.push({nr, nc});",
        "        }",
        "    }",
        "}",
        "// Phase 1: left/right cols; Phase 2: top/bottom rows",
        "// Phase 3: if (board[i][j] == 'O' && !visited[i][j]) board[i][j] = 'X';",
    ],
    randomInput() {
        const rows = 4 + Math.floor(Math.random() * 2);
        const cols = 4 + Math.floor(Math.random() * 2);
        const grid = [];
        for (let r = 0; r < rows; r += 1) {
            const row = [];
            for (let c = 0; c < cols; c += 1) {
                row.push(Math.random() < 0.44 ? "O" : "X");
            }
            grid.push(row);
        }
        // Ensure at least one interior O and one border O
        grid[Math.floor(rows / 2)][Math.floor(cols / 2)] = "O";
        grid[0][Math.floor(cols / 2)] = "O";
        return { board: grid.map((r) => r.join("")).join(", ") };
    },
    trace(input) {
        const origBoard = parseBoard(input?.board);
        const rows = origBoard.length;
        const cols = origBoard[0].length;
        const board = origBoard.map((r) => [...r]);
        const visited = Array.from({ length: rows }, () => new Array(cols).fill(false));
        const flippedSet = new Set();
        const dx = [0, 0, 1, -1];
        const dy = [1, -1, 0, 0];
        const steps = [];
        const MAX_STEPS = 165;

        const countStats = () => {
            let safeCount = 0;
            let unvisitedO = 0;
            for (let r = 0; r < rows; r += 1) {
                for (let c = 0; c < cols; c += 1) {
                    if (origBoard[r][c] === "O") {
                        if (visited[r][c]) safeCount += 1;
                        else if (!flippedSet.has(`${r},${c}`)) unvisitedO += 1;
                    }
                }
            }
            return { safeCount, unvisitedO };
        };

        const makeSnap = (extra) => {
            const { safeCount, unvisitedO } = countStats();
            return {
                board: board.map((r) => [...r]),
                visited: visited.map((r) => [...r]),
                flippedSet: new Set(flippedSet),
                queue: [],
                curr: null,
                probe: null,
                justFlipped: null,
                phase: "border-cols",
                done: false,
                safeCount,
                unvisitedO,
                ...extra,
            };
        };

        steps.push(
            makeStep(
                `Initialize ${rows}x${cols} visited matrix (all false)`,
                `Border-connected 'O' cells will be marked safe before capturing interior regions.`,
                makeSnap({ badgeText: "INIT BOARD", badgeTone: "neutral", badgeIcon: null })
            )
        );

        function markBorderRegion(startRow, startCol, labelPhase) {
            if (board[startRow][startCol] !== "O" || visited[startRow][startCol]) return;
            const queue = [[startRow, startCol]];
            if (steps.length < MAX_STEPS - 25) {
                steps.push(
                    makeStep(
                        `Border 'O' at (${startRow}, ${startCol}) -> start BFS`,
                        `Found unvisited border 'O' during ${labelPhase}. Enqueue (${startRow}, ${startCol}).`,
                        makeSnap({
                            phase: "bfs",
                            queue: [...queue],
                            curr: [startRow, startCol],
                            badgeText: "BORDER BFS",
                            badgeTone: "brass",
                            badgeIcon: "right",
                        })
                    )
                );
            }

            while (queue.length > 0 && steps.length < MAX_STEPS - 25) {
                const [row, col] = queue.shift();
                if (visited[row][col]) {
                    continue;
                }
                visited[row][col] = true;

                const newlyAdded = [];
                for (let d = 0; d < 4; d += 1) {
                    const nr = row + dx[d];
                    const nc = col + dy[d];
                    if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || board[nr][nc] !== "O" || visited[nr][nc]) {
                        continue;
                    }
                    queue.push([nr, nc]);
                    newlyAdded.push([nr, nc]);
                }

                steps.push(
                    makeStep(
                        `Mark safe visited[${row}][${col}] = true`,
                        newlyAdded.length > 0
                            ? `Enqueued ${newlyAdded.length} unvisited 'O' neighbor(s): ${newlyAdded.map(([r, c]) => `(${r},${c})`).join(", ")}.`
                            : `No new unvisited 'O' neighbors adjacent to (${row}, ${col}).`,
                        makeSnap({
                            phase: "bfs",
                            queue: [...queue],
                            curr: [row, col],
                            probe: newlyAdded[0] || null,
                            badgeText: `SAFE (${row},${col})`,
                            badgeTone: "teal",
                            badgeIcon: "check",
                        })
                    )
                );
            }
        }

        // Phase 1: Left and right border columns
        for (let i = 0; i < rows; i += 1) {
            markBorderRegion(i, 0, "left border scan");
            markBorderRegion(i, cols - 1, "right border scan");
        }

        // Phase 2: Top and bottom border rows
        for (let j = 0; j < cols; j += 1) {
            markBorderRegion(0, j, "top border scan");
            markBorderRegion(rows - 1, j, "bottom border scan");
        }

        steps.push(
            makeStep(
                "Border BFS complete -> start capture sweep",
                "Every border-connected 'O' is marked safe. Now flip all remaining unvisited 'O' cells to 'X'.",
                makeSnap({ phase: "capture", badgeText: "CAPTURE SWEEP", badgeTone: "brass", badgeIcon: null })
            )
        );

        // Phase 3: Flip unvisited interior 'O's
        for (let i = 0; i < rows; i += 1) {
            for (let j = 0; j < cols; j += 1) {
                if (board[i][j] === "O" && !visited[i][j]) {
                    board[i][j] = "X";
                    flippedSet.add(`${i},${j}`);
                    if (steps.length < MAX_STEPS - 2) {
                        steps.push(
                            makeStep(
                                `Capture surrounded cell (${i}, ${j}): 'O' -> 'X'`,
                                `!visited[${i}][${j}] confirms this region cannot reach the border.`,
                                makeSnap({
                                    phase: "capture",
                                    curr: [i, j],
                                    justFlipped: [i, j],
                                    badgeText: `FLIP (${i},${j})`,
                                    badgeTone: "crimson",
                                    badgeIcon: "cross",
                                })
                            )
                        );
                    }
                }
            }
        }

        steps.push(
            makeStep(
                `Complete: captured ${flippedSet.size} cell${flippedSet.size === 1 ? "" : "s"}`,
                `${countStats().safeCount} border-connected 'O' cell(s) survived.`,
                makeSnap({ phase: "done", done: true, badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check" })
            )
        );

        Object.assign(steps.at(-1), { result: board, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
