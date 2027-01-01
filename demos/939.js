import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "939. Minimum Area Rectangle";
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
                const top = 308, height = top + 98 + state.rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                plot(svg, width, state, pill);
                drawCard(svg, 16, top, width - 32, height - top - 74);
                const left = width === 420 ? 120 : 176;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 39 + 54 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (values.length || 1);
                    if (!values.length) pill(left + 36, y, 64, "∅");
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 5, v, colors[i]));
                });
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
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

function plot(svg, width, { points, pair, area }) {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const minX = Math.min(...xs), minY = Math.min(...ys);
    const dx = Math.max(...xs) - minX, dy = Math.max(...ys) - minY;
    const scale = Math.min((width - 88) / (dx || 1), 196 / (dy || 1));
    const X = x => width / 2 + (x - minX - dx / 2) * scale;
    const Y = y => 180 - (y - minY - dy / 2) * scale;
    const line = (x1, y1, x2, y2, stroke, dash) =>
        svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke, "stroke-dasharray": dash }));
    if (points.length <= 30) {
        for (const x of new Set(xs)) line(X(x), 70, X(x), 290, TONES.neutral.border);
        for (const y of new Set(ys)) line(32, Y(y), width - 32, Y(y), TONES.neutral.border);
    }
    if (pair) {
        const [[a, b], [c, d]] = pair;
        const tone = area ? TONES.teal : TONES.crimson;
        drawCard(svg, X(Math.min(a, c)), Y(Math.max(b, d)), Math.abs(c - a) * scale,
            Math.abs(d - b) * scale, tone.border, 2, tone.fill, 0);
        line(X(a), Y(b), X(c), Y(d), TONES.brass.border, "6 4");
    }
    for (const p of points) {
        const focus = pair?.includes(p);
        svg.appendChild(svgEl("circle", { cx: X(p[0]), cy: Y(p[1]), r: focus ? 8 : 5,
            fill: focus ? TONES.brass.fg : TONES.teal.fg }));
    }
}

function trace({ points }) {
    const pts = JSON.parse(points);
    if (!Array.isArray(pts) || !pts.length || !pts.every(p =>
        Array.isArray(p) && p.length === 2 && p.every(Number.isInteger)))
        throw Error("Enter integer coordinate pairs.");
    const show = playback(), set = new Set(pts.map(String));
    let best = Infinity, winner = null;
    function build(pair, area) {
        return { points: pts, pair, area, rows: [
            ["Diagonal", pair?.map(p => "(" + p + ")") ?? [], ["brass", "brass"]],
            ["Area", [area || "—"], [area ? "teal" : "crimson"]],
            ["Minimum", [best === Infinity ? "—" : best], ["emerald"]]
        ] };
    }
    show("INDEX", "Store all points for corner lookups.", () => build(null, 0));
    for (let i = 0; i < pts.length; i++) {
        const [a, b] = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
            const [c, d] = pts[j];
            if (a === c || b === d) continue;
            const pair = [pts[i], pts[j]];
            const area = set.has(a + "," + d) && set.has(c + "," + b) ? Math.abs(a - c) * Math.abs(b - d) : 0;
            if (area && area < best) {
                best = area;
                winner = pair;
            }
            show("CHECK", area ? Math.abs(a - c) + " × " + Math.abs(b - d) + " = " + area : "At least one corner is missing.",
                () => build(pair, area));
        }
    }
    const result = winner ? best : 0;
    return show("COMPLETE", winner ? "Smallest area = " + result : "No rectangle found. Return 0.",
        () => build(winner, result), result);
}

export default {
    id: 939, title, stageOnly: true,
    subtitle: "Try each diagonal and look up both missing corners in a set.",
    fields: [
        {"key":"points","type":"text","label":"Points (JSON)","placeholder":"[[1,1],[1,3],[3,1],[3,3],[2,2]]"}
    ],
    presets: [
        {"name":"Center point","input":{"points":"[[1,1],[1,3],[3,1],[3,3],[2,2]]"}},
        {"name":"Two widths","input":{"points":"[[1,1],[1,3],[3,1],[3,3],[4,1],[4,3]]"}},
        {"name":"Missing corner","input":{"points":"[[0,0],[2,2],[0,2]]"}}
    ],
    randomInput() {
        const x = 2 + roll(6), y = 2 + roll(5);
        return { points: JSON.stringify([[0, 0], [x, y], [x, 0], [0, y], [1, 0], [1, 1 + roll(y)]]) };
    },
    code: `class Solution {
public:
    int minAreaRect(vector<vector<int>>& points) {
        int n = points.size();
        set<vector<int>> ss(begin(points), end(points));
        int ret = INT_MAX;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            for (int j = i + 1; j < n; ++j)
                if (points[i][0] != points[j][0] &&\x20
                    points[i][1] != points[j][1] &&
                    ss.count({points[i][0], points[j][1]}) &&\x20
                    ss.count({points[j][0], points[i][1]}) )
                {
                    ret = min(ret,\x20
                          abs(points[i][0] - points[j][0])
                        * abs(points[i][1] - points[j][1]));
                }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
        return ret == INT_MAX ? 0 : ret;
    }
};`.split("\n"),
    trace
};
