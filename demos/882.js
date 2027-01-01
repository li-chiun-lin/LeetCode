import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "882. Reachable Nodes In Subdivided Graph";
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
        const { rows, scene } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const top = 306;
                const height = top + 92 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 132);
                plot(svg, width, scene);
                const left = width === 420 ? 122 : 184;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 36 + r * 54;
                    drawPill(svg, (left + 22) / 2, y, left - 34, 30, label, TONES.indigo);
                    const pitch = (width - left - 26) / Math.max(1, cells.length);
                    (cells.length ? cells : ["∅"]).forEach((v, i) => {
                        const limit = Math.floor((pitch - 22) / 5.2);
                        const text = String(v);
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 5, 36,
                            text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                            { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                    });
                });
                drawPill(svg, width / 2, height - 35, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function plot(svg, width, { nodes, links, active }) {
    const points = new Map(nodes.map(([id], i) => {
        const angle = 2 * Math.PI * i / nodes.length - Math.PI / 2;
        return [id, [width / 2 + Math.cos(angle) * Math.min(260, width / 3), 188 + 92 * Math.sin(angle)]];
    }));
    for (const [a, b] of links) {
        if (!points.has(a) || !points.has(b)) continue;
        const [x1, y1] = points.get(a), [x2, y2] = points.get(b);
        const focus = active.includes(a) && active.includes(b);
        svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: focus ? TONES.brass.border : TONES.neutral.border,
            "stroke-width": focus ? 4 : 2 }));
    }
    for (const [id, color] of nodes) {
        const [x, y] = points.get(id);
        drawPill(svg, x, y, 50, 32, id, { ...TONES[color], fontSize: 15, strokeWidth: active.includes(id) ? 4 : 1 });
    }
}

function trace({ edges, maxMoves, n }) {
    const links = JSON.parse(edges), show = playback();
    if (!Number.isInteger(n) || n < 1 || n > 3000 || !Number.isInteger(maxMoves) || maxMoves < 0 ||
        !Array.isArray(links) || !links.every(e => Array.isArray(e) && e.length === 3 && e.every(Number.isInteger)
            && e[0] >= 0 && e[0] < e[1] && e[1] < n && e[2] >= 0)) throw Error("Check nodes, edges and moves.");
    const adj = Array.from({ length: n }, () => new Map());
    for (const [u, v, cut] of links) {
        adj[u].set(v, cut);
        adj[v].set(u, cut);
    }
    const visited = Array(n).fill(-1), heap = [[maxMoves, 0]];
    const higher = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
    function push(pair) {
        let i = heap.length;
        while (i && higher(pair, heap[(i - 1) >> 1])) {
            heap[i] = heap[(i - 1) >> 1];
            i = (i - 1) >> 1;
        }
        heap[i] = pair;
    }
    function pop() {
        const top = heap[0], last = heap.pop();
        let i = 0;
        while (2 * i + 1 < heap.length) {
            let j = 2 * i + 1;
            if (j + 1 < heap.length && higher(heap[j + 1], heap[j])) j++;
            if (!higher(heap[j], last)) break;
            heap[i] = heap[j];
            i = j;
        }
        if (heap.length) heap[i] = last;
        return top;
    }
    function build(active, rows) {
        const ids = [...new Set([...active, ...visited.slice(0, 9).keys()])].slice(0, 9).sort((a, b) => a - b);
        const nodes = ids.map(i => [i, active.includes(i) ? "brass" : visited[i] < 0 ? "neutral" : "teal"]);
        return { scene: { nodes, links: links.filter(([u, v]) => ids.includes(u) && ids.includes(v)), active }, rows };
    }
    while (heap.length) {
        const [m, u] = pop();
        if (visited[u] !== -1) continue;
        visited[u] = m;
        for (const [v, cut] of [...adj[u]].sort(([a], [b]) => a - b))
            if (m >= cut + 1 && visited[v] === -1) push([m - cut - 1, v]);
        show("SETTLE", "Crossing an edge costs its cuts plus one.", () => build([u], [
            ["Node", [u], ["brass"]], ["Moves left", [m], ["teal"]],
            ["Next", [heap.length ? heap[0][1] + " · " + heap[0][0] + " moves" : "∅"]]
        ]));
    }
    const originals = visited.filter(m => m !== -1).length;
    let ans = originals;
    for (const [u, v, cut] of links) {
        const a = Math.max(0, visited[u]), b = Math.max(0, visited[v]);
        const gain = Math.min(a + b, cut);
        ans += gain;
        show("SUBDIVISIONS", "Cap the combined reach at the number of cuts.", () => build([u, v], [
            ["Edge", [u + " ↔ " + v, cut + " cuts"], ["brass"]],
            ["Added", ["min(" + a + " + " + b + ", " + cut + ") = " + gain], ["teal"]],
            ["Reachable", [ans]]
        ]));
    }
    return show("COMPLETE", "Reachable nodes · " + ans, () => build([], [
        ["Original", [originals], ["teal"]], ["Inserted", [ans - originals]], ["Total", [ans], ["emerald"]]
    ]), ans);
}

export default {
    id: 882, title, stageOnly: true,
    subtitle: "Prioritize remaining moves, then count subdivisions reached from either end.",
    fields: [
        { key: "edges", type: "text", label: "Edges [u,v,cuts] (JSON)", placeholder: "[[0,1,10],[0,2,1],[1,2,2]]" },
        { key: "maxMoves", type: "number", label: "Move budget", placeholder: "6" },
        { key: "n", type: "number", label: "Nodes", placeholder: "3" }
    ],
    presets: [
        { name: "Two fronts", input: {"edges":"[[0,1,10],[0,2,1],[1,2,2]]","maxMoves":6,"n":3} },
        { name: "Short route", input: {"edges":"[[0,1,3],[1,2,1],[0,2,0],[2,3,2]]","maxMoves":4,"n":4} },
        { name: "Isolated start", input: {"edges":"[[1,2,4]]","maxMoves":5,"n":3} }
    ],
    randomInput() {
        const n = 3 + roll(5), edges = [];
        for (let v = 1; v < n; v++) edges.push([roll(v), v, roll(5)]);
        return { edges: JSON.stringify(edges), maxMoves: roll(10), n };
    },
    code: `class Solution {
public:
    int reachableNodes(vector<vector<int>>& edges, int maxMoves, int n) {
        map<int, map<int, int>> e;

        for (auto& x : edges)
            e[x[0]][x[1]] = e[x[1]][x[0]] = x[2];
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<int> visited(n, -1);
        priority_queue<pair<int, int>> pq;
        pq.push({maxMoves, 0});

        while (size(pq))
        {
            auto [m, u] = pq.top();
            pq.pop();

            if (visited[u] != -1)
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            visited[u] = m;

            for (auto& [v, cut] : e[u])
                if (m - cut - 1 >= 0 && visited[v] == -1)
                    pq.push({m - cut - 1, v});
        }

        int ans = 0;

        for (int i = 0; i < n; ++i)
            if (visited[i] != -1)
                ++ ans;

        for (auto& x : edges)
        {
            int a = visited[x[0]] == -1 ? 0 : visited[x[0]];
            int b = visited[x[1]] == -1 ? 0 : visited[x[1]];
            ans += min(a + b, x[2]);
        }

        return ans;
    }
};`.split("\n"),
    trace
};
