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

                paint(state, { svg, label, pill, arc });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ dp, r, c, height, update, done, details, grid, route }, { svg, label, pill, arc }) {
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
            const tone = focus ? done ? "emerald" : "brass" : route.includes(i * cols + j) ? "emerald" : source ? "teal" : i && j && v !== Infinity ? "indigo" : "neutral";
            const ink = TONES[tone];
            drawCard(svg, x(j) - dx / 2 + 7, y(i) - dy / 2 + 7, dx - 14, dy - 14, ink.border, 1.3, ink.fill, 5);
            if (i && j) label(x(j), y(i) - 9, "+" + grid[i - 1][j - 1], dx - 18, P.textMuted, 11);
            label(x(j), y(i) + (i && j ? 8 : 0), v === Infinity ? "∞" : v, dx - 18, ink.fg, 16);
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

function parseCostGrid(raw) {
    const text = String(raw ?? "").trim();
    if (!text) {
        throw new Error("grid cannot be empty. Use semicolon-separated rows like 1,3,1;1,5,1;4,2,1.");
    }
    const rowStrings = text.split(";").map((s) => s.trim()).filter(Boolean);
    if (rowStrings.length < 1 || rowStrings.length > 8) {
        throw new Error("grid must have between 1 and 8 rows.");
    }
    const grid = rowStrings.map((rowStr, ri) => {
        const tokens = rowStr.split(",").map((s) => s.trim());
        if (tokens.length < 1 || tokens.length > 8) {
            throw new Error(`Row ${ri} must have between 1 and 8 columns.`);
        }
        return tokens.map((tok) => {
            const num = Number(tok);
            if (tok === "" || !Number.isInteger(num) || num < 0) {
                throw new Error(`Invalid cost "${tok}" in row ${ri}. Use non-negative integers.`);
            }
            return num;
        });
    });
    const cols = grid[0].length;
    if (!grid.every((r) => r.length === cols)) {
        throw new Error("All rows in grid must have the same number of columns.");
    }
    return grid;
}

export default {
    stageOnly: true,
    id: 64,
    title: "64. Minimum Path Sum — Padded DP Table",
    subtitle:
        "Pads `dp` with `∞` sentinels, seeds `dp[0][1] = dp[1][0] = 0`, and computes `dp[i][j] = min(dp[i - 1][j], dp[i][j - 1]) + grid[i - 1][j - 1]`.",
    presets: [
        { name: "Example 1 (3×3)", input: { grid: "1,3,1;1,5,1;4,2,1" } },
        { name: "Example 2 (2×3)", input: { grid: "1,2,3;4,5,6" } },
        { name: "Single Cell", input: { grid: "5" } },
        { name: "Detour Cheaper", input: { grid: "1,9,1;1,9,1;1,1,1" } },
    ],
    fields: [
        {
            key: "grid",
            label: "grid (rows separated by ';', non-negative ints)",
            type: "text",
            placeholder: "1,3,1;1,5,1;4,2,1",
        },
    ],
    code: [
        "int minPathSum(vector<vector<int>>& grid) {",
        "    int m = grid.size();",
        "    int n = grid[0].size();",
        "    vector<vector<int>> dp(m + 1, vector<int>(n + 1, INT_MAX));",
        "    dp[0][1] = 0;",
        "    dp[1][0] = 0;",
        "    for (int i = 1; i <= m; ++i)",
        "        for (int j = 1; j <= n; ++j)",
        "            dp[i][j] = min(dp[i - 1][j], dp[i][j - 1]) + grid[i - 1][j - 1];",
        "    return dp[m][n];",
        "}",
    ],
    trace(input) {
        const grid = parseCostGrid(input?.grid);
        const m = grid.length;
        const n = grid[0].length;
        const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(Infinity));
        const steps = [], route = [];
        dp[0][1] = dp[1][0] = 0;
        function emit(r, c, title, note, badge) {
            const up = dp[r - 1][c], left = dp[r][c - 1], cost = grid[r - 1][c - 1];
            const details = [["above", up === Infinity ? "∞" : up, "teal"], ["left", left === Infinity ? "∞" : left, "indigo"],
                ["cell cost", cost, "brass"], ["minimum sum", dp[r][c] === Infinity ? "∞" : dp[r][c], "emerald"]];
            steps.push(snapshot(dp, r, c, title, note, badge, details, { grid, route: [...route] }, { up, left, cost, sum: dp[r][c] }));
        }
        emit(1, 1, "Pad the table with infinity", "Seed two zeros beside the origin. Each tile shows its cost above its running minimum.", "START");
        for (let i = 1; i <= m; ++i) {
            for (let j = 1; j <= n; ++j) {
                const best = Math.min(dp[i - 1][j], dp[i][j - 1]), cost = grid[i - 1][j - 1];
                dp[i][j] = best + cost;
                emit(i, j, `${best} + ${cost} = ${dp[i][j]}`, "Choose the smaller incoming sum and add the cost of entering this cell.", "UPDATE");
            }
        }
        // Trace one optimal route on the completed table for the final illustration.
        for (let i = m, j = n; i && j;) {
            route.push(i * (n + 1) + j);
            if (j === 1 || (i > 1 && dp[i - 1][j] <= dp[i][j - 1])) --i;
            else --j;
        }
        emit(m, n, `Return ${dp[m][n]}`, "Green shows one minimum-cost path. Ties favor the upper predecessor.", "RETURN");
        Object.assign(steps.at(-1), { result: dp[m][n], computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
