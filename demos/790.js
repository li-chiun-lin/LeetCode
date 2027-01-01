import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "790. Domino and Tromino Tiling";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 162 + state.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 112 : 176;
                state.forEach(([label, values, colors = []], row) => {
                    const y = 102 + row * 56;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / values.length;
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ n }) {
    if (!Number.isInteger(n) || n < 0 || n > 1000) throw Error("Use a width from 0 to 1000.");
    const show = playback(), dp = Array(Math.max(n + 1, 4)).fill(0);
    dp[1] = 1;
    dp[2] = 2;
    dp[3] = 5;
    const frame = i => () => {
        const start = Math.max(1, i - 3);
        const values = dp.slice(start, Math.max(i, 3) + 1);
        const colors = values.map((_, j) => {
            const gap = i - start - j;
            return gap === 0 ? "emerald" : gap === 1 || gap === 3 ? "brass" : "neutral";
        });
        return [
            ["Width", values.map((_, j) => j + start), colors],
            ["Tilings", values, colors],
            ["Formula", [i < 4 ? "Base counts" : "2 × " + dp[i - 1] + " + " + dp[i - 3]], ["brass"]],
            ["dp[" + i + "]", [dp[i]], ["emerald"]]
        ];
    };
    show("BASE", "Seed widths 1, 2 and 3.", frame(Math.min(n, 3)));
    for (let i = 4; i <= n; i++) {
        dp[i] = (2 * dp[i - 1] + dp[i - 3]) % 1000000007;
        show("EXTEND", "Reduce the sum modulo 1,000,000,007.", frame(i));
    }
    return show("COMPLETE", "Width " + n + " · " + dp[n] + " tilings", frame(n), dp[n]);
}

export default {
    id: 790, title, stageOnly: true,
    subtitle: "Double the previous count and add the count three widths back, modulo 1,000,000,007.",
    fields: [
        {"key":"n","type":"number","label":"Board width","placeholder":"4"}
    ],
    presets: [
        {"name":"First recurrence","input":{"n":4}},
        {"name":"Long board","input":{"n":9}},
        {"name":"Base case","input":{"n":2}}
    ],
    randomInput() {
        return { n: 1 + roll(16) };
    },
    code: `class Solution {
public:
    int numTilings(int n) {
        const int MOD = 1e9 + 7;

        // Ensure the dp vector has at least 4 elements to cover base cases
        vector<long long> dp(max(n + 1, 4), 0);

        // Base cases:
        dp[1] = 1;  // Only one way: a single vertical domino
        dp[2] = 2;  // Two ways: two vertical dominoes or two horizontal dominoes
        dp[3] = 5;  // Five tiling configurations (as precomputed)

        // dp[i] = 2 * dp[i - 1] + dp[i - 3]
        // This recurrence handles the domino and tromino placement combinations
        for (int i = 4; i <= n; ++i) {
            dp[i] = (2 * dp[i - 1] + dp[i - 3]) % MOD;
        }

        return dp[n];
    }
};`.split("\n"),
    trace
};
