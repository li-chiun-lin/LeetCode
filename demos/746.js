import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "746. Min Cost Climbing Stairs";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 432, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, size, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, size, h, String(value), {
                        ...TONES[tone], fontSize: width === 420 ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, width - 32, 289);
                function row(y, values, tone, h = 36) {
                    const pitch = Math.min(106, (width - 52) / values.length);
                    values.forEach((v, i) => pill(mid + (i - (values.length - 1) / 2) * pitch,
                        y, pitch - 4, v, tone(i), h));
                }
                draw({ mid, pill, row }, state);
                pill(width / 2, 391, width - 32, note, phase === "COMPLETE" ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ mid, pill, row }, { costs, totals, formula, i }) {
    pill(mid, 103, 250, "Cost through stair " + i, "indigo");
    row(151, costs, j => j === costs.length - 1 ? "brass" : "neutral");
    pill(mid, 201, 210, "Paid totals · dp", "teal");
    row(248, totals, j => j === totals.length - 1 ? "brass" : j >= totals.length - 3 ? "teal" : "neutral");
    pill(mid, 309, 344, formula, "indigo");
}

function trace({ cost }) {
    const { show, finish } = playback();
    const n = cost.length, dp = Array(n + 2).fill(0);
    let formula;
    const frame = i => () => {
        const start = Math.max(0, i - 5);
        return { i, formula, costs: cost.slice(start, i + 1), totals: dp.slice(start + 2, i + 3) };
    };
    for (let i = 0; i < n; ++i) {
        dp[i + 2] = cost[i] + Math.min(dp[i + 1], dp[i]);
        formula = cost[i] + " + min(" + dp[i + 1] + ", " + dp[i] + ") = " + dp[i + 2];
        show("CLIMB", "Pay for stair " + i + " after the cheaper approach.", frame(i));
    }
    const result = Math.min(dp[n], dp[n + 1]);
    formula = "min(" + dp[n] + ", " + dp[n + 1] + ") = " + result;
    return finish(result, "Reach the top for " + result + ".", frame(n - 1));
}

export default {
    id: 746, title, stageOnly: true,
    subtitle: "Add each stair cost to the cheaper of the two preceding totals.",
    fields: [
        {"key":"cost","type":"array","label":"Stair costs","placeholder":"10,15,20"}
    ],
    presets: [
        {"name":"Skip the first","input":{"cost":[10,15,20]}},
        {"name":"Cheap detour","input":{"cost":[1,100,1,1,1,100,1,1,100,1]}},
        {"name":"Free start","input":{"cost":[0,5]}}
    ],
    randomInput() {
        return { cost: Array.from({ length: 7 }, () => roll(26)) };
    },
    code: `class Solution {
public:
    int minCostClimbingStairs(vector<int>& cost) {
        int n = cost.size();
        vector<int> dp(n + 2);

        for (int i = 0; i < n; ++i)
            dp[i + 2] = cost[i] + min(dp[i + 1], dp[i]);

        return min(dp[n], dp[n + 1]);
    }
};`.split("\n"),
    trace
};
