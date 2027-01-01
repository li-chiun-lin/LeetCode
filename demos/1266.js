import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1266. Minimum Time Visiting All Points";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, paint, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 454;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                paint(pill, width, svg);
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 42);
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

function trace({ points }) {
    const a = typeof points === "string" ? JSON.parse(points) : structuredClone(points);
    if (!Array.isArray(a) || !a.length || !a.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger)))
        throw Error("Enter a list of integer coordinate pairs.");
    const show = playback();
    let total = 0;
    function frame(i, sum) {
        const [x, y] = a[Math.max(0, i - 1)], [u, v] = a[i];
        const dx = u - x, dy = v - y, diagonal = Math.min(Math.abs(dx), Math.abs(dy));
        return (pill, width, svg) => {
            const scale = Math.min((width - 112) / Math.max(1, Math.abs(dx)), 154 / Math.max(1, Math.abs(dy)));
            const x1 = (width - dx * scale) / 2, y1 = 178 + dy * scale / 2;
            const x2 = width - x1, y2 = 356 - y1;
            const mx = x1 + Math.sign(dx) * diagonal * scale;
            const my = y1 - Math.sign(dy) * diagonal * scale;
            function line(ax, ay, bx, by, color, dashed = false) {
                svg.appendChild(svgEl("line", { x1: ax, y1: ay, x2: bx, y2: by,
                    stroke: TONES[color].border, "stroke-width": dashed ? 2 : 5, "stroke-dasharray": dashed ? "5 5" : null }));
            }
            line(x1, y1, x2, y1, "neutral", true);
            line(x2, y1, x2, y2, "neutral", true);
            line(x1, y1, mx, my, "teal");
            line(mx, my, x2, y2, "brass");
            if (dx || dy) pill(x1, y1, 36, "A", "indigo");
            pill(x2, y2, 36, dx || dy ? "B" : "A=B", "emerald");
            pill(115, 33, 184, "Time · " + sum + " s", "indigo", 28);
            pill(width / 2, 295, width - 72, "(" + a[Math.max(0, i - 1)] + ") → (" + a[i] + ")", "indigo");
            pill(width * .28, 344, width * .4, "Diagonal " + diagonal, "teal");
            pill(width * .72, 344, width * .4, "Straight " + (Math.max(Math.abs(dx), Math.abs(dy)) - diagonal), "brass");
        };
    }
    show("START", "Begin at the first point.", frame(0, 0));
    for (let i = 1; i < a.length; i++) {
        const dx = Math.abs(a[i][0] - a[i - 1][0]), dy = Math.abs(a[i][1] - a[i - 1][1]);
        const time = Math.max(dx, dy);
        total += time;
        show("LEG " + i, "max(" + dx + ", " + dy + ") = " + time + " s", frame(i, total));
    }
    return show("COMPLETE", "Minimum time · " + total + " s", frame(a.length - 1, total), total);
}

export default {
    id: 1266, title, stageOnly: true,
    subtitle: "Combine horizontal and vertical moves until one coordinate matches.",
    fields: [
        {"key":"points","type":"text","label":"Ordered points (JSON)","placeholder":"[[1,1],[3,4],[-1,0]]"}
    ],
    presets: [
        {"name":"Two legs","input":{"points":"[[1,1],[3,4],[-1,0]]"}},
        {"name":"Horizontal","input":{"points":"[[3,2],[-2,2]]"}},
        {"name":"Stationary","input":{"points":"[[0,0],[0,0]]"}}
    ],
    randomInput() {
        return { points: JSON.stringify(Array.from({ length: 5 }, () => [roll(11) - 5, roll(11) - 5])) };
    },
    code: `class Solution {
public:
    int minTimeToVisitAllPoints(vector<vector<int>>& points) {
        int cnt = 0;

        for (int i = 1; i < points.size(); ++i)
        {
            int dx = abs(points[i][0] - points[i - 1][0]);
            int dy = abs(points[i][1] - points[i - 1][1]);

            cnt += max(dx, dy);
        }

        return cnt;
    }
};`.split("\n"),
    trace
};
