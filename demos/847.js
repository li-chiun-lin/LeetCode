import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "847. Shortest Path Visiting All Nodes";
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
        const { rows, plot } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + 212 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPlot(svg, width, plot);
                drawCard(svg, 16, 64 + 212, width - 32, height - 352);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 106 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 212 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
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

function drawPlot(svg, width, { graph, u, mask }) {
    const points = graph.map((_, i) => {
        const angle = 2 * Math.PI * i / graph.length;
        return [width / 2 + 142 * Math.sin(angle), 161 - 81 * Math.cos(angle)];
    });
    graph.forEach((neighbors, i) => {
        const [x1, y1] = points[i];
        for (const j of neighbors) if (i < j) {
            const [x2, y2] = points[j];
            svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: TONES.indigo.border, "stroke-width": 2 }));
        }
    });
    points.forEach(([x, y], i) => drawPill(svg, x, y, 42, 38, i,
        { ...(i === u ? TONES.brass : mask & (1 << i) ? TONES.teal : TONES.neutral), fontSize: 17 }));
}

function trace({ graph }) {
    graph = JSON.parse(graph);
    const n = graph.length;
    if (!Array.isArray(graph) || !n || n > 12 || !graph.every(row => Array.isArray(row) &&
        row.every(v => Number.isInteger(v) && v >= 0 && v < n))) throw Error("Enter valid adjacency lists for 1–12 nodes.");
    const show = playback(), end = (1 << n) - 1, queue = [];
    const visited = graph.map(() => new Set());
    let head = 0, distance = 0, u = -1, mask = 0;
    const bits = m => m.toString(2).padStart(n, "0");
    const build = () => ({ plot: { graph, u, mask }, rows: [
        ["Distance", [distance], ["teal"]],
        ["Mask", [bits(mask)], ["brass"]],
        ["Queue", queue.slice(head, head + 3).map(([v, m]) => v + "·" + bits(m))]
    ] });
    if (n === 1) {
        u = 0;
        mask = 1;
        return show("COMPLETE", "Single vertex · 0 edges", build, 0);
    }
    for (let i = 0; i < n; ++i) {
        queue.push([i, 1 << i]);
        visited[i].add(1 << i);
    }
    show("SEED", "Queue each start with its own bit set.", build);
    while (head < queue.length) {
        const stop = queue.length;
        ++distance;
        while (head < stop) {
            [u, mask] = queue[head++];
            for (const v of graph[u]) {
                const next = mask | (1 << v);
                if (next === end) {
                    u = v;
                    mask = next;
                    return show("COMPLETE", "Full mask reached in " + distance + " edges.", build, distance);
                }
                if (!visited[v].has(next)) {
                    visited[v].add(next);
                    queue.push([v, next]);
                }
            }
            show("EXPAND", "From " + u + ", queue unseen states at distance " + distance + ".", build);
        }
    }
    return show("COMPLETE", "No covering walk · −1", build, -1);
}

export default {
    id: 847, title, stageOnly: true,
    subtitle: "Start at every vertex. Visit each distinct pair of vertex and seen mask once.",
    fields: [
        {"key":"graph","label":"Adjacency lists (JSON)","type":"text","placeholder":"[[1,2,3],[0],[0],[0]]"}
    ],
    presets: [
        {"name":"Star","input":{"graph":"[[1,2,3],[0],[0],[0]]"}},
        {"name":"Line","input":{"graph":"[[1],[0,2],[1,3],[2]]"}},
        {"name":"Triangle","input":{"graph":"[[1,2],[0,2],[0,1]]"}}
    ],
    randomInput() {
        const graph = Array.from({ length: 2 + roll(5) }, () => []);
        for (let i = 1; i < graph.length; i++) {
            const j = roll(i);
            graph[i].push(j);
            graph[j].push(i);
        }
        return { graph: JSON.stringify(graph) };
    },
    code: `class Solution {
public:
    int shortestPathLength(vector<vector<int>>& graph) {
        if (graph.size() == 1)
            return 0;

        int n = graph.size();
        int end = (1 << n) - 1;
        vector<vector<bool>> visited(n, vector<bool>(end));
        queue<pair<int, int>> que;
        int c = 0;
        int s = 0;

        for (int i = 0; i < n; ++i)
        {
            que.push({i, 1 << i});
            visited[i][1 << i] = true;
        }

        while (s = que.size())
        {
            ++ c;

            while (s --)
            {
                int u = que.front().first;
                int m = que.front().second;
                que.pop();

                for (int v : graph[u])
                {
                    int mm = m | (1 << v);

                    if (mm == end)
                        return c;

                    if (! visited[v][mm])
                    {
                        visited[v][mm] = true;
                        que.push({v, mm});
                    }
                }
            }
        }

        return -1;
    }
};`.split("\n"),
    trace
};
