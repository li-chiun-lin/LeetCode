import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "947. Most Stones Removed with Same Row or Column";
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
                const left = width === 420 ? 110 : 168;
                const height = 370 + rows.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                plot(svg, width, graph);
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 315 + r * 56;
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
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

function plot(svg, width, { a, group, focus }) {
    const axis = k => [...new Set(a.map(p => p[k]))].sort((a, b) => a - b);
    const xs = axis(0), ys = axis(1);
    const dx = Math.min(95, (width - 86) / xs.length), dy = Math.min(56, 196 / ys.length);
    const x = v => width / 2 + (xs.indexOf(v) - (xs.length - 1) / 2) * dx;
    const y = v => 174 - (ys.indexOf(v) - (ys.length - 1) / 2) * dy;
    for (const k of [0, 1]) {
        const lines = new Map();
        for (const p of a) {
            if (!lines.has(p[k])) lines.set(p[k], []);
            lines.get(p[k]).push(p[1 - k]);
        }
        for (const [v, points] of lines) {
            const lo = Math.min(...points), hi = Math.max(...points);
            svg.appendChild(svgEl("line", { x1: x(k ? lo : v), x2: x(k ? hi : v),
                y1: y(k ? v : lo), y2: y(k ? v : hi), stroke: TONES.indigo.border, "stroke-width": 2 }));
        }
    }
    const size = Math.min(dx - 3, dy - 3, 36);
    a.forEach(([u, v], i) => {
        const color = !group[i] ? "neutral" : ["teal", "indigo", "emerald", "crimson"][(group[i] - 1) % 4];
        const tone = i === focus ? TONES.brass : TONES[color];
        if (size >= 23) drawPill(svg, x(u), y(v), size, size, i, tone);
        else svg.appendChild(svgEl("circle", { cx: x(u), cy: y(v), r: Math.max(1, size / 2), fill: tone.fg }));
    });
}

function trace({ stones }, bfs) {
    const a = JSON.parse(stones);
    if (!Array.isArray(a) || !a.length || !a.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger))
        || new Set(a.map(String)).size !== a.length) throw Error("Enter distinct coordinate pairs.");
    const show = playback(), n = a.length, adj = a.map(() => []), group = Array(n).fill(0);
    const frontier = [];
    let count = 0, focus = -1;
    function build() {
        return {
            graph: { a, group, focus },
            rows: [
                [bfs ? "Queue" : "Path", bfs ? frontier.slice(0, 6) : frontier.slice(-6), ["indigo"]],
                ["Groups", [count], ["teal"]]
            ]
        };
    }
    for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++)
            if (a[i][0] === a[j][0] || a[i][1] === a[j][1]) {
                adj[i].push(j);
                adj[j].push(i);
            }
    show("LINK", "Numbers identify stones in input order.", build);
    function dfs(u) {
        frontier.push(u);
        focus = u;
        show("DFS", "Visit stone " + u + " in group " + count + ".", build);
        for (const v of adj[u]) {
            if (group[v]) continue;
            group[v] = count;
            dfs(v);
        }
        frontier.pop();
    }
    for (let i = 0; i < n; i++) {
        if (group[i]) continue;
        group[i] = ++count;
        if (!bfs) {
            dfs(i);
            continue;
        }
        frontier.push(i);
        while (frontier.length) {
            focus = frontier.shift();
            for (const v of adj[focus]) {
                if (group[v]) continue;
                group[v] = count;
                frontier.push(v);
            }
            show("BFS", "Expand stone " + focus + " and queue new neighbors.", build);
        }
    }
    focus = -1;
    return show("COMPLETE", n + " stones − " + count + " groups = " + (n - count) + " removable", build, n - count);
}

export default {
    id: 947, title, stageOnly: true,
    subtitle: "Connect stones sharing a row or column. One stone must remain in each component.",
    fields: [
        {"key":"stones","type":"text","label":"Stone coordinates (JSON)","placeholder":"[[0,0],[0,1],[1,0],[1,2],[2,1],[2,2]]"}
    ],
    presets: [
        {"name":"Branch","input":{"stones":"[[0,0],[0,1],[1,0],[1,2],[2,1],[2,2]]"}},
        {"name":"Islands","input":{"stones":"[[0,0],[0,2],[1,1],[2,0],[2,2]]"}},
        {"name":"Single","input":{"stones":"[[3,4]]"}}
    ],
    randomInput() {
        const cells = Array.from({ length: 16 }, (_, i) => [i >> 2, i % 4]);
        return { stones: JSON.stringify(Array.from({ length: 7 }, () => cells.splice(roll(cells.length), 1)[0])) };
    },
    approaches: [{
        name: "C++ · DFS",
        subtitle: "Follow each branch recursively.",
        code: `class Solution {
    void dfs(int u, vector<vector<int>>& adj, vector<bool>& visited)
    {
        for (int v : adj[u])
            if (! visited[v])
            {
                visited[v] = true;
                dfs(v, adj, visited);
            }
    }
public:
    int removeStones(vector<vector<int>>& stones) {
        int n = stones.size();
        vector<vector<int>> adj(n);
        vector<bool> visited(n);
        int cnt = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            for (int j = i + 1; j < n; ++j)
                if (stones[i][0] == stones[j][0] || stones[i][1] == stones[j][1])
                {
                    adj[i].push_back(j);
                    adj[j].push_back(i);
                }
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            if (! visited[i])
            {
                ++ cnt;
                visited[i] = true;
                dfs(i, adj, visited);
            }
\x20\x20\x20\x20\x20\x20\x20\x20
        return n - cnt;
    }
};`.split("\n"),
        trace: input => trace(input, false)
    }, {
        name: "C++ · BFS",
        subtitle: "Explore each component in queue order.",
        code: `class Solution {
public:
    int removeStones(vector<vector<int>>& stones) {
        int n = stones.size();
        vector<vector<int>> adj(n);
        vector<bool> visited(n);
        int cnt = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            for (int j = i + 1; j < n; ++j)
                if (stones[i][0] == stones[j][0] || stones[i][1] == stones[j][1])
                {
                    adj[i].push_back(j);
                    adj[j].push_back(i);
                }
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            if (visited[i])
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ++ cnt;
            visited[i] = true;

            queue<int> que;
            que.push(i);

            while (que.size())
            {
                int u = que.front();
                que.pop();

                for (int v : adj[u])
                    if (! visited[v])
                    {
                        visited[v] = true;
                        que.push(v);
                    }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return n - cnt;
    }
};`.split("\n"),
        trace: input => trace(input, true)
    }]
};
