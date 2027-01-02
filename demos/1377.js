import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1377. Frog Position After T Seconds";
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

function trace({ n, edges, t, target }) {
    const show = playback(), adj = Array.from({ length: n + 1 }, () => []);
    if (target < 1 || target > n || !Number.isInteger(target)) throw Error("Choose a target in the tree.");
    for (const [a, b] of typeof edges === "string" ? JSON.parse(edges) : edges) {
        adj[a].push(b);
        adj[b].push(a);
    }
    const prob = Array(n + 1).fill(0), seen = new Set([1]), queue = [1];
    prob[1] = 1;
    const vertices = adj.slice(1).map((_, i) => i + 1);
    const format = p => Number(p.toPrecision(5));
    function rows(u, children = []) {
        const tones = vertices.map(v => v === u ? "brass" : children.includes(v) ? "teal"
            : v === target ? "emerald" : "neutral");
        return [["Vertex", vertices, tones], ["Chance", prob.slice(1).map(format), tones],
            ["Queue", queue], ["Target", [target, format(prob[target])], ["emerald", "emerald"]]];
    }
    show("START", "All probability starts at vertex 1.", rows(1));
    for (let sec = 1; sec <= t && queue.length; sec++) {
        for (let count = queue.length; count > 0; count--) {
            const u = queue.shift(), children = adj[u].filter(v => !seen.has(v));
            for (const v of children) {
                seen.add(v);
                queue.push(v);
                prob[v] = prob[u] / children.length;
            }
            if (children.length) prob[u] = 0;
            show("SECOND " + sec, children.length ? "Split vertex " + u + " across " + children.length + " choices."
                : "Leaf " + u + " keeps its probability.", rows(u, children));
        }
    }
    return show("COMPLETE", "P(" + target + ") after " + t + " s = " + format(prob[target]), rows(), prob[target]);
}

export default {
    id: 1377, title, stageOnly: true,
    subtitle: "Split probability across unvisited neighbors each second. Leaves retain their share.",
    fields: [
        {"key":"n","type":"number","label":"Vertices","placeholder":"7"},
        {"key":"edges","type":"text","label":"Edges (JSON)","placeholder":"[[1,2],[1,3],[1,7],[2,4],[2,6],[3,5]]"},
        {"key":"t","type":"number","label":"Seconds","placeholder":"2"},
        {"key":"target","type":"number","label":"Target","placeholder":"4"}
    ],
    presets: [
        {"name":"Two jumps","input":{"n":7,"edges":"[[1,2],[1,3],[1,7],[2,4],[2,6],[3,5]]","t":2,"target":4}},
        {"name":"Passed through","input":{"n":3,"edges":"[[1,2],[2,3]]","t":3,"target":2}},
        {"name":"Stay put","input":{"n":1,"edges":"[]","t":5,"target":1}}
    ],
    randomInput() {
        const n = 4 + roll(4);
        const edges = Array.from({ length: n - 1 }, (_, i) => [1 + roll(i + 1), i + 2]);
        return { n, edges: JSON.stringify(edges), t: 1 + roll(4), target: 1 + roll(n) };
    },
    code: `class Solution {
public:
    double frogPosition(int n, vector<vector<int>>& edges, int t, int target) {
        vector<double> prob(n + 1);
        vector<bool> visited(n + 1);
        vector<vector<int>> adj(n + 1);

        for (auto& e : edges)
        {
            adj[e[0]].push_back(e[1]);
            adj[e[1]].push_back(e[0]);
        }

        visited[1] = true;
        prob[1] = 1;

        queue<int> que;
        que.push(1);

        while (size(que) && t --)
        {
            int s = size(que);

            while (s --)
            {
                auto u = que.front();
                que.pop();
                int cnt = 0;

                for (auto v : adj[u])
                    if (! visited[v])
                        ++ cnt;

                for (auto v : adj[u])
                    if (! visited[v])
                    {
                        visited[v] = true;
                        que.push(v);
                        prob[v] = prob[u] / cnt;
                    }

                if (cnt)
                    prob[u] = 0;
            }
        }

        return prob[target];
    }
};`.split("\n"),
    trace
};
