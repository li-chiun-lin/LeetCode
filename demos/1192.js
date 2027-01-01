import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1192. Critical Connections in a Network";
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
        const { rows, graph } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 340;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                plot(svg, width, graph);
                drawCard(svg, 16, 326, width - 32, top - 318);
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


function plot(svg, width, { nodes, colors, edges, bridges }) {
    const points = new Map(nodes.map((v,i) => {
        const a = 2 * Math.PI * i / nodes.length;
        return [v, [width/2 + 134*Math.sin(a), 193 - 104*Math.cos(a)]];
    }));
    for (const [a,b] of edges) {
        const [x1,y1] = points.get(a), [x2,y2] = points.get(b);
        const critical = bridges.some(([u,v]) => u === a && v === b || u === b && v === a);
        svg.appendChild(svgEl("line", { x1,y1,x2,y2, stroke: critical ? TONES.crimson.fg : TONES.neutral.border,
            "stroke-width": critical ? 5 : 2 }));
    }
    nodes.forEach((v,i) => drawPill(svg, ...points.get(v), 48, 34, v, { ...TONES[colors[i]], fontSize: 15 }));
}


function trace({ n, connections }) {
    const edges = typeof connections === "string" ? JSON.parse(connections) : connections;
    const show = playback(), adj = Array.from({ length: n }, () => []);
    for (const [u,v] of edges) {
        adj[u].push(v);
        adj[v].push(u);
    }
    const disc = Array(n).fill(0), low = disc.slice(), parent = Array(n).fill(-1);
    const stack = [], bridges = [];
    let time = 0;
    function build(u, v) {
        const nodes = n <= 10 ? [...adj.keys()] : [...new Set([u,v,...stack.slice(-5).map(f => f.u)])];
        const colors = nodes.map(i => i === u ? "brass" : i === v ? "indigo" : disc[i] ? "teal" : "neutral");
        return {
            graph: { nodes, colors, edges: n <= 10 ? edges : edges.filter(([a,b]) => nodes.includes(a) && nodes.includes(b)),
                bridges: n <= 10 ? bridges : bridges.filter(([a,b]) => nodes.includes(a) && nodes.includes(b)) },
            rows: [["Server", nodes, colors], ["Discovery", nodes.map(i => disc[i] || "·"), colors],
                ["Low", nodes.map(i => low[i] || "·"), colors],
                [bridges.length > 6 ? "Last 6" : "Bridges", bridges.slice(-6).map(e => e.join("–")), Array(6).fill("crimson")]]
        };
    }
    function visit(u) {
        disc[u] = low[u] = ++time;
        stack.push({ u, next: 0 });
        show("DISCOVER", "Server " + u + " gets timestamp " + time + ".", () => build(u,u));
    }
    for (let root = 0; root < n; root++) {
        if (disc[root]) continue;
        visit(root);
        while (stack.length) {
            const frame = stack.at(-1), u = frame.u;
            if (frame.next < adj[u].length) {
                const v = adj[u][frame.next++];
                if (!disc[v]) {
                    parent[v] = u;
                    visit(v);
                } else if (v !== parent[u]) {
                    low[u] = Math.min(low[u], disc[v]);
                    show("VISITED", "Update low[" + u + "] using discovery[" + v + "].", () => build(u,v));
                }
                continue;
            }
            // Resume the parent immediately after its recursive call.
            stack.pop();
            const p = parent[u];
            if (p < 0) continue;
            low[p] = Math.min(low[p], low[u]);
            const bridge = low[u] > disc[p];
            if (bridge) bridges.push([p,u]);
            show(bridge ? "BRIDGE" : "RETURN", "Child low " + low[u] + (bridge ? " > " : " ≤ ") + "parent discovery " + disc[p], () => build(p,u));
        }
    }
    return show("COMPLETE", "Critical connections · " + bridges.length, () => build(...(bridges.at(-1) ?? [0,0])), bridges);
}

export default {
    id: 1192, title, stageOnly: true,
    subtitle: "A tree edge is critical when its child cannot reach the parent or an earlier ancestor through another path.",
    fields: [
        { key: "n", type: "number", label: "Servers", placeholder: "4" },
        { key: "connections", type: "text", label: "Undirected edges (JSON)", placeholder: "[[0,1],[1,2],[2,0],[1,3]]" }
    ],
    presets: [
        { name: "Triangle and tail", input: { n: 4, connections: "[[0,1],[1,2],[2,0],[1,3]]" } },
        { name: "Cycle", input: { n: 4, connections: "[[0,1],[1,2],[2,3],[3,0]]" } },
        { name: "Chain", input: { n: 5, connections: "[[0,1],[1,2],[2,3],[3,4]]" } }
    ],
    randomInput() {
        const n = 4 + roll(5), edges = Array.from({ length: n-1 }, (_,i) => [i,i+1]);
        edges.push([0, 2 + roll(n-2)]);
        return { n, connections: JSON.stringify(edges) };
    },
    code: `class Solution {
    int cnt = 0;
    void dfs(int u, vector<bool> &visited, vector<int> &disc, vector<int> &low, vector<int> &parent,
             vector<vector<int>> &adj, vector<vector<int>> &ret)
    {
        visited[u] = true;
        disc[u] = low[u] = ++ cnt;

        for (int v : adj[u])
        {
            if (! visited[v])
            {
                parent[v] = u;

                dfs(v, visited, disc, low, parent, adj, ret);

                low[u] = min(low[u], low[v]);

                if (low[v] > disc[u])
                    ret.push_back({u, v});
            }
            else if (v != parent[u])
            {
                low[u] = min(low[u], disc[v]);
            }
        }

    }

public:
    vector<vector<int>> criticalConnections(int n, vector<vector<int>>& connections) {
        vector<bool> visited(n);
        vector<int> disc(n), low(n), parent(n, -1);
        vector<vector<int>> adj(n), ret;

        for (auto &c : connections)
        {
            adj[c[0]].push_back(c[1]);
            adj[c[1]].push_back(c[0]);
        }

        for (int i = 0; i < n; ++i)
        {
            if (visited[i])
                continue;

            dfs(i, visited, disc, low, parent, adj, ret);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
