import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "836. Rectangle Overlap";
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
                const height = 420 + state.rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral") =>
                    drawPill(svg, x, y, w, 34, String(text), { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                plot(svg, width, state, pill);
                const left = width === 420 ? 106 : 164;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = 364 + r * 58;
                    pill((left + 22) / 2, y, left - 34, label, "indigo");
                    const pitch = (width - left - 26) / (values.length || 1);
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal");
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

function plot(svg, width, { rec1, rec2 }, pill) {
    const left = Math.min(rec1[0], rec2[0]), right = Math.max(rec1[2], rec2[2]);
    const top = Math.max(rec1[3], rec2[3]), bottom = Math.min(rec1[1], rec2[1]);
    const scale = Math.min((width - 80) / (right - left), 186 / (top - bottom));
    const cx = (left + right) / 2, cy = (top + bottom) / 2;
    [rec1, rec2].forEach(([x, y, r, t], i) => {
        const tone = i ? "brass" : "indigo";
        pill(width / 2 + (i ? 66 : -66), 96, 112, i ? "B" : "A", tone);
        svg.appendChild(svgEl("rect", {
            x: width / 2 + (x - cx) * scale, y: 218 + (cy - t) * scale,
            width: (r - x) * scale, height: (t - y) * scale,
            fill: TONES[tone].border, "fill-opacity": .32, stroke: TONES[tone].fg, "stroke-width": 2
        }));
    });
}

function trace({ rec1, rec2 }) {
    for (const r of [rec1, rec2])
        if (r.length !== 4 || !r.every(Number.isInteger) || r[0] >= r[2] || r[1] >= r[3])
            throw Error("Use x1, y1, x2, y2 with positive width and height.");
    const [x1, y1, x2, y2] = rec1, [x3, y3, x4, y4] = rec2;
    const show = playback(), x = x2 > x3 && x4 > x1;
    let y;
    const build = () => ({ rec1, rec2, rows: [
        ["X axis", [x2 + " > " + x3, x4 + " > " + x1], [x2 > x3, x4 > x1].map(ok => ok ? "teal" : "crimson")],
        ["Y axis", y == null ? ["—"] : [y2 + " > " + y3, y4 + " > " + y1],
            y == null ? [] : [y2 > y3, y4 > y1].map(ok => ok ? "teal" : "crimson")]
    ] });
    show("WIDTH", x ? "Positive shared width." : "No shared width. Skip the Y axis.", build);
    if (x) {
        y = y2 > y3 && y4 > y1;
        show("HEIGHT", y ? "Positive shared height." : "No shared height.", build);
    }
    return show("COMPLETE", x && y ? "Positive intersection area · true" : "No positive area · false", build, x && y);
}

export default {
    id: 836, title, stageOnly: true,
    subtitle: "Check strict overlap on both axes. Touching edges leave zero area.",
    fields: [
        { key: "rec1", type: "array", label: "Rectangle A" },
        { key: "rec2", type: "array", label: "Rectangle B" }
    ],
    presets: [
        { name: "Intersection", input: {"rec1":[0,0,4,3],"rec2":[2,1,6,4]} },
        { name: "Shared edge", input: {"rec1":[0,0,2,2],"rec2":[2,0,4,2]} },
        { name: "Vertical gap", input: {"rec1":[-1,-3,2,-1],"rec2":[0,0,3,2]} },
        { name: "Contained", input: {"rec1":[0,0,6,4],"rec2":[1,1,3,3]} }
    ],
    randomInput() {
        const rect = () => {
            const x = roll(6) - 3, y = roll(6) - 3;
            return [x, y, x + 2 + roll(4), y + 2 + roll(4)];
        };
        return { rec1: rect(), rec2: rect() };
    },
    code: `class Solution {
public:
    bool isRectangleOverlap(vector<int>& rec1, vector<int>& rec2) {
        int x1 = rec1[0];
        int y1 = rec1[1];
        int x2 = rec1[2];
        int y2 = rec1[3];

        int x3 = rec2[0];
        int y3 = rec2[1];
        int x4 = rec2[2];
        int y4 = rec2[3];

        return  (x2 > x3 && x4 > x1)
            &&  (y2 > y3 && y4 > y1);
    }
};`.split("\n"),
    trace
};
