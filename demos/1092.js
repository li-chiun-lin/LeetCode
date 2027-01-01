import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1092. Shortest Common Supersequence";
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
        const { rows, chart } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 308;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                plot(svg, width, chart);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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

function plot(svg, width, chart) {
    const cols = chart[0].length;
    const p = Math.min(48, (width - 52) / cols, 218 / chart.length);
    chart.forEach((row, i) => row.forEach(([value, color], j) => {
        const x = width / 2 + (j + .5 - cols / 2) * p;
        const y = 185 + (i + .5 - chart.length / 2) * p;
        const tone = TONES[color];
        drawCard(svg, x - p * .45, y - p * .45, p * .9, p * .9, tone.border, 1, tone.fill, p * .14);
        svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "font-family": FONT_MONO,
            "font-size": p * (String(value).length > 2 ? .3 : .43),
            "text-anchor": "middle", "dominant-baseline": "central" }, value));
    }));
}

function trace({ str1, str2 }) {
    const show = playback(), n = str1.length, m = str2.length;
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    let i = 0, j = 0, ans = [], k = -1, filling = true;
    function build() {
        const window = (pos, size) => {
            const start = Math.max(0, Math.min(pos - 3, size - 6));
            return Array.from({ length: Math.min(size + 1, 7) }, (_, t) => start + t);
        };
        const cols = window(j, m);
        const chart = [["", "neutral"], ...cols.map(c => [str2[c - 1] ?? "∅", c === j ? "brass" : "indigo"])];
        const rows = window(i, n).map(r => [
            [str1[r - 1] ?? "∅", r === i ? "brass" : "indigo"],
            ...cols.map(c => {
                const pending = filling && r && c && (r > i || (r === i && c > j));
                return [pending ? "·" : dp[r][c], r === i && c === j ? "brass" : "neutral"];
            })
        ]);
        return { chart: [chart, ...rows], rows: [
            ["LCS", [dp[i][j]], ["teal"]],
            ["Suffix", [ans.slice(k + 1).join("") || "∅"], ["emerald"]]
        ] };
    }
    for (i = 1; i <= n; i++) {
        for (j = 1; j <= m; j++) {
            const match = str1[i - 1] === str2[j - 1];
            dp[i][j] = match ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
            show("LCS", match ? "Match · add one to the diagonal." : "Mismatch · take the larger of top and left.", build);
        }
    }
    filling = false;
    i = n;
    j = m;
    ans = Array(n + m - dp[n][m]).fill(" ");
    k = ans.length - 1;
    show("BACKTRACK", "Reserve " + ans.length + " positions for the answer.", build);
    while (i || j) {
        let source;
        if (i && j && str1[i - 1] === str2[j - 1]) {
            ans[k--] = str1[--i];
            j--;
            source = "both strings";
        } else if (!j || (i && dp[i][j - 1] < dp[i - 1][j])) {
            ans[k--] = str1[--i];
            source = "str1";
        } else {
            ans[k--] = str2[--j];
            source = "str2";
        }
        show("WRITE", "Prepend " + ans[k + 1] + " from " + source + ".", build);
    }
    return show("COMPLETE", "Shortest common supersequence · length " + ans.length, build, ans.join(""));
}

export default {
    id: 1092, title, stageOnly: true,
    subtitle: "Build the LCS table, then fill the answer backward. Ties take the second string.",
    fields: [
        { key: "str1", type: "text", label: "First string", placeholder: "abac" },
        { key: "str2", type: "text", label: "Second string", placeholder: "cab" }
    ],
    presets: [
        { name: "Shared pair", input: { str1: "abac", str2: "cab" } },
        { name: "Tie", input: { str1: "ab", str2: "ba" } },
        { name: "Identical", input: { str1: "aaa", str2: "aaa" } }
    ],
    randomInput() {
        const word = () => Array.from({ length: 5 }, () => "abcd"[roll(4)]).join("");
        return { str1: word(), str2: word() };
    },
    code: `class Solution {
public:
    string shortestCommonSupersequence(string str1, string str2) {
        int n = str1.size();
        int m = str2.size();

        // DP table to store the length of LCS
        vector<vector<int>> dp(n + 1, vector<int>(m + 1));

        // Fill DP table using LCS approach
        for (int i = 0; i < n; ++i) {
            for (int j = 0; j < m; ++j) {
                if (str1[i] == str2[j]) {
                    dp[i + 1][j + 1] = dp[i][j] + 1;
                } else {
                    dp[i + 1][j + 1] = max(dp[i][j + 1], dp[i + 1][j]);
                }
            }
        }

        // Calculate the length of the shortest common supersequence
        int len = n + m - dp[n][m];
        string ans(len, ' ');

        // Pointers for traversing str1, str2, and ans
        int i = n - 1, j = m - 1, k = len - 1;

        // Construct the shortest common supersequence using LCS table
        while (i >= 0 && j >= 0) {
            if (str1[i] == str2[j]) {
                // Character belongs to LCS, add it to result
                ans[k--] = str1[i];
                --i;
                --j;
            } else if (dp[i + 1][j] < dp[i][j + 1]) {
                // Take character from str1 if it leads to LCS
                ans[k--] = str1[i];
                --i;
            } else {
                // Take character from str2 if it leads to LCS
                ans[k--] = str2[j];
                --j;
            }
        }

        // Append remaining characters from str1
        while (i >= 0) {
            ans[k--] = str1[i--];
        }

        // Append remaining characters from str2
        while (j >= 0) {
            ans[k--] = str2[j--];
        }

        return ans;
    }
};`.split("\n"),
    trace
};
