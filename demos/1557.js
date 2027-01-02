import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1557. Minimum Number of Vertices to Reach All Nodes";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 110 : 160;
                const space = width - left - 28;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * (mobile ? 9 : 10) + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 16, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (steps.length >= 100) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function trace({ n, edges }) {
    const show = playback();
    if (!Number.isInteger(n) || n < 1 || n > 100000) throw Error("Use 1 to 100000 vertices.");
    const pairs = typeof edges === "string" ? JSON.parse(edges) : edges;
    const vertices = Array.from({ length: n }, (_, i) => i);
    const ds = [...vertices], roots = new Set();
    let path = [];
    const sorted = () => [...roots].sort((a, b) => a - b);
    const build = () => [
        ["Vertex", vertices, vertices.map(v => path.includes(v) ? "brass" : "neutral")],
        ["Parent", ds, ds.map((p, i) => p === i ? "teal" : "neutral")],
        ["Chain", path], ["Roots", sorted(), sorted().map(() => "emerald")]
    ];
    show("INIT", "Each vertex starts as its own parent.", build);
    for (const pair of pairs) {
        if (!Array.isArray(pair) || pair.length !== 2 || pair.some(v => !Number.isInteger(v) || v < 0 || v >= n))
            throw Error("Use pairs of valid vertex numbers.");
        const [u, v] = pair;
        ds[v] = u;
        path = [v, u];
        show("ASSIGN", "Edge " + u + " → " + v + " sets parent[" + v + "] to " + u + ".", build);
    }
    for (const i of vertices) {
        let x = i;
        path = [x];
        while (ds[x] !== x) {
            x = ds[x];
            path.push(x);
            if (path.length > n) throw Error("Use an acyclic graph.");
        }
        roots.add(x);
        show("FIND", "Follow parents from " + i + " to root " + x + ".", build);
    }
    path = [];
    return show("COMPLETE", "Return distinct roots in increasing order.", build, sorted());
}

export default {
    id: 1557, title, stageOnly: true,
    subtitle: "Assign each destination its latest parent, follow parent chains and sort the distinct roots.",
    fields: [
        {"key":"n","type":"number","label":"Vertices","placeholder":"6"},
        {"key":"edges","type":"text","label":"Directed edges (JSON)","placeholder":"[[0,1],[0,2],[2,5],[3,4],[4,2]]"}
    ],
    presets: [
        {"name":"Shared child","input":{"n":6,"edges":"[[0,1],[0,2],[2,5],[3,4],[4,2]]"}},
        {"name":"Descending","input":{"n":4,"edges":"[[3,2],[2,1],[1,0]]"}},
        {"name":"Isolated","input":{"n":3,"edges":"[]"}}
    ],
    randomInput() {
        const n = 5 + roll(3), edges = [[0, 1]];
        for (let v = 2; v < n; v++)
            for (let u = 0; u < v; u++)
                if (roll(3) === 0) edges.push([u, v]);
        return { n, edges: JSON.stringify(edges) };
    },
    code: `class Solution {
public:
    int find(int x, vector<int> &ds)
    {
        if (x == ds[x])
            return x;

        return find(ds[x], ds);
    }

    vector<int> findSmallestSetOfVertices(int n, vector<vector<int>>& edges) {
        vector<int> ret;
        vector<int> ds(n);

        // init disjoint sets.
        for (int i = 0; i < n; ++i)
            ds[i] = i;

        // join sets.
        for (auto &e : edges)
            ds[e[1]] = e[0];

        set<int> ss;

        // we only need to keep one element for each disjoint set.
        for (int i = 0;i < n; ++i)
            ss.insert(find(i, ds));

        return vector<int>(ss.begin(), ss.end());
    }
};`.split("\n"),
    trace
};
