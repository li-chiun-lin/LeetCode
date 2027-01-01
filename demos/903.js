import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "903. Valid Permutations for DI Sequence";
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
                const left = width === 420 ? 110 : 166;
                const room = width - left - 26;
                let y = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(42, ...cells.map(v => 22 + String(v).length * 8));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(room / size)));
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 12;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, y + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, cy, w, h, value, tone = "neutral") =>
                    drawPill(svg, x, cy, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                drawCard(svg, 16, 64, width - 32, y - 64);
                for (const { label, cells, colors, cols, top } of bands) {
                    pill((left + 20) / 2, top + 20, left - 32, 30, label, "indigo");
                    const pitch = room / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        top + 20 + 44 * Math.floor(i / cols), pitch - 5, 36, v, colors[i]));
                }
                pill(width / 2, y + 36, width - 32, 44, note, done ? "emerald" : "teal");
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

function trace({ s }) {
    if (!/^[DI]{1,200}$/.test(s)) throw Error("Enter 1–200 letters D or I.");
    const show = playback(), n = s.length, mod = 1000000007;
    const dp = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));
    dp[0][0] = 1;
    let i = 0, j = 0, lo = 0, hi = -1, total = 0;
    function build() {
        const start = Math.max(0, j - 5);
        const ranks = Array.from({ length: Math.min(8, i + 1 - start) }, (_, k) => start + k);
        const rows = [
            ["Rank", ranks, ranks.map(k => k === j ? "brass" : "neutral")],
            ["Row " + i, ranks.map(k => k <= j ? dp[i][k] : "·"), ranks.map(k => k === j ? "brass" : "neutral")]
        ];
        if (i) rows.splice(1, 0, ["Row " + (i - 1), ranks.map(k => dp[i - 1][k]),
            ranks.map(k => lo <= k && k <= hi ? "teal" : "neutral")]);
        return rows;
    }
    show("SEED", "One permutation has rank zero.", build);
    for (i = 1; i <= n; ++i) {
        const down = s[i - 1] === "D";
        for (j = 0; j <= i; ++j) {
            lo = down ? j : 0;
            hi = down ? i : j - 1;
            for (let k = lo; k <= hi; ++k)
                dp[i][j] = (dp[i][j] + dp[i - 1][k]) % mod;
            show(down ? "DECREASE" : "INCREASE", s[i - 1] + " · " +
                (hi < lo ? "empty prefix" : "sum ranks " + lo + "…" + hi) + " → " + dp[i][j], build);
        }
    }
    for (const count of dp[n]) total = (total + count) % mod;
    return show("COMPLETE", "Sum the final row modulo 10⁹ + 7.", () => [
        ["Row " + n, dp[n].slice(-8)], ["Total", [total], ["emerald"]]
    ], total);
}

export default {
    id: 903, title, stageOnly: true,
    subtitle: "Count permutations by final rank. Each D takes a suffix of the previous row and each I takes a prefix.",
    fields: [
        { key: "s", type: "text", label: "Pattern of D and I", placeholder: "DID" }
    ],
    presets: [
        { name: "Alternating", input: {"s":"DID"} },
        { name: "Ascending", input: {"s":"III"} },
        { name: "Two drops", input: {"s":"IDDI"} }
    ],
    randomInput() {
        return { s: Array.from({ length: 5 }, () => roll(2) ? "D" : "I").join("") };
    },
    code: `class Solution {
public:
    int numPermsDISequence(string s) {
        int n = size(s);
        int m = 1e9 + 7;
        vector<vector<long long>> dp(n + 1, vector<long long>(n + 1));
        dp[0][0] = 1;

        for (int i = 1; i <= n; ++i)
            for (int j = 0; j <= i; ++j)
            {
                if (s[i - 1] == 'D')
                {
                    for (int k = j; k <= i; ++k)
                        dp[i][j] = (dp[i][j] + dp[i - 1][k]) % m;
                }
                else
                {
                    for (int k = 0; k < j; ++k)
                        dp[i][j] = (dp[i][j] + dp[i - 1][k]) % m;
                }
            }

        long long ans = 0;

        for (int i = 0; i <= n; ++i)
            ans = (ans + dp[n][i]) % m;

        return ans;
    }
};`.split("\n"),
    trace
};
