import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "757. Set Intersection Size At Least Two";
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
                const height = 156 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 138);
                const left = width === 420 ? 120 : 180;
                rows.forEach(([label, values, colors = [], size = 160], r) => {
                    const y = 100 + r * 54;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const cells = values.length ? values : ["∅"];
                    const pitch = Math.min(size, (width - left - 24) / cells.length);
                    cells.forEach((value, i) => {
                        const x = (left + width - 24) / 2 + (i + 0.5 - cells.length / 2) * pitch;
                        drawPill(svg, x, y, pitch - 4, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16
                        });
                    });
                });
                drawPill(svg, width / 2, height - 38, width - 32, 44, note, {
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

function trace({ intervals }) {
    const input = typeof intervals === "string" ? JSON.parse(intervals) : intervals;
    if (!Array.isArray(input) || !input.every(p => Array.isArray(p) && p.length === 2 &&
        p.every(Number.isInteger) && p[0] >= 0 && p[0] < p[1])) throw Error("Use pairs with 0 ≤ start < end.");
    const sorted = [...input].sort(([a, b], [c, d]) => b - d || c - a);
    const show = playback(), picks = [];
    let m = 0, e1 = -1, e2 = -1, index = 0;
    const build = () => [
        ...sorted.slice(index, index + 3).map(([a, b], i) =>
            [i ? "Next " + i : "Interval", ["[" + a + ", " + b + "]"], [i ? "neutral" : "brass"], 300]),
        ["e2 · e1", [e2, e1], ["indigo", "teal"]],
        ["Last picks", [picks.slice(-4).join(" · ") || "∅"], ["teal"], 540],
        ["Size", [m], ["emerald"]]
    ];
    show("SORT", "For equal ends, process the narrower interval first.", build);
    for (const [a, b] of sorted) {
        const first = a <= e1, second = a <= e2;
        if (first && second) {
            show("COVERED", "Both previous picks are inside this interval.", build);
        } else {
            m += first ? 1 : 2;
            e2 = first ? e1 : b - 1;
            e1 = b;
            if (!first) picks.push(e2);
            picks.push(e1);
            show(first ? "ADD ONE" : "ADD TWO", first ? "Keep the largest pick and add " + b + "." :
                "Select the last two integers in the interval.", build);
        }
        index++;
    }
    return show("COMPLETE", "Minimum set size · " + m, build, m);
}

export default {
    id: 757, title, stageOnly: true,
    subtitle: "Sort by increasing end, breaking ties by decreasing start. Keep the two largest selected integers.",
    fields: [
        {"key":"intervals","type":"text","label":"Intervals (JSON)","placeholder":"[[1,3],[1,4],[2,5],[3,5]]"}
    ],
    presets: [
        {"name":"Shared points","input":{"intervals":"[[1,3],[1,4],[2,5],[3,5]]"}},
        {"name":"One shared","input":{"intervals":"[[1,2],[2,3],[2,4],[4,5]]"}},
        {"name":"Equal ends","input":{"intervals":"[[0,6],[3,6],[5,6]]"}}
    ],
    randomInput() {
        return { intervals: JSON.stringify(Array.from({ length: 5 }, () => {
            const a = roll(9);
            return [a, a + 1 + roll(5)];
        })) };
    },
    code: `class Solution {
public:
    int intersectionSizeTwo(vector<vector<int>>& intervals) {
        sort(begin(intervals), end(intervals),
            [](vector<int>& a, vector<int>& b)
            {
                return a[1] == b[1] ? b[0] < a[0] : a[1] < b[1];
            });

        int m = 0;
        int e1 = -1;
        int e2 = -1;

        for (auto& i : intervals)
        {
            int a = i[0];
            int b = i[1];

            bool case1 = a <= e1;
            bool case2 = a <= e2;

            if (case1 && case2)
                continue;

            m += case1 ? 1 : 2;

            e2 = case1 ? e1 : b - 1;
            e1 = b;
        }

        return m;
    }
};`.split("\n"),
    trace
};
