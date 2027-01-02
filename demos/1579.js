import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1579. Remove Max Number of Edges to Keep Graph Fully Traversable";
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
        const snapshot = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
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
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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
    const show = playback();
    if (typeof edges === "string") edges = JSON.parse(edges);
    if (!Number.isInteger(n) || n < 1 || edges.some(([t, u, v]) =>
        ![1, 2, 3].includes(t) || !Number.isInteger(u) || !Number.isInteger(v) || u < 1 || u >= v || v > n))
        throw Error("Use edge types 1–3 and endpoints 1 ≤ u < v ≤ n.");
    const nodes = Array.from({ length: n + 1 }, (_, i) => i);
    const alice = [...nodes], bob = [...nodes];
    let a = n, b = n, kept = 0, current = [];
    function find(g, x) {
        let root = x;
        while (g[root] !== root) root = g[root];
        while (x !== root) {
            const next = g[x];
            g[x] = root;
            x = next;
        }
        return root;
    }
    function join(g, u, v) {
        const x = find(g, u), y = find(g, v);
        if (x === y) return 0;
        g[x] = y;
        return 1;
    }
    const rows = () => [
        ["Edge", current], ["Node", nodes.slice(1), nodes.slice(1).map(i => current.slice(1).includes(i) ? "brass" : "neutral")],
        ["Alice ↑", alice.slice(1)], ["Bob ↑", bob.slice(1)],
        ["Groups", ["Alice " + a, "Bob " + b], [a === 1 ? "emerald" : "teal", b === 1 ? "emerald" : "teal"]],
        ["Kept", [kept]]
    ];
    show("PARENTS", "Each node starts as its own parent.", rows);
    for (const [type, u, v] of [...edges].sort((x, y) => y[0] - x[0])) {
        current = [["", "Alice", "Bob", "Both"][type], u, v];
        const ra = type & 1 ? join(alice, u, v) : 0;
        const rb = type & 2 ? join(bob, u, v) : 0;
        a -= ra;
        b -= rb;
        if (ra || rb) ++kept;
        show(ra || rb ? "KEEP" : "DROP", ra || rb ? "Join groups for " + current[0] + "." : "Endpoints already connected.", rows);
    }
    current = [];
    if (a !== 1 || b !== 1) return show("DISCONNECTED", "Full traversal is impossible. Return −1.", rows, -1);
    const result = edges.length - kept;
    return show("COMPLETE", edges.length + " − " + kept + " = " + result + " removable edges", rows, result);
}

export default {
    id: 1579, title, stageOnly: true,
    subtitle: "Process shared edges first and keep each edge that joins components for either traveler.",
    fields: [
        {"key":"n","type":"number","label":"Nodes","placeholder":"4"},
        {"key":"edges","type":"text","label":"Edges [type, u, v] (JSON)","placeholder":"[[3,1,2],[3,2,3],[1,1,3],[1,2,4],[1,1,2],[2,3,4]]"}
    ],
    presets: [
        {"name":"Redundant links","input":{"n":4,"edges":"[[3,1,2],[3,2,3],[1,1,3],[1,2,4],[1,1,2],[2,3,4]]"}},
        {"name":"Disconnected","input":{"n":4,"edges":"[[3,2,3],[1,1,2],[2,3,4]]"}},
        {"name":"Shared tree","input":{"n":3,"edges":"[[3,1,2],[3,1,3]]"}}
    ],
    randomInput() {
        const n = 4, edges = [];
        for (let u = 1; u < n; ++u) {
            for (let v = u + 1; v <= n; ++v) edges.push([1 + roll(3), u, v]);
        }
        return { n, edges: JSON.stringify(edges) };
    },
    code: `class Solution {
    int find(vector<int>& g, int x)
    {
        if (g[x] != x)
            g[x] = find(g, g[x]);

        return g[x];
    }

    int join(vector<int>& g, int x, int y)
    {
        int gx = find(g, x);
        int gy = find(g, y);

        if (gx == gy)
            return 0;

        g[gx] = gy;
        return 1;
    }

public:
    int maxNumEdgesToRemove(int n, vector<vector<int>>& edges) {
        sort(begin(edges), end(edges),
            [](auto& a, auto& b)
            {
                return a[0] > b[0];
            }
        );

        vector<int> g1(n + 1), g2(n + 1);
        int c1 = n, c2 = n;
        int c0 = 0;

        for (int i = 0; i <= n; ++i)
        {
            g1[i] = i;
            g2[i] = i;
        }

        for (auto& e : edges)
        {
            int r1 = 0;
            int r2 = 0;

            if (e[0] & 1)
            {
                r1 = join(g1, e[1], e[2]);
                c1 -= r1;
            }

            if (e[0] & 2)
            {
                r2 = join(g2, e[1], e[2]);
                c2 -= r2;
            }

            c0 += r1 || r2;
        }

        if (c1 != 1 || c2 != 1)
            return -1;

        return edges.size() - c0;
    }
};`.split("\n"),
    trace
};
