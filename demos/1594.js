import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1594. Maximum Non Negative Product in a Matrix";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        const bands = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 120 : 168, space = width - left - 26;
                let top = 78;
                const layout = bands.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["–"];
                    const size = Math.max(34, ...cells.map(v => String(v).length * 10 + 20));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 58);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, colors, cols, y } of layout) {
                    pill((left + 20) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, v, colors[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function matrix(raw) {
    const rows = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!Array.isArray(rows) || !rows.length || !rows.every(row => Array.isArray(row) &&
        row.length && row.length === rows[0].length && row.every(Number.isSafeInteger)))
        throw Error("Enter a rectangular JSON array of integers.");
    return rows.map(row => row.slice());
}

function trace({ grid: raw }) {
    const grid = matrix(raw), m = grid.length, n = grid[0].length;
    if (m > 15 || n > 15) throw Error("Use a grid up to 15 by 15.");
    const show = playback(), dp = grid.map(row => row.map(() => null));
    function rows(i, j, candidates = []) {
        const [lo, hi] = dp[i][j];
        return [
            ...grid.map((row, r) => ["Row " + r, row, row.map((_, c) =>
                r === i && c === j ? "brass" : (r === i - 1 && c === j) || (r === i && c === j - 1)
                    ? "indigo" : dp[r][c] ? "teal" : "neutral")]),
            ["Products", candidates.map(String)],
            ["Minimum", [String(lo)], ["indigo"]],
            ["Maximum", [String(hi)], ["emerald"]]
        ];
    }
    function fill(i, j) {
        const value = BigInt(grid[i][j]), products = [];
        if (!i && !j) products.push(value);
        if (i) for (const x of dp[i - 1][j]) products.push(x * value);
        if (j) for (const x of dp[i][j - 1]) products.push(x * value);
        dp[i][j] = [products.reduce((a, b) => a < b ? a : b), products.reduce((a, b) => a > b ? a : b)];
        show("CELL " + i + "," + j, !i && !j ? "Seed both bounds with the first value." :
            "Multiply incoming bounds by " + value + ".", rows(i, j, products));
    }
    fill(0, 0);
    for (let j = 1; j < n; j++) fill(0, j);
    for (let i = 1; i < m; i++) fill(i, 0);
    for (let i = 1; i < m; i++)
        for (let j = 1; j < n; j++) fill(i, j);
    const max = dp[m - 1][n - 1][1];
    const result = max < 0n ? -1 : Number(max % 1000000007n);
    return show("COMPLETE", result < 0 ? "All paths are negative. Return −1." :
        "Maximum modulo 1000000007 = " + result, rows(m - 1, n - 1, dp[m - 1][n - 1]), result);
}

export default {
    id: 1594, title, stageOnly: true,
    subtitle: "Multiply both extremes from above and left. Reduce only the final nonnegative maximum.",
    fields: [
        {"key":"grid","type":"text","label":"Integer grid (JSON)","placeholder":"[[1,-2,1],[1,-2,1],[3,-4,1]]"}
    ],
    presets: [
        {"name":"Sign changes","input":{"grid":"[[1,-2,1],[1,-2,1],[3,-4,1]]"}},
        {"name":"Negative finish","input":{"grid":"[[-1,-2],[-3,-4]]"}},
        {"name":"Zero path","input":{"grid":"[[1,3],[0,-4]]"}},
        {"name":"One cell","input":{"grid":"[[4]]"}}
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 3 }, () =>
            Array.from({ length: 3 }, () => roll(9) - 4))) };
    },
    code: `class Solution {
public:
    int maxProductPath(vector<vector<int>>& grid) {
        int m = grid.size();
        int n = grid[0].size();
        int mod = 1e9 + 7;
        vector<vector<long long>> dp_min(m, vector<long long>(n));
        vector<vector<long long>> dp_max(m, vector<long long>(n));

        dp_max[0][0] = grid[0][0];
        dp_min[0][0] = grid[0][0];

        // first row
        for (int j = 1; j < n; ++j)
        {
            auto l1 = dp_max[0][j - 1] * grid[0][j];
            auto l2 = dp_min[0][j - 1] * grid[0][j];

            dp_max[0][j] = max(l1, l2);
            dp_min[0][j] = min(l1, l2);
        }

        // first column
        for (int i = 1; i < m; ++i)
        {
            auto u1 = dp_max[i - 1][0] * grid[i][0];
            auto u2 = dp_min[i - 1][0] * grid[i][0];

            dp_max[i][0] = max(u1, u2);
            dp_min[i][0] = min(u1, u2);
        }

        // the rest
        for (int i = 1; i < m; ++i)
            for (int j = 1; j < n; ++j)
            {
                auto u1 = dp_max[i - 1][j] * grid[i][j];
                auto u2 = dp_min[i - 1][j] * grid[i][j];
                auto l1 = dp_max[i][j - 1] * grid[i][j];
                auto l2 = dp_min[i][j - 1] * grid[i][j];

                dp_max[i][j] = max(max(u1, u2), max(l1, l2));
                dp_min[i][j] = min(min(u1, u2), min(l1, l2));
            }

        return dp_max[m - 1][n - 1] < 0 ? -1 : dp_max[m - 1][n - 1] % mod;
    }
};`.split("\n"),
    trace
};
