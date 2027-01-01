import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

const title = "834. Sum of Distances in Tree";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const offset = state.points.length ? 204 : 0;
                const height = 158 + offset + state.rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral") =>
                    drawPill(svg, x, y, w, 34, String(text), { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                if (offset) plot(svg, width, state, pill);
                const left = width === 420 ? 106 : 164;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = 102 + offset + r * 58;
                    pill((left + 22) / 2, y, left - 34, label, "indigo");
                    const pitch = (width - left - 26) / (values.length || 1);
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal");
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

function plot(svg, width, { points, pairs, u, v, rows }, pill) {
    const nodes = points.map(([x, y]) => [width / 2 + x, 168 + y]);
    for (const [a, b] of pairs) {
        const [x1, y1] = nodes[a], [x2, y2] = nodes[b];
        svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: TONES.neutral.border, "stroke-width": 2 }));
    }
    if (v != null) {
        const [x, y] = nodes[u], [a, b] = nodes[v];
        const t = 21 / Math.hypot(a - x, b - y);
        drawArrowSegment(svg, nodes[u], [a + (x - a) * t, b + (y - b) * t], TONES.brass.fg);
    }
    nodes.forEach(([x, y], i) => pill(x, y, 36, i, rows[0][2][i]));
}

function trace({ n, edges }) {
    const pairs = typeof edges === "string" ? JSON.parse(edges) : edges;
    if (!Number.isInteger(n) || n < 1 || n > 30000 || pairs.length !== n - 1)
        throw Error("Enter a tree with n − 1 edges.");
    const adj = Array.from({ length: n }, () => []), show = playback();
    for (const [a, b] of pairs) {
        if (![a, b].every(v => Number.isInteger(v) && adj[v])) throw Error("Invalid node.");
        adj[a].push(b);
        adj[b].push(a);
    }
    const cnt = Array(n).fill(1), ans = Array(n).fill(0), visited = Array(n).fill(false);
    const queue = [], parent = Array(n).fill(-1);
    // Place small trees in DFS order around an ellipse to avoid crossing edges.
    const points = [];
    if (n <= 6) {
        let order = 0;
        const place = u => {
            const angle = order++ * 2 * Math.PI / n;
            points[u] = n === 1 ? [0, 0] : [142 * Math.sin(angle), -76 * Math.cos(angle)];
            for (const v of adj[u]) if (!points[v]) place(v);
        };
        place(0);
    }
    let head = 0;
    const build = (u, v) => () => {
        const ids = Array.from({ length: Math.min(6, n) }, (_, i) => i);
        for (const id of [u, v]) if (id != null && !ids.includes(id)) {
            const slot = ids[5] === u ? 4 : 5;
            ids[slot] = id;
        }
        const colors = ids.map(i => i === v ? "brass" : i === u ? "teal" : visited[i] ? "emerald" : "neutral");
        return { points, pairs: points.length ? pairs : [], u, v, rows: [
            ["Node", ids, colors],
            ["Size", ids.map(i => cnt[i]), colors],
            ["Sum", ids.map(i => ans[i]), colors],
            ["Queue", [queue.slice(head, head + 6).join(" → ") || "∅"], ["indigo"]]
        ] };
    };
    show("ROOT", "Each node starts with size 1 and sum 0.", build(0));
    // A frame remembers the next neighbor, just like the recursive DFS.
    const stack = [{ u: 0, next: 0 }];
    while (stack.length) {
        const frame = stack.at(-1), u = frame.u;
        if (frame.next < adj[u].length) {
            const v = adj[u][frame.next++];
            if (v === parent[u]) continue;
            if (v === 0 || parent[v] !== -1) throw Error("Edges must form a tree.");
            parent[v] = u;
            stack.push({ u: v, next: 0 });
            continue;
        }
        stack.pop();
        const p = parent[u];
        if (p < 0) continue;
        cnt[p] += cnt[u];
        ans[p] += ans[u] + cnt[u];
        show("POSTORDER", u + " → " + p + " · add " + ans[u] + " + " + cnt[u], build(u, p));
    }
    visited[0] = true;
    queue.push(0);
    while (head < queue.length) {
        const u = queue[head++];
        for (const v of adj[u]) {
            if (visited[v]) continue;
            ans[v] = ans[u] - cnt[v] + n - cnt[v];
            visited[v] = true;
            queue.push(v);
            show("REROOT", u + " → " + v + " · " + cnt[v] + " closer, " + (n - cnt[v]) + " farther", build(u, v));
        }
    }
    return show("COMPLETE", n > 6 ? "Distance sums · first six nodes" : "Distance sums from every node.", build(), ans);
}

export default {
    id: 834, title, stageOnly: true,
    subtitle: "Accumulate subtree sizes and distances in postorder, then reroot breadth first.",
    fields: [
        { key: "n", type: "number", label: "Nodes" },
        { key: "edges", type: "string", label: "Tree edges (JSON)" }
    ],
    presets: [
        { name: "Branches", input: {"n":6,"edges":"[[0,1],[0,2],[2,3],[2,4],[2,5]]"} },
        { name: "Path", input: {"n":4,"edges":"[[0,1],[1,2],[2,3]]"} },
        { name: "Singleton", input: {"n":1,"edges":"[]"} }
    ],
    randomInput() {
        const n = 4 + roll(3);
        return { n, edges: JSON.stringify(Array.from({ length: n - 1 }, (_, i) => [roll(i + 1), i + 1])) };
    },
    code: `class Solution {
    void dfs(int u, int p, vector<vector<int>>& adj, vector<int>& cnt, vector<int>& ans)
    {
        for (int v : adj[u])
        {
            if (v == p)
                continue;

            dfs(v, u, adj, cnt, ans);

            cnt[u] += cnt[v];
            ans[u] += ans[v] + cnt[v];
        }
    }

public:
    vector<int> sumOfDistancesInTree(int n, vector<vector<int>>& edges) {
        vector<vector<int>> adj(n);
        vector<int> cnt(n, 1), ans(n);

        for (auto& e : edges)
        {
            adj[e[0]].push_back(e[1]);
            adj[e[1]].push_back(e[0]);
        }

        dfs(0, -1, adj, cnt, ans);

        vector<bool> visited(n);
        queue<int> que;

        que.push(0);
        visited[0] = true;

        while (que.size())
        {
            int u = que.front();
            que.pop();

            for (int v : adj[u])
            {
                if (visited[v])
                    continue;

                ans[v] = ans[u] - cnt[v] + n - cnt[v];

                visited[v] = true;
                que.push(v);
            }
        }

        return ans;
    }
};`.split("\n"),
    trace
};
