import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "787. Cheapest Flights Within K Stops";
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
                const left = width === 420 ? 120 : 184;
                const space = width - left - 26;
                let bottom = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["—"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += 44 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, bottom + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 56);
                for (const { label, cells, colors, cols, top } of bands) {
                    drawPill(svg, left / 2 + 10, top + 21, left - 34, 30, label, { ...TONES.indigo, fontSize: width === 420 ? 13 : 16 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 21 + 44 * Math.floor(i / cols), pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, bottom + 42, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ n, flights, src, dst, k }) {
    const edges = typeof flights === "string" ? JSON.parse(flights) : flights;
    const show = playback();
    let cost = Array(n).fill(Infinity);
    cost[src] = 0;
    const prices = list => list.map(x => x === Infinity ? "∞" : x);
    const rows = (tmp, u, v) => [
        ["City", cost.map((_, i) => i), cost.map((_, i) => i === dst ? "teal" : "neutral")],
        ["Previous", prices(cost), cost.map((_, i) => i === u ? "brass" : "neutral")],
        ["Next", prices(tmp), tmp.map((_, i) => i === v ? "teal" : "neutral")]
    ];
    for (let i = 0; i <= k; i++) {
        const tmp = cost.slice();
        show("ROUND " + (i + 1), "Copy costs before allowing one more flight.", () => rows(tmp));
        for (const [u, v, price] of edges) {
            if (cost[u] === Infinity) continue;
            tmp[v] = Math.min(tmp[v], cost[u] + price);
            show("RELAX", u + " → " + v + " offers " + cost[u] + " + " + price + ". Keep " + tmp[v] + ".", () => rows(tmp, u, v));
        }
        cost = tmp;
    }
    const answer = cost[dst] === Infinity ? -1 : cost[dst];
    return show(answer < 0 ? "UNREACHABLE" : "CHEAPEST", "Return " + answer + " for city " + dst + ".", () => [
        ["City", cost.map((_, i) => i)], ["Final cost", prices(cost), cost.map((_, i) => i === dst ? "teal" : "neutral")]
    ], answer);
}

export default {
    id: 787, title, stageOnly: true,
    subtitle: "Relax flights from the previous cost array for exactly k + 1 rounds.",
    fields: [
        {"key":"n","type":"number","label":"Cities","placeholder":"3"},
        {"key":"flights","type":"text","label":"Flights (JSON)","placeholder":"[[0,1,100],[1,2,100],[0,2,500]]"},
        {"key":"src","type":"number","label":"Source","placeholder":"0"},
        {"key":"dst","type":"number","label":"Destination","placeholder":"2"},
        {"key":"k","type":"number","label":"Stop limit","placeholder":"1"}
    ],
    presets: [
        {"name":"One stop","input":{"n":3,"flights":"[[0,1,100],[1,2,100],[0,2,500]]","src":0,"dst":2,"k":1}},
        {"name":"Direct only","input":{"n":3,"flights":"[[0,1,100],[1,2,100],[0,2,500]]","src":0,"dst":2,"k":0}},
        {"name":"Too far","input":{"n":4,"flights":"[[0,1,20],[1,2,30],[2,3,10]]","src":0,"dst":3,"k":1}}
    ],
    randomInput() {
        const flights = [[0,1],[0,2],[1,2],[1,3],[2,3]].map(edge => [...edge, 10 + roll(90)]);
        return { n: 4, flights: JSON.stringify(flights), src: 0, dst: 3, k: roll(3) };
    },
    code: `class Solution {
public:
    int findCheapestPrice(int n, vector<vector<int>>& flights, int src, int dst, int k) {
        vector<int> cost(n, INT_MAX);
        cost[src] = 0;

        for (int i = 0; i <= k; ++i)
        {
            vector<int> tmp = cost;

            for (auto& f : flights)
                if (cost[f[0]] != INT_MAX)
                    tmp[f[1]] = min(tmp[f[1]], cost[f[0]] + f[2]);

            cost = tmp;
        }

        return cost[dst] == INT_MAX ? -1 : cost[dst];
    }
};`.split("\n"),
    trace
};
