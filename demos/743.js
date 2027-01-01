import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "743. Network Delay Time";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 432, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, size, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, size, h, String(value), {
                        ...TONES[tone], fontSize: width === 420 ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, width - 32, 289);
                function row(y, values, tone, h = 36) {
                    const pitch = Math.min(106, (width - 52) / values.length);
                    values.forEach((v, i) => pill(mid + (i - (values.length - 1) / 2) * pitch,
                        y, pitch - 4, v, tone(i), h));
                }
                draw({ mid, pill, row }, state);
                pill(width / 2, 391, width - 32, note, phase === "COMPLETE" ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ mid, pill, row }, { nodes, times, queue, edge, u, v }) {
    pill(mid, 103, 318, edge, "brass");
    row(161, nodes.map(x => "N" + x), i => nodes[i] === u ? "brass" : nodes[i] === v ? "teal" : "neutral");
    row(211, times, i => times[i] === "∞" ? "crimson" : "teal");
    pill(mid, 258, 210, "Arrival times", "indigo");
    pill(mid, 311, 342, "FIFO → " + (queue.join("  ") || "empty"), "brass");
}

function trace({ times, n, k }) {
    if (typeof times === "string") times = JSON.parse(times);
    if (!Number.isInteger(n) || n < 1 || !Number.isInteger(k) || k < 1 || k > n) throw Error("Check node count and source.");
    const { show, finish } = playback();
    const adj = Array.from({ length: n + 1 }, () => []);
    for (const [u, v, weight] of times) {
        if (!adj[u] || !adj[v] || !u || !v || !Number.isInteger(weight) || weight < 0) throw Error("Check endpoints and weights.");
        adj[u].push([v, weight]);
    }
    const tm = Array(n + 1).fill(Infinity), queue = [k];
    tm[k] = 0;
    let head = 0;
    const frame = (u, v, edge) => () => {
        const start = Math.max(1, Math.min(v - 3, n - 5));
        const nodes = Array.from({ length: Math.min(n, 6) }, (_, i) => start + i);
        return { u, v, edge, nodes, times: nodes.map(x => tm[x] === Infinity ? "∞" : tm[x]),
            queue: queue.slice(head, head + 7) };
    };
    show("SOURCE", "Send the signal from node " + k + ".", frame(k, k, "Start at time 0"));
    while (head < queue.length) {
        const u = queue[head++];
        show("DEQUEUE", "Inspect outgoing edges of node " + u + ".", frame(u, u, "Node " + u + " · time " + tm[u]));
        for (const [v, weight] of adj[u]) {
            const candidate = tm[u] + weight;
            const better = tm[v] > candidate;
            if (better) {
                tm[v] = candidate;
                queue.push(v);
            }
            show(better ? "RELAX" : "KEEP", better ? "Earlier arrival. Enqueue " + v + "." : "No improvement.",
                frame(u, v, u + " → " + v + "    " + tm[u] + " + " + weight + " = " + candidate));
        }
    }
    tm[0] = 0;
    const max = Math.max(...tm), result = max === Infinity ? -1 : max;
    return finish(result, result < 0 ? "Unreachable node. Return -1." : "Network delay = " + result,
        frame(k, tm.indexOf(max, 1), "Queue exhausted"));
}

export default {
    id: 743, title, stageOnly: true,
    subtitle: "Relax outgoing edges in FIFO order. Requeue a node whenever its arrival time improves.",
    fields: [
        {"key":"times","type":"text","label":"Edges [from, to, time] (JSON)","placeholder":"[[2,1,1],[2,3,1],[3,4,1]]"},
        {"key":"n","type":"number","label":"Nodes","placeholder":"4"},
        {"key":"k","type":"number","label":"Source","placeholder":"2"}
    ],
    presets: [
        {"name":"Broadcast","input":{"times":"[[2,1,1],[2,3,1],[3,4,1]]","n":4,"k":2}},
        {"name":"Faster route","input":{"times":"[[1,2,9],[1,3,1],[3,2,2],[2,4,1]]","n":4,"k":1}},
        {"name":"Unreachable","input":{"times":"[[1,2,1]]","n":3,"k":1}}
    ],
    randomInput() {
        const n = 3 + roll(4);
        const times = Array.from({ length: n - 1 }, (_, i) => [i + 1, i + 2, roll(6)]);
        times.unshift([1, n, 5 + roll(12)]);
        return { times: JSON.stringify(times), n, k: 1 };
    },
    code: `class Solution {
public:
    int networkDelayTime(vector<vector<int>>& times, int n, int k) {
        vector<vector<pair<int, int>>> adj(n + 1);

        for (auto &t : times)
            adj[t[0]].push_back({t[1], t[2]});

        queue<int> que;
        vector<int> tm(n + 1, INT_MAX);

        que.push(k);
        tm[k] = 0;

        while (que.size())
        {
            int u = que.front();
            que.pop();

            for (auto &v : adj[u])
            {
                if (tm[v.first] > tm[u] + v.second)
                {
                    tm[v.first] = tm[u] + v.second;
                    que.push(v.first);
                }
            }
        }

        // the unused/undefined node
        tm[0] = 0;
        int r = *max_element(begin(tm), end(tm));

        return r == INT_MAX ? -1 : r;
    }
};`.split("\n"),
    trace
};
