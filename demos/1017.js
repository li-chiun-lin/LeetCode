import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1017. Convert to Base -2";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 106 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(29, ...cells.map(v => String(v).length * 8 + 18));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 56);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 28, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 30, y, 52, 32, "∅");
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 4, 34, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18
                        }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

export function trace({ n }) {
    const show = playback(), bits = [];
    while (n) {
        const old = n, bit = n & 1;
        bits.push(bit);
        n = -(n >> 1);
        show("LOW BIT", "Collect " + bit + " at position " + (bits.length - 1) + " from the right.", () => [
            ["Current", [old], ["brass"]],
            ["Shift", [old + " >> 1", old >> 1], ["neutral", "indigo"]],
            ["Negate", [n], ["teal"]],
            ["Low first", bits.slice(), bits.map((_, i) => i === bits.length - 1 ? "brass" : "neutral")]
        ]);
    }
    const low = bits.join("");
    const result = bits.length ? bits.reverse().join("") : "0";
    return show("COMPLETE", low ? "Reverse the collected bits for base −2." : "Zero needs a single zero bit.", () => [
        ["Low first", [low || "∅"]], ["Base −2", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1017, title, stageOnly: true,
    subtitle: "Read the low bit, negate the arithmetic right shift and reverse the collected bits.",
    fields: [
        {"key":"n","type":"number","label":"Integer","placeholder":"2"}
    ],
    presets: [
        {"name":"Negative quotient","input":{"n":2}},
        {"name":"Power of four","input":{"n":16}},
        {"name":"Mixed bits","input":{"n":13}},
        {"name":"Zero","input":{"n":0}}
    ],
    randomInput() {
        return { n: roll(256) };
    },
    code: `class Solution {
public:
    string baseNeg2(int n) {
        string ret = "";

        while (n)
        {
            ret.push_back((n & 1) + '0');
            n = -(n >> 1);
        }

        if (ret.size() == 0)
            return "0";

        reverse(begin(ret), end(ret));

        return ret;
    }
};`.split("\n"),
    trace
};
