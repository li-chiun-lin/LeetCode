import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1547. Minimum Cost to Cut a Stick";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 110 : 160;
                const space = width - left - 28;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * (mobile ? 9 : 10) + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 16, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (steps.length >= 100) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function trace({ n, cuts }) {
    const show = playback();
    const points = [0, ...cuts, n].sort((a, b) => a - b);
    const m = points.length;
    const dp = points.map(() => Array(m).fill(Infinity));
    for (let i = m - 2; i >= 0; i--) {
        dp[i][i] = dp[i][i + 1] = 0;
        for (let j = i + 2; j < m; j++) {
            for (let k = i + 1; k < j; k++) {
                const length = points[j] - points[i];
                const cost = length + dp[i][k] + dp[k][j];
                const better = cost < dp[i][j];
                dp[i][j] = Math.min(dp[i][j], cost);
                show(better ? "UPDATE" : "KEEP", "Cut at " + points[k] + " costs " + cost + " including both pieces.", () => [
                    ["Stick", points, points.map((_, p) => p === k ? "brass" : p === i || p === j ? "teal" : "neutral")],
                    ["Length", [length]], ["Left", [dp[i][k]]], ["Right", [dp[k][j]]],
                    ["Best", [dp[i][j]], ["emerald"]]
                ]);
            }
        }
    }
    const result = dp[0][m - 1];
    return show("COMPLETE", "Minimum cost for the whole stick: " + result, () => [
        ["End", points], ["From 0", dp[0], points.map((_, i) => i === m - 1 ? "emerald" : "neutral")]
    ], result);
}

export default {
    id: 1547, title, stageOnly: true,
    subtitle: "Try every first cut and combine the minimum costs of the two pieces.",
    fields: [
        {"key":"n","type":"number","label":"Stick length","placeholder":"7"},
        {"key":"cuts","type":"array","label":"Cut positions","placeholder":"1,3,4,5"}
    ],
    presets: [
        {"name":"Four cuts","input":{"n":7,"cuts":[1,3,4,5]}},
        {"name":"Unsorted","input":{"n":9,"cuts":[5,6,1,4,2]}},
        {"name":"One cut","input":{"n":8,"cuts":[3]}}
    ],
    randomInput() {
        return { n: 12, cuts: [...new Set(Array.from({ length: 5 }, () => 1 + roll(11)))] };
    },
    code: `class Solution {
public:
    int minCost(int n, vector<int>& cuts) {
        cuts.push_back(0);
        cuts.push_back(n);
        sort(begin(cuts), end(cuts));

        int m = cuts.size();
        vector<vector<int>> dp(m, vector<int>(m, INT_MAX));

        for (int i = m - 2; i >= 0; --i)
        {
            dp[i][i] = 0;
            dp[i][i + 1] = 0;

            for (int j = i + 2; j < m; ++j)
                for (int k = i + 1; k < j; ++k)
                    dp[i][j] = min(dp[i][j], cuts[j] - cuts[i] + dp[i][k] + dp[k][j]);
        }

        return dp[0][m - 1];
    }
};`.split("\n"),
    trace
};
