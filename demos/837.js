import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "837. New 21 Game";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + state.rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral") =>
                    drawPill(svg, x, y, w, 34, String(text), { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 106 : 164;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = 102 + r * 58;
                    pill((left + 22) / 2, y, left - 34, label, "indigo");
                    const pitch = (width - left - 26) / (values.length || 1);
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal");
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ n, k, maxPts }) {
    if (![n, k, maxPts].every(Number.isInteger) || k < 0 || n < k || n > 10000 || maxPts < 1 || maxPts > 10000)
        throw Error("Use 0 ≤ k ≤ n ≤ 10000 and 1 ≤ maxPts ≤ 10000.");
    const show = playback();
    if (k === 0 || k + maxPts <= n)
        return show("CERTAIN", k === 0 ? "Stop at zero." : "Every stopping score fits.", () => ({
            rows: [["Limit", [n]], ["Win", [1], ["emerald"]]]
        }), 1);
    const dp = Array(n + 1).fill(0);
    dp[0] = 1;
    let s = 1, ret = 0, i = 0;
    const build = () => {
        const start = Math.max(0, i - 4);
        const scores = dp.slice(start, start + 5).map((_, j) => start + j);
        const colors = scores.map(p => p > i ? "neutral" : p >= k ? "emerald" : p > i - maxPts ? "brass" : "neutral");
        return { rows: [
            ["Score", scores, colors],
            ["Chance", scores.map(p => p > i ? "—" : dp[p].toFixed(4)), colors],
            ["Window", [s.toFixed(6)], ["brass"]],
            ["Win", [ret.toFixed(6)], ["emerald"]]
        ] };
    };
    show("START", "Start at zero · stop at " + k, build);
    for (i = 1; i <= n; i++) {
        dp[i] = s / maxPts;
        if (i < k) s += dp[i];
        else ret += dp[i];
        if (i >= maxPts) s -= dp[i - maxPts];
        show(i < k ? "KEEP DRAWING" : "STOP", "Score " + i + " · prior window ÷ " + maxPts + " = " + dp[i].toFixed(5), build);
    }
    i = n;
    return show("COMPLETE", "Win probability · " + ret.toFixed(6), build, ret);
}

export default {
    id: 837, title, stageOnly: true,
    subtitle: "Divide the active probability sum by the draw range. Collect scores from k through n.",
    fields: [
        { key: "n", type: "number", label: "Score limit n" },
        { key: "k", type: "number", label: "Stop at k" },
        { key: "maxPts", type: "number", label: "Largest draw" }
    ],
    presets: [
        { name: "Sliding window", input: {"n":6,"k":5,"maxPts":4} },
        { name: "One draw", input: {"n":6,"k":1,"maxPts":10} },
        { name: "Already stopped", input: {"n":0,"k":0,"maxPts":4} },
        { name: "Certain win", input: {"n":10,"k":5,"maxPts":5} }
    ],
    randomInput() {
        const k = 2 + roll(6);
        return { n: k + roll(3), k, maxPts: 3 + roll(4) };
    },
    code: `class Solution {
public:
    double new21Game(int n, int k, int maxPts) {
        if (k == 0 || k + maxPts <= n)
            return 1;

        vector<double> dp(n + 1);
        dp[0] = 1;

        double s = 1, ret = 0;

        for (int i = 1; i <= n; ++i)
        {
            dp[i] = s / maxPts;

            if (i < k)
                s += dp[i];
            else
                ret += dp[i];

            if (0 <= i - maxPts)
                s -= dp[i - maxPts];
        }

        return ret;
    }
};`.split("\n"),
    trace
};
