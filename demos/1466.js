import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1466. Reorder Routes to Make All Paths Lead to the City Zero";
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
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ n, connections }) {
    const show = playback();
    const roads = typeof connections === "string" ? JSON.parse(connections) : connections;
    const adj = Array.from({ length: n }, () => []), bdj = adj.map(() => []);
    for (const [a, b] of roads) {
        adj[a].push(b);
        bdj[b].push(a);
    }
    const va = new Set(), vb = new Set(), path = [], flips = [];
    const build = () => [
        ["Roads", roads.map(([a, b]) => a + "→" + b)],
        ["DFS", path, path.map((_, i) => i === path.length - 1 ? "brass" : "neutral")],
        ["Seen out", [...va]], ["Seen in", [...vb]],
        ["Reverse", flips, flips.map(() => "teal")]
    ];
    function dfs(u) {
        path.push(u);
        let count = 0;
        va.add(u);
        for (const v of adj[u]) {
            if (va.has(v)) continue;
            show("OUTGOING", "Follow " + u + " → " + v + " away from the root.", build);
            count += dfs(v) + 1;
            flips.push(u + "→" + v);
            show("REVERSE", "Subtotal at " + u + " = " + count, build);
        }
        vb.add(u);
        for (const v of bdj[u]) {
            if (vb.has(v)) continue;
            show("INCOMING", "Keep " + v + " → " + u + " and explore " + v + ".", build);
            count += dfs(v);
        }
        path.pop();
        return count;
    }
    const result = dfs(0);
    return show("COMPLETE", "Reversals needed = " + result, build, result);
}

export default {
    id: 1466, title, stageOnly: true,
    subtitle: "Follow outgoing roads first, then incoming roads. Only outgoing DFS branches add one.",
    fields: [
        {"key":"n","type":"number","label":"Cities","placeholder":"6"},
        {"key":"connections","type":"text","label":"Directed roads (JSON)","placeholder":"[[0,1],[1,3],[2,3],[4,0],[4,5]]"}
    ],
    presets: [
        {"name":"Mixed roads","input":{"n":6,"connections":"[[0,1],[1,3],[2,3],[4,0],[4,5]]"}},
        {"name":"Inward","input":{"n":3,"connections":"[[1,0],[2,0]]"}},
        {"name":"Outward","input":{"n":4,"connections":"[[0,1],[0,2],[0,3]]"}}
    ],
    randomInput() {
        const n = 4 + roll(4);
        const roads = Array.from({ length: n - 1 }, (_, i) => {
            const edge = [roll(i + 1), i + 1];
            return roll(2) ? edge : edge.reverse();
        });
        return { n, connections: JSON.stringify(roads) };
    },
    code: `class Solution {
public:
    int dfs(int u, vector<vector<int>> &adj, vector<vector<int>> &bdj, vector<bool> &va, vector<bool> &vb)
    {
        int c = 0;
        va[u] = true;
        for (int v : adj[u])
            if (! va[v])
                c += dfs(v, adj, bdj, va, vb) + 1;
        vb[u] = true;
        for (int v : bdj[u])
            if (! vb[v])
                c += dfs(v, adj, bdj, va, vb);
        return c;
    }
    int minReorder(int n, vector<vector<int>>& connections) {
        vector<vector<int>> adj(n), bdj(n);
        vector<bool> va(n), vb(n);
        for (auto &e : connections)
        {
            adj[e[0]].push_back(e[1]);
            bdj[e[1]].push_back(e[0]);
        }
        return dfs(0, adj, bdj, va, vb);
    }
};`.split("\n"),
    trace
};
