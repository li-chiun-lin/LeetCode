import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "991. Broken Calculator";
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
                const left = width === 420 ? 108 : 168;
                let y = 84;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(36, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const top = y;
                    y += 48 * Math.ceil(cells.length / cols);
                    return { label, cells, colors, top, cols };
                });
                const svg = createAtelierCanvas(width, y + 86, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 120, 33, 204, 30, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, y - 52);

                for (const { label, cells, colors, top, cols } of bands) {
                    drawPill(svg, left / 2 + 8, top + 18, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 18 + Math.floor(i / cols) * 48, pitch - 5, 36, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, y + 48, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function trace({ startValue, target }) {
    if (![startValue, target].every(v => Number.isInteger(v) && v > 0 && v <= 1e9))
        throw Error("Use positive integers up to one billion.");
    const show = playback();
    let count = 0, before = target, op = "→";
    const build = () => ({ caption: "Reverse operations", rows: [
        ["Start", [startValue], ["indigo"]],
        ["Target", [before, op, target], ["neutral", "brass", "teal"]],
        ["Moves", [count], ["brass"]]
    ] });
    show("START", "Reduce the target until it reaches or passes the start.", build);
    while (target > startValue) {
        before = target;
        count++;
        const odd = target % 2;
        op = odd ? "+ 1" : "÷ 2";
        target = odd ? target + 1 : target / 2;
        show(odd ? "ODD" : "EVEN", odd ? "Undo a subtraction to reach an even value." : "Undo a doubling.", build);
    }
    const gap = startValue - target;
    before = target;
    op = "+ " + gap;
    target = startValue;
    const result = count + gap;
    const note = count + " reverse moves + " + gap + " decrements = " + result;
    count = result;
    return show("COMPLETE", note, build, result);
}

export default {
    id: 991, title, stageOnly: true,
    subtitle: "Work backward from the target, then count the remaining decrements.",
    fields: [
        { key: "startValue", type: "number", label: "Start value", placeholder: "2" },
        { key: "target", type: "number", label: "Target", placeholder: "3" }
    ],
    presets: [
        { name: "Odd target", input: { startValue: 2, target: 3 } },
        { name: "Halve first", input: { startValue: 5, target: 8 } },
        { name: "Decrements only", input: { startValue: 10, target: 3 } },
        { name: "Long chain", input: { startValue: 3, target: 101 } }
    ],
    randomInput() {
        return { startValue: 1 + roll(20), target: 1 + roll(200) };
    },
    code: `class Solution {
public:
    int brokenCalc(int startValue, int target) {
        int c = 0;

        while (target > startValue)
        {
            ++ c;

            if (target % 2)
                ++ target;
            else
                target /= 2;
        }

        return c + startValue - target;
    }
};`.split("\n"),
    trace
};
