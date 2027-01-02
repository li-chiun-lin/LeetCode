import { createAtelierCanvas, drawAtelierHeader, svgEl, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1401. Circle and Rectangle Overlapping";
const roll = n => Math.floor(Math.random() * n);

function playback(plot) {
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
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 278;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 26));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                plot(svg, width, phase);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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


function trace({ radius, xCenter, yCenter, x1, y1, x2, y2 }) {
    if (radius <= 0 || x1 >= x2 || y1 >= y2) throw Error("Use a positive radius and ordered corners.");
    x1 -= xCenter;
    x2 -= xCenter;
    y1 -= yCenter;
    y2 -= yCenter;
    const dx = x1 * x2 > 0 ? Math.min(x1 ** 2, x2 ** 2) : 0;
    const dy = y1 * y2 > 0 ? Math.min(y1 ** 2, y2 ** 2) : 0;
    const show = playback((svg, width, phase) => {
        const scale = Math.min((width - 84) / (Math.max(radius, x2) - Math.min(-radius, x1)),
            166 / (Math.max(radius, y2) - Math.min(-radius, y1)));
        const cx = (width - scale * (Math.max(radius, x2) + Math.min(-radius, x1))) / 2;
        const cy = 174 + scale * (Math.max(radius, y2) + Math.min(-radius, y1)) / 2;
        const shape = (tag, attrs) => svg.appendChild(svgEl(tag, attrs));
        shape("circle", { cx, cy, r: scale * radius, fill: TONES.teal.fill, stroke: TONES.teal.border });
        shape("rect", { x: cx + scale * x1, y: cy - scale * y2, width: scale * (x2 - x1),
            height: scale * (y2 - y1), fill: TONES.indigo.border, "fill-opacity": .3, stroke: TONES.indigo.border });
        const x = cx + scale * Math.sign(x1) * Math.sqrt(dx);
        const y = cy - scale * Math.sign(y1) * Math.sqrt(dy);
        if (phase !== "CENTER") {
            shape("path", { d: "M" + cx + " " + cy + " H" + x + (phase === "X GAP" ? "" : " V" + y),
                stroke: TONES.brass.fg, "stroke-width": 2, fill: "none" });
            if (phase === "COMPLETE") shape("line", { x1: cx, y1: cy, x2: x, y2: y,
                stroke: TONES.emerald.fg, "stroke-width": 3 });
        }
        shape("circle", { cx, cy, r: 4, fill: TONES.brass.fg });
    });
    let mx = "?", my = "?";
    const build = () => [
        ["X range", [x1, x2, "mx=" + mx], ["neutral", "neutral", "brass"]],
        ["Y range", [y1, y2, "my=" + my], ["neutral", "neutral", "brass"]],
        ["Radius²", [radius ** 2], ["teal"]]
    ];
    show("CENTER", "Shift both corners by the negative center.", build);
    mx = dx;
    show("X GAP", "Squared horizontal gap = " + mx, build);
    my = dy;
    show("Y GAP", "Squared vertical gap = " + my, build);
    const hit = mx + my <= radius ** 2;
    return show("COMPLETE", (mx + my) + (hit ? " ≤ " : " > ") + radius ** 2 + " → " + hit, build, hit);
}

export default {
    id: 1401, title, stageOnly: true,
    subtitle: "Translate the center to the origin and compare squared distances.",
    fields: [
        {"key":"radius","type":"number","label":"Radius","placeholder":"5"},
        {"key":"xCenter","type":"number","label":"Center x","placeholder":"1"},
        {"key":"yCenter","type":"number","label":"Center y","placeholder":"1"},
        {"key":"x1","type":"number","label":"Left","placeholder":"4"},
        {"key":"y1","type":"number","label":"Bottom","placeholder":"5"},
        {"key":"x2","type":"number","label":"Right","placeholder":"8"},
        {"key":"y2","type":"number","label":"Top","placeholder":"7"}
    ],
    presets: [
        {"name":"Corner contact","input":{"radius":5,"xCenter":1,"yCenter":1,"x1":4,"y1":5,"x2":8,"y2":7}},
        {"name":"Inside","input":{"radius":2,"xCenter":1,"yCenter":2,"x1":-2,"y1":0,"x2":4,"y2":4}},
        {"name":"Outside","input":{"radius":2,"xCenter":3,"yCenter":1,"x1":-3,"y1":-2,"x2":0,"y2":2}},
        {"name":"Edge contact","input":{"radius":1,"xCenter":0,"yCenter":0,"x1":1,"y1":-1,"x2":3,"y2":1}}
    ],
    randomInput() {
        return { radius: 1 + roll(5), xCenter: roll(11) - 5, yCenter: roll(11) - 5,
            x1: -2, y1: -1, x2: 1 + roll(4), y2: 1 + roll(3) };
    },
    code: `class Solution {
public:
    bool checkOverlap(int radius, int xCenter, int yCenter, int x1, int y1, int x2, int y2) {
        x1 -= xCenter;
        y1 -= yCenter;
        x2 -= xCenter;
        y2 -= yCenter;

        int mx = x1 * x2 > 0 ? min(x1 * x1, x2 * x2) : 0;
        int my = y1 * y2 > 0 ? min(y1 * y1, y2 * y2) : 0;

        return my + mx <= radius * radius;
    }
};`.split("\n"),
    trace
};
