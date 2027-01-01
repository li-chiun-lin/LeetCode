import { createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO, TONES, drawArrowSegment } from "../site/atelier_svg.js";

const title = "1227. Airplane Seat Assignment Probability";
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
                const height = 322;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                plot(svg, width, pill, state);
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

function plot(svg, width, pill, { n, done }) {
    const mid = width / 2;
    pill(mid, 88, 234, n + " passenger" + (n === 1 ? "" : "s"), "indigo");
    pill(mid, 143, 142, "n = 1 ?", "brass");
    [true, false].forEach((solo, j) => {
        const x = mid + (j ? 1 : -1) * width * .23;
        const tone = done && solo === (n === 1) ? "emerald" : "neutral";
        drawArrowSegment(svg, [mid, 162], [x, 202], TONES[tone].border);
        pill(x, 225, width * .4, solo ? "Yes · 100%" : "No · 50%", tone, 40);
    });
}

function trace({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 100000) throw Error("Use 1 to 100000 passengers.");
    const show = playback();
    show("CHECK", "Is there only one possible seat?", () => ({ n, done: false }));
    const probability = n === 1 ? 1 : 0.5;
    return show("COMPLETE", n === 1 ? "The only seat is yours." : "Seats 1 and " + n + " are equally likely to decide.",
        () => ({ n, done: true }), probability);
}

export default {
    id: 1227, title, stageOnly: true,
    subtitle: "Check whether there is only one seat. Otherwise the two deciding seats are equally likely.",
    fields: [
        {"key":"n","type":"number","label":"Passengers","placeholder":"1"}
    ],
    presets: [
        {"name":"Solo","input":{"n":1}},
        {"name":"Two seats","input":{"n":2}},
        {"name":"Full cabin","input":{"n":60}}
    ],
    randomInput() {
        return { n: roll(4) ? 2 + roll(99) : 1 };
    },
    code: `class Solution {
public:
    double nthPersonGetsNthSeat(int n) {
        return n == 1 ? 1 : 0.5;
    }
};`.split("\n"),
    trace
};
