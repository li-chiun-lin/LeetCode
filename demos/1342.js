import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1342. Number of Steps to Reduce a Number to Zero";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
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

function trace({ num }) {
    if (!Number.isInteger(num) || num < 0 || num > 1e6) throw Error("Enter an integer from 0 to 1000000.");
    const show = playback();
    let count = 0;
    const build = () => {
        const bits = [...num.toString(2)];
        return [
            ["Number", [num], ["indigo"]],
            ["Binary", bits, bits.map((_, i) => i === bits.length - 1 ? "brass" : "neutral")],
            ["Count", [count], ["teal"]]
        ];
    };
    while (num > 1) {
        const bit = num & 1;
        count += bit;
        show("LOW BIT", bit ? "Odd number · count one subtraction." : "Even number · skip subtraction.", build);
        num >>= 1;
        count++;
        show("SHIFT", "Shift right once to divide by two.", build);
    }
    return show("COMPLETE", count + " + " + num + " = " + (count + num) + " steps", build, count + num);
}

export default {
    id: 1342, title, stageOnly: true,
    subtitle: "Count each right shift and add one extra step for each low bit set.",
    fields: [
        {"key":"num","type":"number","label":"Starting number","placeholder":"14"}
    ],
    presets: [
        {"name":"Mixed bits","input":{"num":14}},
        {"name":"Power of two","input":{"num":32}},
        {"name":"Already zero","input":{"num":0}}
    ],
    randomInput() {
        return { num: roll(256) };
    },
    code: `class Solution {
public:
    int numberOfSteps(int num) {
        int cnt = 0;

        while (num > 1)
        {
            cnt += num & 1;
            num >>= 1;
            ++ cnt;
        }

        return cnt + num;
    }
};`.split("\n"),
    trace
};
