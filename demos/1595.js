import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1595. Minimum Cost to Connect Two Groups of Points";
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

function trace({ cost: raw }) {
    const cost = matrix(raw), m = cost.length, n = cost[0].length;
    if (m > 4 || n > 4 || cost.flat().some(x => x < 0))
        throw Error("Use nonnegative costs with up to four rows and four columns.");
    const show = playback(), dp = Array.from({ length: m + 1 }, () => Array(1 << n).fill(0));
    const minimum = cost[0].map((_, j) => Math.min(...cost.map(row => row[j])));
    function rows(i, mask, options = [], ans) {
        const covered = minimum.map((_, j) => mask & (1 << j) ? "teal" : "neutral");
        return [
            ["Column", minimum.map((_, j) => j), covered],
            ...cost.map((row, r) => ["Row " + r, row, row.map(() => r === i ? "brass" : "neutral")]),
            ["Cheapest", minimum, covered],
            ["Mask", [mask.toString(2).padStart(n, "0")], ["teal"]],
            [i === m ? "Extras" : "Choices", options, options.map(v => i === m || v === ans ? "emerald" : "neutral")],
            ["Cost left", [ans ?? "–"], ["emerald"]]
        ];
    }
    function dfs(i, mask) {
        if (dp[i][mask]) return dp[i][mask] - 1;
        const options = [];
        let ans = 0;
        if (i === m) {
            for (let j = 0; j < n; j++) {
                const extra = mask & (1 << j) ? 0 : minimum[j];
                options.push(extra);
                ans += extra;
            }
            show("COVER", "Pay for columns missing from the mask.", rows(i, mask, options, ans));
        } else {
            ans = Infinity;
            for (let j = 0; j < n; j++) {
                const total = cost[i][j] + dfs(i + 1, mask | (1 << j));
                options.push(total);
                ans = Math.min(ans, total);
            }
            show("ROW " + i, "Compare edge cost plus remaining cost.", rows(i, mask, options, ans));
        }
        dp[i][mask] = ans + 1;
        return ans;
    }
    show("MINIMA", "Bit 0 on the right marks column 0.", rows(0, 0));
    const result = dfs(0, 0);
    return show("COMPLETE", "Minimum connection cost = " + result, rows(0, 0, [], result), result);
}

export default {
    id: 1595, title, stageOnly: true,
    subtitle: "Choose one column per row, then pay the cheapest cost for each uncovered column.",
    fields: [
        {"key":"cost","type":"text","label":"Costs (JSON, up to 4 by 4)","placeholder":"[[15,96],[36,2]]"}
    ],
    presets: [
        {"name":"Two pairs","input":{"cost":"[[15,96],[36,2]]"}},
        {"name":"Extra edge","input":{"cost":"[[1,3,5],[4,1,1],[1,5,3]]"}},
        {"name":"Shared column","input":{"cost":"[[4],[2],[6]]"}},
        {"name":"Zero cost","input":{"cost":"[[0,5],[7,0]]"}}
    ],
    randomInput() {
        return { cost: JSON.stringify(Array.from({ length: 3 }, () =>
            Array.from({ length: 3 }, () => 1 + roll(9)))) };
    },
    code: `class Solution {
public:
    int connectTwoGroups(vector<vector<int>>& cost) {
        int m = size(cost);
        int n = size(cost[0]);
        vector<vector<int>> dp(13, vector<int>(1 << 12));
        vector<int> min_cost2(n, INT_MAX);

        for (int j = 0; j < n; ++j)
            for (int i = 0; i < m; ++i)
                min_cost2[j] = min(min_cost2[j], cost[i][j]);

        function<int(int, int)> dfs = [&](int i, int mask) -> int
        {
            if (dp[i][mask])
                return dp[i][mask] - 1;

            int ans = 0;

            if (i >= m)
            {
                for (int j = 0; j < n; ++j)
                    if ((mask & (1 << j)) == 0)
                        ans += min_cost2[j];
            }
            else
            {
                ans = INT_MAX;

                for (int j = 0; j < n; ++j)
                    ans = min(ans, cost[i][j] + dfs(i + 1, mask | (1 << j)));
            }

            dp[i][mask] = ans + 1;
            return ans;
        };

        return dfs(0, 0);
    }
};`.split("\n"),
    trace
};
