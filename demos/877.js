import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "877. Stone Game";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 60;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 103 + 60 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
                });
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

function trace({ piles }) {
    if (piles.length % 2 || !piles.every(p => Number.isInteger(p) && p > 0))
        throw Error("Use an even number of positive piles.");
    const show = playback(), dp = piles.map(() => new Int32Array(piles.length));
    function dfs(s, e) {
        if (s > e) return 0;
        if (dp[s][e]) {
            show("REUSE", "Read the saved interval score.", () => [
                ["s → e", [s, e]], ["Score", [dp[s][e]], ["teal"]]
            ]);
            return dp[s][e];
        }
        const r1 = piles[s] + dfs(s + 2, e);
        const r2 = piles[s] + dfs(s + 1, e - 1);
        const r3 = piles[e] + dfs(s, e - 2);
        dp[s][e] = Math.max(r1, r2, r3);
        show("STORE", "Keep the largest score for this interval.", () => [
            ["s → e", [s, e]], ["Ends", [piles[s], piles[e]], ["brass", "indigo"]],
            ["Picks", ["L + L", "L + R", "R + R"]],
            ["Scores", [r1, r2, r3], [r1, r2, r3].map(v => v === dp[s][e] ? "teal" : "neutral")],
            ["Saved", [dp[s][e]], ["emerald"]]
        ]);
        return dp[s][e];
    }
    const score = dfs(0, piles.length - 1);
    return show("COMPLETE", "Convert the full interval score to bool.", () => [
        ["Score", [score], ["teal"]], ["Return", [Boolean(score)], ["emerald"]]
    ], Boolean(score));
}

export default {
    id: 877, title, stageOnly: true,
    subtitle: "Memoize the largest score from the three recursive choices, then convert it to a boolean.",
    fields: [
        {key: "piles", type: "array", label: "Stone piles", placeholder: "5, 3, 4, 5"}
    ],
    presets: [
        {name: "Four piles", input: {piles: [5, 3, 4, 5]}},
        {name: "Two piles", input: {piles: [2, 7]}},
        {name: "Shared intervals", input: {piles: [3, 8, 2, 4, 7, 5]}}
    ],
    randomInput() {
        const piles = Array.from({ length: 6 }, () => 1 + roll(9));
        if (piles.reduce((a, b) => a + b) % 2 === 0) piles[0]++;
        return { piles };
    },
    code: `class Solution {
public:
    int dfs(vector<int>& piles, int s, int e, vector<vector<int>>& dp)
    {
        if (s > e)
            return 0;

        if (dp[s][e])
            return dp[s][e];

        // Alice takes \`s' and Bob takes \`s + 1'
        int r1 = piles[s] + dfs(piles, s + 2, e, dp);
        // Alice takes \`s' and Bob takes \`e'
        int r2 = piles[s] + dfs(piles, s + 1, e - 1, dp);
        // Alice takes \`e' and Bob takes \`e - 1'
        int r3 = piles[e] + dfs(piles, s, e - 2, dp);

        return dp[s][e] = max(max(r1, r2), r3);
    }
    bool stoneGame(vector<int>& piles) {
        int n = piles.size();
        vector<vector<int>> dp(n, vector<int>(n));

        return dfs(piles, 0, n - 1, dp);
    }
};`.split("\n"),
    trace
};
