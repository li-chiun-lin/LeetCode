import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1129. Shortest Path with Alternating Colors";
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

export function trace({ n, redEdges, blueEdges }) {
    if (!Number.isInteger(n) || n < 1 || n > 100) throw Error("Use 1 to 100 nodes.");
    const show = playback(), tones = ["crimson", "indigo"];
    const adj = [redEdges, blueEdges].map(raw => {
        const list = Array.from({ length: n }, () => []);
        for (const [u,v] of JSON.parse(raw)) {
            if (!Number.isInteger(u) || !Number.isInteger(v) || !list[u] || !list[v])
                throw Error("Edge endpoints must be node indices.");
            list[u].push(v);
        }
        return list;
    });
    const dst = [Array(n).fill(-1), Array(n).fill(-1)];
    const queue = [[0,0], [0,1]];
    let head = 0, level = 0;
    function build(focus, edge, result) {
        const start = Math.max(0, Math.min(focus - 3, n - 8));
        const nodes = dst[0].slice(start, start + 8).map((_, i) => start + i);
        const pending = queue.slice(head, head + 6);
        return [
            edge ?? ["Start", [0, 0], tones],
            ["Node", nodes, nodes.map(i => i === focus ? "brass" : "neutral")],
            ...dst.map((row, c) => [c ? "Blue" : "Red", nodes.map(i => row[i]), nodes.map(() => tones[c])]),
            result ? ["Shortest", nodes.map(i => result[i] ?? "·"), nodes.map(() => "emerald")] :
                ["Queue", pending.map(([u]) => u), pending.map(([,c]) => tones[c])]
        ];
    }
    show("SEED", "Both colors may arrive at node 0 initially.", () => build(0));
    while (head < queue.length) {
        const stop = queue.length;
        level++;
        while (head < stop) {
            const [u,last] = queue[head++];
            const c = 1 - last;
            for (const v of adj[c][u]) {
                if (dst[c][v] !== -1) continue;
                dst[c][v] = level;
                queue.push([v,c]);
                show("DISCOVER", "First " + (c ? "blue" : "red") + " arrival at " + v + " · distance " + level,
                    () => build(v, ["Edge", [u + " → " + v], [tones[c]]]));
            }
        }
    }
    const result = [0];
    for (let i = 1; i < n; i++) {
        const r = dst[0][i], b = dst[1][i];
        result[i] = r === -1 ? b : b === -1 ? r : Math.min(r, b);
        show("MERGE", "Node " + i + " · shortest distance " + result[i], () =>
            build(i, ["Compare", [r, b], tones], result));
    }
    return show("COMPLETE", "Start at zero. Unreachable nodes keep −1.", () =>
        build(0, ["Reached", [result.filter(d => d >= 0).length + " / " + n]], result), result);
}

export default {
    id: 1129, title, stageOnly: true,
    subtitle: "Run breadth-first search from both starting colors and track distances by arrival color.",
    fields: [
        { key: "n", type: "number", label: "Node count", placeholder: "3" },
        { key: "redEdges", type: "text", label: "Red edges (JSON)", placeholder: "[[0,1],[1,2]]" },
        { key: "blueEdges", type: "text", label: "Blue edges (JSON)", placeholder: "[]" }
    ],
    presets: [
        { name: "Blocked chain", input: { n: 3, redEdges: "[[0,1],[1,2]]", blueEdges: "[]" } },
        { name: "Alternating chain", input: { n: 4, redEdges: "[[0,1],[2,3]]", blueEdges: "[[1,2]]" } },
        { name: "Loop unlocks path", input: { n: 3, redEdges: "[[0,1],[1,2]]", blueEdges: "[[1,1]]" } },
        { name: "Two arrivals", input: { n: 4, redEdges: "[[0,1],[1,3]]", blueEdges: "[[0,1],[1,2]]" } }
    ],
    randomInput() {
        const n = 3 + roll(5);
        const edges = () => JSON.stringify(Array.from({ length: n }, () => [roll(n), roll(n)]));
        return { n, redEdges: edges(), blueEdges: edges() };
    },
    code: `class Solution {
public:
# define RED 0
# define BLUE 1
    vector<int> shortestAlternatingPaths(int n, vector<vector<int>>& redEdges, vector<vector<int>>& blueEdges) {
        vector<vector<vector<int>>> adj(2, vector<vector<int>>(n));
        vector<int> ret(n);
        vector<vector<int>> dst(2, vector<int>(n, -1));
        queue<pair<int, int>> que;
        int s = 0;
        int cnt = 0;

        // build two adjacent list
        for (auto &e : redEdges)
            adj[RED][e[0]].push_back(e[1]);

        for (auto &e : blueEdges)
            adj[BLUE][e[0]].push_back(e[1]);

        // we start from \`0', and the color could be RED or BLUE.
        que.push({0, RED});
        que.push({0, BLUE});

        // BFS
        while (s = que.size())
        {
            ++ cnt;

            while (s --)
            {
                int u = que.front().first;
                int opposite_color = 1 - que.front().second;
                que.pop();

                for (int v : adj[opposite_color][u])
                {
                    // already viisted
                    if (dst[opposite_color][v] != -1)
                        continue;

                    dst[opposite_color][v] = cnt;
                    que.push({v, opposite_color});
                }
            }
        }

        ret[0] = 0;

        for (int i = 1; i < n; ++i)
        {
            // if node i is unreachable from node 0 using RED edges,
            if (dst[RED][i] == -1)
                ret[i] = dst[BLUE][i];
            // if node i is unreachable using BLUE edges,
            else if (dst[BLUE][i] == -1)
                ret[i] = dst[RED][i];
            // if node i is reachable whether using RED or BLUE edges,
            else
                ret[i] = min(dst[RED][i], dst[BLUE][i]);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
