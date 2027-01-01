import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "879. Profitable Schemes";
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

function trace({ n, minProfit, group, profit }) {
    if (group.length !== profit.length || ![n, minProfit, ...group, ...profit].every(v => Number.isInteger(v) && v >= 0 && v <= 100)
        || group.includes(0)) throw Error("Use matching arrays, positive group sizes and values from 0 to 100.");
    const show = playback(), mod = 1000000007;
    const dp = Array.from({ length: minProfit + 1 }, () => new Uint32Array(n + 1));
    dp[0][0] = 1;
    show("SEED", "The empty scheme uses no members.", () => [["Profit", [0]], ["Members", [0]], ["Ways", [1], ["teal"]]]);
    for (let k = 0; k < group.length; k++) {
        const g = group[k], p = profit[k];
        for (let i = minProfit; i >= 0; i--) {
            for (let j = n - g; j >= 0; j--) {
                const row = Math.min(i + p, minProfit), col = j + g;
                const ways = dp[i][j], before = dp[row][col];
                dp[row][col] = (before + ways) % mod;
                if (ways) show("ADD CRIME", "Cap profit at " + minProfit + " and add " + g + " members.", () => [
                    ["Crime", ["#" + (k + 1), "+" + p + " profit"], ["brass", "indigo"]],
                    ["State", ["From", "To"]], ["Profit", [i, row]], ["Members", [j, col]],
                    ["Add", [before, ways]], ["Ways", [dp[row][col]], ["teal"]]
                ]);
            }
        }
    }
    let result = 0;
    for (const count of dp[minProfit]) result = (result + count) % mod;
    return show("COMPLETE", "Sum the target row across all group sizes.", () => [
        ["Target", [minProfit]], ["Members", ["0 … " + n]], ["Schemes", [result], ["emerald"]]
    ], result);
}

export default {
    id: 879, title, stageOnly: true,
    subtitle: "Update profit and member counts backwards so each crime is used at most once.",
    fields: [
        {key: "n", type: "number", label: "Members", placeholder: "5"},
        {key: "minProfit", type: "number", label: "Profit target", placeholder: "3"},
        {key: "group", type: "array", label: "Members per crime", placeholder: "2, 2"},
        {key: "profit", type: "array", label: "Profit per crime", placeholder: "2, 3"}
    ],
    presets: [
        {name: "Two choices", input: {n: 5, minProfit: 3, group: [2, 2], profit: [2, 3]}},
        {name: "All subsets fit", input: {n: 10, minProfit: 5, group: [2, 3, 5], profit: [6, 7, 8]}},
        {name: "Empty scheme counts", input: {n: 2, minProfit: 0, group: [1, 2], profit: [0, 1]}}
    ],
    randomInput() {
        return { n: 3 + roll(5), minProfit: roll(7), group: Array.from({ length: 4 }, () => 1 + roll(4)),
            profit: Array.from({ length: 4 }, () => roll(6)) };
    },
    code: `class Solution {
public:
    int profitableSchemes(int n, int minProfit, vector<int>& group, vector<int>& profit) {
        int ret = 0;
        int mod = 1e9 + 7;
        vector<vector<int>> dp(minProfit + 1, vector<int>(n + 1));
        dp[0][0] = 1;

        for (int k = 0; k < group.size(); ++k)
        {
            int g = group[k];
            int p = profit[k];

            for (int i = minProfit; i >= 0; --i)
                for (int j = n - g; j >= 0; --j)
                    dp[min(i + p, minProfit)][j + g] = (dp[min(i + p, minProfit)][j + g] + dp[i][j]) % mod;
        }

        for (int r : dp[minProfit])
            ret = (ret + r) % mod;

        return ret;
    }
};`.split("\n"),
    trace
};
