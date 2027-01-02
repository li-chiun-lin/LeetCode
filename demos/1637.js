import { createAtelierCanvas, drawAtelierHeader, svgEl, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1637. Widest Vertical Area Between Two Points Containing No Points";
const roll = n => Math.floor(Math.random() * n);

function playback(caption, points) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 228;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
                const xmin = Math.min(...xs), ymin = Math.min(...ys);
                const dx = Math.max(...xs) - xmin, dy = Math.max(...ys) - ymin;
                const px = x => dx ? 40 + (width - 80) * (x - xmin) / dx : width / 2;
                const py = y => dy ? 206 - 112 * (y - ymin) / dy : 150;
                const edges = rows[1][1];
                const tone = done ? TONES.emerald : TONES.brass;
                if (edges.length) {
                    svg.appendChild(svgEl("rect", { x: px(edges[0]), y: 80, height: 140,
                        width: px(edges[1]) - px(edges[0]), fill: tone.fill, stroke: tone.fg }));
                }
                for (const [x, y] of points) {
                    svg.appendChild(svgEl("circle", { cx: px(x), cy: py(y), r: 5,
                        fill: edges.includes(x) ? tone.fg : TONES.indigo.fg }));
                }
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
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

function trace({ points }) {
    if (typeof points === "string") points = JSON.parse(points);
    if (points.length < 2 || !points.every(p => p.length === 2 && p.every(Number.isInteger)))
        throw Error("Enter at least two coordinate pairs.");
    const show = playback("Vertical strips", points);
    const x = points.map(p => p[0]);
    let i = -1, best = 0, winner = 1;
    function build() {
        return [["X", x, x.map((_, k) => k === i || k === i - 1 ? "brass" : "neutral")],
            ["Edges", i < 1 ? [] : [x[i - 1], x[i]], "brass"], ["Widest", [best], "emerald"]];
    }
    show("PROJECT", "Only horizontal coordinates determine width.", build);
    x.sort((a, b) => a - b);
    show("SORT", "Order x-coordinates from left to right.", build);
    for (i = 1; i < x.length; i++) {
        const gap = x[i] - x[i - 1];
        if (gap > best) winner = i;
        best = Math.max(best, gap);
        show("GAP", x[i] + " − " + x[i - 1] + " = " + gap, build);
    }
    i = winner;
    return show("COMPLETE", "Widest empty strip = " + best, build, best);
}

export default {
    id: 1637, title, stageOnly: true,
    subtitle: "Project the points onto the x-axis and scan gaps between consecutive sorted coordinates.",
    fields: [
        {"key":"points","type":"text","label":"Points [x,y] (JSON)","placeholder":"[[8,7],[9,9],[7,4],[9,7],[2,5]]"}
    ],
    presets: [
        {"name":"Wide strip","input":{"points":"[[8,7],[9,9],[7,4],[9,7],[2,5]]"}},
        {"name":"Same column","input":{"points":"[[3,1],[3,4],[3,8]]"}},
        {"name":"Equal gaps","input":{"points":"[[1,2],[7,6],[4,3]]"}}
    ],
    randomInput() {
        return { points: JSON.stringify(Array.from({ length: 6 }, (_, i) => [roll(15), i + 1])) };
    },
    code: `class Solution {
public:
    int maxWidthOfVerticalArea(vector<vector<int>>& points) {
        vector<int> x;

        for (auto &p : points)
            x.push_back(p[0]);

        sort(begin(x), end(x));

        int m = 0;

        for (int i = 1; i < x.size(); ++i)
            m = max(m, x[i] - x[i - 1]);

        return m;
    }
};`.split("\n"),
    trace
};
