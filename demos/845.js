import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "845. Longest Mountain in Array";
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
        const { rows, plot } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + 145 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPlot(svg, width, plot);
                drawCard(svg, 16, 64 + 145, width - 32, height - 285);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 106 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 145 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function drawPlot(svg, width, { values, colors }) {
    const lo = Math.min(...values), range = Math.max(...values) - lo || 1;
    const points = values.map((v, i) => [42 + i * (width - 84) / Math.max(1, values.length - 1),
        183 - 90 * (v - lo) / range]);
    svg.appendChild(svgEl("polyline", { points: points.join(" "), stroke: TONES.indigo.border,
        "stroke-width": 3, fill: "none" }));
    points.forEach(([cx, cy], i) => {
        svg.appendChild(svgEl("circle", { cx, cy, r: 7, fill: TONES[colors[i]].fg }));
        drawPill(svg, cx, cy - 20, 46, 21, values[i], TONES[colors[i]]);
    });
}

function trace({ arr }) {
    if (!arr.length || !arr.every(Number.isInteger)) throw Error("Enter integer heights.");
    const show = playback();
    let l = 0, r = 0, best = 0, start = 0;
    function build() {
        const offset = Math.max(0, Math.min(r - 5, arr.length - 8));
        const values = arr.slice(offset, offset + 8);
        const colors = values.map((_, i) => i + offset === r ? "brass" :
            i + offset >= l && i + offset < r ? "teal" : "neutral");
        return { plot: { values, colors }, rows: [
            ["Index", values.map((_, i) => i + offset), colors],
            ["Bounds", ["l = " + l, "r = " + r], ["teal", "brass"]],
            ["Best", [best], ["emerald"]]
        ] };
    }
    while (l < arr.length) {
        r = l;
        show("START", "Test a strict ascent from index " + l + ".", build);
        if (arr[r] < arr[r + 1]) {
            while (arr[r] < arr[r + 1]) {
                ++r;
                show("CLIMB", "Move right while heights increase.", build);
            }
            if (arr[r] > arr[r + 1]) {
                while (arr[r] > arr[r + 1]) {
                    ++r;
                    show("DESCEND", "Extend the falling side.", build);
                }
                if (r - l + 1 > best) {
                    best = r - l + 1;
                    start = l;
                }
                show("MEASURE", "Mountain length · " + (r - l + 1), build);
            }
        }
        l = Math.max(r, l + 1);
    }
    l = start;
    r = best ? start + best - 1 : start;
    return show("COMPLETE", "Longest mountain · " + best, build, best);
}

export default {
    id: 845, title, stageOnly: true,
    subtitle: "Climb strictly, then descend strictly. Resume at the right endpoint or advance one index.",
    fields: [
        {"key":"arr","label":"Heights","type":"array","placeholder":"2,1,4,7,3,2,5"}
    ],
    presets: [
        {"name":"Peak","input":{"arr":[2,1,4,7,3,2,5]}},
        {"name":"Plateau","input":{"arr":[1,3,3,2]}},
        {"name":"Shared valley","input":{"arr":[1,3,2,4,6,3,1]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 8 }, () => roll(10)) };
    },
    code: `class Solution {
public:
    int longestMountain(vector<int>& arr) {
        int n = arr.size();
        int ret = 0;
        int l = 0;

        while (l < n)
        {
            int r = l;

            if (r + 1 < n && arr[r] < arr[r + 1])
            {
                while (r + 1 < n && arr[r] < arr[r + 1])
                    ++ r;

                if (r + 1 < n && arr[r] > arr[r + 1])
                {
                    while (r + 1 < n && arr[r] > arr[r + 1])
                    ++ r;

                    ret = max(ret, r - l + 1);
                }
            }

            l = max(r, l + 1);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
