/**
 * Bespoke obsidian atelier SVG stage for LeetCode #174: Dungeon Game.
 * Grounded strictly in `0/174. Dungeon Game.md`:
 *   - dp[lastRow][lastCol] = 1; if (dungeon[lastRow][lastCol] < 0) dp[lastRow][lastCol] -= dungeon[lastRow][lastCol];
 *   - minHealthFrom(dungeon, row, col, dp)
 *   - rightNeed = minHealthFrom(row, col + 1), downNeed = minHealthFrom(row + 1, col)
 *   - needed = min(rightNeed, downNeed) - dungeon[row][col]; dp[row][col] = needed <= 0 ? 1 : needed;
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
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseDungeon(raw) {
    if (typeof raw !== "string" || !raw.trim()) {
        throw new Error("dungeon must be a 2D integer grid, e.g. [[-2,-3,3],[-5,-10,1],[10,30,-5]].");
    }
    const text = raw.trim();
    let grid;
    if (text.startsWith("[")) {
        try {
            grid = JSON.parse(text);
        } catch {
            throw new Error("Invalid JSON 2D array for dungeon.");
        }
    } else {
        grid = text
            .split(/[;\n]+/)
            .map((row) => row.trim())
            .filter(Boolean)
            .map((row) => row.split(",").map((c) => Number(c.trim())));
    }
    if (!Array.isArray(grid) || grid.length === 0 || grid.length > 5) {
        throw new Error("dungeon must have between 1 and 5 rows.");
    }
    const cols = Array.isArray(grid[0]) ? grid[0].length : 0;
    if (cols === 0 || cols > 5) {
        throw new Error("dungeon must have between 1 and 5 columns.");
    }
    for (const row of grid) {
        if (!Array.isArray(row) || row.length !== cols) {
            throw new Error("All rows in dungeon must have equal length.");
        }
        for (const v of row) {
            if (!Number.isInteger(v) || v < -999 || v > 999) {
                throw new Error("Dungeon cells must be integers in [-999, 999].");
            }
        }
    }
    return grid;
}

function reconstructPath(dp, rows, cols) {
    const path = [[0, 0]];
    let r = 0;
    let c = 0;
    while (r < rows - 1 || c < cols - 1) {
        if (r === rows - 1) c += 1;
        else if (c === cols - 1) r += 1;
        else if (dp[r][c + 1] <= dp[r + 1][c]) c += 1;
        else r += 1;
        path.push([r, c]);
    }
    return path;
}

function renderDungeonSvg(snap) {
    const { dungeon, dp, rows, cols } = snap;
    const cellSize = Math.min(68, Math.floor(290 / Math.max(rows, cols)));
    const gap = 8;
    const gridW = cols * cellSize + (cols - 1) * gap;
    const gridH = rows * cellSize + (rows - 1) * gap;

    const gridsY = 58;
    const gridsCardH = Math.max(250, gridH + 88);
    const formulaY = gridsY + gridsCardH + 12;
    const formulaH = 104;
    const totalH = formulaY + formulaH + 22;

    const svg = createAtelierCanvas(920, totalH, `Dungeon Game state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "174. Dungeon Game",
        subtitle: `|  ${rows} x ${cols} grid  |  Backward memoized DP`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    const leftCard = { x: 32, y: gridsY, w: 420, h: gridsCardH };
    const rightCard = { x: 468, y: gridsY, w: 420, h: gridsCardH };
    drawCard(svg, leftCard.x, leftCard.y, leftCard.w, leftCard.h);
    drawCard(svg, rightCard.x, rightCard.y, rightCard.w, rightCard.h, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);

    svg.appendChild(svgEl("text", { x: leftCard.x + 20, y: leftCard.y + 22, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "dungeon"));
    svg.appendChild(svgEl("text", { x: leftCard.x + 92, y: leftCard.y + 22, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "(damage / orb)"));

    svg.appendChild(svgEl("text", { x: rightCard.x + 20, y: rightCard.y + 22, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "dp[row][col]"));
    svg.appendChild(svgEl("text", { x: rightCard.x + 126, y: rightCard.y + 22, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "(min entry HP)"));

    const lox = leftCard.x + (leftCard.w - gridW) / 2;
    const rox = rightCard.x + (rightCard.w - gridW) / 2;
    const oy = gridsY + 52 + (gridsCardH - 80 - gridH) / 2;

    const pathSet = new Set((snap.bestPath || []).map(([r, c]) => `${r},${c}`));
    const isActive = (r, c) => snap.active && snap.active[0] === r && snap.active[1] === c;
    const isDep = (r, c) =>
        (snap.rightCell && snap.rightCell[0] === r && snap.rightCell[1] === c) ||
        (snap.downCell && snap.downCell[0] === r && snap.downCell[1] === c);

    // Draw dungeon grid
    for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
            const x = lox + c * (cellSize + gap);
            const y = oy + r * (cellSize + gap);
            const v = dungeon[r][c];
            const onPath = pathSet.has(`${r},${c}`);
            const act = isActive(r, c);

            let fill = v < 0 ? PALETTE.crimsonBg : v > 0 ? PALETTE.emeraldBg : PALETTE.cardInner;
            let border = v < 0 ? PALETTE.crimson : v > 0 ? PALETTE.emerald : PALETTE.borderStrong;
            let fg = v < 0 ? PALETTE.crimsonBright : v > 0 ? PALETTE.emerald : PALETTE.textMuted;
            let bw = 1.3;

            if (onPath) {
                border = PALETTE.emerald;
                bw = 2.2;
                svg.appendChild(svgEl("rect", { x: x - 3, y: y - 3, width: cellSize + 6, height: cellSize + 6, rx: 11, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
            }
            if (act) {
                border = PALETTE.brassBright;
                bw = 2.4;
                svg.appendChild(svgEl("rect", { x: x - 3.5, y: y - 3.5, width: cellSize + 7, height: cellSize + 7, rx: 11, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4 }));
            }

            drawCard(svg, x, y, cellSize, cellSize, border, bw, fill, 9);
            const label = v > 0 ? `+${v}` : String(v);
            svg.appendChild(
                svgEl("text", { x: x + cellSize / 2, y: y + cellSize / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(label, cellSize - 12, 16, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, label)
            );
            if (r === 0 && c === 0) {
                svg.appendChild(svgEl("text", { x: x + 6, y: y + 10, fill: PALETTE.brassBright, "font-family": FONT_UI, "font-size": 8.2, "font-weight": 700 }, "START"));
            }
            if (r === rows - 1 && c === cols - 1) {
                svg.appendChild(svgEl("text", { x: x + cellSize - 6, y: y + cellSize - 7, fill: PALETTE.tealBright, "font-family": FONT_UI, "font-size": 8.2, "font-weight": 700, "text-anchor": "end" }, "GOAL"));
            }
        }
    }

    // Draw dp grid
    for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
            const x = rox + c * (cellSize + gap);
            const y = oy + r * (cellSize + gap);
            const v = dp[r][c];
            const act = isActive(r, c);
            const dep = isDep(r, c);
            const onPath = pathSet.has(`${r},${c}`);
            const isAnswer = snap.done && r === 0 && c === 0;

            let fill = v > 0 ? PALETTE.tealBg : PALETTE.cardInner;
            let border = v > 0 ? PALETTE.teal : PALETTE.border;
            let fg = v > 0 ? PALETTE.tealBright : PALETTE.textSubtle;
            let bw = 1.3;

            if (isAnswer) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.6;
                svg.appendChild(svgEl("rect", { x: x - 4, y: y - 4, width: cellSize + 8, height: cellSize + 8, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4.5 }));
            } else if (act) {
                fill = PALETTE.brassBg;
                border = PALETTE.brassBright;
                fg = PALETTE.brassBright;
                bw = 2.4;
                svg.appendChild(svgEl("rect", { x: x - 3.5, y: y - 3.5, width: cellSize + 7, height: cellSize + 7, rx: 11, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4 }));
            } else if (dep) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 2;
            } else if (onPath) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.8;
            }

            drawCard(svg, x, y, cellSize, cellSize, border, bw, fill, 9);
            const label = v > 0 ? String(v) : "--";
            svg.appendChild(
                svgEl("text", { x: x + cellSize / 2, y: y + cellSize / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(label, cellSize - 12, 17, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, label)
            );
            svg.appendChild(
                svgEl("text", { x: x + 6, y: y + 10, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.2 }, `${r},${c}`)
            );
        }
    }

    // Top-layer optimal path arrows on dungeon grid
    if (snap.bestPath && snap.bestPath.length > 1) {
        for (let i = 0; i < snap.bestPath.length - 1; i += 1) {
            const [r0, c0] = snap.bestPath[i];
            const [r1, c1] = snap.bestPath[i + 1];
            const p0 = [lox + c0 * (cellSize + gap) + cellSize / 2 + (c1 > c0 ? cellSize * 0.34 : 0), oy + r0 * (cellSize + gap) + cellSize / 2 + (r1 > r0 ? cellSize * 0.34 : 0)];
            const p1 = [lox + c1 * (cellSize + gap) + cellSize / 2 - (c1 > c0 ? cellSize * 0.34 : 0), oy + r1 * (cellSize + gap) + cellSize / 2 - (r1 > r0 ? cellSize * 0.34 : 0)];
            drawArrowSegment(svg, p0, p1, PALETTE.emerald, { width: 2.5, headLen: 7.5, headHalfW: 4.2 });
        }
    }

    // Top-layer dependency arrows on dp grid (pointing from right/down neighbor into active cell)
    if (snap.active) {
        const [ar, ac] = snap.active;
        const ax = rox + ac * (cellSize + gap) + cellSize / 2;
        const ay = oy + ar * (cellSize + gap) + cellSize / 2;
        if (snap.rightCell && snap.rightCell[1] < cols) {
            const rx = rox + snap.rightCell[1] * (cellSize + gap);
            drawArrowSegment(svg, [rx + 4, ay], [ax + cellSize / 2 - 2, ay], snap.chosenDir === "right" ? PALETTE.emerald : PALETTE.indigo, { width: 2.3, headLen: 7, headHalfW: 4 });
        }
        if (snap.downCell && snap.downCell[0] < rows) {
            const dy = oy + snap.downCell[0] * (cellSize + gap);
            drawArrowSegment(svg, [ax, dy + 4], [ax, ay + cellSize / 2 - 2], snap.chosenDir === "down" ? PALETTE.emerald : PALETTE.indigo, { width: 2.3, headLen: 7, headHalfW: 4 });
        }
    }

    // Bottom Formula & Answer Card
    drawCard(svg, 32, formulaY, 856, formulaH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: formulaY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECURRENCE & MEMO")
    );
    svg.appendChild(
        svgEl("text", { x: 868, y: formulaY + 22, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "dp[r][c] = max(1, min(rightNeed, downNeed) - dungeon[r][c])")
    );

    const midFormulaY = formulaY + 62;
    drawCard(svg, 50, midFormulaY - 22, 594, 44, snap.done ? PALETTE.emerald : PALETTE.border, 1.3, PALETTE.cardInner, 9);
    svg.appendChild(
        svgEl(
            "text",
            { x: 347, y: midFormulaY, fill: snap.formulaColor || PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.formulaText, 566, 13, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
            snap.formulaText
        )
    );

    const ansText = snap.dp[0][0] > 0 ? `return ${snap.dp[0][0]}` : "return ?";
    const ansW = Math.max(150, Math.ceil(estTextWidth(ansText, 14, true) + 46));
    drawPill(svg, 766, midFormulaY, Math.min(200, ansW), 40, ansText, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 15,
        fontWeight: 700,
        icon: snap.done ? "check" : null,
        strokeWidth: 1.6,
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
                    host.appendChild(renderDungeonSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 174,
    title: "174. Dungeon Game",
    subtitle:
        "Computes `dp[row][col]` backward from the princess's room with memoized recursion, clamping required HP to at least `1`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { dungeon: "[[-2,-3,3],[-5,-10,1],[10,30,-5]]" } },
        { name: "All Orbs", input: { dungeon: "[[5,2],[1,3]]" } },
        { name: "Trap Corridor", input: { dungeon: "[[-3,-4,-2],[-1,-20,-1]]" } },
        { name: "Single Room", input: { dungeon: "[[-5]]" } },
    ],
    fields: [
        {
            key: "dungeon",
            label: "dungeon (JSON 2D array or rows split by ;)",
            type: "text",
            placeholder: "[[-2,-3,3],[-5,-10,1],[10,30,-5]]",
        },
    ],
    code: [
        "int minHealthFrom(vector<vector<int>>& dungeon, int row, int col, vector<vector<int>>& dp) {",
        "    int rows = dungeon.size(), cols = dungeon[0].size();",
        "    if (row >= rows || col >= cols)",
        "        return INT_MAX;",
        "    if (dp[row][col])",
        "        return dp[row][col];",
        "    int rightNeed = minHealthFrom(dungeon, row, col + 1, dp);",
        "    int downNeed = minHealthFrom(dungeon, row + 1, col, dp);",
        "    int needed = min(rightNeed, downNeed) - dungeon[row][col];",
        "    dp[row][col] = (needed <= 0) ? 1 : needed;",
        "    return dp[row][col];",
        "}",
        "",
        "int calculateMinimumHP(vector<vector<int>>& dungeon) {",
        "    int rows = dungeon.size(), cols = dungeon[0].size();",
        "    vector<vector<int>> dp(rows, vector<int>(cols));",
        "    dp[rows - 1][cols - 1] = 1;",
        "    if (dungeon[rows - 1][cols - 1] < 0)",
        "        dp[rows - 1][cols - 1] -= dungeon[rows - 1][cols - 1];",
        "    return minHealthFrom(dungeon, 0, 0, dp);",
        "}",
    ],
    randomInput() {
        const rows = 2 + Math.floor(Math.random() * 3);
        const cols = 2 + Math.floor(Math.random() * 3);
        const grid = Array.from({ length: rows }, () =>
            Array.from({ length: cols }, () => Math.floor(Math.random() * 21) - 12)
        );
        return { dungeon: JSON.stringify(grid) };
    },
    trace(input) {
        const dungeon = parseDungeon(input?.dungeon);
        const rows = dungeon.length;
        const cols = dungeon[0].length;
        const lastRow = rows - 1;
        const lastCol = cols - 1;
        const dp = Array.from({ length: rows }, () => Array(cols).fill(0));
        const cloneDp = () => dp.map((r) => r.slice());
        const steps = [];
        let playbackTruncated = false;
        const INT_MAX = 1e9;

        const baseSnap = (extra) => ({
            dungeon,
            dp: cloneDp(),
            rows,
            cols,
            active: null,
            rightCell: null,
            downCell: null,
            chosenDir: null,
            bestPath: null,
            done: false,
            badgeText: "INIT",
            badgeTone: "neutral",
            badgeIcon: null,
            formulaText: "Seed base case dp[lastRow][lastCol]",
            formulaColor: PALETTE.textMuted,
            ...extra,
        });

        dp[lastRow][lastCol] = 1;
        if (dungeon[lastRow][lastCol] < 0) dp[lastRow][lastCol] -= dungeon[lastRow][lastCol];

        steps.push(
            makeStep(
                `Base case dp[${lastRow}][${lastCol}] = ${dp[lastRow][lastCol]}`,
                `Goal room value is ${dungeon[lastRow][lastCol]}, so entering requires at least ${dp[lastRow][lastCol]} HP.`,
                baseSnap({
                    active: [lastRow, lastCol],
                    badgeText: "BASE CASE",
                    badgeTone: "teal",
                    badgeIcon: "check",
                    formulaText: dungeon[lastRow][lastCol] < 0
                        ? `dp[${lastRow}][${lastCol}] = 1 - (${dungeon[lastRow][lastCol]}) = ${dp[lastRow][lastCol]}`
                        : `dp[${lastRow}][${lastCol}] = 1 (room ${dungeon[lastRow][lastCol]} >= 0)`,
                    formulaColor: PALETTE.tealBright,
                })
            )
        );

        function minHealthFrom(row, col) {
            if (row >= rows || col >= cols) return INT_MAX;
            if (dp[row][col]) {
                steps.push(
                    makeStep(
                        `Cache hit dp[${row}][${col}] = ${dp[row][col]}`,
                        `Memoized value already computed; return ${dp[row][col]} immediately.`,
                        baseSnap({
                            active: [row, col],
                            badgeText: "MEMO HIT",
                            badgeTone: "indigo",
                            badgeIcon: "check",
                            formulaText: `dp[${row}][${col}] already cached -> return ${dp[row][col]}`,
                            formulaColor: PALETTE.indigo,
                        })
                    )
                );
                return dp[row][col];
            }

            if (steps.length < 168) {
                steps.push(
                    makeStep(
                        `Enter (${row}, ${col})`,
                        `Recurse right to (${row}, ${col + 1}) and down to (${row + 1}, ${col}).`,
                        baseSnap({
                            active: [row, col],
                            rightCell: col + 1 < cols ? [row, col + 1] : null,
                            downCell: row + 1 < rows ? [row + 1, col] : null,
                            badgeText: `VISIT ${row},${col}`,
                            badgeTone: "brass",
                            badgeIcon: "down",
                            formulaText: `minHealthFrom(${row}, ${col}): query right (${row},${col + 1}) & down (${row + 1},${col})`,
                            formulaColor: PALETTE.brassBright,
                        })
                    )
                );
            } else {
                playbackTruncated = true;
            }

            const rightNeed = minHealthFrom(row, col + 1);
            const downNeed = minHealthFrom(row + 1, col);
            const bestNext = Math.min(rightNeed, downNeed);
            const chosenDir = rightNeed <= downNeed ? "right" : "down";
            const needed = bestNext - dungeon[row][col];
            dp[row][col] = needed <= 0 ? 1 : needed;

            if (steps.length < 176) {
                const rStr = rightNeed >= INT_MAX ? "INF" : String(rightNeed);
                const dStr = downNeed >= INT_MAX ? "INF" : String(downNeed);
                const cellVal = dungeon[row][col];
                const clampNote = needed <= 0 ? " -> clamp to 1" : "";
                steps.push(
                    makeStep(
                        `Set dp[${row}][${col}] = ${dp[row][col]}`,
                        `min(${rStr}, ${dStr}) - (${cellVal}) = ${needed}${clampNote}.`,
                        baseSnap({
                            active: [row, col],
                            rightCell: col + 1 < cols ? [row, col + 1] : null,
                            downCell: row + 1 < rows ? [row + 1, col] : null,
                            chosenDir,
                            badgeText: `dp = ${dp[row][col]}`,
                            badgeTone: "teal",
                            badgeIcon: "check",
                            formulaText: `min(${rStr}, ${dStr}) - (${cellVal}) = ${needed}${clampNote} => dp[${row}][${col}] = ${dp[row][col]}`,
                            formulaColor: PALETTE.tealBright,
                        })
                    )
                );
            } else {
                playbackTruncated = true;
            }
            return dp[row][col];
        }

        const answer = minHealthFrom(0, 0);
        const bestPath = reconstructPath(dp, rows, cols);

        steps.push(
            makeStep(
                `Complete: minimum initial HP = ${answer}`,
                `Following the highlighted path ensures the knight never drops to 0 HP or below.`,
                baseSnap({
                    bestPath,
                    done: true,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    formulaText: `calculateMinimumHP(dungeon) = dp[0][0] = ${answer}`,
                    formulaColor: PALETTE.emerald,
                })
            )
        );

        Object.assign(steps.at(-1), { result: answer, computationComplete: true, playbackTruncated });
        return steps;
    },
};
