import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1130. Minimum Cost Tree From Leaf Values";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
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

export function trace({ arr }) {
    const n = arr.length, show = playback();
    const dp = Array.from({ length: n }, () => Array(n).fill(-1));
    function dfs(s, e) {
        if (s >= e) return 0;
        if (dp[s][e] !== -1) return dp[s][e];
        let best = Infinity;
        for (let k = s; k < e; k++) {
            const left = dfs(s, k), right = dfs(k + 1, e);
            const a = Math.max(...arr.slice(s, k + 1));
            const b = Math.max(...arr.slice(k + 1, e + 1));
            const cost = left + right + a * b;
            best = Math.min(best, cost);
            show("SPLIT", "Interval [" + s + ", " + e + "] · split after index " + k, () => {
                const leaves = arr.slice(s, e + 1);
                return [
                    ["Leaves", leaves, leaves.map((_, i) => s + i <= k ? "indigo" : "teal")],
                    ["Maxima", [a,b], ["indigo", "teal"]],
                    ["Cost", [left + " + " + right + " + " + a + "×" + b + " = " + cost], ["brass"]],
                    ["Best", [best], ["emerald"]]
                ];
            });
        }
        dp[s][e] = best;
        show("CACHE", "Save the minimum for [" + s + ", " + e + "].", () => [
            ["Leaves", arr.slice(s, e + 1)],
            ["End", arr.slice(s, e + 1).map((_, i) => s + i)],
            ["dp[" + s + "]", dp[s].slice(s, e + 1).map((v,i) => i ? v : 0), arr.slice(s,e+1).map(() => "teal")]
        ]);
        return best;
    }
    const result = dfs(0, n - 1);
    return show("COMPLETE", "Minimum internal cost · " + result, () => [
        ["Leaves", arr], ["Cost", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1130, title, stageOnly: true,
    subtitle: "Try every split, multiply the two leaf maxima and cache the cheapest cost per interval.",
    fields: [
        { key: "arr", type: "array", label: "Leaf values", placeholder: "6,2,4" }
    ],
    presets: [
        { name: "Three leaves", input: { arr: [6,2,4] } },
        { name: "Two leaves", input: { arr: [4,11] } },
        { name: "Nested intervals", input: { arr: [7,2,5,3,6] } }
    ],
    randomInput() {
        return { arr: Array.from({ length: 3 + roll(4) }, () => 1 + roll(15)) };
    },
    code: `class Solution {
public:
    int mctFromLeafValues(vector<int>& arr) {
        int n = arr.size();
        vector<vector<int>> dp(n, vector<int>(n, -1));

        function<int(int, int)> dfs = [&](int s, int e)
        {
            if (s >= e)
                return 0;

            if (dp[s][e] != -1)
                return dp[s][e];

            int ans = INT_MAX;

            for (int k = s; k < e; ++k)
            {
                int left = dfs(s, k);
                int right = dfs(k + 1, e);
                int a = *max_element(begin(arr) + s, begin(arr) + k + 1);
                int b = *max_element(begin(arr) + k + 1, begin(arr) + e + 1);

                ans = min(ans, left + right + a * b);
            }

            return dp[s][e] = ans;
        };

        return dfs(0, n - 1);
    }
};`.split("\n"),
    trace
};
