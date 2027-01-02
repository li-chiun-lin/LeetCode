import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1499. Max Value of Equation";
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
        if (done) rows.push(["Return", [result], ["emerald"]]);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(34, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 4;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO,
                        fontSize: Math.min(width === 420 ? 13 : 16, (w - 10) / (0.63 * String(value).length))
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ points, k }) {
    const a = typeof points === "string" ? JSON.parse(points) : points;
    if (!Array.isArray(a) || !a.every((p, i) => Array.isArray(p) && p.length === 2 &&
        p.every(Number.isInteger) && (!i || p[0] > a[i - 1][0])) || !Number.isInteger(k) || k < 0)
        throw Error("Use integer points with increasing x and nonnegative k.");
    const show = playback(), heap = [];
    const higher = ([s, x], [t, y]) => s > t || (s === t && x > y);
    function pop() {
        const last = heap.pop();
        if (!heap.length) return;
        let i = 0;
        while (2 * i + 1 < heap.length) {
            let child = 2 * i + 1;
            if (heap[child + 1] && higher(heap[child + 1], heap[child])) child++;
            if (!higher(heap[child], last)) break;
            heap[i] = heap[child];
            i = child;
        }
        heap[i] = last;
    }
    let best = -2147483648, pos = 0;
    const build = () => [
        ["Points", a.map(p => p.join(",")), a.map((_, i) => i === pos ? "brass" : "neutral")],
        ["Heap x", heap.map(p => p[1]), ["teal"]],
        ["y − x", heap.map(p => p[0]), ["teal"]],
        ["Limit", [k]], ["Best", [best === -2147483648 ? "INT_MIN" : best], ["emerald"]]
    ];
    for (const [x, y] of a) {
        while (heap.length && x - heap[0][1] > k) {
            show("EXPIRE", "Remove top. Distance " + (x - heap[0][1]) + " > " + k, build);
            pop();
        }
        if (heap.length) {
            const score = x + y + heap[0][0];
            best = Math.max(best, score);
            show("PAIR", (x + y) + " + (" + heap[0][0] + ") = " + score, build);
        }
        const entry = [y - x, x];
        let i = heap.length;
        while (i && higher(entry, heap[(i - 1) >> 1])) {
            heap[i] = heap[(i - 1) >> 1];
            i = (i - 1) >> 1;
        }
        heap[i] = entry;
        show("PUSH", "Insert score " + entry[0] + " at x = " + x, build);
        pos++;
    }
    return show("COMPLETE", "Maximum equation value = " + best, build, best);
}

export default {
    id: 1499, title, stageOnly: true,
    subtitle: "Discard expired heap leaders and combine the largest remaining y − x with the current x + y.",
    fields: [
        {"key":"points","type":"text","label":"Points (JSON, increasing x)","placeholder":"[[1,3],[2,0],[5,10],[6,-10]]"},
        {"key":"k","type":"number","label":"Maximum distance","placeholder":"1"}
    ],
    presets: [
        {"name":"Expired leader","input":{"points":"[[1,3],[2,0],[5,10],[6,-10]]","k":1}},
        {"name":"Negative optimum","input":{"points":"[[-2,-8],[0,-3],[1,-5]]","k":2}},
        {"name":"Equal scores","input":{"points":"[[1,2],[2,3],[4,0]]","k":2}}
    ],
    randomInput() {
        let x = -5;
        const points = Array.from({ length: 6 }, () => [x += 1 + roll(3), roll(17) - 8]);
        return { points: JSON.stringify(points), k: 3 + roll(3) };
    },
    code: `class Solution {
public:
    int findMaxValueOfEquation(vector<vector<int>>& points, int k) {
        priority_queue<pair<int, int>> pq;
        int ans = INT_MIN;

        for (auto& p : points)
        {
            while (size(pq) && p[0] - pq.top().second > k)
                pq.pop();

            if (size(pq))
                ans = max(ans, p[0] + p[1] + pq.top().first);

            pq.push({p[1] - p[0], p[0]});
        }

        return ans;
    }
};`.split("\n"),
    trace
};
