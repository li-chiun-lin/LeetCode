import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1184. Distance Between Bus Stops";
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
        const { rows, graph } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 340;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                plot(svg, width, graph);
                drawCard(svg, 16, 326, width - 32, top - 318);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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


function plot(svg, width, { distance, lo, end, s }) {
    const n = distance.length;
    const point = (i, radius) => {
        const angle = 2 * Math.PI * i / n;
        return [width/2 + radius * Math.sin(angle), 192 - radius * Math.cos(angle)];
    };
    svg.appendChild(svgEl("circle", { cx: width/2, cy: 192, r: 92,
        stroke: TONES.indigo.border, "stroke-width": 5, fill: "none" }));
    for (const [from, to, tone] of [[lo, s, TONES.teal], [s, end, TONES.neutral]]) {
        if (from === to) continue;
        const large = to - from > n/2 ? 1 : 0;
        const d = "M" + point(from, 92) + " A92 92 0 " + large + " 1 " + point(to, 92);
        svg.appendChild(svgEl("path", { d, stroke: tone.border, "stroke-width": 5, fill: "none" }));
    }
    for (let i = 0; i < n && n <= 12; i++) {
        const tone = i < lo || i >= end ? TONES.indigo : i < s ? TONES.teal : TONES.neutral;
        drawPill(svg, ...point(i, 92), 36, 32, i, i === lo || i === end ? TONES.brass : TONES.neutral);
        drawPill(svg, ...point(i+0.5, 120), 42, 22, distance[i], tone);
    }
    drawPill(svg, width/2, 192, 112, 32, "Stop " + s, TONES.teal);
}


function trace({ distance, start, destination }) {
    const show = playback(), sum = distance.reduce((a,b) => a+b, 0);
    const lo = Math.min(start, destination), end = Math.max(start, destination);
    if (lo < 0 || end >= distance.length) throw Error("Choose stops on this route.");
    let s = lo, half = 0;
    const build = () => ({
        graph: { distance: distance.length <= 12 ? distance : { length: distance.length }, lo, end, s },
        rows: [["Stops", [lo, end], ["brass","brass"]], ["Loop", [sum]],
            ["Traced", [half], ["teal"]], ["Rest", [sum-half], ["indigo"]]]
    });
    show("LOOP", "Sum all segments and order the two stops.", build);
    while (s !== end) {
        half += distance[s++];
        show("ADVANCE", "Add " + distance[s-1] + " to reach stop " + s + ".", build);
    }
    const result = Math.min(half, sum-half);
    return show("COMPLETE", "Shorter distance · " + result, build, result);
}

export default {
    id: 1184, title, stageOnly: true,
    subtitle: "Compare the direct interval with the rest of the loop.",
    fields: [
        { key: "distance", type: "array", label: "Segment lengths", placeholder: "1,2,3,4" },
        { key: "start", type: "number", label: "Start", placeholder: "0" },
        { key: "destination", type: "number", label: "Destination", placeholder: "2" }
    ],
    presets: [
        { name: "Short arc", input: { distance: [1,2,3,4], start: 0, destination: 2 } },
        { name: "Wrap around", input: { distance: [2,7,6,1,2], start: 3, destination: 1 } },
        { name: "Same stop", input: { distance: [3,5,2], start: 2, destination: 2 } }
    ],
    randomInput() {
        return { distance: Array.from({ length: 7 }, () => 1 + roll(9)), start: roll(7), destination: roll(7) };
    },
    code: `class Solution {
public:
    int distanceBetweenBusStops(vector<int>& distance, int start, int destination) {
        int sum = accumulate(begin(distance), end(distance), 0);
        int half = 0;
        int s = min(start, destination);
        int e = max(start, destination);

        while (s != e)
            half += distance[s ++];

        return min(half, sum - half);
    }
};`.split("\n"),
    trace
};
