import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "780. Reaching Points";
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
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 120 : 184;
                const space = width - left - 26;
                let bottom = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["—"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += 44 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, bottom + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 56);
                for (const { label, cells, colors, cols, top } of bands) {
                    drawPill(svg, left / 2 + 10, top + 21, left - 34, 30, label, { ...TONES.indigo, fontSize: width === 420 ? 13 : 16 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 21 + 44 * Math.floor(i / cols), pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, bottom + 42, width - 32, 42, note, {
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

function trace({ sx, sy, tx, ty }) {
    const show = playback();
    const rows = () => [
        ["Axis", ["x", "y"]],
        ["Start", [sx, sy], ["indigo", "indigo"]],
        ["Target", [tx, ty], [tx === sx ? "teal" : "brass", ty === sy ? "teal" : "brass"]]
    ];
    show("REVERSE", "Work backward from the target.", rows);
    while (sx < tx && sy < ty) {
        const changeY = tx < ty;
        const expr = changeY ? ty + " % " + tx : tx + " % " + ty;
        if (changeY) ty %= tx;
        else tx %= ty;
        show(changeY ? "REDUCE Y" : "REDUCE X", expr + " = " + (changeY ? ty : tx), rows);
    }
    const ok = (sx === tx && sy <= ty && (ty - sy) % sx === 0)
        || (sx <= tx && sy === ty && (tx - sx) % sy === 0);
    return show(ok ? "REACHABLE" : "UNREACHABLE", ok
        ? "The remaining gap is a multiple of the fixed coordinate."
        : "No sequence of final additions fits.", rows, ok);
}

export default {
    id: 780, title, stageOnly: true,
    subtitle: "Undo repeated additions by reducing the larger coordinate.",
    fields: [
        {"key":"sx","type":"number","label":"sx","placeholder":"1"},
        {"key":"sy","type":"number","label":"sy","placeholder":"1"},
        {"key":"tx","type":"number","label":"tx","placeholder":"3"},
        {"key":"ty","type":"number","label":"ty","placeholder":"5"}
    ],
    presets: [
        {"name":"Reachable","input":{"sx":1,"sy":1,"tx":3,"ty":5}},
        {"name":"Overshoot","input":{"sx":1,"sy":1,"tx":2,"ty":2}},
        {"name":"Fixed x","input":{"sx":3,"sy":2,"tx":3,"ty":11}}
    ],
    randomInput() {
        const sx = 1 + roll(5), sy = 1 + roll(5);
        return { sx, sy, tx: sx + sy, ty: sx + 2 * sy + roll(2) };
    },
    code: `class Solution {
public:
    bool reachingPoints(int sx, int sy, int tx, int ty) {
        while (sx < tx && sy < ty)
        {
            if (tx < ty)
                ty %= tx;
            else
                tx %= ty;
        }

        return (sx == tx && sy <= ty && (ty - sy) % sx == 0)
            || (sx <= tx && sy == ty && (tx - sx) % sy == 0);
    }
};`.split("\n"),
    trace
};
