/**
 * Interactive obsidian atelier SVG visualization for LeetCode #329:
 * Longest Increasing Path in a Matrix (DFS + Memoization on implicit DAG).
 * Grounded strictly in `0/329. Longest Increasing Path in a Matrix.md`.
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
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const DIRS = [1, 0, -1, 0, 1];

function parseMatrix(text) {
    const raw = String(text ?? "").trim();
    if (!raw) throw new Error("matrix must not be empty.");
    const rowStrs = raw.split(";").map((s) => s.trim()).filter((s) => s.length > 0);
    if (rowStrs.length === 0 || rowStrs.length > 5) {
        throw new Error("matrix must have between 1 and 5 rows.");
    }
    const grid = rowStrs.map((rs) => {
        const vals = rs.split(",").map((s) => s.trim()).filter((s) => s.length > 0);
        if (vals.length === 0) throw new Error("Empty row found in matrix.");
        const nums = vals.map((v) => Number(v));
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All matrix entries must be integers.");
        }
        return nums;
    });
    const cols = grid[0].length;
    if (cols > 5) throw new Error("matrix must have at most 5 columns.");
    if (!grid.every((r) => r.length === cols)) {
        throw new Error("All rows in matrix must have the same number of columns.");
    }
    return grid;
}

function renderMatrixSvg(snap) {
    const { matrix, memo, activeCell, stack, edgeFrom, edgeTo, edgeStatus, memoHitCell, bestPath, maxLen, badgeText, badgeTone, badgeIcon, actionText, actionColor, isDone } = snap;
    const m = matrix.length;
    const n = matrix[0].length;

    const topY = 60;
    const cellSize = Math.min(68, Math.floor(296 / Math.max(m, n)), Math.floor(330 / n));
    const cellGap = 8;
    const gridW = n * cellSize + (n - 1) * cellGap;
    const gridH = m * cellSize + (m - 1) * cellGap;
    const topH = Math.max(216, gridH + 74);

    const footY = topY + topH + 16;
    const footH = 82;
    const totalH = footY + footH + 22;

    const svg = createAtelierCanvas(920, totalH, `Longest Increasing Path: ${badgeText}`);
    drawAtelierHeader(svg, {
        title: "329. Longest Increasing Path",
        subtitle: `|  ${m}x${n} matrix  |  DFS + memoization (implicit DAG)`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Left Card: matrix values & DFS arrows
    const leftX = 32;
    const cardW = 416;
    drawCard(svg, leftX, topY, cardW, topH, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: leftX + 20, y: topY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "matrix[r][c]"));
    svg.appendChild(svgEl("text", { x: leftX + cardW - 20, y: topY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "strictly increasing edges"));

    const mStartX = leftX + (cardW - gridW) / 2;
    const mStartY = topY + 46 + (topH - 60 - gridH) / 2;
    const mCenter = (r, c) => [mStartX + c * (cellSize + cellGap) + cellSize / 2, mStartY + r * (cellSize + cellGap) + cellSize / 2];

    // Right Card: memo table
    const rightX = 472;
    drawCard(svg, rightX, topY, cardW, topH, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: rightX + 20, y: topY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "memo[r][c]"));
    svg.appendChild(svgEl("text", { x: rightX + cardW - 20, y: topY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "longest path from cell"));

    const dStartX = rightX + (cardW - gridW) / 2;
    const dStartY = mStartY;

    const stackSet = new Set((stack || []).map(([r, c]) => `${r},${c}`));
    const bestSet = new Set((bestPath || []).map(([r, c]) => `${r},${c}`));

    for (let r = 0; r < m; r += 1) {
        for (let c = 0; c < n; c += 1) {
            const key = `${r},${c}`;
            const isActive = activeCell && activeCell[0] === r && activeCell[1] === c;
            const isHit = memoHitCell && memoHitCell[0] === r && memoHitCell[1] === c;
            const onStack = stackSet.has(key);
            const onBest = isDone && bestSet.has(key);
            const mx = mStartX + c * (cellSize + cellGap);
            const my = mStartY + r * (cellSize + cellGap);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.3;
            if (onBest) {
                fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 2.2;
            } else if (isHit) {
                fill = PALETTE.tealBg; border = PALETTE.tealBright; fg = PALETTE.tealBright; bw = 2.1;
            } else if (isActive) {
                fill = PALETTE.brassBg; border = PALETTE.brassBright; fg = PALETTE.brassBright; bw = 2.2;
            } else if (onStack) {
                fill = PALETTE.indigoBg; border = PALETTE.indigo; fg = PALETTE.indigo; bw = 1.7;
            }
            svg.appendChild(svgEl("rect", { x: mx, y: my, width: cellSize, height: cellSize, rx: 9, fill, stroke: border, "stroke-width": bw }));
            svg.appendChild(
                svgEl("text", { x: mx + cellSize / 2, y: my + cellSize / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(matrix[r][c]), cellSize - 10, 18, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(matrix[r][c]))
            );

            // Mirror cell in memo table
            const dx = dStartX + c * (cellSize + cellGap);
            const mv = memo[r][c];
            let dfill = mv > 0 ? PALETTE.indigoBg : PALETTE.cardInner;
            let dborder = mv > 0 ? PALETTE.indigo : PALETTE.border;
            let dfg = mv > 0 ? PALETTE.text : PALETTE.textSubtle;
            let dbw = 1.3;
            if (isDone && mv === maxLen && maxLen > 0) {
                dfill = PALETTE.emeraldBg; dborder = PALETTE.emerald; dfg = PALETTE.emerald; dbw = 2.2;
            } else if (isHit) {
                dfill = PALETTE.tealBg; dborder = PALETTE.tealBright; dfg = PALETTE.tealBright; dbw = 2.1;
            } else if (isActive) {
                dfill = PALETTE.brassBg; dborder = PALETTE.brassBright; dfg = PALETTE.brassBright; dbw = 2.0;
            }
            svg.appendChild(svgEl("rect", { x: dx, y: my, width: cellSize, height: cellSize, rx: 9, fill: dfill, stroke: dborder, "stroke-width": dbw }));
            svg.appendChild(
                svgEl("text", { x: dx + cellSize / 2, y: my + cellSize / 2, fill: dfg, "font-family": FONT_MONO, "font-size": 17, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, mv > 0 ? String(mv) : "0")
            );
        }
    }

    // Active DFS edge arrow
    if (edgeFrom && edgeTo && !isDone) {
        const p0 = mCenter(edgeFrom[0], edgeFrom[1]);
        const p1 = mCenter(edgeTo[0], edgeTo[1]);
        const color = edgeStatus === "ok" ? PALETTE.emerald : PALETTE.crimsonBright;
        drawArrowSegment(svg, p0, p1, color, { width: 2.6, headLen: 8.5, headHalfW: 4.8 });
    }

    // Global best increasing path arrows when complete
    if (isDone && bestPath && bestPath.length > 1) {
        for (let k = 0; k < bestPath.length - 1; k += 1) {
            const p0 = mCenter(bestPath[k][0], bestPath[k][1]);
            const p1 = mCenter(bestPath[k + 1][0], bestPath[k + 1][1]);
            drawArrowSegment(svg, p0, p1, PALETTE.emerald, { width: 2.8, headLen: 9, headHalfW: 4.8 });
        }
    }

    // Footer card: DFS stack + action + maxLen
    drawCard(svg, 32, footY, 856, footH, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    const stackLabel = stack && stack.length > 0
        ? `DFS stack: ${stack.slice(-6).map(([r, c]) => `(${r},${c})=${matrix[r][c]}`).join(" → ")}`
        : isDone && bestPath
          ? `Longest path: ${bestPath.map(([r, c]) => matrix[r][c]).join(" → ")}`
          : "DFS stack: empty";
    svg.appendChild(svgEl("text", { x: 52, y: footY + 26, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(stackLabel, 630, 11.5, 9, true), "dominant-baseline": "central" }, stackLabel));
    svg.appendChild(svgEl("text", { x: 52, y: footY + 54, fill: actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 630, 12, 9.2, true), "font-weight": 600, "dominant-baseline": "central" }, actionText));
    drawPill(svg, 868 - 76, footY + footH / 2, 138, 32, `maxLen = ${maxLen}`, {
        fill: isDone ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: isDone ? PALETTE.emerald : PALETTE.brass,
        fg: isDone ? PALETTE.emerald : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 12.5,
        fontWeight: 700,
        icon: isDone ? "check" : null,
    });

    return svg;
}

function reconstructBestPath(matrix, memo) {
    const m = matrix.length;
    const n = matrix[0].length;
    let bestLen = 0;
    let bestR = 0;
    let bestC = 0;
    for (let r = 0; r < m; r += 1) {
        for (let c = 0; c < n; c += 1) {
            if (memo[r][c] > bestLen) {
                bestLen = memo[r][c];
                bestR = r;
                bestC = c;
            }
        }
    }
    const path = [[bestR, bestC]];
    let r = bestR;
    let c = bestC;
    while (memo[r][c] > 1) {
        let moved = false;
        for (let k = 0; k < 4; k += 1) {
            const nr = r + DIRS[k];
            const nc = c + DIRS[k + 1];
            if (nr >= 0 && nr < m && nc >= 0 && nc < n && matrix[r][c] < matrix[nr][nc] && memo[nr][nc] === memo[r][c] - 1) {
                path.push([nr, nc]);
                r = nr;
                c = nc;
                moved = true;
                break;
            }
        }
        if (!moved) break;
    }
    return path;
}

function cloneMemo(memo) {
    return memo.map((row) => row.slice());
}

export default {
    id: 329,
    title: "329. Longest Increasing Path in a Matrix",
    subtitle: "Runs DFS with `memo[row][col]` caching across strictly increasing orthogonal moves (`dirs = {1, 0, -1, 0, 1}`).",
    stageOnly: true,
    presets: [
        { name: "Example 1 (3×3)", input: { matrix: "9,9,4; 6,6,8; 2,1,1" } },
        { name: "Example 2 (3×3)", input: { matrix: "3,4,5; 3,2,6; 2,2,1" } },
        { name: "Snake 2×3", input: { matrix: "1,2,3; 6,5,4" } },
        { name: "All Equal (2×2)", input: { matrix: "7,7; 7,7" } },
    ],
    fields: [
        { key: "matrix", label: "matrix (semicolon-separated rows)", type: "text", placeholder: "9,9,4; 6,6,8; 2,1,1" },
    ],
    code: [
        "int dirs[5] = {1, 0, -1, 0, 1};",
        "int dfs(vector<vector<int>>& matrix, int row, int col, vector<vector<int>>& memo) {",
        "    if (memo[row][col]) return memo[row][col];",
        "    int bestNext = 0;",
        "    for (int k = 0; k < 4; ++k) {",
        "        int nextRow = row + dirs[k], nextCol = col + dirs[k + 1];",
        "        if (0 <= nextRow && nextRow < m && 0 <= nextCol && nextCol < n",
        "            && matrix[row][col] < matrix[nextRow][nextCol])",
        "            bestNext = max(bestNext, dfs(matrix, nextRow, nextCol, memo));",
        "    }",
        "    return memo[row][col] = bestNext + 1;",
        "}",
    ],
    randomInput() {
        const rows = 2 + Math.floor(Math.random() * 2);
        const cols = 2 + Math.floor(Math.random() * 2);
        const grid = Array.from({ length: rows }, () =>
            Array.from({ length: cols }, () => 1 + Math.floor(Math.random() * 9))
        );
        return { matrix: grid.map((r) => r.join(",")).join("; ") };
    },
    trace(input) {
        const matrix = parseMatrix(input?.matrix);
        const m = matrix.length;
        const n = matrix[0].length;
        const memo = Array.from({ length: m }, () => new Array(n).fill(0));
        const stack = [];
        const steps = [];
        let truncated = false;
        let maxLen = 0;

        steps.push({
            title: `Initialize ${m}x${n} memo table`,
            note: "Because edges move only to strictly larger values, no cycles exist and every cell is solved once.",
            views: [{ type: "custom", frameless: true, render(h) { h.appendChild(renderMatrixSvg({
                matrix, memo: cloneMemo(memo), activeCell: null, stack: [],
                edgeFrom: null, edgeTo: null, edgeStatus: null, memoHitCell: null, bestPath: null,
                maxLen: 0, badgeText: "INITIAL", badgeTone: "neutral", badgeIcon: null,
                actionText: "Outer loop iterates every cell (row, col)", actionColor: PALETTE.textMuted, isDone: false,
            })); } }],
        });

        function dfs(row, col) {
            if (memo[row][col]) {
                if (steps.length < 165) {
                    steps.push({
                        title: `Memo hit at (${row},${col}) -> ${memo[row][col]}`,
                        note: `Return cached \`memo[${row}][${col}] = ${memo[row][col]}\` without re-exploring neighbors.`,
                        views: [{ type: "custom", frameless: true, render(h) { h.appendChild(renderMatrixSvg({
                            matrix, memo: cloneMemo(memo), activeCell: [row, col], stack: stack.slice(),
                            edgeFrom: null, edgeTo: null, edgeStatus: null, memoHitCell: [row, col], bestPath: null,
                            maxLen, badgeText: "MEMO HIT", badgeTone: "teal", badgeIcon: "check",
                            actionText: `return memo[${row}][${col}] = ${memo[row][col]}`, actionColor: PALETTE.tealBright, isDone: false,
                        })); } }],
                    });
                } else {
                    truncated = true;
                }
                return memo[row][col];
            }

            stack.push([row, col]);
            let bestNext = 0;

            for (let k = 0; k < 4; k += 1) {
                const nr = row + DIRS[k];
                const nc = col + DIRS[k + 1];
                if (nr >= 0 && nr < m && nc >= 0 && nc < n && matrix[row][col] < matrix[nr][nc]) {
                    if (steps.length < 165) {
                        steps.push({
                            title: `Explore (${row},${col})=${matrix[row][col]} -> (${nr},${nc})=${matrix[nr][nc]}`,
                            note: `Strictly increasing edge (${matrix[row][col]} < ${matrix[nr][nc]}); recurse into (${nr},${nc}).`,
                            views: [{ type: "custom", frameless: true, render(h) { h.appendChild(renderMatrixSvg({
                                matrix, memo: cloneMemo(memo), activeCell: [row, col], stack: stack.slice(),
                                edgeFrom: [row, col], edgeTo: [nr, nc], edgeStatus: "ok", memoHitCell: null, bestPath: null,
                                maxLen, badgeText: "DFS STEP", badgeTone: "brass", badgeIcon: "right",
                                actionText: `${matrix[row][col]} < ${matrix[nr][nc]}  ->  dfs(${nr}, ${nc})`, actionColor: PALETTE.brassBright, isDone: false,
                            })); } }],
                        });
                    } else {
                        truncated = true;
                    }
                    const childLen = dfs(nr, nc);
                    if (childLen > bestNext) bestNext = childLen;
                }
            }

            memo[row][col] = bestNext + 1;
            stack.pop();
            if (steps.length < 165) {
                steps.push({
                    title: `Store memo[${row}][${col}] = ${memo[row][col]}`,
                    note: `bestNext = ${bestNext}, so longest increasing path starting at (${row},${col}) is ${memo[row][col]}.`,
                    views: [{ type: "custom", frameless: true, render(h) { h.appendChild(renderMatrixSvg({
                        matrix, memo: cloneMemo(memo), activeCell: [row, col], stack: stack.slice(),
                        edgeFrom: null, edgeTo: null, edgeStatus: null, memoHitCell: null, bestPath: null,
                        maxLen: Math.max(maxLen, memo[row][col]), badgeText: "MEMOIZED", badgeTone: "indigo", badgeIcon: null,
                        actionText: `memo[${row}][${col}] = bestNext(${bestNext}) + 1 = ${memo[row][col]}`, actionColor: PALETTE.indigo, isDone: false,
                    })); } }],
                });
            } else {
                truncated = true;
            }
            return memo[row][col];
        }

        for (let r = 0; r < m; r += 1) {
            for (let c = 0; c < n; c += 1) {
                const len = dfs(r, c);
                if (len > maxLen) maxLen = len;
            }
        }

        const bestPath = reconstructBestPath(matrix, memo);
        steps.push({
            title: `Complete: longest increasing path = ${maxLen}`,
            note: `Optimal path values: ${bestPath.map(([r, c]) => matrix[r][c]).join(" -> ")}.`,
            views: [{ type: "custom", frameless: true, render(h) { h.appendChild(renderMatrixSvg({
                matrix, memo: cloneMemo(memo), activeCell: null, stack: [],
                edgeFrom: null, edgeTo: null, edgeStatus: null, memoHitCell: null, bestPath,
                maxLen, badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                actionText: `return maxLen = ${maxLen}`, actionColor: PALETTE.emerald, isDone: true,
            })); } }],
        });

        Object.assign(steps[steps.length - 1], { result: maxLen, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
