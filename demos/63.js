import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    drawArrowhead, createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = state.height;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => `${k} = ${v}`)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const font = fitFontSize(str, width, size, 10);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(str.length * font * 0.64 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, str));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 19) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.3, ink.fill, 6);
                    label(x, y, value, w - 6, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function arc(x, y, end, bottom, bend, color = P.brassBright) {
                    const mid = [(x + end) / 2, (y + bottom) / 2 + bend];
                    svg.appendChild(svgEl("path", {
                        d: `M ${x} ${y} Q ${mid.join(" ")} ${end} ${bottom}`,
                        stroke: color, "stroke-width": 2, fill: "none",
                    }));
                    drawArrowhead(svg, mid, [end, bottom], color, 7, 4);
                }

                paint(state, { svg, label, tile, pill, arc });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ dp, r, c, height, update, done, details, obstacleGrid, pad, stack }, { svg, label, tile, pill, arc }) {
    const h = height - 164;
    const rows = dp.length, cols = dp[0].length;
    const dx = Math.min(104, 548 / cols), dy = Math.min(81, 470 / rows);
    const x = j => 339 + (j - (cols - 1) / 2) * dx;
    const y = i => 70 + h / 2 + (i - (rows - 1) / 2) * dy;
    drawCard(svg, 32, 58, 605, h);
    for (let j = 0; j < cols; ++j) label(x(j), y(0) - dy / 2 - 9, j, 34, P.textMuted, 12);
    dp.forEach((row, i) => {
        label(x(0) - dx / 2 - 12, y(i), i, 24, P.textMuted, 12);
        row.forEach((v, j) => {
            const focus = r === i && c === j;
            const source = update && ((i === r - 1 && j === c) || (j === c - 1 && i === r));
            const blocked = obstacleGrid[i - pad]?.[j - pad] === 1;
            const tone = blocked ? "crimson" : focus ? done ? "emerald" : "brass" : source ? "teal" : stack.includes(i * cols + j) ? "indigo" : v ? "emerald" : "neutral";
            tile(x(j), y(i), dx - 14, dy - 14, blocked ? "×" : v, tone, 17);
        });
    });
    if (update && r > 0) arc(x(c), y(r) - dy / 2 - 6, x(c), y(r) - dy / 2 + 6, 0, P.tealBright);
    if (update && c > 0) arc(x(c) - dx / 2 - 6, y(r), x(c) - dx / 2 + 6, y(r), 0, P.tealBright);
    const stride = (h + 9) / details.length;
    details.forEach(([name, value, tone], i) => {
        const top = 58 + stride * i, mid = top + (stride - 9) / 2;
        drawCard(svg, 651, top, 237, stride - 9);
        pill(769, mid - 17, 185, name, tone);
        label(769, mid + 16, value, 211, TONES[tone].fg, 19);
    });
}

function snapshot(dp, r, c, title, note, badge, details, extra, vars) {
    const height = 164 + Math.max(94 * details.length, Math.min(470, dp.length * 81) + 46);
    const done = badge === "RETURN";
    const state = { height, dp: dp.map(row => [...row]), r, c, done, update: badge === "UPDATE", details, ...extra };
    return frame(title, note, { r, c, ...vars }, state, badge, done ? "emerald" : badge === "BLOCK" ? "crimson" : "brass");
}

function recorder(dp, obstacleGrid, pad, steps) {
    let playbackTruncated = false;
    return function emit(r, c, title, note, badge, value, stack = [], calls = 0) {
        if (steps.length >= MAX_TRACE_STEPS && badge !== "RETURN") {
            playbackTruncated = true;
            return;
        }
        const read = (i, j) => obstacleGrid[i - pad]?.[j - pad] ? 0 : dp[i]?.[j] ?? 0;
        const up = read(r - 1, c), left = read(r, c - 1);
        const details = [[pad ? "table cell" : "DFS depth", pad ? `(${r}, ${c})` : stack.length, "indigo"],
            ["above + left", badge === "UPDATE" ? `${up} + ${left}` : "–", "teal"], ["paths", value, "brass"]];
        const extra = { obstacleGrid, pad, stack: [...stack] };
        steps.push(snapshot(dp, r, c, title, note, badge, details, extra, { up, left, paths: value, calls, depth: stack.length }));
        if (badge === "RETURN") Object.assign(steps.at(-1), { result: value, computationComplete: true, playbackTruncated });
    };
}

const MAX_TRACE_STEPS = 120;

function parseObstacleGrid(raw) {
    const text = String(raw ?? "").trim();
    if (!text) {
        throw new Error("grid cannot be empty. Use semicolon-separated rows like 0,0,0;0,1,0;0,0,0.");
    }
    const rowStrings = text.split(";").map((s) => s.trim()).filter(Boolean);
    if (rowStrings.length < 1 || rowStrings.length > 8) {
        throw new Error("grid must have between 1 and 8 rows.");
    }
    const grid = rowStrings.map((rowStr, ri) => {
        const vals = rowStr.split(",").map((s) => s.trim());
        if (vals.length < 1 || vals.length > 8) {
            throw new Error(`Row ${ri} must have between 1 and 8 columns.`);
        }
        return vals.map((token) => {
            if (token !== "0" && token !== "1") {
                throw new Error(`Invalid cell "${token}" in row ${ri}. Only 0 and 1 are allowed.`);
            }
            return Number(token);
        });
    });
    const cols = grid[0].length;
    if (!grid.every((r) => r.length === cols)) {
        throw new Error("All rows in grid must have the same number of columns.");
    }
    return grid;
}

const approach1 = {
    stageOnly: true,
    name: "Approach 1: Top-Down DFS + Memoization",
    subtitle:
        "Recurses from `(m - 1, n - 1)` upward and left with `dp[0][0] = 1`, caching positive counts in `dp` (zero-path cells are not cached separately).",
    code: [
        "int dfs(vector<vector<int>>& obstacleGrid, int i, int j, vector<vector<int>>& dp) {",
        "    if (i < 0 || j < 0 || obstacleGrid[i][j])",
        "        return 0;",
        "    if (dp[i][j])",
        "        return dp[i][j];",
        "    return dp[i][j] = dfs(obstacleGrid, i - 1, j, dp) + dfs(obstacleGrid, i, j - 1, dp);",
        "}",
        "int uniquePathsWithObstacles(vector<vector<int>>& obstacleGrid) {",
        "    int m = obstacleGrid.size(), n = obstacleGrid[0].size();",
        "    vector<vector<int>> dp(m, vector<int>(n));",
        "    dp[0][0] = 1;",
        "    return dfs(obstacleGrid, m - 1, n - 1, dp);",
        "}",
    ],
    trace(input) {
        const obstacleGrid = parseObstacleGrid(input?.grid);
        const m = obstacleGrid.length;
        const n = obstacleGrid[0].length;
        const dp = Array.from({ length: m }, () => Array(n).fill(0));
        const steps = [], stack = [];
        const emit = recorder(dp, obstacleGrid, 0, steps);
        dp[0][0] = 1;
        let calls = 0;
        emit(0, 0, "Seed the origin", "A red cross blocks entry even if the origin was seeded. Blue marks pending calls.", "START", obstacleGrid[0][0] ? 0 : 1);
        function dfs(i, j) {
            ++calls;
            if (i < 0 || j < 0 || obstacleGrid[i][j]) {
                emit(i, j, `dfs(${i}, ${j}) returns zero`, "A border or an obstacle stops this branch.", "BLOCK", 0, stack, calls);
                return 0;
            }
            if (dp[i][j]) {
                emit(i, j, `Reuse ${dp[i][j]} at (${i}, ${j})`, "A nonzero memo entry ends this call immediately.", "MEMO", dp[i][j], stack, calls);
                return dp[i][j];
            }
            stack.push(i * n + j);
            emit(i, j, `Explore (${i}, ${j})`, "Zero is not a cache hit. Visit the cell above and then the cell to the left.", "DESCEND", "?", stack, calls);
            const up = dfs(i - 1, j), left = dfs(i, j - 1);
            dp[i][j] = up + left;
            emit(i, j, `Store ${up} + ${left} = ${dp[i][j]}`, "Return this sum to the waiting caller.", "UPDATE", dp[i][j], stack, calls);
            stack.pop();
            return dp[i][j];
        }
        const result = dfs(m - 1, n - 1);
        emit(m - 1, n - 1, `Return ${result}`, `Completed ${calls} calls.` +
            (steps.length >= MAX_TRACE_STEPS ? " Playback shows the first 120 frames and the final table." : " The destination call has returned."), "RETURN", result, stack, calls);
        return steps;
    },
};

const approach2 = {
    stageOnly: true,
    name: "Approach 2: Bottom-Up DP (Padded Table)",
    subtitle:
        "Uses an `(m + 1) × (n + 1)` zero-padded `dp` table seeded with `dp[1][1] = 1` and updates open cells with `+=` in $O(m \\cdot n)$ time.",
    code: [
        "int uniquePathsWithObstacles(vector<vector<int>>& obstacleGrid) {",
        "    int m = obstacleGrid.size(), n = obstacleGrid[0].size();",
        "    vector<vector<int>> dp(m + 1, vector<int>(n + 1));",
        "    if (obstacleGrid[0][0] || obstacleGrid[m - 1][n - 1])",
        "        return 0;",
        "    dp[1][1] = 1;",
        "    for (int i = 0; i < m; ++i)",
        "        for (int j = 0; j < n; ++j)",
        "            if (obstacleGrid[i][j] == 0) {",
        "                long long paths = (long long)dp[i + 1][j + 1] + dp[i][j + 1] + dp[i + 1][j];",
        "                dp[i + 1][j + 1] = min<long long>(paths, INT_MAX);",
        "            }",
        "    return dp[m][n];",
        "}",
    ],
    trace(input) {
        const obstacleGrid = parseObstacleGrid(input?.grid);
        const m = obstacleGrid.length;
        const n = obstacleGrid[0].length;
        const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
        const steps = [];
        const emit = recorder(dp, obstacleGrid, 1, steps);
        if (obstacleGrid[0][0] || obstacleGrid[m - 1][n - 1]) {
            emit(m, n, "Return zero", "The start or destination is blocked. No path can connect the endpoints.", "RETURN", 0);
            return steps;
        }
        dp[1][1] = 1;
        emit(1, 1, "Seed the padded origin", "Row zero and column zero stay empty. Red crosses mark obstacles.", "START", 1);
        for (let i = 0; i < m; ++i) {
            for (let j = 0; j < n; ++j) {
                if (obstacleGrid[i][j]) {
                    emit(i + 1, j + 1, `Skip obstacle (${i}, ${j})`, "Leave this table entry at zero.", "BLOCK", 0);
                    continue;
                }
                const prev = dp[i + 1][j + 1], up = dp[i][j + 1], left = dp[i + 1][j];
                const paths = Math.min(prev + up + left, 2147483647);
                dp[i + 1][j + 1] = paths;
                emit(i + 1, j + 1, `Store ${prev} + ${up} + ${left} = ${paths}`, "Keep the origin seed and add both incoming counts, capped at INT_MAX.", "UPDATE", paths);
            }
        }
        emit(m, n, `Return ${dp[m][n]}`, "The lower right entry counts all routes around the obstacles.", "RETURN", dp[m][n]);
        return steps;
    },
};

export default {
    stageOnly: true,
    id: 63,
    title: "63. Unique Paths II",
    presets: [
        { name: "Example 1 (3×3)", input: { grid: "0,0,0;0,1,0;0,0,0" } },
        { name: "Example 2 (2×2)", input: { grid: "0,1;0,0" } },
        { name: "Blocked Start", input: { grid: "1,0;0,0" } },
        { name: "Blocked End", input: { grid: "0,0;0,1" } },
        { name: "Dead-End Pocket", input: { grid: "0,0,0,0;0,1,1,0;0,0,1,0" } },
    ],
    fields: [
        {
            key: "grid",
            label: "obstacleGrid (rows separated by ';', 0 or 1)",
            type: "text",
            placeholder: "0,0,0;0,1,0;0,0,0",
        },
    ],
    approaches: [approach1, approach2],
};
