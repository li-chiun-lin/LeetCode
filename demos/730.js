import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "730. Count Different Palindromic Subsequences";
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
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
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

function trace({ s }) {
    if (!/^[a-d]{1,1000}$/.test(s)) throw Error("Use 1–1000 letters from a to d.");
    const show = playback(), letters = [..."abcd"], n = s.length, mod = 1000000007;
    const dp = letters.map(() => Array.from({ length: n + 1 }, () => new Uint32Array(n + 1)));
    const total = (i, j) => dp.reduce((sum, layer) => sum + layer[i][j], 0) % mod;
    const frame = (i, j) => () => {
        const part = s.slice(i, j + 1);
        const tones = letters.map(c => s[i] === c && s[j] === c ? "brass" : "neutral");
        return [
            ["i … j", [i, j], ["indigo", "indigo"]],
            ["Window", [part.length > 28 ? part.slice(0, 12) + "…" + part.slice(-12) : part]],
            ["Outer", letters, tones], ["Counts", dp.map(layer => layer[i][j]), tones],
            ["Total", [total(i, j)], ["teal"]]
        ];
    };
    for (let c = 0; c < 4; ++c)
        for (let i = 0; i < n; ++i)
            if (s[i] === letters[c]) dp[c][i][i] = 1;

    for (let i = n - 1; i >= 0; --i) {
        show("BASE", "A single letter gives one palindrome.", frame(i, i));
        for (let j = i + 1; j < n; ++j) {
            for (let c = 0; c < 4; ++c) {
                const layer = dp[c];
                if (s[i] === s[j] && s[i] === letters[c]) {
                    layer[i][j] = (2 + total(i + 1, j - 1)) % mod;
                } else {
                    layer[i][j] = (layer[i][j - 1] + layer[i + 1][j] - layer[i + 1][j - 1] + mod) % mod;
                }
            }
            if (s[i] === s[j]) show("WRAP", "Count " + s[i] + ", " + s[i] + s[i] + " and wrapped inner palindromes.", frame(i, j));
            else show("COMBINE", "Add both shorter windows and subtract their overlap.", frame(i, j));
        }
    }
    const result = total(0, n - 1);
    return show("COMPLETE", "Sum all four counts modulo 10⁹ + 7.", frame(0, n - 1), result);
}

export default {
    id: 730, title, stageOnly: true,
    subtitle: "Group distinct palindromes by outer letter for each substring.",
    fields: [
        {"key":"s","type":"text","label":"String over a–d","placeholder":"bccb"}
    ],
    presets: [
        {"name":"Nested","input":{"s":"bccb"}},
        {"name":"Repeated","input":{"s":"aaaa"}},
        {"name":"Four letters","input":{"s":"abcdba"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 7 }, () => "abcd"[roll(4)]).join("") };
    },
    code: `class Solution {
public:
    int countPalindromicSubsequences(string s) {
        int n = s.size();
        int m = 1e9 + 7;
        vector<vector<vector<long long>>> dp(4,\x20
            vector<vector<long long>>(n + 1,\x20
            vector<long long>(n + 1)));

        for (int c = 0; c < 4; ++c)
            for (int i = 0; i < n; ++i)
                if (s[i] == c + 'a')
                    dp[c][i][i] = 1;

        for (int i = n - 1; i >= 0; --i)
            for (int j = i + 1; j < n; ++j)
                for (int c = 0; c < 4; ++c)
                {
                    if (s[i] == s[j] && s[i] == c + 'a')
                    {
                        dp[c][i][j] = 2;

                        for (int d = 0; d < 4; ++d)
                            dp[c][i][j] += dp[d][i + 1][j - 1];

                        dp[c][i][j] %= m;
                    }
                    else
                        dp[c][i][j] = (dp[c][i][j - 1] + dp[c][i + 1][j] - dp[c][i + 1][j - 1] + m) % m;
                }

        return (dp[0][0][n - 1] + dp[1][0][n - 1] + dp[2][0][n - 1] + dp[3][0][n - 1]) % m;
    }
};`.split("\n"),
    trace
};
