import { createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1223. Dice Roll Simulation";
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
                const height = 388;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                plot(svg, width, pill, state);
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
                host.appendChild(svg);
                if (width === 420 && host.parentElement) host.parentElement.style.minWidth = "0";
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

function plot(svg, width, pill, { i, d, k, rollMax, row, total, prefix, excluded }) {
    pill(105, 33, 174, "Roll " + i, "indigo");
    const pitch = (width - 32) / 3;
    row.forEach((count, j) => {
        const x = width / 2 + (j % 3 - 1) * pitch, y = 85 + Math.floor(j / 3) * 88;
        const tone = j === d ? "brass" : j < d ? "teal" : "neutral";
        pill(x, y, pitch - 8, "Face " + (j + 1) + " · ≤" + rollMax[j], tone, 28);
        pill(x, y + 36, pitch - 8, j > d ? "–" : count, tone);
    });
    if (k) pill(width / 2, 259, width - 44, "Run " + k + " · add " + prefix + " − " + excluded, "indigo");
    pill(width / 2, 302, 286, "Row total " + total, "teal");
}

function trace({ n, rollMax }) {
    if (!Number.isInteger(n) || n < 1 || n > 5000 || rollMax.length !== 6 ||
        !rollMax.every(k => Number.isInteger(k) && k >= 1 && k <= 15))
        throw Error("Use 1–5000 rolls and six limits from 1 to 15.");
    const show = playback(), mod = 1000000007;
    const dp = Array.from({ length: n + 1 }, () => Array(6).fill(0));
    const sum = Array(n + 1).fill(0);
    sum[0] = 1;
    for (let i = 1; i <= n; i++) {
        for (let d = 0; d < 6; d++) {
            for (let k = 1; k <= rollMax[d] && k <= i; k++) {
                const prefix = sum[i - k], excluded = dp[i - k][d];
                dp[i][d] = (dp[i][d] + prefix - excluded + mod) % mod;
                show("APPEND", "Exclude prefixes ending in " + (d + 1), () => ({
                    i, d, k, rollMax, row: dp[i], prefix, excluded, total: (sum[i] + dp[i][d]) % mod
                }));
            }
            sum[i] = (sum[i] + dp[i][d]) % mod;
        }
    }
    return show("COMPLETE", "Sequences modulo 10⁹ + 7 · " + sum[n],
        () => ({ i: n, d: 6, rollMax, row: dp[n], total: sum[n] }), sum[n]);
}

export default {
    id: 1223, title, stageOnly: true,
    subtitle: "Append a final run of one face to prefixes ending in another face.",
    fields: [
        {"key":"n","type":"number","label":"Rolls","placeholder":"2"},
        {"key":"rollMax","type":"array","label":"Run limits for faces 1–6","placeholder":"1,1,2,2,2,3"}
    ],
    presets: [
        {"name":"Two rolls","input":{"n":2,"rollMax":[1,1,2,2,2,3]}},
        {"name":"No repeats","input":{"n":3,"rollMax":[1,1,1,1,1,1]}},
        {"name":"Mixed limits","input":{"n":4,"rollMax":[1,2,1,2,1,3]}}
    ],
    randomInput() {
        return { n: 1 + roll(6), rollMax: Array.from({ length: 6 }, () => 1 + roll(3)) };
    },
    code: `class Solution {
public:
    int dieSimulator(int n, vector<int>& rollMax) {
        int m = 1e9 + 7;
        vector<vector<long long>> dp(n + 1, vector<long long>(6));
        vector<long long> sum(n + 1);

        sum[0] = 1;

        for (int i = 1; i <= n; ++i)
            for (int d = 0; d < 6; sum[i] = (sum[i] + dp[i][d ++]) % m)
                for (int k = 1; k <= rollMax[d] && i - k >= 0; ++k)
                    dp[i][d] = (dp[i][d] + sum[i - k] - dp[i - k][d] + m) % m;

        return sum[n];
    }
};`.split("\n"),
    trace
};
