import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1143. Longest Common Subsequence";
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
        const { rows, scene } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 306;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 6 + 14));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 292, width - 32, top - 284);
                plot(svg, width, scene);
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
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function plot(svg, width, cells) {
    const pitch = Math.min(47, (width - 40) / cells[0].length, 218 / cells.length);
    cells.forEach((row, i) => row.forEach(([value, color], j) => {
        const x = width / 2 + (j - (row.length - 1) / 2) * pitch;
        const y = 172 + (i - (cells.length - 1) / 2) * pitch;
        const tone = TONES[color];
        const r = pitch * 0.45;
        drawCard(svg, x - r, y - r, 2 * r, 2 * r, tone.border, 1, tone.fill, r / 3);
        svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "font-family": FONT_MONO,
            "font-size": pitch * (String(value).length > 2 ? 0.34 : 0.46),
            "text-anchor": "middle", "dominant-baseline": "central" }, value));
    }));
}

export function trace({ text1, text2 }) {
    const m = text1.length, n = text2.length, show = playback();
    const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    function frame(i, j, match) {
        const left = Math.max(0, Math.min(j - 5, n - 8));
        const top = Math.max(0, Math.min(i - 4, m - 7));
        const cols = Array.from({ length: Math.min(n + 1, 9) }, (_, k) => left + k);
        const scene = [[["", "neutral"], ...cols.map(c => [text2[c - 1] ?? "∅", c === j ? "brass" : "indigo"])]];
        for (let r = top; r <= Math.min(top + 7, m); r++) {
            const row = [[text1[r - 1] ?? "∅", r === i ? "brass" : "indigo"]];
            for (const c of cols) {
                const source = match ? r === i - 1 && c === j - 1 :
                    (r === i && c === j - 1) || (r === i - 1 && c === j);
                const blank = r && c && (r > i || (r === i && c > j));
                row.push([blank ? "" : dp[r][c], r === i && c === j ? "emerald" : source ? "teal" : "neutral"]);
            }
            scene.push(row);
        }
        return { scene, rows: [["Prefixes", [i, j], ["brass","brass"]], ["Length", [dp[i][j]], ["emerald"]]] };
    }
    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            const match = text1[i - 1] === text2[j - 1];
            dp[i][j] = match ? dp[i - 1][j - 1] + 1 : Math.max(dp[i][j - 1], dp[i - 1][j]);
            show(match ? "MATCH" : "SKIP", match ? "Add one to the diagonal." : "Take the larger of the left and upper cells.",
                () => frame(i, j, match));
        }
    }
    return show("COMPLETE", "Longest common subsequence length · " + dp[m][n],
        () => frame(m, n, text1[m - 1] === text2[n - 1]), dp[m][n]);
}

export default {
    id: 1143, title, stageOnly: true,
    subtitle: "Match the last letters or keep the better of the two shorter prefixes.",
    fields: [
        {key: "text1", type: "text", label: "First string", placeholder: "abcde"},
        {key: "text2", type: "text", label: "Second string", placeholder: "ace"}
    ],
    presets: [
        {name: "Skip letters", input: {text1: "abcde", text2: "ace"}},
        {name: "Repeated", input: {text1: "banana", text2: "ananas"}},
        {name: "Disjoint", input: {text1: "abc", text2: "xyz"}}
    ],
    randomInput() {
        const word = () => Array.from({ length: 5 + roll(3) }, () => "abcd"[roll(4)]).join("");
        return { text1: word(), text2: word() };
    },
    code: `class Solution {
public:

    int longestCommonSubsequence(string text1, string text2) {
        int m = text1.size();
        int n = text2.size();
        vector<vector<int>> dp(m + 1, vector<int>(n + 1));

        for (int i = 1; i <= m; ++i)
            for (int j = 1; j <= n; ++j)
                dp[i][j] = text1[i - 1] == text2[j - 1]
                         ? dp[i - 1][j - 1] + 1
                         : max(dp[i][j - 1], dp[i - 1][j]);

        return dp[m][n];
    }
};`.split("\n"),
    trace
};
