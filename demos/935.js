import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "935. Knight Dialer";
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
                const top = 320, height = top + 98 + state.rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                plot(svg, width, state, pill);
                drawCard(svg, 16, top, width - 32, height - top - 74);
                const left = width === 420 ? 120 : 176;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 39 + 54 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (values.length || 1);
                    if (!values.length) pill(left + 36, y, 64, "∅");
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 5, v, colors[i]));
                });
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

const adj = [[4, 6], [6, 8], [7, 9], [4, 8], [3, 9, 0], [], [0, 1, 7], [2, 6], [1, 3], [4, 2]];
const mod = 1000000007;

function plot(svg, width, { counts, focus }, pill) {
    const pitch = Math.min(174, (width - 40) / 3);
    counts.forEach((count, key) => {
        const x = width / 2 + (key ? (key - 1) % 3 - 1 : 0) * pitch;
        const y = 92 + (key ? Math.floor((key - 1) / 3) : 3) * 62;
        const tone = key === focus ? "brass" : adj[focus]?.includes(key) ? "teal" : "neutral";
        pill(x, y, pitch - 8, key + " · " + count, tone, 48);
    });
}

function trace({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 5000) throw Error("Use a length from 1 to 5000.");
    const show = playback(), dp = [Array(10).fill(1)];
    const total = row => row.reduce((a, b) => a + b, 0) % mod;
    const summary = i => ({ counts: dp[i], rows: [
        ["Length", [i + 1]], ["Total", [total(dp[i])], ["emerald"]]
    ] });
    show("INITIALIZE", "Each key starts one single-digit number.", () => summary(0));
    for (let i = 1; i < n; i++) {
        dp[i] = Array(10).fill(0);
        for (let u = 0; u < 10; u++) {
            for (const v of adj[u]) dp[i][u] = (dp[i][u] + dp[i - 1][v]) % mod;
            show("JUMP", u === 5 ? "Key 5 has no legal jumps." : "Sum the teal counts from the previous length.",
                () => ({ counts: dp[i - 1], focus: u, rows: [
                    ["Length", [i + " → " + (i + 1)]],
                    ["Sources", adj[u], adj[u].map(() => "teal")],
                    ["New count", ["Key " + u + " = " + dp[i][u]], ["brass"]]
                ] }));
        }
    }
    return show("COMPLETE", "Sum all ten counts modulo 1,000,000,007.", () => summary(n - 1), total(dp[n - 1]));
}

export default {
    id: 935, title, stageOnly: true,
    subtitle: "Sum the previous counts at all legal knight destinations for each key.",
    fields: [
        {"key":"n","type":"number","label":"Phone number length","placeholder":"3"}
    ],
    presets: [
        {"name":"Three digits","input":{"n":3}},
        {"name":"One digit","input":{"n":1}},
        {"name":"Five jumps","input":{"n":6}}
    ],
    randomInput() {
        return { n: 2 + roll(8) };
    },
    code: `class Solution {
public:
    int knightDialer(int n) {
        vector<vector<int>> adj = {
            /* 0 */ {4, 6},
            /* 1 */ {6, 8},
            /* 2 */ {7, 9},
            /* 3 */ {4, 8},
            /* 4 */ {3, 9, 0},
            /* 5 */ {},
            /* 6 */ {0, 1, 7},
            /* 7 */ {2, 6},
            /* 8 */ {1, 3},
            /* 9 */ {4, 2}
        };
\x20\x20\x20\x20\x20\x20\x20\x20
        int mod = 1e9 + 7;
        vector<vector<int>> dp(n + 1, vector<int>(10));
\x20\x20\x20\x20\x20\x20\x20\x20
        // first digit
        for (int j = 0; j <= 9; ++j)
            dp[0][j] = 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        // the rest\x20
        for (int i = 1; i < n; ++i)
            for (int u = 0; u <= 9; ++u)
                for (int v : adj[u])
                    dp[i][u] = (dp[i][u] + dp[i - 1][v]) % mod;
\x20\x20\x20\x20\x20\x20\x20\x20
        return accumulate(begin(dp[n - 1]), end(dp[n - 1]), 0LL) % mod;
    }
};`.split("\n"),
    trace
};
