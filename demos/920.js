import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "920. Number of Music Playlists";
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
        const { rows } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 112 : 172;
                let y = 82;
                const bands = rows.map(([label, values, colors = [], size = 36]) => {
                    const cells = values.length ? values : ["∅"];
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 10;
                    return { label, cells, colors, cols, pitch, top };
                });
                const svg = createAtelierCanvas(width, y + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, y - 58);
                for (const { label, cells, colors, cols, pitch, top } of bands) {
                    drawPill(svg, (left + 20) / 2, top + 18, left - 30, 30, label, { ...TONES.indigo, fontSize: mobile ? 13 : 16 });
                    cells.forEach((value, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        drawPill(svg, x, top + 18 + 44 * Math.floor(i / cols), pitch - 5, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 42, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17
                });
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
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

function trace({ n, goal, k }) {
    if (![n, goal, k].every(Number.isInteger) || k < 0 || k >= n || goal < n || goal > 100)
        throw Error("Require 0 ≤ k < n ≤ goal ≤ 100.");
    const mod = 1000000007, show = playback();
    const dp = Array.from({ length: goal + 1 }, () => Array(n + 1).fill(0));
    dp[0][0] = 1;
    function build(i, j, fresh, replay) {
        const start = Math.max(0, Math.min(j - 2, n - 4));
        const ids = dp[i].slice(start, start + 5).map((_, p) => start + p);
        const size = ids.some(p => dp[i][p] >= 1000 || dp[i - 1]?.[p] >= 1000) ? 84 : 46;
        return { rows: [
            ["Distinct", ids, [], size],
            ["Len " + (i - 1), ids.map(p => dp[i - 1][p]), ids.map(p =>
                p === j - 1 ? "brass" : p === j && j > k ? "teal" : "neutral"), size],
            ["Len " + i, ids.map(p => p <= j ? dp[i][p] : "·"), ids.map(p => p === j ? "emerald" : "neutral"), size],
            ["Choices", ["New × " + (n - j + 1), "Replay × " + Math.max(0, j - k)], ["brass", "teal"], 110],
            ["Ways", [fresh, replay], ["brass", "teal"], 110]
        ] };
    }
    show("BASE", "One empty playlist uses zero songs.", () => ({ rows: [["dp[0][0]", [1], ["emerald"]]] }));
    for (let i = 1; i <= goal; i++) {
        for (let j = 1; j <= n; j++) {
            const fresh = dp[i - 1][j - 1] * (n - j + 1) % mod;
            const replay = j > k ? dp[i - 1][j] * (j - k) % mod : 0;
            dp[i][j] = (fresh + replay) % mod;
            const done = i === goal && j === n;
            const steps = show(done ? "COMPLETE" : "ADD WAYS",
                "dp[" + i + "][" + j + "] = " + dp[i][j] + " (mod 1,000,000,007)",
                () => build(i, j, fresh, replay), done ? dp[i][j] : undefined);
            if (done) return steps;
        }
    }
}

export default {
    id: 920, title, stageOnly: true,
    subtitle: "Count playlists by length and distinct songs. Add an unused song or replay one outside the cooldown.",
    fields: [
        {"key":"n","type":"number","label":"Songs","placeholder":"3"},
        {"key":"goal","type":"number","label":"Playlist length","placeholder":"3"},
        {"key":"k","type":"number","label":"Cooldown","placeholder":"1"}
    ],
    presets: [
        {"name":"Every song once","input":{"n":3,"goal":3,"k":1}},
        {"name":"Free repeats","input":{"n":3,"goal":5,"k":0}},
        {"name":"One-song cooldown","input":{"n":3,"goal":5,"k":1}},
        {"name":"Two-song cooldown","input":{"n":3,"goal":5,"k":2}}
    ],
    randomInput() {
        const n = 2 + roll(4);
        return { n, goal: n + roll(4), k: roll(n) };
    },
    code: `class Solution {
public:
    int numMusicPlaylists(int n, int goal, int k) {
        int m = 1e9 + 7;
        vector<vector<long long>> dp(goal + 1, vector<long long>(n + 1));
        dp[0][0] = 1;

        for (int i = 1; i <= goal; ++i)
            for (int j = 1; j <= n; ++j)
            {
                dp[i][j] = (dp[i - 1][j - 1] * (n - (j - 1))) % m;

                if (j > k)
                    dp[i][j] = (dp[i][j] + (dp[i - 1][j] * (j - k))) % m;
            }

        return dp[goal][n];
    }
};`.split("\n"),
    trace
};
