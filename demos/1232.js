import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1232. Check If It Is a Straight Line";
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
        const { rows, chart } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 294;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                plot(svg, width, chart);
                drawCard(svg, 16, 280, width - 32, top - 272);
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

function plot(svg, width, { points, i }) {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys);
    const dx = Math.max(...xs) - x0, dy = Math.max(...ys) - y0;
    const scale = Math.min((width - 90) / dx, 168 / dy, 160);
    const dots = points.map(([x,y]) => [width/2 + (x-x0-dx/2)*scale, 168 - (y-y0-dy/2)*scale]);
    drawCard(svg, 16, 62, width - 32, 208);
    svg.appendChild(svgEl("polyline", {points: dots.slice(0, i+1).join(" "), fill: "none",
        stroke: TONES.teal.border, "stroke-width": 3}));
    dots.forEach(([cx,cy], j) => svg.appendChild(svgEl("circle", {cx, cy, r: j === i ? 7 : 4,
        fill: (j === i ? TONES.brass : j < i ? TONES.teal : TONES.neutral).fg})));
}

function trace({ coordinates }) {
    const points = typeof coordinates === "string" ? JSON.parse(coordinates) : [...coordinates];
    if (points.length < 2 || !points.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger)))
        throw Error("Enter at least two coordinate pairs.");
    points.sort(([x,y], [u,v]) => x - u || y - v);
    const show = playback();
    const dx = points[1][0] - points[0][0], dy = points[1][1] - points[0][1];
    let i = 1, dxx = dx, dyy = dy;
    const build = () => ({
        chart: { points, i },
        rows: [
            ["Segment", points.slice(i - 1, i + 1).map(p => "(" + p + ")"), ["indigo", "brass"]],
            ["Δx, Δy", ["Base " + dx + "," + dy, "Now " + dxx + "," + dyy], ["teal", "brass"]],
            ["Products", ["dy·dxx = " + dy*dxx, "dx·dyy = " + dx*dyy]]
        ]
    });
    show("SORT", "Use the first two sorted points as the baseline.", build);
    while (i + 1 < points.length) {
        ++i;
        dxx = points[i][0] - points[i - 1][0];
        dyy = points[i][1] - points[i - 1][1];
        if (dy * dxx !== dx * dyy)
            return show("OFF LINE", "Unequal products · return false.", build, false);
        show("PARALLEL", "Equal products keep point " + i + " on the line.", build);
    }
    return show("COMPLETE", "All points align · return true.", build, true);
}

export default {
    id: 1232, title, stageOnly: true,
    subtitle: "Sort the points and compare each segment with the first by cross multiplication.",
    fields: [
        {"key":"coordinates","type":"text","label":"Points (JSON)","placeholder":"[[3,5],[1,1],[2,3],[4,7]]"}
    ],
    presets: [
        {"name":"Rising","input":{"coordinates":"[[3,5],[1,1],[2,3],[4,7]]"}},
        {"name":"Bend","input":{"coordinates":"[[0,0],[1,1],[2,2],[3,1]]"}},
        {"name":"Vertical","input":{"coordinates":"[[2,5],[2,-1],[2,1]]"}}
    ],
    randomInput() {
        const slope = roll(7) - 3, bend = roll(2);
        return { coordinates: JSON.stringify(Array.from({length: 6}, (_, i) => [i, slope * i + (i === 4 ? bend : 0)])) };
    },
    code: `class Solution {
public:
    bool checkStraightLine(vector<vector<int>>& coordinates) {
        sort(coordinates.begin(), coordinates.end());
\x20\x20\x20\x20\x20\x20\x20\x20
        float dx = coordinates[1][0] - coordinates[0][0];
        float dy = coordinates[1][1] - coordinates[0][1];
        float dxx = 0;
        float dyy = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 2; i < coordinates.size(); ++i)
        {
            dxx = coordinates[i][0] - coordinates[i - 1][0];
            dyy = coordinates[i][1] - coordinates[i - 1][1];

            if (dy * dxx != dx * dyy)
                return false;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return true;
    }
};`.split("\n"),
    trace
};
