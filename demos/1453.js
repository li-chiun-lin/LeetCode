import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1453. Maximum Number of Darts Inside of a Circular Dartboard";
const roll = n => Math.floor(Math.random() * n);

function playback(caption, plot) {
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
                let top = 294;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = label === "Pin / ctr" ? ["#" + values[0], "x " + values[1].toFixed(2), "y " + values[2].toFixed(2)] : values;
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
                plot(svg, width, rows);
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

function trace({ darts, r }) {
    if (typeof darts === "string") darts = JSON.parse(darts);
    if (!Array.isArray(darts) || !darts.length || darts.some(p => !Array.isArray(p) || p.length !== 2 ||
        !p.every(Number.isInteger)) || !Number.isInteger(r) || r < 1) throw Error("Use integer pairs and a positive radius.");
    const distance = darts.map(([x, y]) => darts.map(([u, v]) => Math.sqrt((x - u) ** 2 + (y - v) ** 2)));
    const xs = darts.map(p => p[0]), ys = darts.map(p => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const scale = 196 / (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + 4 * r);
    function plot(svg, width, rows) {
        const [anchor, x, y] = rows[0][1];
        const X = u => width / 2 + (u - cx) * scale, Y = v => 182 - (v - cy) * scale;
        svg.appendChild(svgEl("circle", { cx: X(x), cy: Y(y), r: r * scale,
            fill: TONES.teal.fill, stroke: TONES.teal.border, "stroke-width": 2 }));
        svg.appendChild(svgEl("line", { x1: X(x), y1: Y(y), x2: X(xs[anchor]), y2: Y(ys[anchor]),
            stroke: TONES.brass.border, "stroke-dasharray": "4 3" }));
        darts.forEach(([u, v], i) => {
            const tone = TONES[rows[1][2][i]];
            svg.appendChild(svgEl("circle", { cx: X(u), cy: Y(v), r: 5, fill: tone.fg }));
            svg.appendChild(svgEl("text", { x: X(u) + 7, y: Y(v) - 5, fill: tone.fg, "font-size": 12 }, String(i)));
        });
    }
    const show = playback("Angular sweep", plot);
    let best = 1, winner;
    for (let i = 0; i < darts.length; i++) {
        const events = [], active = new Set([i]);
        for (let j = 0; j < darts.length; j++) {
            if (i === j || distance[i][j] > 2 * r) continue;
            const a = Math.atan2(ys[j] - ys[i], xs[j] - xs[i]);
            const b = Math.acos(distance[i][j] / (2 * r));
            events.push([a - b, false, j], [a + b, true, j]);
        }
        events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        let angle = 0, count = 1;
        const build = () => [
            ["Pin / ctr", [i, xs[i] + r * Math.cos(angle), ys[i] + r * Math.sin(angle)], ["brass", "teal", "teal"]],
            ["Darts", darts.map((_, j) => j), darts.map((_, j) => j === i ? "brass" : active.has(j) ? "teal" : "neutral")],
            ["Sweep", [(angle * 180 / Math.PI).toFixed(1) + "°", "Count " + count, "Best " + best], ["indigo", "teal", "emerald"]]
        ];
        winner ??= build();
        show("ANCHOR", "Fix dart " + i + " on the rim. Radius = " + r, build);
        for (const [d, exit, j] of events) {
            angle = d;
            if (exit) active.delete(j);
            else active.add(j);
            count += exit ? -1 : 1;
            if (count > best) {
                best = count;
                winner = build();
            }
            show(exit ? "EXIT" : "ENTER", "Dart " + j + (exit ? " leaves after this angle." : " enters at this angle."), build);
        }
    }
    return show("COMPLETE", "Best placement covers " + best + " darts.", () => winner, best);
}

export default {
    id: 1453, title, stageOnly: true,
    subtitle: "Anchor the rim at each dart. Sort angle events with entries before exits at a tie.",
    fields: [
        {"key":"darts","type":"text","label":"Dart coordinates (JSON)","placeholder":"[[-2,0],[2,0],[0,2],[0,-2]]"},
        {"key":"r","type":"number","label":"Radius","placeholder":"2"}
    ],
    presets: [
        {"name":"Four on the rim","input":{"darts":"[[-2,0],[2,0],[0,2],[0,-2]]","r":2}},
        {"name":"Isolated","input":{"darts":"[[0,0],[5,5],[8,0]]","r":1}},
        {"name":"Cluster","input":{"darts":"[[1,2],[2,3],[3,1],[7,5],[2,1]]","r":2}}
    ],
    randomInput() {
        const points = new Set();
        while (points.size < 5) points.add(roll(49));
        return { darts: JSON.stringify([...points].map(p => [p % 7, Math.floor(p / 7)])), r: 1 + roll(3) };
    },
    code: `class Solution {
public:
    int numPoints(vector<vector<int>>& darts, int r) {
        int n = size(darts);
        vector<vector<double>> dst(n, vector<double>(n));

        for (int i = 0; i < n; ++i)
            for (int j = i + 1; j < n; ++j)
                dst[i][j] = dst[j][i] = sqrt(
                    pow(darts[i][0] - darts[j][0], 2) +
                    pow(darts[i][1] - darts[j][1], 2));

        int ans = 1;

        for (int i = 0; i < n; ++i)
        {
            vector<pair<double, bool>> angle;

            for (int j = 0; j < n; ++j)
            {
                if (j == i || dst[i][j] > 2 * r)
                    continue;

                auto a = atan2(darts[j][1] - darts[i][1], darts[j][0] - darts[i][0]);
                auto b = acos(dst[i][j] / (2.0 * r));
                angle.push_back({a - b, false});
                angle.push_back({a + b, true});
            }

            sort(begin(angle), end(angle));

            int cnt = 1;

            for (auto [d, b] : angle)
            {
                cnt += b == false ? 1 : -1;
                ans = max(ans, cnt);
            }
        }

        return ans;
    }
};`.split("\n"),
    trace
};
