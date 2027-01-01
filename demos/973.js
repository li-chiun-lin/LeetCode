import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "973. K Closest Points to Origin";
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
                const left = width === 420 ? 100 : 166;
                const room = width - left - 26;
                let top = 304;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const values = cells.length ? cells : ["∅"];
                    const size = Math.max(38, ...values.map(v => 19 + String(v).length * 7));
                    const cols = Math.min(values.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 20;
                    top += 42 * Math.ceil(values.length / cols) + 10;
                    return { label, values, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 70, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 54);
                plot(svg, width, state);
                for (const { label, values, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = room / cols;
                    values.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 42 * Math.floor(i / cols), pitch - 4, 35, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, top + 39, width - 32, 40, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function plot(svg, width, { points, colors, radius }) {
    const cx = width / 2, cy = 185;
    const scale = 100 / points.reduce((m, [x,y]) => Math.max(m, Math.hypot(x,y)), 1);
    for (const [dx, dy] of [[150,0], [0,108]])
        svg.appendChild(svgEl("line", { x1: cx-dx, y1: cy-dy, x2: cx+dx, y2: cy+dy, stroke: TONES.neutral.border }));
    svg.appendChild(svgEl("circle", { cx, cy, r: radius * scale, fill: "none",
        stroke: TONES.teal.border, "stroke-dasharray": "4 4" }));
    points.forEach(([x,y], i) => svg.appendChild(svgEl("circle", {
        cx: cx + x*scale, cy: cy - y*scale, r: colors[i] === "brass" ? 7 : 5, fill: TONES[colors[i]].fg
    })));
}

function trace({ points, k }) {
    const data = JSON.parse(points);
    if (!Array.isArray(data) || !data.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger)) ||
        !Number.isInteger(k) || k < 1 || k > data.length) throw Error("Enter integer pairs and 1 ≤ k ≤ point count.");
    const heap = [], output = [], show = playback();
    const compare = (a, b) => a.d - b.d || a.x - b.x || a.y - b.y;
    function push(p) {
        let i = heap.length;
        while (i && compare(p, heap[(i-1)>>1]) > 0) {
            heap[i] = heap[(i-1)>>1];
            i = (i-1)>>1;
        }
        heap[i] = p;
    }
    function pop() {
        const top = heap[0], tail = heap.pop();
        if (heap.length) {
            let i = 0;
            while (2*i + 1 < heap.length) {
                let child = 2*i + 1;
                if (heap[child+1] && compare(heap[child+1], heap[child]) > 0) child++;
                if (compare(tail, heap[child]) >= 0) break;
                heap[i] = heap[child];
                i = child;
            }
            heap[i] = tail;
        }
        return top;
    }
    const colors = data.map(() => "neutral");
    function build() {
        return { points: data, colors, radius: Math.sqrt(heap[0]?.d ?? 0), rows: [
            ["Heap d²", heap.slice(0, 6).map(p => p.d), ["teal"]],
            ["Output", output.slice(-6).map(p => "(" + p + ")"), output.slice(-6).map(() => "emerald")]
        ] };
    }
    data.forEach(([x,y], i) => {
        const d = x*x + y*y;
        const full = heap.length === k, keep = !full || d < heap[0].d;
        if (keep) {
            push({ d, x, y, i });
            if (full) colors[pop().i] = "neutral";
        }
        colors[i] = "brass";
        show(keep ? full ? "REPLACE" : "PUSH" : "SKIP", "(" + x + "," + y + ") · d² = " + d + " · keep " + k, build);
        colors[i] = keep ? "teal" : "neutral";
    });
    while (heap.length) {
        const p = pop();
        output.push([p.x, p.y]);
        colors[p.i] = "emerald";
        show("POP", "Emit the farthest remaining point · d² = " + p.d, build);
    }
    return show("COMPLETE", k + " nearest points in heap removal order.", build, output);
}

export default {
    id: 973, title, stageOnly: true,
    subtitle: "Keep the closest k points in a max-heap ordered by squared distance, x, then y.",
    fields: [
        {"key":"points","type":"text","label":"Points (JSON)","placeholder":"[[3,3],[5,-1],[-2,4],[1,1]]"},
        {"key":"k","type":"number","label":"Points to keep","placeholder":"2"}
    ],
    presets: [
        {"name":"Replace farthest","input":{"points":"[[3,3],[5,-1],[-2,4],[1,1]]","k":2}},
        {"name":"Equal distances","input":{"points":"[[1,2],[-2,1],[3,4]]","k":2}},
        {"name":"Origin","input":{"points":"[[2,-3],[0,0],[1,1]]","k":1}}
    ],
    randomInput() {
        const points = Array.from({ length: 6 }, (_, i) =>
            [(6 - i) * (roll(2) ? 1 : -1), roll(3) - 1]);
        return { points: JSON.stringify(points), k: 1 + roll(4) };
    },
    code: `class Solution {
public:
    vector<vector<int>> kClosest(vector<vector<int>>& points, int k) {
        priority_queue< vector<int> > pq;
        vector<vector<int>> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto &p : points)
        {
            int d = (p[0] * p[0]) + (p[1] * p[1]);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (pq.size() < k)
                pq.push({d, p[0], p[1]});
            else if (d < pq.top()[0])
            {
                pq.push({d, p[0], p[1]});
                pq.pop();
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        while (pq.size())
        {
            ret.push_back({pq.top()[1], pq.top()[2]});
            pq.pop();
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
