import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1340. Jump Game V";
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
                const left = width === 420 ? 106 : 154;
                const space = width - left - 24;
                const panelY = 244;
                let top = panelY + 8;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const cols = cells.length;
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                plot(svg, width, state);
                drawCard(svg, 14, panelY, width - 28, top - panelY + 6);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 15 });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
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

function plot(svg, width, { bars, peak, start, focus, target }) {
    const pitch = (width - 36) / bars.length;
    bars.forEach((v, k) => {
        const x = 18 + (k + 0.5) * pitch, h = 10 + 110 * v / peak;
        const i = start + k;
        const tone = i === focus ? TONES.brass : i === target ? TONES.teal : TONES.indigo;
        drawCard(svg, x - pitch * 0.36, 210 - h, pitch * 0.72, h, tone.border, 1.5, tone.fill, 5);
        for (const [y, label] of [[201 - h, v], [229, i]]) {
            svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "font-family": FONT_MONO,
                "font-size": 12, "text-anchor": "middle" }, label));
        }
    });
}

function trace({ arr, d }, graph) {
    const n = arr.length, show = playback(), dp = Array(n).fill(0);
    if (!n || n > 1000 || !Number.isInteger(d) || d < 1 || d > n) throw Error("Check heights and jump limit.");
    const adj = graph ? Array.from({ length: n }, () => []) : null;
    const deg = graph ? Array(n).fill(0) : null;
    const peak = Math.max(...arr);
    let focus = 0, target = -1, best = 0;
    function build() {
        const start = Math.max(0, Math.min(focus - 3, n - 8));
        const bars = arr.slice(start, start + 8);
        const colors = bars.map((_, k) => k + start === focus ? "brass" : k + start === target ? "teal" : "neutral");
        return { bars, start, peak, focus, target, caption: (graph ? "Graph DFS" : "Direct DFS") + " · d = " + d, rows: [
            ...(graph ? [["In-degree", deg.slice(start, start + 8), colors]] : []),
            ["Memo", dp.slice(start, start + 8).map(v => v || "–"), colors],
            ["Longest", [Math.max(...dp)], "emerald"]
        ] };
    }
    function* jumps(i) {
        for (const dir of [1, -1]) {
            for (let x = 1; x <= d; x++) {
                const j = i + dir * x;
                if (j < 0 || j >= n || arr[j] >= arr[i]) break;
                yield j;
            }
        }
    }
    if (graph) {
        for (let i = 0; i < n; i++) {
            for (const j of jumps(i)) {
                adj[i].push(j);
                deg[j]++;
            }
            focus = i;
            show("BUILD", "Index " + i + " has " + adj[i].length + " downhill edges.", build);
        }
    }
    function dfs(i) {
        if (dp[i]) return dp[i];
        let m = 0;
        for (const j of graph ? adj[i] : jumps(i)) {
            focus = i;
            target = j;
            show(dp[j] ? "REUSE" : "DESCEND", "Jump " + i + " → " + j + " · " + arr[i] + " > " + arr[j], build);
            m = Math.max(m, dfs(j));
        }
        dp[i] = m + 1;
        focus = i;
        target = -1;
        show("CACHE", "Index " + i + " · 1 + " + m + " = " + dp[i] + " visits.", build);
        return dp[i];
    }
    if (graph) {
        for (let i = 0; i < n; i++) if (!deg[i]) dfs(i);
        best = Math.max(...dp);
    } else {
        for (let i = 0; i < n; i++) best = Math.max(best, dfs(i));
    }
    focus = dp.indexOf(best);
    return show("COMPLETE", "Start at " + focus + " to visit " + best + " indices.", build, best);
}

export default {
    id: 1340, title, stageOnly: true,
    subtitle: "Scan right then left until a blocker or the jump limit. Cache the longest descent from each index.",
    fields: [
        { key: "arr", type: "array", label: "Heights" },
        { key: "d", type: "number", label: "Jump limit" }
    ],
    presets: [
        { name: "Ridges", input: { arr: [6,4,14,6,8,13,9,7,10,6,12], d: 2 } },
        { name: "Equal barriers", input: { arr: [3,3,3,3], d: 2 } },
        { name: "Downhill", input: { arr: [7,6,5,4,3,2,1], d: 1 } }
    ],
    randomInput() {
        return { arr: Array.from({ length: 8 }, () => 1 + roll(15)), d: 1 + roll(4) };
    },
    approaches: [
        { name: "Build edges and search from sources", stageOnly: true, trace: input => trace(input, true), code: `class Solution {
    int dfs(vector<vector<int>> &adj, int i, vector<int> &dp)
    {
        if (dp[i])
            return dp[i];

        int m = 0;

        for (int j : adj[i])
            m = max(m, dfs(adj, j, dp));

        return dp[i] = m + 1;
    }

public:
    int maxJumps(vector<int>& arr, int d) {
        int n = arr.size();
        vector<vector<int>> adj(n);
        vector<int> deg(n);
        vector<int> dp(n);
        queue<int> que;

        for (int i = 0; i < n; ++i)
        {
            // toward right
            for (int x = 1; x <= d && i + x < n && arr[i + x] < arr[i]; ++x)
            {
                adj[i].push_back(i + x);
                ++ deg[i + x];
            }

            // toward left
            for (int x = 1; x <= d && i - x >= 0 && arr[i - x] < arr[i]; ++x)
            {
                adj[i].push_back(i - x);
                ++ deg[i - x];
            }
        }

        for (int i = 0; i < n; ++i)
            if (deg[i] == 0)
                dfs(adj, i, dp);

        return *max_element(begin(dp), end(dp));
    }
};`.split("\n") },
        { name: "Search directly with memoization", stageOnly: true, trace: input => trace(input, false), code: `class Solution {
    int dfs(vector<int>& arr, int d, int i, vector<int> &dp)
    {
        if (dp[i])
            return dp[i];

        int n = arr.size();
        int m = 0;

        for (int x = 1; x <= d && i + x < n && arr[i + x] < arr[i]; ++x)
            m = max(m, dfs(arr, d, i + x, dp));

        for (int x = 1; x <= d && i - x >= 0 && arr[i - x] < arr[i]; ++x)
            m = max(m, dfs(arr, d, i - x, dp));

        return dp[i] = m + 1;
    }

public:
    int maxJumps(vector<int>& arr, int d) {
        int n = arr.size();
        vector<int> dp(n);
        int m = 0;

        for (int i = 0; i < n; ++i)
            m = max(m, dfs(arr, d, i, dp));

        return m;
    }
};`.split("\n") }
    ]
};
