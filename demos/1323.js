import { createAtelierCanvas, drawAtelierHeader, drawPill, drawCard, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1323. Maximum 69 Number";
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
                const { rows } = state;
                const cols = Math.max(1, ...rows.map(([, cells]) => cells.length));
                const pitch = Math.min(76, (width - 112) / cols);
                const height = 156 + rows.length * 50;
                const svg = createAtelierCanvas(width, height, note);
                drawCard(svg, 12, 64, width - 24, height - 134);
                const left = (width - pitch * cols + 76) / 2;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 75 + r * 50 + 22;
                    drawPill(svg, left - 40, y, 70, 28, label, TONES.indigo);
                    cells.forEach((value, c) => {
                        const x = left + pitch * (c + 0.5);
                        drawPill(svg, x, y, pitch - 3, Math.min(38, pitch), value,
                            { ...(TONES[colors[c]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 18 });
                    });
                });
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 119, 33, 206, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function trace({ num }) {
    if (!Number.isInteger(num) || !/^[69]{1,4}$/.test(num)) throw Error("Enter one to four digits using 6 and 9.");
    const show = playback(), digits = [...String(num)];
    const places = digits.map((_, i) => digits.length - 1 - i);
    let idx = -1, n = num, i = 0;
    const build = () => ({ caption: idx < 0 ? "No six" : "Best place · 10^" + idx, rows: [
        ["Power", places, places.map(p => p === i ? "brass" : "neutral")],
        ["Input", digits, places.map(p => p === idx ? "teal" : "neutral")],
        ["Best", [...String(num + (idx < 0 ? 0 : 3 * 10 ** idx))], places.map(p => p === idx ? "emerald" : "neutral")]
    ] });
    while (n) {
        if (n % 10 === 6) idx = i;
        show("SCAN", idx === i ? "This six gives the largest gain so far." : "A nine cannot increase.", build);
        n = Math.floor(n / 10);
        i++;
    }
    const result = idx < 0 ? num : num + 3 * 10 ** idx;
    return show("COMPLETE", num + " + " + (result - num) + " = " + result, build, result);
}

export default {
    id: 1323, title, stageOnly: true,
    subtitle: "Remember the highest place containing six.",
    fields: [
        {"key":"num","type":"number","label":"Number using 6 and 9","placeholder":"9669"}
    ],
    presets: [
        {"name":"Two choices","input":{"num":9669}},
        {"name":"All nines","input":{"num":999}},
        {"name":"Leading six","input":{"num":6999}}
    ],
    randomInput() {
        return { num: Number(Array.from({ length: 4 }, () => roll(2) ? 6 : 9).join("")) };
    },
    code: `class Solution {
public:
    int maximum69Number (int num) {
        int idx = -1;
        int n = num;
        int i = 0;

        while (n)
        {
            if (n % 10 == 6)
                idx = i;

            n /= 10;
            ++ i;
        }

        if (idx != -1)
            num += 3 * pow(10, idx);

        return num;
    }
};`.split("\n"),
    trace
};
