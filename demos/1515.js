import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1515. Best Position for a Service Centre";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                let top = 282;
                const bands = rows.slice(1).map(([label, values, colors = []]) => {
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
                plot(svg, width, rows[0]);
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


function plot(svg, width, { positions, cx, cy, l, b, r, t, delta }) {
    const map = delta ? width * 0.27 : width / 2;
    const x = p => map + (p - 50) * 1.6, y = p => 175 - (p - 50) * 1.6;
    const dot = (cx, cy, r, fill) => svg.appendChild(svgEl("circle", { cx, cy, r, fill }));
    drawCard(svg, map - 88, 87, 176, 176);
    for (const [a, b] of positions) {
        svg.appendChild(svgEl("line", { x1: x(a), y1: y(b), x2: x(cx), y2: y(cy), stroke: TONES.teal.fg, "stroke-width": 2 }));
        dot(x(a), y(b), 6, TONES.teal.fg);
    }
    dot(x(cx), y(cy), 4, TONES.brass.fg);
    if (!delta) return;
    const grid = width * 0.73;
    drawCard(svg, grid - 88, 87, 176, 176);
    const scale = 156 / Math.max(r - l, t - b, delta);
    const gx = p => grid + (p - (l + r) / 2) * scale;
    const gy = p => 175 - (p - (b + t) / 2) * scale;
    for (let i = l; i <= r; i += delta)
        for (let j = b; j <= t; j += delta) dot(gx(i), gy(j), 1.2, TONES.indigo.fg);
    dot(gx(cx), gy(cy), 5, TONES.brass.fg);
}

function trace({ positions }) {
    if (typeof positions === "string") positions = JSON.parse(positions);
    if (!Array.isArray(positions) || !positions.length || positions.some(p => !Array.isArray(p) || p.length !== 2 ||
        p.some(x => !Number.isInteger(x) || x < 0 || x > 100))) throw Error("Enter coordinate pairs between 0 and 100.");
    const show = playback("Grid refinement");
    let l = 100, b = 100, r = 0, t = 0;
    for (const [x, y] of positions) {
        l = Math.min(l, x);
        b = Math.min(b, y);
        r = Math.max(r, x);
        t = Math.max(t, y);
    }
    let ans = Infinity, cx = 0, cy = 0;
    function build(delta, tested) {
        return () => [
            { positions, cx, cy, l, b, r, t, delta },
            ["Grid", ["step " + Number(delta.toPrecision(1)), tested + " sites"], "indigo"],
            ["Center", [cx.toFixed(5), cy.toFixed(5)], "brass"],
            ["Distance", [ans.toFixed(7)], "emerald"]
        ];
    }
    for (let delta = 10; delta >= 1e-5; delta /= 10) {
        let tested = 0;
        for (let x = l; x <= r; x += delta) {
            for (let y = b; y <= t; y += delta) {
                let d = 0;
                for (const [px, py] of positions) d += Math.sqrt((px - x) ** 2 + (py - y) ** 2);
                tested++;
                if (ans > d) {
                    ans = d;
                    cx = x;
                    cy = y;
                }
            }
        }
        show("REFINE", "Gold marks the best center on the map and grid.", build(delta, tested));
        l = cx - delta;
        r = cx + delta * 2;
        b = cy - delta;
        t = cy + delta * 2;
    }
    return show("COMPLETE", "Minimum distance sum ≈ " + ans.toFixed(6), () => [
        { positions, cx, cy, l, b, r, t, delta: 0 },
        ["Center", [cx.toFixed(5), cy.toFixed(5)], "brass"], ["Distance", [ans.toFixed(7)], "emerald"]
    ], ans);
}

export default {
    id: 1515, title, stageOnly: true,
    subtitle: "Scan the customer bounds, then refine around the best center at one tenth the spacing.",
    fields: [
        {"key":"positions","type":"text","label":"Customer positions (JSON)","placeholder":"[[10,10],[85,20],[35,90]]"}
    ],
    presets: [
        {"name":"Triangle","input":{"positions":"[[10,10],[85,20],[35,90]]"}},
        {"name":"Symmetric","input":{"positions":"[[0,1],[1,0],[1,2],[2,1]]"}},
        {"name":"Single customer","input":{"positions":"[[20,75]]"}}
    ],
    randomInput() {
        const points = Array.from({ length: 2 + roll(4) }, () => [roll(101), roll(101)]);
        return { positions: JSON.stringify(points) };
    },
    code: `class Solution {
public:
    double getMinDistSum(vector<vector<int>>& positions) {
        double l = 100, b = 100, r = 0, t = 0;

        for (auto& p : positions)
        {
            l = min(l, (double)p[0]);
            r = max(r, (double)p[0]);
            t = max(t, (double)p[1]);
            b = min(b, (double)p[1]);
        }

        double ans = DBL_MAX, c_x = 0, c_y = 0;

        for (double delta = 10; delta >= 1e-5; delta /= 10)
        {
            for (double x = l; x <= r; x += delta)
                for (double y = b; y <= t; y += delta)
                {
                    double d = 0;

                    for (auto& p : positions)
                        d += sqrt(pow(p[0] - x, 2) + pow(p[1] - y, 2));

                    if (ans > d)
                    {
                        ans = d;
                        c_x = x;
                        c_y = y;
                    }
                }

            l = c_x - delta;
            r = c_x + delta * 2;
            b = c_y - delta;
            t = c_y + delta * 2;
        }

        return ans;
    }
};`.split("\n"),
    trace
};
