import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1514. Path with Maximum Probability";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 282;
                const bands = rows.slice(1).map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                plot(svg, width, rows[0]);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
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


function plot(svg, width, { n, edges, succProb, u, v }) {
    const nodes = Array.from({ length: n }, (_, i) => {
        const angle = 2 * Math.PI * i / n - Math.PI / 2;
        return [width / 2 + Math.min(width * 0.34, 220) * Math.cos(angle), 175 + 80 * Math.sin(angle)];
    });
    edges.forEach(([a, b], i) => {
        const [x1, y1] = nodes[a], [x2, y2] = nodes[b];
        const active = (a === u && b === v) || (b === u && a === v);
        svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: active ? TONES.brass.fg : TONES.indigo.border, "stroke-width": active ? 4 : 2 }));
        drawPill(svg, (x1 + x2) / 2, (y1 + y2) / 2, 48, 22, fmt(succProb[i]), { ...TONES[active ? "brass" : "neutral"], fontSize: 12 });
    });
    nodes.forEach(([x, y], i) => drawPill(svg, x, y, 34, 34, String(i),
        { ...TONES[i === u ? "brass" : i === v ? "teal" : "indigo"], fontSize: 15 }));
}

const fmt = x => String(+x.toPrecision(6));

function trace({ n, edges, succProb, start, end }) {
    if (typeof edges === "string") edges = JSON.parse(edges);
    const valid = x => Number.isInteger(x) && x >= 0 && x < n;
    if (!Number.isInteger(n) || !valid(start) || !valid(end) || !Array.isArray(edges) ||
        edges.length !== succProb.length || edges.some(e => !Array.isArray(e) || e.length !== 2 || !e.every(valid)) ||
        succProb.some(p => !Number.isFinite(p) || p < 0 || p > 1)) throw Error("Check nodes, edges and probabilities.");
    const show = playback("FIFO relaxation");
    const adj = Array.from({ length: n }, () => []);
    edges.forEach(([u, v], i) => {
        adj[u].push([v, succProb[i]]);
        adj[v].push([u, succProb[i]]);
    });
    const prob = Array(n).fill(0), queue = [start];
    prob[start] = 1;
    let head = 0;
    function build(u, v) {
        return () => [
            { n, edges, succProb, u, v, end },
            ["Best", prob.map((p, i) => i + " → " + fmt(p)), prob.map((_, i) => i === u ? "brass" : i === v ? "teal" : "neutral")],
            ["Queue", queue.slice(head), "indigo"],
            ["Goal " + end, [fmt(prob[end])], "emerald"]
        ];
    }
    show("START", "Start at node " + start + " with probability 1.", build(start));
    while (head < queue.length) {
        const u = queue[head++];
        for (const [v, weight] of adj[u]) {
            const candidate = prob[u] * weight;
            const better = prob[v] < candidate;
            if (better) {
                prob[v] = candidate;
                queue.push(v);
            }
            show(better ? "ENQUEUE" : "KEEP", u + " → " + v + " gives " + fmt(prob[u]) + " × " + fmt(weight) + " = " + fmt(candidate), build(u, v));
        }
    }
    return show("COMPLETE", "Best probability to " + end + " = " + fmt(prob[end]), build(end), prob[end]);
}

export default {
    id: 1514, title, stageOnly: true,
    subtitle: "Multiply along each edge. Requeue a neighbor whenever its best probability improves.",
    fields: [
        {"key":"n","type":"number","label":"Nodes","placeholder":"3"},
        {"key":"edges","type":"text","label":"Edges (JSON)","placeholder":"[[0,2],[0,1],[1,2]]"},
        {"key":"succProb","type":"array","label":"Success probabilities","placeholder":"0.2,0.5,0.5"},
        {"key":"start","type":"number","label":"Start","placeholder":"0"},
        {"key":"end","type":"number","label":"End","placeholder":"2"}
    ],
    presets: [
        {"name":"Better detour","input":{"n":3,"edges":"[[0,2],[0,1],[1,2]]","succProb":[0.2,0.5,0.5],"start":0,"end":2}},
        {"name":"Disconnected","input":{"n":3,"edges":"[[0,1]]","succProb":[0.8],"start":0,"end":2}},
        {"name":"Zero chance","input":{"n":2,"edges":"[[0,1]]","succProb":[0],"start":1,"end":0}}
    ],
    randomInput() {
        return { n: 4, edges: "[[0,1],[1,2],[2,3],[0,3],[0,2]]",
            succProb: Array.from({ length: 5 }, () => roll(11) / 10), start: 0, end: 3 };
    },
    code: `class Solution {
public:
    double maxProbability(int n, vector<vector<int>>& edges, vector<double>& succProb, int start, int end) {
        vector<vector<pair<int, double>>> adj(n);
        
        for (int i = 0; i < edges.size(); ++i)
        {
            adj[edges[i][0]].push_back({edges[i][1], succProb[i]});
            adj[edges[i][1]].push_back({edges[i][0], succProb[i]});
        }
        
        vector<double> prob(n);
        queue<int> que;
        
        que.push(start);
        prob[start] = 1;
        
        while (que.size())
        {
            int u = que.front();
            que.pop();
            
            for (auto &v : adj[u])
            {
                if (prob[v.first] < prob[u] * v.second)
                {
                    prob[v.first] = prob[u] * v.second;
                    que.push(v.first);
                }
            }
        }
        
        return prob[end];
    }
};`.split("\n"),
    trace
};
