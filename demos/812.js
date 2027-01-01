import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "812. Largest Triangle Area";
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
        const { rows, scene } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const top = 300;
                const height = top + 90 + rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 134);
                plot(svg, width, scene);
                const left = width === 420 ? 115 : 170;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 37 + r * 58;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / (cells.length || 1);
                    (cells.length ? cells : ["∅"]).forEach((value, i) => {
                        const limit = Math.floor((pitch - 20) / 5.3);
                        const raw = String(value);
                        const text = raw.length > limit ? raw.slice(0, limit - 1) + "…" : raw;
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 4, 36, text, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note, {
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

function plot(svg, width, { points, triple }) {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const dx = Math.max(...xs) - Math.min(...xs), dy = Math.max(...ys) - Math.min(...ys);
    const scale = Math.min((width - 110) / (dx || 1), 174 / (dy || 1));
    const xy = points.map(([x, y]) => [width / 2 + (x - Math.min(...xs) - dx / 2) * scale,
        182 - (y - Math.min(...ys) - dy / 2) * scale]);
    svg.appendChild(svgEl("polygon", { points: triple.map(i => xy[i].join(",")).join(" "),
        fill: TONES.teal.fill, stroke: TONES.teal.border, "stroke-width": 2 }));
    xy.forEach(([cx, cy], i) => {
        const fill = triple.includes(i) ? TONES.brass.fg : TONES.neutral.fg;
        svg.appendChild(svgEl("circle", { cx, cy, r: 5, fill }));
        if (points.length <= 10) svg.appendChild(svgEl("text", { x: cx + 7, y: cy - 7, fill, "font-size": 13 }, i));
    });
}

function trace({ points }) {
    const p = typeof points === "string" ? JSON.parse(points) : points;
    if (p.length < 3 || !p.every(v => Array.isArray(v) && v.length === 2 && v.every(Number.isInteger)))
        throw Error("Enter at least three integer coordinate pairs.");
    const show = playback();
    let best = 0, winner = [0, 1, 2];
    const frame = (triple, area) => ({ scene: { points: p, triple }, rows: [
        ["Vertices", triple.map(i => p[i].join(", ")), triple.map(() => "brass")],
        ["2 × area", [area, "Max " + best], ["teal", "emerald"]]
    ] });
    for (let i = 0; i < p.length; i++) {
        for (let j = i + 1; j < p.length; j++) {
            for (let k = j + 1; k < p.length; k++) {
                const [x, y] = p[i], [u, v] = p[j], [a, b] = p[k];
                const area = Math.abs(y * (u - a) + v * (a - x) + b * (x - u));
                const improved = area > best;
                if (improved) {
                    best = area;
                    winner = [i, j, k];
                }
                show(improved ? "NEW MAX" : "COMPARE", "Triangle " + [i, j, k].join(" · ") + " has area " + area / 2,
                    () => frame([i, j, k], area));
            }
        }
    }
    return show("COMPLETE", "Maximum area · " + best + " ÷ 2 = " + best / 2, () => frame(winner, best), best / 2);
}

export default {
    id: 812, title, stageOnly: true,
    subtitle: "Test each triple and halve the largest absolute determinant.",
    fields: [
        {"key":"points","type":"text","label":"Points (JSON)","placeholder":"[[0,0],[0,1],[1,0],[0,2],[2,0]]"}
    ],
    presets: [
        {"name":"Five points","input":{"points":"[[0,0],[0,1],[1,0],[0,2],[2,0]]"}},
        {"name":"Half unit","input":{"points":"[[0,0],[0,1],[1,0]]"}},
        {"name":"Collinear","input":{"points":"[[-1,-1],[0,0],[2,2],[3,3]]"}}
    ],
    randomInput() {
        return { points: JSON.stringify(Array.from({ length: 6 }, (_, i) => [i, roll(7) - 3])) };
    },
    code: `class Solution {
public:
    double largestTriangleArea(vector<vector<int>>& points) {
        int m = 0.0;
        int s = points.size();
        int a = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < s; ++i)
            for (int j = i + 1; j < s; ++j)
                for (int k = j + 1; k < s; ++k)
                {
                    a = abs(
                        points[i][1] * (points[j][0] - points[k][0]) +\x20
                        points[j][1] * (points[k][0] - points[i][0]) +
                        points[k][1] * (points[i][0] - points[j][0]));
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                    m = max(m, a);
                }
\x20\x20\x20\x20\x20\x20\x20\x20
        return (double)m / 2;
    }
};`.split("\n"),
    trace
};
