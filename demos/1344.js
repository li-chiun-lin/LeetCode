import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1344. Angle Between Hands of a Clock";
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
        const { rows } = state;
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 308;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                plot(svg, width, state);
                drawCard(svg, 16, 294, width - 32, top - 56);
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

function plot(svg, width, { hourAngle, minuteAngle, arc }) {
    const cx = width / 2, cy = 176;
    const point = (angle, r) => {
        const a = angle * Math.PI / 180;
        return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
    };
    svg.appendChild(svgEl("circle", { cx, cy, r: 108, fill: TONES.neutral.fill, stroke: TONES.indigo.border }));
    for (let i = 1; i <= 12; i++) {
        const [x, y] = point(i * 30, 94);
        svg.appendChild(svgEl("text", { x, y: y + 5, fill: TONES.neutral.fg, "text-anchor": "middle", "font-size": 15 }, i));
    }
    if (arc) {
        const start = Math.min(hourAngle, minuteAngle);
        const end = Math.max(hourAngle, minuteAngle);
        const sweep = arc === end - start ? 1 : 0;
        svg.appendChild(svgEl("path", {
            d: "M " + point(start, 42) + " A 42 42 0 " + Number(arc > 180) + " " + sweep + " " + point(end, 42),
            stroke: TONES.emerald.fg, "stroke-width": 4, fill: "none"
        }));
    }
    for (const [angle, length, tone, weight] of [[hourAngle, 58, "brass", 7], [minuteAngle, 80, "teal", 3]]) {
        if (angle == null) continue;
        const [x2, y2] = point(angle, length);
        svg.appendChild(svgEl("line", { x1: cx, y1: cy, x2, y2, stroke: TONES[tone].fg,
            "stroke-width": weight, "stroke-linecap": "round" }));
    }
}

function trace({ hour, minutes }) {
    if (!Number.isInteger(hour) || hour < 1 || hour > 12 || !Number.isInteger(minutes) || minutes < 0 || minutes > 59)
        throw Error("Use hours 1–12 and minutes 0–59.");
    const show = playback();
    const hourAngle = hour * 30 + minutes * 0.5;
    const minuteAngle = minutes * 6;
    const diff = Math.abs(hourAngle - minuteAngle);
    const answer = diff <= 180 ? diff : 360 - diff;
    const build = (minute, arc) => () => ({ hourAngle, minuteAngle: minute, arc, rows: [
        ["Time", [hour + ":" + String(minutes).padStart(2, "0")]],
        ["Hands", [hourAngle + "°", minute == null ? "…" : minute + "°"], ["brass", "teal"]]
    ] });
    show("HOUR", hour + " × 30° + " + minutes + " × 0.5° = " + hourAngle + "°", build());
    show("MINUTE", minutes + " × 6° = " + minuteAngle + "°", build(minuteAngle));
    show("DIFFERENCE", "Absolute difference · " + diff + "°", build(minuteAngle, diff));
    return show("COMPLETE", (diff > 180 ? "360° − " + diff + "° = " : "Smaller angle · ") + answer + "°",
        build(minuteAngle, answer), answer);
}

export default {
    id: 1344, title, stageOnly: true,
    subtitle: "Measure both hands clockwise from twelve and keep the shorter arc.",
    fields: [
        {"key":"hour","type":"number","label":"Hour (1–12)","placeholder":"3"},
        {"key":"minutes","type":"number","label":"Minutes (0–59)","placeholder":"30"}
    ],
    presets: [
        {"name":"Half past three","input":{"hour":3,"minutes":30}},
        {"name":"Across twelve","input":{"hour":12,"minutes":10}},
        {"name":"Opposite","input":{"hour":6,"minutes":0}},
        {"name":"Noon","input":{"hour":12,"minutes":0}}
    ],
    randomInput() {
        return { hour: 1 + roll(12), minutes: roll(60) };
    },
    code: `class Solution {
public:
    double angleClock(int hour, int minutes) {
        double deg_hour = hour * 30 + minutes * 0.5;
        double deg_minu = minutes * 6;
        double diff = abs(deg_hour - deg_minu);

        return diff <= 180 ? diff : 360 - diff;
    }
};`.split("\n"),
    trace
};
