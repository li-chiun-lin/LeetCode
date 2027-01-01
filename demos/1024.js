import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1024. Video Stitching";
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
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 76 + 180;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 21;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                plot(svg, width, state);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, TONES.indigo);
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 32, y, 56, 32, "∅", TONES.neutral);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + .5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18 }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 15 });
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

function plot(svg, width, { clips, scale, time, start, end, active }) {
    const x = t => 40 + t * (width - 80) / scale;
    const bar = (a, b, y, color, thickness) => svg.appendChild(svgEl("line", {
        x1: x(a), x2: x(b), y1: y, y2: y, stroke: color, "stroke-width": thickness, "stroke-linecap": "round"
    }));
    bar(0, time, 90, TONES.neutral.border, 10);
    bar(0, start, 90, TONES.teal.border, 10);
    clips.forEach(([a, b], k) => bar(a, b, 114 + k * 18,
        (k === active ? TONES.brass : a <= start ? TONES.teal : TONES.neutral).border, 8));
    for (const t of new Set([time, end, start])) {
        svg.appendChild(svgEl("line", { x1: x(t), x2: x(t), y1: 80, y2: 248,
            stroke: (t === start ? TONES.teal : t === end ? TONES.brass : TONES.indigo).fg, "stroke-dasharray": "4 4" }));
    }
}

function trace({ clips, time }) {
    const raw = typeof clips === "string" ? JSON.parse(clips) : clips;
    if (!Array.isArray(raw) || !raw.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger) && p[0] >= 0 && p[0] <= p[1]))
        throw Error("Use ordered pairs of nonnegative endpoints.");
    const sorted = [...raw].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const scale = Math.max(1, time, ...sorted.map(p => p[1]));
    const show = playback();
    let start = 0, end = 0, i = 0, count = 0;
    function build(active = -1) {
        const offset = Math.max(0, i - 8);
        return { clips: sorted.slice(offset, offset + 8), scale, time, start, end, active: active - offset, rows: [
            ["Coverage", ["To " + start, "Reach " + end, "Goal " + time], ["teal", "brass", "indigo"]],
            ["Clips used", [count], ["emerald"]]
        ] };
    }
    show("SORT", "Order clips by start, then by end.", build);
    while (start < time) {
        while (i < sorted.length && sorted[i][0] <= start) {
            const [a, b] = sorted[i++];
            end = Math.max(end, b);
            show("SCAN", "Consider [" + a + ", " + b + "] · farthest reach " + end, () => build(i - 1));
        }
        if (start === end) return show("GAP", "No clip extends beyond " + start + ". Return −1.", build, -1);
        start = end;
        count++;
        show("EXTEND", "Commit one clip to reach " + start + ".", build);
    }
    return show("COMPLETE", "Minimum clips · " + count, build, count);
}

export default {
    id: 1024, title, stageOnly: true,
    subtitle: "Scan sorted clips that start within reach, then commit the farthest endpoint.",
    fields: [
        {"key":"clips","type":"text","label":"Clip intervals (JSON)","placeholder":"[[0,2],[4,6],[8,10],[1,9],[1,5],[5,9]]"},
        {"key":"time","type":"number","label":"Target time","placeholder":"10"}
    ],
    presets: [
        {"name":"Overlap","input":{"clips":"[[0,2],[4,6],[8,10],[1,9],[1,5],[5,9]]","time":10}},
        {"name":"Gap","input":{"clips":"[[0,1],[2,4]]","time":4}},
        {"name":"One clip","input":{"clips":"[[0,5],[1,3]]","time":3}}
    ],
    randomInput() {
        const clips = Array.from({ length: 6 }, (_, i) => [i, i + 1 + roll(4)]);
        return { clips: JSON.stringify(clips), time: 8 };
    },
    code: `class Solution {
public:
    int videoStitching(vector<vector<int>>& clips, int time) {
        sort(begin(clips), end(clips));

        int ans = 0;
        int start = 0;
        int end = 0;
        int i = 0;

        while (start < time)
        {
            while (i < clips.size() && clips[i][0] <= start)
                end = max(end, clips[i ++][1]);

            if (start == end)
                return -1;

            start = end;
            ++ ans;
        }

        return ans;
    }
};`.split("\n"),
    trace
};
