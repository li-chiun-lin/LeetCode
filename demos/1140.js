import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1140. Stone Game II";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 6 + 14));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

export function trace({ piles }) {
    const p = [...piles], n = p.length, show = playback();
    if (!n || !p.every(v => Number.isInteger(v) && v > 0)) throw Error("Enter positive piles.");
    const dp = Array.from({ length: n }, () => Array(n).fill(0));
    function frame(i, m, x, score) {
        const values = piles.slice(i, i + 6);
        return [
            ["From " + i, values, values.map((_, j) => j < x ? "brass" : "neutral")],
            ["Suffix", p.slice(i, i + 6), ["teal"]],
            ["Turn", ["M " + m, "X " + x, "Best " + score], ["indigo","brass","emerald"]]
        ];
    }
    for (let i = n - 2; i >= 0; i--) {
        p[i] += p[i + 1];
        show("SUFFIX", "Add the remaining stones to pile " + i + ".", () => frame(i, 1, 0, 0));
    }
    function dfs(i, m) {
        if (i + 2 * m >= n) {
            show("TAKE ALL", "All remaining piles fit in this turn.", () => frame(i, m, n - i, p[i]));
            return p[i];
        }
        if (dp[i][m]) {
            show("REUSE", "Reuse the score for this position and M.", () => frame(i, m, 0, dp[i][m]));
            return dp[i][m];
        }
        let best = 0;
        for (let x = 1; x <= 2 * m; x++) {
            const other = dfs(i + x, Math.max(x, m));
            best = Math.max(best, p[i] - other);
            show("COMPARE", p[i] + " − " + other + " = " + (p[i] - other) + " stones for this move.",
                () => frame(i, m, x, best));
        }
        dp[i][m] = best;
        return best;
    }
    const result = dfs(0, 1);
    return show("COMPLETE", "Alice can secure " + result + " stones.", () => frame(0, 1, 0, result), result);
}

export default {
    id: 1140, title, stageOnly: true,
    subtitle: "Subtract the opponent’s optimal score from the remaining stones for each legal move.",
    fields: [
        {key: "piles", type: "array", label: "Stones per pile", placeholder: "2,7,9,4,4"}
    ],
    presets: [
        {name: "Opening choice", input: {piles: [2,7,9,4,4]}},
        {name: "Heavy finish", input: {piles: [1,2,3,4,5,100]}},
        {name: "Take both", input: {piles: [3,8]}}
    ],
    randomInput() {
        return { piles: Array.from({ length: 4 + roll(5) }, () => 1 + roll(12)) };
    },
    code: `class Solution {
    int dfs(vector<int>& p, int i, int m, vector<vector<int>>& dp)
    {
        if (i + 2 * m >= p.size())
            return p[i];

        if (dp[i][m])
            return dp[i][m];

        int ret = 0;

        for (int x = 1; x <= 2 * m; ++x)
            ret = max(ret, p[i] - dfs(p, i + x, max(x, m), dp));

        return dp[i][m] = ret;
    }

public:
    int stoneGameII(vector<int>& piles) {
        int n = piles.size();
        vector<vector<int>> dp(n, vector<int>(n));

        for (int i = n - 2; i >= 0; --i)
            piles[i] += piles[i + 1];

        return dfs(piles, 0, 1, dp);
    }
};`.split("\n"),
    trace
};
