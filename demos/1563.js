import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1563. Stone Game V";
const roll = n => Math.floor(Math.random() * n);

function playback(caption = "Stone Game V") {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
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

function trace({ stoneValue: stones }) {
    if (!stones.length || stones.some(v => v <= 0)) throw Error("Enter positive stone values.");
    const show = playback(), prefix = [0];
    for (const v of stones) prefix.push(prefix.at(-1) + v);
    const dp = stones.map(() => stones.map(() => -1));
    function dfs(i, j) {
        if (i === j) return 0;
        if (dp[i][j] !== -1) return dp[i][j];
        let best = 0;
        for (let k = i + 1; k <= j; k++) {
            const l = prefix[k] - prefix[i], r = prefix[j + 1] - prefix[k];
            const extra = l < r ? dfs(i, k - 1) : l > r ? dfs(k, j) :
                Math.max(dfs(k, j), dfs(i, k - 1));
            const score = Math.min(l, r) + extra;
            best = Math.max(best, score);
            show(l === r ? "TIE" : l < r ? "KEEP LEFT" : "KEEP RIGHT",
                Math.min(l, r) + " points + " + extra + " later = " + score, () => [
                    ["Stones", stones, stones.map((_, t) => t < i || t > j ? "neutral" : t < k ? "teal" : "brass")],
                    ["Prefix", prefix, prefix.map((_, t) => [i, k, j + 1].includes(t) ? "indigo" : "neutral")],
                    ["Sums", [l, r], ["teal", "brass"]],
                    ["Interval", ["[" + i + ", " + j + "]", "cut at " + k]],
                    ["Best", [best], "emerald"]
                ]);
        }
        return dp[i][j] = best;
    }
    show("PREFIX", "Accumulate stone values from the left.", () => [["Stones", stones], ["Prefix", prefix]]);
    const result = dfs(0, stones.length - 1);
    return show("OPTIMUM", "Maximum score = " + result, () => [
        ["Stones", stones], ["Best", [result], "emerald"]
    ], result);
}

export default {
    id: 1563, title, stageOnly: true,
    subtitle: "Try every cut using prefix sums. Keep the lighter side or the better continuation on a tie.",
    fields: [
        {"key":"stoneValue","type":"array","label":"Stone values","placeholder":"6,2,3,4,5,5"}
    ],
    presets: [
        {"name":"Uneven row","input":{"stoneValue":[6,2,3,4,5,5]}},
        {"name":"Equal sides","input":{"stoneValue":[7,7,7,7]}},
        {"name":"Single stone","input":{"stoneValue":[4]}}
    ],
    randomInput() {
        return { stoneValue: Array.from({ length: 5 }, () => 1 + roll(9)) };
    },
    code: `class Solution {
public:
    int stoneGameV(vector<int>& stoneValue) {
        int n = size(stoneValue);
        vector<vector<int>> dp(n, vector<int>(n, -1));
        vector<int> prefix(n + 1);
        for (int i = 0; i < n; ++i)
            prefix[i + 1] = prefix[i] + stoneValue[i];
        function<int(int, int)> dfs = [&](int i, int j) -> int
        {
            if (i == j)
                return 0;
            if (dp[i][j] != -1)
                return dp[i][j];
            int ans = 0;
            for (int k = i + 1; k <= j; ++k)
            {
                int l = prefix[k] - prefix[i];
                int r = prefix[j + 1] - prefix[k];
                if (l < r)
                    ans = max(ans, l + dfs(i, k - 1));
                else if (l > r)
                    ans = max(ans, r + dfs(k, j));
                else
                    ans = max(ans, l + max(dfs(k, j), dfs(i, k - 1)));
            }
            return dp[i][j] = ans;
        };
        return dfs(0, n - 1);
    }
};`.split("\n"),
    trace
};
