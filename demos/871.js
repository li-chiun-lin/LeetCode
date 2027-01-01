import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "871. Minimum Number of Refueling Stops";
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
                const left = width === 420 ? 100 : 158;
                let y = 72 + state.space;
                const bands = state.rows.map(([label, values, tones = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const span = width - left - 24;
                    const size = Math.max(36, ...cells.map(v => 20 + String(v).length * 8));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(span / size)));
                    const top = y;
                    y += 46 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, tones, top, cols, pitch: span / cols };
                });
                const svg = createAtelierCanvas(width, y + 74, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 116, 33, 196, 28, state.caption, TONES.indigo);
                drawCard(svg, 14, 58, width - 28, y - 52);
                plot(svg, width, state);
                for (const { label, cells, tones, top, cols, pitch } of bands) {
                    drawPill(svg, left / 2 + 9, top + 21, left - 28, 30, label, TONES.indigo);
                    cells.forEach((v, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        const cy = top + Math.floor(i / cols) * 46 + 21;
                        drawPill(svg, x, cy, Math.min(240, pitch - 4), 36, v, {
                            ...TONES[tones[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                }
                drawPill(svg, width / 2, y + 39, width - 30, 40, note, {
                    ...TONES[done ? "emerald" : "teal"], fontSize: width === 420 ? 14 : 17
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

function route({ target, startFuel, stations }) {
    const stops = typeof stations === "string" ? JSON.parse(stations) : stations;
    if (!Array.isArray(stops) || !stops.every(([x, fuel], i) =>
        Number.isInteger(x) && x > (stops[i-1]?.[0] ?? 0) && x < target && Number.isInteger(fuel) && fuel > 0))
        throw Error("Enter increasing station positions before the destination and positive fuel amounts.");
    return { target, startFuel, stops };
}

function plot(svg, width, { target, stops, position }) {
    const x = mile => 40 + (width - 80) * mile / target;
    svg.appendChild(svgEl("line", { x1: 40, x2: width - 40, y1: 100, y2: 100,
        stroke: TONES.indigo.border, "stroke-width": 3 }));
    for (const mile of [0, ...stops.map(s => s[0]), target]) {
        svg.appendChild(svgEl("circle", { cx: x(mile), cy: 100, r: 5, fill: TONES.indigo.fg }));
    }
    svg.appendChild(svgEl("circle", { cx: x(position), cy: 100, r: 9, fill: TONES.brass.fg }));
    drawPill(svg, 70, 130, 80, 24, "Start", TONES.indigo);
    drawPill(svg, width - 84, 130, 120, 24, target, TONES.emerald);
}

function dynamic(input) {
    const { target, startFuel, stops } = route(input);
    const show = playback(), dp = Array(stops.length + 1).fill(0);
    dp[0] = startFuel;
    let position = 0, focus = 0;
    function build() {
        const start = Math.max(0, focus - 5);
        const reach = dp.slice(start, start + 6);
        return { caption: "Mile " + position, space: 86, position, stops, target, rows: [
            ["Stops", reach.map((_, i) => start+i), reach.map((_, i) => start+i === focus ? "brass" : "neutral")],
            ["Reach", reach, reach.map(v => v >= target ? "emerald" : v ? "teal" : "neutral")]
        ] };
    }
    show("INITIALIZE", "Zero stops can cover " + startFuel + " miles.", build);
    for (let i = 0; i < stops.length; i++) {
        const [mile, fuel] = stops[i];
        position = mile;
        for (let t = i; t >= 0; t--) {
            focus = t;
            if (dp[t] >= mile) {
                dp[t+1] = Math.max(dp[t+1], dp[t] + fuel);
                focus++;
                show("UPDATE", "With " + focus + " stops, reach max of prior range and " + (dp[t] + fuel), build);
            } else {
                show("SKIP", dp[t] + " miles falls short of station " + mile, build);
            }
        }
    }
    const result = dp.findIndex(v => v >= target);
    focus = result;
    if (result >= 0) position = target;
    return show("COMPLETE", result < 0 ? "Destination unreachable." : "Minimum stops · " + result, build, result);
}

function greedy(input) {
    const { target, startFuel, stops } = route(input);
    const show = playback(), heap = [];
    let count = 0, previous = 0, position = 0, tank = startFuel;
    function push(value) {
        let i = heap.length;
        while (i > 0) {
            const p = (i - 1) >> 1;
            if (heap[p] >= value) break;
            heap[i] = heap[p];
            i = p;
        }
        heap[i] = value;
    }
    function pop() {
        const top = heap[0], last = heap.pop();
        if (!heap.length) return top;
        let i = 0;
        while (2*i + 1 < heap.length) {
            let child = 2*i + 1;
            if (heap[child+1] > heap[child]) child++;
            if (heap[child] <= last) break;
            heap[i] = heap[child];
            i = child;
        }
        heap[i] = last;
        return top;
    }
    const build = () => ({
        caption: "Mile " + position, space: 86, position, target, stops, rows: [
            ["Tank", [tank], [tank < 0 ? "crimson" : "teal"]],
            ["Max heap", heap.slice(0, 6), ["brass"]],
            ["Stops", [count], ["emerald"]]
        ]
    });
    for (const [mile, fuel] of [...stops, [target, 0]]) {
        position = mile;
        tank -= mile - previous;
        show("TRAVEL", "Deduct " + (mile - previous) + " miles from the tank.", build);
        while (heap.length && tank < 0) {
            const added = pop();
            tank += added;
            count++;
            show("REFUEL", "Take the largest past supply · +" + added, build);
        }
        if (tank < 0) return show("STRANDED", "No remaining supply covers the deficit.", build, -1);
        push(fuel);
        previous = mile;
        if (mile < target) show("SAVE", "Keep " + fuel + " available for later.", build);
    }
    return show("COMPLETE", "Minimum stops · " + count, build, count);
}

export default {
    id: 871, title, stageOnly: true,
    subtitle: "Compare the farthest reach for each stop count with a greedy choice of the largest available fuel supply.",
    fields: [
        { key: "target", type: "number", label: "Destination", placeholder: "100" },
        { key: "startFuel", type: "number", label: "Starting fuel", placeholder: "10" },
        { key: "stations", type: "text", label: "Stations (JSON)", placeholder: "[[10,60],[20,30],[30,30],[60,40]]" }
    ],
    presets: [
        { name: "Two stops", input: { target: 100, startFuel: 10, stations: "[[10,60],[20,30],[30,30],[60,40]]" } },
        { name: "Stranded", input: { target: 100, startFuel: 1, stations: "[[10,100]]" } },
        { name: "Exact arrival", input: { target: 20, startFuel: 20, stations: "[]" } },
        { name: "Late choice", input: { target: 80, startFuel: 30, stations: "[[10,10],[25,50],[50,5]]" } }
    ],
    randomInput() {
        return { target: 60, startFuel: 10 + roll(26),
            stations: JSON.stringify(Array.from({ length: 5 }, (_, i) => [10 * (i + 1), 5 + roll(26)])) };
    },
    approaches: [{
        name: "C++ · Dynamic programming",
        subtitle: "Update reachable distances in descending order of stop count.",
        code: `class Solution {
public:
    int minRefuelStops(int target, int startFuel, vector<vector<int>>& stations) {
        int n = stations.size();
        vector<long long> dp(n + 1);
\x20\x20\x20\x20\x20\x20\x20\x20
        dp[0] = startFuel;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            for (int t = i; t >= 0; --t)
            {
                if (dp[t] >= stations[i][0])
                {
                    dp[t + 1] = max(dp[t + 1], dp[t] + stations[i][1]);
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i <= n; ++i)
            if (dp[i] >= target)
                return i;
\x20\x20\x20\x20\x20\x20\x20\x20
        return -1;
    }
};`.split("\n"),
        trace: dynamic
    }, {
        name: "C++ · Max heap",
        subtitle: "Use the largest past supply whenever fuel runs short.",
        code: `class Solution {
public:
    int minRefuelStops(int target, int startFuel, vector<vector<int>>& stations) {
        priority_queue<int> pq;
\x20\x20\x20\x20\x20\x20\x20\x20
        int ret = 0;
        int pre = 0;
        int tank = startFuel;
\x20\x20\x20\x20\x20\x20\x20\x20
        stations.push_back({target, 0});
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& s : stations)
        {
            tank -= s[0] - pre;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (pq.size() && tank < 0)
            {
                tank += pq.top();
                pq.pop();
                ++ ret;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (tank < 0)
                return -1;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            pq.push(s[1]);
            pre = s[0];
        }
\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
        trace: greedy
    }]
};
