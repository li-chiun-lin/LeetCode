import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "963. Minimum Area Rectangle II";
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
                const left = width === 420 ? 112 : 166;
                const room = width - left - 26;
                let top = 288;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 22;
                    top += Math.ceil(cells.length / cols) * 46 + 8;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 62);
                const pill = (x, y, w, text, tone = "neutral") =>
                    drawPill(svg, x, y, w, 35, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                plot(svg, width, state);
                for (const { label, cells, colors, cols, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = room / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        y + Math.floor(i / cols) * 46, pitch - 5, String(v), colors[i]));
                }
                drawPill(svg, width / 2, top + 38, width - 32, 44, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 16 });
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

function plot(svg, width, { pts, lines, valid }) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const dx = Math.max(...xs) - Math.min(...xs), dy = Math.max(...ys) - Math.min(...ys);
    const scale = Math.min((width - 90) / (dx || 1), 176 / (dy || 1));
    const project = ([x, y]) => [width / 2 + (x - Math.min(...xs) - dx / 2) * scale,
        176 - (y - Math.min(...ys) - dy / 2) * scale];
    if (valid) {
        const [[a, b], [c, d]] = lines;
        svg.appendChild(svgEl("polygon", { points: [a, c, b, d].map(project).join(" "),
            fill: TONES.emerald.fill, stroke: TONES.emerald.border, "stroke-width": 2 }));
    }
    lines.forEach(([a, b], i) => {
        const [x1, y1] = project(a), [x2, y2] = project(b);
        svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: i ? TONES.teal.border : TONES.brass.border,
            "stroke-width": 2, "stroke-dasharray": "6 4" }));
    });
    for (const p of pts) {
        const [cx, cy] = project(p);
        svg.appendChild(svgEl("circle", { cx, cy, r: 5, fill: TONES.indigo.fg }));
    }
}

function trace({ points }) {
    const pts = JSON.parse(points);
    if (!Array.isArray(pts) || !pts.length || !pts.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger)))
        throw Error("Enter an array of coordinate pairs.");
    const show = playback(), groups = new Map();
    const d2 = ([x, y], [u, v]) => (x - u) ** 2 + (y - v) ** 2;
    let best = Infinity, winner = [];
    function build(lines, valid, row) {
        return { pts, lines, valid, rows: [row, ["Min area", [best === Infinity ? "—" : Math.sqrt(best)], ["emerald"]]] };
    }
    for (let i = 0; i < pts.length; ++i) {
        for (let j = i + 1; j < pts.length; ++j) {
            const x = pts[i][0] + pts[j][0], y = pts[i][1] + pts[j][1];
            const key = x * 65536 + y;
            if (!groups.has(key)) groups.set(key, []);
            const pair = [pts[i], pts[j]];
            groups.get(key).push(pair);
            show("GROUP", "Store this diagonal by its doubled midpoint.", () =>
                build([pair], false, ["Midpoint", [x / 2, y / 2], ["brass", "brass"]]));
        }
    }
    for (const key of [...groups.keys()].sort((a, b) => a - b)) {
        const pairs = groups.get(key);
        for (let i = 0; i < pairs.length; ++i) {
            for (let j = i + 1; j < pairs.length; ++j) {
                const lines = [pairs[i], pairs[j]];
                const [[p], [q, r]] = lines;
                const dot = (p[0] - q[0]) * (p[0] - r[0]) + (p[1] - q[1]) * (p[1] - r[1]);
                if (dot === 0) {
                    const area2 = d2(p, q) * d2(p, r);
                    if (area2 < best) {
                        best = area2;
                        winner = lines;
                    }
                }
                show("ANGLE", dot ? "The sides are not perpendicular." : "Multiply squared side lengths to compare areas.",
                    () => build(lines, !dot, ["Dot", [dot], [dot ? "crimson" : "teal"]]));
            }
        }
    }
    const result = best === Infinity ? 0 : Math.sqrt(best);
    return show("COMPLETE", winner.length ? "Take the square root of the smallest squared area." : "No rectangle found.",
        () => ({ pts, lines: winner, valid: !!winner.length, rows: [
            ["Groups", [groups.size]], ["Min area", [result], ["emerald"]]
        ] }), result);
}

export default {
    id: 963, title, stageOnly: true,
    subtitle: "Group diagonals by doubled midpoint and test adjacent sides for a right angle.",
    fields: [
        {"key":"points","type":"text","label":"Points (JSON)","placeholder":"[[1,2],[2,1],[1,0],[0,1]]"}
    ],
    presets: [
        {"name":"Diamond","input":{"points":"[[1,2],[2,1],[1,0],[0,1]]"}},
        {"name":"Two widths","input":{"points":"[[0,0],[0,2],[3,0],[3,2],[4,0],[4,2]]"}},
        {"name":"No rectangle","input":{"points":"[[0,0],[1,1],[2,0],[1,3]]"}}
    ],
    randomInput() {
        const a = 1 + roll(6), b = 1 + roll(6);
        return { points: JSON.stringify([[0,0], [a,0], [0,b], [a,b], [a+1,b+1]]) };
    },
    code: `class Solution {
    size_t d2(int x1, int y1, int x2, int y2)
    {
        return pow(x1 - x2, 2) + pow(y1 - y2, 2);
    }

public:
    double minAreaFreeRect(vector<vector<int>>& points) {
        map<size_t, vector<tuple<int, int, int, int>>> mp;
        int n = size(points);
        size_t ans = LLONG_MAX;

        for (int i = 0; i < n; ++i)
            for (int j = i + 1; j < n; ++j)
            {
                auto p = ((size_t)(points[i][0] + points[j][0]) << 16) + points[i][1] + points[j][1];
                mp[p].push_back({points[i][0], points[i][1], points[j][0], points[j][1]});
            }

        for (auto&[p, ps] : mp)
        {
            for (int i = 0; i < ps.size(); ++i)
                for (int j = i + 1; j < ps.size(); ++j)
                {
                    auto [px1, py1, px2, py2] = ps[i];
                    auto [qx1, qy1, qx2, qy2] = ps[j];

                    if ((px1 - qx1) * (px1 - qx2) + (py1 - qy1) * (py1 - qy2) == 0)
                    {
                        auto area = d2(px1, py1, qx1, qy1) * d2(px1, py1, qx2, qy2);
                        ans = min(ans, area);
                    }
                }
        }

        return ans == LLONG_MAX ? 0 : sqrt(ans);
    }
};`.split("\n"),
    trace
};
