import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1443. Minimum Time to Collect All Apples in a Tree";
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

function trace({ n, edges, hasApple }) {
    const show = playback();
    if (typeof edges === "string") edges = JSON.parse(edges);
    if (typeof hasApple === "string") hasApple = JSON.parse(hasApple);

    if (!Number.isInteger(n) || n < 1 || edges.length !== n - 1 || hasApple.length !== n ||
        hasApple.some(v => typeof v !== "boolean")) throw Error("Supply n flags and n − 1 edges.");
    const apple = [...hasApple], adj = Array.from({ length: n }, () => []);
    const degree = Array(n).fill(0), count = Array(n).fill(0);
    degree[0] = 1;
    for (const [a, b] of edges) {
        if (!adj[a] || !adj[b] || a === b) throw Error("Check vertex numbers.");
        adj[a].push(b);
        adj[b].push(a);
        degree[a]++;
        degree[b]++;
    }
    const nodes = adj.map((_, i) => i), queue = nodes.filter(i => degree[i] === 1);
    let head = 0, u = -1, v = -1;
    const build = () => {
        const colors = nodes.map(i => i === u ? "brass" : i === v ? "teal" : "neutral");
        return [
            ["Vertex", nodes, colors],
            ["Degree", degree, colors],
            ["Apple", apple.map(a => a ? "Yes" : "·"), apple.map(a => a ? "emerald" : "neutral")],
            ["Edges", count, colors],
            ["Queue", queue.slice(head)]
        ];
    };
    show("LEAVES", "An extra degree keeps vertex 0 until last.", build);
    while (head < queue.length) {
        u = queue[head++];
        for (v of adj[u]) {
            if (apple[u]) {
                apple[v] = true;
                count[v] += count[u] + 1;
            }
            if (--degree[v] === 1) queue.push(v);
            show(apple[u] ? "PROPAGATE" : "PRUNE", u + " → " + v + " adds " + (apple[u] ? count[u] + 1 : 0) + " edges to vertex " + v + ".", build);
        }
    }
    if (head !== n) throw Error("Edges must form a tree.");
    u = -1;
    v = 0;
    return show("COMPLETE", count[0] + " × 2 = " + count[0] * 2 + " seconds round trip.", build, count[0] * 2);
}

export default {
    id: 1443, title, stageOnly: true,
    subtitle: "Queue leaves first. Each apple-bearing branch contributes its edge count plus one to its neighbor.",
    fields: [
        {"key":"n","type":"number","label":"Vertices","placeholder":"5"},
        {"key":"edges","type":"text","label":"Undirected edges (JSON)","placeholder":"[[0,1],[1,2],[1,3],[0,4]]"},
        {"key":"hasApple","type":"text","label":"Apple flags (JSON)","placeholder":"[false,false,true,true,false]"}
    ],
    presets: [
        {"name":"Shared path","input":{"n":5,"edges":"[[0,1],[1,2],[1,3],[0,4]]","hasApple":"[false,false,true,true,false]"}},
        {"name":"No apples","input":{"n":3,"edges":"[[1,0],[2,1]]","hasApple":"[false,false,false]"}},
        {"name":"Root alone","input":{"n":1,"edges":"[]","hasApple":"[true]"}}
    ],
    randomInput() {
        const n = 6;
        const edges = Array.from({ length: n - 1 }, (_, i) => [roll(i + 1), i + 1]);
        return { n, edges: JSON.stringify(edges), hasApple: JSON.stringify(Array.from({ length: n }, () => !roll(3))) };
    },
    code: `class Solution {
public:
    int minTime(int n, vector<vector<int>>& edges, vector<bool>& hasApple) {
        vector<vector<int>> adj(n);
        vector<int> deg(n);
        vector<int> cnt(n);

        // a small trick to avoid the root been considered as an intermediate node.
        deg[0] = 1;

        for (auto &e : edges)
        {
            adj[e[0]].push_back(e[1]);
            adj[e[1]].push_back(e[0]);
            ++ deg[e[0]];
            ++ deg[e[1]];
        }

        queue<int> que;

        for (int i = 0; i < n; ++i)
            if (deg[i] == 1)
                que.push(i);

        while (que.size())
        {
            int u = que.front();
            que.pop();

            for (int v : adj[u])
            {
                if (hasApple[u])
                {
                    hasApple[v] = true;
                    cnt[v] += cnt[u] + 1;
                }

                if (-- deg[v] == 1)
                    que.push(v);
            }
        }

        return cnt[0] * 2;
    }
};`.split("\n"),
    trace
};
