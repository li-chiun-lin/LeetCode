import { createAtelierCanvas, drawAtelierHeader, drawPill, svgEl, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1319. Number of Operations to Make Network Connected";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 408;
                const svg = createAtelierCanvas(width, height, note);
                plot(svg, width, state);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 119, 33, 206, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function plot(svg, width, { n, edges, groups, focus, queue }) {
    const start = Math.max(0, Math.min((focus ?? 0) - 6, n - 12));
    const size = Math.min(n, 12);
    const points = new Map();
    for (let i = 0; i < size; i++) {
        const angle = 2 * Math.PI * i / size;
        points.set(start + i, [width / 2 + 146 * Math.sin(angle), 185 - 103 * Math.cos(angle)]);
    }
    for (const [a, b] of edges) {
        if (!points.has(a) || !points.has(b)) continue;
        const [x1, y1] = points.get(a), [x2, y2] = points.get(b);
        const tone = a === focus || b === focus ? TONES.brass : TONES.neutral;
        svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: tone.border, "stroke-width": 2 }));
    }
    for (const [id, [x, y]] of points) {
        const tone = id === focus ? TONES.brass : !groups[id] ? TONES.neutral
            : [TONES.teal, TONES.indigo, TONES.emerald][(groups[id] - 1) % 3];
        drawPill(svg, x, y, 52, 34, id, { ...tone, fontFamily: FONT_MONO, fontSize: 16 });
    }
    const label = queue.length ? "Queue front · " + queue.join(" → ") : n + " computers · " + edges.length + " cables";
    drawPill(svg, width / 2, 326, width - 60, 28, label, TONES.indigo);
}

function trace({ n, connections }) {
    const edges = typeof connections === "string" ? JSON.parse(connections) : connections;
    if (!Number.isInteger(n) || n < 1 || n > 100000 || !Array.isArray(edges)
        || !edges.every(e => Array.isArray(e) && e.length === 2 && e.every(v => Number.isInteger(v) && v >= 0 && v < n)))
        throw Error("Use computer pairs numbered from 0 to n − 1.");
    const show = playback();
    if (edges.length < n - 1) return show("SHORTFALL", "Need at least " + (n - 1) + " cables. Return −1.",
        () => ({ caption: edges.length + " cables", n, edges, groups: [], queue: [] }), -1);
    const adj = Array.from({ length: n }, () => []);
    for (const [a, b] of edges) {
        adj[a].push(b);
        adj[b].push(a);
    }
    const visited = Array(n).fill(false), groups = [];
    let count = 0;
    const build = (focus, queue = []) => ({
        caption: "Components · " + count, n, edges, groups: groups.slice(), focus, queue
    });
    for (let i = 0; i < n; i++) {
        if (visited[i]) continue;
        count++;
        groups[i] = count;
        const queue = [i];
        for (let head = 0; head < queue.length; head++) {
            const u = queue[head];
            for (const v of adj[u]) {
                if (visited[v]) continue;
                visited[v] = true;
                groups[v] = count;
                queue.push(v);
            }
            show("BFS", "Visit " + u + " · " + (queue.length - head - 1) + " waiting.", () => build(u, queue.slice(head + 1, head + 7)));
        }
    }
    return show("COMPLETE", count + " components need " + (count - 1) + " cable moves.", () => build(), count - 1);
}

export default {
    id: 1319, title, stageOnly: true,
    subtitle: "Check the cable budget, then count connected components with a queue.",
    fields: [
        {"key":"n","type":"number","label":"Computers","placeholder":"4"},
        {"key":"connections","type":"text","label":"Connections (JSON)","placeholder":"[[0,1],[0,2],[1,2]]"}
    ],
    presets: [
        {"name":"Spare cable","input":{"n":4,"connections":"[[0,1],[0,2],[1,2]]"}},
        {"name":"Shortfall","input":{"n":5,"connections":"[[0,1],[1,2]]"}},
        {"name":"Chain","input":{"n":4,"connections":"[[0,1],[1,2],[2,3]]"}}
    ],
    randomInput() {
        const n = 4 + roll(5), edges = [[0, 1]];
        for (let i = 2; i < n; i++) {
            for (let j = 0; j < i; j++) if (roll(3) === 0) edges.push([j, i]);
        }
        return { n, connections: JSON.stringify(edges) };
    },
    code: `class Solution {
public:
    int makeConnected(int n, vector<vector<int>>& connections) {
        if (connections.size() < n - 1)
            return -1;

        vector<bool> visited(n);
        vector<vector<int>> adj(n);
        int cnt = 0;

        for (auto& e : connections)
        {
            adj[e[0]].push_back(e[1]);
            adj[e[1]].push_back(e[0]);
        }

        for (int i = 0; i < n; ++i)
        {
            if (visited[i])
                continue;

            ++ cnt;

            queue<int> que;
            que.push(i);

            while (que.size())
            {
                int u = que.front();
                que.pop();

                for (int v : adj[u])
                {
                    if (! visited[v])
                    {
                        visited[v] = true;
                        que.push(v);
                    }
                }
            }
        }

        return cnt - 1;
    }
};`.split("\n"),
    trace
};
