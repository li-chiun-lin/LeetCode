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

function paint({ dp, r, c, height, update, done, details }, { svg, label, tile, pill, arc }) {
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
            const tone = focus ? done ? "emerald" : "brass" : source ? "teal" : !i || !j ? "indigo" : done || i < r || i === r && j < c ? "teal" : "neutral";
            tile(x(j), y(i), dx - 14, dy - 14, v, tone, 17);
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

export default {
    stageOnly: true,
    id: 62,
    title: "62. Unique Paths — 2D Dynamic Programming Table",
    subtitle:
        "Seeds row `0` and column `0` with `1`, then fills `dp[i][j] = dp[i - 1][j] + dp[i][j - 1]` in $O(m \\cdot n)$ time and space.",
    presets: [
        { name: "Example 1 (3×7)", input: { m: 3, n: 7 } },
        { name: "Example 2 (3×2)", input: { m: 3, n: 2 } },
        { name: "Square (4×4)", input: { m: 4, n: 4 } },
        { name: "Single Row (1×5)", input: { m: 1, n: 5 } },
    ],
    fields: [
        { key: "m", label: "m (rows, 1 to 10)", type: "number", min: 1, max: 10, placeholder: "3" },
        { key: "n", label: "n (cols, 1 to 10)", type: "number", min: 1, max: 10, placeholder: "7" },
    ],
    code: [
        "int uniquePaths(int m, int n) {",
        "    vector<vector<int>> dp(m, vector<int>(n, 1));",
        "    for (int i = 1; i < m; ++i)",
        "        for (int j = 1; j < n; ++j)",
        "            dp[i][j] = dp[i - 1][j] + dp[i][j - 1];",
        "    return dp[m - 1][n - 1];",
        "}",
    ],
    trace(input) {
        const m = input?.m;
        const n = input?.n;

        if (!Number.isInteger(m) || m < 1 || m > 10) {
            throw new Error("m must be an integer between 1 and 10.");
        }
        if (!Number.isInteger(n) || n < 1 || n > 10) {
            throw new Error("n must be an integer between 1 and 10.");
        }
        const dp = Array.from({ length: m }, () => Array(n).fill(1));
        const steps = [];
        function emit(r, c, title, note, badge) {
            const up = dp[r - 1]?.[c] ?? 0, left = dp[r][c - 1] ?? 0;
            const details = [["above", up, "teal"], ["left", left, "indigo"], ["paths here", dp[r][c], "brass"]];
            steps.push(snapshot(dp, r, c, title, note, badge, details, {}, { up, left, paths: dp[r][c] }));
        }
        emit(0, 0, "Initialize the table to one", "Only one route reaches each blue border cell. Interior values will be replaced.", "START");
        for (let i = 1; i < m; ++i) {
            for (let j = 1; j < n; ++j) {
                dp[i][j] = dp[i - 1][j] + dp[i][j - 1];
                emit(i, j, `dp[${i}][${j}] = ${dp[i - 1][j]} + ${dp[i][j - 1]} = ${dp[i][j]}`,
                    "A path enters from above or from the left. Add these disjoint counts.", "UPDATE");
            }
        }
        emit(m - 1, n - 1, `Return ${dp[m - 1][n - 1]}`, "The destination holds the total number of routes from the upper left.", "RETURN");
        Object.assign(steps.at(-1), { result: dp[m - 1][n - 1], computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
