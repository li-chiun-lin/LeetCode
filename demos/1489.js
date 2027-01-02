import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1489. Find Critical and Pseudo-Critical Edges in Minimum Spanning Tree";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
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
                    const limit = Math.floor((w - 14) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 14, width === 420 ? 14 : 17) });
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

function trace({ n, edges }) {
    if (typeof edges === "string") edges = JSON.parse(edges);
    if (!Array.isArray(edges) || edges.some(e => !Array.isArray(e) || e.length !== 3 ||
        !e.every(Number.isInteger) || e[0] < 0 || e[1] < 0 || e[0] >= n || e[1] >= n || e[0] === e[1]))
        throw Error("Enter triples with two distinct vertices and an integer weight.");
    const sorted = edges.map((e, i) => [...e, i]).sort((a, b) => a[2] - b[2]);
    const show = playback(), critical = [], pseudo = [], inf = 1e9;
    function mst(skip = -1, force = -1) {
        const parent = Array.from({ length: n }, (_, i) => i), used = new Set();
        function find(x) {
            if (parent[x] !== x) parent[x] = find(parent[x]);
            return parent[x];
        }
        let weight = 0;
        function join(i) {
            const [u, v, w] = sorted[i], a = find(u), b = find(v);
            if (a === b) return;
            parent[a] = b;
            weight += w;
            used.add(i);
        }
        if (force !== -1) join(force);
        for (let i = 0; i < sorted.length; i++) if (i !== skip) join(i);
        if (parent.some((_, i) => find(i) !== find(0))) weight = inf;
        return { weight, used };
    }
    const base = mst();
    if (base.weight === inf) throw Error("Supply a connected graph.");
    function rows(tree, test = -1) {
        const colors = sorted.map((_, i) => i === test ? tree.used.has(i) ? "brass" : "crimson" :
            tree.used.has(i) ? "teal" : "neutral");
        return [
            ["ID", sorted.map(e => e[3]), colors],
            ["Edge", sorted.map(([u, v]) => u + "–" + v), colors],
            ["Weight", sorted.map(e => e[2]), colors],
            ["Cost", ["Base " + base.weight, tree.weight === inf ? "Disconnected" : "Trial " + tree.weight]],
            ["Critical", critical, critical.map(() => "emerald")], ["Pseudo", pseudo, pseudo.map(() => "brass")]
        ];
    }
    show("KRUSKAL", "Teal edges form a minimum spanning tree.", rows(base));
    for (const [i, edge] of sorted.entries()) {
        const id = edge[3], without = mst(i);
        if (base.weight < without.weight) {
            critical.push(id);
            show("SKIP #" + id, without.weight === inf ? "Removing this bridge disconnects the graph." :
                "The cost rises. This edge is critical.", rows(without, i));
        } else {
            show("SKIP #" + id, "The minimum cost holds without this edge.", rows(without, i));
            const forced = mst(-1, i);
            if (forced.weight === base.weight) pseudo.push(id);
            show("FORCE #" + id, forced.weight === base.weight ? "An optimal tree can also include this edge." :
                "Forcing this edge raises the cost.", rows(forced, i));
        }
    }
    return show("COMPLETE", "Report original IDs in weight order.", rows(base), [critical, pseudo]);
}

export default {
    id: 1489, title, stageOnly: true,
    subtitle: "Compare Kruskal weights after skipping each edge and forcing each noncritical edge.",
    fields: [
        {"key":"n","type":"number","label":"Vertices","placeholder":"5"},
        {"key":"edges","type":"text","label":"Edges [u,v,weight] (JSON)","placeholder":"[[0,1,1],[1,2,1],[2,3,2],[0,3,2],[0,4,3],[3,4,3],[1,4,6]]"}
    ],
    presets: [
        {"name":"Mixed roles","input":{"n":5,"edges":"[[0,1,1],[1,2,1],[2,3,2],[0,3,2],[0,4,3],[3,4,3],[1,4,6]]"}},
        {"name":"Equal cycle","input":{"n":4,"edges":"[[0,1,1],[1,2,1],[2,3,1],[0,3,1]]"}},
        {"name":"Bridges","input":{"n":3,"edges":"[[1,2,4],[0,1,2]]"}}
    ],
    randomInput() {
        const n = 4 + roll(2), edges = [];
        for (let i = 1; i < n; i++) edges.push([i - 1, i, 1 + roll(3)]);
        edges.push([0, n - 1, 1 + roll(3)], [0, 2, 1 + roll(3)]);
        return { n, edges: JSON.stringify(edges) };
    },
    code: `class Solution {
    int find(vector<int>& g, int x)
    {
        if (g[x] != x)
            g[x] = find(g, g[x]);

        return g[x];
    }

    void join(vector<int>& g, int x, int y)
    {
        int gx = find(g, x);
        int gy = find(g, y);

        if (gx != gy)
            g[gx] = gy;
    }

    int mst(int n, vector<vector<int>>& edges, int skip = -1, int obligate = -1)
    {
        vector<int> g(n);
        iota(begin(g), end(g), 0);
        int w = 0;

        if (obligate != -1)
        {
            w += edges[obligate][2];
            join(g, edges[obligate][0], edges[obligate][1]);
        }

        for (int i = 0; i < edges.size(); ++i)
        {
            if (i == skip || find(g, edges[i][0]) == find(g, edges[i][1]))
                continue;

            join(g, edges[i][0], edges[i][1]);
            w += edges[i][2];
        }

        // check connectness
        for (int i = 0; i < n; ++i)
            if (find(g, i) != find(g, 0))
                return 1e9;

        return w;
    }

public:
    vector<vector<int>> findCriticalAndPseudoCriticalEdges(int n, vector<vector<int>>& edges) {
        int m = edges.size();

        // keep the original index
        for (int i = 0; i < m; ++i)
            edges[i].push_back(i);

        sort(begin(edges), end(edges),
            [](vector<int>& a, vector<int>& b)
            {
                return a[2] < b[2];
            });

        int w0 = mst(n, edges);
        vector<vector<int>> ret(2);

        for (int i = 0; i < m; ++i)
        {
            if (w0 < mst(n, edges, i))
                ret[0].push_back(edges[i][3]);
            else if (w0 == mst(n, edges, -1, i))
                ret[1].push_back(edges[i][3]);
        }
        return ret;
    }
};`.split("\n"),
    trace
};
